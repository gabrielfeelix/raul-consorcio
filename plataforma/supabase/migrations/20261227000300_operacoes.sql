-- RC Connect: operações. Tudo que mexe em dinheiro, nível ou resultado passa por uma função daqui,
-- que confere a permissão, trava o que precisa e grava o conjunto inteiro ou nada.

/* ---------------- Avisos ---------------- */

create function app.avisar(p_usuario uuid, p_titulo text, p_corpo text, p_href text) returns void language sql security definer set search_path = '' as
$$ insert into public.notificacoes (usuario_id, titulo, corpo, href) select p_usuario, p_titulo, p_corpo, p_href where p_usuario is not null $$;

create function app.avisar_parceiro(p_parceiro uuid, p_titulo text, p_corpo text, p_href text) returns void language sql security definer set search_path = '' as
$$ select app.avisar((select usuario_id from public.parceiros where id = p_parceiro and not bloqueado), p_titulo, p_corpo, p_href) $$;

-- avisa quem da equipe enxerga aquela tela, menos quem fez a ação
create function app.avisar_equipe(p_tela public.tela, p_titulo text, p_corpo text, p_href text) returns void language sql security definer set search_path = '' as
$$
  insert into public.notificacoes (usuario_id, titulo, corpo, href)
  select e.id, p_titulo, p_corpo, p_href from public.equipe e
  where e.ativo and e.id is distinct from (select auth.uid())
    and (e.funcao = 'admin' or exists (select 1 from public.permissoes x where x.funcao = e.funcao and x.tela = p_tela and x.acesso <> 'nenhum'))
$$;

create function app.enfileirar_email(p_para text, p_assunto text, p_corpo text, p_parceiro uuid default null, p_indicacao uuid default null) returns void language sql security definer set search_path = '' as
$$ insert into public.emails (para, assunto, corpo, parceiro_id, indicacao_id) values (p_para, p_assunto, p_corpo, p_parceiro, p_indicacao) $$;

create function app.reais(p_valor numeric) returns text language sql immutable set search_path = '' as
$$ select 'R$ ' || translate(to_char(p_valor, 'FM999,999,999,990.00'), ',.', '.,') $$;

/* ---------------- Indicações ---------------- */

create function app.ao_criar_indicacao() returns trigger language plpgsql security definer set search_path = '' as
$$
declare v_parceiro text; v_email text;
begin
  select nome into v_parceiro from public.parceiros where id = new.parceiro_id;
  insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
  values (new.id, 'criada', case new.origem when 'parceiro' then 'Indicação enviada' when 'site' then 'Contato recebido pelo site' else 'Indicação cadastrada pela equipe' end, true, new.criado_por);
  if new.origem <> 'equipe' then
    perform app.avisar_equipe('indicacoes', 'Nova indicação: ' || new.nome, coalesce('Indicada por ' || v_parceiro, 'Veio pelo site'), '/indicacoes/' || new.id);
    select email_avisos into v_email from public.configuracoes;
    perform app.enfileirar_email(v_email, 'Nova indicação: ' || new.nome,
      coalesce(v_parceiro || ' indicou ' || new.nome || '.', new.nome || ' entrou em contato pelo site.') || E'\nTelefone: ' || new.telefone || case when new.quem_e <> '' then E'\n' || new.quem_e else '' end,
      new.parceiro_id, new.id);
  else
    perform app.avisar_parceiro(new.parceiro_id, 'Indicação cadastrada: ' || new.nome, 'A equipe registrou esta indicação em seu nome.', '/indicacoes/' || new.id);
  end if;
  return null;
end
$$;
create trigger ao_criar after insert on public.indicacoes for each row execute function app.ao_criar_indicacao();

create function app.rotulo_etapa(p public.etapa_indicacao) returns text language sql immutable set search_path = '' as
$$ select case p when 'nova' then 'Nova' when 'contato' then 'Em contato' when 'sem_resposta' then 'Sem resposta' when 'negociacao' then 'Em negociação' when 'fechado' then 'Contrato fechado' when 'pago' then 'Bonificação paga' else 'Não fechou' end $$;

-- mudanças do dia a dia; fechado e pago só saem de contrato e pagamento
create function public.mover_etapa(p_indicacao uuid, p_etapa public.etapa_indicacao, p_texto text default null) returns void language plpgsql security definer set search_path = '' as
$$
declare i public.indicacoes;
begin
  perform app.exigir_edicao('indicacoes');
  select * into i from public.indicacoes where id = p_indicacao for update;
  if not found then raise exception 'Indicação não encontrada.'; end if;
  if p_etapa in ('fechado', 'pago') then raise exception 'Registre o contrato ou o pagamento para chegar nesta etapa.'; end if;
  if i.convertido_em is not null then raise exception 'Esta indicação já tem contrato. Exclua ou cancele o contrato.'; end if;
  if i.etapa = p_etapa then return; end if;
  update public.indicacoes set etapa = p_etapa where id = p_indicacao;
  insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
  values (p_indicacao, 'etapa', coalesce(nullif(btrim(p_texto), ''), app.rotulo_etapa(p_etapa)), true, (select auth.uid()));
  perform app.avisar_parceiro(i.parceiro_id, i.nome || ': ' || lower(app.rotulo_etapa(p_etapa)), '', '/indicacoes/' || p_indicacao);
end
$$;

/* ---------------- Contratos e bonificações ---------------- */

