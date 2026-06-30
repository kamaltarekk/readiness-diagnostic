# Startup Investor Readiness Mapping — Static (Netlify) edition

A **100% client-side** rebuild of the assessment, designed to deploy to Netlify
with no server, no database, and no build step. Same content, scoring, theme and
multi-user flow as the Flask version — everything runs in the browser.

**Live:** https://readiness-diagnostic.netlify.app

---

## Why a static build?

Netlify hosts static files + serverless functions; it can't run a persistent
Flask process or keep a writable SQLite DB / uploads folder. So this edition
moves all logic to the browser:

| Concern | Flask edition | Static edition |
|---------|---------------|----------------|
| Scoring | `scoring.py` | `assets/js/scoring.js` (identical math) |
| Storage | SQLite | `localStorage` + portable JSON export |
| Evidence files | saved to disk | embedded as base64 in the export file |
| PDF | reportlab (server) | jsPDF + autotable (client) |
| Investor access | share link to server | founder sends the exported `.json`; investor opens it read-only |

The scoring engine was verified to produce **identical** results to the Python
version (all-Yes = 100% "Investor Ready", all-Partial = 50%, P1 critical-only =
57.1%, weight sums 7/9/5/7/7, confidence reported but never scored).

---

## How it works

- **`assessment.html`** — founder form (rendered from `assets/js/data.js`). Live
  pillar/overall scoring, blue helper text, "Other" reveals, confidence 1–5,
  and the evidence gate (the 10 yellow questions require a file; submission is
  blocked until all are attached). On submit, the submission is saved to
  `localStorage` and you land on the dashboard.
- **`results.html`** — founder dashboard: overall gauge + band, per-pillar
  scores & confidence, and buttons to download **PDF**, **JSON**, **CSV**, and
  the **investor file** (a JSON containing answers, scores and embedded evidence).
- **`investor.html`** — read-only review. The investor loads the founder's
  exported `.json` (file picker or drag-and-drop). Shows status / format /
  confidence / evidence; **founder notes are hidden**; scores are recomputed
  from the answers so a tampered score blob can't mislead.

No data ever leaves the browser unless the founder chooses to download/share a file.

---

## Project layout

```
index.html  assessment.html  results.html  investor.html
netlify.toml                 # publish = "." , no build
assets/css/styles.css        # navy + gold theme, blue helper text
assets/js/
  data.js       questions, pillars, yellow flags, profile fields  (source of truth)
  scoring.js    weighted scoring engine (mirror of scoring.py)
  storage.js    localStorage + JSON/CSV export + base64 file reads
  assessment.js founder form: render, live score, evidence, validation, submit
  render.js     shared dashboard + review-table HTML
  results.js    founder dashboard wiring
  investor.js   read-only review + JSON loader
  pdf.js        jsPDF client-side report (notes excluded)
```

jsPDF and jspdf-autotable load from cdnjs (needed only when generating a PDF).

---

## Rewrite Room (`rewrite-room.html`)

A separate tool: paste a short-form marketing/video script and get an annotated,
technique-by-technique rewrite from Claude. It calls Claude, and a browser can't hold
an API key or reach `api.anthropic.com` directly (CORS + auth), so the page detects its
environment and uses one of two paths automatically:

- **Inside the Claude artifact sandbox** (preview / shared artifact) — Claude is
  reachable through the built-in `window.claude.complete()` call. No key or deployment
  needed; it just works in the preview.
- **Served from the deployed Netlify site** — there's no `window.claude`, so the call
  is routed through one **Netlify Function**:

  ```
  rewrite-room.html  ──POST {script, context}──▶  netlify/functions/rewrite.js  ──▶  api.anthropic.com
  ```

  `netlify/functions/rewrite.js` holds the API key, builds the prompt server-side (so
  the key can't be used as an open generation proxy), calls Claude, and returns the
  response. The key never reaches the browser.

**Required setup — set the API key in Netlify:**

> Netlify → Site settings → Environment variables → add `ANTHROPIC_API_KEY` = your key.

Without it, the page shows a clear "Server is missing ANTHROPIC_API_KEY" error. The
model is `claude-sonnet-4-6` (swap the `MODEL` constant in the function for
`claude-opus-4-8` if you want higher-quality rewrites at higher cost).

For local development, run `netlify dev` (Netlify CLI) so the function is served
alongside the static files; the page is at `/rewrite-room.html`.

---

## Run locally

It's pure static — open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Deploy to Netlify

Already deployed to **investor-readiness-mapping.netlify.app**. To redeploy after
changes (drag-and-drop also works in the Netlify UI):

```bash
# from this folder, with the Netlify CLI authenticated:
netlify deploy --prod --dir=.
```

`netlify.toml` sets `publish = "."` with no build command, so Netlify serves the
folder as-is.

---

## Scoring schema

Default "Yellow = critical": yellow questions weigh 2×, supporting 1×. Status
Yes/Partial/No = 1 / 0.5 / 0. To swap in a different schema, edit the constants
at the top of `assets/js/scoring.js` (`STATUS_VALUES`, `CRITICAL_WEIGHT`,
`SUPPORTING_WEIGHT`) — the same single-edit change as the Flask version.

## Investor-page password gate

`investor.html` is protected by a lightweight password gate (`assets/js/gate.js`).
The password is stored only as a SHA-256 hash; auth is remembered per browser tab.

**This is a deterrent, not real security** — a static site has no server, so the
check runs in the browser and can be bypassed by reading the source. (The
founder's actual data lives in the exported JSON file they share, not on the
site.) For server-enforced protection, upgrade to a Netlify **Pro** plan and use
built-in site password / SSO under *Site settings → Access control*. To change
the gate password, replace the `PASSWORD_SHA256` constant in `gate.js` with the
hash of your new password: `printf '%s' 'yourpass' | shasum -a 256`.

## Limitations vs the Flask edition
- No central database — submissions live in the founder's browser; sharing is via
  the exported JSON file (which carries the evidence inline).
- No server-side share links or investor index across devices.
- The full-feature server edition lives in `../investor-readiness/`.
