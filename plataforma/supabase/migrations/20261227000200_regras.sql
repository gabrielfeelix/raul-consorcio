-- RC Connect: quem é quem, e as contas do programa.
-- Tudo aqui é "security definer" com search_path vazio: roda por cima do RLS sem abrir brecha.

create function app.hoje() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'America/Sao_Paulo')::date $$;

/* ---------------- Identidade e permissão ---------------- */

create function app.funcao() returns public.funcao_equipe language sql stable security definer set search_path = '' as
$$ select funcao from public.equipe where id = (select auth.uid()) and ativo $$;

create function app.eh_equipe() returns boolean language sql stable security definer set search_path = '' as
$$ select app.funcao() is not null $$;

create function app.eh_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(app.funcao() = 'admin', false) $$;

create function app.acesso_em(p_tela public.tela) returns public.acesso language sql stable security definer set search_path = '' as
$$
  select case
    when app.funcao() is null then 'nenhum'::public.acesso
    when app.funcao() = 'admin' then 'editar'::public.acesso
    else coalesce((select acesso from public.permissoes where funcao = app.funcao() and tela = p_tela), 'nenhum'::public.acesso)
  end
$$;

create function app.pode_ver(p_tela public.tela) returns boolean language sql stable security definer set search_path = '' as
$$ select app.acesso_em(p_tela) <> 'nenhum' $$;

create function app.pode_editar(p_tela public.tela) returns boolean language sql stable security definer set search_path = '' as
$$ select app.acesso_em(p_tela) = 'editar' $$;

create function app.exigir_edicao(p_tela public.tela) returns void language plpgsql stable security definer set search_path = '' as
$$
begin
  if not app.pode_editar(p_tela) then
    raise exception 'Sua função não pode fazer isto.' using errcode = '42501';
  end if;
end
$$;

-- bloqueado não é ninguém: perde leitura e escrita na hora, mesmo com a sessão aberta
create function app.meu_parceiro() returns uuid language sql stable security definer set search_path = '' as
$$ select id from public.parceiros where usuario_id = (select auth.uid()) and not bloqueado $$;

create function app.exigir_parceiro() returns uuid language plpgsql stable security definer set search_path = '' as
$$
declare v uuid := app.meu_parceiro();
begin
  if v is null then raise exception 'Acesso só para parceiros.' using errcode = '42501'; end if;
  return v;
end
$$;

/* ---------------- Níveis ---------------- */

create function app.conversoes(p_parceiro uuid) returns integer language sql stable security definer set search_path = '' as
$$ select count(*)::integer from public.indicacoes where parceiro_id = p_parceiro and convertido_em is not null $$;

-- conversões que valem para o nível: as reais mais as creditadas numa concessão
create function app.pontos_nivel(p_parceiro uuid) returns integer language sql stable security definer set search_path = '' as
$$
  select app.conversoes(p_parceiro)
    + coalesce((select sum(conversoes_creditadas) from public.niveis_concedidos where parceiro_id = p_parceiro), 0)::integer
$$;

create function app.nivel_por_pontos(p_pontos integer) returns uuid language sql stable security definer set search_path = '' as
$$ select id from public.niveis where min_conversoes <= p_pontos order by min_conversoes desc limit 1 $$;

create function app.nivel_do_parceiro(p_parceiro uuid) returns uuid language sql stable security definer set search_path = '' as
$$ select app.nivel_por_pontos(app.pontos_nivel(p_parceiro)) $$;

/* ---------------- Recorrência ---------------- */

create function app.inicio_bimestre(p_dia date) returns date language sql immutable set search_path = '' as
$$ select make_date(extract(year from p_dia)::integer, ((extract(month from p_dia)::integer - 1) / 2) * 2 + 1, 1) $$;

create function app.adicional_recorrencia(p_parceiro uuid, p_dia date) returns numeric language sql stable security definer set search_path = '' as
$$
  select coalesce((
    select f.adicional_pct
    from public.recorrencia_faixas f
    where f.min_conversoes <= (
      select count(*) from public.indicacoes i
      where i.parceiro_id = p_parceiro
        and i.convertido_em >= (app.inicio_bimestre(p_dia) - interval '2 months')::date
        and i.convertido_em < app.inicio_bimestre(p_dia)
    )
    order by f.min_conversoes desc limit 1
  ), 0)