-- divide o que falta pagar entre os pagamentos ainda abertos, respeitando o percentual de cada um
create function app.redistribuir(p_bonificacao uuid) returns void language plpgsql security definer set search_path = '' as
$$
declare v_total numeric; v_pago numeric; v_falta numeric; v_pct numeric; v_usado numeric := 0; v_valor numeric; v_ultimo uuid; r record;
begin
  select valor into v_total from public.bonificacoes where id = p_bonificacao;
  select coalesce(sum(valor), 0) into v_pago from public.pagamentos where bonificacao_id = p_bonificacao and pago_em is not null;
  select sum(percentual) into v_pct from public.pagamentos where bonificacao_id = p_bonificacao and pago_em is null;
  v_falta := v_total - v_pago;
  if v_falta < 0 then raise exception 'Já foram pagos %, mais do que o novo valor.', app.reais(v_pago); end if;
  if v_pct is null then
    if v_falta > 0 then raise exception 'Esta bonificação já foi paga por inteiro. Desfaça um pagamento antes de mudar o valor.'; end if;
    return;
  end if;
  select id into v_ultimo from public.pagamentos where bonificacao_id = p_bonificacao and pago_em is null order by ordem desc limit 1;
  for r in select id, percentual from public.pagamentos where bonificacao_id = p_bonificacao and pago_em is null order by ordem loop
    v_valor := case when r.id = v_ultimo then v_falta - v_usado else round(v_falta * r.percentual / v_pct, 2) end;
    v_usado := v_usado + v_valor;
    update public.pagamentos set valor = v_valor where id = r.id;
  end loop;
end
$$;

create function app.sincronizar_etapa(p_indicacao uuid) returns void language plpgsql security definer set search_path = '' as
$$
declare v_total integer; v_abertos integer;
begin
  select count(*), count(*) filter (where p.pago_em is null and p.cancelado_em is null) into v_total, v_abertos
  from public.pagamentos p join public.bonificacoes b on b.id = p.bonificacao_id join public.contratos c on c.id = b.contrato_id
  where c.indicacao_id = p_indicacao;
  update public.indicacoes set etapa = case when v_total > 0 and v_abertos = 0 then 'pago' else 'fechado' end::public.etapa_indicacao
  where id = p_indicacao and convertido_em is not null;
end
$$;

create function public.registrar_contrato(p_indicacao uuid, p_valor numeric, p_contratado_em date, p_primeiro_vencimento date) returns uuid language plpgsql security definer set search_path = '' as
$$
declare
  i public.indicacoes; v_contrato uuid; v_bonif uuid; v_pontos integer; v_antes uuid; v_depois uuid;
  n public.niveis; v_pct numeric; v_valor numeric; v_primeira boolean;
begin
  perform app.exigir_edicao('indicacoes');
  if p_contratado_em > app.hoje() then raise exception 'A data do contrato não pode ser no futuro.'; end if;
  if p_primeiro_vencimento < p_contratado_em then raise exception 'A 1ª parcela não pode vencer antes do contrato.'; end if;
  select * into i from public.indicacoes where id = p_indicacao;
  if not found then raise exception 'Indicação não encontrada.'; end if;
  -- trava o parceiro: dois contratos ao mesmo tempo não podem usar o mesmo nível de partida
  perform 1 from public.parceiros where id = i.parceiro_id for update;
  select * into i from public.indicacoes where id = p_indicacao for update;
  v_primeira := i.convertido_em is null;
  if not v_primeira and p_contratado_em < i.convertido_em then raise exception 'Esta pessoa contratou primeiro em %. Use essa data ou uma posterior.', to_char(i.convertido_em, 'DD/MM/YYYY'); end if;

  insert into public.contratos (indicacao_id, valor_carta, contratado_em, criado_por)
  values (p_indicacao, p_valor, p_contratado_em, (select auth.uid())) returning id into v_contrato;
  insert into public.contrato_parcelas (contrato_id, numero, vencimento)
  select v_contrato, k, (p_primeiro_vencimento + make_interval(months => k - 1))::date
  from generate_series(1, (select max(parcela_gatilho) from public.etapas_pagamento)) k;

  if i.parceiro_id is not null then
    v_pontos := app.pontos_nivel(i.parceiro_id);
    v_antes := app.nivel_por_pontos(v_pontos);
    -- cota do mesmo dia da primeira ainda vale o nível de antes desta pessoa
    if not v_primeira and p_contratado_em = i.convertido_em then v_antes := app.nivel_por_pontos(v_pontos - 1); end if;
    select * into n from public.niveis where id = v_antes;
    v_pct := app.adicional_recorrencia(i.parceiro_id, p_contratado_em);
    v_valor := round(p_valor / 100000 * n.valor_por_100k * (1 + v_pct / 100), 2);
    insert into public.bonificacoes (parceiro_id, contrato_id, nivel_id, valor_por_100k, adicional_pct, valor_calculado)
    values (i.parceiro_id, v_contrato, n.id, n.valor_por_100k, v_pct, v_valor) returning id into v_bonif;
    insert into public.pagamentos (bonificacao_id, ordem, percentual, parcela_gatilho, valor, previsto_em)
    select v_bonif, e.ordem, e.percentual, e.parcela_gatilho, 0, k.vencimento
    from public.etapas_pagamento e join public.contrato_parcelas k on k.contrato_id = v_contrato and k.numero = e.parcela_gatilho;
    perform app.redistribuir(v_bonif);
  end if;

  if v_primeira then
    update public.indicacoes set convertido_em = p_contratado_em, etapa = 'fechado' where id = p_indicacao;
  else
    perform app.sincronizar_etapa(p_indicacao);
  end if;
  insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
  values (p_indicacao, 'fechado', 'Contrato fechado: carta de ' || app.reais(p_valor), true, (select auth.uid()));
  if i.parceiro_id is not null then
    perform app.avisar_parceiro(i.parceiro_id, i.nome || ' fechou contrato', 'Sua bonificação é de ' || app.reais(v_valor) || '.', '/indicacoes/' || p_indicacao);
    v_depois := app.nivel_do_parceiro(i.parceiro_id);
    if v_primeira and v_depois is distinct from v_antes then
      perform app.avisar_parceiro(i.parceiro_id, 'Você subiu para o nível ' || (select nome from public.niveis where id = v_depois), 'As próximas indicações já pagam pelo nível novo.', '/premios');
    end if;
  end if;
  return v_contrato;
