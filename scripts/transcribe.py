#!/usr/bin/env python3
"""Word-level transcription of the voiceover with faster-whisper -> build/words.json.
Used only to get TIMING; subtitle text always comes from the script in video.json."""
import json, sys, os

audio = sys.argv[1]
lang = sys.argv[2] if len(sys.argv) > 2 else "id"
model_name = os.environ.get("WHISPER_MODEL", "small")
out = sys.argv[3] if len(sys.argv) > 3 else "build/words.json"

from faster_whisper import WhisperModel

model = WhisperModel(model_name, device="cpu", compute_type="int8")
segments, info = model.transcribe(audio, language=lang, word_timestamps=True, vad_filter=False, beam_size=5)
words = []
for seg in segments:
    for w in (seg.words or []):
        words.append({"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8") as f:
    json.dump({"duration": round(info.duration, 3), "words": words}, f, ensure_ascii=False, indent=1)
print(f"transcribed {len(words)} words, {info.duration:.1f}s -> {out}")
