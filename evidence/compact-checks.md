# Expanded unit 3 evidence

- Current base: 43f0110208d34154eacf6904f43a339fbeb8ba11. Unit 3 remains uncommitted.
- Accepted live-tempo P2: obsolete safe pending setting survives rapid request. Added pending safe-boundary reuse in TempoMap.boundary and corresponding pending-mode boundary selection in main. New guard-threshold test: 800ms request 200, 850ms replacement60 reuses beat1; obsolete segment disappears.
- P3 redundant tempo history: accepted correction, identical BPM no longer appends a segment. 10,000 redundant set operations retain one segment. Distinct real tempo history remains for exact past mapping; no claim of bounded arbitrary tempo edits.
- `npm test`: 24 pass, 0 fail. `npm run build`: success, eight modules.
- Desktop 1280x720 browser: idle and editor-expanded document.scrollHeight=720, innerHeight=720. Expanded tools bottom=585.8px. Stopped results document height=720, results bottom=634.2px. No clipping-based overflow suppression used.
- Inspected screenshots compact-idle.png, compact-editor.png and compact-results.png. compact-playing.png captured for practice state. Native f/j inputs yield independent hits, Escape renders in-place summary. No page errors.
- The old ten-minute soak failed its final observation after nine valid minutes: practice element missing during changing working-tree reload. This is not a ten-minute pass and does not verify current artifact.
- Safari and audible physical-hardware acceptance remain pending from user. No independent review of the latest rapid-change correction or compact layout yet.
