// Sobe as migrations num Postgres em memória (PGlite) e testa regras e permissões.
// Rodar: npm test (dentro de plataforma/supabase)
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'

const pasta = new URL('../migrations/', import.meta.url)
let db
const u = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const [RAUL, LORENA, FIN, ANA, BIA] = [1, 2, 3, 11, 12].map(u)

// executa como a pessoa logada, com o RLS valendo
async function como(usuario, sql, params = [], papel = 'authenticated') {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? ''])
    await tx.exec(`set local role ${papel}`)
    return (await tx.query(sql, params)).rows
  })
}
const sql = async (q, p = []) => (await db.query(q, p)).rows
const um = async (q, p) => Object.values((await sql(q, p))[0])[0]
const falha = (promessa, trecho) => assert.rejects(promessa, (e) => (assert.match(e.message, trecho), true))
const dia = (d) => um(`select (app.hoje() + $1::int)::text`, [d])

async function parceiro(nome, usuario, clienteHaDias) {
  const [p] = await como(LORENA, `insert into parceiros (nome, telefone, email) values ($1, '44999990000', $2) returning id`, [nome, `${nome.toLowerCase().replace(/\W/g, '')}@teste.com`])
  if (usuario) await sql(`update parceiros set usuario_id = $1 where id = $2`, [usuario, p.id])
  if (clienteHaDias != null) await como(LORENA, `insert into consorcios (parceiro_id, contratado_em, valor_parcela) values ($1, $2, 900)`, [p.id, await dia(-clienteHaDias)])
  return p.id
}
let seq = 0
async function indicacao(parceiroId) {
  const [i] = await como(LORENA, `insert into indicacoes (parceiro_id, origem, nome, telefone) values ($1, 'equipe', $2, '44988887777') returning id`, [parceiroId, `Pessoa ${++seq}`])
  return i.id
}
async function vender(parceiroId, valor = 100000, haDias = 0, ind) {
  const i = ind ?? (await indicacao(parceiroId))
  const d = await dia(-haDias)
  const [r] = await como(LORENA, `select registrar_contrato($1, $2, $3, $3) as id`, [i, valor, d])
  const [b] = await sql(`select b.*, n.nome as nivel from bonificacoes b join niveis n on n.id = b.nivel_id where contrato_id = $1 and origem = 'venda'`, [r.id])
  return { indicacao: i, contrato: r.id, bonif: b, pags: await sql(`select * from pagamentos where bonificacao_id = $1 order by ordem`, [b.id]) }
}

