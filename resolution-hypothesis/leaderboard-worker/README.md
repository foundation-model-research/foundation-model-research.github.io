# Resolution Run Global Leaderboard Worker

Deploy a zero-maintenance global leaderboard backend on Cloudflare Workers + D1 (Free tier: 100k requests/day).

## Quick Deploy

```bash
cd leaderboard-worker
npx wrangler d1 create rh-leaderboard
# Copy the returned database_id into wrangler.toml
npx wrangler d1 execute rh-leaderboard --file=./schema.sql --remote
npx wrangler deploy
```

Then set `RH_GLOBAL_API_URL` in `../index.html` to your deployed `https://rh-global-leaderboard.<subdomain>.workers.dev/api/leaderboard` endpoint.

Note: During local preview on `127.0.0.1:8765`, the frontend automatically uses `/api/leaderboard` served by the local SQLite playtest server.
