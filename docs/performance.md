# Performance

`npm run build && npx vite preview --port 4599` in one terminal, then `npm run bench -- 5000` (number of records) in another. It drives a real browser and prints timings for the interactions that slow down first.

Measured on the cloud container (headless Chromium), after text-layout caching and the typing debounce:

| Interaction | 5,000 records | 30,000 records |
|---|---|---|
| Step through 20 records | 0.9 s (incl. browser overhead) | 0.9 s |
| Type 60 characters in a text object | 0.5 s | 0.5 s |
| Nudge a selection 30 times | 0.07 s | 0.07 s |
| Undo 30 steps | 0.1 s | 0.1 s |
| JS heap after the run | 17 MB | 30 MB |

Findings:

- Text layout is cached per text, size and font (`lib/text.ts`), and the text-fit check waits until editing settles; neither shows up in profiles now.
- Undo history stores references to the previous document (the document is never mutated), so a step costs the size of what changed, not of the whole document. History keeps the last 100 steps.
- Nothing measured here needs more machinery. Re-run the benchmark before adding caches, memoization or virtualization, and add the new case to `scripts/bench.cjs` first.

Not yet measured: thumbnails and library pictures at several hundred images, and the Data table with tens of thousands of rows on a phone.
