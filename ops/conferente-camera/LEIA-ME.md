# Conferente KiDelícia: câmera × mesas

Avisa no seu WhatsApp quando alguém **pega uma bebida (ou leva algo do balcão) e não lança em nenhuma mesa** na Olá Click.

## Como funciona

1. A câmera iCSee vigia só **dois pontos**: a porta da geladeira e o balcão onde a comida sai. Não precisa enxergar as mesas.
2. Quando algo mexe num desses pontos, o programa tira umas fotos e pergunta ao Gemini (a mesma IA do robô do WhatsApp) o que saiu: "2 Coca lata", por exemplo.
3. Ele lê os pedidos da Olá Click a cada 20 segundos e vê o que entrou de novo em cada mesa.
4. Se em **8 minutos** nada parecido foi lançado (ou se foi lançado até 15 minutos antes), ele avisa no WhatsApp com a hora, o que saiu e a foto.

Não avisa nestes casos:
- **Reposição** (colocar bebida dentro da geladeira) ou abrir e fechar sem tirar nada.
- Quando a IA ficou em dúvida. Fica marcado como "incerto" no painel e não manda mensagem.
- Fora do horário de funcionamento.

## Onde roda

No **PC da pizzaria** (o mesmo onde roda o Agente). Ele precisa estar na **mesma rede da câmera**, porque a câmera não manda vídeo para fora pela internet. Se for usar outro aparelho, um mini PC ou notebook velho com Windows serve.

## Instalação (uma vez, uns 15 minutos)

1. Instale o **Python** em https://www.python.org/downloads/ e marque **"Add Python to PATH"**.
2. Copie esta pasta para o PC (ex: `C:\KiDelicia\conferente-camera`).
3. Dê dois cliques em **INSTALAR.bat**. No fim ele abre o `config.toml` no Bloco de Notas.
4. Preencha no `config.toml`:
   - `ip`, `usuario`, `senha` da câmera (veja abaixo como achar);
   - `token` da Olá Click: o mesmo do robô (no Cloudflare, worker **kidelicia**, em *Settings → Variables*: `OLA_CLICK_TOKEN`);
   - `gemini_chave`: a mesma do robô (`GEMINI_API_KEY`);
   - seu WhatsApp em `[aviso.callmebot]` (veja abaixo).
5. Dê dois cliques em **TESTAR-CAMERA.bat**. Se aparecer "FUNCIONOU!", copie o endereço mostrado para `url_manual`.
6. Dê dois cliques em **DESCOBRIR-PEDIDO.bat**. Ele mostra se o programa entendeu a mesa e os itens de um pedido de verdade. Se vier errado, mande o arquivo `dados/exemplo-pedido.json` para o Claude (já vem sem os dados dos clientes).
7. Dê dois cliques em **INICIAR.bat**. O painel abre no navegador (http://localhost:8090).
8. No painel, clique em **Desenhar zonas** e marque a porta da geladeira e o ponto do balcão.
9. Deixe rodando 1 ou 2 noites em **modo teste**: os avisos aparecem no painel, mas não vão para o WhatsApp. Se estiver acertando, troque `modo_teste = false` no `config.toml`.
10. (Opcional) **INICIAR-COM-WINDOWS.bat** faz o programa abrir sozinho quando o PC liga.

## Achando os dados da câmera iCSee

- **IP**: no app iCSee, toque na câmera → ⚙️ Configurações → *Sobre o dispositivo* / *Informações da rede*. Também aparece no roteador, na lista de aparelhos conectados.
- **Usuário**: quase sempre `admin`.
- **Senha**: a senha do *dispositivo* (não a da sua conta do app). Em muitas câmeras vem vazia. Se você nunca trocou, troque agora no app e use a nova.
- O programa testa sozinho os formatos de endereço mais comuns dessas câmeras (porta 554).
- Se nenhum funcionar: no app, veja se existe a opção **ONVIF / RTSP** e ligue. Teste no VLC: *Mídia → Abrir fluxo de rede* →
  `rtsp://IP:554/user=admin&password=SENHA&channel=1&stream=1.sdp?real_stream`

> ⚠️ Segurança: **não** abra a porta da câmera no roteador para a internet. O programa só precisa dela dentro da rede da pizzaria.

## Aviso no WhatsApp

**Opção 1: CallMeBot (grátis, só texto, só para o seu número)**
1. Abra https://www.callmebot.com, vá em *WhatsApp API* e siga o passo de ativação: salvar o número deles e mandar a frase de autorização que o site mostra.
2. Eles respondem com a sua **apikey**.
3. Preencha `telefone` (ex: `5531999998888`) e `apikey` em `[aviso.callmebot]`.

**Opção 2: com foto.** Use `telegram` ou `ntfy` (o robô do WhatsApp já tem campo para ntfy/Telegram no painel), ou uma Evolution API/Z-API se um dia tiverem uma.

Pode usar mais de um: `canais = ["callmebot", "telegram"]`.

## Treinar a câmera

Em **Últimas conferências**, cada aviso tem os botões **✓ certo** e **✗ errado**.
- Errou? Toque em **✗ errado** e escreva o que era (ex.: "era reposição", "era Guaraná, não Coca", "funcionário pegou para ele").
- A partir daí, essas correções entram na pergunta que o programa faz para a IA, separadas por zona, e ela para de repetir o mesmo engano.
- O painel mostra a taxa de acerto ("90% de acerto em 40 marcados"). Quando passar de 90% por 2 noites, já dá para desligar o modo teste.
- As correções ficam em `dados/treino.jsonl`, só no PC.

## Ajustes finos (config.toml)

| O quê | Onde | Padrão |
|---|---|---|
| Tempo para lançar antes de avisar | `espera_minutos` | 8 |
| Lançou antes de pegar, conta até | `antecedencia_minutos` | 15 |
| Horário dos avisos | `hora_inicio` / `hora_fim` | 17:00–23:59 |
| Sensibilidade de cada zona | no painel (barrinha) | 0,06 |

A barrinha de cada zona no painel mostra o movimento ao vivo. O tracinho laranja é o ponto em que conta como evento. Se dispara à toa (gente passando), aumente a sensibilidade ou desenhe a zona menor.

## Arquivos

- `dados/fotos/` guarda as fotos de cada evento por 7 dias (apagadas automaticamente).
- `dados/*.jsonl` tem o registro do dia: eventos, lançamentos, conferidos e alertas.
- `dados/conferente.log` é o diário do programa.

## Custos

- O Gemini só é chamado quando algo mexe na geladeira ou no balcão: umas 100 a 300 vezes por noite, com fotos pequenas. Pela tabela de preço do Gemini Flash, isso deve dar menos de R$ 1 por noite (é uma estimativa: confira no painel do Google depois da primeira semana).
- O CallMeBot é grátis.
