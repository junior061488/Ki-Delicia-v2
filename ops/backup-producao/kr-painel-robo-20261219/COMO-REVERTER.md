# Como voltar o painel do robô (worker kr-nkjjsw39wau14fj8o7) para a versão anterior

Versão em produção antes do painel novo (19/12/2026): `bacdd471-1947-4c5c-9ec2-2886a8c90433`
(deploy 3dc2f357-9d49-4033-bfcf-26954051fd7d, de 17/12/2026 20:35 UTC). O código dela está nesta pasta.

Para voltar, no painel da Cloudflare: Workers → kr-nkjjsw39wau14fj8o7 → Deployments → na versão
bacdd471 escolha "Deploy". Ou pela API:

    POST /accounts/<conta>/workers/scripts/kr-nkjjsw39wau14fj8o7/deployments
    {"strategy":"percentage","versions":[{"version_id":"bacdd471-1947-4c5c-9ec2-2886a8c90433","percentage":100}]}

O robô (worker kidelicia) não foi alterado; só o painel.

## Histórico de versões publicadas do painel (kr-nkjjsw39wau14fj8o7)

| Versão | O que trouxe | Para voltar a ela |
|---|---|---|
| bacdd471-1947-4c5c-9ec2-2886a8c90433 | painel original (antes da operação noturna) | ver acima |
| fbbe3656-b04b-40b4-a0f1-c951f01fa542 | painel novo + laboratório + Vigilante com detectores novos | mesmo procedimento, com este id |
| d3be06b3-59ac-4b86-939c-f5a36dab8209 | tela Vendas (dia da semana, noite a noite, comparar noites) | mesmo procedimento, com este id |
| 79d5b642-31ae-455c-a6ad-480e412c3ba7 | Agora: faturamento e ticket contra a mesma noite da semana anterior | mesmo procedimento, com este id |
| 49cec03e-89a0-4e6f-a6c1-29d421dfd9f3 | tela Rede de agentes | mesmo procedimento, com este id |
| d950c1ab-873b-4006-8ca9-ac6c3ec0c6c1 | agentes de Entregas, Cancelamentos e Previsão | versão atual |
