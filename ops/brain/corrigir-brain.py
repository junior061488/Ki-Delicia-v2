#!/usr/bin/env python3
"""Correção do Brain (uso: corrigir-brain.py <worker.js> <saida.js>).
Erro achado: a sincronização de hora em hora regrava pedidos/<dia> para TODOS os dias que vêm da OlaClick.
A OlaClick só devolve os últimos 300 pedidos, então o dia mais antigo vem cortado e a cada hora o Brain
troca o total certo daquele dia por um total menor (o histórico de vendas vai encolhendo).
Correção: com 300 pedidos, o dia mais antigo só é gravado se ainda não existir, e marcado como parcial.
Também passa a apontar o link do painel para o painel novo."""
import sys
s = open(sys.argv[1], encoding='utf-8').read(); res = []
def troca(n, a, b):
    global s; k = s.count(a); res.append((n, 'ok' if k == 1 else f'FALHOU ({k})'))
    if k == 1: s = s.replace(a, b)
troca('dia-cortado', "  for (const [d, x] of Object.entries(days)) await dbWrite(env, 'set', 'pedidos/' + d, x);",
"""  const cortado = orders.length >= 300; // a OlaClick só manda os últimos 300: o dia mais antigo vem pela metade
  for (const [d, x] of Object.entries(days)) {
    if (cortado && d === ds[0]) {
      if (await lerDoc(env, 'pedidos/' + d)) continue; // já existe um total desse dia: não troca por um menor
      x.parcial = true;
    }
    await dbWrite(env, 'set', 'pedidos/' + d, x);
  }""")
troca('painel-novo', "painelUrl: env.PAINEL_ROBO_URL || 'https://kidelicia.jg061488.workers.dev/painel'",
      "painelUrl: env.PAINEL_ROBO_URL || 'https://kr-nkjjsw39wau14fj8o7.jg061488.workers.dev/painel/central'")
open(sys.argv[2], 'w', encoding='utf-8').write(s)
for n, r in res: print(f'{n}: {r}')
