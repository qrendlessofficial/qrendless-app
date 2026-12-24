#!/usr/bin/env bash
# Gate A-full (production): scan ALL sitemap URLs; report every page with
# title > 60 bytes or meta description > 155 bytes (entity-decoded).
# Parallel fetch. Exit 0 = zero violations.
set -u
BASE="https://qrendless.pro"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
OUT="/tmp/gate-a-full.tsv"

curl -s --max-time 30 -A "$UA" "$BASE/sitemap.xml" \
  | grep -o '<loc>[^<]*</loc>' | sed 's/<\/\?loc>//g' > /tmp/gate-a-urls.txt
total=$(wc -l < /tmp/gate-a-urls.txt)
echo "scanning $total urls …"

measure() {
  u="$1"
  html=$(curl -s --max-time 20 -A "$UA" "$u") || { echo -e "FETCHFAIL\t0\t0\t$u"; return; }
  t=$(printf '%s' "$html" | grep -o '<title>[^<]*</title>' | head -1 | sed 's/<\/\?title>//g' | sed 's/&amp;/\&/g; s/&lt;/</g; s/&gt;/>/g; s/&#39;/'"'"'/g; s/&quot;/"/g')
  d=$(printf '%s' "$html" | grep -o '<meta name="description" content="[^"]*"' | head -1 | sed 's/<meta name="description" content="//; s/"$//' | sed 's/&amp;/\&/g; s/&lt;/</g; s/&gt;/>/g; s/&#39;/'"'"'/g; s/&quot;/"/g')
  echo -e "${#t}\t${#d}\t$u"
}
export -f measure
export UA

xargs -a /tmp/gate-a-urls.txt -P 12 -I{} bash -c 'measure "$@"' _ {} > "$OUT" 2>/dev/null

fetchfails=$(awk -F'\t' '$1=="FETCHFAIL"' "$OUT" | wc -l)
overs=$(awk -F'\t' '$1>60 || $2>155' "$OUT" | wc -l)
maxT=$(awk -F'\t' '{if($1>m)m=$1}END{print m}' "$OUT")
maxD=$(awk -F'\t' '{if($2>m)m=$2}END{print m}' "$OUT")
echo "──"
echo "fetched: $((total-fetchfails))/$total   fetch-fails: $fetchfails"
echo "max title: $maxT / 60    max desc: $maxD / 155"
echo "pages over limit: $overs"
if [ "$overs" -gt 0 ]; then
  echo "── offenders ──"
  awk -F'\t' '$1>60 || $2>155 {printf "t=%s d=%s  %s\n", $1, $2, $3}' "$OUT" | sort -rn
  echo "GATE A-FULL FAIL"
  exit 1
fi
echo "GATE A-FULL PASS"
