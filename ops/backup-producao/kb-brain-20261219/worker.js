/* KiDelícia Brain — site privado (Cloudflare Worker).
   Rotas: /entrar e /sair (login), / (painel), /kb-runtime.js, /_blob/<id> (fotos),
   /api/db/*, /api/ai, /api/assets, /api/sync. Tudo exige login, menos a tela de entrar.
   Bindings: BANCO (Durable Object SQLite), ROBO (service → worker kidelicia), AI (Workers AI),
   SENHA, GEMINI_API_KEY, GROQ_API_KEY (segredos), INGEST_TOKEN (para as tarefas agendadas gravarem). */
import PAGINA from './index.html';
import RUNTIME from './kb-runtime.js.txt';
import D3 from './d3.min.js.txt';
import JSZIP from './jszip.min.js.txt';

/* ---------- suíte KiDelícia: faixa do topo, ícones e "instalar como app" ---------- */
import SUITE_CSS from './suite.css.txt';
import SUITE_JS from './suite.js.txt';
import MANIFESTO from './manifest.json.txt';
import ICONE_SVG from './icone.svg.txt';
import ICONE_180 from './icone-180.png';
import ICONE_192 from './icone-192.png';
import ICONE_512 from './icone-512.png';
import SW_JS from './sw.js.txt';
const SUITE = {
  '/suite.css': [SUITE_CSS, 'text/css; charset=utf-8'], '/suite.js': [SUITE_JS, 'text/javascript; charset=utf-8'],
  '/manifest.webmanifest': [MANIFESTO, 'application/manifest+json'], '/icone.svg': [ICONE_SVG, 'image/svg+xml'],
  '/icone-180.png': [ICONE_180, 'image/png'], '/icone-192.png': [ICONE_192, 'image/png'], '/icone-512.png': [ICONE_512, 'image/png'], '/favicon.ico': [ICONE_192, 'image/png'], '/sw.js': [SW_JS, 'text/javascript; charset=utf-8'],
};
const suite = p => SUITE[p] ? new Response(SUITE[p][0], { headers: { 'content-type': SUITE[p][1], 'cache-control': p === '/sw.js' ? 'no-cache' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } }) : null;