end
$$;

create function public.corrigir_contrato(p_contrato uuid, p_valor numeric) returns void language plpgsql security definer set search_path = '' as
$$
declare b public.bonificacoes;
begin
  perform app.exigir_edicao('indicacoes');
  update public.contratos set valor_carta = p_valor where id = p_contrato;
  if not found then raise exception 'Contrato não encontrado.'; end if;
  for b in select * from public.bonificacoes where contrato_id = p_contrato loop
    update public.bonificacoes set valor_calculado = round(p_valor / 100000 * b.valor_por_100k * (1 + b.adicional_pct / 100), 2) where id = b.id;
    if b.valor_manual is null then perform app.redistribuir(b.id); end if;
  end loop;
end
$$;

create function public.excluir_contrato(p_contrato uuid) returns void language plpgsql security definer set search_path = '' as
$$
declare v_indicacao uuid; v_resta date;
begin
  perform app.exigir_edicao('indicacoes');
  select indicacao_id into v_indicacao from public.contratos where id = p_contrato for update;
  if not found then raise exception 'Contrato não encontrado.'; end if;
  if exists (select 1 from public.pagamentos p join public.bonificacoes b on b.id = p.bonificacao_id where b.contrato_id = p_contrato and p.pago_em is not null) then
    raise exception 'Este contrato já teve bonificação paga. Use o cancelamento.';
  end if;
  delete from public.bonificacoes where contrato_id = p_contrato;
  delete from public.contratos where id = p_contrato;
  select min(contratado_em) into v_resta from public.contratos where indicacao_id = v_indicacao;
  if v_resta is null then
    update public.indicacoes set convertido_em = null, etapa = 'negociacao' where id = v_indicacao;
  else
    update public.indicacoes set convertido_em = v_resta where id = v_indicacao;
    perform app.sincronizar_etapa(v_indicacao);
  end if;
  insert into public.indicacao_eventos (indicacao_id, tipo, texto, autor_id) values (v_indicacao, 'cancelado', 'Contrato lançado por engano foi excluído', (select auth.uid()));
end
$$;

-- p_pago_em nulo desfaz a confirmação
create function public.confirmar_parcela(p_contrato uuid, p_numero integer, p_pago_em date) returns void language plpgsql security definer set search_path = '' as
$$
declare c public.contratos; i public.indicacoes; r record;
begin
  perform app.exigir_edicao('pagamentos');
  select * into c from public.contratos where id = p_contrato for update;
  if not found then raise exception 'Contrato não encontrado.'; end if;
  if c.cancelado_em is not null then raise exception 'Este contrato foi cancelado.'; end if;
  if p_pago_em > app.hoje() then raise exception 'A data do pagamento não pode ser no futuro.'; end if;
  if p_pago_em is null then
    if exists (select 1 from public.pagamentos p join public.bonificacoes b on b.id = p.bonificacao_id where b.contrato_id = p_contrato and p.parcela_gatilho = p_numero and p.pago_em is not null) then
      raise exception 'A bonificação desta parcela já foi paga. Desfaça o pagamento primeiro.';
    end if;
    if exists (select 1 from public.contrato_parcelas where contrato_id = p_contrato and numero > p_numero and pago_em is not null) then
      raise exception 'Desfaça antes as parcelas seguintes.';
    end if;
  elsif exists (select 1 from public.contrato_parcelas where contrato_id = p_contrato and numero < p_numero and pago_em is null) then
    raise exception 'Confirme antes as parcelas anteriores.';
  end if;
  update public.contrato_parcelas set pago_em = p_pago_em, confirmado_por = case when p_pago_em is null then null else (select auth.uid()) end
  where contrato_id = p_contrato and numero = p_numero;
  if not found then raise exception 'Parcela não encontrada.'; end if;
  if p_numero = 1 then update public.bonificacoes set registrada_em = p_pago_em where contrato_id = p_contrato and origem = 'venda'; end if;
  select * into i from public.indicacoes where id = c.indicacao_id;
  for r in update public.pagamentos p set liberado_em = p_pago_em from public.bonificacoes b
    where b.id = p.bonificacao_id and b.contrato_id = p_contrato and p.parcela_gatilho = p_numero and p.cancelado_em is null returning b.parceiro_id, p.valor loop
    if p_pago_em is not null then
      perform app.avisar_parceiro(r.parceiro_id, app.reais(r.valor) || ' liberados', i.nome || ' pagou a ' || p_numero || 'ª parcela.', '/indicacoes/' || i.id);
    end if;
  end loop;
  insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
  values (i.id, 'parcela', case when p_pago_em is null then 'Confirmação da ' || p_numero || 'ª parcela desfeita' else p_numero || 'ª parcela paga' end, true, (select auth.uid()));
