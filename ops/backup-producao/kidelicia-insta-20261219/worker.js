/**
 * KiDelícia Insta — agente do Instagram (painel + rascunhos + menções + métricas)
 *
 * REGRA DO DONO: este robô NÃO publica e NÃO responde nada no Instagram.
 * Ele só LÊ (menções, comentários, métricas) e PREPARA (rascunhos de post,
 * sugestões de resposta, ideias de repost). Quem publica/responde é a equipe,
 * copiando do painel. As duas travas abaixo são verificadas em todo lugar que
 * escreveria no Instagram; não existe rota que faça isso.
 */
import PACOTE_CONFERENTE from "./conferente-camera.zip";

const PODE_PUBLICAR = false;
const PODE_RESPONDER = false;

const IG = "https://graph.instagram.com/v23.0";
const GEMINI = "https://generativelanguage.googleapis.com/v1beta/models";
const MODELOS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];
const OLA = "https://public-api.olaclick.app/v1";
const COOKIE = "kd_insta";
const K = { cfg: "insta:config", dados: "insta:dados", rasc: "insta:rascunhos", log: "insta:log" };

const json = (d, s = 200) => new Response(JSON.stringify(d), {
  status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

/* ---------------- armazenamento ---------------- */
async function ler(env, k, padrao) {
  const v = await env.INSTA.get(k);
  return v ? JSON.parse(v) : padrao;
}
const gravar = (env, k, v) => env.INSTA.put(k, JSON.stringify(v));

async function config(env) {
  const c = await ler(env, K.cfg, {});
  return {
    igToken: c.igToken || env.IG_TOKEN || "",
    igTokenRenovadoEm: c.igTokenRenovadoEm || 0,
    gemini: c.gemini || env.GEMINI_API_KEY || "",
    ola: c.ola || env.OLA_CLICK_TOKEN || "",
    marca: c.marca || "KiDelícia: pizzaria e hamburgueria. Tom alegre, próximo, mineiro, com emojis na medida. Delivery e salão.",
    usuario: c.usuario || "",
  };
}

async function registrar(env, msg) {
  const l = await ler(env, K.log, []);
  l.unshift({ t: Date.now(), msg: String(msg).slice(0, 300) });
  await gravar(env, K.log, l.slice(0, 60));
}

/* ---------------- login (todas as rotas protegidas) ---------------- */
async function hash(txt) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("kd-insta::" + txt));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function cookie(req, nome) {
  const m = (req.headers.get("Cookie") || "").match(new RegExp("(?:^|; )" + nome + "=([^;]+)"));
  return m ? m[1] : "";
}
async function logado(req, env) {
  return env.PAINEL_SENHA && cookie(req, COOKIE) === (await hash(env.PAINEL_SENHA));
}
function telaLogin(erro = "") {
  return new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KiDelícia Insta</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0e10;color:#f1f1f3;font:15px system-ui,Segoe UI,sans-serif}
form{background:#17171a;border:1px solid #2a2a30;border-radius:16px;padding:28px;width:min(92vw,340px);display:grid;gap:12px}
input{padding:12px;border-radius:10px;border:1px solid #2a2a30;background:#0e0e10;color:inherit;font-size:16px}
button{padding:12px;border:0;border-radius:10px;background:#f2541b;color:#fff;font-weight:700;font-size:15px}.e{color:#fca5a5}</style>
<form method="post" action="/login"><b style="font-size:18px">KiDelícia Insta</b><label for="s">Senha do painel</label>
<input id="s" name="senha" type="password" autocomplete="current-password" required autofocus>${erro ? `<div class="e">${erro}</div>` : ""}<button>Entrar</button></form></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } });
}

/* ---------------- Instagram (só leitura) ---------------- */
async function ig(cfg, caminho, params = {}) {
  if (!cfg.igToken) throw new Error("Falta o token do Instagram (aba Configurar).");
  const u = new URL(IG + caminho);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set("access_token", cfg.igToken);
  const r = await fetch(u, { signal: AbortSignal.timeout(12000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Instagram ${caminho}: ${j.error?.message || r.status}`);
  return j;
}

function travado(acao) {
  // Chamado por qualquer código que um dia tente escrever no Instagram.
  throw new Error(`Bloqueado: o dono não autorizou o robô a ${acao}. Faça pelo app do Instagram.`);
}
async function publicar() { if (!PODE_PUBLICAR) travado("publicar"); }
async function responder() { if (!PODE_RESPONDER) travado("responder"); }

async function sincronizar(env) {
  const cfg = await config(env);
  const dados = await ler(env, K.dados, {});
  const erros = [];
  const tentar = async (nome, fn) => { try { dados[nome] = await fn(); } catch (e) { erros.push(`${nome}: ${e.message}`); } };

  await tentar("conta", () => ig(cfg, "/me", {
    fields: "user_id,username,name,profile_picture_url,followers_count,follows_count,media_count" }));
  const igId = dados.conta?.user_id || dados.conta?.id || "me";

  await tentar("posts", async () => (await ig(cfg, `/${igId}/media`, {
    fields: "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count",
    limit: "18" })).data || []);

  await tentar("mencoes", async () => (await ig(cfg, `/${igId}/tags`, {
    fields: "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,username,like_count,comments_count",
    limit: "25" })).data || []);

  await tentar("metricas", async () => {
    const r = await ig(cfg, `/${igId}/insights`, {
      metric: "reach,profile_views,accounts_engaged,total_interactions,website_clicks",
      period: "day", metric_type: "total_value" });
    return Object.fromEntries((r.data || []).map(m => [m.name, m.total_value?.value ?? m.values?.at(-1)?.value ?? 0]));
  });

  // comentários recentes dos últimos posts (para sugerir respostas)
  await tentar("comentarios", async () => {
    const lista = [];
    for (const p of (dados.posts || []).slice(0, 6)) {
      if (!p.comments_count) continue;
      const c = await ig(cfg, `/${p.id}/comments`, { fields: "id,text,username,timestamp,replies{id}", limit: "20" });
      for (const x of c.data || []) lista.push({ ...x, post: p.permalink, respondido: Boolean(x.replies?.data?.length) });
    }
    return lista.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 40);
  });

  // métricas por post (alcance, salvamentos) para saber o que funciona
  await tentar("desempenho", async () => {
    const out = {};
    for (const p of (dados.posts || []).slice(0, 12)) {
      try {
        const r = await ig(cfg, `/${p.id}/insights`, { metric: "reach,saved,shares,total_interactions" });
        out[p.id] = Object.fromEntries((r.data || []).map(m => [m.name, m.values?.[0]?.value ?? 0]));
      } catch { /* reels/fotos antigas às vezes não têm métrica */ }
    }
    return out;
  });

  dados.atualizadoEm = Date.now();
  dados.erros = erros;
  await gravar(env, K.dados, dados);
  if (erros.length) await registrar(env, "Sincronização com avisos: " + erros.join(" | "));
  return dados;
}

async function renovarToken(env) {
  // Token de longa duração vale 60 dias; renovamos a cada ~7 dias.
  const c = await ler(env, K.cfg, {});
  if (!c.igToken || Date.now() - (c.igTokenRenovadoEm || 0) < 7 * 864e5) return;
  const u = new URL("https://graph.instagram.com/refresh_access_token");
  u.searchParams.set("grant_type", "ig_refresh_token");
  u.searchParams.set("access_token", c.igToken);
  const r = await fetch(u);
  const j = await r.json().catch(() => ({}));
  if (j.access_token) {
    c.igToken = j.access_token; c.igTokenRenovadoEm = Date.now();
    await gravar(env, K.cfg, c);
    await registrar(env, "Token do Instagram renovado.");
  } else {
    await registrar(env, "Falha ao renovar token: " + (j.error?.message || r.status));
  }
}

/* ---------------- IA (Gemini) ---------------- */
async function gemini(cfg, prompt, esquema = true) {
  if (!cfg.gemini) throw new Error("Falta a chave do Gemini (aba Configurar).");
  let erro = "";
  for (const m of MODELOS) {
    const r = await fetch(`${GEMINI}/${m}:generateContent`, {
      method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": cfg.gemini },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, ...(esquema ? { responseMimeType: "application/json" } : {}) } }),
      signal: AbortSignal.timeout(25000) }).catch(e => ({ ok: false, statusText: e.message }));
    if (!r.ok) { erro = `${m}: ${r.status || ""} ${r.statusText || ""}`; continue; }
    const j = await r.json();
    const t = j.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return esquema ? JSON.parse(t) : t;
  }
  throw new Error("Gemini indisponível: " + erro);
}

async function cardapio(cfg) {
  if (!cfg.ola) return [];
  try {
    const r = await fetch(`${OLA}/menu/products?per_page=200`, {
      headers: { "X-API-Key": cfg.ola, Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    return (j.data || j || []).map(p => p.name).filter(Boolean).slice(0, 120);
  } catch { return []; }
}

function hojeSP() {
  return new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}

async function gerarRascunhos(env, { tema = "", quantidade = 3, formato = "" }) {
  const cfg = await config(env);
  const dados = await ler(env, K.dados, {});
  const menu = await cardapio(cfg);
  const melhores = (dados.posts || []).map(p => ({ legenda: (p.caption || "").slice(0, 140), tipo: p.media_type,
    ...(dados.desempenho?.[p.id] || {}), curtidas: p.like_count }))
    .sort((a, b) => (b.reach || 0) - (a.reach || 0)).slice(0, 5);
  const prompt = `Você é o social media da ${cfg.marca}
Hoje é ${hojeSP()}. Crie ${Math.min(6, quantidade)} ideias de post para o Instagram${tema ? ` sobre: ${tema}` : ""}${formato ? ` no formato ${formato}` : ""}.
${menu.length ? "Cardápio real (use nomes exatos): " + menu.join("; ") : ""}
${melhores.length ? "Posts que mais alcançaram (aprenda com eles): " + JSON.stringify(melhores) : ""}
Pense em datas próximas (feriados, fim de semana, jogos), horários de fome (18h-21h) e chamada para pedir pelo link/WhatsApp.
Não invente preço nem promoção que não foi pedida. Legenda curta (até 600 caracteres), 5 a 10 hashtags locais e do nicho.
Responda JSON: {"ideias":[{"titulo":"...","formato":"feed|carrossel|reels|story","legenda":"...","hashtags":["#..."],
"roteiro_imagem":"o que fotografar/filmar, passo a passo","texto_na_arte":"frase curta para a arte","melhor_dia_hora":"ex: sexta 18h"}]}`;
  const r = await gemini(cfg, prompt);
  const lista = await ler(env, K.rasc, []);
  const novos = (r.ideias || []).map(i => ({ ...i, id: crypto.randomUUID(), criadoEm: Date.now(), status: "rascunho", origem: tema || "ideia" }));
  await gravar(env, K.rasc, [...novos, ...lista].slice(0, 80));
  return novos;
}

async function sugerirResposta(env, { texto, autor, contexto }) {
  const cfg = await config(env);
  const r = await gemini(cfg, `Você cuida do Instagram da ${cfg.marca}
${contexto ? "Contexto: " + contexto : ""}
@${autor || "cliente"} escreveu: "${String(texto || "").slice(0, 600)}"
Escreva 2 opções de resposta curtas e simpáticas (máx. 220 caracteres), sem prometer nada que não sabemos.
Se for reclamação, peça desculpas e chame para o WhatsApp/direct. JSON: {"opcoes":["...","..."],"tipo":"elogio|duvida|reclamacao|pedido|outro","urgente":true|false}`);
  return r;
}

async function ideiaRepost(env, mencao) {
  // A API do Instagram NÃO permite repostar o post/story de outra pessoa.
  // Preparamos um rascunho com crédito, para a equipe repostar pelo app (com autorização do cliente).
  const cfg = await config(env);
  const r = await gemini(cfg, `Você cuida do Instagram da ${cfg.marca}
O cliente @${mencao.username} marcou a gente: "${(mencao.caption || "").slice(0, 500)}".
Crie: 1) uma legenda de repost agradecendo e dando crédito (@${mencao.username}); 2) uma mensagem curta para pedir autorização ao cliente pelo direct.
JSON: {"legenda":"...","pedido_autorizacao":"..."}`);
  const lista = await ler(env, K.rasc, []);
  const item = { id: crypto.randomUUID(), criadoEm: Date.now(), status: "rascunho", origem: "repost",
    titulo: `Repost de @${mencao.username}`, formato: mencao.media_type === "VIDEO" ? "reels" : "feed",
    legenda: r.legenda, hashtags: [], roteiro_imagem: `Usar a mídia original: ${mencao.permalink}`,
    texto_na_arte: "", melhor_dia_hora: "", pedido_autorizacao: r.pedido_autorizacao, link: mencao.permalink };
  await gravar(env, K.rasc, [item, ...lista].slice(0, 80));
  return item;
}

/* ---------------- servidor ---------------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, "") || "/";
    const m = req.method;

    if (p === "/health") return json({ ok: true, servico: "kidelicia-insta", publica: PODE_PUBLICAR, responde: PODE_RESPONDER });
    if (!env.PAINEL_SENHA) return new Response("Configure a variável PAINEL_SENHA neste Worker.", { status: 503 });

    if (p === "/login" && m === "POST") {
      const f = await req.formData();
      if (String(f.get("senha") || "") !== env.PAINEL_SENHA) return telaLogin("Senha incorreta.");
      return new Response(null, { status: 303, headers: { Location: "/",
        "Set-Cookie": `${COOKIE}=${await hash(env.PAINEL_SENHA)}; Path=/; Max-Age=${60 * 86400}; HttpOnly; Secure; SameSite=Strict` } });
    }
    if (!(await logado(req, env))) {
      return p.startsWith("/api/") ? json({ ok: false, erro: "Faça login." }, 401) : telaLogin();
    }
    if (p === "/" && m === "GET") return new Response(PAINEL, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (p === "/baixar/conferente-kidelicia.zip") {
      return new Response(PACOTE_CONFERENTE, { headers: { "content-type": "application/zip",
        "content-disposition": 'attachment; filename="conferente-kidelicia.zip"', "cache-control": "no-store" } });
    }
    if (p === "/sair") return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0` } });

    try {
      if (p === "/api/estado" && m === "GET") {
        const cfg = await config(env);
        return json({ ok: true, dados: await ler(env, K.dados, {}), rascunhos: await ler(env, K.rasc, []),
          log: await ler(env, K.log, []), travas: { publicar: !PODE_PUBLICAR, responder: !PODE_RESPONDER },
          config: { temIg: Boolean(cfg.igToken), temGemini: Boolean(cfg.gemini), temOla: Boolean(cfg.ola),
            marca: cfg.marca, igRenovadoEm: cfg.igTokenRenovadoEm } });
      }
      if (p === "/api/sincronizar" && m === "POST") return json({ ok: true, dados: await sincronizar(env) });
      if (p === "/api/gerar" && m === "POST") return json({ ok: true, novos: await gerarRascunhos(env, await req.json()) });
      if (p === "/api/sugerir" && m === "POST") return json({ ok: true, ...(await sugerirResposta(env, await req.json())) });
      if (p === "/api/repost" && m === "POST") return json({ ok: true, item: await ideiaRepost(env, await req.json()) });
      if (p === "/api/rascunho" && m === "POST") {
        const b = await req.json();
        const lista = await ler(env, K.rasc, []);
        const i = lista.findIndex(x => x.id === b.id);
        const campos = ["titulo", "formato", "legenda", "hashtags", "roteiro_imagem", "texto_na_arte", "melhor_dia_hora", "status", "agendadoPara"];
        const limpo = Object.fromEntries(campos.filter(c => b[c] !== undefined).map(c => [c, b[c]]));
        if (limpo.status && !["rascunho", "aprovado", "postado", "descartado"].includes(limpo.status)) delete limpo.status;
        if (i >= 0) lista[i] = { ...lista[i], ...limpo, editadoEm: Date.now() };
        else lista.unshift({ id: crypto.randomUUID(), criadoEm: Date.now(), status: "rascunho", origem: "manual", ...limpo });
        await gravar(env, K.rasc, lista);
        return json({ ok: true });
      }
      if (p === "/api/rascunho" && m === "DELETE") {
        const id = url.searchParams.get("id");
        await gravar(env, K.rasc, (await ler(env, K.rasc, [])).filter(x => x.id !== id));
        return json({ ok: true });
      }
      if (p === "/api/config" && m === "POST") {
        const b = await req.json();
        const c = await ler(env, K.cfg, {});
        if (typeof b.igToken === "string" && b.igToken.trim()) { c.igToken = b.igToken.trim(); c.igTokenRenovadoEm = Date.now(); }
        if (typeof b.gemini === "string" && b.gemini.trim()) c.gemini = b.gemini.trim();
        if (typeof b.ola === "string" && b.ola.trim()) c.ola = b.ola.trim();
        if (typeof b.marca === "string" && b.marca.trim()) c.marca = b.marca.trim().slice(0, 600);
        await gravar(env, K.cfg, c);
        return json({ ok: true });
      }
      if (p === "/api/publicar") { await publicar(); }
      if (p === "/api/responder") { await responder(); }
      return json({ ok: false, erro: "Rota não encontrada" }, 404);
    } catch (e) {
      return json({ ok: false, erro: String(e.message || e) }, 400);
    }
  },

  async scheduled(evento, env, ctx) {
    ctx.waitUntil((async () => {
      try { await renovarToken(env); } catch (e) { await registrar(env, "renovar: " + e.message); }
      const cfg = await config(env);
      if (cfg.igToken) { try { await sincronizar(env); } catch (e) { await registrar(env, "sync: " + e.message); } }
    })());
  },
};

