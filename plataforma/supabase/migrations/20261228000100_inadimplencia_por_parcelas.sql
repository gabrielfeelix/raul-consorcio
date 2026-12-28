-- Pedido do Raul em 28/12/2026: inadimplência contada em parcelas (não mais em dias), sem adicional de
-- recorrência, e o parceiro lê só as regras que são dele.

/* ---------------- Inadimplência por parcelas ---------------- */

alter table public.configuracoes add column parcelas_inadimplencia integer not null default 2 check (parcelas_inadimplencia between 1 and 12);
comment on column public.configuracoes.parcelas_inadimplencia is 'Com quantas parcelas sem pagar, no mesmo consórcio, o parceiro sai das campanhas em aberto.';
grant update (parcelas_inadimplencia) on public.configuracoes to authenticated;

-- "contar" e "premiar" viraram uma coisa só: estar ou não na campanha
delete from public.direitos_inadimplencia where direito = 'contar_campanhas';

drop function public.ranking_campanha(uuid);
drop function app.ranking(uuid);
drop function app.periodos_inadimplente(uuid, date);

create function app.parcelas_inadimplencia() returns integer language sql stable security definer set search_path = '' as
$$ select parcelas_inadimplencia from public.configuracoes $$;

create or replace function app.inadimplente_em(p_parceiro uuid, p_dia date) returns boolean language sql stable security definer set search_path = '' as
$$
  select exists (
    select 1 from public.atrasos a join public.consorcios c on c.id = a.consorcio_id
    where c.parceiro_id = p_parceiro and a.vencimento <= p_dia and (a.regularizado_em is null or a.regularizado_em > p_dia)
    group by c.id having count(*) >= app.parcelas_inadimplencia()
  )
$$;

-- Fica fora da campanha quem, durante ela, deixa de pagar uma parcela e com isso chega ao limite.
-- Pagar depois não devolve a vaga, mas a campanha que começar em seguida parte limpa.
create function app.fora_por_inadimplencia(p_parceiro uuid, p_inicio date, p_ate date) returns boolean language sql stable security definer set search_path = '' as
$$
  select exists (
    select 1 from public.atrasos a join public.consorcios c on c.id = a.consorcio_id
    where c.parceiro_id = p_parceiro and a.vencimento between p_inicio and p_ate
      and (select count(*) from public.atrasos b where b.consorcio_id = a.consorcio_id and b.vencimento <= a.vencimento
        and (b.regularizado_em is null or b.regularizado_em > a.vencimento)) >= app.parcelas_inadimplencia()
  )
$$;

create or replace function app.tem_direito(p_parceiro uuid, p_direito public.direito_parceiro) returns boolean language sql stable security definer set search_path = '' as
$$ select not app.inadimplente_em(p_parceiro, app.hoje()) or app.direito_depois(p_direito) $$;

alter table public.direitos_inadimplencia drop column vale_na_tolerancia;
drop function app.tolerancia();
alter table public.configuracoes drop column tolerancia_inadimplencia_dias;

-- Ranking: mais conversões; empate, menos parcelas em atraso no período; depois, quem chegou primeiro.
create function app.ranking(p_campanha uuid)
returns table (parceiro_id uuid, posicao integer, conversoes integer, atrasos integer, atingiu_em date, situacao public.situacao_resultado)
language sql stable security definer set search_path = '' as
$$
  with c as (select *, least(fim, app.hoje()) as corte from public.campanhas where id = p_campanha),
  soma as (
    select p.id,
      count(i.id)::integer as conversoes,
      max(i.convertido_em) as atingiu_em,
      (select count(*)::integer from public.atrasos a join public.consorcios q on q.id = a.consorcio_id
        where q.parceiro_id = p.id and a.vencimento between c.inicio and c.corte
          and coalesce(a.regularizado_em, 'infinity'::date) > a.vencimento) as atrasos,
      not app.direito_depois('premiacoes') and app.fora_por_inadimplencia(p.id, c.inicio, c.corte) as fora,
      c.min_conversoes, c.ganhadores
    from c cross join public.parceiros p
    left join public.indicacoes i on i.parceiro_id = p.id and i.convertido_em between c.inicio and c.fim
    where app.participa(p_campanha, p.id)
    group by p.id, c.inicio, c.corte, c.min_conversoes, c.ganhadores
  ),
  ordem as (
    select s.*, row_number() over (order by s.fora, s.conversoes desc, s.atrasos, s.atingiu_em nulls last, s.id)::integer as pos
    from soma s
  )
  select o.id, o.pos, o.conversoes, o.atrasos, o.atingiu_em,
    case
      when o.fora then 'desclassificado'
      when o.conversoes < o.min_conversoes then 'abaixo_do_minimo'
      when o.pos <= o.ganhadores then 'ganhador'
      else 'classificado'
    end::public.situacao_resultado
  from ordem o
$$;

-- O que o app lê. O parceiro vê os outros só pelo primeiro nome e a inicial do sobrenome.
create function public.ranking_campanha(p_campanha uuid)
returns table (posicao integer, nome text, conversoes integer, situacao public.situacao_resultado, eu boolean, parceiro_id uuid)
language plpgsql stable security definer set search_path = '' as
$$
declare
  v_equipe boolean := app.pode_ver('campanhas');
  v_eu uuid := app.meu_parceiro();
