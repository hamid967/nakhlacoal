#!/usr/bin/env bash
# Rebuild the Chinese heading font from the characters used in the dictionaries.
# Needs: pip install fonttools brotli
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
(cd "$tmp" && npm pack @expo-google-fonts/noto-serif-sc@0.4.4 >/dev/null && tar xzf ./*.tgz)
cat src/i18n/locales/zh.json src/i18n/locales/content.zh.json > "$tmp/chars.txt"
echo "中文" >> "$tmp/chars.txt"
pyftsubset "$tmp/package/600SemiBold/NotoSerifSC_600SemiBold.ttf" \
  --text-file="$tmp/chars.txt" --flavor=woff2 --layout-features='kern,locl' \
  --output-file=src/i18n/fonts/nakhla-serif-sc.woff2
