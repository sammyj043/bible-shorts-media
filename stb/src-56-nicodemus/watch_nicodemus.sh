#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/nicodemus/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/nicodemus/fix
while true; do
  for f in out/nicodemus/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/nicodemus/watch.log
    [ -n "$g" ] && node tools/refr.mjs nicodemus out/nicodemus/fix "$g" >> out/nicodemus/watch.log 2>&1
  done
  grep -q "ALL DONE" out/nicodemus/log.txt 2>/dev/null && [ $(ls out/nicodemus/c*.mp4 | wc -l) -eq $(ls out/nicodemus/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/nicodemus/watch.log; break; }
  sleep 60
done
