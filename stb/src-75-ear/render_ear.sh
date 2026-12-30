#!/bin/bash
# chunked, resumable render of the ear episode
# chunked, resumable render of the ear episode: finished chunks are skipped, then joined + muxed with the voice
cd /root/bible-shorts
mkdir -p out/ear
TOTAL=$(node -e "const w=require('./public/episodes/75-ear/words.json');console.log(Math.ceil((w.duration+0.3)*30))")
CH=200
START=$(date +%s)
for ((a=0; a<TOTAL; a+=CH)); do
  b=$((a+CH-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  f=$(printf "out/ear/c%04d.mp4" $a)
  [ -f "$f" ] && continue
  if [ $(( $(date +%s) - START )) -gt 4500 ]; then echo "$(date +%T) pause before $a" >> out/ear/log.txt; exit 3; fi
  echo "$(date +%T) start $a-$b" >> out/ear/log.txt
  npx remotion render src/index.ts Ear out/ear/tmp.mp4 --frames=$a-$b --muted --props='{"off":{"audio":true}}' --gl=swangle --crf=17 --log=error --timeout=240000 --concurrency=1 >> out/ear/render.log 2>&1 && mv out/ear/tmp.mp4 "$f" && echo "$(date +%T) done $a-$b" >> out/ear/log.txt || { echo "$(date +%T) FAIL $a-$b" >> out/ear/log.txt; exit 1; }
done
ls out/ear/c*.mp4 | sed "s/^/file '/; s/$/'/; s/file 'out\/ear\//file '/" > out/ear/list.txt
ffmpeg -y -loglevel error -i public/episodes/75-ear/voice.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7,apad" -ar 48000 -t 70 out/ear/voice_n.wav
ffmpeg -y -loglevel error -f concat -safe 0 -i out/ear/list.txt -i out/ear/voice_n.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/ear.mp4
echo "$(date +%T) ALL DONE $TOTAL" >> out/ear/log.txt
