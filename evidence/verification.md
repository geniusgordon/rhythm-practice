# Verification evidence

## Unit 1

- `npm install && npm run build`: exit 0. Vite 7.3.8 installed, 13 packages added, npm audit reports zero vulnerabilities. Build passes (4 modules).
- Dev server: task b72b578be, `npm run dev -- --port 5173 --strictPort`, local-only http://127.0.0.1:5173.
- `agent-browser --session rhythm-check open http://127.0.0.1:5173`: page title and headings match the minimal page.
- Snapshot confirms zh-Hant page text and main/header/footer landmarks.
- `agent-browser --session rhythm-check errors`: empty output (no browser page errors reported).
- Screenshot inspected: `evidence/unit1-desktop.png`. Warm paper background, legible Chinese headings, no visible overlap at default browser viewport.
- Unit 1 has no practice interactions yet; this is not a goal-level pass.
- Independent review pending. Hashes recorded by `shasum -a 256` before review; reviewer receives current files plus empty Git baseline.
