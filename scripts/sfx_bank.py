#!/usr/bin/env python3
"""
Procedural Real-Feeling Tactile Foley Bank (`scripts/sfx_bank.py`).

Inspired by Clipwing `Real SFX` + Leonxlnx `Earshot`: builds crisp, clean,
non-fatiguing tactile SFX (48kHz stereo MP3, normalized) so documentaries NEVER
repeat generic 3-second `riser + sub_drop` loops on every cut.
"""

from __future__ import annotations

import subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, lfilter

ROOT = Path(__file__).resolve().parent.parent
VAULT_AUDIO = ROOT / "public" / "vault_audio"
SR = 48000


def _bp(x: np.ndarray, lo: float, hi: float, order: int = 3) -> np.ndarray:
    nyq = 0.5 * SR
    b, a = butter(order, [max(10.0, lo) / nyq, min(nyq - 100.0, hi) / nyq], btype="band")
    return lfilter(b, a, x)


def _lp(x: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    nyq = 0.5 * SR
    b, a = butter(order, min(nyq - 100.0, cutoff) / nyq, btype="low")
    return lfilter(b, a, x)


def _save_mp3(mono: np.ndarray, out_mp3: Path, peak_gain: float = 0.72) -> None:
    VAULT_AUDIO.mkdir(parents=True, exist_ok=True)
    mx = float(np.max(np.abs(mono))) or 1.0
    norm = (mono / mx) * peak_gain
    # Tiny stereo width micro-offset (zero comb issues)
    L = norm
    R = np.roll(norm, 14)
    R[:14] = norm[:14]
    stereo = np.stack([L, R], axis=1)
    pcm = np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16).tobytes()
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "pipe:0",
        "-c:a", "libmp3lame", "-b:a", "192k", str(out_mp3),
    ]
    subprocess.run(cmd, input=pcm, check=True)


def gen_paper_tear(rng: np.random.Generator) -> np.ndarray:
    n = int(0.38 * SR)
    t = np.linspace(0, 0.38, n, endpoint=False)
    noise = rng.standard_normal(n)
    grains = np.zeros(n)
    for ms in np.linspace(0.02, 0.31, 14):
        idx = int(ms * SR)
        w = int(0.014 * SR)
        if idx + w < n:
            grains[idx:idx + w] += np.hanning(w) * rng.uniform(0.5, 1.1)
    env = np.exp(-t * 9.5) * (0.25 + 0.75 * np.minimum(1.0, grains))
    raw = _bp(noise, 1100, 6800) * env + _bp(noise, 180, 620) * np.exp(-t * 16.0) * 0.4
    return raw


def gen_page_curl(rng: np.random.Generator) -> np.ndarray:
    n = int(0.32 * SR)
    t = np.linspace(0, 0.32, n, endpoint=False)
    noise = rng.standard_normal(n)
    env = np.sin(np.pi * (t / 0.32)) ** 1.4
    hi = _bp(noise, 1500, 5200) * env
    warm = _bp(noise, 260, 720) * env * 0.35
    return hi + warm


def gen_stamp_slam(rng: np.random.Generator) -> np.ndarray:
    n = int(0.30 * SR)
    t = np.linspace(0, 0.30, n, endpoint=False)
    f_sweep = 165.0 * np.exp(-t * 28.0) + 52.0
    phase = 2 * np.pi * np.cumsum(f_sweep) / SR
    thud = np.sin(phase) * np.exp(-t * 14.0)
    snap = _bp(rng.standard_normal(n), 900, 4200) * np.exp(-t * 48.0) * 0.55
    return thud + snap


def gen_typewriter_tick(rng: np.random.Generator) -> np.ndarray:
    n = int(0.11 * SR)
    t = np.linspace(0, 0.11, n, endpoint=False)
    click = np.sin(2 * np.pi * 2350 * t) * np.exp(-t * 95.0) * 0.5
    body = _bp(rng.standard_normal(n), 1400, 6500) * np.exp(-t * 75.0)
    return click + body


