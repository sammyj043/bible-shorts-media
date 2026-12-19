#!/bin/bash
# splice re-rendered glitch frames (out/ephesus/fix/f_NNNNN.jpg, 1-based) into out/ephesus.mp4 -> out/ephesus_fixed.mp4
cd /root/bible-shorts; rm -rf out/ephesus/seq; mkdir -p out/ephesus/seq
ffmpeg -y -loglevel error -i out/ephesus.mp4 -q:v 2 out/ephesus/seq/f_%05d.jpg
cp out/ephesus/fix/f_*.jpg out/ephesus/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/ephesus/seq/f_%05d.jpg -i out/ephesus.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/ephesus_fixed.mp4
echo done
