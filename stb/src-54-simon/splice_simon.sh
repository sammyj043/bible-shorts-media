#!/bin/bash
# splice re-rendered glitch frames (out/simon/fix/f_NNNNN.jpg, 1-based) into out/simon.mp4 -> out/simon_fixed.mp4
cd /root/bible-shorts; rm -rf out/simon/seq; mkdir -p out/simon/seq
ffmpeg -y -loglevel error -i out/simon.mp4 -q:v 2 out/simon/seq/f_%05d.jpg
cp out/simon/fix/f_*.jpg out/simon/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/simon/seq/f_%05d.jpg -i out/simon.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/simon_fixed.mp4
echo done
