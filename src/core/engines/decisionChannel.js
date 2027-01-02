// ✨ GACHACHAT & DEN DECISION-MODEL CHANNEL (Layla SDK 8.0.x — THX-01 System One) ✨
// Runs tiny on-device classifications OFF the chat lane (~150ms, 0 KV-cache impact).
// Fail-closed: unavailable / low-confidence always returns { ok: false } -> OOB fallback.

let decisionClient = null;
let probePromise = null;
let status = emptyStatus();
const lastRunAt = new Map();
const DEFAULT_TIMEOUT_MS = 4000;

function emptyStatus() {
    return { state: 'unprobed', available: false, reason: 'unprobed', provider: '', local: false, maxOptions: 0, maxInputTokens: 0 };
}

export function initDecisionCapability(laylaClient) {
    decisionClient = laylaClient || null;
    probePromise = null;
    status = emptyStatus();
    lastRunAt.clear();
}

function getDecisionResource() {
    if (decisionClient?.classifier?.decision) return decisionClient.classifier.decision;
    if (typeof window !== 'undefined' && window.layla?.classifier?.decision) {
        decisionClient = window.layla;
        return decisionClient.classifier.decision;
    }
    return null;
}

export function probeDecisionModel() {
    if (probePromise) return probePromise;
    probePromise = (async () => {
        const resource = getDecisionResource();
        if (!resource || typeof resource.getStatus !== 'function' || typeof resource.make !== 'function') {
            status = { ...emptyStatus(), state: 'unavailable', reason: 'sdk_missing' };
            console.log('[DECISION] Unavailable (SDK surface missing) — OOB/legacy paths active');
            return status;
        }
        try {
            const s = await resource.getStatus();
            if (s && s.available) {
                status = {
                    state: 'armed',
                    available: true,
                    reason: 'ready',
                    provider: String(s.provider || ''),
                    local: Boolean(s.local),
                    maxOptions: Number(s.max_options) > 0 ? Math.floor(Number(s.max_options)) : 0,
                    maxInputTokens: Number(s.max_input_tokens) > 0 ? Math.floor(Number(s.max_input_tokens)) : 0,
                };
                console.log(`[DECISION] ARMED (${status.provider || 'host model'}${status.local ? ' · on-device' : ''}${status.maxOptions ? ` · max ${status.maxOptions} options` : ''})`);
            } else {
                status = { ...emptyStatus(), state: 'unavailable', reason: 'not_installed', provider: String(s?.provider || '') };
                console.log('[DECISION] Not installed (Decision Models mini-app absent) — OOB/legacy paths active');
            }
        } catch (err) {
            status = { ...emptyStatus(), state: 'unavailable', reason: 'host_unsupported' };
            console.log(`[DECISION] Unavailable (${err?.message || err}) — OOB/legacy paths active`);
        }
        return status;
    })();
    return probePromise;
}

export function getDecisionStatus() {
    return status;
}

export function isDecisionAvailable() {
    return status.state === 'armed' && status.available === true;
}

export const DECISION_THRESHOLDS = Object.freeze({
    locationSameChoice: 0.75,
    locationArbiterConf: 0.75,
    moodConf: 0.7,
    consentNoul: 0.85,
    soulGrowthYes: 0.72,
    soulGrowthNo: 0.25,
    castYes: 0.72,
    castNo: 0.25,
});

