#!/bin/bash
# Mac / Linux / Git Bash:  bash build.sh        -> data/ -> out/
#                          bash build.sh demo   -> demo/ -> out/demo/
set -euo pipefail
export LC_ALL=C
cd "$(dirname "$0")"
SRC=data; OUT=out
if [ "${1:-}" = demo ]; then SRC=demo; OUT=out/demo; fi
for f in people.json story.json; do [ -s "$SRC/$f" ] || { echo "No file: $SRC/$f" >&2; exit 1; }; done
mkdir -p "$OUT"

json() { # id, file
  printf '<script type="application/json" id="%s">\n' "$1"; sed 's#</#<\\/#g' "$2"; printf '\n</script>\n'; }
images() { # folders
  printf '<script>window.__IMG={'
  local d f m
  for d in "$@"; do [ -d "$d" ] || continue
    for f in "$d"/*; do
      case "$f" in *.jpg|*.jpeg|*.JPG|*.JPEG) m=jpeg;; *.png|*.PNG) m=png;; *.webp) m=webp;; *) continue;; esac
      printf '"%s":"data:image/%s;base64,' "$(basename "$f")" "$m"; base64 < "$f" | tr -d '\r\n'; printf '",\n'
    done
  done
  printf '};</script>\n'; }
page() { # full | public
  while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in
      '<!-- @style -->') echo '<style>'; cat site/style.css; echo '</style>';;
      '<!-- @data -->')
        json d-people "$SRC/people.json"; json d-story "$SRC/story.json"
        if [ "$1" = full ]; then
          if [ -s "$SRC/private.json" ]; then json d-private "$SRC/private.json"; else echo '<script type="application/json" id="d-private">{}</script>'; fi
          images "$SRC/img" "$SRC/img-private"
        else images "$SRC/img"; fi;;
      '<!-- @app -->') echo '<script>'; cat site/app.js; echo '</script>';;
      *) printf '%s\n' "$line";;
    esac
  done < site/index.html; }

page public > "$OUT/public.html"
page full > "$OUT/full.html"
echo "OK: $OUT/public.html $(( $(wc -c < "$OUT/public.html") / 1024 )) KB, $OUT/full.html $(( $(wc -c < "$OUT/full.html") / 1024 )) KB"
