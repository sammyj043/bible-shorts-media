#!/bin/bash
# splice re-rendered glitch frames (out/lepers/fix/f_NNNNN.jpg, 1-based) into out/lepers.mp4 -> out/lepers_fixed.mp4
cd /root/bible-shorts; rm -rf out/lepers/seq; mkdir -p out/lepers/seq
ffmpeg -y -loglevel error -i out/lepers.mp4 -q:v 2 out/lepers/seq/f_%05d.jpg
cp out/lepers/fix/f_*.jpg out/lepers/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/lepers/seq/f_%05d.jpg -i out/lepers.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/lepers_fixed.mp4
echo done
