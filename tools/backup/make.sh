#!/usr/bin/env bash
# A full copy of Karlo_design, proved by restoring it: tools/backup/make.sh <out dir>
# → karlo-design-full.bundle (everything + the whole history), karlo-design-files.zip (the site as it is now), SHA256.txt, INFO.md
# How to use the copies: docs/RESTORE.md
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"; out=${1:?where to}; mkdir -p "$out"; out=$(cd "$out" && pwd); rm -f "$out"/karlo-design-* "$out"/SHA256.txt "$out"/INFO.md
[ "$(git rev-parse --is-shallow-repository)" = false ] || { echo "no full history here"; exit 1; }
# keys must never travel in a copy
bad=$(git ls-files | grep -iE '\.(p12|jks|keystore|pem)$|(^|/)(\.env|\.dev\.vars)$' || true); [ -z "$bad" ] || { echo "a key file is in the repository: $bad"; exit 1; }
git bundle create "$out/karlo-design-full.bundle" HEAD $(git show-ref --verify --quiet refs/heads/main && echo main) 2>/dev/null
git archive --format=zip --prefix=karlo_design/ -o "$out/karlo-design-files.zip" HEAD
# the proof: both copies are opened again and compared with the original, file by file
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; tree=$(git rev-parse 'HEAD^{tree}')
git clone -q "$out/karlo-design-full.bundle" "$tmp/a"; [ "$(git -C "$tmp/a" rev-parse 'HEAD^{tree}')" = "$tree" ] || { echo "the bundle differs"; exit 1; }
[ "$(git -C "$tmp/a" rev-list --count HEAD)" = "$(git rev-list --count HEAD)" ] || { echo "history is not whole"; exit 1; }
unzip -q "$out/karlo-design-files.zip" -d "$tmp/b"; diff -r --exclude=.git "$tmp/a" "$tmp/b/karlo_design" >/dev/null || { echo "the zip differs"; exit 1; }
for f in CLAUDE.md docs/RESTORE.md docs/STATE.md index.html assets/js/site.js assets/data/catalog.json apps-script/Code.gs core/app.mjs; do [ -s "$tmp/a/$f" ] || { echo "missing: $f"; exit 1; }; done
(cd "$out" && sha256sum karlo-design-full.bundle karlo-design-files.zip > SHA256.txt)
cat > "$out/INFO.md" <<I
Копия Karlo_design · $(date -u +%d.%m.%Y)
Состояние: $(git rev-parse --short HEAD) — $(git log -1 --format=%s)
Файлов: $(git ls-files | wc -l) · шагов истории: $(git rev-list --count HEAD)
Копия открыта заново и сверена с оригиналом: совпадает.

- karlo-design-files.zip — сайт целиком, как он есть сейчас
- karlo-design-full.bundle — то же самое и вся история

Как восстановить: docs/RESTORE.md внутри архива.
I
cat "$out/INFO.md"; ls -la "$out" | awk 'NR>1{print $5,$9}'
