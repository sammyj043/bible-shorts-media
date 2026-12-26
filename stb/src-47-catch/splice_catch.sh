#!/bin/bash
# splice re-rendered glitch frames (out/catch/fix/f_NNNNN.jpg, 1-based) into out/catch.mp4 -> out/catch_fixed.mp4
cd /root/bible-shorts; rm -rf out/catch/seq; mkdir -p out/catch/seq
ffmpeg -y -loglevel error -i out/catch.mp4 -q:v 2 out/catch/seq/f_%05d.jpg
cp out/catch/fix/f_*.jpg out/catch/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/catch/seq/f_%05d.jpg -i out/catch.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/catch_fixed.mp4
echo done
