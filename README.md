# Case Intake Exercise

This implementation is offline-first and uses the local LM Studio OpenAI-compatible API when available.

## Run from fixtures

```powershell
python app.py build
python app.py serve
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

The optional first argument is an alternate catalog path. The pipeline validates every recorded value against the supplied catalog and emits `unknown` when a field is missing or invalid.

## Design

The catalog drives field extraction, validation, API output, and UI rendering. The UI is intentionally dependency-free so it can be reviewed without an npm install; the model boundary is LM Studio's OpenAI-compatible HTTP API.