end
$$;

-- p_desde nulo regulariza
create function public.marcar_contrato_em_atraso(p_contrato uuid, p_desde date) returns void language plpgsql security definer set search_path = '' as
$$
declare c public.contratos; i public.indicacoes;
begin
  perform app.exigir_edicao('pagamentos');
  select * into c from public.contratos where id = p_contrato for update;
  if not found or c.cancelado_em is not null then raise exception 'Contrato não encontrado ou cancelado.'; end if;
  if c.inadimplente_desde is not distinct from p_desde then return; end if;
  update public.contratos set inadimplente_desde = p_desde where id = p_contrato;
  select * into i from public.indicacoes where id = c.indicacao_id;
  insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
  values (i.id, 'parcela', case when p_desde is null then 'Parcelas regularizadas: a bonificação volta ao calendário' else 'Parcela em atraso: a bonificação fica suspensa até regularizar' end, true, (select auth.uid()));
  perform app.avisar_parceiro(i.parceiro_id, case when p_desde is null then i.nome || ' regularizou as parcelas' else 'Bonificação suspensa: ' || i.nome || ' está com parcela em atraso' end, '', '/indicacoes/' || i.id);
end
$$;

-- p_em nulo reabre
create function public.cancelar_contrato(p_contrato uuid, p_em date) returns void language plpgsql security definer set search_path = '' as
$$
declare c public.contratos; i public.indicacoes;
begin
  perform app.exigir_edicao('pagamentos');
  select * into c from public.contratos where id = p_contrato for update;
  if not found then raise exception 'Contrato não encontrado.'; end if;
  if p_em > app.hoje() then raise exception 'A data não pode ser no futuro.'; end if;
  update public.contratos set cancelado_em = p_em, inadimplente_desde = case when p_em is null then inadimplente_desde end where id = p_contrato;
  update public.pagamentos p set cancelado_em = p_em from public.bonificacoes b
  where b.id = p.bonificacao_id and b.contrato_id = p_contrato and p.pago_em is null;
  perform app.sincronizar_etapa(c.indicacao_id);
  select * into i from public.indicacoes where id = c.indicacao_id;
  insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
  values (i.id, 'cancelado', case when p_em is null then 'Contrato reaberto' else 'Contrato cancelado: o que já foi pago continua seu, o restante não será pago' end, true, (select auth.uid()));
  perform app.avisar_parceiro(i.parceiro_id, case when p_em is null then 'Contrato reaberto: ' else 'Contrato cancelado: ' end || i.nome, '', '/indicacoes/' || i.id);
end
$$;

-- p_em nulo desfaz o pagamento
create function public.registrar_pagamento(p_pagamento uuid, p_em date) returns void language plpgsql security definer set search_path = '' as
$$
declare p public.pagamentos; b public.bonificacoes; c public.contratos; i public.indicacoes; v_email text;
begin
  perform app.exigir_edicao('pagamentos');
  select * into p from public.pagamentos where id = p_pagamento for update;
  if not found then raise exception 'Pagamento não encontrado.'; end if;
  select * into b from public.bonificacoes where id = p.bonificacao_id;
  select * into c from public.contratos where id = b.contrato_id;
  select * into i from public.indicacoes where id = c.indicacao_id;
  if p_em is not null then
    if p_em > app.hoje() then raise exception 'A data do pagamento não pode ser no futuro.'; end if;
    if p.cancelado_em is not null then raise exception 'Este pagamento foi cancelado com o contrato.'; end if;
    if p.liberado_em is null then raise exception 'Só dá para pagar depois de confirmar a %ª parcela do indicado.', p.parcela_gatilho; end if;
    if c.inadimplente_desde is not null and p.pago_em is null then raise exception 'O indicado está com parcela em atraso: o pagamento fica suspenso até regularizar.'; end if;
  end if;
  update public.pagamentos set pago_em = p_em, cancelado_em = case when p_em is null then c.cancelado_em end,
    pago_por = case when p_em is null then null else (select auth.uid()) end where id = p_pagamento;
  perform app.sincronizar_etapa(i.id);
  if p.pago_em is null and p_em is not null then
    insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
    values (i.id, 'pago', 'Bonificação paga: ' || app.reais(p.valor), true, (select auth.uid()));
    perform app.avisar_parceiro(b.parceiro_id, app.reais(p.valor) || ' pagos', 'Bonificação pela indicação de ' || i.nome || '.', '/indicacoes/' || i.id);
    select email into v_email from public.parceiros where id = b.parceiro_id;
    perform app.enfileirar_email(v_email, 'Bonificação paga: ' || app.reais(p.valor), 'Pagamos ' || app.reais(p.valor) || ' pela indicação de ' || i.nome || '.', b.parceiro_id, i.id);
  elsif p_em is null then
    insert into public.indicacao_eventos (indicacao_id, tipo, texto, visivel_parceiro, autor_id)
    values (i.id, 'pago', 'Pagamento de ' || app.reais(p.valor) || ' desfeito', false, (select auth.uid()));
  end if;
