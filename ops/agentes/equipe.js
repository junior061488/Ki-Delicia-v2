/* Equipe operacional KiDelícia — agentes que trabalham sozinhos com os dados reais do robô e da OlaClick.
   Cada agente tem uma responsabilidade só. Eles não repetem os 27 agentes criativos do Brain
   (posts, promoções, pesquisa web): estes aqui medem, auditam e apontam onde agir.
   A ordem importa: os de baixo leem o que os de cima publicaram no barramento. */
import {
  achado, data, brt, ymd, hhmm, noite, nrm, reais, pct, soma, media, quantil, contar, cortar, mascarar,
  DIAS, ehBebida, ehLinkSite, ehMidia, totalDoResumo, pesoAchado, prepararDados, Barramento,
} from './base.js';
import { vigilante, notaSessao } from './vigilante.js';

const CANAL = { DELIVERY: 'Entrega', TAKEAWAY: 'Retirada', TABLE: 'Mesa', ONSITE: 'Mesa' };
const valido = (o) => o.status !== 'CANCELLED';
const fmtData = (s) => ymd(s).slice(5).split('-').reverse().join('/');

/* ======================================================================
   CONVERSÃO — de conversa a pedido: onde o cliente desiste
   ====================================================================== */
const ETAPAS = [
  ['contato', 'Mandou mensagem', () => true],
  ['interesse', 'Pediu cardápio ou produto', (m) => /pizza|lanche|burg|x-|cardap|sabor|bebida|coca|pre[cç]o|quanto/i.test(m.perguntaCliente) || ['mais_produtos', 'configurar_produto', 'ver_pizzas_doces'].includes(m.acaoRobo)],
  ['carrinho', 'Item no carrinho', (m) => (m.estadoSnapshot?.itensNoCarrinho || []).length > 0],
  ['dados', 'Passou dados (nome/endereço/pagamento)', (m) => ['nome', 'telefone', 'endereco', 'pagamento', 'perguntar_troco', 'escolher_servico'].includes(m.acaoRobo)],
  ['confirmacao', 'Chegou na confirmação', (m) => m.acaoRobo === 'confirmar' || /Confirma[cç][aã]o Final/i.test(m.etapaRobo || '')],
  ['pedido', 'Pedido feito', (m) => m.acaoRobo === 'pedido_finalizado' || /Pedido Confirmado/i.test(m.etapaRobo || '')],
];
export const conversao = {
  id: 'conversao', nome: 'Agente de Conversão', time: 'Vendas',
  missao: 'Medir quantas conversas viram pedido e mostrar em que passo o cliente desiste.',
  objetivos: ['Subir a taxa de conversa → pedido no WhatsApp', 'Recuperar carrinho abandonado'],
  le: ['conversas do robô', 'achados do Vigilante'],
  rodar(d, bus) {
    const achados = [];
    // Só atendimentos que não começaram com pedido pronto do site (esses já estão convertidos)
    const sessoes = d.sessoes.filter((s) => !s.msgs.some((m) => ehLinkSite(m.perguntaCliente)) && s.msgs.some((m) => m.tipo !== 'equipe'));
    const doSite = d.sessoes.length - sessoes.length;
    const funil = ETAPAS.map(([id, nome, f]) => ({ id, nome, n: sessoes.filter((s) => s.msgs.some(f)).length }));
    // pedido: considera também quem estava no robô e mandou o link do site depois (fechou pelo site)
    const quedas = funil.slice(1).map((e, i) => ({ de: funil[i].nome, para: e.nome, perdeu: funil[i].n - e.n, pct: pct(funil[i].n - e.n, funil[i].n) }));
    const pior = [...quedas].filter((q) => q.de !== 'Mandou mensagem').sort((a, b) => b.perdeu - a.perdeu)[0];
    const taxa = pct(funil.at(-1).n, funil[1].n || 1);

    // Carrinhos abandonados: tinha item e não finalizou, sem mensagem depois de 30 min
    const abandonados = sessoes.filter((s) => {
      const com = s.msgs.filter((m) => (m.estadoSnapshot?.itensNoCarrinho || []).length);
      return com.length && !s.msgs.some(ETAPAS[5][2]);
    }).map((s) => {
      const ult = [...s.msgs].reverse().find((m) => (m.estadoSnapshot?.itensNoCarrinho || []).length);
      return { s, valor: Number(ult.estadoSnapshot.totalCarrinho || 0), etapa: ult.etapaRobo, itens: ult.estadoSnapshot.itensNoCarrinho };
    });
    const valorAb = soma(abandonados, (a) => a.valor);
    if (abandonados.length) {
      const porEtapa = contar(abandonados.map((a) => (a.etapa || '').replace(/\(.*\)/, '').trim()));
      achados.push(achado('conversao', {
        codigo: 'abandono', tipo: 'oportunidade', severidade: valorAb > 300 ? 'alta' : 'media',
        titulo: `${abandonados.length} carrinho(s) abandonado(s) no WhatsApp: ${reais(valorAb)} que não entraram`,
        detalhe: 'Onde pararam: ' + Object.entries(porEtapa).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} (${v})`).join(', ') + '.',
        evidencias: abandonados.slice(-5).map((a) => ({ cliente: a.s.nome || mascarar(a.s.cliente), quando: `${fmtData(a.s.inicio)} ${hhmm(a.s.inicio)}`, nota: `${reais(a.valor)} · ${a.itens.map((i) => i.quantidade + 'x ' + i.nome).join(', ').slice(0, 90)} · parou em: ${a.etapa}` })),
        sugestao: 'Lista do dia seguinte para a equipe chamar (o robô nunca manda sozinho). E encurtar a etapa onde mais param.',
        impacto: { reais: Math.round(valorAb * 0.25), texto: 'se 1 em cada 4 for recuperado' }, para: ['clientes', 'estrategista'],
      }));
    }
    if (pior && pior.perdeu > 0) {
      achados.push(achado('conversao', {
        codigo: 'gargalo', tipo: 'melhoria', severidade: pior.pct > 50 ? 'alta' : 'media',
        titulo: `Maior desistência: de “${pior.de}” para “${pior.para}” (${pior.pct}% param aí)`,
        detalhe: `${pior.perdeu} de ${pior.perdeu + funil.find((f) => f.nome === pior.para).n} atendimentos não passaram desse ponto.`,
        sugestao: pior.para === 'Item no carrinho' ? 'Mostrar 3 campeões com preço e um botão “quero esse” em vez da lista completa.' : pior.para.startsWith('Passou dados') ? 'Pedir nome, endereço e pagamento numa mensagem só, com exemplo.' : 'Confirmar com uma frase curta e o total destacado.',
        para: ['estrategista'],
      }));
    }
    const vig = bus.ler('vigilante');
    if (vig?.metricas?.ignoradas) bus.recado('conversao', 'automacao', `Clientes com pedido claro ignorado (${vig.metricas.ignoradas}) também abandonam: priorizar resposta por intenção.`);
    // site x WhatsApp
    achados.push(achado('conversao', {
      codigo: 'canal', tipo: 'info', severidade: 'baixa',
      titulo: `${doSite} atendimento(s) chegaram com pedido pronto do site; ${sessoes.length} começaram do zero no WhatsApp`,
      detalhe: `Dos que começaram no WhatsApp e mostraram interesse, ${taxa}% viraram pedido pelo robô.`,
      sugestao: 'O site converte melhor: quando o cliente hesitar, o robô pode mandar o link do item direto.',
    }));
    return { resumo: `Conversão no WhatsApp: ${taxa}% (de interesse a pedido). ${abandonados.length} carrinho(s) abandonado(s) = ${reais(valorAb)}.`, metricas: { taxa, abandonados: abandonados.length, valorAbandonado: Math.round(valorAb), doSite, doZero: sessoes.length }, funil, quedas, achados };
  },
};

/* ======================================================================
   AUDITORIA — dados que não batem
   ====================================================================== */
export const auditoria = {
  id: 'auditoria', nome: 'Agente de Auditoria', time: 'Controle',
  missao: 'Cruzar robô, site e OlaClick e achar o que não bate: pedido parado, Pix não conferido, total diferente, cadastro errado.',
  objetivos: ['Todo pedido com status certo', 'Todo Pix conferido', 'Nenhum total divergente'],
  le: ['pedidos OlaClick', 'pedidos do site no robô', 'recados do Vigilante'],
  rodar(d, bus) {
    const achados = [];
    const agora = d.agora.getTime();
    // 1. Pedidos parados em status aberto há mais de 3h
    const abertos = d.pedidos.filter((o) => ['PENDING', 'PREPARING', 'READY', 'DRIVER_ON_THE_WAY_TO_DESTINATION', 'CONFIRMED'].includes(o.status) && agora - o._d.getTime() > 3 * 3600e3);
    if (abertos.length) achados.push(achado('auditoria', {
      codigo: 'parado', severidade: abertos.length > 5 ? 'alta' : 'media',
      titulo: `${abertos.length} pedido(s) ainda “em aberto” na OlaClick há mais de 3 horas`,
      detalhe: 'Provavelmente foram entregues e ninguém fechou no sistema. Isso bagunça o relatório e o caixa.',
      evidencias: abertos.slice(-5).map((o) => ({ cliente: o.client?.name || '', quando: `${fmtData(o._d)} ${hhmm(o._d)}`, nota: `#${o.daily_id} · ${o.status} · ${reais(o._valor)}` })),
      sugestao: 'Fechar no fim da noite. O fechamento automático da noite pode listar esses pedidos às 23h30.', automatizavel: true,
    }));
    // 2. Finalizados sem pagamento registrado
    const naoPagos = d.pedidos.filter((o) => valido(o) && o.payment_status === 'UNPAID' && ['FINALIZED', 'DELIVERED'].includes(o.status));
    const vNP = soma(naoPagos, (o) => o._valor);
    if (naoPagos.length) achados.push(achado('auditoria', {
      codigo: 'naopago', severidade: vNP > 500 ? 'alta' : 'media',
      titulo: `${naoPagos.length} pedido(s) finalizados sem pagamento marcado: ${reais(vNP)}`,
      detalhe: 'Pode ser só falta de marcar no sistema, ou Pix que não caiu. Por forma: ' + Object.entries(contar(naoPagos.map((o) => o.assigned_payment?.payment_method_code || 'sem forma'))).map(([k, v]) => `${k} ${v}`).join(', ') + '.',
      evidencias: naoPagos.slice(-5).map((o) => ({ cliente: o.client?.name || '', quando: fmtData(o._d), nota: `#${o.daily_id} · ${o.assigned_payment?.payment_method_code || 'sem forma'} · ${reais(o._valor)}` })),
      sugestao: 'Conferir o extrato do Pix com essa lista uma vez por semana.', impacto: { reais: Math.round(vNP), texto: 'valor a conferir' }, para: ['financeiro'],
    }));
    // 3. Pedido do site: total do resumo ≠ total salvo
    const div = d.pedidosSite.filter((s) => { const t = totalDoResumo(s.resumoOriginal); return t !== null && s.totalOriginal && Math.abs(t - Number(s.totalOriginal)) > 0.5; });
    if (div.length) achados.push(achado('auditoria', {
      codigo: 'totalsite', severidade: 'alta', titulo: `${div.length} pedido(s) do site com total salvo diferente do resumo`,
      evidencias: div.slice(0, 4).map((s) => ({ cliente: s.clienteNome, nota: `resumo ${reais(totalDoResumo(s.resumoOriginal))} · salvo ${reais(s.totalOriginal)}` })),
    }));
    // 4. Adições ao pedido do site que não foram para a OlaClick
    const adicoes = d.pedidosSite.filter((s) => Number(s.totalAdicional) > 0);
    const semOla = adicoes.filter((s) => !s.olaOrderId);
    if (semOla.length) achados.push(achado('auditoria', {
      codigo: 'adicao', severidade: 'media', titulo: `${semOla.length} acréscimo(s) feitos pelo WhatsApp sem número do pedido na OlaClick`,
      detalhe: `Somam ${reais(soma(semOla, (s) => s.totalAdicional))}. Confira se a cozinha recebeu.`,
      evidencias: semOla.slice(-4).map((s) => ({ cliente: s.clienteNome, nota: `pedido #${s.codigoPedido} + ${reais(s.totalAdicional)}` })),
    }));
    // 5. Clientes presos em "atendimento humano" (robô não volta)
    const presos = d.sessoesRobo.filter((s) => s.atendimentoHumano && agora - data(s.updatedAt).getTime() > 6 * 3600e3);
    if (presos.length) achados.push(achado('auditoria', {
      codigo: 'preso', severidade: 'media', titulo: `${presos.length} cliente(s) marcados como “atendimento humano” há mais de 6h`,
      detalhe: 'O robô não responde esses clientes. Se voltarem amanhã, ficam sem atendimento automático.',
      evidencias: presos.slice(0, 5).map((s) => ({ cliente: s.clienteNome || mascarar(s.identificador), quando: fmtData(s.updatedAt), nota: s.estadoDescricao })),
      sugestao: 'Devolver ao robô no painel (botão “Devolver”) ou automatizar: voltar sozinho no dia seguinte.', automatizavel: true,
    }));
    // 6. Cancelamentos
    const canc = d.pedidos.filter((o) => o.status === 'CANCELLED');
    if (canc.length) achados.push(achado('auditoria', {
      codigo: 'cancelados', tipo: 'info', severidade: pct(canc.length, d.pedidos.length) > 8 ? 'alta' : 'baixa',
      titulo: `${canc.length} cancelado(s) (${pct(canc.length, d.pedidos.length)}% dos pedidos): ${reais(soma(canc, (o) => o._valor))}`,
      detalhe: 'Por canal: ' + Object.entries(contar(canc.map((o) => CANAL[o.service_type] || o.service_type))).map(([k, v]) => `${k} ${v}`).join(', ') + '.',
      para: ['financeiro'],
    }));
    // 7. Regras ensinadas ao robô: vagas demais
    const vagas = d.correcoes.filter((c) => !c.produtoAlvo && !c.perguntaCliente);
    if (vagas.length) achados.push(achado('auditoria', {
      codigo: 'regras', tipo: 'melhoria', severidade: 'baixa', titulo: `${vagas.length} regra(s) ensinada(s) ao robô sem exemplo de pergunta`,
      detalhe: 'Regra geral sem exemplo funciona pior. Ex.: “' + cortar(vagas[0].correcaoDono, 80) + '”.',
      sugestao: 'Ao ensinar, use o botão “Corrigir” na própria mensagem: ele guarda a pergunta junto.',
    }));
    for (const r of bus.recadosPara('auditoria')) if (/campo errado/.test(r.texto)) bus.recado('auditoria', 'estrategista', 'Confirmo: cadastro de cliente com campo trocado gera erro de entrega.');
    return { resumo: `${achados.filter((a) => a.tipo !== 'info').length} inconsistência(s). ${naoPagos.length} pedido(s) sem pagamento marcado.`, metricas: { abertosAntigos: abertos.length, naoPagos: naoPagos.length, valorNaoPago: Math.round(vNP), cancelados: canc.length, presos: presos.length }, achados };
  },
};

