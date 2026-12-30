#!/bin/bash
# splice re-rendered glitch frames (out/legion/fix/f_NNNNN.jpg, 1-based) into out/legion.mp4 -> out/legion_fixed.mp4
cd /root/bible-shorts; rm -rf out/legion/seq; mkdir -p out/legion/seq
ffmpeg -y -loglevel error -i out/legion.mp4 -q:v 2 out/legion/seq/f_%05d.jpg
cp out/legion/fix/f_*.jpg out/legion/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/legion/seq/f_%05d.jpg -i out/legion.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/legion_fixed.mp4
echo done
