# Banco do RC Connect (Supabase)

Migrations em `plataforma/supabase/migrations`, na ordem do nome. Testes: `cd plataforma/supabase && npm i && npm test` (sobe tudo num Postgres em memória, não precisa de Supabase nem Docker).

| Arquivo | O que tem |
| --- | --- |
| `…100_tabelas` | Tabelas, tipos e índices |
| `…200_regras` | Quem é quem, nível, recorrência, inadimplência, ranking |
| `…300_operacoes` | Funções que o app chama (contrato, parcela, pagamento, convite, campanha), avisos, rotina diária, auditoria |
| `…400_seguranca` | RLS, permissões por tela, fotos e tempo real |
| `…500_regras_iniciais` | Níveis, recorrência, benefícios, textos e campanhas em rascunho. Sem parceiro de exemplo |
| `20261228…_inadimplencia_por_parcelas` | Pedido do Raul em 28/12: inadimplência por parcelas, recorrência desligada, textos só com o que o parceiro precisa ler |

## Como funciona

- **Senha** só existe no Supabase Auth. `equipe.id` é o usuário; `parceiros.usuario_id` fica vazio até o convite ser aceito.
- **Cliente ou indicador** não é um campo: quem tem linha em `consorcios` é cliente.
- **Dinheiro e etapa** só mudam pelas funções (`registrar_contrato`, `confirmar_parcela`, `registrar_pagamento`…). O app não tem permissão para alterar essas colunas direto.
- **Permissão por tela** (`permissoes`) vale no banco, não só na interface.
- **Rotina diária** (`app.rotina_diaria`, 00h10, pg_cron): apura campanhas que acabaram, abre a próxima edição, avisa as que começam e resolve os benefícios do dia.
- **E-mails** entram na fila `emails`. O envio ainda precisa ser feito pelo servidor do app.

## Como cada regra foi interpretada (confirmar com o Raul)

As regras são a proposta dele de 18/12/2026. Valores e prazos se editam no app; estes pontos são decisão de modelagem:

1. Contrato cancelado: a conversão continua contando para nível e campanha; só o saldo não pago some.
2. Pessoa com várias cotas: conta uma vez. Cota fechada no mesmo dia da primeira usa o mesmo nível; cota posterior usa o nível do momento.
3. Adicional de recorrência: o Raul tirou em 28/12/2026. A conta continua no banco e dá zero sem linhas em `recorrencia_faixas`; o app não mostra mais.
4. Pagamento em Dobro: soma uma bonificação padrão inteira, sem recorrência, em cada venda com saldo aberto no encerramento, paga nas etapas que faltam.
5. Resort: mínimo de 6 **conversões** (a primeira mensagem falava em indicações realizadas).
6. Benefício com adimplência: 2 atrasos ou mais desde a última apuração perdem o próximo, e a conta zera.
7. Subir a exigência de um nível não rebaixa quem já estava nele.
8. Quem cancelou o consórcio sai das campanhas; quem quitou termina as que já tinham começado.
9. Inadimplência (regra do Raul de 28/12/2026): 1 parcela sem pagar não muda nada; com 2 (`configuracoes.parcelas_inadimplencia`) o parceiro continua recebendo bonificação e sai das campanhas em aberto. Decisões nossas:
   - pagar depois não devolve a vaga na campanha de que ele já saiu;
   - a campanha seguinte começa limpa, e ele só sai dela se deixar de pagar outra parcela ainda devendo a anterior;
   - as parcelas contam por consórcio: uma sem pagar em cada cota não soma duas;
   - a equipe marca cada parcela na ficha do parceiro, o sistema não descobre sozinho.

## Para ligar no Supabase

**Feito em 28/12/2026:** projeto "RC Connect" (São Paulo, plano grátis) na conta do Raul, com as 5 migrations aplicadas e a leitura diária funcionando no projeto atual da Vercel (`freela1/raul-plataforma`). Chaves no `.env.raul` da raiz, fora do Git. O login do Raul está criado (e-mail e senha no `.env.raul`) e o app inteiro lê e grava no banco. **Falta:** envio de e-mails (precisa da senha da caixa `contato@`, `SMTP_PASSWORD`). Até lá o convite vai por link/WhatsApp, a fila `emails` só acumula e o "Esqueci a senha" depende do envio limitado do próprio Supabase; o Raul troca a senha de um parceiro em Administração > Acesso dos parceiros.

**Vercel do Raul (28/12/2026):** projeto `rc-connect`, plano Hobby, servidor em São Paulo (`gru1`), endereço `app.raulconsorcio.com.br` (CNAME `app` na Hostinger; e-mail, raiz e `www` não foram alterados). O antigo `raul-plataforma.vercel.app` ainda mostra o protótipo com dados de exemplo. Publicar a partir de uma cópia sem `.git`, porque o Hobby pode recusar commit de autor fora do time:

```bash
set -a && . ./.env.raul && set +a && D=$(mktemp -d) && git archive HEAD:plataforma/app | tar x -C $D && cd $D && vercel deploy --prod --yes --token "$VERCEL_TOKEN"
```

1. Criar o projeto (região São Paulo) e aplicar as migrations na ordem.
2. Criar o login do Raul no Auth e a linha dele em `equipe` com função `admin`.
3. Guardar URL, chave anon e chave service_role nas variáveis da Vercel (`SUPABASE_SERVICE_ROLE_KEY` é usada só em `/api/equipe`, `/api/parceiro` e `/api/convite`). A service_role nunca vai para o navegador nem para o repositório.
4. Criar `CRON_SECRET` (texto aleatório, 32+ caracteres) na Vercel, junto de `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`, e publicar de novo.

## Para o Supabase grátis não pausar

`plataforma/app/vercel.json` chama `/api/manter-ativo` todo dia (entre 9h e 10h de Brasília, o máximo do plano Hobby), e a rota lê a tabela `documentos` 5 vezes. Sem as três variáveis acima ela não lê nada. O Supabase pausa por pouca atividade em 7 dias e fala em "algumas requisições por dia", sem número exato: se chegar e-mail de aviso de pausa, aumentar `LEITURAS` na rota.

## Como o app usa o banco

- `src/lib/carregar.ts` lê tudo o que a pessoa pode ver (o RLS filtra) e `src/lib/loja.tsx` tem todas as ações: cada uma grava no banco, recarrega e mostra o próprio erro.
- Criar, trocar senha ou excluir login passa pelo servidor (`src/lib/servidor.ts`), que confere se quem pediu é administrador.
- No Supabase Auth: cadastro público fechado, senha de no mínimo 8 caracteres, endereço do site `https://app.raulconsorcio.com.br`.
- A tabela `auditoria` tem registros dos testes de 28/12/2026 (nomes com "QA").
