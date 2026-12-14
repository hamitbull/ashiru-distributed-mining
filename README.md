# ASHIRU Distributed Mining

A control plane for monitoring and coordinating multiple permitted compute/GPU workers from one dashboard.

## Architecture

- **Cloudflare Worker:** authenticated API and coordination layer.
- **Cloudflare D1:** worker registry, metrics, and task metadata.
- **GPU workers:** perform only workloads permitted by their hosting provider.
- **Dashboard:** consumes the API and displays aggregate worker status.

Cloudflare Workers are not GPU mining servers. Free notebook/GPU services may prohibit cryptocurrency mining; use them for mining only if their current terms explicitly permit it.

## Initial API

- `GET /` — service information
- `GET /api/health` — health check
- `GET /api/workers` — list registered workers (Bearer token)
- `POST /api/workers/register` — register/update a worker
- `POST /api/workers/heartbeat` — worker heartbeat
- `POST /api/metrics` — submit a numeric metric
- `GET /api/dashboard` — aggregate counts

All endpoints except the public root and health endpoint require:

```
Authorization: Bearer YOUR_CONTROL_TOKEN
```

## Cloudflare setup

1. Install Node.js and Wrangler on a computer.
2. Create a D1 database: `npx wrangler d1 create ashiru-mining-db`.
3. Put the returned database ID into `wrangler.toml`.
4. Apply schema: `npx wrangler d1 execute ashiru-mining-db --remote --file=./schema.sql`.
5. Set a private API token: `npx wrangler secret put CONTROL_TOKEN`.
6. Deploy: `npm install && npx wrangler deploy`.

Never commit API tokens, wallet private keys, or pool passwords to GitHub.

## Status

Starter API only. Per-worker credentials, task leasing, result verification, pool integrations, and the web dashboard are future milestones. The current starter uses one shared control token; do not expose it with a weak token.

## Dashboard

The responsive dashboard is served from the `public/` directory after deployment. Open the Worker URL in a browser, enter the Worker URL and the private `CONTROL_TOKEN`, then press Connect. The dashboard reads worker and summary data from the authenticated API.

The dashboard does not start mining or execute GPU workloads. It only displays registered worker data.
