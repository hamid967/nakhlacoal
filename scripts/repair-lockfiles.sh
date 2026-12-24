#!/usr/bin/env bash
set -euo pipefail

# Enterprise Lockfile & Verification Script — Palm Charcoal (nakhlacoal)
# Aligns Node 22 + npm lockfile (package-lock.json) and Bun lockfile (bun.lock),
# then executes full quality gates before pushing to GitHub / Netlify.

echo "==> Checking runtime versions"
node -v
npm -v

echo "==> Regenerating package-lock.json (npm)"
# NOTE: If @vitest/ui conflicts with vitest 3.x peer deps, align @vitest/ui to ^3.2.4 first.
npm install --package-lock-only --no-audit --no-fund

if command -v bun >/dev/null 2>&1; then
  echo "==> Refreshing bun.lock (bun)"
  bun install --lockfile-only
else
  echo "WARN: bun not found; skip bun.lock regeneration (install bun to sync bun.lock)."
fi

echo "==> Running typecheck"
npx tsc -p tsconfig.app.json --noEmit

echo "==> Running lint"
npx eslint . --quiet

echo "==> Running unit tests"
npm test

echo "==> Running production build"
npm run build

echo "==> OK: lockfiles and quality gates passed."