def gen_splitflap_clack(rng: np.random.Generator) -> np.ndarray:
    n = int(0.34 * SR)
    out = np.zeros(n)
    for offset in (0.01, 0.09, 0.17, 0.25):
        i0 = int(offset * SR)
        m = int(0.055 * SR)
        tt = np.linspace(0, 0.055, m, endpoint=False)
        flap = _bp(rng.standard_normal(m), 900, 4800) * np.exp(-tt * 70.0)
        tone = np.sin(2 * np.pi * 1150 * tt) * np.exp(-tt * 80.0) * 0.35
        out[i0:i0 + m] += flap + tone
    return out


def gen_marker_brush(rng: np.random.Generator) -> np.ndarray:
    n = int(0.34 * SR)
    t = np.linspace(0, 0.34, n, endpoint=False)
    noise = rng.standard_normal(n)
    env = np.sin(np.pi * (t / 0.34)) ** 1.1 * (0.85 + 0.15 * np.sin(2 * np.pi * 22 * t))
    return _bp(noise, 1800, 6200) * env


def gen_whip_air_04s(rng: np.random.Generator) -> np.ndarray:
    """Crisp 0.42s directional air whip (replaces 3s riser spam)."""
    n = int(0.42 * SR)
    t = np.linspace(0, 0.42, n, endpoint=False)
    noise = rng.standard_normal(n)
    env = (np.sin(np.pi * (t / 0.42)) ** 2.2)
    low_air = _bp(noise, 160, 880) * env
    hi_air = _bp(noise, 900, 3200) * env * 0.55
    return low_air + hi_air


def gen_shutter_snap(rng: np.random.Generator) -> np.ndarray:
    n = int(0.18 * SR)
    out = np.zeros(n)
    for pos, freq in ((0.005, 3100), (0.048, 2200)):
        i0 = int(pos * SR)
        m = int(0.04 * SR)
        tt = np.linspace(0, 0.04, m, endpoint=False)
        out[i0:i0 + m] += _bp(rng.standard_normal(m), 1600, 7200) * np.exp(-tt * 90.0)
        out[i0:i0 + m] += np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 110.0) * 0.35
    return out


def gen_coin_clink(rng: np.random.Generator) -> np.ndarray:
    n = int(0.28 * SR)
    t = np.linspace(0, 0.28, n, endpoint=False)
    ring = (
        np.sin(2 * np.pi * 2680 * t) * 0.6
        + np.sin(2 * np.pi * 4120 * t) * 0.4
    ) * np.exp(-t * 18.0)
    tap = _bp(rng.standard_normal(n), 2000, 6000) * np.exp(-t * 95.0) * 0.25
    return ring + tap


def gen_sub_pulse_tight(rng: np.random.Generator) -> np.ndarray:
    """Clean 0.34s tight climax sub-thud (NO tail siren or excessive boom)."""
    n = int(0.34 * SR)
    t = np.linspace(0, 0.34, n, endpoint=False)
    freq = 92.0 * np.exp(-t * 18.0) + 46.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 11.5)
    click = _lp(rng.standard_normal(n), 950) * np.exp(-t * 55.0) * 0.22
    return sub + click


def gen_curtain_wipe(rng: np.random.Generator) -> np.ndarray:
    """Fast 0.26s crisp cloth/shutter sweep for curtain-wing wipe (m6/m8)."""
    n = int(0.26 * SR)
    t = np.linspace(0, 0.26, n, endpoint=False)
    env = (np.sin(np.pi * (t / 0.26)) ** 1.6)
    cloth = _bp(rng.standard_normal(n), 420, 2600) * env
    snap = np.sin(2 * np.pi * 160 * t) * np.exp(-t * 28.0) * 0.35
    return cloth + snap


def gen_clock_tick(rng: np.random.Generator) -> np.ndarray:
    """Crisp mechanical escapement tick-tock double-transient (m4/m5/timeline)."""
    n = int(0.28 * SR)
    out = np.zeros(n)
    for pos, freq in ((0.01, 2950), (0.14, 2400)):
        i0 = int(pos * SR)
        m = int(0.03 * SR)
        tt = np.linspace(0, 0.03, m, endpoint=False)
        out[i0:i0 + m] += _bp(rng.standard_normal(m), 1800, 7400) * np.exp(-tt * 115.0)
        out[i0:i0 + m] += np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 120.0) * 0.4
    return out


