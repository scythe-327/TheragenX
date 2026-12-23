# Case Intake Exercise — Knowledge & Delivery Plan

## 1. Executive summary

This exercise is a provenance-first, human-in-the-loop pharmacovigilance intake system. The product has three parts:

1. A Java 21/Spring Boot extraction pipeline that reads `documents/*.txt`, calls a language model, validates the result against `catalog/field_catalog.json`, and writes one JSON output per document.
2. A Spring Boot REST API that serves the catalog, source documents, and committed extraction outputs.
3. A React 19/TypeScript review screen where a reviewer verifies every extracted field against the source text.

The central product rule is: an unsupported or uncertain value must remain `unknown` or `conflict`; a confidently wrong value is worse than an empty one. Every extracted value must include exact source provenance (`quote`, zero-based `start`, exclusive `end`).

## 2. Source-of-truth hierarchy

When implementing behavior, use this order:

1. `catalog/field_catalog.json` — field IDs, labels, sections, types, options, validation, guidance, statuses, and confidence levels.
2. `schema/extraction.schema.json` — output shape and required properties.
3. `GLOSSARY.md` — domain interpretation and case eligibility.
4. `tools/check.py` — scoring and checker-specific behavior.
5. The exercise brief/assignment — architecture, delivery, and UI expectations.

No field ID, label, option list, or validation rule should be hard-coded in the pipeline or UI. The catalog must drive prompts, parsing, validation, rendering, and field ordering.

## 3. Domain rules that affect extraction

- A case exists only when all four minimum elements are present: an identifiable patient, a reporter, a suspect drug, and an adverse event.
- One document may contain zero, one, or multiple patient cases.
- The suspect drug is the generic/INN name in lower case, and is the one the reporter blames.
- Concomitant drugs are medicines taken at the time of reaction but not blamed. Treatment medicines are neither suspect nor concomitant.
- An adverse event is a harmful occurrence attributed to the suspect drug. Do not report an explicitly denied symptom or the indication for treatment.
- `unknown` means the document does not state the value or it cannot be safely determined. `conflict` means incompatible values are stated.
- Dates must be normalized to ISO `YYYY-MM-DD`; relative dates may be computed, but cannot receive high confidence.
- Seriousness is multi-valued. `none` is exclusive and means no seriousness criterion applies.
- A quote must be copied from the `.txt` source, and `text[start:end]` must match it. Positions refer to the text file, not the PDF.

## 4. Recommended architecture

### Pipeline

Use a provider-neutral interface such as `LanguageModelClient` with:

- a network implementation selected by configuration/environment;
- a fixture/replay implementation that never uses the network;
- a request/response fixture per model exchange with secrets removed.

Suggested flow:

`read document + catalog` → `build prompt` → `model response` → `parse structured candidate` → `validate against catalog` → `verify provenance against source text` → `apply confidence/status policy` → `write out/<id>.json`.

For long documents, prefer one request when within provider limits; otherwise use deterministic chunks and a final aggregation step. The aggregation step must preserve source quotes and offsets from the original document. Rate-limit retries with bounded exponential backoff, and fail explicitly with `unsupported_format` rather than silently producing partial cases.

### Validation

Validation should be generic over catalog field types:

- `string`, `string_list`, `integer`, `number`, `date`;
- `coded` against catalog option codes;
- `coded_multi` against option codes, with `none` exclusivity;
- `pattern`, `min`, and `max` when present.

Reject an extracted candidate if its value is outside catalog validation, its provenance is missing/incorrect, or its quote does not occur at the claimed offsets. Convert rejected or unsupported candidates to `unknown` with a useful note. Preserve `conflict` only when the document contains incompatible candidates.

### API

The API is read-only for the core implementation and serves committed files without a database:

- `GET /api/catalog`
- `GET /api/documents`
- `GET /api/documents/{id}`

The API should derive document titles from a stable source rule, such as the first heading or first non-empty line, and return flags and case counts in the list endpoint.

### Review UI

Use a two-pane layout: source text on the left and catalog-driven fields on the right. Selecting a field should:

- mark the field as selected;
- highlight its provenance quote(s);
- scroll the source to the first quote;
- expose status and confidence without requiring the reviewer to open the field.

Render controls from catalog type: coded options, date input, coded-multi selection, and suitable text/number controls. Give `unknown` and `conflict` distinct visual treatments. Include loading, error, empty/no-case, and multi-case states. Keep field IDs out of UI source code.

