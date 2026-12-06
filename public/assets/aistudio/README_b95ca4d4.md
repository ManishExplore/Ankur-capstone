# Ankur

Ankur (Sanskrit/Hindi: “sprout”) helps Indian schools discover how each child naturally thinks, solves problems and works, through play, from Class 6 onwards. Teachers notice in a minute a day, children play short missions and Play Lab challenges, and parents receive a story about their child in their own language. No marks, no rankings, no career labels.

> **Status:** demo-ready prototype with a backend-ready build. **Use made-up data only.** Do not load real children’s data until the privacy (DPDP) review, a data processing agreement with the school, and India-hosted deployment are done.

## Repository layout

| Path | What it is |
|---|---|
| `src/ankur.html` | **Source of truth.** The complete app in one file (HTML, CSS, JavaScript). Runs offline in any browser as a sandbox; when published as a Claude artifact it also uses a live database and AI |
| `build/build.py` | Generates `dist/sandbox` and `dist/backend` from the source |
| `build/backend-adapter.js`, `build/backend-head.html` | Supabase sign-in, data adapter and library tag injected into the backend build |
| `sandbox/` | Headers and README for the static demo |
| `backend/` | Supabase schema with row-level security, demo seed data, the `ankur-ai` edge function, headers and set-up guide |
| `tests/` | Browser test suites (Playwright) |
| `docs/` | Product decisions and specs |
| `.github/workflows/` | CI (build + tests) and GitHub Pages deployment of the sandbox |

## Quick start

```bash
# open the app directly (sandbox mode, made-up data)
open src/ankur.html            # macOS; or double-click the file

# build the two deployable versions
python3 build/build.py         # writes dist/sandbox and dist/backend

# run the tests
pip install -r tests/requirements.txt
python -m playwright install chromium
python tests/test_shell_and_workflows.py                  # story, roles, settings, 24-step workflow
python tests/test_shell_and_workflows.py dist/sandbox/index.html
python tests/test_engine_ai_presenter.py                  # evidence rules, AI paths, presenter, live sync
python tests/test_backend_access.py                       # backend sign-in and access rules (after building)
```

## Deploy

- **Shareable demo:** push to `main` and enable **Settings → Pages → Source: GitHub Actions**. The `pages` workflow publishes `dist/sandbox` to `https://<account>.github.io/<repo>/`. Netlify Drop or Cloudflare Pages also work (see `sandbox/README.md`).
- **Backend:** follow `backend/README.md` (Supabase in the Mumbai region, invite-only sign-in, row-level security, edge function for AI). Copy `backend/config.example.js` to `config.js` in your deployment; never commit real keys other than the public anon key.

## Working on the code

1. Edit `src/ankur.html`.
2. Run `python3 build/build.py`. If a build step reports “expected 1 match”, a change touched code the build patches; update `build/build.py` accordingly.
3. Run all tests; CI runs the same on every push and pull request.

## Privacy and safety rules built into the product

- AI writes only from recorded moments, cites them, and passes a guardrail that blocks ranking, labels and predictions.
- Children’s names are replaced with codes before any text is sent to an AI service; schools can switch AI off entirely.
- Parents see only their own child; parent cards are shared by parents, first name only, with consent.

## Licence

Not yet chosen: all rights reserved by the owners. Keep this repository **private** until a licence is decided.
