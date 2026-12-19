# Agente do computador — o que mudou em 19/12

## Onde fica cada parte (descoberto nesta noite)
- **O cérebro e o painel do Agente** rodam no computador da loja (programa de computador, WhatsApp Web).
  O código dele **não está** em nenhum repositório do GitHub nem na Vercel — só no computador.
- **kidelicia-agente.vercel.app** (o app do celular) é só a "casca": acha o endereço do computador e abre o painel dele.
- **Worker ka-isw1rozerk6ue982ki** (Cloudflare) tem uma cópia do painel e uma ponte assinada até o computador
  (chave AGENTE_CHAVE). Por essa ponte dá para pedir ao agente qualquer coisa que o painel pede.

## 1) "Saiu para entrega" agora avisa o cliente sozinho
`vigia-entrega.js` + `worker/worker.js`: a cada 2 min (18h–2h BRT) o worker olha o OlaClick.
Quando um pedido de entrega muda para "a caminho", ele acha o mesmo pedido no agente (pelo id do OlaClick,
ou pelo telefone) e pede `avisar-pedido {numero, tipo:"saiu"}` — igual a apertar o botão "🛵 Saiu para entrega".
Quem escreve e manda a mensagem é o próprio agente.

Proteções:
- só pedidos que mudaram nos últimos 25 min; nunca retirada nem cancelado;
- se o agente já está em "saiu"/"entregue" (alguém apertou o botão), não repete;
- cada pedido do OlaClick só é tratado uma vez (KV `kidelicia:agenteAvisoSaida:v1`);
- computador desligado: não marca, tenta de novo em 2 min;
- no máximo 5 avisos por rodada;
- **desligar**: variável `VIGIA_ENTREGA = desligado` no worker ka. Histórico: `GET /api/vigia-entrega`
  (com `?simular=1` faz uma rodada de teste que não manda nada).

Testes: `npm test` (8 casos do plano) + `node --import ./agente/worker/reg.mjs agente/worker/sandbox-worker.mjs <worker.js>`
(worker inteiro com OlaClick e agente falsos: 6 cenários, nenhuma rede real).

## 2) Painel novo: "Noite Dourada"
`tema-noite-dourada.css`: azul-marinho, preto, branco, dourado, laranja e amarelo. Fica por cima do estilo antigo
(nada apagado). Botões laranja/dourados com letra marinho escuro para dar contraste.
Já está na cópia do painel do worker ka. **No computador da loja** o painel é o do programa: para ele mudar,
cole este arquivo no fim do `<style>` do painel do programa (ou mande pro Claude quando o computador estiver conectado).
