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

- The UI is a dependency-free implementation rather than the requested React 19/TypeScript application.
- The Java pipeline currently performs one model request per document and does not yet implement chunking, retry/backoff, or provider rate limiting.
- Review edit validation should be expanded to reject values outside the catalog before persistence.
- Keyboard navigation, click-to-select highlights, duplicate comparison, and full review progress are not complete.