/* ======================================================================
   EXPERIÊNCIA DO CLIENTE — qualidade percebida
   ====================================================================== */
export const experiencia = {
  id: 'experiencia', nome: 'Agente de Experiência do Cliente', time: 'Qualidade',
  missao: 'Transformar o que o Vigilante viu em nota de atendimento, tendência e as 3 melhorias que mais deixam o cliente satisfeito.',
  objetivos: ['Nota média ≥ 85 todos os dias', 'Menos de 5% de atendimentos com nota < 60'],
  le: ['notas do Vigilante', 'recados do Vigilante'],
  rodar(d, bus) {
    const vig = bus.ler('vigilante');
    const notas = vig?.notas || d.sessoes.map((s) => ({ inicio: s.inicio, ...notaSessao(s) }));
    const porNoite = {};
    for (const n of notas) (porNoite[noite(n.inicio)] ||= []).push(n.nota);
    const serie = Object.entries(porNoite).sort().map(([k, v]) => ({ noite: k, nota: Math.round(media(v)), n: v.length }));
    const motivos = contar(notas.flatMap((n) => n.motivos.map((m) => m.replace(/^\d+ /, ''))));
    const top = Object.entries(motivos).sort((a, b) => b[1] - a[1]);
    const ruins = notas.filter((n) => n.nota < 60).length;
    const achados = [];
    if (serie.length >= 2) {
      const ult = serie.at(-1), ant = media(serie.slice(0, -1).map((x) => x.nota));
      achados.push(achado('experiencia', {
        codigo: 'tendencia', tipo: 'info', severidade: ult.nota < ant - 5 ? 'alta' : 'baixa',
        titulo: `Nota da última noite: ${ult.nota} (média das anteriores ${Math.round(ant)})`,
        detalhe: ult.nota < ant - 5 ? 'Piorou. Veja os atendimentos com nota baixa no Vigilante.' : 'Estável.',
      }));
    }
    if (top.length) achados.push(achado('experiencia', {
      codigo: 'motivos', tipo: 'melhoria', severidade: 'media',
      titulo: 'O que mais tira ponto do atendimento: ' + top.slice(0, 3).map(([k]) => k).join(' · '),
      detalhe: top.slice(0, 6).map(([k, v]) => `${k}: ${v}`).join(' · '),
      sugestao: 'Atacar o primeiro da lista dá o maior ganho de nota.', para: ['estrategista'],
    }));
    const recados = bus.recadosPara('experiencia');
    return { resumo: `Nota média ${Math.round(media(notas.map((n) => n.nota)))}; ${ruins} atendimento(s) ruins. ${recados.length} recado(s) recebidos do Vigilante.`, metricas: { notaMedia: Math.round(media(notas.map((n) => n.nota))), ruins, pctRuins: pct(ruins, notas.length) }, serie, motivos: top, achados };
  },
};

