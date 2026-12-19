# Como voltar o painel do robô (worker kr-nkjjsw39wau14fj8o7) para a versão anterior

Versão em produção antes do painel novo (19/12/2026): `bacdd471-1947-4c5c-9ec2-2886a8c90433`
(deploy 3dc2f357-9d49-4033-bfcf-26954051fd7d, de 17/12/2026 20:35 UTC). O código dela está nesta pasta.

Para voltar, no painel da Cloudflare: Workers → kr-nkjjsw39wau14fj8o7 → Deployments → na versão
bacdd471 escolha "Deploy". Ou pela API:

    POST /accounts/<conta>/workers/scripts/kr-nkjjsw39wau14fj8o7/deployments
    {"strategy":"percentage","versions":[{"version_id":"bacdd471-1947-4c5c-9ec2-2886a8c90433","percentage":100}]}

O robô (worker kidelicia) não foi alterado; só o painel.
