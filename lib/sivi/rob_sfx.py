#!/usr/bin/env python3
"""rob_sfx.py events.json duration out.wav : robot sound effects for Launchpad with Sivi videos, made in code (no samples, no licences).
events: [{"t": seconds, "k": kind, "d": duration}] kinds: move, turn, pick, put, bump, win, boot, type, whoosh."""
import json, sys
import numpy as np, soundfile as sf
SR = 48000
def env(n, a=0.01, r=0.1, hold=0.0):
    t = np.arange(n) / SR; e = np.minimum(1, t / a); tail = np.clip((t - hold) , 0, None); return e * np.exp(-tail / r)
def osc(f, n, kind='sine'):
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == 'sine': return np.sin(ph)
    if kind == 'square': return np.sign(np.sin(ph)) * 0.6
    if kind == 'saw': return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if kind == 'tri': return 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1) - 1) - 1
def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / np.sqrt(1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))
def motor(d):
    n = int(d * SR); t = np.arange(n) / SR
    f = np.interp(t, [0, d * 0.3, d * 0.75, d], [70, 118, 112, 60])
    x = 0.55 * osc(f, n, 'saw') + 0.35 * osc(2 * f, n, 'square') + 0.1 * np.random.default_rng(1).standard_normal(n)
    x = lowpass(x, 1100)
    e = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.08); return 0.32 * x * e
def blip(f0, f1, d, kind='sine', vol=0.4):
    n = int(d * SR); f = np.linspace(f0, f1, n); return vol * osc(f, n, kind) * env(n, 0.006, d / 3)
def cat(*parts):
    return np.concatenate(parts)
def make(k, d):
    if k == 'move': return motor(max(0.2, d * 0.9))
    if k == 'turn': return cat(blip(420, 650, 0.09, 'square', 0.12), np.zeros(int(0.01 * SR)), blip(650, 520, 0.09, 'square', 0.1))
    if k == 'pick': return cat(blip(660, 660, 0.09), blip(990, 990, 0.13))
    if k == 'put': return cat(blip(990, 990, 0.09), blip(660, 660, 0.13))
    if k == 'bump': return 0.6 * blip(120, 55, 0.4, 'saw', 0.6) + np.pad(blip(220, 200, 0.3, 'square', 0.15), (0, int(0.1 * SR)))[:int(0.4 * SR)]
    if k == 'win':
        out = np.zeros(int(1.0 * SR))
        for i, f in enumerate([523, 659, 784, 1047]):
            s = blip(f, f, 0.45, 'tri', 0.3); o = int(i * 0.11 * SR); out[o:o + len(s)] += s
        return out
    if k == 'boot': return cat(blip(330, 330, 0.08), blip(440, 440, 0.08), blip(660, 880, 0.2))
    if k == 'type':
        rng = np.random.default_rng(int(d * 1000)); n = int(0.03 * SR); return 0.25 * rng.standard_normal(n) * env(n, 0.001, 0.006)
    if k == 'line': return 0.6 * cat(make('type', 0.11), np.zeros(int(0.05 * SR)), make('type', 0.17))
    if k == 'whoosh':
        n = int(0.5 * SR); x = np.random.default_rng(3).standard_normal(n); x = lowpass(x, 3000); t = np.arange(n) / n; return 0.25 * x * np.sin(np.pi * t) ** 2
    raise ValueError(k)
def build(events, dur):
    out = np.zeros(int(dur * SR) + SR)
    for e in events:
        s = make(e['k'], e.get('d', 0.5)); o = int(e['t'] * SR); out[o:o + len(s)] += s[:len(out) - o]
    peak = np.max(np.abs(out)) or 1; return out[:int(dur * SR)] * min(1, 0.9 / peak)
if __name__ == '__main__':
    ev = json.load(open(sys.argv[1])); sf.write(sys.argv[3], build(ev, float(sys.argv[2])), SR)
