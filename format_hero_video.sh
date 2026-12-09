ffmpeg -i $1 \
  -vf "scale=1920:-2,fps=24" \
  -c:v libvpx-vp9 \
  -crf 32 -b:v 0 \
  -an public/media/hero-desktop.webm

ffmpeg -i $1 \
  -vf "scale=1920:-2,fps=24" \
  -c:v libx264 -crf 25 \
  -preset slow -pix_fmt yuv420p \
  -movflags +faststart \
  -an public/media/hero-desktop.mp4

ffmpeg -i $1 \
  -vf "scale=854:-2,fps=24" \
  -c:v libvpx-vp9 \
  -crf 34 -b:v 0 \
  -deadline good -cpu-used 2 \
  -an public/media/hero-mobile.webm

ffmpeg -i $1 \
  -vf "scale=854:-2,fps=24" \
  -c:v libx264 \
  -crf 27 -preset slow \
  -pix_fmt yuv420p \
  -movflags +faststart \
  -an public/media/hero-mobile.mp4

ffmpeg -i public/media/hero-desktop.webm \
  -frames:v 1 \
  -c:v mjpeg -q:v 4 \
  public/media/hero-poster.jpg

ffmpeg -i public/media/hero-mobile.webm \
  -frames:v 1 \
  -c:v mjpeg -q:v 4 \
  public/media/hero-poster-mobile.jpg