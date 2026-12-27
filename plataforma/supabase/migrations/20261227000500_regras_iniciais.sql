-- RC Connect: as regras do Raul (14 e 18/12/2026) como ponto de partida. Tudo se edita no app.

insert into public.configuracoes (whatsapp, email_avisos) values ('5544991373569', 'raul@raulconsorcios.com.br');

insert into public.permissoes (funcao, tela, acesso) values
  ('equipe', 'inicio', 'ver'), ('equipe', 'indicacoes', 'editar'), ('equipe', 'parceiros', 'editar'), ('equipe', 'pagamentos', 'editar'),
  ('equipe', 'relatorios', 'ver'), ('equipe', 'campanhas', 'editar'), ('equipe', 'premios', 'ver'), ('equipe', 'admin', 'nenhum'),
  ('financeiro', 'inicio', 'ver'), ('financeiro', 'indicacoes', 'ver'), ('financeiro', 'parceiros', 'ver'), ('financeiro', 'pagamentos', 'editar'),
  ('financeiro', 'relatorios', 'ver'), ('financeiro', 'campanhas', 'nenhum'), ('financeiro', 'premios', 'ver'), ('financeiro', 'admin', 'nenhum');

insert into public.direitos_inadimplencia (direito, vale_na_tolerancia, vale_depois) values
  ('ver_campanhas', true, true), ('ver_ranking', true, true), ('indicar', true, true), ('bonificacoes', true, true),
  ('contar_campanhas', true, false), ('premiacoes', true, false), ('manter_nivel', true, true);

insert into public.niveis (nome, min_conversoes, valor_por_100k, cor, ilustracao) values
  ('Bronze', 0, 150, '#B0703C', 'medalha'), ('Prata', 3, 250, '#9AA3AD', 'medalha'), ('Gold', 13, 350, '#C9A24B', 'medalha'),
  ('Black', 28, 450, '#2B2B2E', 'trofeu'), ('Platinum', 48, 600, '#7F9BB3', 'trofeu');

insert into public.recorrencia_faixas (min_conversoes, adicional_pct) values (2, 20), (3, 25), (5, 30);
insert into public.etapas_pagamento (ordem, percentual, parcela_gatilho) values (1, 50, 2), (2, 50, 4);

insert into public.beneficios (nome, descricao, gatilho, anos_parceria, valor_previsto, paga_parcela, exige_adimplencia, ordem) values
  ('Kit de boas-vindas', 'Presente de entrada para o cliente novo.', 'boas_vindas', null, 250, false, false, 1),
  ('Parcela de aniversário', 'A parcela do mês do seu aniversário é por nossa conta.', 'aniversario_pessoal', null, null, true, true, 2),
  ('Jantar de 1 ano de parceria', 'Um jantar para comemorar o primeiro ano.', 'aniversario_parceria', 1, 500, false, true, 3),
  ('Massagem de 2 anos de parceria', 'Uma massagem para comemorar o segundo ano.', 'aniversario_parceria', 2, null, false, true, 4),
  ('Presente em data especial', 'Um presente em datas marcantes.', 'manual', null, 150, false, false, 5),
  ('Encontro semestral', 'Encontro de clientes, duas vezes por ano.', 'semestral', null, null, false, false, 6),
  ('Conteúdo educativo', 'Materiais sobre finanças e consórcio.', 'continuo', null, null, false, false, 7),
  ('Ferramentas financeiras', 'Ferramentas para organizar as finanças.', 'continuo', null, null, false, false, 8),
  ('Especialistas convidados', 'Conversas com especialistas.', 'continuo', null, null, false, false, 9);

