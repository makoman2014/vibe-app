#!/usr/bin/env bash
# Waits until the API answers /v1/health/ready and /v1/health reports the expected
# git commit (the new version is live, migrations done). Fails after ~15 minutes.
# Usage: wait-healthy.sh <ready-url> <commit-sha>
set -euo pipefail
ready_url="$1"
expected="$2"
live_url="${ready_url%/ready}"
for i in $(seq 1 90); do
  if curl -fsS "$ready_url" >/dev/null 2>&1; then
    commit=$(curl -fsS "$live_url" | sed -n 's/.*"commit":"\([0-9a-f]*\)".*/\1/p')
    if [ "$commit" = "$expected" ]; then
      echo "Healthy and running $expected"
      exit 0
    fi
    echo "Ready, still running ${commit:-unknown} (waiting for $expected)"
  else
    echo "Not ready yet"
  fi
  sleep 10
done
echo "Timed out: the new version did not become healthy. Check the Render logs; Render keeps the previous version running if the deploy failed." >&2
exit 1
