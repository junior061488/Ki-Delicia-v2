/* Agente Vigilante — observa o atendimento automático, mensagem por mensagem.
   Procura: robô repetindo a mesma frase, cliente ignorado, cliente irritado sem resposta de gente,
   cliente no vácuo com o robô pausado, total errado na mensagem, mídia sem tratamento, lentidão,
   fluxo travado, pedidos de atendente. Também dá uma nota de qualidade a cada atendimento. */
import {
  achado, data, hhmm, ymd, cortar, mascarar, quantil, media, pct, nrm,
  ehMidia, ehComprovante, ehFrustracao, pedeHumano, ehRecomecar, ehSaudacao, intencaoDe, ehLinkSite,
} from './base.js';

const ID = 'vigilante';
const CANAL_EQUIPE = (m) => m.tipo === 'equipe' || m.acaoRobo === 'equipe_respondeu' || m.acaoRobo === 'equipe_atendendo';
const PAUSADO = (m) => m.acaoRobo === 'robo_pausado_global';
const resposta = (m) => String(m.respostaRobo || '').trim();
/** Tira a moldura fixa ("🟠 KI DELÍCIA ━━━" e o rodapé) para comparar só o conteúdo. */
export const miolo = (t) => nrm(String(t || '').replace(/[━─]+/g, '\n').replace(/🟠\s*\*?KI DEL[IÍ]CIA\*?/gi, '').replace(/🧡\s*\*?Sabor que conquista!?\*?/gi, ''));

function ev(m, extra = '') {
  return { cliente: mascarar(m.identificador), quando: `${ymd(m.createdAt).slice(5).split('-').reverse().join('/')} ${hhmm(m.createdAt)}`, cliente_disse: cortar(m.perguntaCliente, 110), robo: cortar(resposta(m), 130), nota: extra };
}

/** Nota 0–100 de um atendimento (sessão). Usada também pelo agente de Experiência. */
export function notaSessao(s) {
  const msgs = s.msgs;
  const robo = msgs.filter((m) => !CANAL_EQUIPE(m));
  let nota = 100;
  const motivos = [];
  let repet = 0;
  for (let i = 1; i < robo.length; i++) {
    const a = miolo(resposta(robo[i - 1])), b = miolo(resposta(robo[i]));
    if (a && a === b && !robo[i].silencioso) repet++;
  }
  if (repet) { nota -= Math.min(30, repet * 12); motivos.push(`${repet} resposta(s) repetida(s)`); }
  const lentas = robo.filter((m) => m.tempoRespostaMs > 8000).length;
  if (lentas) { nota -= Math.min(15, lentas * 5); motivos.push(`${lentas} resposta(s) com mais de 8s`); }
  const irritado = msgs.filter((m) => !CANAL_EQUIPE(m) && ehFrustracao(m.perguntaCliente)).length;
  if (irritado) { nota -= Math.min(25, irritado * 8); motivos.push('cliente demonstrou irritação'); }
  const vacuo = msgs.filter((m) => PAUSADO(m)).length;
  if (vacuo && !msgs.some(CANAL_EQUIPE)) { nota -= 25; motivos.push('robô pausado e ninguém respondeu'); }
  const resets = msgs.filter((m) => ehRecomecar(m.perguntaCliente)).length;
  if (resets >= 2) { nota -= 8; motivos.push(`"recomeçar" ${resets} vezes`); }
  const longas = robo.filter((m) => resposta(m).length > 900).length;
  if (longas) { nota -= Math.min(10, longas * 3); motivos.push('mensagens longas demais'); }
  const finalizou = msgs.some((m) => m.acaoRobo === 'pedido_finalizado' || /pedido (confirmado|enviado|recebido)/i.test(resposta(m)));
  if (finalizou) nota += 5;
  return { nota: Math.max(0, Math.min(100, Math.round(nota))), motivos, finalizou };
}

