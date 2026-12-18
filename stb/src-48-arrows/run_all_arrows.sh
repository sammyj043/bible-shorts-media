#!/bin/bash
# relaunch the chunked render on exit 3 (pause) and once on a failure, until ALL DONE
cd /root/bible-shorts
mkdir -p out/arrows
fails=0
while true; do
  bash tools/render_arrows.sh; rc=$?
  if [ $rc -eq 0 ]; then echo "RUNALL finished" >> out/arrows/log.txt; break; fi
  if [ $rc -eq 3 ]; then continue; fi
  fails=$((fails+1)); rm -f out/arrows/tmp.mp4
  if [ $fails -ge 3 ]; then echo "RUNALL giving up" >> out/arrows/log.txt; break; fi
  sleep 5
done
