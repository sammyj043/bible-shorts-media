#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/thomas/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/thomas/fix
while true; do
  for f in out/thomas/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/thomas/watch.log
    [ -n "$g" ] && node tools/refr.mjs thomas out/thomas/fix "$g" >> out/thomas/watch.log 2>&1
  done
  grep -q "ALL DONE" out/thomas/log.txt 2>/dev/null && [ $(ls out/thomas/c*.mp4 | wc -l) -eq $(ls out/thomas/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/thomas/watch.log; break; }
  sleep 60
done