-- rascunhos: só aparecem para os parceiros depois que o Raul enviar a foto do prêmio e publicar
insert into public.campanhas (nome, premio, descricao, tipo_premio, valor_premio, periodicidade, renovar, inicio, fim, ganhadores, min_conversoes) values
  ('Seu Jantar, Nossa Conta', 'Jantar para dois', 'Os três parceiros com mais conversões no bimestre ganham um jantar para dois de até R$ 600.', 'item', 600, 'bimestral', true, '2027-01-01', '2027-02-28', 3, 1),
  ('Pagamento em Dobro', 'Bonificação em dobro', 'Os três primeiros do trimestre recebem mais uma bonificação padrão em cada venda que ainda tiver saldo a receber no encerramento. O adicional de recorrência não dobra.', 'bonificacao_em_dobro', null, 'trimestral', true, '2027-01-01', '2027-03-31', 3, 1),
  ('Resort', 'Estadia em resort', 'Os três primeiros do semestre, com pelo menos 6 conversões, ganham uma estadia de até R$ 2.000.', 'item', 2000, 'semestral', true, '2027-01-01', '2027-06-30', 3, 6),
  ('iPhone do ano', 'iPhone 17 Pro Max', 'O parceiro com mais conversões no ano, a partir de 10, ganha o iPhone.', 'item', null, 'anual', true, '2027-01-01', '2027-12-31', 1, 10);

