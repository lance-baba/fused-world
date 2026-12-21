#!/bin/sh
# Render with python3 journey.py movie before making the montage.
set -eu
out=$(mktemp -d /tmp/cottage-journey.XXXXXXXX)
for frame in 028 072 142 167 183 242 281 302; do
 cat "/tmp/journey11/trail$frame.png"
done | ffmpeg -v error -f image2pipe -vcodec png -i - -vf 'scale=400:225,tile=2x4' -frames:v 1 -quality 94 "$out/journey.webp"
ffmpeg -v error -framerate 24 -i /tmp/journey11/trail%03d.png -frames:v 336 -pix_fmt yuv420p -vcodec libx264 -crf 18 -movflags +faststart "$out/journey.mp4"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out/journey.mp4")" = 336
echo "$out"
