#!/bin/bash
# splice re-rendered glitch frames (out/esther/fix/f_NNNNN.jpg, 1-based) into out/esther.mp4 -> out/esther_fixed.mp4
cd /root/bible-shorts; rm -rf out/esther/seq; mkdir -p out/esther/seq
ffmpeg -y -loglevel error -i out/esther.mp4 -q:v 2 out/esther/seq/f_%05d.jpg
cp out/esther/fix/f_*.jpg out/esther/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/esther/seq/f_%05d.jpg -i out/esther.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/esther_fixed.mp4
echo done