insert into public.documentos (tipo, versao, texto) values
  ('programa', 1, $programa$# Parceiro cliente

## Cliente adimplente

- Participa normalmente das campanhas elegíveis.
- Recebe bonificações financeiras pelas indicações convertidas.
- Concorre às premiações.
- Evolui normalmente entre os níveis.

## Cliente inadimplente

O cliente terá um prazo de tolerância de 31 dias corridos, contados a partir do vencimento da parcela.

O que vale antes e depois desse prazo está na tabela de inadimplência, logo abaixo.

Caso ultrapasse os 31 dias, todas as indicações realizadas durante o período de inadimplência serão desconsideradas para as campanhas, mantendo apenas o direito à bonificação financeira.

## Regularização da inadimplência

- Retorna imediatamente à participação normal nas campanhas.
- Novas indicações voltam a ser contabilizadas.
- Não recupera retroativamente a pontuação perdida durante a inadimplência.
- Mantém seu nível e histórico.

## Encerramento de campanha durante a inadimplência

Caso o cliente esteja inadimplente há mais de 31 dias na data de encerramento de uma campanha, será automaticamente desclassificado da premiação, independentemente de sua posição no ranking.

A regularização posterior não restabelece o direito àquela premiação.

## Cancelamento definitivo do consórcio

- Perde imediatamente o acesso às campanhas.
- Deixa de concorrer a todas as premiações vigentes.
- Continua recebendo as bonificações financeiras já adquiridas.
- Poderá optar por continuar no RC Connect exclusivamente como indicador, mantendo seu nível e histórico.

## Quitação do consórcio

- Continua participando das campanhas iniciadas enquanto era cliente, mesmo que terminem após a quitação.
- Mantém o direito às respectivas premiações.
- Não participa de novas campanhas iniciadas após a quitação.
- Poderá continuar como indicador.

Objetivo estratégico dessas regras: utilizar o RC Connect não apenas como ferramenta de geração de vendas, mas também como instrumento de fidelização, redução da inadimplência e redução da taxa de cancelamento da sua carteira de clientes.

# Parceiro indicador

## Entrada no programa

- Iniciam no nível Bronze, salvo concessões excepcionais.
- Não precisam contratar um consórcio para participar.
- Podem evoluir normalmente entre os cinco níveis: Bronze, Prata, Gold, Black e Platinum.
- Recebem bonificações financeiras de acordo com o nível em que estão.

## Permissões de acesso ao aplicativo

O RC Connect terá dois perfis distintos de acesso.

| Funcionalidade                   | Cliente | Indicador |
| -------------------------------- | ------- | --------- |
| Realizar indicações              | ✅       | ✅         |
| Acompanhar indicações            | ✅       | ✅         |
| Visualizar valores a receber     | ✅       | ✅         |
| Visualizar valores recebidos     | ✅       | ✅         |
| Consultar próximos pagamentos    | ✅       | ✅         |
| Receber bonificações financeiras | ✅       | ✅         |
| Evoluir entre os níveis          | ✅       | ✅         |
| Acompanhar progresso individual  | ✅       | ✅         |
| Visualizar campanhas ativas      | ✅       | ❌         |
| Visualizar ranking das campanhas | ✅       | ❌         |
| Participar de campanhas          | ✅       | ❌         |
| Concorrer às premiações          | ✅       | ❌         |

O indicador não deverá visualizar nenhuma informação referente às campanhas de premiação dentro do aplicativo.

## Conversão de indicador para cliente

Caso o indicador contrate um consórcio:

- Mantém o nível conquistado.
- Mantém todo o histórico de indicações.
- Mantém os valores de bonificações a receber.
- Seu perfil é alterado de indicador para cliente.
- Passa a participar e visualizar as próximas campanhas.
- Não visualiza nem participa das campanhas que já estavam em andamento no momento da contratação.

## Exceção como estratégia comercial

Durante uma negociação de consórcio, Raul poderá conceder excepcionalmente ao indicador o direito de participar de uma campanha já em andamento.

Essa concessão deverá ser liberada individualmente pelo administrador do aplicativo, não sendo uma regra automática.

## Cliente que se torna exclusivamente indicador

Caso um cliente cancele ou quite seu consórcio, poderá optar por continuar no RC Connect como indicador.

| Situação                          | Cancelamento | Quitação |
| --------------------------------- | ------------ | -------- |
| Manter nível conquistado          | ✅            | ✅        |
| Manter histórico de indicações    | ✅            | ✅        |
| Receber bonificações pendentes    | ✅            | ✅        |
| Realizar novas indicações         | ✅            | ✅        |
| Receber novas bonificações        | ✅            | ✅        |
| Participar das campanhas vigentes | ❌            | ✅        |
| Participar de novas campanhas     | ❌            | ❌        |

No caso da quitação, o acesso às campanhas para as quais já era elegível será mantido até seus respectivos encerramentos.

## Resumo estratégico

|                          | Parceiro cliente | Parceiro indicador |
| ------------------------ | ---------------- | ------------------ |
| Bonificações financeiras | ✅                | ✅                  |
| Evolução de nível        | ✅                | ✅                  |
| Campanhas de premiação   | ✅                | ❌                  |

Dessa maneira, o RC Connect atende a três objetivos da sua operação:

- Aquisição: conquistar novos clientes por meio de indicações.
- Conversão: transformar indicadores em clientes de consórcio.
- Retenção: incentivar a permanência e a adimplência dos clientes.

# Bonificações e níveis

## Quanto você recebe

- A bonificação é um valor a cada R$ 100 mil da carta contratada, conforme o seu nível.
- O nível depende de quantas pessoas indicadas por você contrataram. Uma pessoa com várias cotas conta uma vez para o nível, mas o crédito total conta para a bonificação.
- A venda que faz você subir de nível é paga pelo nível anterior. As próximas já pagam pelo novo.
- O nível conquistado é permanente.

## Recorrência

- Quem converte 2 ou mais pessoas num bimestre recebe um adicional nas vendas do bimestre seguinte.

## Quando você recebe

- A bonificação é registrada quando a pessoa indicada paga a 1ª parcela.
- Metade é liberada com a 2ª parcela confirmada e a outra metade com a 4ª.
- Se a pessoa indicada atrasar as parcelas, o pagamento fica suspenso até ela regularizar.
- Se ela cancelar o consórcio, o que ainda não foi pago deixa de existir. O que você já recebeu continua seu.$programa$),
  ('campanhas', 1, $campanhas$## Quem participa
- Parceiros clientes adimplentes, dos níveis indicados em cada campanha.
- O indicador não participa nem vê as campanhas, salvo liberação individual do Raul durante uma negociação.
- Quem vira cliente participa das campanhas que começarem depois da contratação.

## O que conta
- Contam as pessoas indicadas que contrataram dentro do período da campanha. Cada pessoa conta uma vez.
- Vence quem tiver mais conversões. No empate, vence quem teve menos parcelas em atraso no período e, depois, quem chegou primeiro ao número final.
- Cada edição começa do zero, e as campanhas correm em separado.
- Com mais de 31 dias de atraso, as indicações feitas durante a inadimplência não contam para as campanhas (a bonificação continua).
- Ao regularizar, as novas indicações voltam a contar; o que foi perdido não volta.

## Encerramento
- Quem estiver inadimplente há mais de 31 dias no encerramento é desclassificado da premiação, qualquer que seja a posição no ranking.
- Quem quitar o consórcio continua nas campanhas que já tinham começado e mantém o direito ao prêmio.
- Quem cancelar o consórcio sai das campanhas na hora.

## Prêmio
- O prêmio da campanha vem além da bonificação do nível; a bonificação não muda.
- O Raul entra em contato para combinar a entrega.$campanhas$);