end
$$;

-- p_valor nulo volta ao valor calculado
create function public.ajustar_bonificacao(p_bonificacao uuid, p_valor numeric, p_motivo text) returns void language plpgsql security definer set search_path = '' as
$$
begin
  perform app.exigir_edicao('pagamentos');
  if p_valor is not null and btrim(coalesce(p_motivo, '')) = '' then raise exception 'Escreva o motivo do ajuste.'; end if;
  update public.bonificacoes set valor_manual = p_valor, motivo_manual = case when p_valor is not null then btrim(p_motivo) end where id = p_bonificacao;
  if not found then raise exception 'Bonificação não encontrada.'; end if;
  perform app.redistribuir(p_bonificacao);
end
$$;

create view public.pagamentos_situacao with (security_invoker = true) as
select p.*, b.parceiro_id, b.contrato_id, b.origem, b.campanha_id, c.indicacao_id,
  case
    when p.pago_em is not null then 'pago'
    when p.cancelado_em is not null then 'cancelado'
    when c.inadimplente_desde is not null then 'suspenso'
    when p.liberado_em is not null then 'liberado'
    else 'aguardando'
  end as situacao
from public.pagamentos p
join public.bonificacoes b on b.id = p.bonificacao_id
join public.contratos c on c.id = b.contrato_id;

/* ---------------- Níveis ---------------- */

create function public.conceder_nivel(p_parceiro uuid, p_nivel uuid, p_motivo text) returns void language plpgsql security definer set search_path = '' as
$$
declare n public.niveis; v_faltam integer;
begin
  perform app.exigir_edicao('parceiros');
  perform 1 from public.parceiros where id = p_parceiro for update;
  if not found then raise exception 'Parceiro não encontrado.'; end if;
  select * into n from public.niveis where id = p_nivel;
  v_faltam := n.min_conversoes - app.pontos_nivel(p_parceiro);
  if v_faltam is null or v_faltam <= 0 then raise exception 'O parceiro já está neste nível ou acima dele.'; end if;
  insert into public.niveis_concedidos (parceiro_id, nivel_id, conversoes_creditadas, motivo, concedido_por) values (p_parceiro, p_nivel, v_faltam, p_motivo, (select auth.uid()));
  perform app.avisar_parceiro(p_parceiro, 'Você recebeu o nível ' || n.nome, 'Vale a partir das próximas indicações.', '/premios');
end
$$;

-- O nível conquistado é permanente: subir a exigência credita a diferença a quem já estava nele.
create function app.ao_mudar_nivel() returns trigger language plpgsql security definer set search_path = '' as
$$
begin
  if tg_op = 'DELETE' then
    if old.min_conversoes = 0 then raise exception 'O nível inicial não pode ser excluído.'; end if;
    if exists (select 1 from public.parceiros where app.nivel_do_parceiro(id) = old.id) then raise exception 'Há parceiros no nível %. Ninguém pode perder o nível conquistado.', old.nome; end if;
    return old;
  end if;
  if old.min_conversoes = 0 and new.min_conversoes <> 0 then raise exception 'O nível inicial começa em zero.'; end if;
  if new.min_conversoes > old.min_conversoes then
    insert into public.niveis_concedidos (parceiro_id, nivel_id, conversoes_creditadas, motivo, concedido_por)
    select id, old.id, new.min_conversoes - app.pontos_nivel(id), 'A exigência do nível mudou; o nível conquistado foi mantido', (select auth.uid())
    from public.parceiros where app.nivel_do_parceiro(id) = old.id and app.pontos_nivel(id) < new.min_conversoes;
  end if;
  return new;
end
$$;
create trigger proteger_nivel before update of min_conversoes or delete on public.niveis for each row execute function app.ao_mudar_nivel();

/* ---------------- Regras editáveis em bloco ---------------- */

create function public.salvar_etapas_pagamento(p_etapas jsonb) returns void language plpgsql security definer set search_path = '' as
$$
begin
  perform app.exigir_edicao('admin');
  delete from public.etapas_pagamento where true;
  insert into public.etapas_pagamento (ordem, percentual, parcela_gatilho)
  select row_number() over (order by x.parcela_gatilho), x.percentual, x.parcela_gatilho from jsonb_to_recordset(p_etapas) as x(percentual numeric, parcela_gatilho integer);
  if (select sum(percentual) from public.etapas_pagamento) is distinct from 100 then raise exception 'As etapas do pagamento precisam somar 100%%.'; end if;
end
$$;

create function public.salvar_recorrencia(p_faixas jsonb) returns void language plpgsql security definer set search_path = '' as
$$
begin
  perform app.exigir_edicao('admin');
  delete from public.recorrencia_faixas where true;
  insert into public.recorrencia_faixas (min_conversoes, adicional_pct)
  select x.min_conversoes, x.adicional_pct from jsonb_to_recordset(p_faixas) as x(min_conversoes integer, adicional_pct numeric);
end
$$;

create function public.publicar_documento(p_tipo public.documento_programa, p_texto text) returns uuid language plpgsql security definer set search_path = '' as
$$
declare v uuid;
begin
  perform app.exigir_edicao('admin');
  perform pg_advisory_xact_lock(hashtext('documento' || p_tipo::text));
  insert into public.documentos (tipo, versao, texto, publicado_por)
  values (p_tipo, (select coalesce(max(versao), 0) + 1 from public.documentos where tipo = p_tipo), p_texto, (select auth.uid())) returning id into v;
  return v;
