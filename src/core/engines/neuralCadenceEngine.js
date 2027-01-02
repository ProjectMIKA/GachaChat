// ✨ GACHACHAT & DEN NEURAL CADENCE & KV CACHE PROBE ENGINE ✨
// Ported from GachaSwipe's battle-tested telemetry engine.
// In-memory store with 2s debounced persistence — zero synchronous I/O during streaming.

const STORAGE_KEY = 'gc_neural_cadence_telemetry_v1';

const DEFAULT_MODEL_PROFILE = Object.freeze({
    sampleCount: 0,
    avgLatencyMs: 3200,
    avgCharsPerSec: 45,
    estTokPerSec: 12,
    isLocalTier: false,
    avgPrefillCps: null,
    prefillSamples: 0,
    learnedSpoolThreshold: 3,
    learnedMultiplier: 1.75,
    lastUpdated: 0,
});

let cachedStore = null;
let flushTimer = null;
const FLUSH_DELAY_MS = 2000;

function loadStore() {
    if (cachedStore) return cachedStore;
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    cachedStore = {
                        activeModelKey: String(parsed.activeModelKey || 'Default (Auto)'),
                        models: parsed.models && typeof parsed.models === 'object' ? parsed.models : {},
                    };
                    return cachedStore;
                }
            }
        }
    } catch { /* ignore */ }
    cachedStore = { activeModelKey: 'Default (Auto)', models: {} };
    return cachedStore;
}

function scheduleFlush() {
    if (flushTimer || typeof setTimeout === 'undefined' || typeof localStorage === 'undefined') return;
    flushTimer = setTimeout(() => {
        flushTimer = null;
        try {
            if (cachedStore) localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedStore));
        } catch { /* ignore */ }
    }, FLUSH_DELAY_MS);
    flushTimer.unref?.();
}

export function flushTelemetryStore() {
    if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }
    try {
        if (cachedStore && typeof localStorage !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedStore));
        }
    } catch { /* ignore */ }
}

export function resetTelemetryStoreForTests() {
    if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }
    cachedStore = { activeModelKey: 'Default (Auto)', models: {} };
}

export function getModelCadenceProfile(modelKey = 'Default (Auto)') {
    const store = loadStore();
    const key = String(modelKey || 'Default (Auto)').trim() || 'Default (Auto)';
    if (!store.models[key]) {
        store.models[key] = { ...DEFAULT_MODEL_PROFILE, lastUpdated: Date.now() };
    }
    return store.models[key];
}

export function recordLlmTelemetry(modelKey = 'Default (Auto)', {
    durationMs = 0,
    charCount = 0,
    prefillMs = null,
    prefillChars = null,
} = {}) {
    if (!Number.isFinite(durationMs) || durationMs < 50) return null;
    const store = loadStore();
    const key = String(modelKey || 'Default (Auto)').trim() || 'Default (Auto)';
    store.activeModelKey = key;
    const prev = store.models[key] || { ...DEFAULT_MODEL_PROFILE };
    const safeChars = Math.max(charCount || 0, 24);
    const cps = safeChars / Math.max(0.25, durationMs / 1000);
    const alpha = prev.sampleCount === 0 ? 1.0 : 0.25;
    const avgLatencyMs = Math.round((prev.avgLatencyMs * (1 - alpha)) + (durationMs * alpha));
    const avgCharsPerSec = Math.round(((prev.avgCharsPerSec * (1 - alpha)) + (cps * alpha)) * 10) / 10;
    const estTokPerSec = Math.max(1, Math.round((avgCharsPerSec / 3.8) * 10) / 10);
    const isLocalTier = avgCharsPerSec < 24 || avgLatencyMs > 8000;

    let avgPrefillCps = prev.avgPrefillCps || null;
    let prefillSamples = prev.prefillSamples || 0;
    if (prefillMs && prefillChars && prefillMs > 50 && prefillChars > 0) {
        const sampleCps = prefillChars / Math.max(0.05, prefillMs / 1000);
        avgPrefillCps = avgPrefillCps
            ? Math.round(((avgPrefillCps * 0.75) + (sampleCps * 0.25)) * 10) / 10
            : Math.round(sampleCps * 10) / 10;
        prefillSamples += 1;
    }

    const next = {
        sampleCount: (prev.sampleCount || 0) + 1,
        avgLatencyMs,
        avgCharsPerSec,
        estTokPerSec,
        isLocalTier,
        avgPrefillCps,
        prefillSamples,
        learnedSpoolThreshold: isLocalTier ? 2 : 4,
        learnedMultiplier: avgLatencyMs > 12000 ? 2.15 : (avgLatencyMs > 6500 ? 1.95 : (avgLatencyMs < 2000 ? 1.65 : 1.75)),
        lastUpdated: Date.now(),
    };
    store.models[key] = next;
    scheduleFlush();
    return next;
}

export function getPrefillEstimate(modelKey = 'Default (Auto)') {
    const p = getModelCadenceProfile(modelKey);
    if (!p.avgPrefillCps || p.prefillSamples < 1) return null;
    return {
        charsPerSec: p.avgPrefillCps,
        samples: p.prefillSamples,
        isLocalTier: Boolean(p.isLocalTier),
    };
}

/**
 * Compute whether TTFT looks like a warm KV cache hit or a cold prefill.
 */
export function estimateCacheHit(modelKey = 'Default (Auto)', { prefillMs = 0, totalChars = 0 } = {}) {
    if (!prefillMs || !totalChars || totalChars < 800) return { verdict: 'unknown', ratio: 1 };
    const est = getPrefillEstimate(modelKey);
    if (est && est.charsPerSec > 0) {
        const expectedColdMs = (totalChars / est.charsPerSec) * 1000;
        if (expectedColdMs >= 1200) {
            const ratio = prefillMs / expectedColdMs;
            if (ratio <= 0.45) return { verdict: 'CACHE HIT', ratio: Math.round(ratio * 100) / 100 };
            if (ratio >= 0.85) return { verdict: 'COLD PREFILL', ratio: Math.round(ratio * 100) / 100 };
        }
    }
    if (prefillMs <= 1600 && totalChars >= 4000) return { verdict: 'CACHE HIT', ratio: 0.25 };
    if (prefillMs >= 6500) return { verdict: 'COLD PREFILL', ratio: 1.0 };
    return { verdict: 'unknown', ratio: 1 };
}

export function getEffectiveNeuralLinkTier(modelKey = 'Default (Auto)', mode = 'auto') {
    if (mode === 'local' || mode === 'cloud') return mode;
    const p = getModelCadenceProfile(modelKey);
    return p.sampleCount > 0 ? (p.isLocalTier ? 'local' : 'cloud') : 'auto';
}
