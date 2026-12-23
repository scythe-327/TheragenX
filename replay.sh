#!/usr/bin/env sh
set -eu
CATALOG="${1:-catalog/field_catalog.json}"
python app.py build --catalog "$CATALOG" --documents documents --fixtures fixtures --out out