end
$$;

-- sempre sobra um administrador ativo
create function app.proteger_admin() returns trigger language plpgsql security definer set search_path = '' as
$$
begin
  perform pg_advisory_xact_lock(hashtext('equipe-admin'));
  if old.funcao = 'admin' and old.ativo and not exists (select 1 from public.equipe where funcao = 'admin' and ativo) then
    raise exception 'Precisa sobrar pelo menos um administrador ativo.';
  end if;
  return null;
end
$$;
create trigger proteger_admin after update or delete on public.equipe for each row execute function app.proteger_admin();

/* ---------------- Convite, perfil e pedidos do parceiro ---------------- */

create function app.hash_token(p_token text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(p_token, 'UTF8')), 'hex') $$;

-- devolve o código do link uma única vez; gerar outro invalida o anterior
create function public.criar_convite(p_parceiro uuid) returns text language plpgsql security definer set search_path = '' as
$$
declare v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform app.exigir_edicao('parceiros');
  perform 1 from public.parceiros where id = p_parceiro and usuario_id is null for update;
  if not found then raise exception 'Este parceiro já tem acesso. Use a troca de senha.'; end if;
  update public.convites set revogado_em = now() where parceiro_id = p_parceiro and usado_em is null and revogado_em is null;
  insert into public.convites (parceiro_id, token_hash, criado_por, expira_em)
  values (p_parceiro, app.hash_token(v_token), (select auth.uid()), now() + make_interval(days => (select convite_validade_dias from public.configuracoes)));
  return v_token;
end
$$;

create function public.ver_convite(p_token text) returns table (nome text, email text) language sql stable security definer set search_path = '' as
$$
  select p.nome, p.email from public.convites c join public.parceiros p on p.id = c.parceiro_id
  where c.token_hash = app.hash_token(p_token) and c.usado_em is null and c.revogado_em is null and c.expira_em > now() and p.usuario_id is null and not p.bloqueado
$$;

-- só o servidor do app chama (service_role), logo depois de criar o login com a senha escolhida
create function public.aceitar_convite(p_token text, p_usuario uuid) returns uuid language plpgsql security definer set search_path = '' as
$$
declare c public.convites; v_nome text;
begin
  select * into c from public.convites where token_hash = app.hash_token(p_token) for update;
  if not found or c.usado_em is not null or c.revogado_em is not null or c.expira_em <= now() then raise exception 'Convite inválido ou vencido.'; end if;
  update public.parceiros set usuario_id = p_usuario where id = c.parceiro_id and usuario_id is null and not bloqueado returning nome into v_nome;
  if not found then raise exception 'Este convite não pode mais ser usado.'; end if;
  update public.convites set usado_em = now() where id = c.id;
  insert into public.aceites (parceiro_id, documento_id)
  select c.parceiro_id, d.id from (select distinct on (tipo) id from public.documentos order by tipo, versao desc) d on conflict do nothing;
  perform app.avisar_equipe('parceiros', v_nome || ' entrou no RC Connect', 'O convite foi aceito.', '/parceiros/' || c.parceiro_id);
  return c.parceiro_id;
end
$$;

create function public.atualizar_meu_perfil(p_telefone text, p_cidade text, p_nascimento date, p_foto_path text) returns void language plpgsql security definer set search_path = '' as
$$
declare v uuid := app.exigir_parceiro();
begin
  if p_foto_path is not null and p_foto_path not like v || '/%' then raise exception 'Foto inválida.'; end if;
  update public.parceiros set telefone = p_telefone, cidade = nullif(btrim(p_cidade), ''), nascimento = p_nascimento, foto_path = p_foto_path where id = v;
end
$$;

create function public.concluir_tour() returns void language sql security definer set search_path = '' as
$$ update public.parceiros set viu_tour = true where id = app.meu_parceiro() $$;

create function public.quero_ser_cliente() returns void language plpgsql security definer set search_path = '' as
$$
declare v uuid := app.exigir_parceiro(); v_nome text;
begin
  if app.situacao_cliente(v) = 'ativo' then raise exception 'Você já é cliente.'; end if;
  insert into public.interesses_cliente (parceiro_id) values (v) on conflict do nothing;
  if found then
    select nome into v_nome from public.parceiros where id = v;
    perform app.avisar_equipe('parceiros', v_nome || ' quer ser cliente', 'Clicou em "Vire cliente e participe das campanhas".', '/parceiros/' || v);
  end if;
end
$$;

create function public.sugerir_campanha(p_texto text) returns void language plpgsql security definer set search_path = '' as
$$
declare v uuid := app.exigir_parceiro();
begin
  insert into public.sugestoes_campanha (parceiro_id, texto) values (v, btrim(p_texto));
  perform app.avisar_equipe('campanhas', 'Sugestão de campanha', left(btrim(p_texto), 120), '/campanhas');
end
$$;

/* ---------------- Campanhas ---------------- */

