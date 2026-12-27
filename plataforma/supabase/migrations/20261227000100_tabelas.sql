-- RC Connect: tabelas.
-- Regras de origem: conversas do Raul de 13 a 18/12/2026 (docs/BANCO.md explica cada decisão).
-- Dinheiro em numeric(12,2). Datas de regra em date (fuso de São Paulo); instantes em timestamptz.

create schema if not exists app;
comment on schema app is 'Funções internas de permissão e regra. Não é exposto na API.';

create type public.funcao_equipe as enum ('admin', 'equipe', 'financeiro');
create type public.tela as enum ('inicio', 'indicacoes', 'parceiros', 'pagamentos', 'relatorios', 'campanhas', 'premios', 'admin');
create type public.acesso as enum ('nenhum', 'ver', 'editar');
create type public.etapa_indicacao as enum ('nova', 'contato', 'sem_resposta', 'negociacao', 'fechado', 'pago', 'perdido');
create type public.origem_indicacao as enum ('parceiro', 'equipe', 'site');
create type public.tipo_bem as enum ('imovel', 'veiculo', 'moto', 'pesados', 'servicos', 'outro');
create type public.genero as enum ('feminino', 'masculino', 'outro');
create type public.canal_contato as enum ('whatsapp', 'ligacao', 'email', 'presencial');
create type public.tipo_evento as enum ('criada', 'etapa', 'contato', 'sem_resposta', 'nota', 'fechado', 'parcela', 'pago', 'cancelado');
create type public.situacao_consorcio as enum ('ativo', 'quitado', 'cancelado');
create type public.origem_bonificacao as enum ('venda', 'campanha');
create type public.periodicidade as enum ('avulsa', 'bimestral', 'trimestral', 'semestral', 'anual');
create type public.tipo_premio as enum ('item', 'bonificacao_em_dobro');
create type public.situacao_resultado as enum ('ganhador', 'classificado', 'abaixo_do_minimo', 'desclassificado');
create type public.gatilho_beneficio as enum ('boas_vindas', 'aniversario_pessoal', 'aniversario_parceria', 'semestral', 'manual', 'continuo');
create type public.situacao_beneficio as enum ('previsto', 'conquistado', 'perdido', 'entregue');
create type public.direito_parceiro as enum ('ver_campanhas', 'ver_ranking', 'indicar', 'bonificacoes', 'contar_campanhas', 'premiacoes', 'manter_nivel');
create type public.documento_programa as enum ('programa', 'campanhas', 'privacidade');

/* ---------------- Equipe e configuração ---------------- */

create table public.equipe (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (btrim(nome) <> ''),
  email text not null check (email = lower(btrim(email))),
  funcao public.funcao_equipe not null default 'equipe',
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create unique index equipe_email_unico on public.equipe (email);
comment on table public.equipe is 'Quem usa o lado do Raul. A senha fica só no Supabase Auth.';

create table public.permissoes (
  funcao public.funcao_equipe not null check (funcao <> 'admin'),
  tela public.tela not null,
  acesso public.acesso not null default 'nenhum',
  primary key (funcao, tela)
);
comment on table public.permissoes is 'Matriz função × tela. O admin sempre edita tudo, por isso não entra aqui.';

create table public.configuracoes (
  id boolean primary key default true check (id),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  email_avisos text not null,
  tolerancia_inadimplencia_dias integer not null default 31 check (tolerancia_inadimplencia_dias between 0 and 365),
  max_atrasos_beneficio integer not null default 1 check (max_atrasos_beneficio >= 0),
  convite_validade_dias integer not null default 14 check (convite_validade_dias between 1 and 90),
  atualizado_em timestamptz not null default now()
);
comment on table public.configuracoes is 'Uma linha só. Tudo que era número fixo no código.';

create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  tipo public.documento_programa not null,
  versao integer not null check (versao > 0),
  texto text not null check (btrim(texto) <> ''),
  publicado_em timestamptz not null default now(),
  publicado_por uuid references public.equipe (id) on delete set null,
  unique (tipo, versao)
);
comment on table public.documentos is 'Regras do programa, regras das campanhas e aviso de privacidade. Cada edição vira versão nova, para saber o que cada parceiro aceitou.';

