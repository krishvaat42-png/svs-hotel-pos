# SVS Hotel POS — Cloudflare D1 Cloud Edition
**Powered by NEXORA TECHNOLOGIES**

Full-stack, cloud-synced, offline-resilient POS for **SVS Hotel** featuring:
- **Cloudflare D1 permanent database** (data never erases on browser clear or device switch)
- **Offline Auto-Queue Automation** (if Wi-Fi drops, bills queue locally and auto-sync to D1 the moment internet returns)
- **Premium Food Photography UI** (rich charcoal + orange + deep red theme with real food photos across all categories)
- **EN / தமிழ் toggle**, **Chicken Boneless gram-weight popup**, **+1/+2/+5/+10/+20 quick multipliers**, **Edit Prices tab**, **Inventory**, **Day Open / Close (`+`/`-`)**, **WhatsApp report**, and **Desktop USB + Android Bluetooth RawBT** printing.

## Default Login
- **Admin:** `admin` / `1234`
- **Cashier:** `cashier` / `0000`

## Cloudflare D1 Setup (One-Time, 2 Minutes)
1. Upload all files (including `functions/api/[[path]].js`, `schema.sql`, `wrangler.toml`) to your GitHub repo (`svs-hotel-pos`).
2. In **Cloudflare Dashboard → Storage & Databases → D1 SQL Database → Create**:
   - Name: `svs-hotel-db`
3. Open **Console** inside `svs-hotel-db` and paste the contents of **`schema.sql`** → click **Execute**.
4. Go to your **Cloudflare Pages project → Settings → Functions → D1 database bindings → Add binding**:
   - Variable name: **`DB`**
   - D1 database: **`svs-hotel-db`**
5. Trigger a redeploy (or push any commit to GitHub). The top badge will turn green: **`D1 Cloud Synced`**!