create function app.avisar_campanha(p_campanha uuid) returns void language sql security definer set search_path = '' as
$$
  insert into public.notificacoes (usuario_id, titulo, corpo, href)
  select p.usuario_id, 'Nova campanha: ' || c.premio, c.nome || ' vai até ' || to_char(c.fim, 'DD/MM') || '.', '/campanhas'
  from public.campanhas c join public.parceiros p on p.usuario_id is not null and not p.bloqueado and app.participa(c.id, p.id)
  where c.id = p_campanha
$$;

create function public.publicar_campanha(p_campanha uuid) returns void language plpgsql security definer set search_path = '' as
$$
declare c public.campanhas;
begin
  perform app.exigir_edicao('campanhas');
  select * into c from public.campanhas where id = p_campanha for update;
  if not found then raise exception 'Campanha não encontrada.'; end if;
  if c.publicada_em is not null then return; end if;
  if btrim(coalesce(c.imagem_path, '')) = '' then raise exception 'Envie a foto do prêmio antes de publicar.'; end if;
  if c.fim < app.hoje() then raise exception 'O período desta campanha já passou.'; end if;
  update public.campanhas set publicada_em = now() where id = p_campanha;
  if c.inicio <= app.hoje() then perform app.avisar_campanha(p_campanha); end if;
end
$$;

create function app.proximo_fim(p_inicio date, p public.periodicidade) returns date language sql immutable set search_path = '' as
$$ select (p_inicio + make_interval(months => case p when 'bimestral' then 2 when 'trimestral' then 3 when 'semestral' then 6 else 12 end))::date - 1 $$;

-- Fecha a campanha: congela o ranking, paga o prêmio em bonificação quando for o caso e abre a edição seguinte.
create function app.apurar(p_campanha uuid) returns void language plpgsql security definer set search_path = '' as
$$
declare c public.campanhas; r record; v_bonif uuid; v_nova uuid;
begin
  select * into c from public.campanhas where id = p_campanha for update;
  if c.apurada_em is not null then raise exception 'Esta campanha já foi apurada.'; end if;
  if c.publicada_em is null then raise exception 'Esta campanha não foi publicada.'; end if;
  if c.fim >= app.hoje() then raise exception 'Esta campanha ainda não terminou.'; end if;
  insert into public.campanha_resultados (campanha_id, parceiro_id, posicao, conversoes, atrasos, atingiu_em, situacao)
  select p_campanha, x.parceiro_id, x.posicao, x.conversoes, x.atrasos, x.atingiu_em, x.situacao from app.ranking(p_campanha) x;

  -- em dobro: mais uma bonificação padrão (sem recorrência) em cada venda que ainda tem saldo a receber
  if c.tipo_premio = 'bonificacao_em_dobro' then
    for r in
      select b.* from public.bonificacoes b join public.campanha_resultados x on x.parceiro_id = b.parceiro_id
      where x.campanha_id = p_campanha and x.situacao = 'ganhador' and b.origem = 'venda'
        and exists (select 1 from public.pagamentos p where p.bonificacao_id = b.id and p.pago_em is null and p.cancelado_em is null)
    loop
      insert into public.bonificacoes (parceiro_id, contrato_id, origem, campanha_id, nivel_id, valor_por_100k, valor_calculado, registrada_em)
      values (r.parceiro_id, r.contrato_id, 'campanha', p_campanha, r.nivel_id, r.valor_por_100k, round(r.valor_calculado / (1 + r.adicional_pct / 100), 2), app.hoje()) returning id into v_bonif;
      insert into public.pagamentos (bonificacao_id, ordem, percentual, parcela_gatilho, valor, previsto_em, liberado_em)
      select v_bonif, p.ordem, p.percentual, p.parcela_gatilho, 0, p.previsto_em, p.liberado_em
      from public.pagamentos p where p.bonificacao_id = r.id and p.pago_em is null and p.cancelado_em is null;
      perform app.redistribuir(v_bonif);
    end loop;
  end if;

  update public.campanhas set apurada_em = now() where id = p_campanha;
  insert into public.notificacoes (usuario_id, titulo, corpo, href)
  select p.usuario_id, case x.situacao when 'ganhador' then 'Você ganhou: ' || c.premio else 'Resultado: ' || c.nome end,
    case x.situacao when 'ganhador' then 'A equipe vai entrar em contato para combinar a entrega.' else 'Você ficou em ' || x.posicao || 'º lugar.' end, '/campanhas'
  from public.campanha_resultados x join public.parceiros p on p.id = x.parceiro_id where x.campanha_id = p_campanha and p.usuario_id is not null;
  perform app.avisar_equipe('campanhas', 'Campanha encerrada: ' || c.nome, 'O resultado já está na tela de campanhas.', '/campanhas');

  if c.renovar and not exists (select 1 from public.campanhas where edicao_anterior_id = p_campanha) then
    insert into public.campanhas (nome, premio, descricao, imagem_path, tipo_premio, valor_premio, periodicidade, renovar, edicao_anterior_id, inicio, fim, ganhadores, min_conversoes, publicada_em)
    values (c.nome, c.premio, c.descricao, c.imagem_path, c.tipo_premio, c.valor_premio, c.periodicidade, true, p_campanha, c.fim + 1, app.proximo_fim(c.fim + 1, c.periodicidade), c.ganhadores, c.min_conversoes, now())
    returning id into v_nova;
    insert into public.campanha_niveis (campanha_id, nivel_id) select v_nova, nivel_id from public.campanha_niveis where campanha_id = p_campanha;
    if c.fim + 1 < app.hoje() then perform app.avisar_campanha(v_nova); end if;
  end if;