export const vigilante = {
  id: ID,
  nome: 'Agente Vigilante',
  time: 'Qualidade',
  missao: 'Observar cada conversa do robô e achar erro, comportamento estranho e cliente mal atendido antes que vire reclamação.',
  objetivos: ['Zero cliente no vácuo', 'Zero resposta repetida em sequência', 'Nota média de atendimento acima de 85', 'Toda reclamação vista por uma pessoa em até 10 min'],
  le: ['conversas do robô (/admin/history)'],
  rodar(d, bus) {
    const achados = [];
    const robo = d.interacoes.filter((m) => !CANAL_EQUIPE(m));
    const marcas = []; // {t, codigo, cliente} — cada mensagem com problema, para a linha do tempo
    const marcar = (m, codigo) => marcas.push({ t: m.createdAt, codigo, cliente: m.identificador });

    /* 1. Robô repetindo a mesma resposta para o mesmo cliente (loop) */
    const loops = [];
    for (const s of d.sessoes) {
      const r = s.msgs.filter((m) => !CANAL_EQUIPE(m) && resposta(m) && !m.silencioso);
      let seguidas = 1;
      for (let i = 1; i < r.length; i++) {
        const mesmaEntrada = nrm(r[i].perguntaCliente) === nrm(r[i - 1].perguntaCliente) || (ehLinkSite(r[i].perguntaCliente) && ehLinkSite(r[i - 1].perguntaCliente));
        if (!mesmaEntrada && miolo(resposta(r[i])) === miolo(resposta(r[i - 1]))) {
          seguidas++;
          if (seguidas === 2) { loops.push({ s, m: r[i], ant: r[i - 1] }); marcar(r[i], 'loop'); }
        } else seguidas = 1;
      }
    }
    // Agrupa por "frase" do robô: mostra qual parte do fluxo trava mais
    const porFrase = {};
    for (const l of loops) { const k = cortar(miolo(resposta(l.m)), 60); (porFrase[k] ||= []).push(l); }
    for (const [frase, ls] of Object.entries(porFrase).sort((a, b) => b[1].length - a[1].length).slice(0, 5)) {
      const ignorou = ls.filter((l) => intencaoDe(l.m.perguntaCliente)).length;
      achados.push(achado(ID, {
        codigo: 'loop', severidade: ls.length >= 3 || ignorou ? 'alta' : 'media',
        titulo: `${ls.length} vez(es) o robô mandou a mesma frase duas vezes seguidas: “${cortar(frase, 50)}”`,
        detalhe: ignorou ? `Em ${ignorou} caso(s) o cliente pediu outra coisa (ex.: chave Pix, endereço) e recebeu a mesma frase.` : 'O cliente respondeu e o robô mandou a mesma frase de novo.',
        evidencias: ls.slice(0, 4).map((l) => ev(l.m, `antes: “${cortar(l.ant.perguntaCliente, 60)}”`)),
        sugestao: 'Quando a resposta for igual à anterior, o robô deve mudar de estratégia: entender o que o cliente mandou (ex.: nome e endereço juntos) ou chamar a equipe.',
        contagem: ls.length, para: ['experiencia', 'automacao'],
      }));
    }

    /* 2. Pergunta clara ignorada: cliente pediu algo específico e o robô respondeu igual à mensagem anterior */
    const ignoradas = [];
    for (const s of d.sessoes) {
      const r = s.msgs.filter((m) => !CANAL_EQUIPE(m));
      for (let i = 1; i < r.length; i++) {
        const int = intencaoDe(r[i].perguntaCliente);
        if (!int || !resposta(r[i])) continue;
        if (miolo(resposta(r[i])) === miolo(resposta(r[i - 1]))) { ignoradas.push({ m: r[i], int }); marcar(r[i], 'ignorada'); }
      }
    }
    if (ignoradas.length) {
      const tipos = Object.entries(ignoradas.reduce((m, x) => ((m[x.int] = (m[x.int] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
      achados.push(achado(ID, {
        codigo: 'ignorada', severidade: 'alta',
        titulo: `${ignoradas.length} pedido(s) claro(s) do cliente ficaram sem resposta certa`,
        detalhe: 'Assuntos: ' + tipos.map(([k, v]) => `${k} (${v})`).join(', ') + '.',
        evidencias: ignoradas.slice(0, 5).map((x) => ev(x.m, 'assunto: ' + x.int)),
        sugestao: 'Antes de repetir a pergunta da etapa, o robô deve responder a intenção do cliente (Pix → manda a chave; tempo → status do pedido; atendente → chama a equipe).',
        contagem: ignoradas.length, para: ['conversao', 'automacao'],
      }));
    }

    /* 3. Cliente irritado que só recebeu resposta automática */
    const irritados = [];
    for (const s of d.sessoes) {
      const ms = s.msgs;
      ms.forEach((m, i) => {
        if (CANAL_EQUIPE(m) || !ehFrustracao(m.perguntaCliente) || /^[?!.]+$/.test(m.perguntaCliente.trim())) return;
        const t = data(m.createdAt).getTime();
        const equipeDepois = ms.slice(i + 1).some((x) => CANAL_EQUIPE(x) && data(x.createdAt).getTime() - t < 15 * 60e3);
        if (!equipeDepois) { irritados.push(m); marcar(m, 'irritado'); }
      });
    }
    if (irritados.length) {
      achados.push(achado(ID, {
        codigo: 'irritado', severidade: irritados.length >= 3 ? 'critica' : 'alta',
        titulo: `${irritados.length} mensagem(ns) de cliente irritado sem uma pessoa responder em 15 min`,
        detalhe: 'Exemplos: “cadê”, “vão mandar ou não?”, “não quero conversar com a equipe”. Nesses casos resposta pronta irrita mais.',
        evidencias: irritados.slice(-5).map((m) => ev(m)),
        sugestao: 'Mandar aviso no celular (ntfy) na hora para frase de irritação e trocar a resposta padrão por: “Entendi, vou ver seu pedido agora com a cozinha e já te falo.”',
        automatizavel: true, contagem: irritados.length, para: ['experiencia', 'supervisor'],
      }));
    }

    /* 4. Cliente no vácuo: robô pausado (global) e ninguém da equipe respondeu em 10 min */
    const vacuo = [];
    for (const s of d.sessoes) {
      s.msgs.forEach((m, i) => {
        if (!PAUSADO(m)) return;
        const t = data(m.createdAt).getTime();
        const respondida = s.msgs.slice(i + 1).some((x) => CANAL_EQUIPE(x) && data(x.createdAt).getTime() - t <= 10 * 60e3)
          || s.msgs.slice(Math.max(0, i - 3), i).some((x) => CANAL_EQUIPE(x) && t - data(x.createdAt).getTime() <= 2 * 60e3);
        if (!respondida && !/^(ok|obrigad[oa]|vlw|valeu|t[aá]|beleza|blz|👍)/i.test(nrm(m.perguntaCliente))) { vacuo.push(m); marcar(m, 'vacuo'); }
      });
    }
    if (vacuo.length) {
      const clientes = new Set(vacuo.map((m) => m.identificador)).size;
      achados.push(achado(ID, {
        codigo: 'vacuo', severidade: clientes >= 3 ? 'critica' : 'alta',
        titulo: `${clientes} cliente(s) ficaram sem resposta com o robô pausado`,
        detalhe: `${vacuo.length} mensagem(ns) chegaram com o robô desligado e ninguém respondeu em 10 minutos.`,
        evidencias: vacuo.slice(-5).map((m) => ev(m, 'robô pausado')),
        sugestao: 'Com o robô pausado, mandar uma única resposta curta (“Já vamos te responder, um momento 🙏”) e avisar no celular quem está esperando há mais de 5 min.',
        automatizavel: true, contagem: vacuo.length, impacto: { clientes, texto: 'cliente sem resposta costuma pedir em outro lugar' }, para: ['supervisor', 'operacoes'],
      }));
    }

    /* 5. Total errado: a mensagem do robô mostra um total diferente do carrinho (o dono já reclamou disso) */
    const totais = [];
    for (const m of robo) {
      const tot = [...String(m.respostaRobo || '').matchAll(/(?<![a-z])total\*?:?\s*\*?\s*R\$\s*([\d.]+,\d{2})/gi)].pop();
      const carrinho = Number(m.estadoSnapshot?.totalCarrinho || 0);
      const modoSite = m.estadoSnapshot?.modoAdicaoSite || /pedido do site/i.test(m.etapaRobo || '') || /pedido feito pelo site|pedido do site/i.test(m.respostaRobo || '');
      if (!tot || !carrinho || modoSite) continue;
      const v = parseFloat(tot[1].replace(/\./g, '').replace(',', '.'));
      if (Math.abs(v - carrinho) > 0.5) { totais.push({ m, v, carrinho }); marcar(m, 'total'); }
    }
    if (totais.length) {
      achados.push(achado(ID, {
        codigo: 'total', severidade: 'critica',
        titulo: `${totais.length} mensagem(ns) com total diferente do carrinho`,
        detalhe: 'O dono já ensinou ao robô: “no total do pedido dá uma coisa e você manda outra, não é pra fazer isso”.',
        evidencias: totais.slice(0, 5).map((x) => ev(x.m, `mensagem: R$ ${x.v.toFixed(2)} · carrinho: R$ ${x.carrinho.toFixed(2)}`)),
        sugestao: 'O total da mensagem deve sair só do cálculo do carrinho (nunca do texto da IA).', para: ['auditoria'],
      }));
    }

    /* 6. Mídia (foto, áudio, PDF) — principalmente comprovante sem confirmação */
    const midias = d.interacoes.filter((m) => !CANAL_EQUIPE(m) && ehMidia(m.perguntaCliente));
    const audios = midias.filter((m) => /🎤|voz|[aá]udio/i.test(m.perguntaCliente));
    const comprov = midias.filter((m) => ehComprovante(m.perguntaCliente) || /comprovante/i.test(m.perguntaCliente));
    const semInfo = d.interacoes.filter((m) => /^\[mensagem recebida\]$/i.test(String(m.perguntaCliente).trim()));
    if (midias.length) {
      achados.push(achado(ID, {
        codigo: 'midia', severidade: audios.length >= 3 ? 'alta' : 'media', tipo: 'melhoria',
        titulo: `${midias.length} foto/áudio/arquivo recebidos (${audios.length} áudio, ${comprov.length} comprovante)`,
        detalhe: `O robô não ouve áudio nem lê foto. ${semInfo.length ? `${semInfo.length} mensagem(ns) chegaram como “[Mensagem recebida]”, sem o conteúdo.` : ''}`,
        evidencias: [...audios.slice(-2), ...comprov.slice(-2)].map((m) => ev(m)),
        sugestao: 'Áudio: transcrever com o Gemini (já é usado no Brain). Comprovante: marcar o pedido como “Pix a conferir” e avisar a equipe, em vez de responder texto padrão.',
        automatizavel: true, contagem: midias.length, para: ['automacao'],
      }));
    }

    /* 7. Lentidão */
    const tempos = robo.map((m) => m.tempoRespostaMs).filter((x) => x > 0);
    const p50 = quantil(tempos, 0.5), p90 = quantil(tempos, 0.9);
    const lentas = robo.filter((m) => m.tempoRespostaMs > 8000);
    lentas.forEach((m) => marcar(m, 'lento'));
    if (p90 > 5000 || lentas.length) {
      achados.push(achado(ID, {
        codigo: 'lento', severidade: p90 > 8000 ? 'alta' : 'media', tipo: 'melhoria',
        titulo: `Resposta lenta: 9 em cada 10 saem em até ${(p90 / 1000).toFixed(1)}s (${lentas.length} acima de 8s)`,
        detalhe: `Tempo típico ${(p50 / 1000).toFixed(1)}s. As lentas quase sempre são as que chamam a IA.`,
        evidencias: lentas.slice(-3).map((m) => ev(m, `${(m.tempoRespostaMs / 1000).toFixed(1)}s`)),
        sugestao: 'Responder direto sem IA nas mensagens simples (saudação, “ok”, link do site) e limitar a IA a 5s com resposta de reserva.', para: ['experiencia'],
      }));
    }

    /* 8. Fluxo travado: cliente manda "recomeçar" várias vezes */
    const resets = {};
    for (const m of d.interacoes) if (ehRecomecar(m.perguntaCliente)) resets[m.identificador] = (resets[m.identificador] || 0) + 1;
    const travados = Object.entries(resets).filter(([, n]) => n >= 3);
    if (travados.length) {
      achados.push(achado(ID, {
        codigo: 'recomecar', severidade: 'media', tipo: 'info',
        titulo: `“recomeçar” usado ${Object.values(resets).reduce((a, b) => a + b, 0)} vezes (${travados.length} número(s) 3+ vezes)`,
        detalhe: 'Se for a equipe testando, ótimo. Se for cliente, o fluxo travou e ele tentou do zero.',
        evidencias: travados.slice(0, 4).map(([id, n]) => ({ cliente: mascarar(id), nota: `${n} vezes` })),
        sugestao: 'Marcar os números da equipe como “teste” no painel para não contarem nos relatórios.', para: ['auditoria'],
      }));
    }

    /* 9. Pedido de atendente */
    const humanos = d.interacoes.filter((m) => !CANAL_EQUIPE(m) && pedeHumano(m.perguntaCliente));
    humanos.forEach((m) => marcar(m, 'humano'));
    if (humanos.length) {
      achados.push(achado(ID, {
        codigo: 'humano', severidade: 'media',
        titulo: `${humanos.length} cliente(s) pediram para falar com uma pessoa`,
        evidencias: humanos.slice(-4).map((m) => ev(m)),
        sugestao: 'Ao pedir atendente: pausar o robô só para aquele cliente e tocar aviso no celular (o painel já tem “Deixa comigo”).', automatizavel: true, para: ['experiencia'],
      }));
    }

    /* 10. Reclamações: tempo até uma pessoa responder */
    const recl = d.sessoes.filter((s) => s.msgs.some((m) => m.acaoRobo === 'detalhe_reclamacao' || /reclama/i.test(m.etapaRobo || '')));
    if (recl.length) {
      const semGente = recl.filter((s) => !s.msgs.some(CANAL_EQUIPE));
      achados.push(achado(ID, {
        codigo: 'reclamacao', severidade: semGente.length ? 'alta' : 'baixa', tipo: semGente.length ? 'alerta' : 'info',
        titulo: `${recl.length} atendimento(s) com reclamação; ${semGente.length} sem resposta de uma pessoa`,
        evidencias: semGente.slice(-4).map((s) => ev(s.msgs.find((m) => m.acaoRobo === 'detalhe_reclamacao') || s.msgs[0])),
        sugestao: 'Reclamação registrada precisa de retorno humano. Colocar no topo do painel até alguém marcar “resolvido”.', para: ['experiencia', 'clientes'],
      }));
    }

    /* 11. Mensagem longa demais para o celular */
    const longas = robo.filter((m) => resposta(m).length > 900);
    if (longas.length) {
      achados.push(achado(ID, {
        codigo: 'longa', severidade: 'baixa', tipo: 'melhoria',
        titulo: `${longas.length} resposta(s) com mais de 900 letras`,
        detalhe: 'No WhatsApp, texto grande faz o cliente desistir de ler (cardápio inteiro, resumo enorme).',
        evidencias: longas.slice(-3).map((m) => ev(m, `${resposta(m).length} letras`)),
        sugestao: 'Mandar o link do cardápio com 3 destaques em vez da lista inteira.', para: ['conversao'],
      }));
    }

    /* 12. Comportamento estranho: robô respondeu algo para mensagem que é só link do site / saudação depois do pedido */
    const estranhos = [];
    for (const s of d.sessoes) {
      const temPedido = s.msgs.some((m) => ehLinkSite(m.perguntaCliente));
      if (!temPedido) continue;
      const iPed = s.msgs.findIndex((m) => ehLinkSite(m.perguntaCliente));
      s.msgs.slice(iPed + 1).forEach((m) => {
        if (!CANAL_EQUIPE(m) && ehSaudacao(m.perguntaCliente) && /bem-vindo|fa[cç]a seu pedido/i.test(resposta(m))) estranhos.push(m);
      });
    }
    if (estranhos.length) {
      achados.push(achado(ID, {
        codigo: 'boasvindas', severidade: 'media',
        titulo: `${estranhos.length} vez(es) o robô mandou “boas-vindas / faça seu pedido” para quem já tinha pedido`,
        detalhe: 'O cliente já mandou o pedido do site e, ao dizer “oi”, recebeu a mensagem de início de novo.',
        evidencias: estranhos.slice(-4).map((m) => ev(m)),
        sugestao: 'Se o cliente tem pedido do site aberto, responder “Seu pedido #X está em preparo. Quer acrescentar algo?”.', para: ['experiencia'],
      }));
    }

    /* 13. Dados trocados no resumo: endereço no lugar do nome, telefone inválido */
    const trocados = [];
    for (const m of robo) {
      const r = String(m.respostaRobo || '');
      if (!/RESUMO DO PEDIDO|Pedido confirmado/i.test(r)) continue;
      const nome = (r.match(/\nNome:\s*([^\n]+)/) || [])[1] || '';
      const tel = ((r.match(/\nTelefone:\s*([^\n]+)/) || [])[1] || '').replace(/\D/g, '');
      const ruim = [];
      if (/^(rua|r\.|av\.?|avenida|travessa|tv\.?|bairro|estrada|rodovia|s[ií]tio|fazenda|c[oó]rrego)\b/i.test(nome.trim()) || /\d{2,}/.test(nome)) ruim.push('nome parece endereço');
      if (tel && (tel.length < 10 || tel.length > 13)) ruim.push('telefone com ' + tel.length + ' dígitos');
      if (ruim.length) { trocados.push({ m, ruim }); marcar(m, 'dados'); }
    }
    if (trocados.length) {
      achados.push(achado(ID, {
        codigo: 'dados', severidade: 'alta',
        titulo: `${trocados.length} resumo(s) de pedido com dado do cliente no campo errado`,
        detalhe: 'Ex.: o endereço foi gravado como nome. O entregador e a comanda saem com informação errada.',
        evidencias: trocados.slice(-4).map((x) => ev(x.m, x.ruim.join(', '))),
        sugestao: 'Quando o cliente mandar nome e endereço na mesma mensagem, separar os dois (linha com “Rua/Av/Bairro” vai para endereço) e confirmar.',
        contagem: trocados.length, para: ['auditoria', 'conversao'],
      }));
    }

    /* 14. Número do pedido errado para o cliente (achado do laboratório, 19/12) */
    const numCasa = [], numInterno = [];
    for (const m of robo) {
      const r = String(m.respostaRobo || ''), q = String(m.perguntaCliente || '');
      const site = r.match(/\*Pedido:\*\s*#?(\S+)/);
      if (site) {
        const end = (q.match(/Endere[çc]o:([^\n]*)/i) || [])[1] || '';
        if (new RegExp('#\\s*' + site[1].replace(/[^\w-]/g, '') + '\\b').test(end)) numCasa.push(m);
      }
      const zap = r.match(/N[úu]mero do pedido:\s*\*?([^*\n]+)/i);
      if (zap && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(zap[1].trim())) numInterno.push(m);
    }
    if (numCasa.length) {
      achados.push(achado(ID, {
        codigo: 'numero_site', severidade: 'media', tipo: 'alerta',
        titulo: `${numCasa.length} pedido(s) do site em que o robô informou o número da casa como número do pedido`,
        detalhe: 'O endereço vem como "Rua … #779" e o robô respondeu "Pedido: #779". O código certo é a linha "BR-…" do topo da mensagem do site.',
        evidencias: numCasa.slice(-3).map((m) => ev(m, 'número tirado do endereço')),
        sugestao: 'Aplicar a correção "codigo-pedido-site" do laboratório (reconhece a linha BR-…).', contagem: numCasa.length, para: ['auditoria', 'experiencia'],
      }));
    }
    if (numInterno.length) {
      achados.push(achado(ID, {
        codigo: 'numero_zap', severidade: 'media', tipo: 'alerta',
        titulo: `${numInterno.length} cliente(s) receberam um código interno enorme como número do pedido`,
        detalhe: 'A OlaClick manda o número curto em "daily_id"; o robô procura "daily_number" e acaba mostrando o código interno (ex.: a37c6cdb-…).',
        evidencias: numInterno.slice(-3).map((m) => ev(m)),
        sugestao: 'Aplicar a correção "numero-pedido-whatsapp" do laboratório.', contagem: numInterno.length, para: ['auditoria', 'experiencia'],
      }));
    }

    /* 15. Bebida em dobro: "uma coca 2 litros" virando 2 no carrinho */
    const dobro = robo.filter((m) => {
      const q = nrm(m.perguntaCliente);
      return /\b(uma|um|1)\s+(coca|guarana|suco|refri)\b[^,]{0,25}\b2\s*(l|lt|lts|litros?)\b/.test(q) && /\b2x\s+(coca|guaran|suco)[^\n]*2\s*l/i.test(String(m.respostaRobo || '')) && !/\b(duas|2)\s+(cocas?|guaranas?)/.test(q);
    });
    if (dobro.length) {
      achados.push(achado(ID, {
        codigo: 'quantidade', severidade: 'alta',
        titulo: `${dobro.length} vez(es) "uma bebida 2 litros" pode ter entrado como 2 no carrinho`,
        detalhe: 'O robô lê o "2" de "2 litros" como quantidade quando o cliente acrescenta a bebida sem passar pela IA. O total do pedido sobe R$ 16–18.',
        evidencias: dobro.slice(-3).map((m) => ev(m)),
        sugestao: 'Aplicar a correção "quantidade-2-litros" do laboratório e conferir esses pedidos.', contagem: dobro.length, para: ['auditoria', 'financeiro'],
      }));
    }

    /* 16. Robô recusou passar para atendente */
    const recusou = humanos.filter((m) => /atendente virtual|sou (o|a) (assistente|atendente)/i.test(resposta(m)));
    if (recusou.length) {
      achados.push(achado(ID, {
        codigo: 'recusou_humano', severidade: 'alta',
        titulo: `${recusou.length} cliente(s) pediram atendente e o robô respondeu que ele mesmo é o atendente`,
        detalhe: 'Hoje o robô não tem um caminho para "quero falar com uma pessoa": a IA não tem essa ação.',
        evidencias: recusou.slice(-3).map((m) => ev(m)),
        sugestao: 'Aplicar a correção "pedido-de-atendente" do laboratório (avisa no celular e silencia o robô só para esse cliente).', automatizavel: true, para: ['experiencia', 'automacao'],
      }));
    }

    /* Nota de cada atendimento */
    const notas = d.sessoes.map((s) => ({ s, ...notaSessao(s) }));
    const piores = notas.filter((n) => n.nota < 60).sort((a, b) => a.nota - b.nota);
    if (piores.length) {
      achados.push(achado(ID, {
        codigo: 'piores', severidade: piores.length >= 5 ? 'alta' : 'media', tipo: 'info',
        titulo: `${piores.length} atendimento(s) com nota abaixo de 60`,
        evidencias: piores.slice(0, 5).map((n) => ({ cliente: mascarar(n.s.cliente), quando: `${ymd(n.s.inicio).slice(5).split('-').reverse().join('/')} ${hhmm(n.s.inicio)}`, nota: `nota ${n.nota}: ${n.motivos.join(', ')}` })),
        sugestao: 'Abrir essas conversas no painel e ensinar a correção ao robô.', para: ['experiencia', 'supervisor'],
      }));
    }

    const notaMedia = Math.round(media(notas.map((n) => n.nota)));
    return {
      resumo: `${d.sessoes.length} atendimentos vistos, nota média ${notaMedia}. ${achados.filter((a) => a.severidade === 'critica' || a.severidade === 'alta').length} problema(s) sério(s).`,
      metricas: {
        atendimentos: d.sessoes.length, mensagens: d.interacoes.length, notaMedia,
        loops: loops.length, ignoradas: ignoradas.length, irritados: irritados.length, vacuo: vacuo.length,
        totalErrado: totais.length, dadosTrocados: trocados.length, midias: midias.length, audios: audios.length,
        p50ms: p50, p90ms: p90, lentas: lentas.length, pedidosHumano: humanos.length, reclamacoes: recl.length,
        pctComEquipe: pct(d.sessoes.filter((s) => s.msgs.some(CANAL_EQUIPE)).length, d.sessoes.length),
      },
      marcas,
      notas: notas.map((n) => ({ cliente: n.s.cliente, nome: n.s.nome, inicio: n.s.inicio, nota: n.nota, motivos: n.motivos, finalizou: n.finalizou, msgs: n.s.msgs.length })),
      achados,
    };
  },
};