/* ======================================================================
   VENDAS — ticket, bebida junto, combinações
   ====================================================================== */
export const vendas = {
  id: 'vendas', nome: 'Agente de Vendas', time: 'Vendas',
  missao: 'Achar dinheiro deixado na mesa em cada pedido: sem bebida, sem borda, combinações que já vendem juntas.',
  objetivos: ['Subir o ticket médio', 'Bebida em mais da metade dos pedidos'],
  le: ['itens dos pedidos do site', 'pedidos OlaClick'],
  rodar(d) {
    const achados = [];
    const ps = d.pedidosSite.filter((s) => s.itens.length);
    const semBeb = ps.filter((s) => !s.itens.some((i) => ehBebida(i.nome) || i.extras.some((e) => ehBebida(e.nome))));
    const comPizza = ps.filter((s) => s.itens.some((i) => /pizza/i.test(i.nome)));
    const semBorda = comPizza.filter((s) => !s.itens.some((i) => i.extras.some((e) => /borda/i.test(e.nome) && !/sem borda/i.test(e.nome))));
    const freq = {};
    for (const s of ps) for (const i of s.itens) { const k = i.nome.replace(/\s+-\s+.*/, ''); freq[k] = (freq[k] || 0) + i.qtd; }
    const campeoes = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const pares = {};
    for (const s of ps) {
      const ns = [...new Set(s.itens.map((i) => (ehBebida(i.nome) ? 'Bebida' : /pizza/i.test(i.nome) ? 'Pizza' : /burg|x-|lanche|artesanal/i.test(i.nome) ? 'Lanche' : /pastel/i.test(i.nome) ? 'Pastel' : /por[cç][aã]o|batata/i.test(i.nome) ? 'Porção' : 'Outro')))].sort();
      for (let a = 0; a < ns.length; a++) for (let b = a + 1; b < ns.length; b++) { const k = ns[a] + ' + ' + ns[b]; pares[k] = (pares[k] || 0) + 1; }
    }
    const val = d.pedidos.filter(valido);
    const ticket = media(val.map((o) => o._valor));
    if (ps.length) {
      const ganho = Math.round(semBeb.length * 0.3 * 12);
      achados.push(achado('vendas', {
        codigo: 'bebida', tipo: 'oportunidade', severidade: pct(semBeb.length, ps.length) > 40 ? 'alta' : 'media',
        titulo: `${pct(semBeb.length, ps.length)}% dos pedidos do site saem sem bebida (${semBeb.length} de ${ps.length})`,
        detalhe: 'Quando o pedido do site chega no WhatsApp, o robô pode oferecer uma bebida gelada com 1 toque.',
        sugestao: 'Frase sugerida para o robô (você aprova antes): “Quer que eu já mande uma Coca 2L gelada junto? Fica R$ X.”',
        impacto: { reais: ganho, texto: 'se 3 em cada 10 aceitarem, no período analisado' }, automatizavel: true, para: ['estrategista'],
      }));
    }
    if (comPizza.length) achados.push(achado('vendas', {
      codigo: 'borda', tipo: 'oportunidade', severidade: 'media',
      titulo: `${pct(semBorda.length, comPizza.length)}% das pizzas saem sem borda recheada`,
      sugestao: 'Oferecer a borda na hora que o cliente escolhe o tamanho (“Com borda de catupiry fica + R$ X”).',
      impacto: { reais: Math.round(semBorda.length * 0.2 * 10), texto: 'se 2 em cada 10 aceitarem' },
    }));
    const parTop = Object.entries(pares).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (parTop.length) achados.push(achado('vendas', {
      codigo: 'combos', tipo: 'oportunidade', severidade: 'baixa',
      titulo: 'Combinações que o cliente já faz sozinho: ' + parTop.map(([k, v]) => `${k} (${v})`).join(', '),
      sugestao: 'Transformar a combinação mais comum num combo com preço fechado no site.', para: ['estrategista'],
    }));
    return { resumo: `Ticket médio ${reais(ticket)}. ${pct(semBeb.length, ps.length)}% dos pedidos sem bebida.`, metricas: { ticket: Math.round(ticket * 100) / 100, pedidosAnalisados: ps.length, pctSemBebida: pct(semBeb.length, ps.length), pctSemBorda: pct(semBorda.length, comPizza.length) }, campeoes, pares: parTop, achados };
  },
};

