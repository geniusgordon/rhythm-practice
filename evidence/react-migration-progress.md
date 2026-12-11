# React UI migration execution

## Authority and baseline

User confirms: preserve existing behavior and appearance; migrate only the UI to React, Tailwind, and shadcn/ui. User explicitly permits necessary dependency installation. Current Execute Plan includes safe local checks, fresh independent review per atomic unit, corrections, and scoped local commits. No push, PR, deployment, or unrelated upgrades.

Baseline: `7cfe5f9e6fce3ce6f7d05e7bf4d498242d008dff`, branch main, clean working tree before this note. `npm test && npm run build` passed: 71 tests, Vite 7.3.8 build. Hooks path unset; `.git/hooks` contains only inactive sample hooks.

Verification contract: `/Users/gordon/.pi/agent/skills/gstack-verify-result/SKILL.md` read. Review contract: `/Users/gordon/.pi/agent/skills/gstack-review/SKILL.md` read. Main session writes. Each unit requires a fresh crew reviewer and affected-scope re-review after corrections.

## Invariants

- Keep score, rational timing, Swing, audio scheduling, scoring, and draft-storage contracts unchanged unless a migration defect requires a narrowly documented compatibility correction.
- Preserve one saved draft, settings, undo/redo, note/rest/tuplet entry, cross-bar ties, global keyboard zones, count-in, live tempo/mode changes, and results.
- Preserve cream/green/terracotta appearance, right hand above left, unified toolbar, equal desktop editor/timing heights, responsive menus, and mobile scrolling.
- Retain JavaScript and Vite 7. No TypeScript, routing, backend, or new product features.
- UI lifecycle must clean up listeners, RAF, audio timers, oscillators, and interrupted or stale asynchronous starts.
- Portal Select/Popover interactions must not score practice taps or cause unintended Escape stops.

## Progress

- [x] Baseline checks: 71 tests and build pass.
- [x] Official dependency/API survey: `.pi/crew/research-react-migration/result.md`.
- [x] Repository seam survey: `.pi/crew/scout-react-migration/result.md`.
- [x] Unit 1: React host, approved dependencies and Vite configuration; legacy controller receives an owned mount root and full cleanup. 71 tests/build pass; browser host checks pass 7 assertions; independent review `.pi/crew/review-react-host/result.md` reports no blockers. Commit `1b65d32c4554dd9713898c9467cc18bdd3e80d64` verified.
- [x] Unit 2: React application state and controls; explicit score/feedback leaf bridges retained temporarily. 71 tests/build pass; browser entry, live settings, stop and Escape/focus checks pass. Review found two Escape regressions, both accepted and fixed; `.pi/crew/recheck-react-controls/result.md` clears affected scope. Commit `6de0d89501f5b4958059511b2f0d39463f078e19` verified.
- [x] Unit 3: React score, beat row, event selection and ties. 71 tests/build pass, browser cross-bar glyph/tie and selection checks pass. Review found continuation-source selection and per-frame static Track recomputation; accepted and fixed. Independent recheck `.pi/crew/recheck-react-score/result.md` verifies both corrections, focus/disabled/resize behavior. Commit `74443443607a3e12702a386137d098b26bc9b11b` verified.
- [x] Unit 4: React feedback SVG and cycle history. Pure projection tests added; 73 tests/build pass. Independent `.pi/crew/review-react-feedback/result.md` reports no findings and verifies live marks and previous-cycle behavior. Commit `f1a5cf1ccd6a1437d46aa77df0709a90ffcb4e74` verified.
- [x] Unit 5: Tailwind/shadcn parity; temporary legacy controller, markup and leaf bridge removed. Generated Button/Select/Popover/Tooltip checked and themed. 73 Node tests plus React SVG 7 assertions and production build pass. Keyboard guard regression assertions added after nonblocking review suggestion. Independent `.pi/crew/review-shadcn-parity/result.md` reports no confirmed blockers; browser checks cover native portal interactions, editing, drafts, live practice and responsive equal heights. `evidence/react-soak-result.json` passes 600.03 seconds, bounded visible nodes, no browser errors. Final commit `eef412856f31673f9d1499f78be9605a729c8777` verified. All five units have local commits; no remote push.
- [ ] Remaining approved units, each with the same gate.
- [x] Combined preservation checks: all per-unit gates clear. Verify Result verdict: verified for the authorized UI migration and observed Chromium behavior. Physical audio/Safari remain outside this evidence. Local commits only; no push or deployment.

All five product units are implemented, independently reviewed, and locally committed. Final artifact: `eef412856f31673f9d1499f78be9605a729c8777`. This SHA-only progress update remains uncommitted by design. Three diagnostic screenshots remain untracked and were excluded from the scoped commit.

## Dependency decisions

Use React 19, Tailwind 4 Vite integration, JavaScript shadcn components, and Vite-compatible React plugin 5.x. Do not install latest React plugin 6.x, which requires Vite 8. Official survey recommends selected Button, Select, Popover, Tooltip only. Check generated code and CSS before use; retain current theme rather than replacing it with default shadcn styling.

Known limitations: physical acoustic precision and Safari are not established by Node tests or Chromium. Tailwind 4 browser floor must be disclosed. No deployment included.