const COOKIE = 'kb_sessao';
const SEG = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=31536000',
};
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEG, ...h } });
const enc = new TextEncoder();
async function hmac(chave, txt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(chave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(txt)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
function igual(a, b) { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }
async function token(env, exp) { return exp + '.' + await hmac('kb-sessao::' + env.SENHA, String(exp)); }
async function logado(req, env) {
  if (!env.SENHA) return false;
  const c = (req.headers.get('cookie') || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  if (!c) return false;
  const v = decodeURIComponent(c.slice(COOKIE.length + 1)); const [exp] = v.split('.');
  if (!(Number(exp) > Date.now())) return false;
  return igual(v, await token(env, exp));
}
// Envios: só foto, áudio, vídeo ou PDF (SVG e HTML ficam de fora porque podem rodar código na página).
const tipoOk = t => typeof t === 'string' && (/^(image\/(jpeg|png|webp|gif|avif|heic|heif)|audio\/[\w.+-]+|video\/[\w.+-]+|application\/pdf)$/).test(t);
const telaEntrar = (erro = '') => new Response(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Entrar</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icone.svg"><link rel="apple-touch-icon" href="/icone-180.png"><meta name="theme-color" content="#0e0f12">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0f12;font:16px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#f4f4f5}
form{width:min(360px,92vw);background:#17181c;border:1px solid #26272d;border-radius:16px;padding:28px;display:grid;gap:14px}
.ic{width:44px;height:44px;border-radius:12px;background:#f2541b;display:grid;place-items:center;font-weight:800;font-size:20px}
h1{margin:4px 0 0;font-size:20px}p{margin:0;color:#a1a1aa;font-size:14px}label{font-size:14px;font-weight:600}
input{width:100%;padding:13px 14px;border-radius:10px;border:1px solid #33343b;background:#0e0f12;color:#fff;font-size:16px}
button{padding:13px;border:0;border-radius:10px;background:#f2541b;color:#fff;font-weight:700;font-size:16px;cursor:pointer}.cx{position:relative}.cx input{padding-right:84px}.ver{position:absolute;right:6px;top:50%;transform:translateY(-50%);padding:7px 10px;font-size:13px;font-weight:600;background:transparent;border:1px solid currentColor;opacity:.75;border-radius:8px}small{color:#8a8a93;font-size:12px;text-align:center}.ic{object-fit:cover;box-shadow:0 8px 24px rgba(242,84,27,.35)}form{box-shadow:0 30px 80px rgba(0,0,0,.45)}.er{color:#fb7185;font-size:14px}</style></head>
<body><form method="POST" action="/entrar"><img class="ic" src="/icone-192.png" alt="" width="52" height="52"><h1>KiDelícia Brain</h1><p>Área privada. Use a mesma senha do painel do robô.</p>
<label for="s">Senha</label><div class="cx"><input id="s" name="senha" type="password" autocomplete="current-password" required autofocus><button type="button" class="ver" aria-label="Mostrar senha" onclick="const i=document.getElementById('s');const v=i.type==='password';i.type=v?'text':'password';this.textContent=v?'Ocultar':'Mostrar';this.setAttribute('aria-label',v?'Ocultar senha':'Mostrar senha')">Mostrar</button></div>
${erro ? `<div class="er" role="alert">${erro}</div>` : ''}<button type="submit">Entrar</button><small>Fica conectado por 90 dias neste aparelho.</small></form></body></html>`, { status: erro ? 401 : 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEG } });

/* ---------------- banco (Durable Object com SQLite, uma instância só) ---------------- */
import { DurableObject } from 'cloudflare:workers';
const erro = (msg, s) => Object.assign(new Error(msg), { s });
const caminhoOk = p => typeof p === 'string' && /^[\w-]+(\/[\w.:-]+)+$/.test(p) && p.split('/').length % 2 === 0 && p.length < 300;
export class Banco extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs(path TEXT PRIMARY KEY, col TEXT, data TEXT, version INTEGER, updated INTEGER, deleted INTEGER DEFAULT 0);
      CREATE INDEX IF NOT EXISTS docs_up ON docs(updated);
      CREATE TABLE IF NOT EXISTS blobs(id TEXT, parte INTEGER, tipo TEXT, dados BLOB, PRIMARY KEY(id, parte));`);
    this.ultimo = 0;
  }
  agora() { const t = Math.max(Date.now(), this.ultimo + 1); this.ultimo = t; return t; }
  sync(since) {
    return this.sql.exec('SELECT path,data,version,updated,deleted FROM docs WHERE updated > ? ORDER BY updated LIMIT 5000', since).toArray()
      .map(x => ({ path: x.path, data: x.deleted ? null : JSON.parse(x.data), version: x.version, updated: x.updated, deleted: !!x.deleted }));
  }
  ler(path) { const r = this.sql.exec('SELECT data FROM docs WHERE path=? AND deleted=0', path).toArray()[0]; return r ? JSON.parse(r.data) : null; }
  escrever(op, path, data) {
    if (!caminhoOk(path)) throw erro('caminho inválido', 400);
    const col = path.split('/').slice(0, -1).join('/');
    const atual = this.sql.exec('SELECT data,version,deleted FROM docs WHERE path=?', path).toArray()[0];
    const agora = this.agora(); const ver = (atual?.version || 0) + 1;
    if (op === 'delete') { if (atual) this.sql.exec("UPDATE docs SET deleted=1,data='null',version=?,updated=? WHERE path=?", ver, agora, path); return { ok: true, version: ver, updated: agora }; }
    let novo;
    if (op === 'set') novo = data ?? {};
    else if (op === 'update' || op === 'merge') {
      if (op === 'update' && (!atual || atual.deleted)) throw erro('documento não existe', 404);
      novo = { ...(atual && !atual.deleted ? JSON.parse(atual.data) : {}), ...(data || {}) };
    } else throw erro('op inválida', 400);
    const txt = JSON.stringify(novo);
    if (txt.length > 1_500_000) throw erro('documento grande demais', 413);
    this.sql.exec('INSERT INTO docs(path,col,data,version,updated,deleted) VALUES(?,?,?,?,?,0) ON CONFLICT(path) DO UPDATE SET data=excluded.data,version=excluded.version,updated=excluded.updated,deleted=0', path, col, txt, ver, agora);
    return { ok: true, data: novo, version: ver, updated: agora };
  }
  guardarBlob(id, tipo, buf) {
    const P = 1_500_000; const u = new Uint8Array(buf);
    this.sql.exec('DELETE FROM blobs WHERE id=?', id);
    for (let i = 0, n = 0; i < u.length || n === 0; i += P, n++) this.sql.exec('INSERT INTO blobs(id,parte,tipo,dados) VALUES(?,?,?,?)', id, n, tipo, u.slice(i, i + P).buffer);
    return { id };
  }
  lerBlob(id) {
    const ps = this.sql.exec('SELECT tipo,dados FROM blobs WHERE id=? ORDER BY parte', id).toArray(); if (!ps.length) return null;
    const tam = ps.reduce((s, p) => s + p.dados.byteLength, 0); const out = new Uint8Array(tam); let o = 0;
    for (const p of ps) { out.set(new Uint8Array(p.dados), o); o += p.dados.byteLength; }
    return { tipo: ps[0].tipo, dados: out.buffer };
  }
  listar(col) { return this.sql.exec('SELECT path,data,version FROM docs WHERE col=? AND deleted=0 ORDER BY path', col).toArray().map(x => ({ path: x.path, data: JSON.parse(x.data), version: x.version })); }
  apagarBlob(id) { this.sql.exec('DELETE FROM blobs WHERE id=?', id); return { ok: true }; }
}
const banco = env => env.BANCO.get(env.BANCO.idFromName('kidelicia'));
const dbWrite = (env, op, path, data) => banco(env).escrever(op, path, data);
const lerDoc = (env, path) => banco(env).ler(path);

/* ---------------- IA ---------------- */
// O robô do WhatsApp usa gemini-3.5-flash-lite com a mesma chave: o painel só usa esse modelo em último caso,
// para não gastar a cota do atendimento aos clientes.
const GEMINI = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash-lite'];
const RAPIDO = ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite'];
const naoExiste = new Set();
async function gemini(env, b) {
  if (!env.GEMINI_API_KEY) return { falhou: 'sem chave' };
  const tools = [];
  if (b.tools?.length) tools.push({ functionDeclarations: b.tools.map(t => { const o = { name: t.name, description: t.description || '' }; if (t.parameters) o.parameters = t.parameters; return o; }) });
  else if (b.search) tools.push({ google_search: {} });
  const corpo = { contents: b.contents, generationConfig: { temperature: 0.7, maxOutputTokens: 8192 } };
  if (tools.length) corpo.tools = tools;
  if (b.json && !tools.length) corpo.generationConfig.responseMimeType = 'application/json';
  let ultimo = ''; const tent = [];
  for (const m of (b.modelo && GEMINI.includes(b.modelo) ? [b.modelo] : (b.json || b.tools?.length || b.search) ? GEMINI : RAPIDO)) {
    if (naoExiste.has(m) || m === b._sem) continue;
    let r;
    try {
      const gc = { ...corpo.generationConfig, thinkingConfig: m.startsWith('gemini-3') ? { thinkingLevel: 'low' } : { thinkingBudget: m.includes('lite') ? 0 : 1024 } };
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify({ ...corpo, generationConfig: gc }) });
    } catch (e) { ultimo = String(e); continue; }
    if (r.status === 404) { naoExiste.add(m); tent.push(m + ' 404'); continue; }
    if (!r.ok) { ultimo = m + ' ' + r.status; tent.push(ultimo + ' ' + (await r.text()).slice(0, 160)); continue; }
    const j = await r.json(); const c = j.candidates?.[0]; const parts = c?.content?.parts || [];
    const calls = parts.filter(p => p.functionCall).map(p => ({ name: p.functionCall.name, args: p.functionCall.args || {} }));
    const text = parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
    if (!calls.length && !text) { ultimo = m + ' vazio ' + (c?.finishReason || ''); continue; }
    const sources = (c?.groundingMetadata?.groundingChunks || []).map(g => g.web && { url: g.web.uri, title: g.web.title }).filter(Boolean);
    return { text, calls, content: c.content, sources, model: m, tentativas: tent };
  }
  return { falhou: ultimo || 'nenhum modelo', tentativas: tent };
}
function textoSimples(contents) {
  return contents.map(c => (c.parts || []).map(p => p.text || (p.functionResponse ? 'RESULTADO ' + p.functionResponse.name + ': ' + p.functionResponse.response?.resultado : '')).join('\n')).join('\n\n');
}
async function groq(env, b) {
  if (!env.GROQ_API_KEY) return { falhou: 'sem groq' };
  const msg = [{ role: 'user', content: textoSimples(b.contents) }];
  const modelos = b.search ? ['openai/gpt-oss-120b#busca', 'openai/gpt-oss-20b#busca', 'openai/gpt-oss-120b'] : ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile'];
  for (const mm of modelos) {
    const [m, busca] = mm.split('#');
    const corpo = { model: m, messages: msg, temperature: 0.7, max_tokens: 8000 };
    if (busca) { corpo.tools = [{ type: 'browser_search' }]; corpo.tool_choice = 'auto'; }
    if (b.json && !busca) corpo.response_format = { type: 'json_object' };
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.GROQ_API_KEY }, body: JSON.stringify(corpo) }).catch(() => null);
    if (!r?.ok) { b._tg = (b._tg || []).concat(m + ' ' + (r ? r.status + ' ' + (await r.text()).slice(0, 200) : 'rede')); continue; }
    const j = await r.json(); const msgR = j.choices?.[0]?.message; const t = msgR?.content;
    const sources = [];
    for (const et of msgR?.executed_tools || []) {
      for (const x of et?.search_results?.results || []) if (x?.url) sources.push({ url: x.url, title: x.title || '' });
      for (const u of String(et?.output || '').match(/https:\/\/[^\s)\]"'<>]+/g) || []) if (!sources.some(z => z.url === u)) sources.push({ url: u, title: '' });
    }
    if (t) return { text: t.replace(/【[^】]*】/g, ''), calls: [], sources: sources.slice(0, 8), model: 'groq ' + mm };
  }
  return { falhou: 'groq' };
}
async function workersAI(env, b) {
  if (!env.AI) return { falhou: 'sem workers ai' };
  try {
    const r = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [{ role: 'user', content: textoSimples(b.contents) }], max_tokens: 4000 });
    const t = typeof r?.response === 'string' ? r.response : JSON.stringify(r?.response ?? '');
    if (t) return { text: t, calls: [], sources: [], model: 'workers-ai llama-3.3-70b' };
  } catch (e) { return { falhou: String(e) }; }
  return { falhou: 'workers ai vazio' };
}
async function ia(env, b) {
  if (!Array.isArray(b?.contents) || !b.contents.length) throw Object.assign(new Error('pedido inválido'), { s: 400 });
  const ROBO_MODELO = 'gemini-3.5-flash-lite';
  const g0 = await gemini(env, { ...b, _sem: ROBO_MODELO }); if (!g0.falhou) return g0;
  const temImg = b.contents.some(c => (c.parts || []).some(p => p.inline_data));
  if (!b.tools?.length && !temImg) { const q0 = await groq(env, b); if (!q0.falhou) return { ...q0, tentativas: (g0.tentativas || []).concat(b._tg || []) }; }
  const g = await gemini(env, { ...b, modelo: ROBO_MODELO }); if (!g.falhou) return g;
  if (b.tools?.length) return { erro: 'IA com ferramentas indisponível agora', code: 'rate_limited', s: 429 };
  const temImagem = b.contents.some(c => (c.parts || []).some(p => p.inline_data));
  if (temImagem) return { erro: 'IA de imagem indisponível agora', code: 'rate_limited', s: 429 };
  const q = await groq(env, b); if (!q.falhou) return { ...q, tentativas: (g.tentativas || []).concat(b._tg || []) };
  const w = await workersAI(env, b); if (!w.falhou) return w;
  return { erro: 'Todas as IAs estão ocupadas agora (' + g.falhou + ')', code: 'rate_limited', s: 429 };
}