$$;

/* ---------------- Cliente, indicador e inadimplência ---------------- */

create function app.cliente_desde(p_parceiro uuid) returns date language sql stable security definer set search_path = '' as
$$ select min(contratado_em) from public.consorcios where parceiro_id = p_parceiro and situacao <> 'cancelado' $$;

-- ativo se algum está ativo; senão quitado se algum foi quitado; senão cancelado. Nulo: nunca foi cliente.
create function app.situacao_cliente(p_parceiro uuid) returns public.situacao_consorcio language sql stable security definer set search_path = '' as
$$
  select situacao from public.consorcios where parceiro_id = p_parceiro
  order by case situacao when 'ativo' then 0 when 'quitado' then 1 else 2 end limit 1
$$;

-- dia em que deixou de ter consórcio ativo por quitação
create function app.quitou_em(p_parceiro uuid) returns date language sql stable security definer set search_path = '' as
$$
  select case when app.situacao_cliente(p_parceiro) = 'quitado'
    then (select max(encerrado_em) from public.consorcios where parceiro_id = p_parceiro and situacao = 'quitado') end
$$;

create function app.tolerancia() returns integer language sql stable security definer set search_path = '' as
$$ select tolerancia_inadimplencia_dias from public.configuracoes $$;

create function app.direito_depois(p_direito public.direito_parceiro) returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce((select vale_depois from public.direitos_inadimplencia where direito = p_direito), true) $$;

-- períodos de atraso que passaram da tolerância (o aberto vai até o infinito)
create function app.periodos_inadimplente(p_parceiro uuid, p_dia date default app.hoje())
returns table (de date, ate date) language sql stable security definer set search_path = '' as
$$
  select a.vencimento, coalesce(a.regularizado_em, 'infinity'::date)
  from public.atrasos a join public.consorcios c on c.id = a.consorcio_id
  where c.parceiro_id = p_parceiro and a.vencimento <= p_dia
    and least(coalesce(a.regularizado_em, p_dia), p_dia) - a.vencimento > app.tolerancia()
$$;

create function app.inadimplente_em(p_parceiro uuid, p_dia date) returns boolean language sql stable security definer set search_path = '' as
$$
  select exists (
    select 1 from public.atrasos a join public.consorcios c on c.id = a.consorcio_id
    where c.parceiro_id = p_parceiro and p_dia - a.vencimento > app.tolerancia()
      and (a.regularizado_em is null or a.regularizado_em > p_dia)
  )
$$;

-- direitos que a tabela de inadimplência pode suspender hoje
create function app.tem_direito(p_parceiro uuid, p_direito public.direito_parceiro) returns boolean language sql stable security definer set search_path = '' as
$$
  select case
    when app.inadimplente_em(p_parceiro, app.hoje()) then app.direito_depois(p_direito)
    when exists (select 1 from public.atrasos a join public.consorcios c on c.id = a.consorcio_id
                 where c.parceiro_id = p_parceiro and a.regularizado_em is null and a.vencimento < app.hoje())
      then coalesce((select vale_na_tolerancia from public.direitos_inadimplencia where direito = p_direito), true)
    else true
  end
$$;

/* ---------------- Campanhas ---------------- */

-- Quem disputa: liberado pelo Raul; ou cliente desde antes do começo, do nível certo, que não cancelou
-- nem quitou antes de a campanha começar.
create function app.participa(p_campanha uuid, p_parceiro uuid) returns boolean language sql stable security definer set search_path = '' as
$$
  select exists (select 1 from public.campanha_liberacoes where campanha_id = p_campanha and parceiro_id = p_parceiro)
  or exists (
    select 1 from public.campanhas c
    where c.id = p_campanha
      and app.situacao_cliente(p_parceiro) in ('ativo', 'quitado')
      and app.cliente_desde(p_parceiro) <= c.inicio
      and coalesce(app.quitou_em(p_parceiro) >= c.inicio, true)
      and (not exists (select 1 from public.campanha_niveis n where n.campanha_id = c.id)
        or exists (select 1 from public.campanha_niveis n where n.campanha_id = c.id and n.nivel_id = app.nivel_do_parceiro(p_parceiro)))
  )
