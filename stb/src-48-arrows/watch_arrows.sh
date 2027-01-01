#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/arrows/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/arrows/fix
while true; do
  for f in out/arrows/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/arrows/watch.log
    [ -n "$g" ] && node tools/refr.mjs arrows out/arrows/fix "$g" >> out/arrows/watch.log 2>&1
  done
  grep -q "ALL DONE" out/arrows/log.txt 2>/dev/null && [ $(ls out/arrows/c*.mp4 | wc -l) -eq $(ls out/arrows/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/arrows/watch.log; break; }
  sleep 60
done
