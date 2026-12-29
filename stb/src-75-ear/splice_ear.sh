#!/bin/bash
# splice re-rendered glitch frames (out/ear/fix/f_NNNNN.jpg, 1-based) into out/ear.mp4 -> out/ear_fixed.mp4
cd /root/bible-shorts; rm -rf out/ear/seq; mkdir -p out/ear/seq
ffmpeg -y -loglevel error -i out/ear.mp4 -q:v 2 out/ear/seq/f_%05d.jpg
cp out/ear/fix/f_*.jpg out/ear/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/ear/seq/f_%05d.jpg -i out/ear.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/ear_fixed.mp4
echo done
