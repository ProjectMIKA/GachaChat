// ✨ GACHACHAT PROCEDURAL BOOT AUDIO — Zero external audio assets ✨
// Subtle phosphor hum, telemetry ticks & crystalline lock-in chime via Web Audio API.

function createCtx() {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
        const ctx = new Ctx();
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            ctx.resume().catch(() => {});
        }
        return ctx;
    } catch {
        return null;
    }
}

export function createBootAudioPlayer({ enabled = true } = {}) {
    let ctx = null;
    let closed = false;

    const ensure = () => {
        if (!enabled || closed) return null;
        if (!ctx) ctx = createCtx();
        return ctx;
    };

    const tone = (freq, startOffset, duration, gainPeak = 0.05, type = 'sine', endFreq = null) => {
        const c = ensure();
        if (!c) return;
        try {
            const now = c.currentTime + startOffset;
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (endFreq !== null) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
            }
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.04, duration * 0.25));
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(gain);
            gain.connect(c.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        } catch {
            // Audio autoplay policy may block before user gesture — fail silently.
        }
    };

    return {
        playBootSequence() {
            if (!enabled) return;
            // 0.0s: soft phosphor sub-bass power-on sweep
            tone(92, 0.02, 0.52, 0.045, 'triangle', 148);
            // 0.65s - 1.35s: 3 crystalline terminal telemetry ticks
            tone(880, 0.62, 0.07, 0.025, 'sine', 960);
            tone(1046, 0.94, 0.07, 0.025, 'sine', 1140);
            tone(1318, 1.26, 0.09, 0.028, 'sine', 1396);
            // 1.62s: dual-tone harmonic lock-in chime
            tone(523.25, 1.60, 0.65, 0.036, 'sine', 523.25);
            tone(783.99, 1.66, 0.72, 0.028, 'triangle', 783.99);
            tone(1046.5, 1.72, 0.68, 0.02, 'sine', 1046.5);
        },
        playClick() {
            tone(740, 0, 0.06, 0.022, 'triangle', 980);
        },
        dispose() {
            closed = true;
            if (ctx && typeof ctx.close === 'function') {
                ctx.close().catch(() => {});
            }
            ctx = null;
        },
    };
}
