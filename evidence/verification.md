# Verification evidence

## Unit 1

- `npm install && npm run build`: exit 0. Vite 7.3.8 installed, 13 packages added, npm audit reports zero vulnerabilities. Build passes (4 modules).
- Dev server: task b72b578be, `npm run dev -- --port 5173 --strictPort`, local-only http://127.0.0.1:5173.
- `agent-browser --session rhythm-check open http://127.0.0.1:5173`: page title and headings match the minimal page.
- Snapshot confirms zh-Hant page text and main/header/footer landmarks.
- `agent-browser --session rhythm-check errors`: empty output (no browser page errors reported).
- Screenshot inspected: `evidence/unit1-desktop.png`. Warm paper background, legible Chinese headings, no visible overlap at default browser viewport.
- Unit 1 has no practice interactions yet; this is not a goal-level pass.
- Independent review: `review-unit1` reports no findings; independent build and local HTTP requests pass. Report `.pi/crew/review-unit1/result.md`.

## Unit 2

- Initial `npm test`: 15 pass, including exact fractions, mixed rhythms, rests, two-beat tuplets, group merges, overwrite rejection, history, key mapping, timing, statistics and 10,000-loop bounds.
- Independent review `review-unit2`: two reproduced P2 blockers. Accept both: floating-point midpoint picks later target; leading rest rejects first target's valid pre-start window.
- Author added focused regression tests and ran `npm test` before fixes: 15 pass, 2 fail, confirming both reports.
- Correction: common 1e-7 ms numerical tolerance for expiration, inclusion, ties and accuracy; initial eligibility derives from first target's onset minus its window.
- Added left/right swap history test for the review's nonblocking evidence gap.
- Final author `npm test`: 18 pass, 0 fail (145 ms). Necessary affected-scope review `rereview-unit2` pending.