/* ======================================================================
   OPERAÇÕES — movimento por hora e dia
   ====================================================================== */
export const operacoes = {
  id: 'operacoes', nome: 'Agente de Operações', time: 'Operação',
  missao: 'Mostrar quando a loja enche, quando o robô sofre e quando vale reforçar a equipe.',
  objetivos: ['Equipe certa no pico', 'Robô ligado nas horas de mais mensagem'],
  le: ['pedidos OlaClick', 'mensagens do robô', 'recados do Vigilante'],
  rodar(d, bus) {
    const val = d.pedidos.filter(valido);
    const mapa = {}; // dia-semana x hora
    for (const o of val) { const b = brt(o._d); const k = b.getUTCDay() + '-' + b.getUTCHours(); mapa[k] = (mapa[k] || 0) + 1; }
    const noites = new Set(val.map((o) => o._noite)).size || 1;
    const porHora = {};
    for (const o of val) { const h = brt(o._d).getUTCHours(); porHora[h] = (porHora[h] || 0) + 1; }
    const msgsHora = {};
    for (const m of d.interacoes) { const h = brt(m.createdAt).getUTCHours(); msgsHora[h] = (msgsHora[h] || 0) + 1; }
    const pico = Object.entries(porHora).sort((a, b) => b[1] - a[1])[0];
    const porDia = {};
    for (const o of val) { const w = brt(o._d).getUTCDay(); (porDia[w] ||= new Set()).add(o._noite); }
    const mediaDia = Object.fromEntries(Object.entries(porDia).map(([w, set]) => [DIAS[w], Math.round(val.filter((o) => brt(o._d).getUTCDay() === +w).length / set.size)]));
    const pausas = d.interacoes.filter((m) => m.acaoRobo === 'robo_pausado_global');
    const pausaHoras = contar(pausas.map((m) => brt(m.createdAt).getUTCHours()));
    const achados = [];
    if (pico) achados.push(achado('operacoes', {
      codigo: 'pico', tipo: 'info', severidade: 'baixa',
      titulo: `Pico de pedidos às ${pico[0]}h (${Math.round(pico[1] / noites * 10) / 10} pedidos por noite nessa hora)`,
      detalhe: 'Média de pedidos por noite: ' + Object.entries(mediaDia).map(([k, v]) => `${k} ${v}`).join(' · '),
      sugestao: `Promoção e status do WhatsApp até ${Math.max(17, +pico[0] - 2)}h. Equipe completa das ${+pico[0] - 1}h às ${+pico[0] + 1}h.`,
    }));
    const pausaPico = Object.entries(pausaHoras).filter(([h]) => Math.abs(+h - +(pico?.[0] || 20)) <= 1).reduce((s, [, v]) => s + v, 0);
    if (pausaPico) achados.push(achado('operacoes', {
      codigo: 'pausapico', severidade: 'alta',
      titulo: `${pausaPico} mensagem(ns) chegaram com o robô pausado bem na hora do pico`,
      detalhe: 'Pausar no pico joga todo o atendimento na equipe justamente quando a cozinha está cheia.',
      sugestao: 'Em vez de pausar o robô inteiro, pausar só o cliente que a equipe está atendendo (“Deixa comigo”).', para: ['supervisor'],
    }));
    return { resumo: `Pico às ${pico?.[0] ?? '—'}h. ${noites} noite(s) analisadas.`, metricas: { noites, pico: pico ? +pico[0] : null }, mapa, porHora, msgsHora, mediaDia, achados };
  },
};

/* ======================================================================
   CLIENTES — quem precisa de acompanhamento
   ====================================================================== */
