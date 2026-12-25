#!/bin/bash
# splice re-rendered glitch frames (out/grass/fix/f_NNNNN.jpg, 1-based) into out/grass.mp4 -> out/grass_fixed.mp4
cd /root/bible-shorts; rm -rf out/grass/seq; mkdir -p out/grass/seq
ffmpeg -y -loglevel error -i out/grass.mp4 -q:v 2 out/grass/seq/f_%05d.jpg
cp out/grass/fix/f_*.jpg out/grass/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/grass/seq/f_%05d.jpg -i out/grass.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/grass_fixed.mp4
echo done
