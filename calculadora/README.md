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

## Rodada de 13/12/2026 (correções do Raul por WhatsApp)

- **Parcela e carta não trocam de índice juntas.** O Raul: *"deu a entender que o valor é corrigido pelo INCC após a contemplação"*. A **parcela** é corrigida pelo **INCC do primeiro ao último mês**; o que passa a render a **Selic** depois da contemplação é a **carta** (o crédito), se o cliente não usar. Os dois cartões do passo "O tempo" mostravam *parcela* nos dois lados e o segundo dizia "Selic", sugerindo troca de índice na parcela. Agora um cartão é a parcela (INCC, do início ao fim) e o outro é a carta (INCC até a contemplação, Selic depois). Travado por teste: mudar a Selic não altera nenhuma parcela nem os totais.
- **"Total contratado" de R$ 186.750 numa carta de 150 mil está correto** e o próprio Raul confirmou (*"é o valor da taxa de adm, então ele contratou e vai pagar por isso, tá correto"*). É carta + taxa de administração + fundo de reserva — o que ele assina, não o crédito. Nada mudou no número.
- **PDF cortando o final** (*"e tá cortando o final ali, mesmo aumentando ou diminuindo o zoom"*): cada `.rel-pg` tem altura fixa de 1123px com `overflow: hidden`, e o conteúdo passava disso (pág. 1 em 45px, pág. 2 em 83px), sendo recortado em silêncio na geração — por isso o zoom do leitor não resolvia. O espaçamento do relatório foi apertado e `baixarPdf()` passou a capturar pela **altura real** do conteúdo e encaixar na folha mantendo a proporção. Nada é cortado.
- **Tamanho para notebook.** A etapa 4 estourava a altura do palco a 100% de zoom em 1366×768 (conteúdo de 559px num palco de 519px) porque a tipografia era dimensionada por `vw` (largura) enquanto o limite é a **altura**. Agora usa `min(vw, vh)` e os dois cartões ocupam cerca de metade do palco, com margem larga — a referência aprovada pelo Gabriel. Confere a 100%, 80% e 67%.
- **Motor único:** `simular(p, antecipar)` ignorava o 2º argumento desde que a antecipação saiu da tela, mas o App ainda calculava `sem` e `com` (duas simulações idênticas por render, passadas adiante sem uso). Removidas.

### Em aberto (dependem da administradora)
- Valores de referência SAC/Price do financiamento.
- O Raul vai validar taxas e valores **com o gestor dele** (dito em 13/12).

## Auditoria do agente do Raul (13/12/2026)

Cada ponto foi conferido contra o código antes de mexer; dois eram erros reais, um estava com o diagnóstico trocado e um era pergunta.

1. **SAC e Price não sincronizavam com o PDF — era erro, corrigido.** `Relatorio.tsx` e `PrintReport.tsx` liam `fin.sac` fixo (9 ocorrências) e nem recebiam a modalidade escolhida: com Price selecionado no passo 4, o PDF seguia mostrando a 1ª parcela e os juros do SAC. Agora os dois recebem `comparar` e leem uma fonte só (`fx`), inclusive nos rótulos ("Financiamento Price" em vez de "Financiamento SAC" fixo).
2. **Lance embutido com duas bases — era erro, corrigido, mas o diagnóstico do auditor estava invertido.** Ele disse que o *valor exibido* estava errado; na verdade exibição e amortização já concordavam (as duas em reais de hoje) e quem usava outra base era o **crédito**: `curvaCarta()` descontava o percentual sobre a carta **corrigida**. Numa carta de 150 mil contemplada no mês 60 com 25% de embutido, a tela mostrava R$ 37.500 e o crédito perdia R$ 50.183. Como contratualmente o lance embutido é percentual do **crédito na contemplação**, `simular()` passou a devolver `lanceEmbutido` já corrigido (o que sai do crédito, e o que a tela e o PDF mostram) e `lanceEmbutidoHoje` para a amortização do saldo devedor, que trabalha em reais de hoje. Agora **lance exibido + crédito recebido = carta corrigida**, travado por teste.
3. **Parcelas reduzidas — resposta, sem mudança.** Em 50% e 70% encolhem o **fundo comum** e o **fundo de reserva**; a **taxa de administração é paga cheia** desde a 1ª parcela. Numa carta de 150 mil em 240 meses: cheia R$ 812,50 (fundo comum R$ 625,00 · adm R$ 175,00 · reserva R$ 12,50); 70% R$ 621,25 (R$ 437,50 · R$ 175,00 · R$ 8,75); 50% R$ 493,75 (R$ 312,50 · R$ 175,00 · R$ 6,25). É a fórmula que o Raul passou em 11/12. Como o auditor pediu, **nada foi alterado** antes da confirmação da administradora.
4. **Validação geral.** Novos testes cruzam parcela reduzida (100/70/50) × lance embutido (0/5/15/25) × contemplação (1/12/60/137/200/240) × SAC e Price: nada fica negativo ou NaN, sem INCC o contratado é igual ao projetado, e Price tem parcela constante e mais juros que o SAC no mesmo prazo. Os **três modelos de PDF** (comprar, financiar, investir) foram medidos e cabem na folha. Suíte: **53 testes**.

