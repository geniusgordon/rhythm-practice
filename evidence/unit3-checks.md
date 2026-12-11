# Unit 3 browser checks

Current artifact: unit 3 working tree based on 43f0110208d34154eacf6904f43a339fbeb8ba11.

- `npm test`: 18 pass, zero failures.
- `npm run build`: success, seven modules, 23.48 kB JS before gzip.
- `agent-browser --session rhythm-check open http://127.0.0.1:5173`: app loads.
- `agent-browser --session rhythm-check eval --stdin < evidence/editor-check.js`: eight grouped editor checks pass. Uses DOM click operations and simulated confirm acceptance/cancellation, not physical mouse evidence.
- Editor check covers mixed eighths and triplets, first triplet rest, unchanged later onsets, undo/redo, two-beat triplet, cancelled preset preserving score, preset/swap and BPM validation.
- `fill '#bpm' 200`, `click '#start'`: Web Audio starts; snapshot shows editing controls disabled and practice area active. No permission bypass or fake audio clock.
- `press f`, `press j`, `press Escape`: browser-delivered letter keys produce one hit per hand, Escape stops and exposes summary. Observed overall 2 hits, 1 accurate, 140 misses, zero extras, 21 ms mean error; left 15 ms, right 26 ms. Many misses reflect time spent inspecting the running UI, not an assertion failure.
- `agent-browser errors`: empty output.
- Inspected screenshots `unit3-desktop.png` (full default viewport) and `unit3-mobile.png` (375x812, full page). No page-width overflow: viewport and document width both 375. Score and result table intentionally scroll within their containers.

Additional checks: native browser Enter activates focused event; placing an eighth in a blank quarter yields one hit plus remaining rest. Synthetic window blur during count-in stops audio/controls and shows the reason. No browser page errors.

Unit 3 independent review found two reproduced P2 blockers; both accepted and corrected:

- Canceled startup could install old BPM after restart. Author reproduced old 40 BPM timing despite visible 200 BPM. Added attempt identity, invalidated on stop; both success and catch ignore stale attempts. Controlled browser check now leaves state at audio startup after stale resolve; only the new resolve starts a 200 BPM count-in (~-1345 ms). A stale rejection after the new resolve leaves the current practice active.
- Dotted sixteenth input failed with a misleading tuplet error. Author reproduced it. Added pure writeDuration operation with exact supported rest decomposition (including dotted rests), no thirty-second note extension. New hit/rest and rejection tests pass; browser produces dotted sixteenth end at 0.375 beats.
- `npm test`: 19 pass. `npm run build`: pass. Necessary re-review pending; score.js change also reopens affected unit 2 duration-edit coverage.

Observation failure: async agent-browser eval scripts that wait across animation/audio frames timed out and blocked that browser session. `agent-browser doctor --offline --quick` reports six passes and no failures; owned browser session was closed/reopened. The failed probe is not evidence of timing correctness or a proven product failure. `evidence/runtime-check.js` is an unverified probe, not a passing test. Native click/press sequences work. Do not claim known-time integration coverage from these attempts.

Pending: focused repeat/error paths, known-time feedback direction, pure-keyboard range selection, long-duration observation, Safari and audible physical hardware validation. Independent review pending. Unit 3 is not accepted yet.
