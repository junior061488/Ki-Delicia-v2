/* Caixa de areia do robô KiDelícia.
   Carrega uma CÓPIA do worker do robô no Node e conversa com ele como se fosse o WhatsAuto.
   TODA chamada de rede é interceptada aqui: nada sai para OlaClick, Gemini, ntfy, Telegram ou site.
   - OlaClick: leituras falham (o robô usa o cardápio oficial embutido); criação de pedido é só registrada.
   - Gemini: devolve o JSON roteirizado do cenário (o que uma IA correta responderia), ou falha de propósito.
   - KV: memória local. Nenhum dado real é lido nem gravado. */
import { pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export class KVFalso {
  constructor() { this.m = new Map(); }
  async get(k, o) { const v = this.m.get(k); if (v == null) return null; return o === 'json' || o?.type === 'json' ? JSON.parse(v) : v; }
  async put(k, v) { this.m.set(k, typeof v === 'string' ? v : JSON.stringify(v)); }
  async delete(k) { this.m.delete(k); }
  async list({ prefix = '' } = {}) { return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; }
}

let ROBO = null;
/** Carrega o robô a partir do arquivo dado (uma cópia por processo; o arquivo original não é alterado). */
export async function carregarRobo(arquivo) {
  if (ROBO) return ROBO;
  const dir = mkdtempSync(join(tmpdir(), 'kd-robo-'));
  const copia = join(dir, 'robo.mjs');
  writeFileSync(copia, readFileSync(arquivo, 'utf8'));
  ROBO = (await import(pathToFileURL(copia).href)).default;
  return ROBO;
}

const resp = (o, s = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });

/** Uma conversa isolada: KV próprio, rede falsa própria, relógio opcional. */
export class Conversa {
  constructor(robo, { cliente = '5500000000001@s.whatsapp.net', nome = 'Cliente Simulado', kv = new KVFalso() } = {}) {
    this.robo = robo; this.cliente = cliente; this.nome = nome; this.kv = kv;
    this.env = { 'ORDERS-KV': kv, GEMINI_API_KEY: 'simulado', OLA_CLICK_TOKEN: 'simulado', PAINEL_SENHA: 'simulado', NTFY_TOPIC: 'simulado' };
    this.fila = []; this.rede = []; this.pedidosCriados = []; this.alertas = []; this.turnos = []; this.iaFalha = false; this.n = 0;
    this.olaPedidos = null; // lista que a OlaClick simulada devolve em GET /orders (null = OlaClick fora do ar)
  }
  /** fetch falso: registra tudo e nunca sai da máquina. */
  async fetch(input, init = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url);
    const metodo = (init.method || input.method || 'GET').toUpperCase();
    const corpo = init.body ? String(init.body) : '';
    this.rede.push({ metodo, host: url.host, caminho: url.pathname });
    if (url.host === 'generativelanguage.googleapis.com') {
      if (this.iaFalha) return resp({ error: { message: 'simulado: IA fora do ar' } }, 503);
      const r = this.fila.length ? this.fila.shift() : { acao: 'conversar', texto: 'Certo! Posso ajudar em mais alguma coisa?' };
      this.iaPedidas = (this.iaPedidas || 0) + 1;
      return resp({ candidates: [{ content: { parts: [{ text: typeof r === 'string' ? r : JSON.stringify(r) }] } }] });
    }
    if (url.host === 'public-api.olaclick.app') {
      if (metodo === 'GET' && this.olaPedidos && /\/orders$/.test(url.pathname)) return resp({ data: this.olaPedidos });
      if (metodo === 'GET') return resp({ message: 'simulado: sem acesso' }, 503);
      const id = 'SIM-' + (this.pedidosCriados.length + 1);
      let b = {}; try { b = JSON.parse(corpo); } catch {}
      this.pedidosCriados.push({ metodo, caminho: url.pathname, corpo: b });
      return resp({ data: { id, daily_id: 900 + this.pedidosCriados.length, public_id: id }, id });
    }
    if (url.host === 'ntfy.sh' || url.host === 'api.telegram.org') { let b = {}; try { b = JSON.parse(corpo); } catch {} (this.alertasBrutos ||= []).push(b); this.alertas.push(b.title || b.text || corpo.slice(0, 80)); return resp({ ok: true }); }
    return resp('simulado: rede bloqueada', 503);
  }
  /** Manda uma mensagem do cliente. `ia` = o JSON que a IA simulada devolve neste turno (ou lista, se a IA for chamada mais de uma vez). */
  async enviar(texto, { ia, iaFalha = false, extra = {}, equipe = false } = {}) {
    this.fila = ia == null ? [] : Array.isArray(ia) ? [...ia] : [ia];
    this.iaFalha = iaFalha; this.iaPedidas = 0;
    const antesRede = this.rede.length, antesPed = this.pedidosCriados.length;
    const corpo = { app: 'WhatsAuto', sender: this.cliente, name: this.nome, message: texto, ...extra, ...(equipe ? { fromMe: true } : {}) };
    const esperar = [];
    const ctx = { waitUntil: (p) => esperar.push(p), passThroughOnException() {} };
    const original = globalThis.fetch; globalThis.fetch = (i, o) => this.fetch(i, o);
    const t0 = Date.now(); let j = {}, status = 0, erro = '';
    try {
      const r = await this.robo.fetch(new Request('https://robo.simulado/whatsauto', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }), this.env, ctx);
      status = r.status; j = await r.json().catch(() => ({}));
      await Promise.allSettled(esperar);
    } catch (e) { erro = String(e?.stack || e); } finally { globalThis.fetch = original; }
    const estado = JSON.parse((await this.kv.get('chat:v7:' + this.identificador())) || 'null');
    const t = { n: ++this.n, cliente: texto, robo: j.reply || '', silencioso: !!j.silent, acao: j.action || '', status, erro, ms: Date.now() - t0,
      iaChamadas: this.iaPedidas, iaSobrou: this.fila.length, rede: this.rede.slice(antesRede), pedidos: this.pedidosCriados.slice(antesPed), estado };
    this.turnos.push(t); return t;
  }
  /** Roda o agendamento do robô (cron), com a mesma rede falsa. */
  async agendado() {
    const esperar = []; const ctx = { waitUntil: (p) => esperar.push(p) };
    const antes = this.alertas.length; const original = globalThis.fetch; globalThis.fetch = (i, o) => this.fetch(i, o);
    try { await this.robo.scheduled({ cron: '*/2 * * * *' }, this.env, ctx); await Promise.allSettled(esperar); } finally { globalThis.fetch = original; }
    return this.alertas.slice(antes);
  }
  identificador() { return this._id ||= this.cliente; }
}
