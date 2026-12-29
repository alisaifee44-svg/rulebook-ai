#!/bin/bash
set -eo pipefail
exe=$(mktemp)
trap 'rm -f "$exe"' EXIT
g++ -O3 cinema/render.cpp -l:libcairo.so.2 -o "$exe"
for theme in "$@"; do
 case "$theme" in
 morning) input=morning; n=0;; afternoon) input=afternoon; n=1;; evening) input=evening; n=2;; night) input=library; n=3;;
 esac
 ffmpeg -v error -i "$input.webp" -vf scale=1536:864 -f rawvideo -pix_fmt bgra - | "$exe" "$n" | ffmpeg -v error -y -f rawvideo -s 1536x864 -r 24 -pix_fmt bgra -i - -an -vf scale=1280:720 -c:v libx264 -threads 4 -crf 19 -tune fastdecode -preset veryfast -pix_fmt yuv420p -movflags +faststart "$theme.mp4"
 du -h "$theme.mp4"
done
