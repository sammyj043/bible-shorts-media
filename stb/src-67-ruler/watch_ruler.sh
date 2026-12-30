#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/ruler/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/ruler/fix
while true; do
  for f in out/ruler/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/ruler/watch.log
    [ -n "$g" ] && node tools/refr.mjs ruler out/ruler/fix "$g" >> out/ruler/watch.log 2>&1
  done
  grep -q "ALL DONE" out/ruler/log.txt 2>/dev/null && [ $(ls out/ruler/c*.mp4 | wc -l) -eq $(ls out/ruler/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/ruler/watch.log; break; }
  sleep 60
done
