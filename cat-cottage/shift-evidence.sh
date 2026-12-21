#!/bin/bash
# Run shift_views.py, shift_views.py movie and check_shifts.py first.
set -eu
montage /tmp/shift13/run{00,01,02,03,04,05,06,07,08,09}.png -tile 2x5 -geometry 480x270+2+2 -background '#fff1d2' -quality 94 evidence/shifts.webp
montage /tmp/shift13/run{13,14,15,16}.png -tile 2x2 -geometry 480x270+2+2 -background '#fff1d2' -quality 94 evidence/interiors.webp
montage /tmp/daily-webgpu-{menu,handed,inside,home}.png -tile 4x1 -geometry 280x608+2+2 -background '#fff1d2' -quality 94 evidence/day.webp
ffmpeg -loglevel error -framerate 24 -i /tmp/shift13/film%03d.png -frames:v 384 -pix_fmt yuv420p -vcodec libx264 -crf 18 -movflags +faststart -y public/day.mp4
