#!/bin/sh
# Run after python3 friends.py movie and python3 check.py friends.
set -eu
out=$(mktemp -d /tmp/cottage-friends.XXXXXXXX)
for backend in webgpu webgl2; do
  for shot in arrival pack chase lick nap yard roe-fawn brown-hare; do
    ffmpeg -v error -i "/tmp/$backend-$shot.png" -quality 92 "$out/$backend-friends-$shot.webp"
  done
done
for frame in 021 112 230 263 321 365; do
  cat "/tmp/friends10/trail$frame.png"
done | ffmpeg -v error -f image2pipe -vcodec png -i - -vf 'scale=400:225,tile=2x3' -frames:v 1 -quality 94 "$out/friends.webp"
ffmpeg -v error -framerate 24 -i /tmp/friends10/trail%03d.png -frames:v 384 -pix_fmt yuv420p -vcodec libx264 -crf 18 -movflags +faststart "$out/friends.mp4"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out/friends.mp4")" = 384
echo "$out"
