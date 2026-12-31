#!/bin/bash
# chunked, resumable render of the Visit episode
# chunked, resumable render of the Visit episode: finished chunks are skipped, then joined + muxed with the voice
cd /root/bible-shorts
mkdir -p out/visit
TOTAL=$(node -e "const w=require('./public/episodes/65-visit/words.json');console.log(Math.ceil((w.duration+0.3)*30))")
CH=200
START=$(date +%s)
for ((a=0; a<TOTAL; a+=CH)); do
  b=$((a+CH-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  f=$(printf "out/visit/c%04d.mp4" $a)
  [ -f "$f" ] && continue
  if [ $(( $(date +%s) - START )) -gt 4500 ]; then echo "$(date +%T) pause before $a" >> out/visit/log.txt; exit 3; fi
  echo "$(date +%T) start $a-$b" >> out/visit/log.txt
  npx remotion render src/index.ts visit out/visit/tmp.mp4 --frames=$a-$b --muted --props='{"off":{"audio":true}}' --gl=swangle --crf=17 --log=error --timeout=240000 --concurrency=1 >> out/visit/render.log 2>&1 && mv out/visit/tmp.mp4 "$f" && echo "$(date +%T) done $a-$b" >> out/visit/log.txt || { echo "$(date +%T) FAIL $a-$b" >> out/visit/log.txt; exit 1; }
done
ls out/visit/c*.mp4 | sed "s/^/file '/; s/$/'/; s/file 'out\/visit\//file '/" > out/visit/list.txt
ffmpeg -y -loglevel error -i public/episodes/65-visit/voice.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7,apad" -ar 48000 -t 70 out/visit/voice_n.wav
ffmpeg -y -loglevel error -f concat -safe 0 -i out/visit/list.txt -i out/visit/voice_n.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/visit.mp4
echo "$(date +%T) ALL DONE $TOTAL" >> out/visit/log.txt