before(async () => {
  db = new PGlite()
  // o que o Supabase já traz pronto
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
    create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated; grant all on storage.objects to authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create publication supabase_realtime;`)
  for (const f of readdirSync(pasta).sort()) {
    try { await db.exec(readFileSync(new URL(f, pasta), 'utf8')) } catch (e) { throw new Error(`${f}: ${e.message}`) }
  }
  await sql(`insert into auth.users select x, x || '@teste.com' from unnest($1::uuid[]) x`, [[RAUL, LORENA, FIN, ANA, BIA]])
  await sql(`insert into equipe (id, nome, email, funcao) values ($1,'Raul','raul@t.com','admin'), ($2,'Lorena','lorena@t.com','equipe'), ($3,'Fin','fin@t.com','financeiro')`, [RAUL, LORENA, FIN])
})
after(() => db.close())

test('nível: a venda que promove paga pelo nível anterior', async () => {
  const p = await parceiro('Nivel Um')
  const niveis = []
  for (let k = 0; k < 4; k++) niveis.push((await vender(p)).bonif)
  assert.deepEqual(niveis.map((b) => b.nivel), ['Bronze', 'Bronze', 'Bronze', 'Prata'])
  assert.deepEqual(niveis.map((b) => Number(b.valor)), [150, 150, 150, 250])
})

test('várias cotas da mesma pessoa: uma conversão, crédito todo na bonificação', async () => {
  const p = await parceiro('Cotas')
  await vender(p); await vender(p)
  const a = await vender(p, 200000)
  const b = await vender(p, 300000, 0, a.indicacao)
  assert.equal(await um(`select app.conversoes($1)`, [p]), 3)
  assert.equal(b.bonif.nivel, 'Bronze')
  assert.equal(Number(a.bonif.valor) + Number(b.bonif.valor), 750)
})

test('recorrência: desligada por padrão; com faixas, conversões de um bimestre valem no seguinte', async () => {
  assert.equal(await um(`select count(*)::int from recorrencia_faixas`), 0)
  await como(RAUL, `select salvar_recorrencia('[{"min_conversoes":2,"adicional_pct":20}]')`)
  const p = await parceiro('Recorrente')
  const ini = await um(`select app.inicio_bimestre(app.hoje())::text`)
  const haDias = await um(`select app.hoje() - $1::date + 5`, [ini])
  await vender(p, 100000, haDias); await vender(p, 100000, haDias)
  const v = await vender(p)
  assert.equal(Number(v.bonif.adicional_pct), 20)
  assert.equal(Number(v.bonif.valor), 180)
  for (const [d, e] of [['2027-02-28', '2027-01-01'], ['2027-03-01', '2027-03-01'], ['2027-12-31', '2027-11-01']]) assert.equal(await um(`select app.inicio_bimestre($1)::text`, [d]), e)
  await como(RAUL, `select salvar_recorrencia('[]')`)
})

test('pagamento: metade na 2ª parcela, metade na 4ª, suspende e cancela', async () => {
  const p = await parceiro('Pagador')
  const v = await vender(p, 333333, 100)
  assert.deepEqual(v.pags.map((x) => x.parcela_gatilho), [2, 4])
  assert.equal(v.pags.reduce((s, x) => s + Number(x.valor), 0).toFixed(2), Number(v.bonif.valor).toFixed(2))
  const pagar = (k, d) => como(LORENA, `select registrar_pagamento($1, $2)`, [v.pags[k].id, d])
  const parcela = async (n) => como(LORENA, `select confirmar_parcela($1, $2, app_hoje.d) from (select $3::date as d) app_hoje`, [v.contrato, n, await dia(0)])
  const hoje = await dia(0)
  await falha(pagar(0, hoje), /confirmar a 2ª parcela/)
  await falha(parcela(2), /parcelas anteriores/)
  await parcela(1)
  assert.equal(await um(`select registrada_em is not null from bonificacoes where id = $1`, [v.bonif.id]), true)
  await parcela(2)
  await como(LORENA, `select marcar_contrato_em_atraso($1, $2)`, [v.contrato, hoje])
  await falha(pagar(0, hoje), /suspenso/)
  assert.equal(await um(`select situacao from pagamentos_situacao where id = $1`, [v.pags[0].id]), 'suspenso')
  await como(LORENA, `select marcar_contrato_em_atraso($1, null)`, [v.contrato])
  await pagar(0, hoje)
  await falha(como(LORENA, `select confirmar_parcela($1, 2, null)`, [v.contrato]), /já foi paga/)
  await falha(como(LORENA, `select excluir_contrato($1)`, [v.contrato]), /cancelamento/)
  await como(LORENA, `select cancelar_contrato($1, $2)`, [v.contrato, hoje])
  assert.deepEqual((await sql(`select situacao from pagamentos_situacao where bonificacao_id = $1 order by ordem`, [v.bonif.id])).map((x) => x.situacao), ['pago', 'cancelado'])
  assert.equal(await um(`select app.conversoes($1)`, [p]), 1)
  assert.equal(await um(`select etapa from indicacoes where id = $1`, [v.indicacao]), 'pago')
})

test('ajuste manual redistribui e não deixa menos do que já foi pago', async () => {
  const p = await parceiro('Ajuste')
  const v = await vender(p, 200000, 60)
  const hoje = await dia(0)
  for (const n of [1, 2]) await como(LORENA, `select confirmar_parcela($1, $2, $3)`, [v.contrato, n, hoje])
  await como(LORENA, `select registrar_pagamento($1, $2)`, [v.pags[0].id, hoje])
  await falha(como(LORENA, `select ajustar_bonificacao($1, 500, '')`, [v.bonif.id]), /motivo/)
  await falha(como(LORENA, `select ajustar_bonificacao($1, 100, 'x')`, [v.bonif.id]), /Já foram pagos R\$ 150,00/)
  await como(LORENA, `select ajustar_bonificacao($1, 500, 'negociado')`, [v.bonif.id])
  assert.deepEqual((await sql(`select valor from pagamentos where bonificacao_id = $1 order by ordem`, [v.bonif.id])).map((x) => Number(x.valor)), [150, 350])
})

test('excluir contrato lançado por engano desfaz a conversão', async () => {
  const p = await parceiro('Engano')
  const v = await vender(p)
  await como(LORENA, `select excluir_contrato($1)`, [v.contrato])
  assert.equal(await um(`select app.conversoes($1)`, [p]), 0)
  assert.equal(await um(`select etapa from indicacoes where id = $1`, [v.indicacao]), 'negociacao')
})

test('nível concedido vale, e subir a exigência não rebaixa ninguém', async () => {
  const p = await parceiro('Concedido')
  const nome = () => um(`select nome from niveis where id = app.nivel_do_parceiro($1)`, [p])
  const id = (n) => um(`select id from niveis where nome = $1`, [n])
  await como(LORENA, `select conceder_nivel($1, $2, 'negociação')`, [p, await id('Black')])
  assert.equal(await nome(), 'Black')
  await falha(como(LORENA, `select conceder_nivel($1, $2, 'x')`, [p, await id('Prata')]), /já está/)
  await como(RAUL, `update niveis set min_conversoes = 30 where nome = 'Black'`)
  assert.equal(await nome(), 'Black')
  await falha(como(RAUL, `delete from niveis where nome = 'Black'`), /Há parceiros|violates/)
  await falha(como(RAUL, `delete from niveis where nome = 'Bronze'`), /inicial/)
  await como(RAUL, `update niveis set min_conversoes = 28 where nome = 'Black'`)
})

test('ranking: elegibilidade, desempate, inadimplência, dobro e renovação', async () => {
  const [ini, fim] = [await dia(-60), await dia(-1)]
  const cliente = async (n) => parceiro(n, null, 400)
  const a = await cliente('Rank Alfa'), b = await cliente('Rank Beta'), c = await cliente('Rank Gama'), d = await cliente('Rank Delta')
  const novo = await parceiro('Rank Novo', null, 20), ind = await parceiro('Rank Indicador'), lib = await parceiro('Rank Liberado')
  const quit = await cliente('Rank Quitado'), canc = await cliente('Rank Cancelado')
  await como(LORENA, `update consorcios set situacao = 'quitado', encerrado_em = $2 where parceiro_id = $1`, [quit, await dia(-10)])
  await como(LORENA, `update consorcios set situacao = 'cancelado', encerrado_em = $2 where parceiro_id = $1`, [canc, await dia(-10)])
  const [camp] = await como(LORENA, `insert into campanhas (nome, premio, imagem_path, tipo_premio, periodicidade, renovar, inicio, fim, ganhadores, min_conversoes) values ('T', 'P', 'x.jpg', 'bonificacao_em_dobro', 'bimestral', true, $1, $2, 1, 2) returning id`, [ini, await dia(3)])
  await como(LORENA, `select publicar_campanha($1)`, [camp.id])
  await sql(`update campanhas set fim = $2 where id = $1`, [camp.id, fim])
  await como(LORENA, `insert into campanha_liberacoes (campanha_id, parceiro_id) values ($1, $2)`, [camp.id, lib])
  // empate a × b: b tem 1 atraso no período; c deixou 1 parcela sem pagar e segue; d chegou a 2 sem pagar, regularizou e mesmo assim está fora
  const va = await vender(a, 100000, 30); await vender(a, 100000, 5); await vender(b, 100000, 30); await vender(b, 100000, 20)
  for (const [q, v, r] of [[b, 25, 20], [c, 58, null], [d, 50, 5], [d, 20, 4]])
    await como(LORENA, `insert into atrasos (consorcio_id, vencimento, regularizado_em) select id, $2, $3 from consorcios where parceiro_id = $1`, [q, await dia(-v), r && (await dia(-r))])
  await vender(c, 100000, 40)
  for (const k of [30, 20, 10]) await vender(d, 100000, k)
  for (const x of [novo, ind, canc]) await vender(x, 100000, 5)
  await vender(lib, 100000, 5); await vender(quit, 100000, 5)
  await como(LORENA, `select apurar_campanha($1)`, [camp.id])
  const r = await sql(`select p.nome, r.posicao, r.conversoes, r.situacao from campanha_resultados r join parceiros p on p.id = r.parceiro_id where campanha_id = $1 and p.nome like 'Rank%' order by posicao`, [camp.id])
  const de = (n) => r.find((x) => x.nome === `Rank ${n}`)
  assert.deepEqual([de('Alfa').posicao, de('Alfa').situacao, de('Beta').posicao, de('Beta').situacao], [1, 'ganhador', 2, 'classificado'])
  assert.deepEqual([de('Gama').conversoes, de('Gama').situacao], [1, 'abaixo_do_minimo'])
  assert.equal(de('Delta').situacao, 'desclassificado')
  assert.ok(de('Liberado') && de('Quitado'))
  assert.ok(!de('Novo') && !de('Indicador') && !de('Cancelado'))
  const dobro = await sql(`select contrato_id, valor from bonificacoes where campanha_id = $1`, [camp.id])
  assert.equal(dobro.length, 2)
  assert.equal(Number(dobro.find((x) => x.contrato_id === va.contrato).valor), 150)
  const [nova] = await sql(`select inicio::text, publicada_em, apurada_em from campanhas where edicao_anterior_id = $1`, [camp.id])
  assert.equal(nova.inicio, await dia(0)); assert.ok(nova.publicada_em && !nova.apurada_em)
  await falha(como(LORENA, `select apurar_campanha($1)`, [camp.id]), /já foi apurada/)
})

test('inadimplência: 1 parcela não muda nada, 2 tiram das campanhas em aberto, e a próxima começa limpa', async () => {
  const p = await parceiro('Duas Parcelas', null, 400)
  const atraso = async (v, r) => como(LORENA, `insert into atrasos (consorcio_id, vencimento, regularizado_em) select id, $2, $3 from consorcios where parceiro_id = $1`, [p, await dia(-v), r == null ? null : await dia(-r)])
  const fora = async (ini, ate) => um(`select app.fora_por_inadimplencia($1, $2, $3)`, [p, await dia(-ini), await dia(-ate)])
  const inad = async (d) => um(`select app.inadimplente_em($1, $2)`, [p, await dia(-d)])
  await atraso(100, 60)
  assert.deepEqual([await fora(120, 0), await inad(90)], [false, false])
  await atraso(70)
  // de 70 a 60 dias atrás havia duas em aberto
  assert.deepEqual([await inad(65), await inad(0)], [true, false])
  assert.deepEqual([await fora(120, 0), await fora(80, 0), await fora(69, 0), await fora(120, 75)], [true, true, false, false])
  // campanha nova: só sai se deixar de pagar outra com a anterior ainda em aberto
  await atraso(40)
  assert.deepEqual([await fora(69, 0), await fora(39, 0), await inad(0)], [true, false, true])
  assert.equal(await um(`select app.tem_direito($1, 'bonificacoes')`, [p]), true)
  assert.equal(await um(`select app.tem_direito($1, 'premiacoes')`, [p]), false)
  // uma parcela em cada consórcio não soma
  const q = await parceiro('Duas Cotas', null, 400)
  await como(LORENA, `insert into consorcios (parceiro_id, contratado_em) values ($1, $2)`, [q, await dia(-300)])
  await como(LORENA, `insert into atrasos (consorcio_id, vencimento) select id, $2 from consorcios where parceiro_id = $1`, [q, await dia(-10)])
  assert.equal(await um(`select app.inadimplente_em($1, app.hoje())`, [q]), false)
})

test('experiências: 2 atrasos perdem o próximo benefício e a conta zera', async () => {
  const p = await parceiro('Aniversariante', null, 365)
  const q = await parceiro('Pontual', null, 365)
  await sql(`update parceiros set nascimento = (app.hoje() - interval '30 years')::date where id = any($1)`, [[p, q]])
  for (const k of [40, 80]) await como(LORENA, `insert into atrasos (consorcio_id, vencimento, regularizado_em) select id, $2, $3 from consorcios where parceiro_id = $1`, [p, await dia(-k), await dia(-k + 5)])
  await sql(`select app.rotina_diaria()`); await sql(`select app.rotina_diaria()`)
  const lista = async (x) => sql(`select b.gatilho, k.situacao, k.valor::float from beneficio_concessoes k join beneficios b on b.id = k.beneficio_id where parceiro_id = $1 and k.previsto_para <= app.hoje() and b.exige_adimplencia`, [x])
  const lp = await lista(p), lq = await lista(q)
  assert.deepEqual(lp.map((x) => x.situacao).sort(), ['conquistado', 'perdido'])
  assert.ok(lq.length === 2 && lq.every((x) => x.situacao === 'conquistado'))
  assert.equal(lq.find((x) => x.gatilho === 'aniversario_pessoal').valor, 900)
})

test('convite: hash, uso único e reenvio invalida o anterior', async () => {
  const p = await parceiro('Convidada')
  const [{ t: velho }] = await como(LORENA, `select criar_convite($1) t`, [p])
  const [{ t }] = await como(LORENA, `select criar_convite($1) t`, [p])
  assert.equal((await como(null, `select * from ver_convite($1)`, [velho], 'anon')).length, 0)
  assert.equal((await como(null, `select nome from ver_convite($1)`, [t], 'anon'))[0].nome, 'Convidada')
  await falha(como(ANA, `select aceitar_convite($1, $2)`, [t, ANA]), /permission denied/)
  await sql(`insert into auth.users values ($1, 'c@t.com')`, [u(50)])
  await como(null, `select aceitar_convite($1, $2)`, [t, u(50)], 'service_role')
  await falha(como(null, `select aceitar_convite($1, $2)`, [t, u(50)], 'service_role'), /inválido/)
  assert.equal(await um(`select count(*)::int from aceites where parceiro_id = $1`, [p]), 2)
})

test('permissões: parceiro só vê o que é dele', async () => {
  const ana = await parceiro('Ana Souza', ANA, 400), bia = await parceiro('Bia Lima', BIA)
  const v = await vender(ana); await vender(bia)
  await como(LORENA, `insert into indicacao_eventos (indicacao_id, tipo, texto) values ($1, 'nota', 'interna')`, [v.indicacao])
  const conta = async (quem, t, papel) => (await como(quem, `select count(*)::int n from ${t}`, [], papel))[0].n
  for (const t of ['parceiros', 'indicacoes', 'contratos', 'bonificacoes']) assert.equal(await conta(ANA, t), 1, t)
  assert.equal(await conta(ANA, 'pagamentos_situacao'), 2)
  assert.equal((await como(ANA, `select texto from indicacao_eventos where texto = 'interna'`)).length, 0)
  for (const t of ['auditoria', 'emails', 'permissoes', 'sugestoes_campanha']) assert.equal(await conta(ANA, t), 0, t)
  await falha(conta(null, 'parceiros', 'anon'), /permission denied/)
  await falha(como(ANA, `select token_hash from convites`), /permission denied/)
  await falha(como(ANA, `update indicacoes set etapa = 'pago'`), /permission denied/)
  await falha(como(ANA, `select registrar_pagamento($1, current_date)`, [v.pags[0].id]), /não pode/)
  await falha(como(ANA, `select registrar_contrato($1, 1, current_date, current_date)`, [v.indicacao]), /não pode/)
  await falha(como(ANA, `insert into indicacoes (parceiro_id, origem, nome, telefone, consentimento_em) values ($1, 'parceiro', 'X', '44999999999', now())`, [bia]), /row-level/)
  await como(ANA, `insert into indicacoes (parceiro_id, origem, nome, telefone, consentimento_em) values ($1, 'parceiro', 'X', '44999999999', now())`, [ana])
  await falha(como(ANA, `insert into indicacoes (parceiro_id, origem, nome, telefone) values ($1, 'parceiro', 'X', '44999999999')`, [ana]), /check/)
  assert.ok(await conta(RAUL, 'notificacoes') > 0)
  await falha(como(ANA, `select atualizar_meu_perfil('44999990000', 'Maringá', null, $1)`, [`${bia}/f.jpg`]), /Foto/)
  await falha(como(ANA, `insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [`${bia}/f.jpg`]), /row-level/)
  await como(ANA, `insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [`${ana}/f.jpg`])
  // indicador não vê campanha nem experiência; cliente vê
  const [c] = await como(LORENA, `insert into campanhas (nome, premio, imagem_path, inicio, fim) values ('V', 'P', 'x.jpg', $1, $2) returning id`, [await dia(-5), await dia(5)])
  assert.equal((await como(ANA, `select 1 from campanhas where id = $1`, [c.id])).length, 0)
  await como(LORENA, `select publicar_campanha($1)`, [c.id])
  assert.equal((await como(ANA, `select 1 from campanhas where id = $1`, [c.id])).length, 1)
  assert.equal((await como(BIA, `select 1 from campanhas`)).length, 0)
  assert.equal(await conta(BIA, 'beneficios'), 0); assert.ok(await conta(ANA, 'beneficios') > 0)
  await falha(como(BIA, `select * from ranking_campanha($1)`, [c.id]), /Sem acesso/)
  const rk = await como(ANA, `select * from ranking_campanha($1)`, [c.id])
  assert.equal(rk.find((x) => x.eu).nome, 'Ana Souza')
  assert.ok(rk.filter((x) => !x.eu).every((x) => x.parceiro_id === null && !/ \w{2,}$/.test(x.nome)))
  await como(BIA, `select quero_ser_cliente()`); await como(BIA, `select quero_ser_cliente()`)
  assert.equal(await conta(LORENA, 'interesses_cliente'), 1)
  // bloqueio vale na hora
  await como(LORENA, `update parceiros set bloqueado = true where id = $1`, [ana])
  assert.equal(await conta(ANA, 'indicacoes'), 0)
})

test('permissões: equipe conforme a matriz, e sobra um admin', async () => {
  await falha(como(FIN, `insert into indicacoes (origem, nome, telefone) values ('equipe', 'X', '44999999999')`), /row-level/)
  assert.equal((await como(FIN, `select 1 from campanhas`)).length, 0)
  assert.equal((await como(LORENA, `update niveis set valor_por_100k = 999 returning 1`)).length, 0)
  await falha(como(LORENA, `select salvar_recorrencia('[]')`), /não pode/)
  await falha(como(RAUL, `select salvar_etapas_pagamento('[{"percentual":60,"parcela_gatilho":1}]')`), /100%/)
  await como(RAUL, `select salvar_etapas_pagamento('[{"percentual":50,"parcela_gatilho":4},{"percentual":50,"parcela_gatilho":2}]')`)
  await como(RAUL, `select publicar_documento('campanhas', 'novo')`)
  assert.equal(await um(`select max(versao) from documentos where tipo = 'campanhas'`), 3)
  assert.equal((await como(LORENA, `update equipe set funcao = 'admin' returning 1`)).length, 0)
  await falha(como(RAUL, `update equipe set ativo = false where id = $1`, [RAUL]), /administrador/)
  await como(RAUL, `update equipe set ativo = false where id = $1`, [FIN])
  assert.equal((await como(FIN, `select 1 from indicacoes`)).length, 0)
  assert.ok((await como(RAUL, `select 1 from auditoria where tabela = 'equipe'`)).length > 0)
})

test('toda tabela tem RLS e política de leitura', async () => {
  assert.deepEqual(await sql(`select c.relname from pg_class c where relnamespace = 'public'::regnamespace and relkind = 'r' and (not relrowsecurity or not exists (select 1 from pg_policy p where p.polrelid = c.oid))`), [])
})
