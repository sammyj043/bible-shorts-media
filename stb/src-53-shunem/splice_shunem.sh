#!/bin/bash
# splice re-rendered glitch frames (out/shunem/fix/f_NNNNN.jpg, 1-based) into out/shunem.mp4 -> out/shunem_fixed.mp4
cd /root/bible-shorts; rm -rf out/shunem/seq; mkdir -p out/shunem/seq
ffmpeg -y -loglevel error -i out/shunem.mp4 -q:v 2 out/shunem/seq/f_%05d.jpg
cp out/shunem/fix/f_*.jpg out/shunem/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/shunem/seq/f_%05d.jpg -i out/shunem.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/shunem_fixed.mp4
echo done
