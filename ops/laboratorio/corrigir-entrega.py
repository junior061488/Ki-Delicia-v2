#!/usr/bin/env python3
"""Correção do aviso de entrega no robô (uso: corrigir-entrega.py <entrada.js> <saida.js>).
1) Cliente pergunta do pedido ("cadê meu pedido", "já saiu?") -> o robô lê o status real na OlaClick e responde.
2) Agendamento (cron) vigia a OlaClick: quando um pedido sai para entrega, manda um alerta ao celular do dono
   com o botão "Avisar cliente no WhatsApp" (mensagem pronta). O WhatsAuto só responde mensagens recebidas,
   então o robô não consegue mandar mensagem sozinho para o cliente; o botão resolve com um toque."""
import sys
ent, sai = sys.argv[1], sys.argv[2]
s = open(ent, encoding='utf-8').read()
res = []
def troca(nome, velho, novo):
    global s
    n = s.count(velho)
    res.append((nome, 'ok' if n == 1 else f'FALHOU ({n} ocorrências)'))
    if n == 1: s = s.replace(velho, novo)

FUNCOES = r'''/* STATUS DO PEDIDO NA OLACLICK: cliente pergunta "cadê meu pedido" e o robô responde o status real */
function perguntaStatusPedido(mensagem) {
  const t = limpar(mensagem);
  return /cade (o |a )?(meu |minha )?(pedido|lanche|pizza|entrega|comida|hamburguer)|(pedido|pizza|lanche) (ja )?saiu|ja saiu|saiu (pra|para) entrega|ta saindo|vai demorar|quanto tempo (falta|demora|vai|ainda)|demora muito|ainda nao chegou|nao chegou|status do (meu )?pedido|meu pedido (ja|esta|ta)|previsao (de entrega|do pedido|pra chegar)|ta vindo|esta vindo|ja (ta|esta) pronto|(ta|esta) pronto|posso (ir )?buscar|ja posso buscar|ta demorando|esta demorando/.test(t);
}
function reclamacaoForte(mensagem) {
  return /reclam|pessim|horrivel|absurdo|inaceitavel|descaso|desrespeit|insatisf|decepcion|nao gostei|faltou|faltando|estorno|reembolso|devolu|dinheiro de volta|errad|fria|queimad|veio sem|nao veio/.test(limpar(mensagem));
}
function idPedidoDoEstado(estado) {
  return String(estado?.pedidoId || estado?.pedidoSite?.olaOrderId || "").trim();
}
function faseDoStatus(st) {
  const s = String(st || "").toUpperCase();
  if (/CANCEL|REJECT/.test(s)) return "cancelado";
  if (/DELIVERED|FINALIZ|COMPLETE/.test(s)) return "entregue";
  if (/ON_THE_WAY|ON_ROUTE|DISPATCH|IN_TRANSIT|IN_DELIVERY|PICKED_UP|DRIVER_ON/.test(s)) return "saiu";
  if (/READY/.test(s)) return "pronto";
  if (/PREPAR|ACCEPT|CONFIRM|COOK|KITCHEN/.test(s)) return "preparando";
  if (/PENDING|NEW|CREATED|RECEIVED/.test(s)) return "recebido";
  return "";
}
async function buscarPedidoOla(id, env) {
  if (!id || !env?.OLA_CLICK_TOKEN) return null;
  try {
    const lista = await ola("GET", "/orders?sort=-created_at&per_page=50", env);
    const arr = Array.isArray(lista) ? lista : (Array.isArray(lista?.data) ? lista.data : []);
    return arr.find((o) => String(o?.id || "") === id) || null;
  } catch {
    return null;
  }
}
function respostaStatusPedido(o, estado) {
  const n = o.daily_id || o.daily_number || estado?.numeroPedido || "";
  const num = n ? ` *#${n}*` : "";
  const retirada = String(o.service_type || "").toUpperCase() === "TAKEAWAY";
  const fase = faseDoStatus(o.status);
  if (fase === "saiu") return `Seu pedido${num} já saiu para entrega! 🛵 O entregador está a caminho. Qualquer coisa, é só chamar aqui.`;
  if (fase === "pronto") return retirada ? `Seu pedido${num} está pronto! ✅ Pode vir buscar.` : `Seu pedido${num} está pronto e já vai sair para entrega! 🛵`;
  if (fase === "preparando") return `Seu pedido${num} está sendo preparado agora na cozinha 👨‍🍳. ${retirada ? "Assim que ficar pronto, pode vir buscar." : "Assim que sair para entrega, ele vai até você."}`;
  if (fase === "recebido") return `Recebemos seu pedido${num} ✅ e ele já vai para a cozinha.`;
  if (fase === "entregue") return `Aqui no sistema seu pedido${num} aparece como ${retirada ? "retirado" : "entregue"}. Se ainda não chegou ou teve algum problema, me conta o que aconteceu que eu chamo nossa equipe agora.`;
  if (fase === "cancelado") return `Aqui no sistema seu pedido${num} aparece como cancelado. Vou chamar nossa equipe para verificar com você. Pode me contar o que aconteceu?`;
  return "";
}

/* VIGIA DA ENTREGA (agendamento): pedido saiu -> alerta ao dono com botão "Avisar cliente no WhatsApp" */
async function vigiarSaidaParaEntrega(env) {
  const kv = localizarKV(env);
  if (!kv?.get || !env?.OLA_CLICK_TOKEN) return { avisados: 0 };
  const lista = await ola("GET", "/orders?sort=-created_at&per_page=50", env);
  const arr = Array.isArray(lista) ? lista : (Array.isArray(lista?.data) ? lista.data : []);
  const saindo = arr.filter((o) => o?.id && faseDoStatus(o.status) === "saiu" && Date.now() - new Date(o.created_at || 0).getTime() < 6 * 3600e3);
  if (!saindo.length) return { avisados: 0 };
  const ja = await lerKVJson(kv, "kidelicia:avisoSaida:v1", []);
  const jaSet = new Set(Array.isArray(ja) ? ja : []);
  const novos = saindo.filter((o) => !jaSet.has(String(o.id)));
  if (!novos.length) return { avisados: 0 };
  const sessoes = await lerKVJson(kv, "kidelicia:sessions:v7", []);
  const cfg = configAlertasWorker(env);
  const alertas = [];
  for (const o of novos) {
    jaSet.add(String(o.id));
    const s = (Array.isArray(sessoes) ? sessoes : []).find((x) => idPedidoDoEstado(x?.estadoJson) === String(o.id));
    const nomeCli = String(s?.clienteNome || s?.remetenteNome || o.client?.name || "").trim();
    const primeiro = nomeCli.split(/\s+/)[0] || "";
    const zap = linkZap(s?.telefonePedido || s?.estadoJson?.telefone || s?.remetenteTelefone || s?.identificador || "");
    const n = o.daily_id || o.daily_number || "";
    const texto = `${primeiro ? primeiro + ", s" : "S"}eu pedido${n ? " #" + n : ""} da Ki Delícia saiu para entrega agora! 🛵 Já já chega aí.`;
    alertas.push({
      tipo: "entrega_saiu",
      titulo: `🛵 Pedido${n ? " #" + n : ""} saiu para entrega`,
      mensagem: `${nomeCli || "Cliente"}${zap ? "" : " (sem WhatsApp no robô: pedido do site ou balcão)"}`,
      prioridade: 3,
      tags: ["motor_scooter"],
      acoes: zap ? [{ rotulo: "Avisar cliente no WhatsApp", url: `${zap}?text=${encodeURIComponent(texto)}` }] : []
    });
  }
  await kv.put("kidelicia:avisoSaida:v1", JSON.stringify([...jaSet].slice(-300)), { expirationTtl: 3 * 24 * 3600 });
  const r = await enviarAlertasCelular(alertas.slice(0, 10), cfg);
  await registrarAlertasKV(kv, r.resultados || []);
  return { avisados: r.enviados || 0 };
}

/* RECLAMAÇÕES E ATENDIMENTO HUMANO */'''
troca('funcoes-status', '/* RECLAMAÇÕES E ATENDIMENTO HUMANO */', FUNCOES)

