#!/bin/bash
# glitch watcher: checks each finished chunk, re-renders bad frames into out/ephesus/fix (f_{frame+1}.jpg)
cd /root/bible-shorts; mkdir -p out/ephesus/fix
while true; do
  for f in out/ephesus/c*.mp4; do
    [ -f "$f" ] || continue; a=$(basename $f .mp4 | sed 's/^c0*//'); a=${a:-0}
    [ -f "$f.chk" ] && continue
    bad=$(python3 tools/glitch.py "$f" | tail -1)
    g=""; for i in ${bad//,/ }; do g="$g,$((a+i))"; done; g=${g#,}
    echo "$a: $g" > "$f.chk"; echo "$(date +%T) chunk $a bad: $(echo $g | tr ',' '\n' | grep -c .)" >> out/ephesus/watch.log
    [ -n "$g" ] && node tools/refr.mjs ephesus out/ephesus/fix "$g" >> out/ephesus/watch.log 2>&1
  done
  grep -q "ALL DONE" out/ephesus/log.txt 2>/dev/null && [ $(ls out/ephesus/c*.mp4 | wc -l) -eq $(ls out/ephesus/c*.chk | wc -l) ] && { echo "WATCH DONE" >> out/ephesus/watch.log; break; }
  sleep 60
done
