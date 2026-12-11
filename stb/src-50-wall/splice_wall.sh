#!/bin/bash
# splice re-rendered glitch frames (out/wall/fix/f_NNNNN.jpg, 1-based) into out/wall.mp4 -> out/wall_fixed.mp4
cd /root/bible-shorts; rm -rf out/wall/seq; mkdir -p out/wall/seq
ffmpeg -y -loglevel error -i out/wall.mp4 -q:v 2 out/wall/seq/f_%05d.jpg
cp out/wall/fix/f_*.jpg out/wall/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/wall/seq/f_%05d.jpg -i out/wall.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/wall_fixed.mp4
echo done
