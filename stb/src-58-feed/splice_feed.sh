#!/bin/bash
# splice re-rendered glitch frames (out/feed/fix/f_NNNNN.jpg, 1-based) into out/feed.mp4 -> out/feed_fixed.mp4
cd /root/bible-shorts; rm -rf out/feed/seq; mkdir -p out/feed/seq
ffmpeg -y -loglevel error -i out/feed.mp4 -q:v 2 out/feed/seq/f_%05d.jpg
cp out/feed/fix/f_*.jpg out/feed/seq/
ffmpeg -y -loglevel error -framerate 30 -i out/feed/seq/f_%05d.jpg -i out/feed.mp4 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a copy -shortest out/feed_fixed.mp4
echo done
