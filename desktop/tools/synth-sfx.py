"""Render Evangelion UI's five Web Audio cues (components/evangelion/sfx.ts, MIT)
to WAV files, sample for sample, so they can be encoded as MP3 for Herdr.

Each cue: one oscillator (square/triangle/sawtooth) into one gain node.
Frequency is set, then stepped or exponentially ramped; gain starts at a level
and ramps exponentially to 0.001; the oscillator stops at `stop`.
"""
import math, struct, sys, wave

RATE = 48000
# Web Audio full scale is 1.0; the kit's gains (0.04-0.055) are very quiet on
# purpose. BOOST lifts them a little so they are audible over a system mixer
# without changing their character. 1.0 = the browser's exact level.
BOOST = float(sys.argv[2]) if len(sys.argv) > 2 else 4.0

CUES = {
    # kind: (wave, freq events, gain start, gain end time, stop time)
    # freq events: ("set", t, hz) or ("exp", t, hz) - ramp ends at t
    "click":   ("square",   [("set", 0, 980), ("exp", 0.032, 520)], 0.045, 0.036, 0.04),
    "select":  ("triangle", [("set", 0, 1240), ("set", 0.028, 1560)], 0.05, 0.065, 0.07),
    "confirm": ("square",   [("set", 0, 880), ("set", 0.045, 1320)], 0.05, 0.11, 0.12),
    "alert":   ("sawtooth", [("set", 0, 640), ("set", 0.06, 480)], 0.055, 0.16, 0.17),
    "cut":     ("square",   [("set", 0, 760)], 0.04, 0.025, 0.03),
}

def freq_at(events, t):
    f = events[0][2]
    for i, (kind, et, hz) in enumerate(events):
        if kind == "set" and t >= et:
            f = hz
        elif kind == "exp":
            pt, pf = events[i - 1][1], events[i - 1][2]
            if t >= et:
                f = hz
            elif t >= pt:
                f = pf * (hz / pf) ** ((t - pt) / (et - pt))
    return f

def osc(wave_kind, phase):
    p = phase % 1.0
    if wave_kind == "square":
        return 1.0 if p < 0.5 else -1.0
    if wave_kind == "triangle":
        return 4 * p - 1 if p < 0.5 else 3 - 4 * p
    return 2 * p - 1  # sawtooth

def render(kind):
    wave_kind, events, g0, g_end, stop = CUES[kind]
    n = int(stop * RATE)
    phase, out = 0.0, []
    for i in range(n):
        t = i / RATE
        g = g0 * (0.001 / g0) ** min(t / g_end, 1.0)
        out.append(osc(wave_kind, phase) * g * BOOST)
        phase += freq_at(events, t) / RATE
    return out

if __name__ == "__main__":
    outdir = sys.argv[1]
    for kind in CUES:
        samples = render(kind)
        with wave.open(f"{outdir}/{kind}.wav", "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32767)) for s in samples))
        print(kind, len(samples), "samples")
