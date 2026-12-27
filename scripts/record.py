"""Speaks each phrase, trims the silence and packs all of them in one mp3 with an index."""
import json
import os
import subprocess
import sys
import zlib
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pyworld
from supertonic import TTS

VOICE = "F1"
# A little brisk.
SPEED = 1.1
# Higher, and with wider ups and downs than the model gives: a cheerful friend, not a news reader.
SEMITONES_UP = 1.5
WIDER = 1.4
PITCH = 190.0  # Hz, the usual height of this voice
LEVEL = 0.1


def start(model: str) -> None:
    """One voice per process, one thread each: many short phrases go faster side by side."""
    global tts, style, RATE
    tts = TTS(model_dir=model, auto_download=False, intra_op_num_threads=1, inter_op_num_threads=1)
    style = tts.get_voice_style(voice_name=VOICE)
    RATE = tts.sample_rate


def cheer(sound: np.ndarray) -> np.ndarray:
    sound = sound.astype(np.float64)
    pitch, at = pyworld.harvest(sound, RATE, f0_floor=100, f0_ceil=600)
    voiced = pitch > 0
    if not voiced.any():
        return sound
    spectrum = pyworld.cheaptrick(sound, pitch, at, RATE)
    breath = pyworld.d4c(sound, pitch, at, RATE)
    tune = np.log(pitch[voiced])
    middle = np.log(PITCH) * 0.5 + tune.mean() * 0.5  # keeps joined pieces at a similar height
    pitch[voiced] = np.exp(middle + (tune - tune.mean()) * WIDER + SEMITONES_UP / 12 * np.log(2))
    return pyworld.synthesize(pitch, spectrum, breath, RATE)


def speak(text: str, take: int) -> np.ndarray:
    np.random.seed(zlib.crc32(f"{text}{take}".encode()))
    sound, _ = tts.synthesize(text, voice_style=style, lang="bg", total_steps=16, speed=SPEED)
    sound = cheer(np.asarray(sound).reshape(-1))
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
        ["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-ar", "24000",
         "-c:a", "libmp3lame", "-b:a", "40k", "-map_metadata", "-1", "-id3v2_version", "0", "-f", "mp3", "-"],
        input=pcm, stdout=subprocess.PIPE, check=True).stdout


def record(job: tuple[str, int]) -> tuple[bytes, float]:
    sound = speak(*job)
    return encode(sound), len(sound) / RATE


if __name__ == "__main__":
    script, model, out, *options = sys.argv[1:]
    phrases = json.loads(Path(script).read_text())
    index_file, sound_file = Path(out, "voice.json"), Path(out, "voice.mp3")
    clips: dict[str, bytes] = {}
    if "--all" not in options and index_file.exists():
        packed = sound_file.read_bytes()
        clips = {key: packed[at : at + size] for key, (at, size) in json.loads(index_file.read_text()).items()}
    take = 0
    if "--again" in options:  # --again <json list of keys> <take>: other readings of clips that came out badly
        at = options.index("--again")
        take = int(options[at + 2])
        for key in json.loads(Path(options[at + 1]).read_text()):
            clips.pop(key)
    todo = [p for p in phrases if p["key"] not in clips]
    seconds = 0.0
    with ProcessPoolExecutor(os.cpu_count(), initializer=start, initargs=(model,)) as pool:
        for phrase, (data, length) in zip(todo, pool.map(record, [(p["text"], take) for p in todo], chunksize=4)):
            clips[phrase["key"]] = data
            seconds += length
    index, packed = {}, bytearray()
    for phrase in phrases:
        data = clips[phrase["key"]]
        index[phrase["key"]] = [len(packed), len(data)]
        packed += data
    sound_file.write_bytes(packed)
    index_file.write_text(json.dumps(index, ensure_ascii=False, indent=0) + "\n")
    print(f"{len(todo)} new clips ({seconds / 60:.1f} minutes), {len(index)} in all, {len(packed) / 1e6:.1f} MB")