export const clientes = {
  id: 'clientes', nome: 'Agente de Relacionamento', time: 'Vendas',
  missao: 'Saber quem são os clientes fiéis, quem sumiu e quem teve problema, para a equipe chamar na hora certa.',
  objetivos: ['Lista semanal de quem chamar', 'Nenhum cliente com reclamação sem retorno'],
  le: ['pedidos OlaClick', 'recados do Vigilante e da Conversão'],
  rodar(d, bus) {
    const val = d.pedidos.filter(valido);
    const por = new Map();
    for (const o of val) {
      const k = o.client?.id || o.client?.name; if (!k) continue;
      const c = por.get(k) || { nome: o.client?.name || '', pedidos: 0, total: 0, ultimo: null, primeiro: o._d, canais: {} };
      c.pedidos++; c.total += o._valor; c.ultimo = o._d; c.canais[CANAL[o.service_type] || '?'] = (c.canais[CANAL[o.service_type] || '?'] || 0) + 1;
      por.set(k, c);
    }
    const lista = [...por.values()];
    const fieis = lista.filter((c) => c.pedidos >= 3).sort((a, b) => b.total - a.total);
    const agora = d.agora.getTime();
    const sumidos = lista.filter((c) => c.pedidos >= 2 && agora - c.ultimo.getTime() > 14 * 86400e3).sort((a, b) => b.total - a.total);
    const novos = lista.filter((c) => c.pedidos === 1 && agora - c.primeiro.getTime() < 7 * 86400e3);
    const achados = [];
    if (sumidos.length) achados.push(achado('clientes', {
      codigo: 'sumidos', tipo: 'oportunidade', severidade: 'media',
      titulo: `${sumidos.length} cliente(s) que pediam e sumiram há mais de 14 dias`,
      evidencias: sumidos.slice(0, 6).map((c) => ({ cliente: c.nome, nota: `${c.pedidos} pedidos · ${reais(c.total)} · último ${fmtData(c.ultimo)}` })),
      sugestao: 'Mensagem pessoal da equipe (não do robô): “Sentimos sua falta! Hoje sua borda recheada é por nossa conta.”',
      impacto: { reais: Math.round(media(sumidos.map((c) => c.total / c.pedidos)) * sumidos.length * 0.2), texto: 'se 1 em cada 5 voltar uma vez' }, para: ['estrategista'],
    }));
    if (fieis.length) achados.push(achado('clientes', {
      codigo: 'fieis', tipo: 'info', severidade: 'baixa',
      titulo: `${fieis.length} cliente(s) fiéis (3+ pedidos) somam ${reais(soma(fieis, (c) => c.total))}`,
      evidencias: fieis.slice(0, 6).map((c) => ({ cliente: c.nome, nota: `${c.pedidos} pedidos · ${reais(c.total)}` })),
      sugestao: 'Cartão fidelidade simples: no 10º pedido, uma pizza média.',
    }));
    if (novos.length) achados.push(achado('clientes', {
      codigo: 'novos', tipo: 'oportunidade', severidade: 'baixa', titulo: `${novos.length} cliente(s) novo(s) nos últimos 7 dias`,
      sugestao: 'O segundo pedido é o mais difícil: agradecer e pedir avaliação no Google no dia seguinte.',
    }));
    const recl = (bus.ler('vigilante')?.achados || []).find((a) => a.codigo === 'reclamacao');
    if (recl?.evidencias?.length) achados.push(achado('clientes', {
      codigo: 'retorno', severidade: 'alta', titulo: `${recl.evidencias.length} cliente(s) com reclamação para receber retorno`,
      evidencias: recl.evidencias, sugestao: 'Ligar ou mandar mensagem pessoal. Cliente bem atendido depois de uma reclamação volta mais.',
    }));
    return { resumo: `${lista.length} clientes identificados; ${fieis.length} fiéis, ${sumidos.length} sumidos, ${novos.length} novos.`, metricas: { clientes: lista.length, fieis: fieis.length, sumidos: sumidos.length, novos: novos.length, recompra: pct(lista.filter((c) => c.pedidos >= 2).length, lista.length) }, achados };
  },
};

/* ======================================================================
   FINANCEIRO (operacional) — o caixa das noites
   ====================================================================== */
export const financeiro = {
  id: 'financeiro', nome: 'Agente Financeiro', time: 'Controle',
  missao: 'Fechar as contas de cada noite: faturamento, ticket, formas de pagamento, cancelado e o que falta conferir.',
  objetivos: ['Fechamento da noite pronto sozinho', 'Saber a semana contra a semana anterior'],
  le: ['pedidos OlaClick', 'recados da Auditoria'],
  rodar(d, bus) {
    const val = d.pedidos.filter(valido);
    const porNoite = {};
    for (const o of val) { const x = (porNoite[o._noite] ||= { noite: o._noite, pedidos: 0, valor: 0, entrega: 0, canais: {} }); x.pedidos++; x.valor += o._valor; x.entrega += Number(o.delivery_price || 0); const c = CANAL[o.service_type] || '?'; x.canais[c] = (x.canais[c] || 0) + o._valor; }
    const serie = Object.values(porNoite).sort((a, b) => a.noite.localeCompare(b.noite)).map((x) => ({ ...x, valor: Math.round(x.valor * 100) / 100, ticket: Math.round((x.valor / x.pedidos) * 100) / 100 }));
    const total = soma(val, (o) => o._valor);
    const formas = {};
    for (const o of val) { const f = { pix: 'Pix', cash: 'Dinheiro', card: 'Cartão' }[o.assigned_payment?.payment_method_code] || 'Não informado'; formas[f] = (formas[f] || 0) + o._valor; }
    const achados = [];
    const ultimos7 = serie.filter((x) => d.agora.getTime() - data(x.noite + 'T12:00:00Z').getTime() <= 7 * 86400e3);
    const ant7 = serie.filter((x) => { const t = d.agora.getTime() - data(x.noite + 'T12:00:00Z').getTime(); return t > 7 * 86400e3 && t <= 14 * 86400e3; });
    const cobre14 = d.pedidosDesde && d.agora.getTime() - d.pedidosDesde.getTime() >= 14 * 86400e3;
    if (ultimos7.length && ant7.length && cobre14) {
      const a = soma(ultimos7, (x) => x.valor), b = soma(ant7, (x) => x.valor);
      achados.push(achado('financeiro', {
        codigo: 'semana', tipo: 'info', severidade: a < b * 0.85 ? 'alta' : 'baixa',
        titulo: `Últimos 7 dias: ${reais(a)} (${a >= b ? '+' : ''}${pct(a - b, b)}% contra os 7 anteriores)`,
        detalhe: `${soma(ultimos7, (x) => x.pedidos)} pedidos contra ${soma(ant7, (x) => x.pedidos)}.`,
      }));
    }
    const ni = formas['Não informado'] || 0;
    if (ni > total * 0.2) achados.push(achado('financeiro', {
      codigo: 'semforma', tipo: 'melhoria', severidade: 'media',
      titulo: `${pct(ni, total)}% do faturamento sem forma de pagamento registrada`,
      detalhe: 'Fica difícil bater o caixa e o extrato do Pix.', sugestao: 'Marcar a forma de pagamento ao fechar mesa e balcão na OlaClick.',
    }));
    const melhor = [...serie].sort((a, b) => b.valor - a.valor)[0];
    if (melhor) achados.push(achado('financeiro', { codigo: 'melhor', tipo: 'info', severidade: 'baixa', titulo: `Melhor noite do período: ${fmtData(melhor.noite + 'T15:00:00Z')} com ${reais(melhor.valor)} em ${melhor.pedidos} pedidos` }));
    const np = bus.ler('auditoria')?.metricas?.valorNaoPago;
    return { resumo: `${reais(total)} em ${val.length} pedidos (${serie.length} noites). ${np ? reais(np) + ' a conferir.' : ''}`, metricas: { faturamento: Math.round(total), pedidos: val.length, ticket: Math.round((total / Math.max(1, val.length)) * 100) / 100, noites: serie.length }, serie, formas, achados };
  },
};

/* ======================================================================
   ENTREGAS — pedido parado na cozinha ou na rua
   ====================================================================== */
