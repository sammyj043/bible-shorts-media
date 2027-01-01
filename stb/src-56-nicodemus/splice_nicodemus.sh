#!/bin/bash
# splice re-rendered glitch frames (out/nicodemus/fix/f_NNNNN.jpg, 1-based) into out/nicodemus.mp4 -> out/nicodemus_fixed.mp4
cd /root/bible-shorts; rm -rf out/nicodemus/seq; mkdir -p out/nicodemus/seq
ffmpeg -y -loglevel error -i out/nicodemus.mp4 -q:v 2 out/nicodemus/seq/f_%05d.jpg
cp out/nicodemus/fix/f_*.jpg out/nicodemus/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/nicodemus/seq/f_%05d.jpg -i out/nicodemus.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/nicodemus_fixed.mp4
echo done
