"""Aplica as correções achadas no laboratório a uma CÓPIA do worker do robô.
Uso: python3 corrigir-robo.py <worker-original.js> <saida.js>
Cada correção confere que o trecho original existe uma única vez; se não existir, para sem gerar nada."""
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()

def troca(nome, velho, novo):
    global s
    n = s.count(velho)
    if n != 1:
        sys.exit(f'[{nome}] trecho encontrado {n} vezes; nada foi gerado.')
    s = s.replace(velho, novo)
    print('ok', nome)

# 1) Número do pedido do WhatsApp: a OlaClick manda "daily_id" (não "daily_number").
troca('numero-pedido-whatsapp',
 'estado.numeroPedido = confirmado?.daily_number || pedido?.daily_number || pedido.id;',
 'estado.numeroPedido = confirmado?.daily_id || confirmado?.daily_number || pedido?.daily_id || pedido?.daily_number || pedido.id;')
troca('numero-pedido-whatsapp-2',
 'estado.numeroPedido = pedido?.daily_number || pedido?.public_id || pedido.id;',
 'estado.numeroPedido = pedido?.daily_id || pedido?.daily_number || pedido?.public_id || pedido.id;')

# 2) Código do pedido do site: o modelo novo da OlaClick traz uma linha "BR-123456" (antes era "PE-...").
#    Sem isso o robô pegava o "#779" do número da casa no endereço.
troca('codigo-pedido-site',
 'const matchPE = texto.match(/\\b(PE-[A-Z0-9-]{3,20})\\b/i);',
 'const matchPE = texto.match(/\\b(PE-[A-Z0-9-]{3,20})\\b/i) || texto.match(/^\\s*([A-Z]{2}-\\d{4,12})\\s*$/m);')

# 3) "uma coca 2 litros" virava 2 Cocas: a exceção de "2 litros" olhava só o "2".
troca('quantidade-2-litros',
 "    !/^(2\\s*litros|350|500|400|250|210|330|4\\s+queijos|2\\s+sabores|6\\s+fatias|8\\s+fatias|4\\s+fatias|1\\s+5\\s+litro)/.test(mNum[0].trim())",
 "    !/^(2\\s*(?:l|lt|lts|litros?)\\b|350|500|400|250|210|330|4\\s+queijos|2\\s+sabores|6\\s+fatias|8\\s+fatias|4\\s+fatias|1\\s+5\\s+litro|1\\s*(?:l|litro)\\b)/.test(segNorm.slice(mNum.index).trim())")

# 4) Cliente pede atendente: hoje não existe esse caminho (a IA responde "sou o atendente virtual").
#    Passa para a equipe, avisa no celular (ntfy) e silencia o robô só para esse cliente por alguns minutos.
troca('pedido-de-atendente',
 '      /* 1. IDENTIFICAÇÃO AUTOMÁTICA DE PEDIDOS CAÍDOS DO SITE */',
 '''      /* 0.3. CLIENTE PEDIU ATENDENTE (correção do laboratório) */
      if (
        texto.length <= 140 &&
        /\\b(atendente|atendimento humano|falar com (alguem|uma pessoa|um humano|humano|o dono|a dona|gente)|pessoa de verdade|passa(r)? pra (alguem|um atendente))\\b/.test(texto)
      ) {
        const minsH = Math.max(5, Math.min(60, Number(RUNTIME_CONFIG.minutosPausaEquipe || 20)));
        estado.atendimentoHumano = true;
        estado.motivoHumano = "pedido_cliente";
        estado.pausadoEquipeAte = Date.now() + minsH * 60000;
        estado.aguardando = null;
        await salvarEstado(kv, chave, estado);
        telemetriaOut.acaoExecutada = "pediu_atendente";
        return out({ reply: formatarMensagem(`Claro! Já chamei alguém da nossa equipe para falar com você. 🙏\\nSe ninguém responder em ${minsH} minutos, eu continuo te atendendo por aqui.`) });
      }

      /* 1. IDENTIFICAÇÃO AUTOMÁTICA DE PEDIDOS CAÍDOS DO SITE */''')
troca('alerta-pedido-de-atendente',
 '    // 1) Reclamação começou\n',
 '''    // 0) Cliente pediu atendente (correção do laboratório)
    if (depois?.motivoHumano === "pedido_cliente" && antes?.motivoHumano !== "pedido_cliente") {
        alertas.push({
            tipo: "pediu_atendente",
            titulo: `🙋 PEDIU ATENDENTE — ${nome}`,
            mensagem: `${linhaCliente(ctx)}\\n💬 "${cortar(ctx.mensagem)}"\\n\\nO robô ficou quieto para esse cliente. Entre na conversa!`,
            prioridade: 4,
            tags: ["raising_hand"],
            linkClique: zap || undefined,
            acoes: acoesZap,
        });
    }
    // 1) Reclamação começou
''')

# 5) Nome e endereço na mesma mensagem: separar em vez de gravar tudo como nome.
troca('nome-e-endereco-juntos',
 '''        if (!parecePedidoOuComando && nomeCand.length >= 2 && nomeCand.length <= 60 && !/\\d{4,}/.test(nomeCand)) {
          estado.nome = nomeCand;''',
 '''        const ENDERECO_RE = /\\b(rua|r\\.|av|avenida|travessa|tv|alameda|rodovia|estrada|bairro|n[º°o]|numero|casa|apto|apartamento)\\b/i;
        const partesNome = nomeCand.split(/\\s*[,;\\n]\\s*|\\s+-\\s+/);
        if (partesNome.length > 1 && ENDERECO_RE.test(partesNome.slice(1).join(" ")) && !ENDERECO_RE.test(partesNome[0])) {
          estado.nome = partesNome[0].trim();
          if (estado.servico === "DELIVERY" && !estado.endereco) estado.endereco = partesNome.slice(1).join(", ").trim();
          await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);
          const prox = avancarFluxoFinalizacao(estado);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(prox) });
        }
        if (ENDERECO_RE.test(partesNome[0]) && /\\d/.test(nomeCand)) {
          if (estado.servico === "DELIVERY" && !estado.endereco) estado.endereco = nomeCand;
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem("Anotei o endereço! E qual é o *nome* de quem vai receber?") });
        }
        if (!parecePedidoOuComando && nomeCand.length >= 2 && nomeCand.length <= 60 && !/\\d{4,}/.test(nomeCand)) {
          estado.nome = nomeCand;''')

open(dst, 'w', encoding='utf-8').write(s)
print('gerado', dst)
