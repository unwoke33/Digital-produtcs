# Nichefield

Nichefield is a product-research web app. It helps you find niches and product ideas from public sources (Google Suggest, Etsy, trends, and optional paid APIs), then score opportunities. The production app is a Cloudflare Worker with Whop sign-in.

**Live app:** https://nichefield.aisellerdigital.com/?lang=en

This repository contains:

- `src/worker.js` — the production Cloudflare Worker (auth, billing, research APIs, marketing pages)
- `public/` — static assets served by the Worker (`ASSETS` binding)
- `standalone/Nichefield.html` — a single-file HTML workspace you can open in a browser without the Worker
- `schema.sql` — the D1 (`nichefield-usage`) schema, with no production data
- `docs/feature-map.md` — feature map for verification before changes
- `wrangler.toml` and `.dev.vars.example` — local Worker config (no secrets)

## Lint and checks

```bash
npm ci
npm run lint
npm run check
```

`npm run lint` checks `src/worker.js` and the inline scripts in `standalone/Nichefield.html`. `npm run check` verifies JavaScript syntax plus `wrangler.toml`, `schema.sql`, and JSON files. GitHub Actions runs the same commands, then a redacted gitleaks scan.

## Run the standalone HTML locally

Open `standalone/Nichefield.html` in a browser, or from this directory:

```bash
python3 -m http.server 4173 --directory standalone
```

Then visit http://127.0.0.1:4173/Nichefield.html

Optional provider keys (SerpApi, Brave Search, DataForSEO) are entered in the UI and stored in the browser. Do not paste secrets into this repository.

## Run the full app locally

You need [Wrangler](https://developers.cloudflare.com/workers/wrangler/) and a filled-in `.dev.vars` file.

```bash
cp .dev.vars.example .dev.vars
# edit .dev.vars — put real keys only on your machine
npx wrangler dev
```

The Worker expects a D1 database bound as `USAGE`. For a first local run you can apply `schema.sql` to a local D1 database. Production secrets stay in the Cloudflare dashboard; never commit `.dev.vars`.

Whop sign-in (`/auth/whop`) needs valid Whop app credentials and callback URLs. Without them, marketing pages still load and the standalone HTML still works.

## Security

Do not commit API keys, tokens, passwords, Whop client secrets, or private keys. If you rotate a leaked credential, update it in the Cloudflare Worker settings, not in git.