create table public.direitos_inadimplencia (
  direito public.direito_parceiro primary key,
  vale_na_tolerancia boolean not null default true,
  vale_depois boolean not null default true
);

/* ---------------- Regras de remuneração ---------------- */

create table public.niveis (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (btrim(nome) <> ''),
  min_conversoes integer not null unique check (min_conversoes >= 0),
  valor_por_100k numeric(12, 2) not null check (valor_por_100k >= 0),
  cor text not null check (cor ~ '^#[0-9A-Fa-f]{6}$'),
  ilustracao text not null default 'medalha' check (ilustracao in ('medalha', 'trofeu')),
  beneficios text[] not null default '{}'
);

create table public.recorrencia_faixas (
  min_conversoes integer primary key check (min_conversoes > 0),
  adicional_pct numeric(5, 2) not null check (adicional_pct > 0 and adicional_pct <= 100)
);
comment on table public.recorrencia_faixas is 'Conversões num bimestre → adicional na bonificação das vendas do bimestre seguinte.';

create table public.etapas_pagamento (
  ordem integer primary key check (ordem > 0),
  percentual numeric(5, 2) not null check (percentual > 0 and percentual <= 100),
  parcela_gatilho integer not null unique check (parcela_gatilho > 0)
);
comment on table public.etapas_pagamento is 'Em quantas vezes a bonificação é paga e qual parcela do indicado libera cada uma. A soma tem que dar 100%.';

/* ---------------- Parceiros ---------------- */

create table public.parceiros (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid unique references auth.users (id) on delete set null,
  nome text not null check (btrim(nome) <> ''),
  telefone text not null check (telefone ~ '^[0-9]{10,13}$'),
  email text not null check (email = lower(btrim(email))),
  cidade text,
  nascimento date,
  foto_path text,
  bloqueado boolean not null default false,
  viu_tour boolean not null default false,
  criado_em timestamptz not null default now(),
  criado_por uuid references public.equipe (id) on delete set null
);
create unique index parceiros_email_unico on public.parceiros (email);
comment on column public.parceiros.usuario_id is 'Vazio enquanto o convite não foi aceito.';

create table public.convites (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  token_hash text not null unique,
  criado_em timestamptz not null default now(),
  criado_por uuid references public.equipe (id) on delete set null,
  expira_em timestamptz not null,
  usado_em timestamptz,
  revogado_em timestamptz
);
create index convites_parceiro on public.convites (parceiro_id, criado_em desc);
comment on table public.convites is 'Guarda só o hash do link. O link em si aparece uma vez, quando é gerado.';

create table public.aceites (
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  documento_id uuid not null references public.documentos (id) on delete restrict,
  aceito_em timestamptz not null default now(),
  primary key (parceiro_id, documento_id)
);
create index aceites_documento on public.aceites (documento_id);

create table public.niveis_concedidos (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  nivel_id uuid not null references public.niveis (id) on delete restrict,
  conversoes_creditadas integer not null check (conversoes_creditadas > 0),
  motivo text not null check (btrim(motivo) <> ''),
  concedido_em timestamptz not null default now(),
  concedido_por uuid references public.equipe (id) on delete set null
);
create index niveis_concedidos_parceiro on public.niveis_concedidos (parceiro_id);
create index niveis_concedidos_nivel on public.niveis_concedidos (nivel_id);
comment on table public.niveis_concedidos is 'Nível dado em negociação: credita as conversões que faltavam. Conta para o nível, nunca para campanha ou recorrência.';

create table public.consorcios (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  valor_carta numeric(12, 2) check (valor_carta > 0),
  valor_parcela numeric(12, 2) check (valor_parcela > 0),
  contratado_em date not null,
  situacao public.situacao_consorcio not null default 'ativo',
  encerrado_em date,
  criado_em timestamptz not null default now(),
  check ((situacao = 'ativo') = (encerrado_em is null)),
  check (encerrado_em is null or encerrado_em >= contratado_em)
);
create index consorcios_parceiro on public.consorcios (parceiro_id);
comment on table public.consorcios is 'Consórcio do próprio parceiro. Ter um é o que faz dele parceiro cliente; sem nenhum, é indicador.';

