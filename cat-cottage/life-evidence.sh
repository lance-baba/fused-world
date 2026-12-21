#!/bin/sh
# Run after python3 life.py movie and python3 check.py village.
set -eu
out=$(mktemp -d /tmp/cottage-life.XXXXXXXX)
for backend in webgpu webgl2; do
  for shot in village yard roe-fawn brown-hare street sofa tree table sun; do
    ffmpeg -v error -i "/tmp/$backend-$shot.png" -quality 92 "$out/$backend-$shot.webp"
  done
done
for frame in 021 076 096 132 174 208 225 299; do
  cat "/tmp/cat-life9/trail$frame.png"
done | ffmpeg -v error -f image2pipe -vcodec png -i - -vf 'scale=400:225,tile=2x4' -frames:v 1 -quality 94 "$out/life.webp"
ffmpeg -v error -framerate 24 -i /tmp/cat-life9/trail%03d.png -frames:v 312 -pix_fmt yuv420p -vcodec libx264 -crf 18 -movflags +faststart "$out/life.mp4"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out/life.mp4")" = 312
echo "$out"
