# Calculadora de consórcio

Ferramenta que o Raul usa com o cliente para **comparar** o consórcio com as alternativas e mostrar por que o consórcio vale mais a pena.

> **Escopo:** consórcio como investimento só faz sentido para **imóvel (moradia)**, então a calculadora foca em imóvel. Isso vale **só para a calculadora**: o Raul vende consórcio de todo tipo (carro, moto, outros bens), e a LP atende todos.

## Referência

Prints do simulador da ConsórcioGO (Embracon) em [`referencias/`](referencias/). São referência de **funcionamento**, não de visual. A identidade é a do Raul.

| Print | O que mostra |
|---|---|
| [`consorciogo-vs-renda-fixa.png`](referencias/consorciogo-vs-renda-fixa.png) | Consórcio × renda fixa: retorno total, lucro e rentabilidade ao mês |
| [`consorciogo-contemplada-aplicada.png`](referencias/consorciogo-contemplada-aplicada.png) | Carta contemplada e aplicada (alavancagem): crédito, valor final, lucro |
| [`consorciogo-vs-financiamento.png`](referencias/consorciogo-vs-financiamento.png) | Consórcio × financiamento SAC × Price: prazo, crédito/valor financiado, total pago, juros/taxa, gráficos de pizza |

## Código para reaproveitar

Nenhum código pronto. A base são os prints de referência acima.

## Comparações

- **Consórcio × financiamento** (SAC e Price).
- **Consórcio × CDB**.
- **Consórcio × Tesouro Selic** (ou outra renda fixa). Bom ter, além do CDB.
- Não precisa comparar com bitcoin nem com renda variável.

## A tese que a calculadora tem que mostrar

- No **CDB**, o rendimento incide só sobre o que a pessoa já aportou. Ex.: aporta R$ 500 → rende ~15% a.a. sobre os R$ 500.
- No **consórcio**, a correção incide sobre o **valor total da carta**. Ex.: carta de R$ 150 mil → corrige ~6% a.a. sobre os R$ 150 mil, mesmo a pessoa tendo pago pouco até ali.
- Por isso, olhando o quanto a pessoa desembolsou, o consórcio acaba rendendo mais.

## Regras de cálculo

- **O consórcio tem duas fases**, com índices de correção diferentes:
  - **Antes da contemplação:** corrige pelo índice do tipo de bem. Para **imóvel é o INCC**. (Cada tipo de operação tem o seu índice.)
  - **Depois da contemplação:** corrige pela **Selic**.
- **Correção antes da contemplação: 6% a.a. (INCC)**, confirmado pelo Raul. Valor padrão, ajustável.
- A calculadora tem que mostrar a **parcela**. Os prints de referência não mostram, mas é obrigatório.
- Tem que mostrar o **crédito** (valor da carta e crédito corrigido).
- **Antecipação da taxa de administração** (opção na simulação):
  - Sem antecipar, a taxa de administração é diluída em todas as parcelas. Ex.: taxa total de **22%**, parcela de **R$ 500**.
  - Antecipando, o cliente paga **1% da taxa de administração na 1ª e na 2ª parcela**. Essas duas ficam mais caras.
  - Em troca, as parcelas seguintes ficam mais baratas (ex.: **R$ 500 → R$ 350**) e a taxa total cai (ex.: **22% → 19%**).
  - A calculadora mostra as duas versões lado a lado: com e sem antecipação.
  - **O cálculo exato ainda precisa ser fechado** (ver perguntas abaixo).
- **Taxas ajustáveis:** um lugar para o Raul mexer na taxa de juros (do financiamento, CDB, Selic, INCC etc.) em vez de deixar fixo.

## Interação

- **Linha do tempo com bolinha arrastável** (1º mês → 240 meses), como nos prints.
- Ao arrastar, o **resultado atualiza na hora** para aquele mês.
- O balão sobre a bolinha mostra o mês, o total investido até ali e o crédito corrigido.

## Saída

- **Gerar PDF** com o resultado da análise para entregar ao cliente.
- **Aviso de simulação** obrigatório na tela e no PDF (ex.: "simulação, não é promessa de rendimento"). Confirmado pelo Raul.

## Decisões da reunião de 01/12/2026

- Falar em **valor da carta**, não do imóvel. A carta serve para comprar, construir, reformar, quitar financiamento, vender contemplada ou levantar capital (lista no PDF).
- Apresentada na TV ao lado da mesa: pouco texto na tela, o Raul explica falando. Sem resumo repetido, sem descrições, taxas só em porcentagem.
- **Duas vidas da carta:** até a contemplação corrige pelo INCC; depois, se não for usada, rende a **Selic** (líquida de IR). A parcela segue sempre pelo INCC. A carta vira platina com um brilho ao passar da contemplação.
- **Antecipação:** de 1 a 3 parcelas; cada opção tem a taxa total da tabela da administradora (`antecipTaxas`, hoje hipótese 20,5/19/17,5% sobre 22%). Mostrada em degraus, a escolhida em verde.
- O tempo compara a carta com o CDB (mesmas parcelas). O passo Financiamento compara parcela, prazo (420 meses) e total. Verde = o que o cliente ganha; vermelho = juros.
- Resumo e PDF: cenários de contemplação (mês 12, 36, 60 e o simulado), só o 1º reajuste, "falta pagar" só quando já passou da metade. O PDF muda o bloco de comparação conforme o perfil (comprar, ia financiar, fazer o dinheiro render).
- Logo RC provisória no topo, na carta, como marca d'água no palco e no PDF.

