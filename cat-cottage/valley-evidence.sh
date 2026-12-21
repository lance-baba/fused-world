#!/bin/sh
# Run after valley_views.py and check_valley.py. Keep v0.11 reference images.
set -eu
mkdir -p evidence
montage /tmp/valley12/valley0.png /tmp/valley12/valley1.png /tmp/valley12/valley2.png /tmp/valley12/valley3.png /tmp/valley12/valley4.png /tmp/valley12/valley5.png -tile 2x3 -geometry 540x304+2+2 -background '#fff1d2' -quality 94 evidence/valley-tour.webp
convert /tmp/valley12/valley6.png -quality 94 evidence/valley-fair.webp
convert /tmp/checked-webgl2-valley.png -quality 94 evidence/valley-map.webp
montage /tmp/checked-webgpu-ward0.png /tmp/checked-webgpu-ward1.png /tmp/checked-webgpu-bouquet.png /tmp/checked-webgpu-ward3.png -tile 4x1 -geometry 300x650+2+2 -background '#fff1d2' -quality 93 evidence/valley-keepers.webp
montage /tmp/checked-webgl2-ward0.png /tmp/checked-webgl2-ward1.png /tmp/checked-webgl2-bouquet.png /tmp/checked-webgl2-ward3.png -tile 2x2 -geometry 600x375+2+2 -background '#fff1d2' -quality 94 evidence/valley-shops.webp
