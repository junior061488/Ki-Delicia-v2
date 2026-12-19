# Robô do WhatsApp (worker `kidelicia`): cópia da versão anterior

Versão que estava no ar antes de 19/12: **6b3cf2bb-4b2d-4542-aa7a-af60edbc2df3** (publicada em 13/12). O código dela é o `worker.js` desta pasta.

## Voltar para a versão anterior (1 minuto)
Painel da Cloudflare → Workers & Pages → `kidelicia` → Deployments → na versão 6b3cf2bb, "Rollback" (ou "Deploy").
Pela API: `POST /accounts/<conta>/workers/scripts/kidelicia/deployments` com
`{"strategy":"percentage","versions":[{"version_id":"6b3cf2bb-4b2d-4542-aa7a-af60edbc2df3","percentage":100}]}`.

Para desligar só o vigia da entrega: Workers → `kidelicia` → Settings → Triggers → apagar o Cron `*/2 0-4,21-23 * * *`.

## O que a versão nova mudou
Correções do laboratório (`ops/laboratorio/corrigir-robo.py`) mais o aviso de entrega (`ops/laboratorio/corrigir-entrega.py`).
