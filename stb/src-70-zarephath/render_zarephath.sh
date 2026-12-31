#!/bin/bash
# chunked, resumable render of the Zarephath episode: finished chunks are skipped, then joined + muxed with the voice
cd /root/bible-shorts
mkdir -p out/zarephath
TOTAL=$(node -e "const w=require('./public/episodes/70-zarephath/words.json');console.log(Math.ceil((w.duration+0.3)*30))")
CH=200
START=$(date +%s)
for ((a=0; a<TOTAL; a+=CH)); do
  b=$((a+CH-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  f=$(printf "out/zarephath/c%04d.mp4" $a)
  [ -f "$f" ] && continue
  if [ $(( $(date +%s) - START )) -gt 4500 ]; then echo "$(date +%T) pause before $a" >> out/zarephath/log.txt; exit 3; fi
  echo "$(date +%T) start $a-$b" >> out/zarephath/log.txt
  npx remotion render src/index.ts zarephath out/zarephath/tmp.mp4 --frames=$a-$b --muted --props='{"off":{"audio":true}}' --gl=swangle --crf=17 --log=error --timeout=240000 --concurrency=1 >> out/zarephath/render.log 2>&1 && mv out/zarephath/tmp.mp4 "$f" && echo "$(date +%T) done $a-$b" >> out/zarephath/log.txt || { echo "$(date +%T) FAIL $a-$b" >> out/zarephath/log.txt; exit 1; }
done
ls out/zarephath/c*.mp4 | sed "s/^/file '/; s/$/'/; s/file 'out\/zarephath\//file '/" > out/zarephath/list.txt
ffmpeg -y -loglevel error -i public/episodes/70-zarephath/voice.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7,apad" -ar 48000 -t 70 out/zarephath/voice_n.wav
ffmpeg -y -loglevel error -f concat -safe 0 -i out/zarephath/list.txt -i out/zarephath/voice_n.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/zarephath.mp4
echo "$(date +%T) ALL DONE $TOTAL" >> out/zarephath/log.txt