## Perguntas em aberto

- **Tabela real de antecipação** (taxa total ao antecipar 1, 2 e 3 parcelas) e taxas padrão: o Raul ficou de mandar.

- **Quais taxas entram na parcela do consórcio:** taxa de administração, fundo de reserva, seguro. Valores padrão da Ademicon?
- **Mês de contemplação:** o usuário escolhe o mês em que é contemplado (a bolinha?) ou é uma entrada separada?
- **Regra da antecipação:** o "1%" é 1% do valor da carta em cada uma das duas parcelas (ex.: R$ 1.500 cada numa carta de R$ 150 mil)? A redução da taxa total (22% → 19%) é uma tabela fixa da Ademicon ou sai da conta? Precisa de uma simulação real da Ademicon, com e sem antecipação, para validar a fórmula.
- **De onde vêm as taxas**: o Raul digita à mão ou o sistema puxa INCC, Selic e CDI atualizados (ex.: API do Banco Central)?
- **Onde vive a calculadora:** dentro da LP, como página própria, ou dentro do sistema de indicações (só para o Raul logado)?
- **PDF com a marca do Raul** e os dados do cliente (nome)?
- **Texto do aviso:** confirmar com o Raul o texto exato que a Ademicon permite.

## Decisões de 11–12/12/2026 (WhatsApp com o Raul)

- **Cor:** o vermelho da marca saiu; a calculadora é dourada (dourado fosco do logo, brilho só leve na borda da carta e no botão). Vermelho apagado só para custo (juros do banco).
- **Passo 1:** foto de casa ao entardecer no fundo, título "Quanto vale a sua carta?" sobre a foto. Nos outros passos, sem foto (no "O tempo" poluiria o gráfico).
- **Parcela (fórmula do Raul):** `(carta ÷ prazo) × [(1 + fundo de reserva) × percentual da parcela + taxa de administração]`. Padrões: taxa 28%, fundo 2%, 240 meses. A taxa de administração é cheia mesmo na parcela reduzida. Conferida com a tabela dele em `src/lib/consorcio.test.ts`.
- **Antecipação da taxa:** saiu da tela, do painel de taxas e do PDF (o Raul explica por fora quando acontecer).
- **Resumo:** em cartões, sem tabela ("cara de planilha").

- **Financiamento:** 12% a.a. em 432 meses, que dá os valores do print do Raul (R$ 100 mil financiados: SAC R$ 1.181,44, Price R$ 965,52). Entrada padrão segue 20%.
- **Modalidades de contemplação** (passo "O tempo"): sorteio, lance embutido, híbrido, livre. O lance abate o saldo devedor; o que sobra é dividido pelas parcelas que faltam. Se a parcela cair abaixo do mínimo, ela para no mínimo e o plano termina antes. O lance embutido sai da carta (o cliente recebe a carta menos o lance); o livre sai do bolso no mês da contemplação.
- **Resumo:** jornada hoje → contemplação → fim do plano, com fio dourado.

### Respostas do Raul (12/12/2026)
- Parcela mínima depois do lance: **50% da parcela cheia, fixa** (não editável). O excedente do lance reduz o prazo.
- Lance embutido: até **25%** da carta.
- Parcela reduzida (50%/70%) vale em todas as modalidades; a conta é a mesma em todas.
- Financiamento: **entrada de 30%** do imóvel, somada ao custo total. Valores SAC/Price de referência ainda a validar.
- Taxa de administração varia por grupo e plano: fica editável, sem tabela por prazo.
- Índices: INCC 6%, **Selic 13,5%**, **CDI 13%**.
- PDF: comprar (três caminhos + juros, prazo e economia), financiar (parcela, juros, custo total, economia, prazo), investir (carta × CDB × caixinha).

### Em aberto
- Validar os valores de referência do financiamento (SAC/Price).

## Correção da lógica financeira (12/12/2026)
Tudo sai de `simular()` e `compararFinanciamento()` (`src/lib/consorcio.ts`); telas, gráficos, resumo e PDF leem o mesmo resultado.
- **Custo:** `totalContratado` (parcelas + lance livre, sem reajuste) e `totalProjetado` (soma mês a mês do que sai do bolso, com INCC). Os passos 4 e 5 e o PDF mostram os dois; o gráfico do passo 3 mostra o projetado ("Você pagou, com reajuste"). O lance embutido é pago com a própria carta e não entra no que sai do bolso.
- **Carta:** INCC sobre o valor inteiro até a contemplação; depois, o valor corrigido (menos o embutido) rende a Selic em juros compostos, **sem IR**.
- **CDB:** `cdbAportes` = `real` (o que saiu do bolso no consórcio, mês a mês) ou `fixo` (a 1ª parcela enquanto houver parcela). IR regressivo aporte por aporte quando ativado. Seletor em "Ajustar taxas".
- **Lances:** limitados ao saldo devedor que resta depois da parcela da contemplação (`lancesEfetivos`). Antes, contemplado na última parcela, o lance era cobrado e descontado da carta sem amortizar nada.
- **Financiamento:** `baseFinanciamento` = `imovel` (mesmo imóvel, com entrada, contada uma vez) ou `credito` (o banco empresta o crédito que a carta libera, sem entrada). Juros anuais efetivos → mensais equivalentes. Diferença mostrada como "no custo contratado", não como economia garantida.
- **Campos:** o valor digitado só entra depois de 700 ms de pausa, no Enter ou ao sair do campo.
- Testes: `src/lib/consistencia.test.ts` (216 combinações).
