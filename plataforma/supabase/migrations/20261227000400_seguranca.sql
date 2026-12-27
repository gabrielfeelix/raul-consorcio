-- RC Connect: quem lê e quem escreve. Nada é público por padrão.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant usage on schema app to authenticated, anon;
revoke all on all functions in schema app from public;
-- só as funções que as políticas usam; as que alteram dados ficam fechadas
grant execute on function app.funcao(), app.eh_equipe(), app.eh_admin(), app.acesso_em(public.tela), app.pode_ver(public.tela), app.pode_editar(public.tela),
  app.meu_parceiro(), app.tem_direito(uuid, public.direito_parceiro), app.ve_campanha(uuid), app.situacao_cliente(uuid) to authenticated;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end
$$;
revoke select on public.convites, public.auditoria from authenticated;
grant select (id, parceiro_id, criado_em, criado_por, expira_em, usado_em, revogado_em) on public.convites to authenticated;
grant select on public.auditoria to authenticated;
grant select on public.pagamentos_situacao to authenticated;

/* ---------------- Leitura ---------------- */

-- regras do programa: qualquer pessoa com acesso
do $$
declare t text;
begin
  foreach t in array array['configuracoes','direitos_inadimplencia','niveis','recorrencia_faixas','etapas_pagamento'] loop
    execute format('create policy ler on public.%I for select to authenticated using ((select app.eh_equipe()) or (select app.meu_parceiro()) is not null)', t);
  end loop;
end
$$;
-- o aviso de privacidade e as regras aparecem na tela do convite, antes do login
grant select on public.documentos to anon;
create policy ler on public.documentos for select to anon, authenticated using (true);

create policy ler on public.equipe for select to authenticated using (id = (select auth.uid()) or (select app.eh_equipe()));
create policy ler on public.permissoes for select to authenticated using ((select app.eh_equipe()));
create policy ler on public.auditoria for select to authenticated using ((select app.eh_admin()));

create policy ler on public.parceiros for select to authenticated using (id = (select app.meu_parceiro()) or (select app.eh_equipe()));
create policy ler on public.convites for select to authenticated using ((select app.pode_ver('parceiros')));

-- do próprio parceiro, ou da equipe com acesso à tela
do $$
declare r record;
begin
  for r in select * from (values
    ('aceites', array['parceiros']), ('niveis_concedidos', array['parceiros', 'indicacoes', 'pagamentos', 'premios']),
    ('consorcios', array['parceiros', 'campanhas', 'premios']), ('interesses_cliente', array['parceiros']),
    ('indicacoes', array['indicacoes', 'pagamentos', 'relatorios']), ('bonificacoes', array['pagamentos', 'relatorios']),
    ('campanha_liberacoes', array['campanhas', 'parceiros']), ('sugestoes_campanha', array['campanhas']),
    ('beneficio_concessoes', array['premios', 'parceiros'])
  ) v(tabela, telas) loop
    execute format('create policy ler on public.%I for select to authenticated using (parceiro_id = (select app.meu_parceiro()) or %s)', r.tabela,
      (select string_agg(format('(select app.pode_ver(%L))', x), ' or ') from unnest(r.telas) x));
  end loop;
end
$$;
-- o parceiro lê os outros resultados só pela função ranking_campanha, sem sobrenome
create policy ler on public.campanha_resultados for select to authenticated using (parceiro_id = (select app.meu_parceiro()) or (select app.pode_ver('campanhas')));

create policy ler on public.atrasos for select to authenticated using (
  (select app.pode_ver('parceiros')) or (select app.pode_ver('campanhas')) or exists (select 1 from public.consorcios c where c.id = consorcio_id and c.parceiro_id = (select app.meu_parceiro())));
create policy ler on public.contratos for select to authenticated using (
  (select app.pode_ver('indicacoes')) or (select app.pode_ver('pagamentos')) or (select app.pode_ver('relatorios')) or exists (select 1 from public.indicacoes i where i.id = indicacao_id and i.parceiro_id = (select app.meu_parceiro())));
create policy ler on public.contrato_parcelas for select to authenticated using (
  (select app.pode_ver('indicacoes')) or (select app.pode_ver('pagamentos')) or exists (select 1 from public.contratos c join public.indicacoes i on i.id = c.indicacao_id where c.id = contrato_id and i.parceiro_id = (select app.meu_parceiro())));
create policy ler on public.pagamentos for select to authenticated using (
  (select app.pode_ver('pagamentos')) or (select app.pode_ver('relatorios')) or exists (select 1 from public.bonificacoes b where b.id = bonificacao_id and b.parceiro_id = (select app.meu_parceiro())));
create policy ler on public.indicacao_eventos for select to authenticated using (
  (select app.pode_ver('indicacoes')) or (visivel_parceiro and exists (select 1 from public.indicacoes i where i.id = indicacao_id and i.parceiro_id = (select app.meu_parceiro()))));