## 5. Delivery plan

### Phase 1 — Understand and baseline

- Inspect all catalog fields, schema constraints, glossary, answer files, and checker behavior.
- Run the checker against the example/reference outputs to establish the expected command and score format.
- Confirm Java, Maven wrapper, Node, and npm versions.

### Phase 2 — Build the offline-first extraction core

- Define catalog, document, extraction result, provenance, and model-client types.
- Implement generic catalog validation and provenance offset checking.
- Implement fixture replay before network integration.
- Produce deterministic outputs for D01–D08 and verify schema compliance.
- Add unit tests for each field type, statuses, date normalization, quote offsets, conflicts, and catalog additions.

### Phase 3 — Add provider integration

- Implement one provider behind the model-client interface.
- Read API credentials only from environment variables.
- Record sanitized requests and responses under `fixtures/`.
- Add retries/rate limiting and a clear failure path.
- Make `replay.sh` rebuild outputs from fixtures, documents, and an optional catalog argument with no network.

### Phase 4 — API and UI

- Expose catalog and document/output resources through the three required endpoints.
- Build the review screen from API data only.
- Implement provenance highlighting and field-to-quote scrolling.
- Add responsive layout, status/confidence hierarchy, and intentional empty/error states.
- Run `npx tsc --noEmit`, frontend tests, and backend tests offline after dependencies are installed.

### Phase 5 — Verification and handoff

- Run `replay.sh` and compare its JSON outputs with committed `out/`.
- Run the checker and paste its output into `NOTES.md`.
- Manually spot-check provenance for every document and risky/low-confidence values.
- Test a changed catalog field/new field to prove catalog generality.
- Verify the README starts the UI and backend from fixtures without a key.
- Search the repository for secrets before submission.

## 6. Acceptance checklist

- [ ] Every core document has `out/<DOCUMENT_ID>.json`.
- [ ] Every emitted case contains every catalog field.
- [ ] Every extracted value has valid value, confidence, and provenance.
- [ ] Unknown/conflict results do not contain a value.
- [ ] No-case documents have intentional flags and an empty `cases` array.
- [ ] Replay requires no key or network and reproduces committed output exactly as JSON.
- [ ] Model provider can be switched by configuration.
- [ ] No API key is committed.
- [ ] API endpoints return catalog-driven data.
- [ ] UI supports side-by-side review, highlighting, scrolling, status, confidence, multi-case, loading, empty, and error states.
- [ ] UI contains no hard-coded field IDs.
- [ ] Backend tests, frontend tests, and TypeScript checks pass.
- [ ] `README.md` and `NOTES.md` explain commands, choices, limitations, AI use, and the UI design prompt.

## 7. Risk register and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Model guesses an unstated value | High scoring and reviewer risk | Conservative prompt, generic validator, unknown-by-default policy |
| Provenance quote is paraphrased or offset incorrectly | High | Locate/verify quote against the original `.txt` before accepting |
| Catalog change breaks pipeline/UI | High | Catalog-driven types, generic renderer, changed-catalog replay test |
| Free-tier request limits | Medium | Fixtures, replay mode, bounded retries, rate limiting, small deterministic requests |
| Long document exceeds context | Medium | Deterministic chunking with original offsets and aggregation |
| Date convention ambiguity | Medium | Use document context; lower confidence for computed/ambiguous dates |
| Multiple patients are merged | High | Explicit case-identification pass before field extraction |
| UI hides risky fields | High | Prominent status/confidence badges, filtering or visual priority for unknown/conflict/low confidence |

## 8. Stretch priorities

Only attempt stretch work after the core replay, provenance, API, and review workflow are reliable. Highest-value order:

1. Review actions and progress, because they complete the human-in-the-loop workflow.
2. Keyboard navigation and click-to-select provenance, because they improve reviewer speed.
3. Stretch-document processing, including safely flagging image-only S03 as unsupported if vision extraction is not reliable.
4. Duplicate detection and side-by-side comparison.

## 9. Decisions to document in `NOTES.md`

- Provider and model selected, including why it was suitable for the free-tier/time constraints.
- Prompt structure and whether/how documents were chunked.
- Parsing strategy and how malformed model responses are handled.
- Validation and confidence calibration policy.
- How fixtures are sanitized and replayed.
- Which documents/fields remain uncertain and why.
- AI tools used, including the exact UI design prompt requested by the brief.
- Missing features, known limitations, and follow-up improvements.