const PAINEL = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>KiDelícia Insta</title>
<meta name="theme-color" content="#161616">
<style>
:root{--bg:#f6f5f2;--card:#fff;--sub:#fafaf9;--ink:#111113;--ink2:#3f3f46;--mut:#71717a;--ln:#e6e3dc;--ln2:#d8d5ce;
--side:#161616;--side2:#2a2926;--or:#f2601a;--or2:#b4410c;--orsoft:#fff4ec;--ok:#16a34a;--oksoft:#e9f7ee;--bad:#dc2626;--badsoft:#fdecec;--warn:#d97706;--warnsoft:#fef5e6;--r:14px}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:14.5px/1.55 Inter,"Segoe UI",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
button,input,select,textarea{font:inherit;color:inherit}
.app{display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100vh;background:linear-gradient(90deg,var(--side) 232px,transparent 232px)}
aside{background:var(--side);color:#e6e6ea;padding:16px 12px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh}
.brand{display:flex;gap:10px;align-items:center;padding:4px 8px 18px}.brand i{width:32px;height:32px;border-radius:10px;background:var(--or);display:grid;place-items:center;font-style:normal;font-weight:800;color:#fff}
.brand b{display:block;color:#fff}.brand small{color:#a3a09a;font-size:12px}
nav button{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;color:#a9a9b2;padding:9px 10px;border-radius:9px;cursor:pointer;text-align:left;font-weight:500;min-height:40px}
nav button:hover,nav button[aria-current=true]{background:var(--side2);color:#fff}
nav button[aria-current=true]{box-shadow:inset 3px 0 0 var(--or)}
nav .n{margin-left:auto;background:var(--or);color:#fff;border-radius:20px;font-size:11px;padding:1px 7px}
.trava{margin-top:auto;border:1px solid #2a2926;border-radius:12px;padding:12px;font-size:12.5px;color:#cfcfd6;background:#121315;display:grid;gap:6px}
.trava b{color:#fff}.trava span{display:flex;gap:8px;align-items:center}.trava span::before{content:"🔒"}
main{padding:24px clamp(14px,3vw,34px) 90px;max-width:1300px;width:100%}
@media(max-width:860px){.app{grid-template-columns:1fr;background:none}aside{position:fixed;inset:auto 0 0 0;height:auto;flex-direction:row;padding:6px;z-index:9}.brand,.trava{display:none}
 nav{display:flex;width:100%}nav button{flex-direction:column;font-size:11px;gap:2px;justify-content:center;padding:6px 2px}nav .n{display:none}}
.ph{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:flex-end;margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid var(--ln)}
.ph h1{margin:0;font-size:clamp(24px,3vw,32px);letter-spacing:-.02em}.ph p{margin:4px 0 0;color:var(--mut)}.ph .act{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.g{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}
.c{background:var(--card);border:1px solid var(--ln);border-radius:var(--r);padding:16px}
.c h2{margin:0 0 12px;font-size:15.5px;display:flex;gap:8px;align-items:center}.c h2 .r{margin-left:auto;font-weight:400}
.kpi small{color:var(--mut);font-weight:500}.kpi b{display:block;font-size:28px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.btn{display:inline-flex;align-items:center;gap:6px;background:var(--ink);color:#fff;border:1px solid transparent;border-radius:10px;padding:8px 14px;cursor:pointer;font-weight:500;min-height:38px}
.btn.or{background:var(--or)}.btn.gh{background:#fff;color:var(--ink);border-color:var(--ln2)}.btn.sm{min-height:32px;padding:4px 10px;font-size:13px;border-radius:8px}
.btn[aria-busy=true]{opacity:.6;pointer-events:none}
input,select,textarea{width:100%;background:#fff;border:1px solid var(--ln2);border-radius:10px;padding:9px 11px;font-size:15px}
textarea{min-height:110px;resize:vertical}label{display:grid;gap:5px;font-size:12.5px;font-weight:500;color:var(--ink2)}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.tag{font-size:11.5px;padding:2px 9px;border-radius:20px;font-weight:600;background:var(--sub);border:1px solid var(--ln);white-space:nowrap}
.tag.aprovado{background:var(--oksoft);color:var(--ok);border-color:#bfe8cc}.tag.postado{background:#eef2ff;color:#4338ca;border-color:#c7d2fe}
.tag.rascunho{background:var(--warnsoft);color:var(--warn);border-color:#f8dfb4}.tag.urg{background:var(--badsoft);color:var(--bad);border-color:#f5c2c2}
.posts{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.post{text-decoration:none;color:inherit;border:1px solid var(--ln);border-radius:12px;overflow:hidden;background:#fff;font-size:12.5px}
.post img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#eee}.post div{padding:7px 9px;color:var(--mut)}
.lista{display:grid;gap:10px}
.item{border:1px solid var(--ln);border-radius:12px;padding:12px;background:#fff;display:grid;gap:8px}
.item .top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.item .top b{font-size:15px}.item .top .r{margin-left:auto}
.leg{white-space:pre-wrap;background:var(--sub);border:1px solid var(--ln);border-radius:10px;padding:10px;font-size:14px}
.mut{color:var(--mut);font-size:13px}
.vazio{color:var(--mut);padding:18px;text-align:center;border:1px dashed var(--ln2);border-radius:12px}
.toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--ink);color:#fff;padding:10px 16px;border-radius:10px;z-index:30;box-shadow:0 10px 30px #0004}
.passos{margin:0;padding-left:20px;display:grid;gap:6px;color:var(--ink2)}
.alerta{background:var(--warnsoft);border:1px solid #f8dfb4;color:#7a4a06;border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:13.5px}
.sug{display:grid;gap:6px;margin-top:4px}.sug div{display:flex;gap:8px;align-items:flex-start;background:var(--orsoft);border-radius:10px;padding:8px 10px}.sug div span{flex:1}
</style>
</head>
<body>
<div class="app">
<aside>
  <div class="brand"><i>K</i><div><b>KiDelícia Insta</b><small>agente do Instagram</small></div></div>
  <nav>
    <button data-tab="geral" aria-current="true">📊 Visão geral</button>
    <button data-tab="rasc">📝 Rascunhos <span class="n" id="nRasc" hidden></span></button>
    <button data-tab="menc">📣 Menções <span class="n" id="nMenc" hidden></span></button>
    <button data-tab="coment">💬 Comentários <span class="n" id="nCom" hidden></span></button>
    <button data-tab="cfg">⚙️ Configurar</button>
  </nav>
  <div class="trava"><b>Travas do dono</b><span>Não publica nada</span><span>Não responde ninguém</span><small style="color:#8f8f99">O robô lê e prepara. Quem posta é você.</small></div>
</aside>
<main>
  <div class="alerta" id="falta" hidden></div>

  <section data-sec="geral">
    <div class="ph"><div><h1>Visão geral</h1><p id="atual">Ainda não sincronizado.</p></div>
      <div class="act"><button class="btn gh" id="btSync">↻ Atualizar agora</button></div></div>
    <div class="g" id="kpis"></div>
    <div class="c" style="margin-top:14px"><h2>Últimos posts <span class="r mut">alcance · salvos</span></h2><div class="posts" id="posts"></div></div>
    <div class="c" style="margin-top:14px"><h2>Diário do robô</h2><div class="lista" id="log"></div></div>
  </section>

  <section data-sec="rasc" hidden>
    <div class="ph"><div><h1>Rascunhos de post</h1><p>Ideias prontas para você revisar, aprovar e postar pelo app.</p></div></div>
    <div class="c"><h2>Pedir ideias para a IA</h2>
      <div class="row" style="align-items:flex-end">
        <label style="flex:2 1 260px">Tema (opcional)<input id="tema" placeholder="ex: pizza de sexta, Natal, nova burger, chuva = delivery"></label>
        <label style="flex:1 1 140px">Formato<select id="formato"><option value="">qualquer</option><option>feed</option><option>carrossel</option><option>reels</option><option>story</option></select></label>
        <label style="flex:0 1 110px">Quantas<select id="qtd"><option>2</option><option selected>3</option><option>5</option></select></label>
        <button class="btn or" id="btGerar">✨ Gerar ideias</button>
      </div></div>
    <div class="row" style="margin:16px 0 10px" id="filtros"></div>
    <div class="lista" id="rascs"></div>
  </section>

  <section data-sec="menc" hidden>
    <div class="ph"><div><h1>Menções</h1><p>Posts em que marcaram a KiDelícia. O Instagram não deixa robô repostar, mas o agente prepara a legenda com crédito e a mensagem pedindo autorização.</p></div></div>
    <div class="lista" id="mencs"></div>
  </section>

  <section data-sec="coment" hidden>
    <div class="ph"><div><h1>Comentários</h1><p>O agente sugere respostas. Você copia e responde pelo app.</p></div>
      <div class="act"><label class="row" style="font-size:13.5px"><input type="checkbox" id="soPend" checked style="width:auto"> só sem resposta</label></div></div>
    <div class="lista" id="coms"></div>
  </section>

  <section data-sec="cfg" hidden>
    <div class="ph"><div><h1>Configurar</h1><p>As chaves ficam guardadas só no seu Cloudflare.</p></div></div>
    <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))">
      <div class="c"><h2>Chaves</h2>
        <div style="display:grid;gap:12px">
          <label>Token do Instagram <span class="mut" id="stIg"></span><input id="cIg" type="password" placeholder="cole aqui o token de longa duração (IGAA…)" autocomplete="off"></label>
          <label>Chave do Gemini <span class="mut" id="stGe"></span><input id="cGe" type="password" placeholder="a mesma do robô do WhatsApp" autocomplete="off"></label>
          <label>Token da Olá Click (opcional, para usar o cardápio real) <span class="mut" id="stOla"></span><input id="cOla" type="password" autocomplete="off"></label>
          <label>Jeito da marca (como a IA deve escrever)<textarea id="cMarca"></textarea></label>
          <button class="btn or" id="btCfg">Salvar</button>
        </div></div>
      <div class="c"><h2>Como pegar o token do Instagram (1 vez)</h2>
        <ol class="passos">
          <li>A conta @ da KiDelícia precisa ser <b>Profissional</b> (Empresa ou Criador): Instagram → Configurações → Tipo de conta.</li>
          <li>Entre em <b>developers.facebook.com</b> → Meus apps → Criar app → tipo <b>Empresa</b>.</li>
          <li>Adicione o produto <b>Instagram</b> → "API com login do Instagram".</li>
          <li>Em "Gerar tokens de acesso", adicione a conta da KiDelícia como testadora e clique <b>Gerar token</b>.</li>
          <li>Marque as permissões de <b>leitura</b>: <code>instagram_business_basic</code> e <code>instagram_business_manage_comments</code> (para ler comentários). Para menções e métricas, as de insights. <b>Não precisa</b> da de publicar.</li>
          <li>Copie o token (começa com IGAA…) e cole ao lado. O robô renova sozinho a cada 7 dias.</li>
        </ol>
        <p class="mut"><a href="/baixar/conferente-kidelicia.zip">⬇ Baixar o Conferente da câmera (para o PC da pizzaria)</a></p>
        <p class="mut">Como o app só é usado pela própria KiDelícia, ele funciona em "modo desenvolvimento" sem passar por revisão da Meta.</p></div>
    </div>
  </section>
</main>
</div>
<script>
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=n=>n==null?'—':Number(n).toLocaleString('pt-BR');
const quando=t=>t?new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
let E=null, filtro='ativos';
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2600);}
async function api(c,o={}){const r=await fetch(c,{...o,headers:{'content-type':'application/json'}});if(r.status===401){location.reload();return{}};const j=await r.json();if(!j.ok)throw new Error(j.erro||'erro');return j;}
async function ocupado(bt,fn){bt.setAttribute('aria-busy','true');try{await fn();}catch(e){toast('⚠️ '+e.message);}finally{bt.removeAttribute('aria-busy');}}
async function copiar(t){await navigator.clipboard.writeText(t);toast('Copiado! Agora é só colar no Instagram.');}

$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(x=>x.setAttribute('aria-current',x===b));$$('[data-sec]').forEach(s=>s.hidden=s.dataset.sec!==b.dataset.tab);});

async function carregar(){E=await api('/api/estado');render();}
function render(){
  const d=E.dados||{}, c=E.config;
  const falta=[!c.temIg&&'o token do Instagram',!c.temGemini&&'a chave do Gemini'].filter(Boolean);
  $('#falta').hidden=!falta.length;$('#falta').innerHTML=\`Falta configurar \${falta.join(' e ')}. Vá em <b>⚙️ Configurar</b>.\`;
  $('#atual').textContent=d.atualizadoEm?\`@\${d.conta?.username||''} · atualizado \${quando(d.atualizadoEm)}\`+(d.erros?.length?\` · \${d.erros.length} aviso(s)\`:''):'Ainda não sincronizado.';
  const m=d.metricas||{};
  $('#kpis').innerHTML=[['Seguidores',d.conta?.followers_count],['Alcance (24h)',m.reach],['Interações (24h)',m.total_interactions],['Visitas ao perfil',m.profile_views],['Contas engajadas',m.accounts_engaged]]
    .map(([t,v])=>\`<div class="c kpi"><small>\${t}</small><b>\${num(v)}</b></div>\`).join('');
  $('#posts').innerHTML=(d.posts||[]).map(p=>{const s=d.desempenho?.[p.id]||{};return \`<a class="post" href="\${esc(p.permalink)}" target="_blank" rel="noopener"><img loading="lazy" alt="" src="\${esc(p.thumbnail_url||p.media_url||'')}"><div>👁 \${num(s.reach)} · 🔖 \${num(s.saved)} · ❤️ \${num(p.like_count)}</div></a>\`}).join('')||'<div class="vazio">Sem posts ainda (configure o token).</div>';
  $('#log').innerHTML=(E.log||[]).slice(0,8).map(l=>\`<div class="mut">\${quando(l.t)} · \${esc(l.msg)}</div>\`).join('')||'<div class="mut">Nada por aqui.</div>';
  // rascunhos
  const R=E.rascunhos||[];
  const ativos=R.filter(r=>r.status==='rascunho'||r.status==='aprovado');
  $('#nRasc').hidden=!ativos.length;$('#nRasc').textContent=ativos.length;
  $('#filtros').innerHTML=[['ativos','Para fazer'],['aprovado','Aprovados'],['postado','Postados'],['descartado','Descartados']].map(([k,t])=>\`<button class="btn sm \${filtro===k?'':'gh'}" data-f="\${k}">\${t}</button>\`).join('');
  const vis=R.filter(r=>filtro==='ativos'?(r.status==='rascunho'||r.status==='aprovado'):r.status===filtro);
  $('#rascs').innerHTML=vis.map(r=>\`<div class="item" data-id="\${r.id}">
    <div class="top"><span class="tag \${r.status}">\${r.status}</span><b>\${esc(r.titulo||'Sem título')}</b><span class="mut">\${esc(r.formato||'')} \${r.melhor_dia_hora?'· 🕒 '+esc(r.melhor_dia_hora):''}</span><span class="r mut">\${quando(r.criadoEm)}</span></div>
    <textarea data-k="legenda" aria-label="Legenda">\${esc(r.legenda||'')}</textarea>
    <input data-k="hashtags" aria-label="Hashtags" value="\${esc((r.hashtags||[]).join(' '))}">
    \${r.texto_na_arte?\`<div class="mut">🖼 <b>Texto na arte:</b> \${esc(r.texto_na_arte)}</div>\`:''}
    \${r.roteiro_imagem?\`<div class="mut">📸 <b>O que fotografar/filmar:</b> \${esc(r.roteiro_imagem)}</div>\`:''}
    \${r.pedido_autorizacao?\`<div class="mut">✉️ <b>Pedir autorização:</b> \${esc(r.pedido_autorizacao)} <button class="btn sm gh" data-cp="\${esc(r.pedido_autorizacao)}">Copiar</button></div>\`:''}
    <div class="row"><button class="btn sm or" data-a="copiar">Copiar legenda + hashtags</button><button class="btn sm gh" data-a="salvar">Salvar edição</button>
      \${r.status!=='aprovado'?'<button class="btn sm gh" data-a="aprovado">✓ Aprovar</button>':''}<button class="btn sm gh" data-a="postado">Já postei</button><button class="btn sm gh" data-a="descartado">Descartar</button></div></div>\`).join('')||'<div class="vazio">Nenhum rascunho aqui. Peça ideias acima.</div>';
  // menções
  const M=d.mencoes||[];$('#nMenc').hidden=!M.length;$('#nMenc').textContent=M.length;
  $('#mencs').innerHTML=M.map((x,i)=>\`<div class="item"><div class="top"><b>@\${esc(x.username||'?')}</b><span class="mut">\${quando(x.timestamp)} · \${esc(x.media_type||'')}</span><a class="r btn sm gh" href="\${esc(x.permalink)}" target="_blank" rel="noopener">Abrir</a></div>
    <div style="display:flex;gap:12px">\${x.media_url||x.thumbnail_url?\`<img src="\${esc(x.thumbnail_url||x.media_url)}" alt="" style="width:110px;height:110px;object-fit:cover;border-radius:10px">\`:''}<div class="leg" style="flex:1">\${esc(x.caption||'(sem legenda)')}</div></div>
    <div class="row"><button class="btn sm or" data-rp="\${i}">✨ Preparar repost</button></div></div>\`).join('')||'<div class="vazio">Nenhuma menção encontrada ainda.<br><small>Menções em stories não aparecem para robôs; só posts e comentários.</small></div>';
  renderComs();
}
function renderComs(){
  const C=(E.dados?.comentarios||[]).filter(x=>!$('#soPend').checked||!x.respondido);
  const pend=(E.dados?.comentarios||[]).filter(x=>!x.respondido).length;$('#nCom').hidden=!pend;$('#nCom').textContent=pend;
  $('#coms').innerHTML=C.map((x,i)=>\`<div class="item" data-ci="\${i}"><div class="top"><b>@\${esc(x.username)}</b><span class="mut">\${quando(x.timestamp)}</span>\${x.respondido?'<span class="tag aprovado">respondido</span>':''}<a class="r btn sm gh" href="\${esc(x.post)}" target="_blank" rel="noopener">Ver post</a></div>
    <div class="leg">\${esc(x.text)}</div><div class="row"><button class="btn sm or" data-sg="\${i}">✨ Sugerir resposta</button></div><div class="sug"></div></div>\`).join('')||'<div class="vazio">Nenhum comentário pendente. 🎉</div>';
  $('#coms').dataset.lista=JSON.stringify(C);
}
$('#soPend').onchange=renderComs;
document.addEventListener('click',async e=>{
  const t=e.target;
  if(t.dataset.f){filtro=t.dataset.f;render();}
  if(t.dataset.cp){copiar(t.dataset.cp);}
  if(t.dataset.a){const it=t.closest('.item'),id=it.dataset.id,r=E.rascunhos.find(x=>x.id===id);
    const legenda=it.querySelector('[data-k=legenda]').value,hashtags=it.querySelector('[data-k=hashtags]').value.split(/\\s+/).filter(Boolean);
    if(t.dataset.a==='copiar'){copiar(legenda+'\\n\\n'+hashtags.join(' '));return;}
    const corpo={id,legenda,hashtags};if(t.dataset.a!=='salvar')corpo.status=t.dataset.a;
    await ocupado(t,async()=>{await api('/api/rascunho',{method:'POST',body:JSON.stringify(corpo)});Object.assign(r,corpo);render();toast('Salvo.');});}
  if(t.dataset.rp){const x=E.dados.mencoes[+t.dataset.rp];await ocupado(t,async()=>{await api('/api/repost',{method:'POST',body:JSON.stringify(x)});await carregar();toast('Rascunho de repost criado em 📝 Rascunhos.');});}
  if(t.dataset.sg){const lista=JSON.parse($('#coms').dataset.lista),x=lista[+t.dataset.sg],box=t.closest('.item').querySelector('.sug');
    await ocupado(t,async()=>{const r=await api('/api/sugerir',{method:'POST',body:JSON.stringify({texto:x.text,autor:x.username})});
      box.innerHTML=(r.urgente?'<span class="tag urg">urgente: '+esc(r.tipo)+'</span>':'')+(r.opcoes||[]).map(o=>\`<div><span>\${esc(o)}</span><button class="btn sm gh" data-cp="\${esc(o)}">Copiar</button></div>\`).join('');});}
});
$('#btSync').onclick=e=>ocupado(e.currentTarget,async()=>{await api('/api/sincronizar',{method:'POST'});await carregar();toast('Atualizado.');});
$('#btGerar').onclick=e=>ocupado(e.currentTarget,async()=>{const r=await api('/api/gerar',{method:'POST',body:JSON.stringify({tema:$('#tema').value,formato:$('#formato').value,quantidade:+$('#qtd').value})});filtro='ativos';await carregar();toast(r.novos.length+' ideias novas.');});
$('#btCfg').onclick=e=>ocupado(e.currentTarget,async()=>{await api('/api/config',{method:'POST',body:JSON.stringify({igToken:$('#cIg').value,gemini:$('#cGe').value,ola:$('#cOla').value,marca:$('#cMarca').value})});
  ['#cIg','#cGe','#cOla'].forEach(s=>$(s).value='');await carregar();fillCfg();toast('Configuração salva.');});
function fillCfg(){const c=E.config;$('#cMarca').value=c.marca;$('#stIg').textContent=c.temIg?'✓ configurado':'';$('#stGe').textContent=c.temGemini?'✓ configurada':'';$('#stOla').textContent=c.temOla?'✓ configurado':'';}
carregar().then(fillCfg).catch(e=>toast(e.message));
</script>
</body>
</html>
`;
