#!/bin/bash
# chunked, resumable render of the Martha episode
# chunked, resumable render of the Martha episode: finished chunks are skipped, then joined + muxed with the voice
cd /root/bible-shorts
mkdir -p out/martha
TOTAL=$(node -e "const w=require('./public/episodes/69-martha/words.json');console.log(Math.ceil((w.duration+0.3)*30))")
CH=200
START=$(date +%s)
for ((a=0; a<TOTAL; a+=CH)); do
  b=$((a+CH-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  f=$(printf "out/martha/c%04d.mp4" $a)
  [ -f "$f" ] && continue
  if [ $(( $(date +%s) - START )) -gt 4500 ]; then echo "$(date +%T) pause before $a" >> out/martha/log.txt; exit 3; fi
  echo "$(date +%T) start $a-$b" >> out/martha/log.txt
  npx remotion render src/index.ts martha out/martha/tmp.mp4 --frames=$a-$b --muted --props='{"off":{"audio":true}}' --gl=swangle --crf=17 --log=error --timeout=240000 --concurrency=1 >> out/martha/render.log 2>&1 && mv out/martha/tmp.mp4 "$f" && echo "$(date +%T) done $a-$b" >> out/martha/log.txt || { echo "$(date +%T) FAIL $a-$b" >> out/martha/log.txt; exit 1; }
done
ls out/martha/c*.mp4 | sed "s/^/file '/; s/$/'/; s/file 'out\/martha\//file '/" > out/martha/list.txt
ffmpeg -y -loglevel error -i public/episodes/69-martha/voice.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7,apad" -ar 48000 -t 70 out/martha/voice_n.wav
ffmpeg -y -loglevel error -f concat -safe 0 -i out/martha/list.txt -i out/martha/voice_n.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/martha.mp4
echo "$(date +%T) ALL DONE $TOTAL" >> out/martha/log.txt
