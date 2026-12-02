#!/bin/sh
# Baut die App, prüft die Tests und lädt das Ergebnis in den Zweig gh-pages hoch.
# GitHub Pages zeigt diesen Zweig dann unter https://hoikurama.github.io/mein-tag/ an.
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PATH"

npm test
npm run build

ZIEL="$(mktemp -d)"
trap 'git worktree remove --force "$ZIEL" 2>/dev/null || true' EXIT

if git ls-remote --exit-code --heads origin gh-pages >/dev/null 2>&1; then
  git fetch -q origin gh-pages
  git worktree add -q -B gh-pages "$ZIEL" origin/gh-pages
else
  git worktree add -q --orphan -b gh-pages "$ZIEL"
fi

# Alten Inhalt ersetzen (ohne .git), neuen Build hineinkopieren
find "$ZIEL" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$ZIEL/"
touch "$ZIEL/.nojekyll"

cd "$ZIEL"
git add -A
if git diff --cached --quiet; then
  echo "Nichts Neues zu veröffentlichen."
else
  git commit -q -m "Veröffentlichung $(date +%Y-%m-%d)"
  git push -q origin gh-pages
  echo "Veröffentlicht. In 1–2 Minuten unter https://hoikurama.github.io/mein-tag/ sichtbar."
fi