const FASE = (st) => (/CANCEL/.test(st) ? 'cancelado' : /DELIVERED|FINALIZ/.test(st) ? 'entregue' : /ON_THE_WAY|DRIVER_ON|DISPATCH/.test(st) ? 'saiu' : /READY/.test(st) ? 'pronto' : /PREPAR|ACCEPT/.test(st) ? 'preparando' : /PENDING/.test(st) ? 'recebido' : 'outro');
export const entregas = {
  id: 'entregas', nome: 'Agente de Entregas', time: 'Operação',
  missao: 'Achar pedido esquecido: parado na cozinha, pronto sem sair, ou na rua há tempo demais.',
  objetivos: ['Nenhum pedido mais de 50 min na cozinha', 'Nenhum pedido mais de 60 min na rua'],
  le: ['pedidos OlaClick (status atual e última atualização)'],
  rodar(d) {
    const LIM = { recebido: 15, preparando: 50, pronto: 15, saiu: 60 };
    const agora = d.agora.getTime();
    const abertos = d.pedidos.filter((o) => LIM[FASE(o.status)] && agora - o._d.getTime() < 6 * 3600e3);
    const parados = abertos.map((o) => ({ o, fase: FASE(o.status), min: Math.round((agora - (data(o.updated_at) || o._d).getTime()) / 60000) })).filter((x) => x.min > LIM[x.fase]).sort((a, b) => b.min - a.min);
    const contagem = contar(d.pedidos.map((o) => FASE(o.status)));
    const achados = [];
    if (parados.length) achados.push(achado('entregas', {
      codigo: 'parado', severidade: 'alta',
      titulo: `${parados.length} pedido(s) parado(s) há mais tempo que o normal`,
      detalhe: 'Pela última mudança de status na OlaClick. Pode ser só falta de atualizar o status, ou pedido esquecido.',
      sugestao: 'Conferir na cozinha e atualizar o status na OlaClick (o robô usa esse status para responder "cadê meu pedido").',
      evidencias: parados.slice(0, 6).map(({ o, fase, min }) => ({ cliente: o.client?.name || '', quando: fmtData(o._d), nota: `#${o.daily_id} · ${fase} há ${min} min` })),
      para: ['operacoes', 'supervisor'],
    }));
    const presos = d.pedidos.filter((o) => ['recebido', 'preparando', 'pronto', 'saiu'].includes(FASE(o.status)) && agora - o._d.getTime() >= 6 * 3600e3);
    if (presos.length) achados.push(achado('entregas', {
      codigo: 'semfechar', tipo: 'melhoria', severidade: 'media',
      titulo: `${presos.length} pedido(s) antigos ainda abertos na OlaClick`,
      detalhe: 'Pedidos de noites passadas que nunca foram marcados como entregues ou finalizados.',
      sugestao: 'Finalizar esses pedidos na OlaClick no fim da noite, para os números e o robô ficarem certos.',
      evidencias: presos.slice(-5).map((o) => ({ cliente: o.client?.name || '', quando: fmtData(o._d), nota: `#${o.daily_id} · ${FASE(o.status)}` })),
    }));
    return { resumo: `${abertos.length} pedido(s) em andamento, ${parados.length} parado(s) além do normal.`, metricas: { abertos: abertos.length, parados: parados.length, antigosAbertos: presos.length }, contagem, achados };
  },
};

/* ======================================================================
   CANCELAMENTOS — quanto se perde e quando
   ====================================================================== */
export const cancelamentos = {
  id: 'cancelamentos', nome: 'Agente de Cancelamentos', time: 'Controle',
  missao: 'Medir pedido cancelado: quanto custa, em que hora e em que canal acontece mais.',
  objetivos: ['Cancelamento abaixo de 5% dos pedidos'],
  le: ['pedidos OlaClick'],
  rodar(d) {
    const canc = d.pedidos.filter((o) => o.status === 'CANCELLED');
    const taxa = d.pedidos.length ? canc.length / d.pedidos.length : 0;
    const valor = soma(canc, (o) => o._valor);
    const porHora = contar(canc.map((o) => brt(o._d).getUTCHours()));
    const porCanal = contar(canc.map((o) => CANAL[o.service_type] || '?'));
    const achados = [];
    if (canc.length) achados.push(achado('cancelamentos', {
      codigo: 'taxa', tipo: taxa > 0.05 ? 'alerta' : 'info', severidade: taxa > 0.08 ? 'alta' : taxa > 0.05 ? 'media' : 'baixa',
      titulo: `${canc.length} pedido(s) cancelado(s): ${pct(canc.length, d.pedidos.length)}% dos pedidos, ${reais(valor)} que não entrou`,
      detalhe: 'Por canal: ' + Object.entries(porCanal).map(([k, v]) => `${k} ${v}`).join(' · ') + '. Por hora: ' + Object.entries(porHora).sort((a, b) => +a[0] - +b[0]).map(([h, v]) => `${h}h ${v}`).join(' · ') + '.',
      sugestao: taxa > 0.05 ? 'Anotar o motivo de cada cancelamento por uma semana (demora, endereço, desistência, duplicado) para atacar o maior.' : '',
      impacto: { reais: Math.round(valor) },
    }));
    return { resumo: `${canc.length} cancelado(s), ${pct(canc.length, d.pedidos.length)}% dos pedidos.`, metricas: { cancelados: canc.length, taxa: Math.round(taxa * 1000) / 10, valor: Math.round(valor) }, porHora, porCanal, achados };
  },
};

/* ======================================================================
   PREVISÃO — quanto esperar da próxima noite
   ====================================================================== */
export const previsao = {
  id: 'previsao', nome: 'Agente de Previsão', time: 'Direção',
  missao: 'Dizer quantos pedidos e quanto faturamento esperar na próxima noite, pela média do mesmo dia da semana.',
  objetivos: ['Equipe e compras na medida certa'],
  le: ['pedidos OlaClick'],
  rodar(d) {
    const val = d.pedidos.filter(valido);
    const cortada = d.pedidos.length >= 300 ? val.map((o) => o._noite).sort()[0] : null; // noite mais antiga veio pela metade
    const porNoite = {};
    for (const o of val) { if (o._noite === cortada) continue; const x = (porNoite[o._noite] ||= { n: 0, v: 0 }); x.n++; x.v += o._valor; }
    // a próxima noite de trabalho: depois da meia-noite, a data de hoje já é a da noite que vem
    const hojeNoite = brt(d.agora).toISOString().slice(0, 10);
    const alvo = new Date(hojeNoite + 'T12:00:00Z');
    const dia = alvo.getUTCDay();
    const mesmas = Object.entries(porNoite).filter(([n]) => new Date(n + 'T12:00:00Z').getUTCDay() === dia && n !== hojeNoite);
    const achados = [];
    let prev = null;
    if (mesmas.length) {
      const ped = media(mesmas.map(([, x]) => x.n)), fat = media(mesmas.map(([, x]) => x.v));
      prev = { noite: hojeNoite, dia: DIAS[dia], pedidos: Math.round(ped), faturamento: Math.round(fat), base: mesmas.length };
      achados.push(achado('previsao', {
        codigo: 'proxima', tipo: 'info', severidade: 'baixa',
        titulo: `${DIAS[dia]} (${fmtData(hojeNoite + 'T15:00:00Z')}): esperar uns ${prev.pedidos} pedidos e ${reais(prev.faturamento)}`,
        detalhe: `Média de ${mesmas.length} ${DIAS[dia].toLowerCase()}(s) anteriores${mesmas.length < 3 ? '. Ainda é pouco dado: a previsão melhora a cada semana.' : '.'}`,
      }));
    } else {
      achados.push(achado('previsao', { codigo: 'semdado', tipo: 'info', severidade: 'baixa', titulo: `Ainda não há ${DIAS[dia].toLowerCase()} anterior com pedidos para prever a próxima noite`, detalhe: Object.keys(porNoite).length <= 1 ? 'Escolha "Todas as noites" no alto da tela para a previsão usar o histórico.' : '' }));
    }
    return { resumo: prev ? `Próxima noite (${prev.dia}): ~${prev.pedidos} pedidos, ~${reais(prev.faturamento)}.` : 'Sem base para prever esta noite.', metricas: prev || {}, achados };
  },
};

