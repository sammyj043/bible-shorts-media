#!/bin/bash
# relaunch the chunked render on exit 3 (pause) and once on a failure, until ALL DONE
cd /root/bible-shorts
mkdir -p out/uzziah
fails=0
while true; do
  bash tools/render_uzziah.sh; rc=$?
  if [ $rc -eq 0 ]; then echo "RUNALL finished" >> out/uzziah/log.txt; break; fi
  if [ $rc -eq 3 ]; then continue; fi
  fails=$((fails+1)); rm -f out/uzziah/tmp.mp4
  if [ $fails -ge 3 ]; then echo "RUNALL giving up" >> out/uzziah/log.txt; break; fi
  sleep 5
done