def gen_brush_circle(rng: np.random.Generator) -> np.ndarray:
    """Curved red felt-tip 360-degree sweep sound (v3/m1 circle annotation)."""
    n = int(0.45 * SR)
    t = np.linspace(0, 0.45, n, endpoint=False)
    env = (np.sin(np.pi * (t / 0.45)) ** 0.9) * (0.75 + 0.25 * np.sin(2 * np.pi * 14 * t))
    return _bp(rng.standard_normal(n), 1400, 5600) * env


def gen_geiger_tick(rng: np.random.Generator) -> np.ndarray:
    """Sparse investigative micro-clicks for X-ray / terminal forensic scans (m5)."""
    n = int(0.36 * SR)
    out = np.zeros(n)
    for pos in (0.01, 0.065, 0.145, 0.21, 0.29):
        i0 = int(pos * SR)
        m = int(0.018 * SR)
        tt = np.linspace(0, 0.018, m, endpoint=False)
        out[i0:i0 + m] += _bp(rng.standard_normal(m), 2500, 9000) * np.exp(-tt * 180.0)
    return out


def gen_glitch_burst(rng: np.random.Generator) -> np.ndarray:
    """Short 0.22s crisp digital flash/exposure telemetry click (m2/v1)."""
    n = int(0.22 * SR)
    t = np.linspace(0, 0.22, n, endpoint=False)
    carrier = np.sign(np.sin(2 * np.pi * 480 * t)) * 0.25 + _bp(rng.standard_normal(n), 2200, 8200) * 0.75
    gate = ((np.sin(2 * np.pi * 28 * t) > 0).astype(float)) * np.exp(-t * 14.0)
    return carrier * gate


def gen_page_flip_fast(rng: np.random.Generator) -> np.ndarray:
    """Rapid triple archival card/page riffle (v1/m4)."""
    n = int(0.36 * SR)
    out = np.zeros(n)
    for pos in (0.01, 0.09, 0.18):
        i0 = int(pos * SR)
        m = int(0.08 * SR)
        tt = np.linspace(0, 0.08, m, endpoint=False)
        out[i0:i0 + m] += _bp(rng.standard_normal(m), 1600, 6200) * np.sin(np.pi * (tt / 0.08))
    return out


def gen_radar_ping(rng: np.random.Generator) -> np.ndarray:
    """Restrained cartographic beacon ping for GeoAtlas pins (GeoLayers/m3)."""
    n = int(0.45 * SR)
    t = np.linspace(0, 0.45, n, endpoint=False)
    tone = (np.sin(2 * np.pi * 1320 * t) * 0.75 + np.sin(2 * np.pi * 2640 * t) * 0.25) * np.exp(-t * 10.5)
    return tone


def build_all() -> None:
    rng = np.random.default_rng(20261213)
    specs = {
        "paper_tear.mp3": (gen_paper_tear, 0.65),
        "page_curl.mp3": (gen_page_curl, 0.58),
        "stamp_slam.mp3": (gen_stamp_slam, 0.72),
        "typewriter_tick.mp3": (gen_typewriter_tick, 0.55),
        "splitflap_clack.mp3": (gen_splitflap_clack, 0.62),
        "marker_brush.mp3": (gen_marker_brush, 0.56),
        "whip_air_04s.mp3": (gen_whip_air_04s, 0.60),
        "shutter_snap.mp3": (gen_shutter_snap, 0.66),
        "coin_clink.mp3": (gen_coin_clink, 0.52),
        "sub_pulse_tight.mp3": (gen_sub_pulse_tight, 0.76),
        "curtain_wipe.mp3": (gen_curtain_wipe, 0.62),
        "clock_tick.mp3": (gen_clock_tick, 0.58),
        "brush_circle.mp3": (gen_brush_circle, 0.54),
        "geiger_tick.mp3": (gen_geiger_tick, 0.52),
        "glitch_burst.mp3": (gen_glitch_burst, 0.56),
        "page_flip_fast.mp3": (gen_page_flip_fast, 0.60),
        "radar_ping.mp3": (gen_radar_ping, 0.48),
    }
    for fname, (fn, gain) in specs.items():
        path = VAULT_AUDIO / fname
        _save_mp3(fn(rng), path, peak_gain=gain)
        print(f"[sfx_bank] Generated {path.name} ({path.stat().st_size} bytes)")


if __name__ == "__main__":
    build_all()
