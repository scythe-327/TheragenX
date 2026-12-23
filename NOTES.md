# Implementation notes

## Verification

The supplied checker was run with:

```text
python tools/check.py --catalog catalog/field_catalog.json --answers answers --out out --docs documents
```

Latest result after LM Studio fixture generation:

```text
Field points: 54.0 / 64 (84.4%)
Wrong at confidence: high 1
Unknown, answer had one: 7
Case-count errors: 0
Provenance: 51 of 55 extracted fields grounded (92.7%)
```

The remaining scored issues are concentrated in conservative/incorrect model choices and short provenance quotes. They should be reviewed before submission rather than silently corrected with document-specific rules.

## Model and replay

The local model used was `mistralai/ministral-3-14b-reasoning` through LM Studio's OpenAI-compatible endpoint. Requests and raw model responses are stored under `fixtures/`. The Java pipeline accepts both the requested nested case shape and the model's flat `fields` response, normalizes provenance strings/objects into exact source spans, validates values against the catalog, and writes schema-shaped outputs.

Replay is offline: `replay.sh` runs the Java pipeline against the committed fixtures and source text. No API key is stored in the repository.

## Important decisions

- Unknown is preferred to an unsupported guess.
- Provenance is verified against the original `.txt` source before an extracted value is accepted.
- The catalog is read at runtime for field order, types, options, and validation.
- The API serves committed output files and does not require a database.
- Review edits use the PATCH endpoint and preserve the extraction JSON shape.

## Known limitations

- The React 19/TypeScript UI source is now present under `ui/`; it still needs `npm install` and a local `npm test`/`npm run build` verification.
- The Java pipeline currently performs one model request per document and does not yet implement chunking, retry/backoff, or provider rate limiting.
- Review edit validation should be expanded to reject values outside the catalog before persistence.
- Keyboard navigation, click-to-select highlights, duplicate comparison, and full review progress are not complete.

## UI design prompt

I asked the design model: “Design a calm, high-density two-pane reviewer screen for structured adverse-event intake. Keep the source report and catalog-driven fields visible together. Selecting a field must highlight and scroll to its exact evidence quote. Make unknown, conflict, and low-confidence values immediately visible. Use clear hierarchy, compact spacing, accessible contrast, intentional loading/error/empty states, and controls derived from field types. Support multiple cases without making the reviewer lose document context.”
