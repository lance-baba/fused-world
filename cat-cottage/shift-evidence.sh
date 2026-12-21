#!/bin/bash
# Run shift_views.py, shift_views.py movie and check_shifts.py first.
set -eu
sheet(){
  local name=$1 layout=$2 size=$3
  shift 3
  montage "$@" -tile "$layout" -geometry "$size+2+2" -background '#fff1d2' -quality 94 "evidence/$name.webp"
}
sheet habits 2x5 480x270 /tmp/wild14/run{04,05,06,07,00,01,02,03,08,11}.png
sheet lawns 2x3 480x270 /tmp/wild14/run{18,16,17,19,20,10}.png
sheet gifts 2x2 480x270 /tmp/wild14/run{12,13,14,15}.png
sheet bonds 4x1 280x608 /tmp/wild-webgpu-{menu,choices,pet,feed}.png
ffmpeg -loglevel error -framerate 24 -i /tmp/wild14/film%03d.png -frames:v 384 -pix_fmt yuv420p -vcodec libx264 -crf 18 -movflags +faststart -y public/valley.mp4
