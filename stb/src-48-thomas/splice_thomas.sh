#!/bin/bash
# splice re-rendered glitch frames (out/thomas/fix/f_NNNNN.jpg, 1-based) into out/thomas.mp4 -> out/thomas_fixed.mp4
cd /root/bible-shorts; rm -rf out/thomas/seq; mkdir -p out/thomas/seq
ffmpeg -y -loglevel error -i out/thomas.mp4 -q:v 2 out/thomas/seq/f_%05d.jpg
cp out/thomas/fix/f_*.jpg out/thomas/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/thomas/seq/f_%05d.jpg -i out/thomas.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/thomas_fixed.mp4
echo done
