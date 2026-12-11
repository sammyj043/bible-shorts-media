#!/bin/bash
# splice re-rendered glitch frames (out/lystra/fix/f_NNNNN.jpg, 1-based) into out/lystra.mp4 -> out/lystra_fixed.mp4
cd /root/bible-shorts; rm -rf out/lystra/seq; mkdir -p out/lystra/seq
ffmpeg -y -loglevel error -i out/lystra.mp4 -q:v 2 out/lystra/seq/f_%05d.jpg
cp out/lystra/fix/f_*.jpg out/lystra/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/lystra/seq/f_%05d.jpg -i out/lystra.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/lystra_fixed.mp4
echo done
