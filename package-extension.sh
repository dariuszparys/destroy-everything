#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

node -e '
  const fs = require("fs");
  const m = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
  if (m.manifest_version !== 3) throw new Error("Expected manifest_version 3");
  if ((m.description || "").length > 132) {
    throw new Error("manifest.json description exceeds 132 chars: " + m.description.length);
  }
  const refs = [
    ...Object.values(m.icons || {}),
    ...Object.values(m.action?.default_icon || {}),
    ...(m.web_accessible_resources || []).flatMap((r) => r.resources || []),
  ];
  for (const p of refs) {
    if (!fs.existsSync(p)) throw new Error("Missing referenced asset: " + p);
  }
'

node --check background.js content/audio.js content/fx.js content/bugs.js content/arena.js

VERSION="$(node -p 'require("./manifest.json").version')"
mkdir -p dist
OUTPUT="dist/destroy-everything-v${VERSION}.zip"
rm -f "$OUTPUT"

zip -r -q "$OUTPUT" \
  manifest.json \
  background.js \
  content \
  icons \
  -x "*.DS_Store" \
  -x "*/.DS_Store" \
  -x "Thumbs.db" \
  -x "*.map"

echo "Packaged: $OUTPUT ($(du -h "$OUTPUT" | cut -f1 | xargs))"
unzip -l "$OUTPUT"
