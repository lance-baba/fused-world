#!/bin/sh
# Run after "python3 check.py full" and "python3 poses.py movie".
# Build review copies outside the repository so baselines remain untouched.
set -eu
out=$(mktemp -d /tmp/cat-evidence.XXXXXXXX)
shot() {
  ffmpeg -y -v error -i "/tmp/$1.png" -quality 92 "$out/$2.webp"
}
shot webgl2-home home
shot webgpu-home mobile
shot webgpu-portrait portrait
shot webgpu-faces faces
shot webgpu-pair pair
shot webgpu-chestnut chestnut
ffmpeg -y -v error -i /tmp/cat-review/%03d.png -vf 'tile=4x3' -frames:v 1 -quality 92 "$out/expressions.webp"
ffmpeg -y -v error -start_number 12 -i /tmp/cat-review/%03d.png -vf 'tile=3x3' -frames:v 1 -quality 92 "$out/actions.webp"
ffmpeg -y -v error -start_number 21 -i /tmp/cat-review/%03d.png -vf 'crop=224:256:80:20,tile=3x3' -frames:v 1 -quality 92 "$out/grooming.webp"
ffmpeg -y -v error -framerate 24 -start_number 100 -i /tmp/cat-review/%03d.png -frames:v 108 -pix_fmt yuv420p -vcodec libx264 -crf 19 -movflags +faststart "$out/lick.mp4"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out/lick.mp4")" = 108
ffmpeg -y -v error -start_number 30 -i /tmp/cat-review/%03d.png -vf 'tile=4x1' -frames:v 1 -quality 94 "$out/scratch.webp"
ffmpeg -y -v error -framerate 24 -start_number 300 -i /tmp/cat-review/%03d.png -frames:v 99 -pix_fmt yuv420p -vcodec libx264 -crf 18 -movflags +faststart "$out/scratch.mp4"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out/scratch.mp4")" = 99
git show 1fb5f80:cat-cottage/evidence/expressions.webp | ffmpeg -y -v error -f webp_pipe -i pipe:0 -i /tmp/cat-review/000.png -filter_complex '[0:v]crop=384:384:0:0[a];[a][1:v]hstack' -frames:v 1 -quality 96 "$out/comparison.webp"
echo "$out"
