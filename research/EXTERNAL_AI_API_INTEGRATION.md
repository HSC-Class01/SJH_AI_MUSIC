# External generative AI API integration checkpoint

## Current state
The GitHub Pages dashboard runs entirely in the browser and performs deterministic, keyword-based source ranking and evidence synthesis. It does not call a generative model. The heuristic score is a retrieval aid, not a statistical measure.

## Why an API key is the next required input
GitHub Pages publishes static files. A secret embedded in `app/page.tsx`, a browser-side environment variable, or the generated JavaScript bundle is visible to visitors. Therefore the model API key must **not** be committed to this repository or sent from the browser.

## Integration contract
The eventual secure server endpoint should accept:
- the user's research question
- the bounded, relevant source records (title, year, publisher, summary, findings, source URL)
- a clear instruction to use only supplied records and cite URLs

It should return:
- a concise answer in Korean
- findings separated by measured variable (preference score, disclosure effect, listening intention, acceptance/rejection)
- source citations and caveats
- explicit “자료에서 확인 불가” for unsupported values

The existing `analyzeMusicQuestion(question, records)` remains as a deterministic fallback when the external service is unavailable.

## Required safeguards
1. Store the API key as a secret in the backend's secret manager; never in Git, static assets, or client environment variables.
2. Limit input size and source count; validate the response schema.
3. Do not let the model invent percentages, sample sizes, or causal claims.
4. Display that AI-generated synthesis is not an independently verified research result.
5. Keep the original source links available in the UI.

## Status
- [x] Static dashboard and Pages deployment
- [x] Rule-based question routing and source ranking
- [x] Relevance score caveat, variable separation, and report formatting
- [ ] Secure server-side API endpoint
- [ ] User-provided model API key in server-side secret storage
- [ ] API response validation and UI integration

**Checkpoint:** API key connection is now the remaining external dependency for model-generated synthesis. No secret has been requested or stored in this repository.
