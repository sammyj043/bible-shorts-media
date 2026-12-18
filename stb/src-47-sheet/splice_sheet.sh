#!/bin/bash
# splice re-rendered glitch frames (out/sheet/fix/f_NNNNN.jpg, 1-based) into out/sheet.mp4 -> out/sheet_fixed.mp4
cd /root/bible-shorts; rm -rf out/sheet/seq; mkdir -p out/sheet/seq
ffmpeg -y -loglevel error -i out/sheet.mp4 -q:v 2 out/sheet/seq/f_%05d.jpg
cp out/sheet/fix/f_*.jpg out/sheet/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/sheet/seq/f_%05d.jpg -i out/sheet.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/sheet_fixed.mp4
echo done
