#!/usr/bin/env sh
set -eu
CATALOG="${1:-catalog/field_catalog.json}"
JAR="target/case-intake-0.0.1-SNAPSHOT.jar"
if [ ! -f "$JAR" ]; then
  mvn -q -DskipTests package
fi
java -Dcase-intake.pipeline=true -Dcase-intake.pipeline-only=true -Dcase-intake.catalog="$CATALOG" -jar "$JAR"
