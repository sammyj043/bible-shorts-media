#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/legion/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/legion/fix
while true; do
  for f in out/legion/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/legion/watch.log
    [ -n "$g" ] && node tools/refr.mjs legion out/legion/fix "$g" >> out/legion/watch.log 2>&1
  done
  grep -q "ALL DONE" out/legion/log.txt 2>/dev/null && [ $(ls out/legion/c*.mp4 | wc -l) -eq $(ls out/legion/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/legion/watch.log; break; }
  sleep 60
done