/* ======================================================================
   AUTOMAÇÃO — o que dá para o robô/agente fazer sozinho
   ====================================================================== */
export const automacao = {
  id: 'automacao', nome: 'Agente de Automação', time: 'Melhoria contínua',
  missao: 'Achar tarefa repetida (da equipe ou do cliente) que pode virar automático, e estimar o tempo poupado.',
  objetivos: ['Cada semana, 1 tarefa repetida a menos para a equipe'],
  le: ['mensagens da equipe', 'achados de todos os agentes'],
  rodar(d, bus) {
    const equipe = d.interacoes.filter((m) => m.tipo === 'equipe' || m.acaoRobo === 'equipe_respondeu');
    const grupos = {
      'Avisar que saiu para entrega': /saiu|a caminho|entregador|motoboy|indo a[ií]/i,
      'Mandar chave Pix / valor': /pix|chave|valor|total|fica/i,
      'Responder tempo de espera': /minuto|j[aá] (vai|sai)|demora|pronto|tempo/i,
      'Perguntar troco / pagamento': /troco|dinheiro|cart[aã]o/i,
      'Confirmar endereço': /endere[cç]o|rua|bairro|localiza/i,
    };
    const tarefas = Object.entries(grupos).map(([k, re]) => [k, equipe.filter((m) => re.test(m.perguntaCliente || m.respostaRobo)).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    const achados = [];
    if (tarefas.length) achados.push(achado('automacao', {
      codigo: 'equipe', tipo: 'oportunidade', severidade: 'media', automatizavel: true,
      titulo: 'A equipe digitou à mão: ' + tarefas.slice(0, 3).map(([k, v]) => `${k.toLowerCase()} (${v})`).join(', '),
      detalhe: `${equipe.length} mensagens da equipe no período. Cada uma leva ~30 s no meio do movimento.`,
      sugestao: 'O agente do PC já lê o status do site: com “saiu para entrega” marcado, avisar o cliente sozinho (o Agente já tem essa opção em Ajustes › Entrega).',
      impacto: { texto: `≈ ${Math.round(equipe.length * 0.5)} min poupados no período` },
    }));
    // Achados marcados como automatizáveis pelos outros agentes
    const auto = bus.achados((a) => a.automatizavel && a.agente !== 'automacao');
    const ideias = auto.map((a) => ({ de: a.agente, titulo: a.titulo, sugestao: a.sugestao }));
    for (const r of bus.recadosPara('automacao')) ideias.push({ de: r.de, titulo: r.texto, sugestao: '' });
    // Perguntas de cliente que o robô não soube (foi para conversa genérica) e se repetem
    const genericas = contar(d.interacoes.filter((m) => m.acaoRobo === 'conversa' && !ehMidia(m.perguntaCliente) && !ehLinkSite(m.perguntaCliente) && m.perguntaCliente.length > 6 && m.perguntaCliente.length < 80).map((m) => nrm(m.perguntaCliente).replace(/[?!.]+$/, '')));
    const repetidas = Object.entries(genericas).filter(([, v]) => v >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (repetidas.length) achados.push(achado('automacao', {
      codigo: 'faq', tipo: 'oportunidade', severidade: 'baixa', automatizavel: true,
      titulo: `${repetidas.length} pergunta(s) de cliente que se repetem e merecem resposta pronta`,
      evidencias: repetidas.map(([k, v]) => ({ cliente_disse: k, nota: `${v} vezes` })),
      sugestao: 'Ensinar uma resposta para cada uma em “Nova regra” do painel.',
    }));
    return { resumo: `${ideias.length} ideia(s) de automação vindas da equipe de agentes.`, metricas: { msgsEquipe: equipe.length, ideias: ideias.length }, ideias, achados };
  },
};

/* ======================================================================
   ESTRATEGISTA — junta tudo num plano curto
   ====================================================================== */
export const estrategista = {
  id: 'estrategista', nome: 'Agente Estrategista', time: 'Direção',
  missao: 'Ler o que todos os agentes acharam e escolher as 5 ações da semana, por impacto e facilidade.',
  objetivos: ['Plano da semana com no máximo 5 ações', 'Cada ação com número para medir'],
  le: ['achados de todos os agentes'],
  rodar(d, bus) {
    const todos = bus.achados((a) => a.tipo !== 'info');
    const facil = (a) => (a.automatizavel ? 1.2 : 1) * (/painel|ensinar|marcar|lista/i.test(a.sugestao) ? 1.15 : 1);
    const plano = todos.map((a) => ({ a, score: pesoAchado(a) * facil(a) })).sort((x, y) => y.score - x.score);
    const vistos = new Set();
    const acoes = [];
    for (const { a } of plano) {
      if (vistos.has(a.agente + a.codigo) || acoes.length >= 5) continue;
      vistos.add(a.agente + a.codigo);
      acoes.push({ titulo: a.titulo, porque: a.detalhe, fazer: a.sugestao, agente: a.agente, severidade: a.severidade, impacto: a.impacto, medir: medirDe(a) });
    }
    const ganho = soma(todos, (a) => a.impacto?.reais || 0);
    return {
      resumo: `Plano da semana com ${acoes.length} ações. Oportunidades somadas: ${reais(ganho)} (estimativa).`,
      metricas: { acoes: acoes.length, oportunidadeReais: Math.round(ganho) }, plano: acoes,
      achados: acoes.length ? [achado('estrategista', { codigo: 'plano', tipo: 'info', severidade: 'baixa', titulo: 'Plano da semana: ' + acoes.map((x, i) => `${i + 1}) ${cortar(x.titulo, 50)}`).join(' ') })] : [],
    };
  },
};
function medirDe(a) {
  return ({ vacuo: 'clientes sem resposta com robô pausado (meta: 0)', irritado: 'mensagens de irritação sem resposta humana (meta: 0)', loop: 'respostas repetidas seguidas (meta: 0)', abandono: 'carrinhos abandonados por noite', bebida: '% de pedidos com bebida', ignorada: 'pedidos claros ignorados (meta: 0)', naopago: 'pedidos sem pagamento marcado', sumidos: 'clientes sumidos que voltaram', midia: 'áudios sem resposta', reclamacao: 'reclamações com retorno em até 10 min', dados: 'resumos com campo trocado (meta: 0)', pausapico: 'mensagens com robô pausado no pico' })[a.codigo] || 'número de ocorrências na próxima semana';
}

/* ======================================================================
   SUPERVISOR — acompanha os outros agentes
   ====================================================================== */
export const supervisor = {
  id: 'supervisor', nome: 'Agente Supervisor', time: 'Direção',
  missao: 'Conferir se cada agente rodou, se os dados estão frescos, se os números deles batem entre si, e dar nota à equipe.',
  objetivos: ['Todos os agentes rodando', 'Dados com menos de 1 hora', 'Nenhuma contradição entre agentes'],
  le: ['relatório de todos os agentes', 'recados'],
  rodar(d, bus) {
    const achados = [];
    const saude = [];
    for (const id of bus.ordem) {
      const r = bus.ler(id);
      const st = !r.ok ? 'erro' : (r.achados || []).length === 0 && !['estrategista'].includes(id) ? 'quieto' : 'ok';
      saude.push({ id, ok: r.ok, status: st, ms: r.ms, achados: (r.achados || []).length, criticos: (r.achados || []).filter((a) => a.severidade === 'critica').length, erro: r.erro || '' });
      if (!r.ok) achados.push(achado('supervisor', { codigo: 'falha', severidade: 'alta', titulo: `O agente “${id}” falhou ao rodar`, detalhe: cortar(r.erro, 200) }));
    }
    const ultima = d.interacoes.at(-1);
    const idadeMin = ultima ? Math.round((d.agora - data(ultima.createdAt)) / 60000) : null;
    const horaBR = brt(d.agora).getUTCHours();
    const aberto = horaBR >= 18 && horaBR < 23;
    if (idadeMin !== null && aberto && idadeMin > 60) achados.push(achado('supervisor', { codigo: 'parado', severidade: 'alta', titulo: `Nenhuma mensagem nova há ${idadeMin} min em horário de funcionamento`, detalhe: 'Pode ser noite fraca, ou o robô/WhatsApp desconectado.', sugestao: 'Abrir o WhatsApp da loja e conferir se o WhatsAuto/agente está conectado.' }));
    if (d.pedidosTruncados) achados.push(achado('supervisor', { codigo: 'truncado', tipo: 'info', severidade: 'baixa', titulo: `A OlaClick só entregou os últimos 300 pedidos (desde ${ymd(d.pedidosDesde).split('-').reverse().join('/')})`, detalhe: 'Comparações mais antigas que isso ficam de fora para não enganar.' }));
    if (d.testesIgnorados) achados.push(achado('supervisor', { codigo: 'testes', tipo: 'info', severidade: 'baixa', titulo: `${d.testesIgnorados} conversa(s) de teste ignoradas nas métricas` }));
    if (!d.pedidos.length) achados.push(achado('supervisor', { codigo: 'semolaclick', severidade: 'alta', titulo: 'Sem pedidos da OlaClick: Auditoria, Financeiro e Clientes trabalharam às cegas', sugestao: 'Conferir o token da OlaClick no robô.' }));
    // Consistência entre agentes
    const fin = bus.ler('financeiro')?.metricas, ven = bus.ler('vendas')?.metricas;
    if (fin && ven && fin.ticket && ven.ticket && Math.abs(fin.ticket - ven.ticket) > 0.5) achados.push(achado('supervisor', { codigo: 'contradicao', severidade: 'media', titulo: `Financeiro e Vendas discordam do ticket médio (${reais(fin.ticket)} × ${reais(ven.ticket)})` }));
    const vig = bus.ler('vigilante')?.metricas;
    const nota = Math.max(0, 100 - achados.filter((a) => a.severidade === 'alta').length * 15 - saude.filter((s) => !s.ok).length * 20);
    const recados = bus.recados.length;
    return {
      resumo: `${saude.filter((s) => s.ok).length}/${saude.length} agentes ok. ${recados} recado(s) trocados. Última mensagem do robô há ${idadeMin ?? '—'} min.`,
      metricas: { agentesOk: saude.filter((s) => s.ok).length, agentes: saude.length, recados, ultimaMsgMin: idadeMin, notaEquipe: nota, notaAtendimento: vig?.notaMedia ?? null },
      saude, achados,
    };
  },
};

export const AGENTES = [vigilante, conversao, auditoria, experiencia, vendas, operacoes, entregas, clientes, financeiro, cancelamentos, previsao, automacao, estrategista, supervisor];

/** Os 27 agentes criativos que já existem no KiDelícia Brain (marketing, pesquisa, conteúdo). Mostrados no painel para a equipe ficar completa. */
export const EQUIPE_BRAIN = {
  url: 'https://kb-4y2xstx65emjarpu6s.jg061488.workers.dev/#equipe',
  times: [
    ['Pesquisa', ['Analista de Resultados', 'Analista de Cardápio', 'Voz do Cliente', 'Pesquisador Web', 'Reputação Online', 'Calendário e Datas', 'Operações (cozinha)']],
    ['Sala de vendas', ['Analista Financeiro', 'Ticket Médio e Combos', 'Preço e Margem', 'Fidelidade e Recompra', 'Delivery, Retirada e Mesas', 'Vendedor do Robô', 'Concorrência Local', 'Anúncios Pagos', 'Google e Mapas', 'Metas e Previsão', 'Automação', 'Pix e Pagamentos', 'Diretor Comercial']],
    ['Decisão', ['Estrategista de campanha', 'Promoções e Preços']],
    ['Criação', ['Redator + Instagram', 'Roteirista de Reels', 'WhatsApp e Status', 'Designer']],
    ['Revisão', ['Revisor']],
  ],
};

/** Roda a equipe inteira e devolve um relatório único (o que o painel mostra). */
export function rodarEquipe(entrada, agentes = AGENTES) {
  const d = prepararDados(entrada);
  const bus = new Barramento(d).rodar(agentes);
  return montarRelatorio(d, bus, agentes);
}
export function montarRelatorio(d, bus, agentes = AGENTES) {
  const achados = bus.achados().sort((a, b) => pesoAchado(b) - pesoAchado(a));
  return {
    geradoEm: d.agora.toISOString(),
    periodo: { de: d.interacoes[0]?.createdAt || null, ate: d.interacoes.at(-1)?.createdAt || null, noites: new Set(d.interacoes.map((m) => noite(m.createdAt))).size },
    agentes: agentes.map((a) => ({ id: a.id, nome: a.nome, time: a.time, missao: a.missao, objetivos: a.objetivos, le: a.le, ...resumoRel(bus.ler(a.id)) })),
    relatorios: bus.relatorios,
    achados,
    recados: bus.recados,
    brain: EQUIPE_BRAIN,
  };
}
function resumoRel(r) { return r ? { ok: r.ok, ms: r.ms, resumo: r.resumo || r.erro || '', nAchados: (r.achados || []).length } : { ok: false }; }
