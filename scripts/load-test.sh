#!/usr/bin/env bash
# Tests de charge k6 contre la stack locale (npm run stack:up), sans installer k6 :
# le conteneur grafana/k6 rejoint le réseau Docker de la stack et vise Kong.
#
#   scripts/load-test.sh back-office smoke|load|stress|spike
#   scripts/load-test.sh rate-limits
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT="${1:-back-office}"
PROFILE="${2:-smoke}"
NETWORK="${STACK_NETWORK:-goodfood-local_default}"
IMAGE="${K6_IMAGE:-grafana/k6:1.4.2}"
RESULTS="$ROOT/load/results"

if [[ ! -f "$ROOT/load/$SCRIPT.js" ]]; then
  echo "Scénario inconnu : $SCRIPT (back-office, rate-limits)" >&2
  exit 1
fi
if ! docker network inspect "$NETWORK" >/dev/null 2>&1; then
  echo "Réseau $NETWORK introuvable : lancez d'abord npm run stack:up" >&2
  exit 1
fi

mkdir -p "$RESULTS"
STAMP="$(date +%Y%m%d-%H%M%S)"
NAME="$SCRIPT"
[[ "$SCRIPT" == "back-office" ]] && NAME="$SCRIPT-$PROFILE"

docker run --rm -i \
  --network "$NETWORK" \
  -v "$ROOT/load:/load:ro" \
  -v "$RESULTS:/results" \
  -e PROFILE="$PROFILE" \
  -e BASE_URL="${BASE_URL:-http://kong:8000}" \
  -e K6_NO_USAGE_REPORT=true \
  "$IMAGE" run \
  --summary-export "/results/$NAME-$STAMP.json" \
  "/load/$SCRIPT.js"