begin
  if not v_equipe and not (app.ve_campanha(p_campanha) and app.tem_direito(v_eu, 'ver_ranking')) then
    raise exception 'Sem acesso a esta campanha.' using errcode = '42501';
  end if;
  return query
    with r as (
      select x.parceiro_id, x.posicao, x.conversoes, x.situacao from public.campanha_resultados x where x.campanha_id = p_campanha
      union all
      select y.parceiro_id, y.posicao, y.conversoes, y.situacao from app.ranking(p_campanha) y
      where not exists (select 1 from public.campanha_resultados z where z.campanha_id = p_campanha)
    )
    select r.posicao,
      case when v_equipe or p.id = v_eu then p.nome
        else split_part(btrim(p.nome), ' ', 1)
          || case when btrim(p.nome) like '% %' then ' ' || left(regexp_replace(btrim(p.nome), '^.*\s', ''), 1) || '.' else '' end end,
      r.conversoes, r.situacao,
      coalesce(p.id = v_eu, false),
      case when v_equipe then p.id end
    from r join public.parceiros p on p.id = r.parceiro_id
    order by r.posicao;
end
$$;

revoke execute on function public.ranking_campanha(uuid), app.ranking(uuid), app.fora_por_inadimplencia(uuid, date, date), app.parcelas_inadimplencia() from public;
grant execute on function public.ranking_campanha(uuid) to authenticated, service_role;
grant execute on function app.ranking(uuid), app.fora_por_inadimplencia(uuid, date, date), app.parcelas_inadimplencia() to service_role;

/* ---------------- Sem adicional de recorrência ---------------- */

-- a conta continua no banco e devolve zero sem faixas; o app não mostra mais
delete from public.recorrencia_faixas where true;
update public.campanhas set descricao = replace(descricao, ' O adicional de recorrência não dobra.', '');

/* ---------------- Textos que o parceiro lê ---------------- */

insert into public.documentos (tipo, versao, texto) values
  ('programa', (select coalesce(max(versao), 0) + 1 from public.documentos where tipo = 'programa'), $programa$# Se você é cliente do Raul

- Recebe bonificação em dinheiro por cada pessoa indicada que contratar um consórcio.
- Evolui entre os níveis e recebe mais a cada nível.
- Participa das campanhas e concorre às premiações.

## Parcelas do seu consórcio

- Pagou em dia: participa das campanhas e recebe as bonificações normalmente.
- Deixou de pagar 1 parcela: nada muda.
- Deixou de pagar 2 parcelas: continua recebendo as bonificações, mas sai das campanhas que estão em aberto. Quando começar uma campanha nova, você volta a participar.

## Se cancelar o consórcio

- Sai das campanhas e deixa de concorrer às premiações.
- Continua recebendo as bonificações que já conquistou.
- Pode continuar indicando, com o mesmo nível e histórico.

## Se quitar o consórcio

- Continua nas campanhas que já tinham começado e mantém o direito ao prêmio.
- Não entra nas campanhas que começarem depois.
- Pode continuar indicando, com o mesmo nível e histórico.

# Se você ainda não é cliente

- Não precisa contratar um consórcio para indicar.
- Começa no nível Bronze e evolui pelos mesmos cinco níveis: Bronze, Prata, Gold, Black e Platinum.
- Recebe a bonificação em dinheiro do nível em que estiver.
- Se contratar um consórcio, mantém o nível, o histórico e os valores a receber, e passa a participar das próximas campanhas.

# Bonificações e níveis

## Quanto você recebe

- A bonificação é um valor a cada R$ 100 mil da carta contratada, conforme o seu nível.
- O nível depende de quantas pessoas indicadas por você contrataram. Uma pessoa com várias cotas conta uma vez para o nível, mas o crédito total conta para a bonificação.
- A venda que faz você subir de nível é paga pelo nível anterior. As próximas já pagam pelo novo.
- O nível conquistado é permanente.

## Quando você recebe

- A bonificação é registrada quando a pessoa indicada paga a 1ª parcela.
- Metade é liberada com a 2ª parcela confirmada e a outra metade com a 4ª.
- Se a pessoa indicada atrasar as parcelas, o pagamento fica suspenso até ela regularizar.
- Se ela cancelar o consórcio, o que ainda não foi pago deixa de existir. O que você já recebeu continua seu.$programa$),
  ('campanhas', (select coalesce(max(versao), 0) + 1 from public.documentos where tipo = 'campanhas'), $campanhas$## Quem participa
- Clientes do Raul, dos níveis indicados em cada campanha.
- Quem vira cliente participa das campanhas que começarem depois da contratação.

## O que conta
- Contam as pessoas indicadas que contrataram dentro do período da campanha. Cada pessoa conta uma vez.
- Vence quem tiver mais conversões. No empate, vence quem teve menos parcelas em atraso no período e, depois, quem chegou primeiro ao número final.
- Cada edição começa do zero, e as campanhas correm em separado.

## Parcelas do seu consórcio
- Com até 1 parcela sem pagar, você participa normalmente.
- Com 2 parcelas sem pagar, você sai das campanhas que estão em aberto. As bonificações continuam.
- Quando começar uma campanha nova, você volta a participar.

## Consórcio quitado ou cancelado
- Quem quitar o consórcio continua nas campanhas que já tinham começado e mantém o direito ao prêmio.
- Quem cancelar o consórcio sai das campanhas na hora.

## Prêmio
- O prêmio da campanha vem além da bonificação do nível; a bonificação não muda.
- O Raul entra em contato para combinar a entrega.$campanhas$);
