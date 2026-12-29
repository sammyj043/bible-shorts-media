#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/choir/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/choir/fix
while true; do
  for f in out/choir/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/choir/watch.log
    [ -n "$g" ] && node tools/refr.mjs choir out/choir/fix "$g" >> out/choir/watch.log 2>&1
  done
  grep -q "ALL DONE" out/choir/log.txt 2>/dev/null && [ $(ls out/choir/c*.mp4 | wc -l) -eq $(ls out/choir/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/choir/watch.log; break; }
  sleep 60
done
