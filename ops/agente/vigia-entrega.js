/* Vigia da entrega do AGENTE do computador.
   Quando o entregador marca no OlaClick que o pedido saiu, o agente (WhatsApp do computador)
   não sabia. Este vigia roda na nuvem a cada 2 minutos, olha o OlaClick e pede ao agente para
   fazer o MESMO que o botão "🛵 Saiu para entrega" do painel: avisar-pedido { numero, tipo: "saiu" }.
   Quem escreve e manda a mensagem continua sendo o agente.
   Funções puras aqui; a parte que conversa com OlaClick/agente fica no worker. */

export function faseDoStatus(st) {
  const s = String(st || "").toUpperCase();
  if (/CANCEL|REJECT/.test(s)) return "cancelado";
  if (/DELIVERED|FINALIZ|COMPLETE/.test(s)) return "entregue";
  if (/ON_THE_WAY|ON_ROUTE|DISPATCH|IN_TRANSIT|IN_DELIVERY|PICKED_UP|DRIVER_ON/.test(s)) return "saiu";
  if (/READY/.test(s)) return "pronto";
  if (/PREPAR|ACCEPT|CONFIRM|COOK|KITCHEN/.test(s)) return "preparando";
  if (/PENDING|NEW|CREATED|RECEIVED/.test(s)) return "recebido";
  return "";
}

// últimos 8 dígitos: casa 31 9xxxx-xxxx com 55 31 9xxxx-xxxx e com "5531...@c.us"
export function fimDoTelefone(v) {
  const d = String(v || "").split("@")[0].replace(/\D/g, "");
  return d.length >= 8 ? d.slice(-8) : "";
}

const quando = (v) => {
  if (!v) return 0;
  let t = String(v);
  if (/^\d{4}-\d\d-\d\d \d/.test(t) && !/[zZ]|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(" ", "T") + "Z";
  const n = Date.parse(t);
  return Number.isFinite(n) ? n : 0;
};

const ehRetirada = (x) => /TAKEAWAY|PICKUP|RETIRA/i.test(String(x?.service_type || x?.servico || ""));
const ESPERANDO = new Set(["", "novo", "pronto"]); // ainda não avisado que saiu

function telefonesDoAgente(p) {
  return [p?.telefone, p?.chat, p?.chatId, p?.cliente?.telefone, p?.id].map(fimDoTelefone).filter(Boolean);
}

/* Decide quem avisar.
   olaPedidos: lista de pedidos do OlaClick (GET /orders)
   agentePedidos: lista do agente (pedidos-do-dia)
   ja: ids do OlaClick já tratados (Set)
   agora: ms
   Retorna { avisar: [{numero, olaId, daily}], marcar: [olaId], semPar: [olaId] } */
export function planejarAvisos(olaPedidos, agentePedidos, ja, agora, { janelaMin = 25, maximo = 5 } = {}) {
  const avisar = [], marcar = [], semPar = [];
  const usados = new Set();
  const doAgente = (Array.isArray(agentePedidos) ? agentePedidos : []).filter((p) => p && p.numero != null);
  const saindo = (Array.isArray(olaPedidos) ? olaPedidos : [])
    .filter((o) => o?.id && faseDoStatus(o.status) === "saiu" && !ehRetirada(o) && !ja.has(String(o.id)))
    .filter((o) => {
      const t = quando(o.updated_at) || quando(o.created_at);
      return t && agora - t <= janelaMin * 60e3 && agora - quando(o.created_at || o.updated_at) <= 6 * 3600e3;
    });
  for (const o of saindo) {
    const olaId = String(o.id);
    const daily = String(o.daily_id ?? o.daily_number ?? "");
    const pub = String(o.public_id || "").toUpperCase();
    const tel = fimDoTelefone(o.client?.phone_number || o.phone_number || o.client_phone || "");
    const candidatos = doAgente.filter((p) => !usados.has(String(p.numero)) && !p.cancelado && p.status !== "cancelado");
    const porId = candidatos.find((p) => [p.olaId, p.olaOrderId, p.pedidoOla, p.idOla].some((x) => x != null && String(x) === olaId)
      || (pub && String(p.publicId || p.codigo || "").toUpperCase() === pub));
    const porTel = tel ? candidatos.filter((p) => telefonesDoAgente(p).includes(tel)).sort((a, b) => quando(b.em) - quando(a.em))[0] : null;
    const p = porId || porTel;
    if (!p) { semPar.push(olaId); marcar.push(olaId); continue; }
    usados.add(String(p.numero));
    marcar.push(olaId);
    if (!ESPERANDO.has(String(p.status || ""))) continue; // já saiu/entregue no agente: não repete
    if (ehRetirada(p)) continue;
    if (avisar.length >= maximo) { marcar.pop(); continue; } // fica para a próxima rodada
    avisar.push({ numero: p.numero, olaId, daily });
  }
  return { avisar, marcar, semPar };
}
