#!/bin/bash
# splice re-rendered glitch frames (out/athens/fix/f_NNNNN.jpg, 1-based) into out/athens.mp4 -> out/athens_fixed.mp4
cd /root/bible-shorts; rm -rf out/athens/seq; mkdir -p out/athens/seq
ffmpeg -y -loglevel error -i out/athens.mp4 -q:v 2 out/athens/seq/f_%05d.jpg
cp out/athens/fix/f_*.jpg out/athens/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/athens/seq/f_%05d.jpg -i out/athens.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/athens_fixed.mp4
echo done
