/* Ki Delícia Agente — site privado do agente do computador da loja (Cloudflare Worker).
   O navegador pede /api/agente; o servidor assina com a chave do agente (segredo AGENTE_CHAVE,
   nunca vai para a página) e repassa para a ponte kidelicia-agente.vercel.app/api/painel.
   Login: mesma senha do painel do robô (segredo SENHA). GEMINI_API_KEY vem do robô (só para o microfone):
   servem para o microfone do celular e para completar os Ajustes do agente. */
import PAGINA from './index.html';
import { planejarAvisos, faseDoStatus } from './vigia-entrega.js';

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

const PONTE = 'https://kidelicia-agente.vercel.app/api/painel';
const COOKIE = 'ka_sessao';
const SEG = { 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Strict-Transport-Security': 'max-age=31536000' };
const enc = new TextEncoder();
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
const b64url = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function hmacBytes(chave, txt) { const k = await crypto.subtle.importKey('raw', enc.encode(chave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return crypto.subtle.sign('HMAC', k, enc.encode(txt)); }
const hmacHex = async (c, t) => [...new Uint8Array(await hmacBytes(c, t))].map(b => b.toString(16).padStart(2, '0')).join('');
function igual(a, b) { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }
const token = async (env, exp) => exp + '.' + await hmacHex('ka-sessao::' + env.SENHA, String(exp));
async function logado(req, env) {
  if (!env.SENHA) return false;
  const c = (req.headers.get('cookie') || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  if (!c) return false;
  const v = decodeURIComponent(c.slice(COOKIE.length + 1)); const [exp] = v.split('.');
  return Number(exp) > Date.now() && igual(v, await token(env, exp));
}
const telaEntrar = (erro = '') => new Response(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Entrar</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icone.svg"><link rel="apple-touch-icon" href="/icone-180.png"><meta name="theme-color" content="#0e0f12">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1d1411;font:16px/1.4 Nunito,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#f6e9de}
form{width:min(360px,92vw);background:#2b1f1a;border:1px solid #3a2b24;border-radius:20px;padding:28px;display:grid;gap:14px}
.ic{width:48px;height:48px;border-radius:50%;background:conic-gradient(#ff6a3d,#ffc145,#e0452b,#ff6a3d);display:grid;place-items:center;font-size:22px}
h1{margin:4px 0 0;font-size:21px}p{margin:0;color:#c9b2a3;font-size:14px}label{font-size:14px;font-weight:700}
input{width:100%;padding:13px 14px;border-radius:12px;border:1px solid #4a372e;background:#1d1411;color:#fff;font-size:16px}
button{padding:13px;border:0;border-radius:12px;background:linear-gradient(135deg,#f5a524,#e0452b);color:#fff;font-weight:800;font-size:16px;cursor:pointer}.cx{position:relative}.cx input{padding-right:84px}.ver{position:absolute;right:6px;top:50%;transform:translateY(-50%);padding:7px 10px;font-size:13px;font-weight:600;background:transparent;border:1px solid currentColor;opacity:.75;border-radius:8px}small{color:#8a8a93;font-size:12px;text-align:center}.ic{object-fit:cover;box-shadow:0 8px 24px rgba(242,84,27,.35)}form{box-shadow:0 30px 80px rgba(0,0,0,.45)}.er{color:#ff8f7a;font-size:14px}</style></head>
<body><form method="POST" action="/entrar"><img class="ic" src="/icone-192.png" alt="" width="52" height="52"><h1>Ki Delícia Agente</h1><p>Área privada. Use a mesma senha do painel do robô.</p>
<label for="s">Senha</label><div class="cx"><input id="s" name="senha" type="password" autocomplete="current-password" required autofocus><button type="button" class="ver" aria-label="Mostrar senha" onclick="const i=document.getElementById('s');const v=i.type==='password';i.type=v?'text':'password';this.textContent=v?'Ocultar':'Mostrar';this.setAttribute('aria-label',v?'Ocultar senha':'Mostrar senha')">Mostrar</button></div>
${erro ? `<div class="er" role="alert">${erro}</div>` : ''}<button type="submit">Entrar</button><small>Fica conectado por 90 dias neste aparelho.</small></form></body></html>`, { status: erro ? 401 : 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEG } });

/* resumo da última noite pelos pedidos do site (do robô), para quando o computador da loja está desligado.
   Só números somados: nada de nome ou telefone de cliente. */
async function resumoNoite(env) {
  if (!env.ROBO) return { ok: false };
  const r = await env.ROBO.fetch(new Request('https://kidelicia.jg061488.workers.dev/admin/orders', { headers: { 'user-agent': 'kidelicia-agente-site' } }));
  if (!r.ok) return { ok: false };
  const brt = s => { let t = String(s); if (!/[zZ]|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(' ', 'T') + 'Z'; return new Date(Date.parse(t) - 3 * 3600e3); };
  const dias = {}, horas = {};
  for (const o of (await r.json()).orders || []) {
    const bt = brt(o.created_at); const d = bt.toISOString().slice(0, 10); const x = dias[d] ||= { data: d, pedidos: 0, valor: 0, cancelados: 0 };
    if (o.status === 'CANCELLED') x.cancelados++; else { x.pedidos++; x.valor += parseFloat(o.total || 0); horas[bt.getUTCHours()] = (horas[bt.getUTCHours()] || 0) + 1; }
  }
  const lista = Object.values(dias).filter(x => x.pedidos);
  const u = lista.sort((a, b) => a.data < b.data ? 1 : -1)[0];
  // para hoje: média desse dia da semana (a madrugada conta como a noite anterior) e o horário de pico
  const wd = new Date(Date.now() - 9 * 3600e3).getUTCDay(); const mesmos = lista.filter(x => new Date(x.data + 'T12:00:00Z').getUTCDay() === wd);
  const pico = +Object.entries(horas).sort((a, b) => b[1] - a[1])[0]?.[0];
  const hoje = mesmos.length ? { dia: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][wd], pedidos: Math.round(mesmos.reduce((a, x) => a + x.pedidos, 0) / mesmos.length), valor: Math.round(mesmos.reduce((a, x) => a + x.valor, 0) / mesmos.length), pico: Number.isFinite(pico) ? pico : null } : null;
  return u ? { ok: true, ...u, valor: Math.round(u.valor), hoje } : { ok: false };
}

async function ponte(env, m, args) {
  if (!env.AGENTE_CHAVE) return json({ erro: 'sem-chave', texto: 'Falta a chave do agente no servidor.' }, 500);
  if (typeof m !== 'string' || !/^[a-z-]{2,40}$/.test(m)) return json({ erro: 'pedido-invalido', texto: 'Pedido inválido.' }, 400);
  const a = b64url(enc.encode(JSON.stringify(Array.isArray(args) ? args : [])));
  const t = String(Date.now()); const n = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const s = b64url(await hmacBytes(env.AGENTE_CHAVE, `${m}|${a}|${t}|${n}`));
  let r;
  try { r = await fetch(`${PONTE}?${new URLSearchParams({ m, a, t, n, s })}`, { headers: { 'user-agent': 'kidelicia-agente-site', accept: 'application/json' }, signal: AbortSignal.timeout(60000) }); }
  catch { return json({ erro: 'computador-fora' }, 502); }
  const corpo = await r.text();
  try { JSON.parse(corpo); } catch { return json({ erro: 'computador-fora', texto: r.status === 401 || r.status === 403 ? 'A ponte do agente na Vercel recusou o acesso (proteção da Vercel ligada).' : undefined, status: r.status }, 502); }
  return new Response(corpo, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
}

/* ---------- microfone do celular: o áudio vira texto pelo Gemini ----------
   O robô do WhatsApp usa gemini-3.5-flash-lite com a mesma chave: aqui ele fica por último. */
const MODELOS_VOZ = ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite'];
async function transcrever(env, b) {
  if (!env.GEMINI_API_KEY) return { ok: false, erro: 'Falta a chave do Gemini no servidor.' };
  const audio = String(b?.audio || '');
  if (!audio || audio.length > 4_000_000) return { ok: false, erro: 'Áudio vazio ou longo demais.' };
  const corpo = { contents: [{ role: 'user', parts: [
    { text: 'Transcreva exatamente o que foi falado neste áudio, em português do Brasil. É o dono de uma pizzaria dando ordens ao assistente dele (pode começar com "Agente"). Responda só com o texto falado, sem comentários. Se não houver fala, responda vazio.' },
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

/* ---------- completa os Ajustes do agente com os dados que o robô já usa ----------
   Só preenche campo VAZIO (nunca troca o que você já escreveu). Roda quando você abre o site
   e de hora em hora durante o dia, até o computador da loja estar ligado. */
function dadosDaLoja(env) {
  const d = { linkSite: 'https://ki-delicia-17.ola.click/products', urlRobo: 'https://kidelicia.jg061488.workers.dev', pixTipo: 'CNPJ', pixChave: '46719012000171', pixTitular: 'Marcelo Junio', taxaEntrega: 3 };
  // Chave do Gemini: o dono pediu para preencher sozinho (17/12). Só entra se o campo estiver vazio.
  // O token do OlaClick continua sendo digitado no computador da loja.
  if (env.GEMINI_API_KEY) d.chaveGemini = env.GEMINI_API_KEY;
  return d;
}
const vazio = v => v === undefined || v === null || (typeof v === 'string' && !v.trim());
async function completarAjustes(env, cfg) {
  if (!cfg || typeof cfg !== 'object') return null;
  const faltando = {};
  for (const [k, v] of Object.entries(dadosDaLoja(env))) if (vazio(cfg[k])) faltando[k] = v;
  if (!Object.keys(faltando).length) return [];
  const r = await ponte(env, 'salvar-config', [faltando]);
  const j = await r.json().catch(() => null);
  return j && 'r' in j ? Object.keys(faltando) : null;
}
async function completarPeloEstado(env) {
  const r = await ponte(env, 'estado', []);
  const j = await r.json().catch(() => null);
  if (!j?.r?.config) return { ok: false, motivo: j?.erro || 'sem resposta' };
  return { ok: true, preenchidos: await completarAjustes(env, j.r.config) };
}


/* ---------- VIGIA DA ENTREGA (19/12) ----------
   O entregador marca no OlaClick que o pedido saiu -> o agente do computador avisa o cliente no WhatsApp,
   exatamente como o botão "🛵 Saiu para entrega" do painel. Roda a cada 2 min à noite.
   Desligar sem mexer no código: variável VIGIA_ENTREGA = desligado. */
const OLA_API = 'https://public-api.olaclick.app/v1';
const CH_VIGIA = 'kidelicia:agenteAvisoSaida:v1';
const CH_VIGIA_LOG = 'kidelicia:agenteAvisoSaida:log:v1';
async function respostaAgente(r) { const j = await r.json().catch(() => null); return j && 'r' in j ? { ok: true, r: j.r } : { ok: false, erro: j?.erro || 'sem resposta' }; }
async function vigiaEntrega(env, { simular = false } = {}) {
  if (String(env.VIGIA_ENTREGA || '').trim().toLowerCase() === 'desligado') return { ok: false, motivo: 'desligado' };
  const kv = env.AVISOS;
  if (!kv || !env.OLA_CLICK_TOKEN || !env.AGENTE_CHAVE) return { ok: false, motivo: 'faltando configuração' };
  const r = await fetch(`${OLA_API}/orders?sort=-created_at&per_page=50`, { headers: { 'X-API-Key': env.OLA_CLICK_TOKEN, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) return { ok: false, motivo: 'OlaClick ' + r.status };
  const lista = await r.json().catch(() => null);
  const ola = Array.isArray(lista) ? lista : (Array.isArray(lista?.data) ? lista.data : []);
  let ja = []; try { ja = JSON.parse(await kv.get(CH_VIGIA) || '[]'); } catch {}
  const jaSet = new Set(Array.isArray(ja) ? ja : []);
  if (!ola.some(o => o?.id && faseDoStatus(o.status) === 'saiu' && !jaSet.has(String(o.id)))) return { ok: true, avisados: 0 };
  const est = await respostaAgente(await ponte(env, 'estado', []));
  if (!est.ok) return { ok: false, motivo: 'computador da loja não respondeu (' + est.erro + ')' }; // não marca: tenta de novo em 2 min
  const plano = planejarAvisos(ola, est.r?.pedidos || [], jaSet, Date.now());
  const feitos = [];
  for (const a of plano.avisar) {
    if (simular) { feitos.push({ numero: a.numero, daily: a.daily, simulado: true }); continue; }
    const x = await respostaAgente(await ponte(env, 'avisar-pedido', [{ numero: a.numero, tipo: 'saiu' }]));
    if (!x.ok && x.erro === 'computador-fora') { plano.marcar.splice(plano.marcar.indexOf(a.olaId), 1); continue; }
    feitos.push({ numero: a.numero, daily: a.daily, ok: !!x.r?.ok, erro: x.r?.erro || x.erro || '' });
  }
  if (!simular && plano.marcar.length) {
    for (const id of plano.marcar) jaSet.add(id);
    await kv.put(CH_VIGIA, JSON.stringify([...jaSet].slice(-300)), { expirationTtl: 3 * 86400 });
  }
  if (!simular && (feitos.length || plano.semPar.length)) {
    let log = []; try { log = JSON.parse(await kv.get(CH_VIGIA_LOG) || '[]'); } catch {}
    log.unshift({ em: new Date().toISOString(), feitos, semPar: plano.semPar.length });
    await kv.put(CH_VIGIA_LOG, JSON.stringify(log.slice(0, 60)), { expirationTtl: 14 * 86400 });
  }
  return { ok: true, avisados: feitos.filter(f => f.ok || f.simulado).length, feitos, semPar: plano.semPar.length };
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url); const p = url.pathname; const m = req.method;
    { const r = suite(p); if (r) return r; }
    if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain', ...SEG } });
    if (p === '/entrar' && m === 'POST') {
      const f = await req.formData().catch(() => null); const s = String(f?.get('senha') || '');
      if (!env.SENHA || !igual(await hmacHex('x', s), await hmacHex('x', env.SENHA))) { await new Promise(r => setTimeout(r, 1500)); return telaEntrar('Senha errada.'); }
      const exp = Date.now() + 90 * 86400e3;
      return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': `${COOKIE}=${encodeURIComponent(await token(env, exp))}; Path=/; Max-Age=${90 * 86400}; HttpOnly; Secure; SameSite=Lax`, ...SEG } });
    }
    if (p === '/sair') return new Response(null, { status: 303, headers: { Location: '/entrar', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, ...SEG } });
    const ok = await logado(req, env);
    if (p === '/entrar') return ok ? Response.redirect(url.origin + '/', 303) : telaEntrar();
    if (!ok) return p.startsWith('/api/') ? json({ erro: 'login' }, 401) : Response.redirect(url.origin + '/entrar', 303);
    if (m !== 'GET' && m !== 'HEAD') { const o = req.headers.get('origin'); if (o && o !== url.origin) return json({ erro: 'origem' }, 403); }
    if (p === '/' || p === '/index.html') return new Response(PAGINA, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
    if (p === '/api/agente' && m === 'POST') {
      const b = await req.json().catch(() => ({}));
      const r = await ponte(env, b.m, b.args);
      if (b.m === 'estado' && r.ok) {
        const txt = await r.clone().text();
        try { const j = JSON.parse(txt); if (j?.r?.config) ctx.waitUntil(completarAjustes(env, j.r.config).catch(() => {})); } catch {}
      }
      return r;
    }
    if (p === '/api/resumo' && m === 'GET') { try { return json(await resumoNoite(env)); } catch { return json({ ok: false }); } }
    if (p === '/api/transcrever' && m === 'POST') return json(await transcrever(env, await req.json().catch(() => ({}))));
    if (p === '/api/completar-ajustes' && m === 'POST') return json(await completarPeloEstado(env));
    if (p === '/api/vigia-entrega' && m === 'GET') {
      let log = []; try { log = JSON.parse(await env.AVISOS?.get(CH_VIGIA_LOG) || '[]'); } catch {}
      const teste = url.searchParams.get('simular') === '1' ? await vigiaEntrega(env, { simular: true }).catch(e => ({ ok: false, motivo: String(e?.message || e) })) : null;
      return json({ ligado: String(env.VIGIA_ENTREGA || '').trim().toLowerCase() !== 'desligado', ultimos: log.slice(0, 20), teste });
    }
    return new Response('não encontrado', { status: 404, headers: SEG });
  },
  async scheduled(ev, env, ctx) {
    if (ev.cron === '*/2 0-4,21-23 * * *') { ctx.waitUntil(vigiaEntrega(env).catch(e => console.warn('vigia-entrega', String(e?.message || e)))); return; }
    ctx.waitUntil(completarPeloEstado(env).catch(() => {}));
  },
};