### Sobre valores fixos no código
O motor não tem nenhuma taxa fixa: tudo vem de `PADRAO` (`src/lib/defaults.ts`) e é editável em "Ajustar taxas". As duas únicas constantes são regras que o Raul fixou em 12/12 — `PARCELA_MINIMA` (50% da parcela cheia depois do lance) e `LANCE_EMBUTIDO_MAX` (25% da carta) — nomeadas e documentadas. Os números soltos em `Chart`, `TimeChart` e `Carta` são medidas de desenho; `VALORES` e `PRAZOS` em `Steps.tsx` são só atalhos de botão, e qualquer valor pode ser digitado.

## Ajustes finais do Raul (13/12/2026, fim da tarde)

Vieram em duas mensagens (`Raul (2).zip`, conversa das 15:52 e 16:06). O lance embutido ele já deu como corrigido; a regra da meia parcela ficou como está, como pediu.

- **Parcela final muito alta — explicada, não limitada.** Carta de R$ 300 mil em 120 meses, meia parcela e contemplação no mês 120 davam uma última parcela de R$ 261.827,00. O número **está certo**: quem paga 50% até o fim adia o fundo comum e o fundo de reserva, e com a contemplação no último mês sobra uma só parcela para absorver tudo (o total contratado continua R$ 390.000, igual a carta × 1,30). Como o Raul pediu para não eliminar valor devido nem criar teto artificial, e sim **sinalizar a quitação extraordinária**, `simular()` passou a devolver `quitacao` ({ mês, valor, vezes }, `null` quando não há concentração) e o passo da parcela mostra um aviso explicando que é o mesmo total, pago de uma vez no encerramento. Nenhum valor mudou.
- **Lance livre e híbrido nos meses de reajuste — era erro, corrigido.** O lance livre saía do bolso corrigido pelo fator da **parcela do mês anterior** (`k-1`), enquanto é percentual da **carta no mês da contemplação**. Nos meses de reajuste anual os dois fatores divergem: numa carta de 150 mil contemplada no mês 60 com 20% de lance livre, a tela mostrava R$ 30.000 e saíam R$ 37.874 do bolso. Agora o lance usa o fator da carta (`fcCarta`), `simular()` devolve `lanceLivre` já corrigido (o que sai do bolso e o que a tela mostra) e `lanceLivreHoje` para o custo contratado — mesma convenção do embutido. Desembolso, CDB, amortização e PDFs passaram a bater.
- **SAC e Price no resumo — era erro, corrigido.** Faltava o passo 5: `ResumoStage` lia `fin.sac.primeiraParcela` fixo, então o resumo mostrava a 1ª do SAC mesmo com Price escolhido (os PDFs já tinham sido corrigidos na rodada anterior). Agora lê a modalidade escolhida e o rótulo acompanha ("No financiamento Price, parcela").
- **"Mesmo crédito" com entrada — era erro, corrigido.** A base zerava a entrada. O Raul quer manter o percentual configurado e subir o valor do imóvel na proporção, para o banco financiar exatamente o crédito que a carta libera: `imóvel = crédito ÷ (1 − entrada%)`. Com crédito de R$ 150.000 e 30%, dá imóvel de R$ 214.285,71, entrada de R$ 64.285,71 e financiado de R$ 150.000 — o exemplo dele, ao centavo. Os textos da tela e dos dois PDFs que diziam "sem entrada" foram corrigidos.

Testes: **56** (eram 53). Os novos cruzam lance livre e híbrido × mês de contemplação (inclusive 12/13, 24/25, 60/61) × reajuste anual e mensal, a quitação extraordinária e o "mesmo crédito" com várias entradas e com lance embutido.
