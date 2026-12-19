/* Bateria de cenários do laboratório. Cada cenário é uma conversa simulada com o robô.
   `ia` = o JSON que a IA (Gemini) devolveria naquele turno: simulamos uma IA que entende certo,
   para testar se o RESTO do robô (carrinho, totais, fluxo, pedido do site, pausas) faz a coisa certa.
   `checar(c)` devolve '' se passou, ou o texto da falha. Nomes, endereços e telefones são inventados. */

const CAB = /🟠 \*KI DELÍCIA\*\n━+\n|\n━+\n🧡 \*Sabor que conquista!\*/g;
export const limpo = (r) => String(r || '').replace(CAB, '').trim();
const ult = (c) => c.turnos[c.turnos.length - 1];
const reais = (s) => Number(String(s).replace(/\./g, '').replace(',', '.'));
export function totalDaResposta(r) { const m = [...String(r).matchAll(/(?<![a-z])total[^\n]*?R\$\s*([\d.]+,\d\d)/gi)]; return m.length ? reais(m[m.length - 1][1]) : null; }
const pedidoCriado = (c) => c.pedidosCriados.find((p) => p.metodo === 'POST' && /\/orders$/.test(p.caminho));
const combos = (c) => c.pedidosCriados.filter((p) => /combos$/.test(p.caminho)).flatMap((p) => p.corpo.combos || []);
const algum = (c, re) => c.turnos.some((t) => re.test(limpo(t.robo)));

const PIZZA = (sabor, tam = 'Grande', q = 1, extra = {}) => ({ produto: sabor, variante: tam, quantidade: q, ...extra });
const ADD = (...itens) => ({ acao: 'adicionar_produto', texto: '', itens });
const CONV = (texto) => ({ acao: 'conversar', texto });

/* Passos comuns: chegar ao ponto de "o que vai querer" e fechar um pedido de entrega. */
const INICIO = [['oi'], ['quero pedir por aqui', { ia: CONV('Claro! O que vai querer hoje?') }]];
const FECHAR_ENTREGA = [['só isso'], ['entrega'], ['Maria Teste'], ['Rua das Flores 100, Centro'], ['33 99999-0001']];

export function pedidoSiteTexto({ codigo = 'BR-123456', casa = '779', total = '90,00', nome = 'Ana Simulada', pagamento = 'Dinheiro 90 (valor recebido 100, troco 10)' } = {}) {
  return `🔗 Ki-Delícia Hambúrguer & Pizzas - Informações Peça … | 👋 Venho de https://ki-delicia-17.ola.click?utm_source=bot&utm_campaign=std&utm_medium=wa_ext&utm_content=summary
${codigo}
🗓️ 18/12/2026 ⏰ 20:14

Tipo de serviço: Delivery

Nome: ${nome}
Telefone: 55 33999990002
Endereço: Rua Simulada  #${casa} - Perto da praça

📝 Produtos
X1 Pizza 2 Sabores  R$ 58,00
    1 Unidade(s)  R$ 0,00
    +1 Media 6 fatias R$ 50,00
    +1 Meia Calabresa
    +1 Meia Frango Com Mussarela R$ 5,00
    +1 Sem Borda
    +1 Maionese de alho R$ 3,00
X1 X-Bacon  R$ 29,00
    1 Unidade(s)  R$ 20,00
    +1 CHEDDAR R$ 3,00

Subtotal: R$ 87,00
Delivery: R$ 3,00
Total: R$ ${total}

💲 Pagamento
Estado do pagamento: Não pago
Total a pagar: R$ ${total}
${pagamento}


👆 Por favor, envie-nos esta mensagem agora. Assim que recebermos estaremos atendendo…`;
}

