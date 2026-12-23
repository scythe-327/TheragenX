# Case Intake Exercise

This implementation is offline-first, with a Java 21/Spring Boot 3 backend and a browser review UI. It uses the local LM Studio OpenAI-compatible API when available.

## Java/Spring Boot

Prerequisites: Java 21 and Maven 3.9+.

```powershell
mvn spring-boot:run
```

The Spring API serves `GET /api/catalog`, `GET /api/documents`, and `GET /api/documents/{id}` on port 8080. The UI is available at http://localhost:8080/.

For Java pipeline replay, add `-Dcase-intake.pipeline=true` to the IntelliJ Spring Boot VM options. It reads `fixtures/` without network. To call LM Studio, set `LM_STUDIO_URL=http://127.0.0.1:1234/v1/chat/completions` and `LM_STUDIO_MODEL=mistralai/ministral-3-14b-reasoning` in the IntelliJ run configuration environment, then start its local server before launching.

Review edits use `PATCH /api/documents/{id}/cases/{caseIndex}/fields/{fieldId}` with JSON such as `{"status":"extracted","value":"female","note":"Accepted by reviewer"}`.

## Run from fixtures

```powershell
python app.py build
mvn spring-boot:run
```

Open http://127.0.0.1:8080.

## Run extraction with LM Studio

Start LM Studio's local server on `http://127.0.0.1:1234`, load a model, then run:

```powershell
python app.py build --lmstudio
```

The model responses are recorded in `fixtures/`; subsequent builds replay them without network access. Override the endpoint by adapting `lmstudio()` or setting the provider configuration in a future adapter.

## Replay

```sh
./replay.sh
```

`replay.sh` uses the Java/Spring pipeline and the committed `fixtures/` without contacting LM Studio. It regenerates `out/` from the recordings and catalog.

The optional first argument is an alternate catalog path. The pipeline validates every recorded value against the supplied catalog and emits `unknown` when a field is missing or invalid.

## Design

The catalog drives field extraction, validation, API output, and UI rendering. The UI is intentionally dependency-free so it can be reviewed without an npm install; the model boundary is LM Studio's OpenAI-compatible HTTP API.
