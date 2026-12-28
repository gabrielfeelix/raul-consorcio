# Handoff — LP versão A: refazer "Como funciona" e "Com o Raul"

Leia antes: `docs/STATE.md` e `docs/DECISIONS.md`. Base: commit `dd40a3c` (main).
No ar: https://raul-consorcio-v3.vercel.app (versão A; `/b/` é teste, ignorar).

## O problema
Duas seções seguidas repetem o mesmo esqueleto: **título + texto à esquerda (sticky) e uma lista vertical crescendo à direita**.
- `website/app/src/components/Construcao.astro` — "Como funciona o consórcio": linha do tempo vertical com 5 etapas e ícones; animação em `construir()` de `src/scripts/motion.ts`.
- `website/app/src/components/ComORaul.astro` — "Como é fazer consórcio com o Raul": conversa estilo WhatsApp (3 trocas), balões entram em sequência.

O Gabriel (designer) quer que cada uma tenha apresentação própria, do jeito que LPs modernas de produto/design apresentam processos. Pode virar 2 seções novas em vez de uma.

## Tarefa
1. Pesquisar como LPs modernas apresentam processo/etapas: Framer marketplace e templates, Godly, Awwwards, landing pages de fintech e produto (ex.: Nubank, Revolut, Stripe, Linear, Wise, Mercury). Trazer 4–6 referências concretas com URL e o mecanismo de cada uma (interação, layout, motion).
2. Escolher e implementar uma apresentação para "Como funciona" e outra, diferente, para "Com o Raul". Decisões de layout, tipografia e motion na thread principal (Opus).
3. Validar: prints 1440×900 e 390×844; rodar um agente persona de baixo letramento (ex.: motorista de app, 5ª série, desconfiado) e um crítico de design de estúdio. Corrigir o que eles apontarem.
4. Publicar (abaixo), commit e push na main, atualizar `docs/STATE.md`.

## Regras do Gabriel e do Raul (valem para tudo)
- **Não** usar: texto à esquerda + componente vertical à direita; blocos iguais lado a lado (3–4 colunas); barrinha vertical vermelha ao lado de texto; numeração 01/02/03; rótulo pequeno em caixa alta acima de título; visual de "revista editorial" (só tipografia grande, fios e frases soltas). Tudo isso lê como "cara de IA".
- **Sim**: componentes modernos e bonitos, com affordance óbvia, pouca informação por bloco. Texto de leitura alinhado à esquerda; centralizar só título de impacto.
- Manter os termos técnicos (mostram que o Raul é do ramo), sempre com explicação simples junto: carta de crédito = valor do bem; contemplação = quando o dinheiro sai; lance = entrada para sair antes; assembleia = sorteio do mês; taxa de administração = pagamento da empresa, já na parcela. O conteúdo atual das 5 etapas está no array `passos` de `Construcao.astro`.
- O Raul e o Gabriel gostaram da ideia da **conversa** (dúvida do cliente + resposta do Raul). Pode mudar a forma, não precisa sumir. Não usar moldura de app (barra verde/fundo bege): só rosto + balões.
- Página curta e mobile-first: sem pin longo, sem layout shift em animação, sem esperas longas (a conversa roda inteira em ~4 s). WhatsApp sempre verde (`#1a8f4a`). Copy calma, sem pressa.
- A logo RC (provisória) não explica etapas: fica só na marca.

## Rodada 27/11 (tarde) — o que já foi tentado e reprovado
- **Implementado e descartado** (não commitado): stepper com barras tipo stories + "palco" com roda de 10 ícones de pessoa, chips de termo, botões "< Próxima"; conversa com botões de resposta rápida. Gabriel: "cara de IA, ícones muito ruins". Ícone de linha genérico e stepper de SaaS = reprovado.
- **Referências reprovadas**: demos do marketplace Framer (Scroll Stack Cards, Scroll Flip, How It Works Steps, Stack Scroll Reveal, Scroll Services 3D, Split Cards), Apple Card, Raycast, Chat Messages, Bodak chat modal (nem existe mais no site), Awwwards: Mansellmade, Iris Yirei Hu, Paxafe, Omnira, Zelh.
- **Áudio/voz do Raul: não** (cringe). Conversa só em texto.
- **Sobreviveram (ponto de partida)** — Awwwards Inspiration:
  - "da pra pensar": Studio Nordost, processo com ícones em motion — https://www.awwwards.com/inspiration/our-process-studio-nordost (vídeo: https://assets.awwwards.com/awards/element/2025/07/686539d584989772074281.mp4)
  - "+-": Mosey, cena ilustrada que muda por etapa — https://www.awwwards.com/inspiration/hero-section-animations-mosey (vídeo: https://assets.awwwards.com/awards/element/2024/04/66211e5b9f18c987559463.mp4)
  - "viajadão mas legal": Gigantic Media, process steps — https://www.awwwards.com/inspiration/process-steps-gigantic-media
  - "viajado mas legal": 1910 Genetics, storytelling timeline — https://www.awwwards.com/inspiration/storytelling-timeline-1910-genetics
  - Condição do Gabriel: ousado pode, mas **fácil de entender** para cliente leigo.
