---
name: verify-nichefield
description: Use when changing a Nichefield journey, fixing a Nichefield bug, opening a Nichefield pull request, or checking a hash route, filter, export, empty state, or Whop gate against the feature map.
---

# Verify Nichefield

## Overview

A Nichefield change is finished only when each journey the diff can affect has been opened in a browser and compared to `docs/feature-map.md`, with one screenshot or written repro per journey in the pull request.

**No proof, no pull request.** Reproduce a bug with this check before editing code. A fix without that failing proof does not get a PR.

## When to use

- A bug report, a blank screen, a wrong label, a failed search, or a Whop redirect.
- A diff that touches `src/worker.js`, `standalone/Nichefield.html`, `public/`, or `docs/feature-map.md`.
- Before opening or updating a Nichefield pull request.

Do not use this skill to deploy, merge, or sign in with a personal Whop account.

## Find the URL

1. Use the branch preview URL when this branch already has one (Cloudflare Workers preview or the host’s preview for the branch).
2. Otherwise run the app locally: `npx wrangler dev` from the repo root (secrets stay in an uncommitted `.dev.vars`). For a change that only touches `standalone/Nichefield.html`, open that file (`python3 -m http.server 4173 --directory standalone`, then `http://127.0.0.1:4173/Nichefield.html`).
3. Otherwise use the live site `https://nichefield.aisellerdigital.com`.

Do not deploy, and do not merge, to obtain a URL.

The production workspace is `/app` (and `/` only when a session cookie is present). A guest opening `/?lang=en#research` sees the marketing page, not Research. `standalone/Nichefield.html` is a different UI. Compare each surface only to its own section in the feature map.

## Check

1. Read `docs/feature-map.md`. List every journey ID whose entry URL, clicks, **Attendu** text, API, or Whop flag can change. If the diff’s effect is unclear, include the journey.
2. Open the chosen URL in a browser. Do not type credentials. Do not follow `/auth/whop` or `/start` into a URL that contains `state`, `code`, `nonce`, or `code_challenge`.
3. For each listed journey, open its entry, perform the numbered clicks, and compare the screen to **Attendu**.
4. A journey marked « derrière connexion Whop » stays code-only when you have no test account. Write that. Do not invent the signed-in screen.
5. Save one screenshot, or a short repro (URL, clicks, exact text), per journey. Crop or cover address bars that contain query tokens, and crop emails, cookies, and account identifiers. The repository is public.
6. Put this table in the PR description: journey ID, artifact path or repro, conforme oui/non. A « non » is a failed check.

## Bug fix

Run this check first and attach the failing screenshot. Then change the code. Run the same journeys again and attach the passing screenshot.

## Feature map rule

Any PR that changes a journey updates `docs/feature-map.md` in that PR. A journey change is a new or removed entry URL, click, expected string, endpoint, or Whop requirement. The map and the screen must match before the PR is ready.

## Rationalizations

| Excuse | Reality |
| --- | --- |
| The unit test covers it | This check is a click-through against the map. A green test is not a screenshot. |
| I will update the map later | The map update is part of the same PR. |
| I already know what the screen says | Open it. Quote the text that is on the screen. |
| The guest URL is the app, so login works | Guest `/` is the marketing page. Research is `/app#research`. |
| I will paste the OAuth URL as proof | That URL is a token. Crop it out and do not commit it. |
| Code-only is enough for a journey I can open | If it does not need Whop, click it. |

## Red flags

- A PR with no table of journey / capture / conforme.
- A bugfix whose first commit is the fix, with no failing capture.
- Expected text copied from memory instead of the screen or the map.
- A screenshot that shows an email, a cookie, or an OAuth query string.
