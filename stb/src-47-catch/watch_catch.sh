#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/catch/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/catch/fix
while true; do
  for f in out/catch/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/catch/watch.log
    [ -n "$g" ] && node tools/refr.mjs catch out/catch/fix "$g" >> out/catch/watch.log 2>&1
  done
  grep -q "ALL DONE" out/catch/log.txt 2>/dev/null && [ $(ls out/catch/c*.mp4 | wc -l) -eq $(ls out/catch/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/catch/watch.log; break; }
  sleep 60
done
