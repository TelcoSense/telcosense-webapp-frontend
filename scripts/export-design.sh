#!/bin/bash
# Refresh the public files used by the app from the maintainer's design checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
design=vendor/telcosense-design
bun "$design/scripts/export-ui.mjs"
kit="$design/dist/telcosense"

mkdir -p src/ui src/assets public/assets
cp "$kit/ui/components.css" src/ui/
cp "$kit"/assets/{InterVariable.woff2,ChivoMono.ttf,telcosense-logo-v3.svg,favicon.svg,utko-dark.png,nextgenerationeu-dark.png,tacr.png} src/assets/
for license in Inter-LICENSE.txt ChivoMono-LICENSE.txt; do
    sed 's/[[:blank:]]*$//' "$kit/assets/$license" > "public/assets/$license"
done
