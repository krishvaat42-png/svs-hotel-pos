# SVS Hotel POS — Cloudflare Workers + D1 Edition
**Powered by NEXORA TECHNOLOGIES**

Ready to deploy directly with `npx wrangler deploy` (no Pages token needed!).

## Files
- `worker.js` — Cloudflare Worker API (`/api/*`) + static asset router
- `wrangler.toml` — Pre-configured with your D1 database ID (`57f31e9e-a477-4d5b-9101-508424441b4b`)
- `public/` — `index.html`, `manifest.json`, `sw.js`, `_headers`
- `schema.sql` — D1 SQLite schema (already run in `svs-hotel-db` Console)

## Deploy Steps
1. Upload all files to your `krishvaat42-png/svs-hotel-pos` GitHub repo (including `public/` folder and `worker.js`).
2. In **Cloudflare Workers & Pages → `svs-hotel-pos` → Settings → Build**:
   - Set **Deploy command** back to: `npx wrangler deploy`
3. Click **Save** and **Retry deployment**!
