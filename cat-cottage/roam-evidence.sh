#!/bin/sh
# Run after python3 check.py walk and python3 explore.py movie.
set -eu
out=$(mktemp -d /tmp/cat-roam.XXXXXXXX)
for backend in webgl2 webgpu; do
  for view in gallery manual perch; do
    ffmpeg -v error -i "/tmp/$backend-$view.png" -quality 93 "$out/$backend-$view.webp"
  done
done
for view in overview breeds groom; do
  ffmpeg -v error -i "/tmp/webgpu-$view.png" -quality 93 "$out/webgpu-$view.webp"
done
for frame in 000 065 127 170 192 219 242 270 295; do
  cat "/tmp/cat-review/trail$frame.png"
done | ffmpeg -v error -f image2pipe -vcodec png -i - -vf 'scale=448:252,tile=3x3' -frames:v 1 -quality 94 "$out/roam.webp"
ffmpeg -v error -framerate 24 -start_number 0 -i /tmp/cat-review/trail%03d.png -frames:v 300 -pix_fmt yuv420p -vcodec libx264 -crf 18 -movflags +faststart "$out/roam.mp4"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out/roam.mp4")" = 300
echo "$out"
