#!/bin/bash
# splice re-rendered glitch frames (out/choir/fix/f_NNNNN.jpg, 1-based) into out/choir.mp4 -> out/choir_fixed.mp4
cd /root/bible-shorts; rm -rf out/choir/seq; mkdir -p out/choir/seq
ffmpeg -y -loglevel error -i out/choir.mp4 -q:v 2 out/choir/seq/f_%05d.jpg
cp out/choir/fix/f_*.jpg out/choir/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/choir/seq/f_%05d.jpg -i out/choir.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/choir_fixed.mp4
echo done
