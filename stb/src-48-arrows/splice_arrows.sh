#!/bin/bash
# splice re-rendered glitch frames (out/arrows/fix/f_NNNNN.jpg, 1-based) into out/arrows.mp4 -> out/arrows_fixed.mp4
cd /root/bible-shorts; rm -rf out/arrows/seq; mkdir -p out/arrows/seq
ffmpeg -y -loglevel error -i out/arrows.mp4 -q:v 2 out/arrows/seq/f_%05d.jpg
cp out/arrows/fix/f_*.jpg out/arrows/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/arrows/seq/f_%05d.jpg -i out/arrows.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/arrows_fixed.mp4
echo done