create table public.atrasos (
  id uuid primary key default gen_random_uuid(),
  consorcio_id uuid not null references public.consorcios (id) on delete cascade,
  vencimento date not null,
  regularizado_em date,
  registrado_em timestamptz not null default now(),
  registrado_por uuid references public.equipe (id) on delete set null,
  unique (consorcio_id, vencimento),
  check (regularizado_em is null or regularizado_em >= vencimento)
);
comment on table public.atrasos is 'Uma linha por parcela atrasada do parceiro cliente. Aberta enquanto regularizado_em estiver vazio.';

create table public.interesses_cliente (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  criado_em timestamptz not null default now(),
  atendido_em timestamptz,
  atendido_por uuid references public.equipe (id) on delete set null
);
create unique index interesses_um_aberto on public.interesses_cliente (parceiro_id) where atendido_em is null;
comment on table public.interesses_cliente is 'Clique do indicador em "Vire cliente e participe das campanhas".';

/* ---------------- Indicações, contratos e bonificações ---------------- */

create table public.indicacoes (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid references public.parceiros (id) on delete restrict,
  origem public.origem_indicacao not null,
  nome text not null check (btrim(nome) <> ''),
  telefone text not null check (telefone ~ '^[0-9]{10,13}$'),
  quem_e text not null default '',
  email text,
  credito numeric(12, 2) check (credito > 0),
  tipo_bem public.tipo_bem,
  genero public.genero,
  idade integer check (idade between 0 and 120),
  etapa public.etapa_indicacao not null default 'nova',
  consentimento_em timestamptz,
  convertido_em date,
  criado_em timestamptz not null default now(),
  criado_por uuid references auth.users (id) on delete set null,
  check (origem <> 'parceiro' or (parceiro_id is not null and consentimento_em is not null)),
  check ((etapa in ('fechado', 'pago')) = (convertido_em is not null))
);
create index indicacoes_parceiro on public.indicacoes (parceiro_id, criado_em desc);
create index indicacoes_etapa on public.indicacoes (etapa, criado_em desc);
create index indicacoes_conversao on public.indicacoes (parceiro_id, convertido_em) where convertido_em is not null;
comment on column public.indicacoes.convertido_em is 'Dia em que a pessoa contratou pela primeira vez. Uma pessoa vale uma conversão, mesmo com várias cotas ou se cancelar depois.';

create table public.contratos (
  id uuid primary key default gen_random_uuid(),
  indicacao_id uuid not null references public.indicacoes (id) on delete restrict,
  valor_carta numeric(12, 2) not null check (valor_carta > 0),
  contratado_em date not null,
  inadimplente_desde date,
  cancelado_em date,
  criado_em timestamptz not null default now(),
  criado_por uuid references public.equipe (id) on delete set null,
  check (cancelado_em is null or cancelado_em >= contratado_em)
);
create index contratos_indicacao on public.contratos (indicacao_id);
comment on table public.contratos is 'Cada cota que a pessoa indicada contratou.';

create table public.contrato_parcelas (
  contrato_id uuid not null references public.contratos (id) on delete cascade,
  numero integer not null check (numero > 0),
  vencimento date not null,
  pago_em date,
  confirmado_por uuid references public.equipe (id) on delete set null,
  primary key (contrato_id, numero)
);
comment on table public.contrato_parcelas is 'Só as primeiras parcelas do indicado, até a última que libera bonificação.';

