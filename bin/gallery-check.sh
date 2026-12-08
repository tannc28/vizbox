#!/usr/bin/env bash
# Render gallery.html, examples/*.html, starters/*.html, demos/*.html, index.html, and portal/builder.html
# in headless Chrome and verify that all <vz-*> tools actually draw.
#   gallery-check.sh            (uses google-chrome; CHROME=... to override)
set -euo pipefail

KIT="$(cd "$(dirname "$0")/.." && pwd)"
CHROME="${CHROME:-google-chrome}"
dom="$(mktemp)"
trap 'rm -f "$dom"' EXIT
fail=0

render() {
  "$CHROME" --headless=new --no-sandbox --disable-gpu --enable-unsafe-swiftshader \
    --virtual-time-budget=15000 --dump-dom "file://$1?eager" 2>/dev/null > "$dom"   # ?eager: headless never scrolls, so load everything
}
count() { { grep -oE "$1" "$dom" || true; } | wc -l | tr -d ' '; }   # zero matches is a result, not an error
need() { [ "$2" -ge "$3" ] || { echo "  FAIL $1: $4 (got $2, need >= $3)"; fail=1; }; }

render "$KIT/gallery.html"
errors=$(count 'class="[^"]*\bvz-error\b')
echo "gallery: errors=$errors mermaid-svg=$(count '<svg[^>]*id="mermaid') flow-node=$(count 'class="df-node') scene-svg=$(count 'class="vzsc-stage') diagram-svg=$(count 'class="vzdg-svg') map-canvas=$(count 'maplibregl-canvas"')"
[ "$errors" -eq 1 ] || { echo "  FAIL gallery: expected exactly 1 error block (the intentional one in the Errors section), got $errors"; fail=1; }
need gallery "$(count '<svg[^>]*id="mermaid')" 1 "no Mermaid diagram rendered"
need gallery "$(count 'class="df-node')" 1 "vz-flow drew no nodes"
need gallery "$(count 'class="vzsc-stage')" 1 "vz-scene drew no SVG"
need gallery "$(count 'class="vzill-svg')" 3 "vz-illust did not render offline illustrations"
need gallery "$(count 'class="vzdg-svg')" 1 "vz-diagram drew no SVG"
need gallery "$(count 'class="vzst-ctrl')" 1 "vz-state/vz-slider did not render"
need gallery "$(count 'class="vzpv-frame')" 1 "vz-preview did not create sandbox iframe"
need gallery "$(count 'maplibregl-canvas"')" 1 "vz-map created no MapLibre canvas"
need gallery "$(count '<vz-table[^>]*><div class="[a-z]*"><table')" 1 "vz-table rendered no table"
need gallery "$(count 'class="[^"]*\bvz-md\b')" 1 "the Markdown block was not rendered"
need gallery "$(count 'class="marks"')" 1 "vz-vega drew no chart"
need gallery "$(count 'class="dd-panel')" 2 "vz-drawer built no panel"
need gallery "$(count 'class="dd-open"')" 2 "vz-drawer put no open button on its target"
need gallery "$(count 'ap-player')" 1 "vz-cast created no player"
need gallery "$(count 'class="dcron-say"')" 2 "vz-cron explained fewer than 2 expressions"
need gallery "$(count '<vz-tour><button')" 1 "vz-tour has no button"
need gallery "$(count 'class="katex')" 1 "Markdown maths did not render"
need gallery "$(count 'footnote')" 1 "Markdown footnotes did not render"
need gallery "$(count 'class="dapi-card"')" 1 "vz-api did not render"
need gallery "$(count 'class="dtree-card"')" 1 "vz-tree did not render"
need gallery "$(count 'class="dsch-card"')" 2 "vz-schema did not render both cards"
need gallery "$(count 'class="vzkpi-spark')" 3 "vz-kpi did not render sparklines"
need gallery "$(count 'dcmd-btn')" 1 "vz-copy-md did not render"
need gallery "$(count 'class="vzco-head"')" 2 "vz-callout did not render callouts"
need gallery "$(count 'class="vzcd-grid"')" 1 "vz-cards did not render card grid"
need gallery "$(count 'class="vzcd-card')" 3 "vz-cards did not render cards"
need gallery "$(count 'class="vzcmd-card"')" 1 "vz-command did not render command bar"
need gallery "$(count 'class="ds-list"')" 1 "vz-steps[static] did not render static rail"

for page in "$KIT"/examples/*.html; do
  render "$page"
  name="examples/$(basename "$page")"
  errs=$(count 'class="[^"]*\bvz-error\b')
  echo "$name: errors=$errs toc-link=$(count 'class="l[23]"') page=$(count 'class="page')"
  [ "$errs" -eq 0 ] || { echo "  FAIL $name: shows an error block"; fail=1; }
  need "$name" "$(count 'class="page')" 1 "the page frame was not built"
  need "$name" "$(count 'class="l[23]"')" 1 "the contents sidebar is empty"
  [ "$(count '<main></main>')" -eq 0 ] || { echo "  FAIL $name: main is empty"; fail=1; }
done

for page in "$KIT"/starters/*.html; do
  render "$page"
  name="starters/$(basename "$page")"
  errs=$(count 'class="[^"]*\bvz-error\b')
  echo "$name: errors=$errs svgs=$(count '<svg ')"
  [ "$errs" -eq 0 ] || { echo "  FAIL $name: shows an error block"; fail=1; }
  if [ "$(basename "$page")" = "headless-blog.html" ]; then
    [ "$(count 'class="toc"')" -eq 0 ] || { echo "  FAIL $name: headless mode injected a .toc sidebar"; fail=1; }
    [ "$(count 'data-vz-base-css')" -eq 0 ] || { echo "  FAIL $name: headless mode loaded base shell CSS"; fail=1; }
    [ "$(count 'data-vz-shell-css')" -eq 0 ] || { echo "  FAIL $name: headless mode loaded page shell CSS"; fail=1; }
    need "$name" "$(count 'class="vzsc-stage')" 1 "headless-blog did not render vz-scene"
    need "$name" "$(count 'class="vzdg-svg')" 1 "headless-blog did not render vz-diagram"
  fi
done

for page in "$KIT"/demos/*.html "$KIT"/index.html "$KIT"/portal/builder.html; do
  render "$page"
  name="${page#"$KIT"/}"
  errs=$(count 'class="[^"]*\bvz-error\b')
  echo "$name: errors=$errs svgs=$(count '<svg ')"
  [ "$errs" -eq 0 ] || { echo "  FAIL $name: shows an error block"; fail=1; }
  need "$name" "$(count '<svg ')" 1 "$name rendered no SVG graphics"
done

exit $fail
