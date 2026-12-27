#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
cd "$PROJECT_ROOT"
exec python3 "$PROJECT_ROOT/tools/serve.py" --host "${HOST:-127.0.0.1}" --port "${PORT:-8787}"