create table public.bonificacoes (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id) on delete restrict,
  contrato_id uuid not null references public.contratos (id) on delete restrict,
  origem public.origem_bonificacao not null default 'venda',
  campanha_id uuid,
  nivel_id uuid not null references public.niveis (id) on delete restrict,
  valor_por_100k numeric(12, 2) not null,
  adicional_pct numeric(5, 2) not null default 0,
  valor_calculado numeric(12, 2) not null check (valor_calculado >= 0),
  valor_manual numeric(12, 2) check (valor_manual >= 0),
  motivo_manual text,
  valor numeric(12, 2) generated always as (coalesce(valor_manual, valor_calculado)) stored,
  registrada_em date,
  criado_em timestamptz not null default now(),
  check ((origem = 'campanha') = (campanha_id is not null)),
  check (valor_manual is null or btrim(coalesce(motivo_manual, '')) <> '')
);
create unique index bonificacoes_venda_unica on public.bonificacoes (contrato_id) where origem = 'venda';
create unique index bonificacoes_campanha_unica on public.bonificacoes (contrato_id, campanha_id) where origem = 'campanha';
create index bonificacoes_parceiro on public.bonificacoes (parceiro_id);
create index bonificacoes_nivel on public.bonificacoes (nivel_id);
comment on column public.bonificacoes.nivel_id is 'Nível ANTES desta venda: quem sobe de nível com ela só ganha mais nas próximas.';
comment on column public.bonificacoes.registrada_em is 'Dia em que o indicado pagou a 1ª parcela.';

create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  bonificacao_id uuid not null references public.bonificacoes (id) on delete cascade,
  ordem integer not null check (ordem > 0),
  percentual numeric(5, 2) not null check (percentual > 0 and percentual <= 100),
  parcela_gatilho integer not null check (parcela_gatilho > 0),
  valor numeric(12, 2) not null check (valor >= 0),
  previsto_em date not null,
  liberado_em date,
  pago_em date,
  pago_por uuid references public.equipe (id) on delete set null,
  cancelado_em date,
  unique (bonificacao_id, ordem),
  check (pago_em is null or liberado_em is not null),
  check (pago_em is null or cancelado_em is null)
);
create index pagamentos_abertos on public.pagamentos (previsto_em) where pago_em is null and cancelado_em is null;

create table public.indicacao_eventos (
  id uuid primary key default gen_random_uuid(),
  indicacao_id uuid not null references public.indicacoes (id) on delete cascade,
  tipo public.tipo_evento not null,
  em timestamptz not null default now(),
  texto text not null,
  visivel_parceiro boolean not null default false,
  canal public.canal_contato,
  autor_id uuid references auth.users (id) on delete set null
);
create index indicacao_eventos_linha on public.indicacao_eventos (indicacao_id, em);

/* ---------------- Campanhas ---------------- */

create table public.campanhas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (btrim(nome) <> ''),
  premio text not null check (btrim(premio) <> ''),
  descricao text not null default '',
  imagem_path text,
  tipo_premio public.tipo_premio not null default 'item',
  valor_premio numeric(12, 2) check (valor_premio >= 0),
  periodicidade public.periodicidade not null default 'avulsa',
  renovar boolean not null default false,
  edicao_anterior_id uuid unique references public.campanhas (id) on delete set null,
  inicio date not null,
  fim date not null,
  ganhadores integer not null default 1 check (ganhadores > 0),
  min_conversoes integer not null default 1 check (min_conversoes > 0),
  publicada_em timestamptz,
  apurada_em timestamptz,
  criado_em timestamptz not null default now(),
  criado_por uuid references public.equipe (id) on delete set null,
  check (fim >= inicio),
  check (publicada_em is null or btrim(coalesce(imagem_path, '')) <> ''),
  check (not renovar or periodicidade <> 'avulsa')
);
create index campanhas_periodo on public.campanhas (inicio, fim);
comment on table public.campanhas is 'Vence quem tiver mais pessoas indicadas que contrataram no período. Sem publicada_em é rascunho, e só publica com foto.';

alter table public.bonificacoes add constraint bonificacoes_campanha foreign key (campanha_id) references public.campanhas (id) on delete restrict;
create index bonificacoes_campanha_idx on public.bonificacoes (campanha_id) where campanha_id is not null;

create table public.campanha_niveis (
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  nivel_id uuid not null references public.niveis (id) on delete cascade,
  primary key (campanha_id, nivel_id)
);
create index campanha_niveis_nivel on public.campanha_niveis (nivel_id);
comment on table public.campanha_niveis is 'Sem nenhuma linha, a campanha vale para todos os níveis.';

