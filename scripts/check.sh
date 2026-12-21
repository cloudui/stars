#!/bin/bash
# Everything that has to pass before the site is published: the tests, the build, and the built pages.
# Run it with "npm run check". deploy.yml runs it on every push, and publishes only if it passes.
cd "$(dirname "$0")/.." || exit 1
failed=()

[ -d node_modules ] || npm ci --no-audit --no-fund || exit 1

node --test tests/*.test.mjs || failed+=("tests")
if npm run build --silent -- --logLevel error; then
  node scripts/check-dist.mjs || failed+=("built pages")
else
  failed+=("build")
fi

if [ ${#failed[@]} -gt 0 ]; then
  echo; echo "FAILED:"; printf '  %s\n' "${failed[@]}"
  exit 1
fi
echo; echo "All checks passed."
