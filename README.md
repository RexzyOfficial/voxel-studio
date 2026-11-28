# Voxel Video Project

Renders `video.json` + `public/voiceover.*` into a 9:16 video (subtitles, SFX, music) with Remotion + three.js.

## On GitHub (recommended)
Push this folder to a repo, then Actions -> **Render video** -> Run workflow (`draft` first, then `final`). Download the `video` artifact.

## Locally
```
npm ci
pip install faster-whisper      # subtitle timing (or use: npm run build:even)
npm run check                   # validate video.json
npm run build:draft             # fast preview -> out/video-draft.mp4
npm run build:all               # final -> out/video.mp4 + out/subtitles.srt
npm run studio                  # live preview (needs timing: run build once)
```
Needs Node 22+, ffmpeg, Python 3.10+. Set `REMOTION_GL=angle` if you have a GPU.

Edit only `video.json` (spec) and `public/voiceover.*`. Subtitle font: Lilita One (SIL OFL).
