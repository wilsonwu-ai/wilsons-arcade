#!/bin/sh
# Render the 64-frame loop at 30 fps. CSS composites the white onto the menu.
set -eu
cd "$(dirname "$0")"
rive . --verify
rive inspect . --summary
mkdir -p build/frames
for i in $(seq 0 31); do
  printf "screenshot build/frames/%02d.png\nadvance 2\n" "$i"
done | rive . --commands
ffmpeg -loglevel error -y -i build/frames/%02d.png -vf tile=32x1 -frames:v 1 ../assets/strike.png
