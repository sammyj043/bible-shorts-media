#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/sheet/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/sheet/fix
while true; do
  for f in out/sheet/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/sheet/watch.log
    [ -n "$g" ] && node tools/refr.mjs sheet out/sheet/fix "$g" >> out/sheet/watch.log 2>&1
  done
  grep -q "ALL DONE" out/sheet/log.txt 2>/dev/null && [ $(ls out/sheet/c*.mp4 | wc -l) -eq $(ls out/sheet/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/sheet/watch.log; break; }
  sleep 60
done