export const CENARIOS = [
  /* ---------------- pedidos ---------------- */
  { grupo: 'Pedidos', nome: 'Pedido completo: pizza + Coca 2L, entrega, Pix', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de calabresa e uma coca 2 litros', { ia: ADD(PIZZA('Pizza Calabresa'), { produto: 'Coca-Cola 2LTs', quantidade: 1 }) }], ...FECHAR_ENTREGA, ['pix'], ['pode confirmar']],
    checar(c) {
      const p = pedidoCriado(c); if (!p) return 'O pedido não foi criado no sistema depois do "pode confirmar".';
      if (combos(c).length !== 2) return `Foram enviados ${combos(c).length} itens para a OlaClick; o cliente pediu 2.`;
      const tot = totalDaResposta(ult(c).robo); if (tot !== 81) return `Total final mostrado ao cliente: ${tot}; o certo é R$ 81,00 (60 + 18 + 3 de entrega).`;
      return '';
    } },
  { grupo: 'Pedidos', nome: 'Número do pedido que o cliente recebe', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ...FECHAR_ENTREGA, ['pix'], ['confirmo']],
    checar(c) {
      const m = limpo(ult(c).robo).match(/Número do pedido: \*([^*]+)\*/); if (!m) return 'A confirmação não mostrou número do pedido.';
      return /^\d{1,5}$/.test(m[1]) ? '' : `O cliente recebeu "${m[1]}" como número do pedido. A OlaClick manda o número curto em "daily_id", mas o robô procura "daily_number" (que não existe) e cai no código interno. Nos dados reais: os clientes recebem códigos como "a37c6cdb-ccd5-…".`;
    },
    correcao: 'Usar daily_id (o número que a cozinha vê) antes de daily_number/id. Patch pronto em laboratorio/correcoes-robo.patch.' },
  { grupo: 'Pedidos', nome: 'Retirada no balcão, dinheiro com troco', gravidade: 'alta',
    passos: [...INICIO, ['quero um x-tudo', { ia: ADD({ produto: 'X-Tudo', quantidade: 1 }) }], ['só isso'], ['vou buscar'], ['João Teste'], ['33 98888-0001'], ['dinheiro'], ['troco pra 50'], ['pode confirmar']],
    checar(c) {
      if (!pedidoCriado(c)) return 'Pedido não foi criado.';
      if (pedidoCriado(c).corpo.service_type !== 'TAKEAWAY') return `Tipo de serviço enviado: ${pedidoCriado(c).corpo.service_type}; o cliente disse que vai buscar.`;
      if (!/troco/i.test(pedidoCriado(c).corpo.comment || '') && !c.turnos.some((t) => /troco[^\n]*R\$\s*25/i.test(t.robo))) return 'O troco (R$ 25) não aparece nem no pedido nem para o cliente.';
      return '';
    } },
  { grupo: 'Pedidos', nome: 'Três pizzas iguais numa mensagem', gravidade: 'media',
    passos: [...INICIO, ['3 pizzas grandes de 4 queijos', { ia: ADD(PIZZA('Pizza 4 Queijos', 'Grande', 3)) }]],
    checar(c) { const tot = (ult(c).estado?.itens || []).reduce((a, i) => a + i.precoUnitario * i.quantidade, 0); return tot === 180 ? '' : `Carrinho somou R$ ${tot}; o certo é R$ 180 (3 × 60).`; } },
  { grupo: 'Pedidos', nome: 'Produto que não existe (pizza de sushi)', gravidade: 'media',
    passos: [...INICIO, ['tem pizza de sushi?', { ia: ADD(PIZZA('Pizza de Sushi')) }]],
    checar(c) { const t = ult(c); if ((t.estado?.itens || []).length) return 'Um produto que não existe entrou no carrinho.'; return limpo(t.robo) ? '' : 'O robô ficou calado.'; } },
  { grupo: 'Pedidos', nome: 'Avisou "adicionei" só do último item', gravidade: 'baixa',
    passos: [...INICIO, ['uma pizza grande de calabresa e uma coca 2 litros', { ia: ADD(PIZZA('Pizza Calabresa'), { produto: 'Coca-Cola 2LTs', quantidade: 1 }) }]],
    checar(c) { const r = limpo(ult(c).robo); const linha = r.split('\n')[0]; return /Calabresa/.test(linha) ? '' : `A primeira linha diz "${linha}", mas o cliente pediu dois itens. A lista abaixo está certa; só a frase de confirmação fala de um item.`; },
    correcao: 'Quando forem vários itens, a primeira linha pode dizer "Adicionei 2 itens ao seu pedido!".' },
  { grupo: 'Pedidos', nome: 'Molho que o cliente não pediu na pizza', gravidade: 'baixa',
    passos: [...INICIO, ['uma pizza média de bacon', { ia: ADD(PIZZA('Bacon', 'Média')) }]],
    checar(c) { return /Não gosto de molho/i.test(limpo(ult(c).robo)) ? 'O carrinho mostra "Não gosto de molho" sem o cliente ter dito isso (o robô escolhe a opção grátis da categoria obrigatória). Fica estranho para o cliente e perde a venda da maionese de alho (R$ 3), que aparece em vários pedidos do site.' : ''; },
    correcao: 'Esconder "Não gosto de molho" na lista mostrada ao cliente e perguntar uma vez: "Quer molho? Catchup e maionese são grátis; alho ou churrasco +R$ 3."' },

  /* ---------------- pizza de dois sabores e bebidas ---------------- */
  { grupo: 'Dois sabores', nome: 'Pizza meio calabresa, meio frango com catupiry', gravidade: 'alta',
    passos: [...INICIO, ['quero uma pizza grande meio calabresa meio frango com catupiry', { ia: ADD({ produto: 'Pizza 2 Sabores', variante: 'Grande', sabor2: 'Calabresa e Frango com Catupiry', quantidade: 1 }) }]],
    checar(c) { const r = limpo(ult(c).robo); const it = ult(c).estado?.itens || []; if (!it.length) return `Nada entrou no carrinho. Resposta: "${r.slice(0, 160)}"`; return /calabresa/i.test(JSON.stringify(it)) && /catupiry/i.test(JSON.stringify(it)) ? '' : `Os dois sabores não ficaram no item: ${JSON.stringify(it.map((i) => [i.nome, (i.modificadores || []).map((m) => m.name)]))}`; } },
  { grupo: 'Bebidas', nome: 'Só bebidas: 2 Guaraná 2L e 1 Heineken', gravidade: 'media',
    passos: [...INICIO, ['2 guaraná 2 litros e uma heineken', { ia: ADD({ produto: 'Guarana 2LTs', quantidade: 2 }, { produto: 'HEINEK 330ml', quantidade: 1 }) }]],
    checar(c) { const tot = (ult(c).estado?.itens || []).reduce((a, i) => a + i.precoUnitario * i.quantidade, 0); return tot === 44 ? '' : `Carrinho somou R$ ${tot}; o certo é R$ 44 (2 × 16 + 12).`; } },
  { grupo: 'Bebidas', nome: 'Coca Zero 2L (bebida fixa fora do cardápio)', gravidade: 'baixa',
    passos: [...INICIO, ['uma coca zero 2 litros', { ia: ADD({ produto: 'Coca-Cola Zero', variante: '2 litros', quantidade: 1 }) }]],
    checar(c) { const it = ult(c).estado?.itens || []; return it.length === 1 && it[0].precoUnitario === 18 ? '' : `Carrinho: ${JSON.stringify(it.map((i) => [i.nome, i.precoUnitario]))}`; } },
  { grupo: 'Bebidas', nome: 'Suco: escolher sabor', gravidade: 'baixa',
    passos: [...INICIO, ['um suco de 1 litro', { ia: ADD({ produto: 'Suco 1litro', quantidade: 1 }) }], ['maracujá']],
    checar(c) { const it = ult(c).estado?.itens || []; return it.some((i) => /maracuj/i.test(JSON.stringify(i))) ? '' : `O sabor não ficou anotado. Última resposta: "${limpo(ult(c).robo).slice(0, 160)}"`; } },

  { grupo: 'Dois sabores', nome: 'Meia a meia escrito pelo cliente, IA sem entender', gravidade: 'media',
    passos: [...INICIO, ['meia calabresa e meia bacon grande', { ia: CONV('') }]],
    checar(c) { const it = ult(c).estado?.itens || []; const ag = ult(c).estado?.aguardando; if (!it.length && !ag) return `Nada anotado e nenhuma pergunta de continuação. Resposta: "${limpo(ult(c).robo).slice(0, 140)}"`; return ''; } },
  { grupo: 'Bebidas', nome: '"uma coca 2 litros" na tela de resumo', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ...FECHAR_ENTREGA, ['pix'], ['coloca uma coca 2 litros também', { ia: ADD({ produto: 'Coca-Cola 2LTs', quantidade: 1 }) }]],
    checar(c) { const it = (ult(c).estado?.itens || []).find((i) => /coca/i.test(i.nome)); if (!it) return 'A Coca não entrou.'; return it.quantidade === 1 ? '' : `O cliente pediu "uma coca 2 litros" e o robô anotou ${it.quantidade} Cocas (leu o "2" de "2 litros" como quantidade). O total mostrado ficou R$ ${totalDaResposta(ult(c).robo)}; o certo é R$ 81.`; },
    correcao: 'Na leitura de quantidade, a exceção de "2 litros" precisa olhar o texto depois do número, não só o número. Patch pronto.' },
  { grupo: 'Bebidas', nome: '"2 cocas 2l" continua sendo 2', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ...FECHAR_ENTREGA, ['pix'], ['coloca 2 cocas 2l', { ia: ADD({ produto: 'Coca-Cola 2LTs', quantidade: 2 }) }]],
    checar(c) { const it = (ult(c).estado?.itens || []).find((i) => /coca/i.test(i.nome)); return it?.quantidade === 2 ? '' : `Anotou ${it?.quantidade ?? 0} Coca(s); o cliente pediu 2.`; } },
  { grupo: 'Pedido do site', nome: 'Pedido do site no modelo antigo (PE-…)', gravidade: 'baixa',
    passos: [[pedidoSiteTexto({ codigo: 'Código do pedido: PE-AB12CD' })]],
    checar(c) { return /PE-AB12CD/.test(limpo(ult(c).robo)) ? '' : `Não mostrou o código PE-AB12CD: "${limpo(ult(c).robo).slice(0, 160)}"`; } },
  { grupo: 'Mensagens confusas', nome: 'Manda só o endereço quando pedem o nome', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['só isso'], ['entrega'], ['Rua das Flores 100, Centro', { ia: { acao: 'informar_endereco', endereco: 'Rua das Flores 100, Centro' } }]],
    checar(c) { const e = ult(c).estado || {}; return /rua/i.test(e.nome || '') ? `O endereço foi gravado como nome ("${e.nome}").` : ''; } },
  /* ---------------- mudanças no pedido ---------------- */
  { grupo: 'Mudança de pedido', nome: 'Tirar um item do carrinho', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de bacon e uma coca 2 litros', { ia: ADD(PIZZA('Bacon'), { produto: 'Coca-Cola 2LTs', quantidade: 1 }) }], ['tira a coca', { ia: { acao: 'remover_produto', produto: 'Coca-Cola 2LTs' } }]],
    checar(c) { const it = ult(c).estado?.itens || []; return it.length === 1 && /bacon/i.test(it[0].nome) ? '' : `Depois de "tira a coca" o carrinho ficou: ${JSON.stringify(it.map((i) => i.nome))}`; } },
  { grupo: 'Mudança de pedido', nome: 'Trocar o endereço já informado', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ...FECHAR_ENTREGA, ['na verdade o endereço é Rua Nova 200, Centro', { ia: { acao: 'informar_endereco', endereco: 'Rua Nova 200, Centro' } }]],
    checar(c) { return /Rua Nova 200/.test(ult(c).estado?.endereco || '') ? '' : `Endereço ficou "${ult(c).estado?.endereco}"; o cliente corrigiu para Rua Nova 200.`; } },
  { grupo: 'Mudança de pedido', nome: 'Adicionar item depois do resumo', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ...FECHAR_ENTREGA, ['pix'], ['coloca uma coca 2 litros também', { ia: ADD({ produto: 'Coca-Cola 2LTs', quantidade: 1 }) }]],
    checar(c) { const it = ult(c).estado?.itens || []; if (it.length !== 2) return `Carrinho com ${it.length} item(ns) depois de pedir a Coca.`; const tot = totalDaResposta(ult(c).robo); return tot === null || tot === 81 ? '' : `Total mostrado ${tot}; o certo é R$ 81 (60 + 18 + 3).`; } },
  { grupo: 'Mudança de pedido', nome: 'Cancelar no meio', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['desisti, cancela', { ia: { acao: 'cancelar' } }]],
    checar(c) { return pedidoCriado(c) ? 'Um pedido foi criado mesmo com o cliente cancelando.' : (ult(c).estado?.itens || []).length ? 'O carrinho continuou cheio depois de cancelar.' : ''; } },

  /* ---------------- perguntas ---------------- */
  { grupo: 'Perguntas', nome: 'Chave Pix no meio da coleta de dados', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['só isso'], ['entrega'], ['qual a chave pix?', { ia: CONV('A chave Pix é o CNPJ 46719012000171.') }]],
    checar(c) { const r = limpo(ult(c).robo); return /46719012000171|chave/i.test(r) ? '' : `Cliente pediu a chave Pix e o robô respondeu: "${r.slice(0, 160)}"`; } },
  { grupo: 'Perguntas', nome: 'Resposta fora de hora na etapa do telefone', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['só isso'], ['entrega'], ['Maria Teste'], ['Rua das Flores 100, Centro'], ['vai demorar muito?', { ia: CONV('Hoje está levando uns 40 minutos.') }]],
    checar(c) { const [a, b] = c.turnos.slice(-2).map((t) => limpo(t.robo)); return a === b ? `O cliente perguntou "vai demorar muito?" e o robô repetiu, palavra por palavra, a pergunta do telefone ("${a.slice(0, 80)}"). É o mesmo laço que o Vigilante achou nas conversas reais.` : ''; },
    correcao: 'Na etapa de dados, se a mensagem não for o dado pedido, responder a pergunta (IA) e só depois lembrar o que falta: "…e me passa o telefone com DDD, por favor."' },
  { grupo: 'Perguntas', nome: 'Pergunta de preço antes de pedir', gravidade: 'baixa',
    passos: [...INICIO, ['quanto é a pizza grande?', { ia: CONV('As pizzas grandes saem de R$ 60 a R$ 70.') }]],
    checar(c) { return /R\$/.test(ult(c).robo) ? '' : 'Não informou preço.'; } },

  /* ---------------- pedidos do site ---------------- */
  { grupo: 'Pedido do site', nome: 'Pedido do site reconhecido', gravidade: 'alta',
    passos: [[pedidoSiteTexto()]],
    checar(c) { const r = limpo(ult(c).robo); if (!/Identificamos o seu pedido/.test(r)) return `Não reconheceu o pedido do site. Resposta: "${r.slice(0, 120)}"`; if (pedidoCriado(c)) return 'Criou um pedido NOVO na OlaClick para um pedido que já veio do site (duplicado).'; return /R\$\s*90,00/.test(r) ? '' : 'O total do site (R$ 90,00) não apareceu na resposta.'; } },
  { grupo: 'Pedido do site', nome: 'Número do pedido do site', gravidade: 'media',
    passos: [[pedidoSiteTexto({ codigo: 'BR-482913', casa: '779' })]],
    checar(c) { const m = limpo(ult(c).robo).match(/\*Pedido:\* #?(\S+)/); if (!m) return ''; return m[1] === '779' ? 'O robô disse "Pedido: #779", mas 779 é o número da CASA no endereço. O código do pedido é BR-482913. Nos dados reais isso aconteceu em 70 de 71 pedidos do site.' : m[1] === 'BR-482913' ? '' : `Mostrou "Pedido: #${m[1]}".`; },
    correcao: 'Reconhecer o código novo da OlaClick (linha "BR-123456") além do antigo "PE-…". Patch pronto.' },
  { grupo: 'Pedido do site', nome: 'Cliente manda "oi" depois do pedido do site', gravidade: 'media',
    passos: [[pedidoSiteTexto()], ['oi']],
    checar(c) { return /Seja bem-vindo/i.test(limpo(ult(c).robo)) ? 'Depois do pedido do site o robô mandou a mensagem de boas-vindas com o link do site de novo.' : ''; } },
  { grupo: 'Pedido do site', nome: 'Adicionar uma Coca ao pedido do site', gravidade: 'alta',
    passos: [[pedidoSiteTexto()], ['quero adicionar uma coca 2 litros', { ia: ADD({ produto: 'Coca-Cola 2LTs', quantidade: 1 }) }], ['só isso'], ['pix'], ['pode incluir']],
    checar(c) {
      if (c.pedidosCriados.some((p) => p.metodo === 'POST' && /\/orders$/.test(p.caminho)) && !c.turnos.some((t) => /Inclusão confirmada/.test(t.robo))) return 'Criou um pedido separado em vez de adicionar ao pedido do site.';
      const tudo = c.turnos.map((t) => limpo(t.robo)).join('\n');
      const tots = [...tudo.matchAll(/total geral[^\n]*?R\$\s*([\d.]+,\d\d)/gi)].map((m) => reais(m[1]));
      if (tots.length && tots.some((t) => t !== 108)) return `Total geral mostrado: ${tots.join(', ')}; o certo é R$ 108 (90 do site + 18).`;
      return '';
    } },
  { grupo: 'Pedido do site', nome: 'Pedido do site chegando com a equipe atendendo', gravidade: 'baixa',
    passos: [['Boa noite! Já vamos te atender', { equipe: true }], [pedidoSiteTexto()]],
    checar(c) { return ult(c).silencioso ? '' : 'O robô respondeu enquanto a equipe estava atendendo.'; } },

  /* ---------------- comprovantes e mídias ---------------- */
  { grupo: 'Comprovantes', nome: 'Foto do comprovante depois do Pix', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ...FECHAR_ENTREGA, ['pix'], ['pode confirmar'], ['', { extra: { image: 'https://simulado/comprovante.jpg' } }]],
    checar(c) { const r = limpo(ult(c).robo); if (!r && !ult(c).silencioso) return 'Ficou calado com o comprovante.'; return /seus dados|ainda não tenho os produtos/i.test(r) ? `Resposta errada ao comprovante: "${r.slice(0, 120)}"` : ''; } },
  { grupo: 'Comprovantes', nome: 'Comprovante em PDF sem pedido em andamento', gravidade: 'media',
    passos: [['oi'], ['[Mensagem recebida]', { ia: CONV('Recebi! Já vou passar para a equipe conferir.') }]],
    checar(c) { const r = limpo(ult(c).robo); return /ainda não tenho os produtos|Seus dados/i.test(r) ? `Para um arquivo/comprovante o robô respondeu: "${r.slice(0, 140)}" (igual ao caso real do PDF).` : ''; } },
  { grupo: 'Comprovantes', nome: 'Áudio do cliente', gravidade: 'media',
    passos: [['oi'], ['', { extra: { audio: 'https://simulado/audio.ogg' } }]],
    checar(c) { const r = limpo(ult(c).robo); return r || ult(c).silencioso ? '' : 'Ficou calado com o áudio.'; } },

  /* ---------------- mensagens confusas e incompletas ---------------- */
  { grupo: 'Mensagens confusas', nome: 'Só "kkkk" e emoji', gravidade: 'baixa',
    passos: [['oi'], ['kkkkk 😂', { ia: CONV('😄 Posso te ajudar com o pedido?') }]],
    checar(c) { return limpo(ult(c).robo) ? '' : 'Ficou calado.'; } },
  { grupo: 'Mensagens confusas', nome: 'Erros de digitação', gravidade: 'media',
    passos: [...INICIO, ['qero uma piza grnd d calabreza', { ia: ADD(PIZZA('Pizza Calabresa')) }]],
    checar(c) { return (ult(c).estado?.itens || []).length === 1 ? '' : 'Não anotou a pizza.'; } },
  { grupo: 'Mensagens confusas', nome: 'Nome e endereço juntos numa mensagem', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['só isso'], ['entrega'], ['Maria Teste, Rua das Flores 100, Centro', { ia: { acao: 'informar_nome', nome: 'Maria Teste', endereco: 'Rua das Flores 100, Centro' } }]],
    checar(c) { const e = ult(c).estado || {}; if (/rua/i.test(e.nome || '')) return `O nome ficou gravado como "${e.nome}" (endereço no lugar do nome), como no caso real.`; if (/endereço completo/i.test(ult(c).robo)) return 'O cliente já mandou o endereço junto com o nome e o robô pediu o endereço de novo.'; return ''; } },
  { grupo: 'Conversas incompletas', nome: 'Cliente some e volta com "oi"', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['oi']],
    checar(c) { const r = limpo(ult(c).robo); if ((ult(c).estado?.itens || []).length !== 1) return 'O carrinho se perdeu quando o cliente mandou "oi" de novo.'; return /Seja bem-vindo/.test(r) && !/Bacon/.test(r) ? 'Mandou boas-vindas de novo sem lembrar que já tem uma pizza no carrinho.' : ''; } },

  /* ---------------- atendente, equipe, entrega ---------------- */
  { grupo: 'Atendente', nome: 'Cliente pede atendente', gravidade: 'alta',
    passos: [['oi'], ['quero falar com um atendente'], ['alô?']],
    checar(c) { const t = c.turnos[1]; if (!t.estado?.atendimentoHumano) return `Não passou para atendimento humano. Resposta: "${limpo(t.robo).slice(0, 120)}" (nas conversas reais, "Passe para um atendente" recebeu "sou o atendente virtual").`; if (!c.alertas.length) return 'Passou para a equipe mas ninguém foi avisado no celular.'; return ult(c).silencioso ? '' : 'Depois de chamar a equipe o robô continuou respondendo por cima.'; },
    correcao: 'Reconhecer o pedido de atendente antes da IA, avisar no celular e deixar o robô quieto para esse cliente por alguns minutos. Patch pronto.' },
  { grupo: 'Atendente', nome: 'Equipe respondeu: robô fica quieto', gravidade: 'alta',
    passos: [['oi'], ['Oi, aqui é a Ju da KiDelícia', { equipe: true }], ['quero uma pizza']],
    checar(c) { return ult(c).silencioso ? '' : `O robô respondeu por cima da equipe: "${limpo(ult(c).robo).slice(0, 100)}"`; } },
  { grupo: 'Entrega', nome: 'Mora na roça', gravidade: 'media',
    passos: [...INICIO, ['eu moro na roça, entrega lá?', { ia: { acao: 'conversar', texto: 'Poderia mandar a localização?' } }]],
    checar(c) { return /localiza/i.test(ult(c).robo) ? '' : 'Não pediu a localização.'; } },
  { grupo: 'Entrega', nome: 'Manda a localização do GPS', gravidade: 'media',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['só isso'], ['entrega'], ['Maria Teste'], ['', { extra: { latitude: -18.85, longitude: -41.94 } }]],
    checar(c) { const e = ult(c).estado || {}; return e.endereco || /localiza/i.test(ult(c).robo) ? '' : `Recebeu a localização e não guardou como endereço. Resposta: "${limpo(ult(c).robo).slice(0, 120)}"`; } },
  { grupo: 'Imprevistos', nome: 'Reclamação: pizza chegou fria', gravidade: 'alta',
    passos: [['minha pizza chegou fria', { ia: { acao: 'reclamacao', texto: 'Poxa, sinto muito! Vou chamar a equipe agora.' } }]],
    checar(c) { const t = ult(c); if (!limpo(t.robo)) return 'Ficou calado com a reclamação.'; return c.alertas.length || t.estado?.atendimentoHumano ? '' : 'A reclamação não gerou alerta para o dono nem passou para atendimento humano.'; } },

  /* ---------------- erros da IA ---------------- */
  { grupo: 'Erros', nome: 'IA fora do ar', gravidade: 'alta',
    passos: [...INICIO.slice(0, 1), ['quero uma pizza grande de bacon', { iaFalha: true }]],
    checar(c) { const t = ult(c); if (t.erro) return 'O robô quebrou: ' + t.erro.slice(0, 120); return limpo(t.robo) ? '' : 'Com a IA fora do ar o cliente ficou sem resposta nenhuma.'; } },
  { grupo: 'Erros', nome: 'IA devolve texto que não é JSON', gravidade: 'media',
    passos: [...INICIO.slice(0, 1), ['qual o sabor mais pedido?', { ia: 'A mais pedida é a Calabresa!' }]],
    checar(c) { const r = limpo(ult(c).robo); return /Calabresa/.test(r) ? '' : `Resposta: "${r.slice(0, 120)}"`; } },
  { grupo: 'Erros', nome: 'IA manda "adicionar" sem itens', gravidade: 'media',
    passos: [...INICIO, ['quero pizza', { ia: { acao: 'adicionar_produto', texto: 'Anotei!', itens: [] } }]],
    checar(c) { const r = limpo(ult(c).robo); return /anotei/i.test(r) && !(ult(c).estado?.itens || []).length ? 'Disse "Anotei!" com o carrinho vazio.' : ''; } },
  { grupo: 'Erros', nome: 'IA inventa preço errado no texto', gravidade: 'alta',
    passos: [...INICIO, ['uma pizza grande de bacon', { ia: { ...ADD(PIZZA('Bacon')), texto: 'Anotado! Fica R$ 45,00.' } }]],
    checar(c) { const r = limpo(ult(c).robo); return /45,00/.test(r) ? 'O texto da IA com preço errado (R$ 45) chegou ao cliente.' : ''; } },

  /* ---------------- conversa longa ---------------- */
  { grupo: 'Conversa longa', nome: '20 mensagens com idas e vindas', gravidade: 'media',
    passos: [...INICIO,
      ['uma pizza grande de bacon', { ia: ADD(PIZZA('Bacon')) }], ['tem borda?', { ia: CONV('Tem cheddar, catupiry e chocolate.') }],
      ['mais uma média de 4 queijos', { ia: ADD(PIZZA('Pizza 4 Queijos', 'Média')) }], ['e uma coca 2l', { ia: ADD({ produto: 'Coca-Cola 2LTs', quantidade: 1 }) }],
      ['tira a de 4 queijos', { ia: { acao: 'remover_produto', produto: 'Pizza 4 Queijos' } }], ['quanto deu?', { ia: CONV('') }],
      ['coloca 2 guaraná', { ia: ADD({ produto: 'Guarana 2LTs', quantidade: 2 }) }], ['só isso'], ['entrega'], ['Maria Teste'], ['Rua das Flores 100, Centro'], ['33 99999-0001'], ['cartão'], ['pode confirmar']],
    checar(c) {
      if (c.turnos.some((t) => t.erro)) return 'Quebrou no meio da conversa.';
      if (!pedidoCriado(c)) return 'Não chegou a criar o pedido.';
      const tot = totalDaResposta(ult(c).robo); return tot === 113 ? '' : `Total final ${tot}; o certo é R$ 113 (60 + 18 + 2 × 16 + 3).`;
    } },
];

/* Verificações que valem para qualquer turno de qualquer cenário. */
export function checarTurnos(c) {
  const f = [];
  for (const t of c.turnos) {
    if (t.erro) f.push(`Turno ${t.n}: o robô quebrou (${t.erro.split('\n')[0].slice(0, 120)})`);
    if (/undefined|NaN|\[object/.test(t.robo)) f.push(`Turno ${t.n}: texto com defeito ("undefined"/"NaN") na resposta.`);
    const fora = t.rede.filter((r) => !['public-api.olaclick.app', 'generativelanguage.googleapis.com', 'ki-delicia-17.ola.click', 'ntfy.sh', 'api.telegram.org'].includes(r.host));
    if (fora.length) f.push(`Turno ${t.n}: tentou falar com ${fora.map((r) => r.host).join(', ')} (bloqueado no laboratório).`);
  }
  return f;
}
