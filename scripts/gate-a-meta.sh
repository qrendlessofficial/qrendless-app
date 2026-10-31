#!/usr/bin/env bash
# Gate A (production): 40 random sitemap URLs (NR%42==1 | head -40).
# Zero pages OVER limits: title > 60 bytes / meta description > 155 bytes,
# measured on entity-decoded text. Exit 0 = PASS.
set -u
BASE="https://qrendless.pro"
UA="Mozilla/5.0 (compatible; GateA/1.0)"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

mapfile -t URLS < <(curl -s --max-time 30 -A "$UA" "$BASE/sitemap.xml" \
  | grep -o '<loc>[^<]*</loc>' | sed 's/<\/\?loc>//g' | awk 'NR%42==1' | head -40)

echo "sampled ${#URLS[@]} urls"
over=0; maxT=0; maxD=0
for u in "${URLS[@]}"; do
  html=$(curl -s --max-time 20 -A "$UA" "$u")
  t=$(printf '%s' "$html" | grep -o '<title>[^<]*</title>' | head -1 | sed 's/<\/\?title>//g' | sed 's/&amp;/\&/g; s/&lt;/</g; s/&gt;/>/g; s/&#39;/'"'"'/g; s/&quot;/"/g')
  d=$(printf '%s' "$html" | grep -o '<meta name="description" content="[^"]*"' | head -1 | sed 's/<meta name="description" content="//; s/"$//' | sed 's/&amp;/\&/g; s/&lt;/</g; s/&gt;/>/g; s/&#39;/'"'"'/g; s/&quot;/"/g')
  tl=${#t}; dl=${#d}
  [ "$tl" -gt "$maxT" ] && maxT=$tl
  [ "$dl" -gt "$maxD" ] && maxD=$dl
  if [ "$tl" -gt 60 ] || [ "$dl" -gt 155 ]; then
    over=$((over+1))
    echo "OVER  t=$tl d=$dl  $u"
    [ "$tl" -gt 60 ] && echo "      title: $t"
    [ "$dl" -gt 155 ] && echo "      desc:  ${d:0:180]}…"
  fi
done
echo "──"
echo "max title len: $maxT / 60"
echo "max desc len:  $maxD / 155"
echo "pages over limit: $over / ${#URLS[@]}"
[ "$over" -eq 0 ] && echo "GATE A PASS" || echo "GATE A FAIL"
exit $([ "$over" -eq 0 ] && echo 0 || echo 1)