function offeredPlaceOptions(places, maxOptions) {
    const known = [];
    for (const p of Array.isArray(places) ? places : []) {
        const clean = String(p || '').replace(/["*<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 50);
        if (!clean || known.some((k) => k.toLowerCase() === clean.toLowerCase())) continue;
        known.push(clean);
    }
    const cap = maxOptions > 0 ? Math.max(0, maxOptions - 1) : 11;
    return known.slice(0, cap);
}

export const DECISION_KINDS = {
    locationReconcile: {
        timeoutMs: 4000,
        cooldownMs: 15000,
        build({ routineProse, schedPlace, ping, recentExcerpt } = {}) {
            const state = [
                routineProse ? `Routine: "${String(routineProse).slice(-400)}".` : '',
                schedPlace ? `Routine place: "${String(schedPlace).slice(0, 80)}".` : '',
                `Reported place: "${String(ping || '').slice(0, 80)}".`,
                recentExcerpt ? `Dialogue:\n${String(recentExcerpt).slice(-500)}` : '',
            ].filter(Boolean).join('\n');
            return {
                state,
                questions: {
                    reconcile: {
                        type: 'choice',
                        instructions: 'Is the reported place the SAME venue as the routine place or a genuinely DIFFERENT place?',
                        criteria: {
                            same: 'same building/venue, sub-location, or nickname',
                            different: 'genuinely different place',
                            unclear: 'cannot tell from dialogue',
                        },
                    },
                },
            };
        },
        validate(answers, args) {
            const a = answers?.reconcile;
            if (!a || a.type !== 'choice') return null;
            if (String(a.choice || '').toLowerCase() === 'same' && Number(a.confidence) >= DECISION_THRESHOLDS.locationSameChoice) {
                return { verdict: 'same', canonical: String(args?.canonicalHint || '').trim().slice(0, 80) };
            }
            return null;
        },
    },
    locationArbiter: {
        timeoutMs: 4000,
        cooldownMs: 10000,
        build({ recentExcerpt, places, scheduleHint } = {}) {
            const options = offeredPlaceOptions(places, status.maxOptions);
            if (options.length < 1) return null;
            const criteria = {};
            for (const p of options) criteria[p] = `the scene is at ${p}`;
            criteria.other = 'a different or unlisted place';
            return {
                state: [scheduleHint ? `Routine place: "${String(scheduleHint).slice(0, 80)}"` : '', `Dialogue:\n${String(recentExcerpt || '').slice(-550)}`].filter(Boolean).join('\n'),
                questions: {
                    location: {
                        type: 'choice',
                        instructions: 'Where is this scene physically happening right now?',
                        criteria,
                    },
                },
            };
        },
        validate(answers, args) {
            const a = answers?.location;
            if (!a || a.type !== 'choice') return null;
            const choice = String(a.choice || '');
            if (!choice || choice.toLowerCase() === 'other' || Number(a.confidence) < DECISION_THRESHOLDS.locationArbiterConf) return null;
            if (!offeredPlaceOptions(args?.places, status.maxOptions).includes(choice)) return null;
            return { location: choice };
        },
    },
    moodTick: {
        timeoutMs: 4000,
        cooldownMs: 45000,
        build({ charName, recentExcerpt } = {}) {
            return {
                state: `Dialogue:\n${String(recentExcerpt || '').slice(-450)}`,
                questions: {
                    mood: {
                        type: 'choice',
                        instructions: `Best emotional tone for ${String(charName || 'Character').slice(0, 40)} right now?`,
                        criteria: {
                            CALM: 'relaxed, neutral, steady',
                            WARM: 'affectionate, fond, gentle',
                            PLAYFUL: 'teasing, cheeky, lighthearted',
                            CURIOUS: 'intrigued, inquisitive',
                            FLUSTERED: 'bashful, blushing, shy',
                            HEATED: 'intense, passionate, charged',
                        },
                    },
                },
            };
        },
        validate(answers) {
            const a = answers?.mood;
            if (!a || a.type !== 'choice') return null;
            if (Number(a.confidence) < DECISION_THRESHOLDS.moodConf) return null;
            const pick = String(a.choice || '').toUpperCase();
            return pick ? { mood: pick } : null;
        },
    },
    photoConsent: {
        timeoutMs: 4000,
        cooldownMs: 30000,
        build({ charName, userName, recentExcerpt } = {}) {
            return {
                state: `Dialogue:\n${String(recentExcerpt || '').slice(-450)}`,
                questions: {
                    warrant: {
                        type: 'noul',
                        instructions: `Would ${String(charName || 'She').slice(0, 40)} plausibly send ${String(userName || 'User').slice(0, 40)} a photo RIGHT NOW? Plain text banter with no camera moment is false.`,
                        criteria: {
                            true: 'a photo/selfie moment is happening right now',
                            false: 'normal conversation, no camera moment',
                        },
                    },
                },
            };
        },
        validate(answers) {
            const p = Number(answers?.warrant?.noul);
            if (!Number.isFinite(p)) return null;
            return p >= DECISION_THRESHOLDS.consentNoul ? { warrant: true } : null;
        },
    },
    soulGrowthPregate: {
        timeoutMs: 4000,
        cooldownMs: 10000,
        build({ recentExcerpt } = {}) {
            return {
                state: `Recent exchange:\n${String(recentExcerpt || '').slice(-650)}`,
                questions: {
                    milestone: {
                        type: 'noul',
                        instructions: 'Did a genuine emotional milestone, vow, confession, new inside joke, or lasting turning point occur in this exchange? Ordinary banter is false.',
                        criteria: {
                            true: 'meaningful milestone worth journaling or updating bond/lore',
                            false: 'ordinary conversation, no lasting milestone',
                        },
                    },
                },
            };
        },
        validate(answers) {
            const p = Number(answers?.milestone?.noul);
            if (!Number.isFinite(p)) return null;
            if (p >= DECISION_THRESHOLDS.soulGrowthYes) return { warrant: true, score: p };
            if (p <= DECISION_THRESHOLDS.soulGrowthNo) return { warrant: false, score: p };
            return null;
        },
    },
    castPregate: {
        timeoutMs: 4000,
        cooldownMs: 15000,
        build({ recentExcerpt } = {}) {
            return {
                state: `Recent exchange:\n${String(recentExcerpt || '').slice(-650)}`,
                questions: {
                    cast: {
                        type: 'noul',
                        instructions: 'Did a named recurring side character (NPC) or a distinct persistent named setting/location appear or update in this exchange?',
                        criteria: {
                            true: 'a named NPC or distinct persistent location appeared',
                            false: 'no new or recurring named NPC or location',
                        },
                    },
                },
            };
        },
        validate(answers) {
            const p = Number(answers?.cast?.noul);
            if (!Number.isFinite(p)) return null;
            if (p >= DECISION_THRESHOLDS.castYes) return { warrant: true, score: p };
            if (p <= DECISION_THRESHOLDS.castNo) return { warrant: false, score: p };
            return null;
        },
    },
};

function questionOptionCount(q) {
    if (!q || typeof q !== 'object') return 0;
    if (q.type === 'noul') return 2;
    if (q.type === 'choice') return Array.isArray(q.criteria) ? q.criteria.length : Object.keys(q.criteria || {}).length;
    if (q.type === 'score') return Array.isArray(q.criteria) ? q.criteria.length : 0;
    return 0;
}

export async function askDecision(kind, args = {}) {
    const t0 = Date.now();
    const done = (res) => ({ latencyMs: Date.now() - t0, ...res });
    const spec = DECISION_KINDS[kind];
    if (!spec) return done({ ok: false, error: 'unknown_kind' });
    if (!isDecisionAvailable()) return done({ ok: false, error: 'unavailable' });
    const resource = getDecisionResource();
    if (!resource) return done({ ok: false, error: 'unavailable' });
    const now = Date.now();
    if (now - (lastRunAt.get(kind) || 0) < spec.cooldownMs) return done({ ok: false, error: 'cooldown' });
    let request = null;
    try { request = spec.build(args, status); } catch { request = null; }
    if (!request?.questions) return done({ ok: false, error: 'no_options' });
    for (const q of Object.values(request.questions)) {
        if (status.maxOptions > 0 && questionOptionCount(q) > status.maxOptions) {
            return done({ ok: false, error: 'options_overflow' });
        }
    }
    lastRunAt.set(kind, now);
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch { /* ignore */ } }, spec.timeoutMs || DEFAULT_TIMEOUT_MS) : null;
    timer?.unref?.();
    try {
        const res = await resource.make(request, ctrl ? { signal: ctrl.signal } : undefined);
        const data = spec.validate(res?.answers, args);
        if (!data) {
            console.log(`[DECISION] ${kind} below threshold (${Date.now() - t0}ms) -> OOB fallback`);
            return done({ ok: false, error: 'below_threshold' });
        }
        console.log(`[DECISION] ${kind} OK (${Date.now() - t0}ms):`, JSON.stringify(data));
        return done({ ok: true, data });
    } catch (err) {
        console.log(`[DECISION] ${kind} error (${Date.now() - t0}ms): ${err?.message || err}`);
        return done({ ok: false, error: String(err?.message || err || 'error') });
    } finally {
        if (timer) clearTimeout(timer);
    }
}
