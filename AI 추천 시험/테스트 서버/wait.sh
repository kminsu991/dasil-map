#!/bin/bash
# prints unanswered requests younger than 55s; returns after 9 min or at the time in the file deadline (epoch seconds), if there is one
cd "$(dirname "$0")"; end=$((SECONDS+540))
while [ $SECONDS -lt $end ]; do
  [ -e deadline ] && [ "$(date +%s)" -ge "$(cat deadline)" ] && { echo "TIME IS UP: stop and report"; exit; }
  found=0; now=$(date +%s)
  for f in req/*.json; do [ -e "$f" ] || continue; i=$(basename "$f" .json); [ -e "ans/$i.json" ] && continue
    [ $((now-$(stat -c %Y "$f"))) -gt 55 ] && { rm -f "$f"; continue; }
    echo "REQUEST $i"; cat "$f"; echo; found=$((found+1)); [ $found -ge 6 ] && break; done
  [ $found -gt 0 ] && exit; sleep .5
done
echo "NO REQUEST YET: run me again"
