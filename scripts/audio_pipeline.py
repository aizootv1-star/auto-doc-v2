#!/usr/bin/env python3
"""
Chunked Studio Voiceover + Procedural Sound Design Mixer for auto-doc-v2.
Primary TTS: Google AI Studio Gemini TTS (Achird)
Fallback TTS: edge-tts (hi-IN-MadhurNeural, +3% rate)
"""

import asyncio
import base64
import json
import math
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
import wave
from pathlib import Path
from typing import Any, Dict, List, Tuple

ROOT = Path(__file__).resolve().parent.parent
BEATS_PATH = ROOT / "beats.json"
PUBLIC_DIR = ROOT / "public"
VAULT_AUDIO_DIR = PUBLIC_DIR / "vault_audio"
MASTER_AUDIO_PATH = PUBLIC_DIR / "master_audio.mp3"
TMP_AUDIO_DIR = ROOT / "tmp" / "audio_chunks"


def load_dotenv(env_path: Path) -> None:
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


def sanitize_spoken_text(text: str) -> str:
    """Remove any accidental markdown, stage directions, or bracket tags."""
    cleaned = re.sub(r"\[[^\]]*\]", " ", text)
    cleaned = re.sub(r"[*_`#>~|]", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def run_cmd(cmd: List[str]) -> str:
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return res.stdout.strip()


def ffprobe_duration(path: Path) -> float:
    out = run_cmd([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ])
    return float(out)


def generate_gemini_tts_chunk(text: str, out_mp3: Path, api_key: str, voice: str = "Achird") -> bool:
    """Call Google AI Studio Gemini TTS REST endpoint and convert PCM to MP3."""
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice}
                }
            },
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        parts = data["candidates"][0]["content"]["parts"]
        inline = next(p["inlineData"] for p in parts if "inlineData" in p)
        pcm_bytes = base64.b64decode(inline["data"])

        wav_path = out_mp3.with_suffix(".wav")
        with wave.open(str(wav_path), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(24000)
            wf.writeframes(pcm_bytes)

        run_cmd([
            "ffmpeg", "-y", "-i", str(wav_path),
            "-ar", "48000", "-ac", "2", "-b:a", "192k", str(out_mp3),
        ])
        return True
    except Exception as exc:
        print(f"[TTS] Gemini TTS failed ({exc}), falling back to edge-tts...", file=sys.stderr)
        return False


async def generate_edge_tts_chunk(
    text: str, out_mp3: Path, voice: str = "hi-IN-MadhurNeural", rate: str = "+3%"
) -> List[Dict[str, Any]]:
    import edge_tts

    last_err: Exception | None = None
    for attempt in range(1, 5):
        try:
            communicate = edge_tts.Communicate(text, voice=voice, rate=rate)
            words: List[Dict[str, Any]] = []
            audio_chunks: List[bytes] = []

            async for msg in communicate.stream():
                if msg["type"] == "audio":
                    audio_chunks.append(msg["data"])
                elif msg["type"] == "WordBoundary":
                    start_sec = msg["offset"] / 10_000_000.0
                    dur_sec = msg["duration"] / 10_000_000.0
                    words.append({
                        "text": msg["text"],
                        "startSec": round(start_sec, 3),
                        "endSec": round(start_sec + max(dur_sec, 0.12), 3),
                    })

            if not audio_chunks:
                raise RuntimeError("edge-tts returned empty audio stream")

            raw_mp3 = out_mp3.with_suffix(".raw.mp3")
            raw_mp3.write_bytes(b"".join(audio_chunks))
            run_cmd([
                "ffmpeg", "-y", "-i", str(raw_mp3),
                "-ar", "48000", "-ac", "2", "-b:a", "192k", str(out_mp3),
            ])
            return words
        except Exception as exc:
            last_err = exc
            print(f"[edge-tts] Attempt {attempt}/4 failed: {exc}", file=sys.stderr)
            await asyncio.sleep(1.5 * attempt)

    raise RuntimeError(f"edge-tts failed after 4 attempts: {last_err}")


def synthesize_proportional_words(text: str, duration_sec: float) -> List[Dict[str, Any]]:
    tokens = [t for t in text.split() if t]
    if not tokens:
        return []
    total_chars = sum(len(t) for t in tokens)
    cursor = 0.0
    words: List[Dict[str, Any]] = []
    for tok in tokens:
        share = (len(tok) / max(total_chars, 1)) * duration_sec
        words.append({
            "text": tok,
            "startSec": round(cursor, 3),
            "endSec": round(cursor + max(share, 0.08), 3),
        })
        cursor += share
    return words


def prepare_vault_bgm_and_sfx(total_sec: float) -> Tuple[Path, Dict[str, Path]]:
    """Use lightweight real master_vault audio from public/vault_audio/ with FFmpeg fallback."""
    bgm_path = TMP_AUDIO_DIR / "bgm_vault.wav"
    dur = max(total_sec + 1.0, 2.0)
    vault_bgm = VAULT_AUDIO_DIR / "bgm.mp3"

    if vault_bgm.exists() and vault_bgm.stat().st_size > 1000:
        run_cmd([
            "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(vault_bgm),
            "-t", f"{dur:.3f}",
            "-af",
            f"afade=t=in:st=0:d=0.6,afade=t=out:st={max(dur - 0.8, 0.2):.3f}:d=0.8,volume=-20dB",
            "-ar", "48000", "-ac", "2", str(bgm_path),
        ])
    else:
        run_cmd([
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", f"sine=frequency=55:sample_rate=48000:duration={dur}",
            "-f", "lavfi", "-i", f"sine=frequency=110:sample_rate=48000:duration={dur}",
            "-f", "lavfi", "-i", f"anoisesrc=color=pink:sample_rate=48000:duration={dur}",
            "-filter_complex",
            "[0:a]volume=0.35[s1];[1:a]volume=0.18[s2];[2:a]lowpass=f=240,volume=0.08[n];"
            "[s1][s2][n]amix=inputs=3:normalize=0,afade=t=in:st=0:d=0.6,afade=t=out:st="
            f"{max(dur - 0.8, 0.2)}:d=0.8,volume=-20dB[out]",
            "-map", "[out]", "-ac", "2", str(bgm_path),
        ])

    sfx_map: Dict[str, Path] = {}
    vault_names = {
        "whoosh": ("whoosh.mp3", "-14dB"),
        "paper": ("paper.mp3", "-15dB"),
        "paper_rip": ("paper_rip.mp3", "-14dB"),
        "marker_swipe": ("marker_swipe.mp3", "-15dB"),
        "pop": ("pop.mp3", "-16dB"),
        "tick": ("tick.mp3", "-16dB"),
        "riser": ("riser.mp3", "-15dB"),
        "click": ("click.mp3", "-16dB"),
        "sub_drop": ("sub_drop.mp3", "-15dB"),
    }
    for name, (fname, vol) in vault_names.items():
        src = VAULT_AUDIO_DIR / fname
        if src.exists() and src.stat().st_size > 500:
            out_wav = TMP_AUDIO_DIR / f"vault_sfx_{name}.wav"
            run_cmd([
                "ffmpeg", "-y", "-i", str(src),
                "-af", f"volume={vol}",
                "-ar", "48000", "-ac", "2", str(out_wav),
            ])
            sfx_map[name] = out_wav

    return bgm_path, sfx_map


async def main() -> None:
    load_dotenv(ROOT / ".env")
    load_dotenv(Path.home() / "youtube master studio" / ".env")
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    TMP_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    doc = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    beats = doc["beats"]
    fps = int(doc.get("fps", 60))
    transition_frames = int(doc.get("transitionFrames", 0))

    raw_keys = os.environ.get("GEMINI_API_KEYS", "").strip()
    key_pool = [k.strip() for k in raw_keys.split(",") if k.strip()]
    single_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if single_key and single_key not in key_pool:
        key_pool.insert(0, single_key)
    sticky_key_idx = 0

    gemini_voice = os.environ.get("GEMINI_TTS_VOICE", "Achird").strip() or "Achird"
    edge_voice = os.environ.get("EDGE_TTS_VOICE", "hi-IN-MadhurNeural").strip() or "hi-IN-MadhurNeural"
    edge_rate = os.environ.get("EDGE_TTS_RATE", "+3%").strip() or "+3%"

    chunk_files: List[Path] = []
    chunk_durations: List[float] = []
    all_captions: List[Dict[str, Any]] = []
    timeline_cursor = 0.0

    for idx, beat in enumerate(beats):
        clean_text = sanitize_spoken_text(beat["narration"])
        beat["narration"] = clean_text
        chunk_mp3 = TMP_AUDIO_DIR / f"beat_{idx:03d}.mp3"

        used_gemini = False
        words: List[Dict[str, Any]] = []
        while sticky_key_idx < len(key_pool):
            used_gemini = generate_gemini_tts_chunk(clean_text, chunk_mp3, key_pool[sticky_key_idx], gemini_voice)
            if used_gemini:
                print(f"[TTS] Beat {idx+1}/{len(beats)} ({beat['id']}) -> Gemini {gemini_voice} (key #{sticky_key_idx+1})")
                break
            sticky_key_idx += 1
            if sticky_key_idx < len(key_pool):
                import time
                time.sleep(0.5)

        if not used_gemini:
            print(f"[TTS] Beat {idx+1}/{len(beats)} ({beat['id']}) -> edge-tts fallback")
            words = await generate_edge_tts_chunk(clean_text, chunk_mp3, edge_voice, edge_rate)

        dur = ffprobe_duration(chunk_mp3)
        if not words:
            words = synthesize_proportional_words(clean_text, dur)

        for w in words:
            all_captions.append({
                "text": w["text"],
                "startSec": round(timeline_cursor + w["startSec"], 3),
                "endSec": round(timeline_cursor + w["endSec"], 3),
            })

        chunk_files.append(chunk_mp3)
        chunk_durations.append(dur)
        timeline_cursor += dur

    # Concatenate all voice chunks cleanly
    concat_list = TMP_AUDIO_DIR / "voice_concat.txt"
    concat_list.write_text(
        "\n".join(f"file '{p.as_posix()}'" for p in chunk_files) + "\n",
        encoding="utf-8",
    )
    voice_raw = TMP_AUDIO_DIR / "voice_raw.wav"
    run_cmd([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
        "-ar", "48000", "-ac", "2", str(voice_raw),
    ])

    # Normalize voiceover with dynaudnorm + -14 LUFS loudnorm
    voice_norm = TMP_AUDIO_DIR / "voice_norm.wav"
    run_cmd([
        "ffmpeg", "-y", "-i", str(voice_raw),
        "-af", "dynaudnorm=f=150:g=15,loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "2", str(voice_norm),
    ])

    total_voice_sec = ffprobe_duration(voice_norm)
    bgm_path, sfx_map = prepare_vault_bgm_and_sfx(total_voice_sec)

    # Apply 1.2s Dramatic Silence Drops in BGM right before major turns (chapter/candlestick/evidence)
    silence_filters: List[str] = []
    t_cur = 0.0
    for idx, beat in enumerate(beats):
        if idx > 0 and beat.get("style") in {"chapter", "candlestick", "evidence"}:
            s_start = max(0.0, t_cur - 1.2)
            s_end = t_cur + 0.15
            silence_filters.append(f"volume=enable='between(t,{s_start:.2f},{s_end:.2f})':volume=0.08")
        t_cur += chunk_durations[idx]
    bgm_chain = ",".join(silence_filters) + "," if silence_filters else ""

    # Mix voice + auto-ducked BGM (with dramatic silence drops) + beat-aligned & micro-beat SFX
    ffmpeg_inputs = ["-i", str(voice_norm), "-i", str(bgm_path)]
    filter_parts = [
        f"[1:a]{bgm_chain}anull[bgm_shaped];[bgm_shaped][0:a]sidechaincompress=threshold=0.02:ratio=6:attack=30:release=350[bgm_ducked]",
    ]
    mix_labels = ["[0:a]", "[bgm_ducked]"]

    cursor = 0.0
    input_idx = 2
    for idx, beat in enumerate(beats):
        sfx_name = beat.get("sfx", "whoosh")
        if sfx_name in sfx_map and idx > 0:
            ffmpeg_inputs.extend(["-i", str(sfx_map[sfx_name])])
            delay_ms = max(0, int((cursor - 0.15) * 1000))
            lbl = f"[sfx{input_idx}]"
            filter_parts.append(f"[{input_idx}:a]adelay={delay_ms}|{delay_ms}{lbl}")
            mix_labels.append(lbl)
            input_idx += 1

        # Sub-beat SFX at +1.4s (paper/pop) and +2.5s (marker_swipe/tick) for beats > 3.5s
        if chunk_durations[idx] > 3.5:
            sub1 = "paper" if beat.get("style") == "2.5d" and "paper" in sfx_map else "pop"
            if sub1 in sfx_map:
                ffmpeg_inputs.extend(["-i", str(sfx_map[sub1])])
                sub1_ms = int((cursor + 1.4) * 1000)
                lbl = f"[sfx{input_idx}]"
                filter_parts.append(f"[{input_idx}:a]adelay={sub1_ms}|{sub1_ms}{lbl}")
                mix_labels.append(lbl)
                input_idx += 1

            sub2 = "marker_swipe" if beat.get("style") == "2.5d" and "marker_swipe" in sfx_map else "tick"
            if sub2 in sfx_map:
                ffmpeg_inputs.extend(["-i", str(sfx_map[sub2])])
                sub2_ms = int((cursor + 2.5) * 1000)
                lbl = f"[sfx{input_idx}]"
                filter_parts.append(f"[{input_idx}:a]adelay={sub2_ms}|{sub2_ms}{lbl}")
                mix_labels.append(lbl)
                input_idx += 1

        cursor += chunk_durations[idx]

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0[master]"
    )

    run_cmd([
        "ffmpeg", "-y",
        *ffmpeg_inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "[master]",
        "-c:a", "libmp3lame", "-b:a", "192k",
        str(MASTER_AUDIO_PATH),
    ])

    final_audio_sec = ffprobe_duration(MASTER_AUDIO_PATH)
    total_frames = math.ceil(final_audio_sec * fps)

    # Sync beats.json durationInFrames accounting for TransitionSeries overlap
    num_transitions = max(0, len(beats) - 1)
    overlap_frames = num_transitions * transition_frames
    target_sequence_sum = total_frames + overlap_frames

    assigned = 0
    for idx, beat in enumerate(beats):
        if idx < len(beats) - 1:
            frames = max(transition_frames + 15, round(chunk_durations[idx] * fps))
            beat["durationInFrames"] = frames
            assigned += frames
        else:
            beat["durationInFrames"] = max(transition_frames + 15, target_sequence_sum - assigned)

    doc["audioDurationSec"] = round(final_audio_sec, 4)
    doc["totalFrames"] = total_frames
    doc["captions"] = all_captions
    BEATS_PATH.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(
        f"[AUDIO OK] Master audio: {MASTER_AUDIO_PATH} | "
        f"Duration: {final_audio_sec:.2f}s | totalFrames: {total_frames} | "
        f"Captions: {len(all_captions)} words"
    )


if __name__ == "__main__":
    asyncio.run(main())
