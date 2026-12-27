"""Speaks each phrase, trims the silence and packs all of them in one mp3 with an index."""
import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import onnxruntime
from piper_tts import PiperVoice, SynthesisConfig

# A little slower than normal speech, and steady, for a 7-year-old and for even joins.
CONFIG = SynthesisConfig(length_scale=1.12, noise_scale=0.5, noise_w_scale=0.333)
LEVEL = 0.1


def start(model: str) -> None:
    """One voice per process, one thread each: many short phrases go faster side by side."""
    global voice, RATE
    voice = PiperVoice.load(model)
    RATE = voice.config.sample_rate
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 1
    voice.session = onnxruntime.InferenceSession(model, options, providers=["CPUExecutionProvider"])


def speak(text: str) -> np.ndarray:
    sound = np.concatenate([c.audio_float_array for c in voice.synthesize(text, CONFIG)])
    window = RATE // 100
    loud = np.sqrt(np.convolve(sound**2, np.ones(window) / window, "same")) > 0.006
    if not loud.any():
        raise ValueError(f"silence for {text!r}")
    first, last = np.flatnonzero(loud)[[0, -1]]
    # A short tail keeps soft endings and gives a natural gap at joins.
    sound = sound[max(0, first - RATE // 50) : last + RATE // 16].copy()
    sound *= min(LEVEL / np.sqrt(np.mean(sound**2)), 0.95 / np.abs(sound).max())
    fade = RATE // 200
    sound[:fade] *= np.linspace(0, 1, fade)
    sound[-fade:] *= np.linspace(1, 0, fade)
    return sound


def encode(sound: np.ndarray) -> bytes:
    pcm = (sound * 32767).astype("<i2").tobytes()
    return subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
         "-c:a", "libmp3lame", "-b:a", "32k", "-map_metadata", "-1", "-id3v2_version", "0", "-f", "mp3", "-"],
        input=pcm, stdout=subprocess.PIPE, check=True).stdout


def record(text: str) -> tuple[bytes, float]:
    sound = speak(text)
    return encode(sound), len(sound) / RATE


if __name__ == "__main__":
    script, model, out, *options = sys.argv[1:]
    phrases = json.loads(Path(script).read_text())
    index, packed, seconds = {}, bytearray(), 0.0
    if "--all" not in options and Path(out, "voice.json").exists():
        needed = {p["key"] for p in phrases}
        index = {k: v for k, v in json.loads(Path(out, "voice.json").read_text()).items() if k in needed}
        packed += Path(out, "voice.mp3").read_bytes()
        phrases = [p for p in phrases if p["key"] not in index]
    with ProcessPoolExecutor(os.cpu_count(), initializer=start, initargs=(model,)) as pool:
        for phrase, (data, length) in zip(phrases, pool.map(record, [p["text"] for p in phrases], chunksize=4)):
            index[phrase["key"]] = [len(packed), len(data)]
            packed += data
            seconds += length
    Path(out, "voice.mp3").write_bytes(packed)
    Path(out, "voice.json").write_text(json.dumps(index, ensure_ascii=False, indent=0) + "\n")
    print(f"{len(phrases)} new clips ({seconds / 60:.1f} minutes), {len(index)} in all, {len(packed) / 1e6:.1f} MB")