end
$$;

create function public.apurar_campanha(p_campanha uuid) returns void language plpgsql security definer set search_path = '' as
$$ begin perform app.exigir_edicao('campanhas'); perform app.apurar(p_campanha); end $$;

/* ---------------- Experiências e rotina diária ---------------- */

create function app.aniversario(p_base date, p_ano integer) returns date language sql immutable set search_path = '' as
$$ select (p_base + make_interval(years => p_ano - extract(year from p_base)::integer))::date $$;

-- prevê o que vence nos próximos 60 dias e resolve o que chegou no dia
create function app.apurar_beneficios() returns void language plpgsql security definer set search_path = '' as
$$
declare r record; v_desde date; v_atrasos integer; v_ok boolean; v_max integer := (select max_atrasos_beneficio from public.configuracoes);
begin
  insert into public.beneficio_concessoes (beneficio_id, parceiro_id, previsto_para)
  select b.id, p.id, d.dia
  from public.beneficios b cross join public.parceiros p
  cross join lateral (
    select case b.gatilho
      when 'boas_vindas' then app.cliente_desde(p.id)
      when 'aniversario_parceria' then (app.cliente_desde(p.id) + make_interval(years => b.anos_parceria))::date
      when 'aniversario_pessoal' then (select min(x) from (values (app.aniversario(p.nascimento, extract(year from app.hoje())::integer)), (app.aniversario(p.nascimento, extract(year from app.hoje())::integer + 1))) v(x) where x >= app.hoje())
    end as dia
  ) d
  where b.ativo and app.situacao_cliente(p.id) = 'ativo' and d.dia between app.hoje() - 7 and app.hoje() + 60
  on conflict do nothing;

  for r in
    select k.id, k.parceiro_id, k.previsto_para, b.nome, b.exige_adimplencia, b.paga_parcela, b.valor_previsto
    from public.beneficio_concessoes k join public.beneficios b on b.id = k.beneficio_id
    where k.situacao = 'previsto' and k.previsto_para <= app.hoje() and b.gatilho <> 'manual' order by k.previsto_para, k.id for update of k
  loop
    v_atrasos := null; v_ok := true;
    if r.exige_adimplencia then
      select coalesce(max(k.apurado_em), app.cliente_desde(r.parceiro_id)) into v_desde
      from public.beneficio_concessoes k join public.beneficios b on b.id = k.beneficio_id where k.parceiro_id = r.parceiro_id and b.exige_adimplencia and k.apurado_em is not null;
      select count(*) into v_atrasos from public.atrasos a join public.consorcios c on c.id = a.consorcio_id
      where c.parceiro_id = r.parceiro_id and a.vencimento > v_desde and a.vencimento < app.hoje() and coalesce(a.regularizado_em, 'infinity'::date) > a.vencimento;
      v_ok := v_atrasos <= v_max;
    end if;
    update public.beneficio_concessoes set situacao = case when v_ok then 'conquistado' else 'perdido' end::public.situacao_beneficio, atrasos_apurados = v_atrasos, apurado_em = app.hoje(),
      valor = case when not v_ok then null when r.paga_parcela then (select valor_parcela from public.consorcios where parceiro_id = r.parceiro_id and situacao = 'ativo' order by contratado_em desc limit 1) else r.valor_previsto end
    where id = r.id;
    if v_ok then
      perform app.avisar_parceiro(r.parceiro_id, 'Presente para você: ' || r.nome, 'A equipe vai entrar em contato para combinar.', '/premios');
      perform app.avisar_equipe('premios', r.nome || ': ' || (select nome from public.parceiros where id = r.parceiro_id), 'Benefício conquistado, falta entregar.', '/parceiros/' || r.parceiro_id);
    end if;
  end loop;
end
$$;

create function app.rotina_diaria() returns void language plpgsql security definer set search_path = '' as
$$
declare r record;
begin
  for r in select id from public.campanhas where publicada_em is not null and apurada_em is null and fim < app.hoje() order by fim loop perform app.apurar(r.id); end loop;
  for r in select id from public.campanhas where publicada_em is not null and inicio = app.hoje() loop perform app.avisar_campanha(r.id); end loop;
  perform app.apurar_beneficios();
  delete from public.notificacoes where criado_em < now() - interval '180 days' and lida_em is not null;
end
$$;

-- 00h10 em São Paulo
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('rc-connect-rotina-diaria', '10 3 * * *', 'select app.rotina_diaria()');
  end if;
end
$$;

/* ---------------- Auditoria ---------------- */

create function app.auditar() returns trigger language plpgsql security definer set search_path = '' as
$$
begin
  insert into public.auditoria (autor_id, tabela, acao, registro, antes)
  values ((select auth.uid()), tg_table_name, lower(tg_op), case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end, case when tg_op = 'UPDATE' then to_jsonb(old) end);
  return null;
end
$$;
do $$
declare t text;
begin
  foreach t in array array['equipe','permissoes','configuracoes','direitos_inadimplencia','niveis','recorrencia_faixas','etapas_pagamento','parceiros','niveis_concedidos','consorcios','atrasos','contratos','bonificacoes','pagamentos','campanhas','campanha_liberacoes','beneficios','beneficio_concessoes'] loop
    execute format('create trigger auditar after insert or update or delete on public.%I for each row execute function app.auditar()', t);
  end loop;
end
$$;