create policy ler on public.campanhas for select to authenticated using ((select app.pode_ver('campanhas')) or app.ve_campanha(id));
create policy ler on public.campanha_niveis for select to authenticated using ((select app.pode_ver('campanhas')) or app.ve_campanha(campanha_id));
create policy ler on public.beneficios for select to authenticated using ((select app.pode_ver('premios')) or (ativo and app.situacao_cliente((select app.meu_parceiro())) = 'ativo'));

create policy ler on public.notificacoes for select to authenticated using (usuario_id = (select auth.uid()));
create policy ler on public.emails for select to authenticated using ((select app.pode_ver('parceiros')));
create policy ler on public.preferencias for select to authenticated using (usuario_id = (select auth.uid()));

/* ---------------- Escrita direta (o resto passa pelas funções) ---------------- */

do $$
declare r record;
begin
  for r in select * from (values
    ('permissoes', 'admin', 'insert, update, delete'), ('direitos_inadimplencia', 'admin', 'insert, update'),
    ('niveis', 'premios', 'insert, update, delete'), ('beneficios', 'premios', 'insert, update, delete'),
    ('beneficio_concessoes', 'premios', 'insert, update, delete'), ('consorcios', 'parceiros', 'insert, update, delete'),
    ('atrasos', 'parceiros', 'insert, update, delete'), ('campanha_niveis', 'campanhas', 'insert, delete'), ('campanha_liberacoes', 'parceiros', 'insert, delete')
  ) v(tabela, tela, acoes) loop
    execute format('grant %s on public.%I to authenticated', r.acoes, r.tabela);
    execute format('create policy escrever on public.%I for all to authenticated using ((select app.pode_editar(%L))) with check ((select app.pode_editar(%L)))', r.tabela, r.tela, r.tela);
  end loop;
end
$$;

grant update (whatsapp, email_avisos, tolerancia_inadimplencia_dias, max_atrasos_beneficio, convite_validade_dias, atualizado_em) on public.configuracoes to authenticated;
create policy mudar on public.configuracoes for update to authenticated using ((select app.pode_editar('admin'))) with check ((select app.pode_editar('admin')));

-- login novo da equipe é criado pelo servidor; aqui o admin muda nome, função e situação
grant update (nome, funcao, ativo), delete on public.equipe to authenticated;
create policy mudar on public.equipe for update to authenticated using ((select app.eh_admin())) with check ((select app.eh_admin()));
create policy excluir on public.equipe for delete to authenticated using ((select app.eh_admin()));

grant insert (nome, telefone, email, cidade, nascimento, criado_por), update (nome, telefone, cidade, nascimento, foto_path, bloqueado), delete on public.parceiros to authenticated;
create policy criar on public.parceiros for insert to authenticated with check ((select app.pode_editar('parceiros')));
create policy mudar on public.parceiros for update to authenticated using ((select app.pode_editar('parceiros'))) with check ((select app.pode_editar('parceiros')));
create policy excluir on public.parceiros for delete to authenticated using ((select app.pode_editar('parceiros')));
grant delete on public.niveis_concedidos to authenticated;
create policy excluir on public.niveis_concedidos for delete to authenticated using ((select app.pode_editar('parceiros')));
grant update (atendido_em, atendido_por) on public.interesses_cliente to authenticated;
create policy mudar on public.interesses_cliente for update to authenticated using ((select app.pode_editar('parceiros'))) with check ((select app.pode_editar('parceiros')));

alter table public.indicacoes alter column criado_por set default auth.uid();
grant insert (parceiro_id, origem, nome, telefone, quem_e, email, credito, tipo_bem, genero, idade, consentimento_em),
  update (parceiro_id, nome, telefone, quem_e, email, credito, tipo_bem, genero, idade), delete on public.indicacoes to authenticated;
create policy criar on public.indicacoes for insert to authenticated with check (
  (origem = 'equipe' and (select app.pode_editar('indicacoes')))
  or (origem = 'parceiro' and parceiro_id = (select app.meu_parceiro()) and app.tem_direito(parceiro_id, 'indicar')));
create policy mudar on public.indicacoes for update to authenticated using ((select app.pode_editar('indicacoes'))) with check ((select app.pode_editar('indicacoes')));
create policy excluir on public.indicacoes for delete to authenticated using ((select app.pode_editar('indicacoes')));

-- depois do contrato, trocar o parceiro mexeria em nível e dinheiro já contados
create function app.travar_parceiro_da_indicacao() returns trigger language plpgsql set search_path = '' as
$$
begin
  if old.convertido_em is not null and new.parceiro_id is distinct from old.parceiro_id then raise exception 'Esta indicação já tem contrato: exclua o contrato antes de trocar o parceiro.'; end if;
  return new;