- **Exemplo de "sem cara de IA" (Gabriel amou)**: Wealthsimple — https://www.wealthsimple.com. Não copiar, mas é o tom certo: fonte geométrica com personalidade (sans tipo Futura nos textos, serifada só no título grande "Trusted by over 4 million Canadians"), botões em pílula com contorno fino, frase curta centralizada, muito respiro, gradiente suave de fundo, cartões arredondados em cor pastel, um objeto 3D bonito (moeda) em vez de ícone.
- **Segunda rodada de refs (27/11)**: reprovadas Maxima Finance, ZAK, Noomo; Explicit "+-, sem cara de IA mas feio". Lento: links quebrados. Obsidian Assembly e Obys Ukraine: lindas, mas não para o Raul (salvas em `../jogos/cova-para-um/referencias-externas/site-landing-page.md`).
- **Terceira rodada (27/11)**: reprovadas Affirm, Klarna Pay in 4, Afterpay, Wealthsimple automated-investing, Sezzle, Splitwise. "+-": Airbnb host/homes. "Legalzinho, bom pra celular": Apple Pay (https://www.apple.com/apple-pay/). "Legal, mas pra vender produto": Monzo savings (https://monzo.com/savings-isas).
- **Ao listar refs**: um link por item, numeração batendo com o link, e **ver o print da seção antes de mandar** (descrever só o que está no print, nunca de memória).
- **Como trabalhar a próxima rodada**: ver os 4 (frames de vídeo via ffmpeg `fps=6/dur,tile=3x2`, ou filmstrip Playwright), extrair o mecanismo comum, propor 1–2 direções em texto + 1 quadro de referência ANTES de codar, esperar ok. Fonte que funcionou: busca `site:awwwards.com/inspiration <tema>`; vídeos em `assets.awwwards.com/awards/element/...mp4`. Fonte que não funcionou: marketplace Framer (genérico).

## Rodada 27/11 (noite) — 3 modelos no ar para comparar
Público, sem login (projeto Vercel separado `raul-consorcio-modelos`, não é o oficial):
- Modelo 1 https://raul-consorcio-modelos.vercel.app/ — Como funciona `modelo="troca"` (escuro, foto `casa-cena.webp` + um cartão de interface por etapa) + Com o Raul `modelo="trilho"` (dúvidas em cartões arrastáveis).
- Modelo 2 https://raul-consorcio-modelos.vercel.app/modelos/2/ — Como funciona `modelo="pilha"` (claro, cartões empilhados tipo notificação) + Com o Raul `modelo="baralho"`.
- Modelo 3 https://raul-consorcio-modelos.vercel.app/modelos/3/ — `troca` + Com o Raul `modelo="jornada"` (fotos reais do Raul).
Código: props `modelo` em `src/components/Construcao.astro` e `ComORaul.astro`; páginas `src/pages/modelos/2.astro` e `3.astro`. `index.astro` hoje usa o modelo 1 (produção raul-consorcio-v3 NÃO foi atualizada).

**Veredito do Gabriel:**
- Como funciona, modelo 2 (pilha): "não achei horrível, mas os cards parecem IA, dá pra melhorar". A base (foto real + pílulas + cena) fica; refazer o visual dos cartões de interface.
- Com o Raul: os 3 "uma merda". Recomeçar. Não precisa ser conversa nem dúvidas: pode ser processo ou outra coisa legal. Sem áudio/voz.
- Direção geral: **confiança e cinema** (cinematográfico, foto real, câmera lenta), nada de cara de desenho infantil. Já há câmera (zoom/deslocamento por etapa) e vinheta na cena.
- Conferir: num print dele o texto do cartão de trás ainda vazava na pilha; o conserto (`.is-atras > * {opacity:0}`) está no código, confirmar no link.
- Limpar depois: `construir()` em `src/scripts/motion.ts` ficou sem uso (a seção não tem mais `data-build`); apagar o projeto Vercel `raul-consorcio-modelos` quando escolher.

## Rodada 27/11 (fim) — estado atual
- **Como funciona** virou cena de cinema guiada pela rolagem (`Construcao.astro`, prop `modelo` ignorada): a foto abre até a tela cheia, fica fixa (~3,5 telas), câmera com zoom/deslize pela rolagem, pílulas acompanham a etapa (clicar rola até ela), letreiro grande direto na foto com palavras subindo uma a uma. Sem cartões de interface (Gabriel: "cara de IA"). Pedido dele: "scroll muda as tabs, animação orgânica". Pin longo foi pedido explícito dele.
- **Com o Raul**: index usa `modelo="jornada"` (fotos reais do Raul, 4 passos). Gabriel: "para de inventar moda, só explica de forma legal como é". Ainda não validado por ele.
- No ar para ver (sem login): https://raul-consorcio-modelos.vercel.app/ (index). Produção oficial raul-consorcio-v3 NÃO atualizada.
- Falta: validação com as personas (baixo letramento + crítico de estúdio), publicar na produção quando ele aprovar, limpar `construir()` de `motion.ts`, páginas `/modelos/*` e o projeto Vercel `raul-consorcio-modelos`.

## Rodada 30/11 — Figma e ajustes
- Código (commit `9c6545f`): Como funciona troca a foto por etapa (casa, carro, trator, prédio, família `b-hero`) com fusão; base mais escura atrás do letreiro. Com o Raul (jornada): só o 1º cartão tem foto do Raul. Gabriel: versão atual é a favorita.
- **Figma** (arquivo do Gabriel, não criar outro): https://www.figma.com/design/DhpQBtPAEASqIIZVuecL5f
  - Page 1: versões A–F da LP inteira montadas NA MÃO (auto-layout, camadas nomeadas, Montserrat), frames "A · 27/11 ✓" … "F · 30/11 ✓" a partir de x=3727; componentes em "Componentes" (y≈16600), fotos em "Assets · Fotos" (y≈16000). A=3024967, B=a4680a3 /, C=a4680a3 /modelos/2/, D=a4680a3 /modelos/3/, E=5ecc32e, F=9c6545f.
  - **Revisão incompleta**: o agente revisor (comparar cada versão com o site renderizado e corrigir, começando pela F) foi interrompido no meio. Retomar.
  - Páginas "Referências — Geral" (14 sites inteiros em print: Cuberto, Family, Jesko Jets, Nothing, Teenage Engineering, Rejouice, Rauno, Snellenberg, Darkroom, Koto, Hello Monday, Locomotive, Immersive Garden, Poolsuite) e "Referências — Hero / Autoridade / Como funciona / Prova social / Formulário / FAQ / Contato / Footer" (bloco "21st.dev" com ~20 links cada). "Referências — Já aprovadas" vazia.
  - Falta: agente de refs "serviço com autoridade" (Awwwards/Framer, prints por seção) para as páginas por seção; preencher "Já aprovadas".
  - Regra do Gabriel: versões nossas = montadas em camadas (nunca print); print só para referências.
- **PC caiu (tela azul 0x1A MEMORY_MANAGEMENT, 30/11 14:59)** com 3 agentes + Chromium em paralelo. WSL usa 12 GB de 16. Regra: um agente pesado (build/Chromium) por vez. Sugerido ao Gabriel: diagnóstico de memória do Windows, saúde do SSD, `.wslconfig` memory=8GB.

## Como publicar
```
cd website/app && npm run build
D=<pasta de deploy ligada ao projeto raul-consorcio-v3>
cp -r dist/. $D/ && cd $D && vercel deploy --prod --yes
```
A pasta de deploy anterior ficava no scratchpad da sessão e some. Se não existir: criar pasta nova, copiar `dist/`, `vercel link --yes --project raul-consorcio-v3` (conta `gabrielbarbosa-8923`) e **apagar o `.env.local` e o `.gitignore` que o link cria** antes do deploy (senão sobem como arquivo público). Playwright para QA: `npm i playwright` numa pasta do scratchpad (chromium já está em `~/.cache/ms-playwright`). Servir `dist/` com `python3 -m http.server`.

## Pegadinhas já resolvidas (não reintroduzir)
- `motion.ts` captura links `href^="#"` para rolagem suave; confere o href no clique porque o botão de WhatsApp do resultado nasce `#` e vira externo.
- No `<script>` da simulação, não usar variáveis antes de declarar (já quebrou o resultado uma vez).
- Astro engole espaço entre texto e elemento inline quando há quebra de linha no markup.

## Ainda depende do Raul
CNPJ real (o zerado no rodapé é o maior gatilho de desconfiança), administradoras parceiras, depoimentos reais com foto, fotos novas dele, taxas reais por modalidade, revisão dos textos na voz dele (FAQ de FGTS inclusa).

## Rodada 30/11 (noite) — FigJam e prints 21st.dev
- **FigJam** https://www.figma.com/board/avptYWAxSSmm9VluWqmAe1 (Raul-fluxograma): seção "Calculadora" (fluxograma das 5 etapas + cartões com as regras e contas de cada etapa + notas "Em aberto") e seção "Sistema" (como cada um entra, telas do Raul e do parceiro, tabela "Quem pode o quê", etapas, comissão e níveis). Feito a partir do código (`calculadora/app/src/lib`, `plataforma/app/src/lib`).
- Divergência marcada: README da calculadora diz Selic depois da contemplação; o código segue INCC (`fba3661`). Confirmar com o Raul.
- **Figma de design**: as 8 páginas "Referências — …" ganharam o frame "Prints — 21st.dev" (161 cartões: print 16:10, título, autor, link). As listas de links originais em 0,0 de cada página sumiram durante a sessão (não foi o agente); se não foi intencional, recuperar pelo histórico de versões.

## Rodada 06/12 — reunião de 01/12 com o Raul (calculadora feita; plataforma a fazer)
Transcrição: `D:\Downloads\raul reunião.txt` (123 min). Prazo: até 20/12; meta do Gabriel, 5 a 10/12. O Raul ficou de mandar taxas reais e tabela de antecipação.

Gosto do Raul (vale para tudo): fundo escuro, **nada de seção com fundo vermelho** (vermelho só em detalhe), logo em vários lugares (inclusive marca d'água), texto **centralizado**, nada de fonte fina/editorial/itálico, cards grandes com imagem em vez de listas pequenas, cards em vez de tabela (a escolha fica salva no navegador).

**Calculadora: feita** (commit "feat(calculadora): rodada da reunião de 01/12", no ar em raul-calculadora.vercel.app). Detalhes em `calculadora/README.md`, seção "Decisões da reunião de 01/12/2026". Resolve a divergência INCC×Selic: depois da contemplação, a carta rende a Selic.

**Plataforma (`plataforma/app`): feita em 06/12** (itens 1–11 e 13; o 12, tema claro/escuro, já existia no menu do usuário). Pendente do Raul: WhatsApp real (`WHATS_RAUL` em `src/lib/regras.ts`), logo nova, níveis/comissões/campanhas reais. Login da equipe: e-mail `lorena@raulconsorcios.com.br` entra como equipe. Lista original:
Parceiro:
1. Início: prioridade para nível atual, benefícios do nível atual e do próximo, e **campanhas** (ativas em verde, futuras em cinza com "começa em X dias"; ex.: prêmio iPhone). Espaço para o parceiro **sugerir campanha** (vai para o Raul).
2. A lista de indicações sai do início e vira um botão ("Ver minhas indicações").
3. Detalhe da indicação: andamento, valor, **prazo de recebimento** ("faltam X dias") e "se você fosse Ouro/Platinum, receberia R$ X" (sempre mostrar o próximo nível). A comissão fica no nível em que o contrato fechou.
4. Resumo financeiro do parceiro: a receber e total já recebido.
5. Botão de WhatsApp para falar com o Raul (verde, no topo).
Raul/admin:
6. Início: crescimento de indicações em relação ao mês anterior; parceiros que indicaram no mês; o gráfico passa a ser **só de indicações** (fechamentos ficam em Relatórios).
7. Relatórios: parceiros que não indicaram no mês e a data da última indicação de cada um.
8. Tela do parceiro: card "Total já pago" e "se estivesse no próximo nível".
9. Pipeline: coluna "Perdido" (hoje "Não avançou").
10. **Campanhas** separadas dos níveis: criar campanha com nome, prêmio, início, fim e níveis a que vale; status ativa/agendada/encerrada; lista em cards (não tabela).
11. Vários usuários (a Lorena também acompanha parceiros): papéis e um painel admin para editar níveis, comissões, prazos e campanhas.
12. Tema claro/escuro escolhido pelo usuário e salvo no navegador. Escuro pende para vinho; nada de fundo vermelho.
13. Logo RC provisória na plataforma (selo "R" provisório em `src/components/layout/Marca.tsx`); marca d'água onde couber.

## Rodada 3 da plataforma — pedido do Gabriel em 06/12 (feito, ver a seção seguinte)
Feedback da rodada 06/12: "fez errado". Cards com cara de white label, campanhas sem lógica de gestão, sem imagens, home mal hierarquizada.

**Antes de codar:** procurar no Dribbble dashboards SaaS modernos, num estilo mais Apple (cards sem linha lateral ou superior, sem cara de template). Mostrar 4–6 referências com print e link, escolher uma direção e só então codar. Princípios: **hierarquia** (o mais importante maior e primeiro), **proximidade** (agrupar o que é relacionado), **repetição** (os mesmos componentes em todas as telas, cara de design system). Conferir cada tela em print, em 1440×900 e 1366×650, antes de mandar.

**1. Administração (gestão de entidades)** — uma área "Administração" para o admin, com listagem, criação, edição e exclusão de:
- **Usuários:** listagem, editar login (e-mail) e senha, ativar/desativar, função. Matriz de permissões por tela: o que cada função vê e o que edita (admin, equipe e, se fizer sentido, financeiro). Ao criar conta para outra pessoa, escolher o nível de acesso. Revisar tela por tela o permissionamento.
- **Campanhas:** em tabela com imagem, prêmio, período, níveis e status; criar e editar com **upload de imagem** (no protótipo, base64 no localStorage ou URL).
- **Níveis e comissões** (já existe; levar para dentro da Administração).
- **Parceiros:** editar dados de acesso (e-mail e senha) e reenviar convite.

**2. Campanhas com imagem**
- Toda campanha tem imagem (iPhone, viagem etc.). Usar fotos de exemplo do Unsplash nos dados de exemplo.
- Na home do parceiro: a campanha mais nova ou mais próxima de acabar vira **destaque grande** com a imagem; as outras ficam menores. Selo "Nova" quando acabou de sair e "Termina em X dias" quando está acabando.
- **Tela própria de Campanhas para o parceiro** (ativas, próximas, encerradas).
- **Notificação** quando nasce uma campanha nova: no sino e na notificação do navegador.

**3. Home do parceiro**
- O bloco de cima à direita (a receber, próximo pagamento, tempo que falta) está mal hierarquizado. O próximo pagamento tem que parecer uma **data se aproximando** (contagem regressiva visual, calendário), com o valor em destaque e o total recebido em segundo plano.
- Melhorar o conjunto com o cartão do nível.

**4. Pedidos da transcrição ainda não atendidos (reler `D:\Downloads\raul reunião.txt`, de 49:00 a 1:34:00)**
- Indicações do parceiro: área "informações a visualizar"; ao clicar numa indicação (ou arrastar), aparece o resumo dela ao lado (Raul, 58:00). Descrição curta embaixo de cada fase e mais espaço no histórico (55:00). Cabeçalho do detalhe centralizado (56:24).
- Parceiro, financeiro: quadradinhos com quanto vai receber, quanto já recebeu ao todo e quanto teria se fosse do próximo nível (1:15:48).
- Níveis: um "?" de como funciona para subir de nível; onboarding em modal com ilustração, além do tour (1:03:39, 1:07:54).
- Dashboard do Raul: botão para escolher quais blocos aparecem (1:08:29).
- Notificações em tempo real para o Raul quando chega indicação (1:25:41) e push do navegador para o parceiro.
- Login: fundo com foto do Raul ou de imóvel (o Raul ainda vai mandar as fotos).
- Detalhe do lead (lado do Raul): botão de WhatsApp, registrar conversa e nota interna (já existe; revisar o visual).

## Rodada 3 da plataforma — feita em 06/12
No ar em raul-plataforma.vercel.app (commits "design system novo, Administração e campanhas com foto" e "campanha com meta e progresso, recebimento, pendências da reunião").

**Referências aprovadas (Dribbble):** widgets escuros da Outcrowd (26970884, 27019482), App Store refeita (26766122), calendário de destacar (26712260), Monef (27389006), gestão de usuários escura (25748099), painel lateral ChronoTask (27417903). No ajuste de campanha e pagamento: Referral program (27892978), Invite friends (27587685), Reward card (27743587).

**Design system** (`src/components/ds/blocos.tsx`): Secao, Estatistica, BarraProgresso (o que falta fica hachurado), PontoStatus, Lista/ItemLista, Tabela, AlternarVisao + useVisao (cartões × tabela salvo no navegador), ContagemData, Recebimento (valor em cima, data embaixo, linha do fechamento ao pagamento) e PainelLateral. Tokens em `globals.css`: o escuro é o padrão (o claro continua no menu do usuário), cartões sem borda, raio de 16px nos cartões e 10px nos elementos internos. Gráficos sem vermelho; vinho só no botão principal.

**Administração** (`/admin`, só para o admin ou para quem tem a permissão "Administração"):
- Usuários: login (e-mail), senha (com botão para gerar), função (admin, equipe ou financeiro) e ativo; exclusão com confirmação; nunca fica sem admin.
- Permissões: matriz por tela (Sem acesso / Vê / Edita) para equipe e financeiro. O menu esconde as telas sem acesso, a rota mostra um aviso e, com "Vê", somem as ações (marcar pago, mover no quadro, nova indicação, novo parceiro).
- Campanhas: tabela ou cartões, filtro por status, painel com envio de foto (reduzida para 1400px) ou link, meta de contratos, ganha ou sorteio, níveis e prévia.
- Níveis e comissões: o mesmo editor de "Níveis e prêmios" (`components/niveis/ConfigNiveis.tsx`).
- Acesso dos parceiros: e-mail de login, nova senha, bloqueio, copiar e reenviar o convite.
- `/equipe` redireciona para `/admin/usuarios`.

**Campanhas:** toda campanha tem foto (Unsplash nos exemplos, em `FOTOS` de `lib/exemplo.ts`), meta e tipo. O cartão mostra "Feche X contratos e ganhe", o prêmio, a foto como objeto e o progresso do parceiro (contratos fechados dentro do período). No início do parceiro, a mais urgente (termina em até 7 dias) ou a mais nova vira destaque. Tela própria `/campanhas` para o parceiro (ativas, próximas, encerradas). O aviso chega em tempo real (`components/layout/TempoReal.tsx`): no protótipo, entre abas pelo evento `storage`; com o banco, vira assinatura no Supabase. Notificação do navegador pelo botão "Ativar avisos" no sino. O Raul recebe aviso de indicação nova do mesmo jeito.

**Início do parceiro:** campanha em destaque e próximo pagamento (componente Recebimento) na primeira dobra; nível com o que muda no próximo e outras campanhas; três números (a receber, já recebido, se fosse o próximo nível) e atalho para as indicações.

**Pendências da reunião atendidas:** resumo da indicação ao lado ao clicar ou arrastar ("informações a visualizar", 58:00); descrição de cada fase e histórico com mais espaço (55:00); cabeçalho da ficha centralizado (56:24); quadradinhos do financeiro (1:15:48); "?" no nível e onboarding em modal ilustrado antes do tour (1:03:39, 1:07:54); botão Personalizar no início do Raul (1:08:29); aviso em tempo real para o Raul (1:25:41).

**Login:** confere e-mail e senha nos dados do navegador. Acessos de exemplo: raul@raulconsorcios.com.br / raul123 (admin), lorena@raulconsorcios.com.br / lorena123 (equipe), financeiro@raulconsorcios.com.br / fin123 (financeiro), parceiros ativos com parceiro123 (ex.: mariana.alb@email.com). Usuário desativado e parceiro bloqueado não entram; quem tem convite pendente é mandado para o link do convite. O "Trocar de perfil" no menu continua para demonstração. A versão dos dados subiu para 6: o navegador recria os exemplos na primeira abertura.

**Ainda depende do Raul:** fotos dele ou de imóvel para o login (hoje é o frame do Reels), logo nova, WhatsApp real, níveis, comissões e campanhas reais.

## Rodada 11–12/12 — calculadora dourada, regras do Raul e PDF Plano Patrimonial (feita)
Fonte: conversa de WhatsApp do Raul (`D:\Downloads\Raul.zip`, 11–12/12) e respostas dele de 12/12. Detalhes de regra em `calculadora/README.md` (seções de 11–12/12). No ar: https://raul-calculadora.vercel.app.

**Identidade nova (vale para todos os apps daqui em diante):** o Raul trocou o vermelho pelo **dourado do logo RC**. Ouro em degradê de metal (`--ouro` em `calculadora/app/src/styles.css`: `#fbe9a6 → #e9c15c → #c8922b → #a8741a`), fosco, sem brilho de cassino. Fundo preto com foto escurecida (`public/fundo-casa.webp`), cartões translúcidos (vidro), carta com fio dourado e luz que corre devagar pela borda. **Verde em degradê** (`#9cf0bf → #43cc86 → #1f9a63`) para valor bom do cliente (consórcio, ganho, economia); vermelho apagado (`#e0725f`) só para custo/juros. O Raul adora **texto e cards centralizados**. Logos oficiais em `public/marca/` (`horizontal-dourado-negativo.svg`, `vertical-dourado-negativo.svg`, `simbolo-positivo.svg`, marca d'água).

**Calculadora, o que mudou:**
- Parcela = (carta ÷ prazo) × [(1 + fundo de reserva) × % da parcela + taxa adm]; taxa 28%, fundo 2%, 240 meses (testes com a tabela do Raul).
- Antecipação da taxa saiu.
- Modalidades no passo "O tempo": sorteio, lance embutido (até 25%), híbrido, livre. Parcela mínima depois do lance fixa em 50% da cheia; excedente reduz o prazo.
- Financiamento: 12% a.a., 432 meses, entrada 30%. Índices: INCC 6%, Selic 13,5%, CDI 13%.
- Resumo virou jornada (hoje → contemplação → fim do plano). Financiamento com medalhão "ou" e barras de total pago.
- **PDF "Plano Patrimonial"**: baixa direto (html-to-image + jsPDF, `src/components/Relatorio.tsx` + `src/relatorio.css`), 2 páginas A4 no visual escuro/dourado, nome do cliente no topo, conteúdo muda com a finalidade (comprar / ia financiar / fazer render). Montserrat local via `@fontsource`.

**Pendente com o Raul:** validar os valores de referência do financiamento (SAC R$ 1.181,44 e Price R$ 965,52 por R$ 100 mil).

## Próxima tarefa — plataforma de parceiros vira **RC Connect**
O Raul deu nome ao app de parceiros: **RC Connect — Programa de Parceiros**. Logo de referência: `plataforma/referencias/rc-connect-logo.jpeg` (monograma RC dourado, "CONNECT" em serifada espaçada, "PROGRAMA DE PARCEIROS" dourado entre fios). Ele quer ver o app no ar com o layout novo.
1. Trocar a identidade de `plataforma/app` para a mesma da calculadora: preto, ouro em degradê, cartões de vidro, verde em degradê para ganho, sem vermelho de marca. Tema claro continua existindo (ver como o dourado fica no claro).
2. Nome "RC Connect" no login, no topo e no título da aba; fazer a logo em SVG a partir da referência (o "CONNECT" do print é serifado e fino; o Gabriel achou a fonte fina demais no escuro: usar peso maior ou a Montserrat, conferir legibilidade).
3. Seguir as regras de visual da plataforma (memória `feedback-plataforma-visual`): referências antes de codar, hierarquia, nada de card white label, campanha com foto, admin completa.
4. Conferir com Playwright (1440×900 e 390×844), commit, push e `vercel deploy --prod --yes` em `plataforma/app` (raul-plataforma.vercel.app, escopo freela1).

## Rodada 12/12 — plataforma vira RC Connect (feita)
Aprovado pelo Gabriel: logo A (Cinzel) e a home reorganizada. No ar em raul-plataforma.vercel.app.
- **Tokens** (`plataforma/app/src/app/globals.css`): `--brand` virou ouro (`#ddb045` no escuro, `#a8741a` no claro) com `--on-brand` escuro; classes `.ouro` (botão principal, degradê de metal), `.ouro-suave`, `.texto-ouro`, `.texto-verde`, `.barra-ouro`, `.barra-verde`, `.vidro` (Liquid Glass) e `.carta` (preto com fio dourado). Vermelho só apagado para erro (`--danger`). Fundo `.fundo-app`: no escuro, a casa da calculadora (`public/fundo-casa.webp`) bem escurecida + luz dourada + granulado.
- `Card`, barra lateral, barra do celular e cartões de campanha são vidro. Botão `variante="marca"` é ouro. `BarraProgresso` é dourada por padrão. `Estatistica tom="ok"` é verde em degradê; `tom="ouro"` existe.
- **Logo** (`components/layout/Marca.tsx`): símbolo RC oficial + "CONNECT" em Cinzel 600 (`--font-cinzel`). No topo só RC + CONNECT; `<Marca completa />` (com "Programa de parceiros") no login e no convite. Título da aba: "RC Connect · Programa de Parceiros".
- **Login/convite**: centralizado, sempre escuro, logo completa, cartão de vidro.
- **Home do parceiro**: topo centralizado com selo do nível e um único CTA dourado; carta do próximo pagamento no meio, "A receber" e "Já recebido" (verde) dos lados; campanha do mês em quadrado com a foto inteira e o texto por cima; nível centralizado com o que muda no próximo e "se já fosse X"; outras campanhas em quadradinhos com foto; atalho para as indicações.
- Cartões com `dark` na classe forçam os tokens escuros (carta e fotos ficam escuras no tema claro).
- **Ajustes de 12/12 (noite):** fundo mais escuro e cinzas mais claros no escuro (`--dim #b3b3bb`, `--faint #8e8e97`); vidro com fundo escuro por baixo. Campanha do mês e nível viraram retângulos deitados (`lg:min-h-[380px]`), e o "se já fosse X" virou uma faixa dourada. Saiu o cartão "indicações feitas" da home. A tela de campanhas não estica mais a foto. A busca do topo é um campo de vidro com os resultados num dropdown, sem modal; no celular, a lupa abre a busca em tela cheia. O tema salvo agora fica em `rc-connect-tema`.

## Rodada 27/12 — banco do RC Connect (modelado e testado, app ainda não ligado)

**Feito:** ajustes rápidos no ar (diferença de tempo na calculadora, aviso de parcela em atraso, convite para virar cliente) e o banco inteiro em `plataforma/supabase`. Leia `docs/BANCO.md` antes de mexer.

**O app ainda usa localStorage** e as regras antigas (4 níveis, valor fixo + por 100 mil, prazo por nível). Falta:

1. Trocar `src/lib/loja.tsx` para ler e gravar no Supabase, chamando as funções do banco. Não repetir a conta de nível, comissão ou ranking no navegador.
2. Login, convite (`/convite/[codigo]` com `ver_convite` e `aceitar_convite`), "Recuperar senha" (hoje o botão não faz nada) e criação de usuário da equipe pelo servidor.
3. Telas a adaptar: níveis (5, sem valor fixo nem prazo), pagamentos (2 etapas por contrato, parcelas do indicado, suspenso, cancelado), ficha da indicação (várias cotas), campanhas (ranking no lugar de meta e sorteio), acesso do parceiro (consórcios e atrasos).
4. Telas novas (mostrar referências ao Gabriel antes): ranking da campanha para o parceiro e programa de experiências.
5. Tirar o que é só de demonstração: "Trocar de perfil", "restaurar exemplo", senhas e parceiros de `lib/exemplo.ts`, fotos do Unsplash, `WHATS_RAUL` fixo (usar `configuracoes.whatsapp`), avisos lidos e preferências no localStorage.
6. Servidor que envia a fila de `emails`.

**Depende do Gabriel/Raul:** acesso ao Supabase, confirmação das regras de 18/12, número do WhatsApp, fotos dos prêmios e as 11 fotos da LP.

## Rodada 27/12 — LP em preto e dourado, 12 versões (4 a 15)

O Raul odeia fundo vermelho. A primeira leva (partículas, luz na foto e 3D) foi **recusada pelo Gabriel**: "culto alienígena", "textura credo", "cara de IA". Foi apagada (está no commit `1ce67b4`). Não voltar a efeito, 3D nem brilho.

A segunda leva é foto real, cor chapada (preto, branco e `#edb83d`), Montserrat, texto curto e uma ferramenta útil já na primeira tela. No ar em https://raul-lp-versoes.vercel.app (`/lp/4/` até `/lp/15/`; a raiz abre a 13), projeto `raul-lp-versoes` no escopo `freela1`. A conta `gabrielbarbosa-8923`, dona do `raul-consorcio-modelos` e do `raul-consorcio-v3`, não está logada na CLI: para publicar na oficial, logar nela ou mudar o projeto de conta. **A LP oficial (`raul-consorcio-v3`) não mudou.**

- **4, Quanto fica por mês:** simulador sobre a foto (casa, carro, máquina, reforma), total do consórcio contra o do banco, como funciona, Raul.
- **5, Oi, eu sou o Raul:** a pessoa completa a frase ("Quero comprar uma casa de uns R$ 300 mil...") e recebe a resposta na hora. Depois "Às vezes eu digo não".
- **6, Consórcio serve para você?:** três perguntas com cinco respostas possíveis, inclusive "não", e a tabela consórcio, banco e guardar sozinho.

**Versão 10 (`/lp/10/`), a direção certa:** o Gabriel lembrou que a LP deve ter a cara da calculadora: escuro, dourado brilhante em degradê, fonte branca, foto da casa sumindo no preto, painel de vidro, e a **mesma ordem de seções da LP oficial** (abertura, Raul, como funciona, com o Raul, simulação, vídeos, dúvidas, final). A carta da calculadora virou `components/lp/Carta.astro` e atravessa as 5 etapas do "como funciona", ficando dourada na contemplação. A conta é a de `scripts/lp/conta.ts`.

**Versões 11 e 12, com cara de LP brasileira** (a 10 não foi aprovada; ele pediu referências de Framer e Shopify, tipo advocacia e produto, em preto e dourado). Estilo comum em `styles/premium.css`:
- `/lp/11/` "Escritório": Raul de terno, barra de simulação na abertura, faixa dourada de números, cartões com foto e preço, tabela consórcio x financiamento. Refs: Ashford Law, Attorn e Veritas (Framer).
- `/lp/12/` "Loja": página de produto em que a carta é o produto ("240x de R$ 1.625 sem juros"), com fotos, opções, vitrine, contas lado a lado e barra de compra fixa. Refs: Aureon Gold (Framer), Gravity Gold (Shopify).

**Versões 13, 14 e 15, para ler (28/12):** o Gabriel achou que a 10 e as seguintes "parecem loja, cheias de imagem" e pediu para olhar o que consultores de consórcio fazem e voltar à lógica da LP antiga: capa com uma frase, quem é, como funciona, simulação, vídeos, dúvidas, final. Foco em leitura, 2 a 3 fotos por página e **um** efeito de rolagem em cada. Refs: DOCS Consórcios, Sérgio Bonfim (freel.com.br), Lance Consórcio, LARYA. Estilo em `styles/leitura.css` (importa o `premium.css`), simulação em `scripts/lp/leitura.ts`, dúvidas em `data/perguntas.ts`.
- `/lp/13/`: a LP antiga mais bonita. Raul na capa com a frase original; a explicação acende palavra por palavra; simulação em frase ("Quero comprar uma casa de R$ 300.000").
- `/lp/14/`: casa na capa, cada título é uma pergunta do visitante; barras de consórcio e banco crescem com a rolagem.
- `/lp/15/`: retrato do Raul, texto dele em primeira pessoa; a carta da calculadora acompanha as etapas e fica dourada; tabela consórcio x financiamento.

Terceira leva, pedida como "bem diferentes" da segunda (`/lp/7/`, `/lp/8/`, `/lp/9/`):

- **7, O que cabe no seu mês?:** vitrine branca com 13 fotos e o preço por mês, filtro por parcela e por tipo, detalhe com a comparação com o banco. Os itens e valores são exemplos, ficam no topo de `7.astro`.
- **8, Cinema:** uma tela só, foto inteira, cantos retos, com valor, parcela e tempo embaixo (casa, carro, caminhão, terreno). Abaixo, quatro temas em letra grande e o Raul.
- **9, Sem juros.:** cartaz dourado com letra gigante e o Raul recortado (`raul-corte.webp`), número enorme da diferença para o banco, frase com fotos no meio e o telefone gigante.

- Base comum: `src/layouts/Lp.astro`, `src/styles/lp.css`, `src/components/lp/`, `src/scripts/lp/conta.ts` (a conta) e `zap.ts` (já leva o `?ref=` da indicação para o WhatsApp).
- Fotos em `public/img/lp/`: `raul-*` são as duas que o Raul mandou em 26/12. As outras são do Pexels e do Unsplash, de uso livre.

**Falta ao escolher:** casa usa os padrões da calculadora (28% + 2%, 240 meses, 12% a.a. e 30% de entrada no banco); **carro, máquina e reforma são hipótese**, confirmar com o Raul. Confirmar o WhatsApp, tirar o `noindex` e publicar na oficial.

## Rodada 28/12 — LP nova, do zero (`/lp/16/`)

O Gabriel recusou as 14 anteriores ("muito ruim mesmo") e descreveu a ordem das seções. A nova não usa nada delas além de fotos, a conta (`scripts/lp/conta.ts`) e o link do WhatsApp.

- Ideia: **luz dourada do fim do dia**. Fotos de fim de tarde, vidro translúcido por cima, texto centralizado e fundos que alternam preto, grafite e azul-noite.
- Ordem: capa (casa acesa) → Raul → sonhos (painéis que abrem com dicas) → como funciona (foto real de um prédio, um apartamento acende por mês, único efeito de rolagem; recortes gerados por `website/app/scripts/luzes-predio.py`) → dúvidas (o Raul responde) → calculadora em 3 toques → final (família chegando em casa).
- Código: `src/pages/lp/16.astro`, `src/components/exp/`, `src/styles/exp.css`, `src/data/sonhos.ts`.
- No ar: https://raul-lp-versoes.vercel.app (a raiz abre a 16).
- Pedidos do Gabriel no mesmo dia: texto da capa bem no meio; no computador, cada seção cabe inteira na tela, abaixo do cabeçalho; o prédio desenhado saiu (cara de IA).
- **Falta:** aprovação do Gabriel e do Raul; confirmar taxas de carro, máquina e reforma (hipóteses), os textos das dicas e o WhatsApp; tirar o `noindex` ao publicar na oficial.

**Rodada 2 da `/lp/16/` (28/12), pelo retorno do Gabriel ("ficou bem melhor que os outros"):**
- Fotos com cara de IA trocadas por fotos reais do Unsplash (`public/img/exp/`), com cor mais calma. Sobrou só o prédio, que ele gostou.
- Raul sem as etiquetas de 8 anos e +100 clientes; "Atendimento em todo o Brasil".
- Sonhos em abas no topo, com um texto e uma foto. Prédio acende desde o primeiro scroll e mostra mês, valor pago e situação da carta (exemplo de R$ 90 mil em 80 meses).
- Dúvidas em conversa, com a foto do Raul inteira. Calculadora sem fundo colorido, foto do sonho até o resultado e tabela consórcio x financiamento. Contatos no rodapé.
- **Ideia guardada:** o Raul recortado atrás de uma placa de vidro com a resposta (`Perguntas.astro` no commit `461d7df`). O Gabriel gostou da ideia, mas a luz do recorte não combinou.
- **Ideia em aberto:** prédio em 3D (Blender). O Gabriel vai mostrar o atual ao Raul antes.

**Rodada 3 da `/lp/16/` (28/12):**
- Sonhos em duas formas para ele escolher: `/lp/16/` (`Sonhos.astro`, uma foto só, na seção inteira) e `/lp/17/` (`SonhosB.astro`, sem foto, lista de palavras). O resto das duas páginas é igual. Depois da escolha, apagar a outra.
- Prédio só com título e texto; saíram mês, valor pago e carta.
- Dúvidas com a foto do Raul na horizontal (`img/exp/raul-mesa.webp`). Foto refeita inteira pelo GPT Luna (`codex exec -m gpt-6-luna`) a partir de `lp/raul-noite.webp`, com mais fundo e mais detalhe. A primeira tentativa, com o rosto antigo colado por cima, foi recusada.
- Calculadora: a escolha é um formulário com cinco cartões iguais (3 + 2), rádio, seleção em dourado e botão Continuar (uma foto grande com quatro menores foi recusada); resultado só com a parcela, uma frase e duas barras. A conta completa fica em "Ver a conta".
- Corrigido: a mensagem do WhatsApp da calculadora saía com "undefined" no lugar do sonho.
