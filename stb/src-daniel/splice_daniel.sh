#!/bin/bash
# splice re-rendered glitch frames (out/daniel/fix/f_NNNNN.jpg, 1-based) into out/daniel.mp4 -> out/daniel_fixed.mp4
cd /root/bible-shorts; rm -rf out/daniel/seq; mkdir -p out/daniel/seq
ffmpeg -y -loglevel error -i out/daniel.mp4 -q:v 2 out/daniel/seq/f_%05d.jpg
cp out/daniel/fix/f_*.jpg out/daniel/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/daniel/seq/f_%05d.jpg -i out/daniel.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/daniel_fixed.mp4
echo done
