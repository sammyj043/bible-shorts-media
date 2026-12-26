#!/bin/bash
# splice re-rendered glitch frames (out/escape/fix/f_NNNNN.jpg, 1-based) into out/escape.mp4 -> out/escape_fixed.mp4
cd /root/bible-shorts; rm -rf out/escape/seq; mkdir -p out/escape/seq
ffmpeg -y -loglevel error -i out/escape.mp4 -q:v 2 out/escape/seq/f_%05d.jpg
cp out/escape/fix/f_*.jpg out/escape/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/escape/seq/f_%05d.jpg -i out/escape.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/escape_fixed.mp4
echo done
