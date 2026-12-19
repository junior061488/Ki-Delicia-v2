# Ligar tudo: computador, Instagram e Muse

Tudo do lado da internet já está no ar. Falta só o que precisa ser feito por você.

## 1. Computador da pizzaria: câmera (Conferente)

O Conferente vigia a geladeira e o balcão. Ele avisa quando alguém pega bebida ou comida e ninguém lança em nenhuma mesa na OlaClick.

1. Abra o painel do Instagram (kidelicia-insta), faça login e clique em **"⬇ Baixar o Conferente da câmera"**. A versão que vem agora já tem o **treino**.
2. Descompacte o arquivo em `C:\KiDelicia\conferente-camera` e siga o `LEIA-ME.md`:
   1. Dois cliques em INSTALAR.bat.
   2. Preencha IP e senha da câmera, o token da OlaClick e a chave do Gemini.
   3. Dois cliques em TESTAR-CAMERA.bat.
   4. Dois cliques em INICIAR.bat.
3. No painel do computador (http://localhost:8090), desenhe as zonas da geladeira e do balcão.
4. **Treinar:** em cada aviso, toque em **✓ certo** ou **✗ errado**. Quando for errado, escreva o que era. A câmera aprende com essas correções. Quando passar de 90% de acerto por 2 noites, troque `modo_teste = false`.

## 2. Instagram

O robô do Instagram (kidelicia-insta) já existe. Ele **só lê e prepara rascunhos**: não publica e não responde nada sozinho, como você pediu.
Para ligar: no painel dele, cole o **token do Instagram** (conta profissional, gerado no painel de desenvolvedor da Meta). Feito isso, ele lê menções, comentários e números da conta a cada 3 horas.

## 3. Muse (Meta)

Pelo que encontrei na pesquisa, o Muse se liga a outros sistemas por **conectores MCP**, que se adicionam como "custom connector" e pedem login (OAuth).
Não consegui abrir a documentação oficial do Muse nesta sessão. Por isso ainda **não criei** o conector da KiDelícia: não quis inventar o formato de login que ele exige.
Próximo passo: me mande um print da tela do Muse onde se adiciona um conector, ou o link da ajuda dele. Com isso eu faço um conector só de leitura (vendas, cardápio, pedidos, avisos dos agentes), para o Muse usar junto com o Instagram que ele já acessa.

## O que já está no ar (19/12)

| O quê | Versão | Volta para |
|---|---|---|
| Robô do WhatsApp: status do pedido, vigia da entrega e 5 correções | c5c67719 | 6b3cf2bb |
| Brain: não regrava mais o dia cortado | ac77732d | 82d5eef7 |
| Painel: Vendas, Rede de agentes, 3 agentes novos | d950c1ab | bacdd471 (original) |
| Instagram: Conferente da câmera v2 com treino | fc0c76ce | 949785b8 |

Como voltar cada um: veja a pasta `ops/backup-producao/`.