end
$$;
create trigger travar_parceiro before update of parceiro_id on public.indicacoes for each row execute function app.travar_parceiro_da_indicacao();

alter table public.indicacao_eventos alter column autor_id set default auth.uid();
grant insert (indicacao_id, tipo, texto, visivel_parceiro, canal), update (texto, visivel_parceiro), delete on public.indicacao_eventos to authenticated;
create policy criar on public.indicacao_eventos for insert to authenticated with check (tipo in ('contato', 'sem_resposta', 'nota') and (select app.pode_editar('indicacoes')));
create policy mudar on public.indicacao_eventos for update to authenticated using ((select app.pode_editar('indicacoes'))) with check ((select app.pode_editar('indicacoes')));
create policy excluir on public.indicacao_eventos for delete to authenticated using (tipo in ('contato', 'sem_resposta', 'nota') and (select app.pode_editar('indicacoes')));

grant insert (nome, premio, descricao, imagem_path, tipo_premio, valor_premio, periodicidade, renovar, inicio, fim, ganhadores, min_conversoes),
  update (nome, premio, descricao, imagem_path, tipo_premio, valor_premio, periodicidade, renovar, inicio, fim, ganhadores, min_conversoes), delete on public.campanhas to authenticated;
create policy criar on public.campanhas for insert to authenticated with check ((select app.pode_editar('campanhas')));
create policy mudar on public.campanhas for update to authenticated using ((select app.pode_editar('campanhas')) and apurada_em is null) with check ((select app.pode_editar('campanhas')));
create policy excluir on public.campanhas for delete to authenticated using ((select app.pode_editar('campanhas')) and apurada_em is null);
grant update (premio_entregue_em) on public.campanha_resultados to authenticated;
create policy mudar on public.campanha_resultados for update to authenticated using ((select app.pode_editar('campanhas')) and situacao = 'ganhador') with check ((select app.pode_editar('campanhas')));
grant update (lida_em) on public.sugestoes_campanha to authenticated;
create policy mudar on public.sugestoes_campanha for update to authenticated using ((select app.pode_editar('campanhas'))) with check ((select app.pode_editar('campanhas')));

grant update (lida_em) on public.notificacoes to authenticated;
create policy mudar on public.notificacoes for update to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
grant insert, update, delete on public.preferencias to authenticated;
create policy escrever on public.preferencias for all to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

/* ---------------- Funções abertas ---------------- */

grant execute on function
  public.ranking_campanha(uuid), public.mover_etapa(uuid, public.etapa_indicacao, text), public.registrar_contrato(uuid, numeric, date, date),
  public.corrigir_contrato(uuid, numeric), public.excluir_contrato(uuid), public.confirmar_parcela(uuid, integer, date), public.marcar_contrato_em_atraso(uuid, date),
  public.cancelar_contrato(uuid, date), public.registrar_pagamento(uuid, date), public.ajustar_bonificacao(uuid, numeric, text), public.conceder_nivel(uuid, uuid, text),
  public.salvar_etapas_pagamento(jsonb), public.salvar_recorrencia(jsonb), public.publicar_documento(public.documento_programa, text), public.criar_convite(uuid),
  public.atualizar_meu_perfil(text, text, date, text), public.concluir_tour(), public.quero_ser_cliente(), public.sugerir_campanha(text),
  public.publicar_campanha(uuid), public.apurar_campanha(uuid)
to authenticated;
grant execute on function public.ver_convite(text) to anon, authenticated;
grant execute on all functions in schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant usage on schema app to service_role;
grant execute on all functions in schema app to service_role;

/* ---------------- Fotos e tempo real ---------------- */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('campanhas', 'campanhas', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('fotos', 'fotos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "campanhas: equipe envia" on storage.objects for insert to authenticated with check (bucket_id = 'campanhas' and (select app.pode_editar('campanhas')));
create policy "campanhas: equipe lista" on storage.objects for select to authenticated using (bucket_id = 'campanhas' and (select app.pode_ver('campanhas')));
create policy "campanhas: equipe apaga" on storage.objects for delete to authenticated using (bucket_id = 'campanhas' and (select app.pode_editar('campanhas')));
-- a pasta é o id do parceiro
create policy "fotos: ver" on storage.objects for select to authenticated using (bucket_id = 'fotos' and ((select app.eh_equipe()) or split_part(name, '/', 1) = (select app.meu_parceiro())::text));
create policy "fotos: enviar" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and ((select app.pode_editar('parceiros')) or split_part(name, '/', 1) = (select app.meu_parceiro())::text));
create policy "fotos: apagar" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and ((select app.pode_editar('parceiros')) or split_part(name, '/', 1) = (select app.meu_parceiro())::text));

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notificacoes, public.indicacoes, public.indicacao_eventos, public.contratos, public.pagamentos, public.campanhas, public.parceiros;
  end if;
end
$$;
