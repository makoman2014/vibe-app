#!/usr/bin/env bash
# Triggers Render deploy hooks. Usage: render-deploy.sh <hook-url>...
# Hook URLs contain a secret key: they come from GitHub secrets and are never printed.
set -euo pipefail
if [ "$#" -eq 0 ]; then
  echo "No deploy hooks given (set the RENDER_HOOK_* secrets, see docs/DEPLOYMENT.md)" >&2
  exit 1
fi
n=0
for hook in "$@"; do
  n=$((n + 1))
  code=$(curl -sS -o /dev/null -w '%{http_code}' -X POST --retry 3 --retry-delay 5 "$hook")
  if [ "$code" -lt 200 ] || [ "$code" -ge 300 ]; then
    echo "Deploy hook #$n failed with HTTP $code" >&2
    exit 1
  fi
  echo "Deploy hook #$n accepted"
done