BLOCO = r'''      /* 8.9 CLIENTE PERGUNTA DO PEDIDO: responde o status real da OlaClick */
      if (mensagem && !emColetaDados && idPedidoDoEstado(estado) && perguntaStatusPedido(mensagem) && !reclamacaoForte(mensagem)) {
        const pedOla = await buscarPedidoOla(idPedidoDoEstado(estado), env);
        const txtStatus = pedOla ? respostaStatusPedido(pedOla, estado) : "";
        if (txtStatus) {
          const fase = faseDoStatus(pedOla.status);
          estado.ultimoStatusInformado = { status: pedOla.status, em: new Date().toISOString() };
          if (fase === "entregue" || fase === "cancelado") estado.aguardando = { tipo: "detalhe_reclamacao" };
          estado.inicioEnviado = true;
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(txtStatus) });
        }
      }
      if (mensagem && !emColetaDados && ehReclamacao(mensagem)) {'''
troca('resposta-status', '      if (mensagem && !emColetaDados && ehReclamacao(mensagem)) {', BLOCO)

troca('agendamento-vigia', '''  async scheduled(_event, env, ctx) {
    const tarefa = (async () => {''', '''  async scheduled(_event, env, ctx) {
    const vigia = vigiarSaidaParaEntrega(env).catch(() => null);
    if (ctx?.waitUntil) ctx.waitUntil(vigia);
    else await vigia;
    const tarefa = (async () => {''')

open(sai, 'w', encoding='utf-8').write(s)
for n, r in res: print(f'{n}: {r}')