$$;

create function app.ve_campanha(p_campanha uuid) returns boolean language sql stable security definer set search_path = '' as
$$
  select app.meu_parceiro() is not null
    and exists (select 1 from public.campanhas where id = p_campanha and publicada_em is not null)
    and app.participa(p_campanha, app.meu_parceiro())
    and app.tem_direito(app.meu_parceiro(), 'ver_campanhas')
$$;

-- Ranking: mais conversões; empate, menos parcelas em atraso no período; depois, quem chegou primeiro.
create function app.ranking(p_campanha uuid)
returns table (parceiro_id uuid, posicao integer, conversoes integer, atrasos integer, atingiu_em date, situacao public.situacao_resultado, descontadas integer)
language sql stable security definer set search_path = '' as
$$
  with c as (select * from public.campanhas where id = p_campanha),
  corte as (select least((select fim from c), app.hoje()) as dia),
  conta as (
    select p.id,
      i.convertido_em,
      app.direito_depois('contar_campanhas') or not exists (
        select 1 from app.periodos_inadimplente(p.id, app.hoje()) x where i.convertido_em between x.de and x.ate
      ) as vale
    from public.parceiros p
    left join public.indicacoes i on i.parceiro_id = p.id
      and i.convertido_em between (select inicio from c) and (select fim from c)
    where app.participa(p_campanha, p.id)
  ),
  soma as (
    select k.id,
      count(k.convertido_em) filter (where k.vale)::integer as conversoes,
      count(k.convertido_em) filter (where not k.vale)::integer as descontadas,
      max(k.convertido_em) filter (where k.vale) as atingiu_em,
      (select count(*)::integer from public.atrasos a join public.consorcios q on q.id = a.consorcio_id
        where q.parceiro_id = k.id and a.vencimento between (select inicio from c) and (select dia from corte)
          and coalesce(a.regularizado_em, 'infinity'::date) > a.vencimento) as atrasos,
      not app.direito_depois('premiacoes') and app.inadimplente_em(k.id, (select dia from corte)) as fora
    from conta k group by k.id
  ),
  ordem as (
    select s.*,
      s.conversoes >= (select min_conversoes from c) as minimo,
      row_number() over (order by s.fora, s.conversoes desc, s.atrasos, s.atingiu_em nulls last, s.id)::integer as pos
    from soma s
  )
  select o.id, o.pos, o.conversoes, o.atrasos, o.atingiu_em,
    case
      when o.fora then 'desclassificado'
      when not o.minimo then 'abaixo_do_minimo'
      when o.pos <= (select ganhadores from c) then 'ganhador'
      else 'classificado'
    end::public.situacao_resultado,
    o.descontadas
  from ordem o
$$;

-- O que o app lê. O parceiro vê os outros só pelo primeiro nome e a inicial do sobrenome.
create function public.ranking_campanha(p_campanha uuid)
returns table (posicao integer, nome text, conversoes integer, situacao public.situacao_resultado, descontadas integer, eu boolean, parceiro_id uuid)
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
      select x.parceiro_id, x.posicao, x.conversoes, x.situacao, 0 as descontadas from public.campanha_resultados x where x.campanha_id = p_campanha
      union all
      select y.parceiro_id, y.posicao, y.conversoes, y.situacao, y.descontadas from app.ranking(p_campanha) y
      where not exists (select 1 from public.campanha_resultados z where z.campanha_id = p_campanha)
    )
    select r.posicao,
      case when v_equipe or p.id = v_eu then p.nome
        else split_part(btrim(p.nome), ' ', 1)
          || case when btrim(p.nome) like '% %' then ' ' || left(regexp_replace(btrim(p.nome), '^.*\s', ''), 1) || '.' else '' end end,
      r.conversoes, r.situacao,
      case when v_equipe or p.id = v_eu then r.descontadas end,
      coalesce(p.id = v_eu, false),
      case when v_equipe then p.id end
    from r join public.parceiros p on p.id = r.parceiro_id
    order by r.posicao;
end
$$;
