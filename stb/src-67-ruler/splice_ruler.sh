#!/bin/bash
# splice re-rendered glitch frames (out/ruler/fix/f_NNNNN.jpg, 1-based) into out/ruler.mp4 -> out/ruler_fixed.mp4
cd /root/bible-shorts; rm -rf out/ruler/seq; mkdir -p out/ruler/seq
ffmpeg -y -loglevel error -i out/ruler.mp4 -q:v 2 out/ruler/seq/f_%05d.jpg
cp out/ruler/fix/f_*.jpg out/ruler/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/ruler/seq/f_%05d.jpg -i out/ruler.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/ruler_fixed.mp4
echo done