/* ---------------- sincronização com o OlaClick (pelo robô) ---------------- */
const SITE = 'https://ki-delicia-17.ola.click/products';
const robo = (env, p) => env.ROBO.fetch(new Request('https://kidelicia.jg061488.workers.dev' + p, { headers: { 'user-agent': 'kidelicia-brain-site' } }));
function parseMenu(html) {
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/); if (!m) return [];
  const a = JSON.parse(m[1]); const memo = new Map();
  const MARC = new Set(['Reactive', 'ShallowReactive', 'Ref', 'ShallowRef', 'EmptyRef', 'EmptyShallowRef', 'Set', 'Map', 'Date', 'NuxtError']);
  const ref = x => (typeof x === 'number' && Number.isInteger(x) && x >= 0) ? r(x) : x;
  function r(i) {
    if (memo.has(i)) return memo.get(i);
    const v = a[i];
    if (Array.isArray(v)) {
      if (v.length && typeof v[0] === 'string' && MARC.has(v[0])) { const o = v.length > 1 && typeof v[1] === 'number' ? r(v[1]) : null; memo.set(i, o); return o; }
      const out = []; memo.set(i, out); for (const x of v) out.push(ref(x)); return out;
    }
    if (v && typeof v === 'object') { const out = {}; memo.set(i, out); for (const k in v) out[k] = ref(v[k]); return out; }
    memo.set(i, v); return v;
  }
  const raiz = r(0); const visto = new Set(); const cats = [];
  (function walk(o, d) {
    if (d > 50 || !o || typeof o !== 'object' || visto.has(o)) return; visto.add(o);
    if (!Array.isArray(o)) { if (Array.isArray(o.products) && o.name) cats.push(o); for (const k in o) walk(o[k], d + 1); }
    else for (const x of o) walk(x, d + 1);
  })(raiz, 0);
  const menu = []; const feito = new Set();
  for (const c of cats) for (const p of c.products) {
    if (!p || typeof p !== 'object' || feito.has(p.id)) continue; feito.add(p.id);
    const vs = (p.product_variants || []).filter(v => v && typeof v === 'object');
    const ps = [...new Set(vs.filter(v => v.price != null && v.price !== '').map(v => parseFloat(v.price)))].sort((x, y) => x - y);
    const preco = ps.length ? (ps.length === 1 ? `R$ ${ps[0].toFixed(0)}` : `R$ ${ps[0].toFixed(0)} a ${ps[ps.length - 1].toFixed(0)}`) : null;
    const variacoes = vs.filter(v => v.price != null && v.price !== '' && v.name).map(v => `${v.name} R$ ${parseFloat(v.price).toFixed(0)}`);
    menu.push({ cat: String(c.name).replace(/[^\w\sÀ-ú&()\-]/gu, '').trim(), nome: p.name, preco, desc: String(p.description || '').slice(0, 120), variacoes: variacoes.slice(0, 6) });
  }
  return menu;
}
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[^\x00-\x7f]/g, '');
const brt = s => { let t = String(s); if (!/[zZ]|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(' ', 'T') + 'Z'; return new Date(Date.parse(t) - 3 * 3600e3); };
const ymd = d => d.toISOString().slice(0, 10);
const CH = { DELIVERY: 'delivery', TAKEAWAY: 'retirada', TABLE: 'mesa', ONSITE: 'mesa' };
const titulo = s => s.toLowerCase().replace(/(^|[^a-zà-ú])([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase());
/* microfone: o áudio vira texto pelo Gemini (o modelo do robô fica por último) */
const MODELOS_VOZ = ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite'];
async function transcrever(env, b) {
  if (!env.GEMINI_API_KEY) return { ok: false, erro: 'Falta a chave do Gemini no servidor.' };
  const audio = String(b?.audio || '');
  if (!audio || audio.length > 4_000_000) return { ok: false, erro: 'Áudio vazio ou longo demais.' };
  const corpo = { contents: [{ role: 'user', parts: [
    { text: 'Transcreva exatamente o que foi falado neste áudio, em português do Brasil. É o dono de uma pizzaria fazendo uma pergunta para a equipe de marketing e vendas dele. Responda só com o texto falado, sem comentários. Se não houver fala, responda vazio.' },
    { inline_data: { mime_type: String(b?.tipo || 'audio/wav'), data: audio } }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 400 } };
  let ultimo = '';
  for (const m of MODELOS_VOZ) {
    const gc = { ...corpo.generationConfig, thinkingConfig: m.startsWith('gemini-3') ? { thinkingLevel: 'low' } : { thinkingBudget: 0 } };
    let r;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify({ ...corpo, generationConfig: gc }) }); }
    catch { ultimo = 'rede'; continue; }
    if (!r.ok) { ultimo = r.status === 429 ? 'cota do Gemini (429)' : 'Gemini ' + r.status; continue; }
    const j = await r.json();
    const texto = (j.candidates?.[0]?.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
    return { ok: true, texto: texto.replace(/^["“]|["”]$/g, '') };
  }
  return { ok: false, erro: 'Não consegui entender o áudio agora: ' + ultimo };
}

async function sincronizar(env) {
  const [ro, rh, rs] = await Promise.all([robo(env, '/admin/orders'), robo(env, '/admin/history'), fetch(SITE, { headers: { 'user-agent': 'Mozilla/5.0 kidelicia-brain' } })]);
  if (!ro.ok || !rh.ok) throw new Error('robô respondeu ' + ro.status + '/' + rh.status);
  const orders = (await ro.json()).orders || []; const h = await rh.json(); const menu = rs.ok ? parseMenu(await rs.text()) : [];
  const days = {};
  for (const o of orders) {
    if (o.status === 'CANCELLED') continue;
    const d = ymd(brt(o.created_at));
    const x = days[d] ||= { data: d, n: 0, valor: 0, canais: { delivery: 0, retirada: 0, mesa: 0 }, itens: {}, bairros: {}, origem: 'Robô / site OlaClick' };
    x.n++; x.valor += parseFloat(o.total || 0); x.canais[CH[o.service_type] || 'delivery']++;
  }
  const SIZE = /^(grande|m[eé]di[ao]|pequen|copo|jarra|meia|completa|lata|pizza (grande|m[eé]dia|pequena)|\d)/i;
  const item = ln => {
    const m = ln.match(/^\s*X(\d+)\s+(.+?)\s+R\$\s*[\d.,]+\s*$/); if (!m) return null;
    const q = +m[1]; let nome = m[2].trim();
    if (nome.includes(' - ')) { const i = nome.indexOf(' - '); const a = nome.slice(0, i).trim(), b = nome.slice(i + 3).trim();
      nome = SIZE.test(b) ? a : (['pastel', 'molhos', 'lacta', 'kitkat', 'treno', 'trident', 'halls', 'cabare ice'].includes(nrm(a).trim()) ? `${a} ${b}` : a); }
    nome = nome.replace(/\s+/g, ' ').trim(); nome = nome[0].toUpperCase() + nome.slice(1); return [q, nome];
  };
  const visto = new Set(); const total = new Map(); let nSite = 0;
  for (const s of h.siteOrders || []) {
    const k = s.codigoPedido || s.identificador; const txt = s.resumoOriginal || '';
    if (visto.has(k) || !txt.includes('Produtos')) continue; visto.add(k); nSite++;
    const d = ymd(brt(s.dataPedido)); const parte = txt.split('Produtos').slice(1).join('Produtos').split('Subtotal')[0];
    for (const ln of parte.split(/\r?\n/)) { const r = item(ln); if (!r) continue; const [q, nm] = r;
      total.set(nm, (total.get(nm) || 0) + q); if (days[d]) days[d].itens[nm] = (days[d].itens[nm] || 0) + q; }
  }
  for (const x of Object.values(days)) x.valor = Math.round(x.valor * 100) / 100;
  const card = menu.map(m => { const pr = m.preco && m.preco !== 'R$ 0' ? m.preco : ''; const cat = m.cat === m.cat.toUpperCase() && /[A-ZÀ-Ú]/.test(m.cat) ? titulo(m.cat.replace('Porçõesw', 'Porções')) : m.cat.replace('Porçõesw', 'Porções');
    return { cat, nome: String(m.nome || '').trim(), preco: pr, variacoes: m.variacoes, desc: m.desc.replace(/\n/g, ' ').slice(0, 140) }; });
  const chave = s => nrm(s).replace(/[()]/g, ' ').replace(/^pizza /, '').replace(/\s+/g, ' ').trim();
  for (const c of card) { const ck = chave(c.nome); let n = 0; for (const [nm, q] of total) { const k = chave(nm); if (k === ck || k.startsWith(ck + ' ')) n += q; } c.vendidos = n; }
  const Q = (h.interacoes || []).map(x => nrm(x.perguntaCliente)).filter(q => q && !q.includes('ola.click'));
  const TEMAS = { 'Status do pedido (pronto? chegou? demora?)': /pronto|chegou|saindo|demora|quanto tempo|ja saiu|cade|vai mandar/, 'Pagamento / PIX / comprovante': /pix|comprovante|pagamento|cartao|troco/, 'Ver cardápio, sabores e preços': /cardapio|sabores|quanto|preco|valor|tem .*\?/, 'Pedido direto pelo WhatsApp': /quero|me ve|manda|pedir|uma pizza|um hamburg|lanche/, 'Pizza meio a meio / borda': /meia|metade|meio a meio|borda/, 'Funcionamento hoje / horário': /hoje|aberto|funcionando|horario|abre/, 'Problema no pedido (faltou, errado, não veio)': /nao veio|faltou|errad|frio|esquec|reclam|demorou/, 'Áudio ou foto (cliente não digitou)': /mensagem de voz|enviou uma foto/ };
  const temas = Object.fromEntries(Object.entries(TEMAS).map(([k, v]) => [k, Q.filter(q => v.test(q)).length]));
  const PROD = { 'Calabresa': 'calabresa', 'Frango com catupiry': 'catupiry', 'Bacon': 'bacon', 'Nutella': 'nutella', 'Portuguesa': 'portuguesa', 'Cheddar': 'cheddar', 'X-Bacon': 'x.?bacon', 'X-Tudo': 'x.?tudo', 'Ki Delícia Burguer': 'ki ?delicia burg', 'Ki Brutos': 'brutos|quibru', 'Pastel': 'pastel', 'Fritas / porção': 'fritas|porcao', 'Coca-Cola': 'coca', 'Guaraná': 'guarana', 'Suco': 'suco', 'Strogonoff': 'strogonoff', 'Brigadeiro': 'brigadeiro', '4 Queijos': '4 queijos|quatro queijos', 'Lombo': 'lombo', 'Napolitana': 'napolitana' };
  const mencoes = Object.fromEntries(Object.entries(PROD).map(([k, v]) => [k, Q.filter(q => new RegExp(v).test(q)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]));
  const validos = orders.filter(o => o.status !== 'CANCELLED');
  const conta = arr => arr.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
  const porDia = conta(validos.map(o => ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][brt(o.created_at).getUTCDay()]));
  const hrs = conta(validos.map(o => brt(o.created_at).getUTCHours()));
  const porHora = Object.fromEntries(Object.keys(hrs).map(Number).sort((a, b) => a - b).map(k => [String(k), hrs[k]]));
  const fat = validos.reduce((s, o) => s + parseFloat(o.total || 0), 0); const ds = Object.keys(days).sort();
  const roboDoc = { atualizado: new Date().toISOString(), periodo: ds.length ? [ds[0], ds[ds.length - 1]] : [], pedidos: validos.length, cancelados: orders.length - validos.length,
    faturamento: Math.round(fat * 100) / 100, ticketMedio: Math.round(fat / Math.max(1, validos.length) * 100) / 100, porDia, porHora,
    canais: conta(validos.map(o => CH[o.service_type] || 'delivery')), mensagens: (h.interacoes || []).length, conversas: (h.sessions || []).length, pedidosComItens: nSite,
    temas, mencoes, maisVendidos: [...total].sort((a, b) => b[1] - a[1]).slice(0, 25),
    fonte: 'OlaClick (pedidos pelo robô) + cardápio do site', painelUrl: env.PAINEL_ROBO_URL || 'https://kidelicia.jg061488.workers.dev/painel', status: 'online', modelo: 'Gemini (robô do WhatsApp)' };
  if (card.length) await dbWrite(env, 'set', 'config/cardapio', { itens: card, fonte: 'Site OlaClick ki-delicia-17', atualizado: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10) });
  await dbWrite(env, 'set', 'config/robo', roboDoc);
  for (const [d, x] of Object.entries(days)) await dbWrite(env, 'set', 'pedidos/' + d, x);
  const cfg = await lerDoc(env, 'config/sync');
  await dbWrite(env, 'set', 'config/sync', { ...(cfg || {}), triggerId: 'site', horario: 'de hora em hora, das 18h à 1h', atualizado: new Date().toISOString(), descricao: 'Sincronização do site privado: o servidor lê o robô e o cardápio do OlaClick.' });
  return { ok: true, dias: ds.length, pedidos: validos.length, faturamento: roboDoc.faturamento, itensCardapio: card.length };
}

/* ---------------- servidor ---------------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url); const p = url.pathname; const m = req.method;
    if (url.protocol !== 'https:' && !url.hostname.startsWith('localhost')) return Response.redirect('https://' + url.host + p, 301);
    { const r = suite(p); if (r) return r; }
    if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain', ...SEG } });
    if (p === '/entrar' && m === 'POST') {
      const f = await req.formData().catch(() => null); const s = String(f?.get('senha') || '');
      if (!env.SENHA || !igual(await hmac('x', s), await hmac('x', env.SENHA))) { await new Promise(r => setTimeout(r, 1500)); return telaEntrar('Senha errada.'); }
      const exp = Date.now() + 90 * 86400e3;
      return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': `${COOKIE}=${encodeURIComponent(await token(env, exp))}; Path=/; Max-Age=${90 * 86400}; HttpOnly; Secure; SameSite=Lax`, ...SEG } });
    }
    if (p === '/sair') return new Response(null, { status: 303, headers: { Location: '/entrar', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, ...SEG } });
    if (p === '/api/ingest' && m === 'POST') {
      const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (!env.INGEST_TOKEN || !igual(await hmac('x', t), await hmac('x', env.INGEST_TOKEN))) return json({ erro: 'token inválido' }, 401);
      try { const b = await req.json(); const ops = Array.isArray(b.ops) ? b.ops : [b]; const out = [];
        for (const o of ops.slice(0, 50)) {
          if (o.op === 'get') out.push({ path: o.path, data: await lerDoc(env, o.path) });
          else if (o.op === 'list') out.push({ col: o.path, docs: await banco(env).listar(o.path) });
          else { const r = await dbWrite(env, o.op, o.path, o.data); out.push({ path: o.path, version: r.version }); }
        }
        return json({ ok: true, resultados: out });
      } catch (e) { return json({ erro: String(e?.message || e) }, e?.s || 500); }
    }
    const ok = await logado(req, env);
    if (p === '/entrar') return ok ? Response.redirect(url.origin + '/', 303) : telaEntrar();
    if (!ok) return p.startsWith('/api/') || p.startsWith('/_blob/') ? json({ erro: 'faça login' }, 401) : Response.redirect(url.origin + '/entrar', 303);
    // proteção simples contra pedidos vindos de outros sites
    if (m !== 'GET' && m !== 'HEAD') { const o = req.headers.get('origin'); if (o && o !== url.origin) return json({ erro: 'origem não permitida' }, 403); }
    try {
      if (p === '/' || p === '/index.html') return new Response(PAGINA, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
      if (p === '/kb-runtime.js') return new Response(RUNTIME, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
      if (p === '/vendor/d3.min.js' || p === '/vendor/jszip.min.js') return new Response(p.includes('d3') ? D3 : JSZIP, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'private, max-age=604800', ...SEG } });
      if (p === '/api/db/sync') return json({ docs: await banco(env).sync(Number(url.searchParams.get('since')) || 0) });
      if (p === '/api/db/write' && m === 'POST') { const b = await req.json(); return json(await dbWrite(env, b.op, b.path, b.data)); }
      if (p === '/api/ai' && m === 'POST') { const r = await ia(env, await req.json()); return r.erro ? json({ erro: r.erro, code: r.code }, r.s || 500) : json(r); }
      if (p === '/api/sync' && m === 'POST') return json(await sincronizar(env));
      if (p === '/api/transcrever' && m === 'POST') return json(await transcrever(env, await req.json().catch(() => ({}))));
      if (p === '/api/saude' && m === 'GET') {
        try { const r = await robo(env, '/admin/status'); const j = r.ok ? await r.json() : null;
          return json({ robo: !!(j && j.ok && j.status === 'em_execucao'), estado: j?.status || ('http ' + r.status) }); }
        catch { return json({ robo: false, estado: 'sem resposta' }); }
      }
      if (p === '/api/assets' && m === 'POST') {
        const tipo = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (!tipoOk(tipo)) return json({ erro: 'Só aceito foto, áudio, vídeo ou PDF.' }, 415);
        const buf = await req.arrayBuffer();
        if (buf.byteLength > 20e6) return json({ erro: 'arquivo grande demais' }, 413);
        const id = 'f' + Date.now().toString(36) + crypto.randomUUID().replace(/-/g, '').slice(0, 10);
        await banco(env).guardarBlob(id, tipo, buf); return json({ id, url: '/_blob/' + id });
      }
      if (p.startsWith('/api/assets/') && m === 'DELETE') { await banco(env).apagarBlob(decodeURIComponent(p.slice(12))); return json({ ok: true }); }
      if (p.startsWith('/_blob/')) {
        const r = await banco(env).lerBlob(decodeURIComponent(p.slice(7)));
        if (!r) return new Response('não encontrado', { status: 404, headers: SEG });
        const t = tipoOk(r.tipo) ? r.tipo : 'application/octet-stream';
        return new Response(r.dados, { headers: { 'content-type': t, 'x-content-type-options': 'nosniff', ...(t === 'application/octet-stream' ? { 'content-disposition': 'attachment' } : {}), 'cache-control': 'private, max-age=31536000, immutable', ...SEG } });
      }
      return new Response('não encontrado', { status: 404, headers: SEG });
    } catch (e) { return json({ erro: String(e?.message || e) }, e?.s || 500); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(sincronizar(env).catch(e => console.log('sync falhou', e))); },
};