create table public.campanha_liberacoes (
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  liberado_em timestamptz not null default now(),
  liberado_por uuid references public.equipe (id) on delete set null,
  primary key (campanha_id, parceiro_id)
);
create index campanha_liberacoes_parceiro on public.campanha_liberacoes (parceiro_id);
comment on table public.campanha_liberacoes is 'Exceção comercial: o Raul libera uma campanha para um parceiro que não entraria nela.';

create table public.campanha_resultados (
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  posicao integer not null check (posicao > 0),
  conversoes integer not null,
  atrasos integer not null,
  atingiu_em date,
  situacao public.situacao_resultado not null,
  premio_entregue_em date,
  primary key (campanha_id, parceiro_id)
);
create index campanha_resultados_parceiro on public.campanha_resultados (parceiro_id);
comment on table public.campanha_resultados is 'Foto do ranking no encerramento. Regularizar depois não muda o resultado.';

create table public.sugestoes_campanha (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  texto text not null check (char_length(btrim(texto)) between 1 and 2000),
  criado_em timestamptz not null default now(),
  lida_em timestamptz
);
create index sugestoes_parceiro on public.sugestoes_campanha (parceiro_id);

/* ---------------- Programa de experiências ---------------- */

create table public.beneficios (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (btrim(nome) <> ''),
  descricao text not null default '',
  gatilho public.gatilho_beneficio not null,
  anos_parceria integer check (anos_parceria > 0),
  valor_previsto numeric(12, 2) check (valor_previsto >= 0),
  paga_parcela boolean not null default false,
  exige_adimplencia boolean not null default false,
  ativo boolean not null default true,
  ordem integer not null default 0,
  check ((gatilho = 'aniversario_parceria') = (anos_parceria is not null))
);
comment on column public.beneficios.paga_parcela is 'O valor é a parcela do consórcio do cliente, não um valor fixo.';

create table public.beneficio_concessoes (
  id uuid primary key default gen_random_uuid(),
  beneficio_id uuid not null references public.beneficios (id) on delete restrict,
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  previsto_para date not null,
  situacao public.situacao_beneficio not null default 'previsto',
  atrasos_apurados integer,
  apurado_em date,
  valor numeric(12, 2) check (valor >= 0),
  entregue_em date,
  observacao text not null default '',
  unique (beneficio_id, parceiro_id, previsto_para),
  check ((situacao = 'entregue') = (entregue_em is not null))
);
create index beneficio_concessoes_parceiro on public.beneficio_concessoes (parceiro_id, previsto_para);

/* ---------------- Avisos, preferências e auditoria ---------------- */

create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null,
  corpo text not null default '',
  href text not null,
  criado_em timestamptz not null default now(),
  lida_em timestamptz
);
create index notificacoes_usuario on public.notificacoes (usuario_id, criado_em desc);

create table public.emails (
  id uuid primary key default gen_random_uuid(),
  para text not null,
  assunto text not null,
  corpo text not null,
  parceiro_id uuid references public.parceiros (id) on delete set null,
  indicacao_id uuid references public.indicacoes (id) on delete set null,
  criado_em timestamptz not null default now(),
  tentativas integer not null default 0,
  enviado_em timestamptz,
  erro text
);
create index emails_fila on public.emails (criado_em) where enviado_em is null;
create index emails_parceiro on public.emails (parceiro_id, criado_em desc);
create index emails_indicacao on public.emails (indicacao_id);
comment on table public.emails is 'Fila de envio. Quem envia é o servidor do app; aqui fica o registro do que saiu e do que falhou.';

create table public.preferencias (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  chave text not null check (char_length(chave) <= 60),
  valor jsonb not null,
  primary key (usuario_id, chave)
);
comment on table public.preferencias is 'Tema, blocos do início e cartões × tabela: seguem a pessoa em qualquer aparelho.';

create table public.auditoria (
  id bigint generated always as identity primary key,
  em timestamptz not null default now(),
  autor_id uuid,
  tabela text not null,
  acao text not null,
  registro jsonb not null,
  antes jsonb
);
create index auditoria_tabela on public.auditoria (tabela, em desc);
