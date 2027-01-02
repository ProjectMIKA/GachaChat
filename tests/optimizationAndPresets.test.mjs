import test from 'node:test';
import assert from 'node:assert/strict';
import { pickDailyClosetItem, computeMeowDiagnostic, buildMeowTailContext } from '../src/core/engines/meowEngine.js';
import {
    estimateCacheHit,
    getEffectiveNeuralLinkTier,
    getPrefillEstimate,
    recordLlmTelemetry,
    resetTelemetryStoreForTests,
} from '../src/core/engines/neuralCadenceEngine.js';
import {
    askDecision,
    initDecisionCapability,
    probeDecisionModel,
} from '../src/core/engines/decisionChannel.js';
import { findDuplicateMemories } from '../src/core/engines/memoryHygiene.js';
import { buildOobPhotoTagsAsk } from '../src/core/engines/imageDirector.js';

test('pickDailyClosetItem selects one deterministic item and eliminates pipe dumps', () => {
    const raw = 'purple_spaghetti_strap_top | oversized_white_hoodie | black_cropped_tee | cozy_mint_knit_sweater';
    const d1 = new Date('2027-01-01T14:00:00');
    const a = pickDailyClosetItem(raw, 'mika', d1);
    const b = pickDailyClosetItem(raw, 'mika', d1);
    assert.equal(a, b);
    assert.ok(!a.includes('|'));
    assert.ok(raw.split('|').map((s) => s.trim()).includes(a));

    const char = {
        id: 'mika',
        name: 'Mika',
        meowClosetOverride: raw,
    };
    const diag = computeMeowDiagnostic(char, d1);
    assert.ok(!String(diag.wearing || '').includes('|'));
    const tail = buildMeowTailContext(char, d1);
    assert.ok(!tail.includes('| oversized_white_hoodie'));
});

test('neuralCadenceEngine records telemetry, prefill estimates, cache hit verdict, and tier detection', () => {
    resetTelemetryStoreForTests();
    const prof = recordLlmTelemetry('local-qwen-7b', {
        durationMs: 10000,
        charCount: 150,
        prefillMs: 4000,
        prefillChars: 4000,
    });
    assert.equal(prof.isLocalTier, true);
    const est = getPrefillEstimate('local-qwen-7b');
    assert.ok(est && est.charsPerSec > 0);

    const hit = estimateCacheHit('local-qwen-7b', { prefillMs: 500, totalChars: 4000 });
    assert.equal(hit.verdict, 'CACHE HIT');
    const cold = estimateCacheHit('local-qwen-7b', { prefillMs: 4500, totalChars: 4000 });
    assert.equal(cold.verdict, 'COLD PREFILL');

    assert.equal(getEffectiveNeuralLinkTier('local-qwen-7b', 'auto'), 'local');
    assert.equal(getEffectiveNeuralLinkTier('local-qwen-7b', 'cloud'), 'cloud');
    assert.equal(getEffectiveNeuralLinkTier('local-qwen-7b', 'local'), 'local');
});

test('decisionChannel soulGrowthPregate and castPregate handle confident yes/no and fail closed', async () => {
    let nextScore = 0.1;
    initDecisionCapability({
        classifier: {
            decision: {
                async getStatus() {
                    return { available: true, provider: 'mock', local: true, max_options: 12, max_input_tokens: 1024 };
                },
                async make(req) {
                    const key = Object.keys(req.questions)[0];
                    return { answers: { [key]: { type: 'noul', noul: nextScore } } };
                },
            },
        },
    });
    await probeDecisionModel();

    nextScore = 0.12;
    const sgNo = await askDecision('soulGrowthPregate', { recentExcerpt: 'brb grabbing water' });
    assert.equal(sgNo.ok, true);
    assert.equal(sgNo.data.warrant, false);

    nextScore = 0.9;
    const castYes = await askDecision('castPregate', { recentExcerpt: 'Vex walked into the Neon Bar.' });
    assert.equal(castYes.ok, true);
    assert.equal(castYes.data.warrant, true);

    // Mid-band uncertainty fails closed
    initDecisionCapability({
        classifier: {
            decision: {
                async getStatus() {
                    return { available: true, provider: 'mock', local: true, max_options: 12 };
                },
                async make(req) {
                    const key = Object.keys(req.questions)[0];
                    return { answers: { [key]: { type: 'noul', noul: 0.5 } } };
                },
            },
        },
    });
    await probeDecisionModel();
    const mid = await askDecision('soulGrowthPregate', { recentExcerpt: 'maybe something happened' });
    assert.equal(mid.ok, false);
    assert.equal(mid.error, 'below_threshold');
});

test('memoryHygiene findDuplicateMemories keeps oldest and flags newer duplicates only', () => {
    const res = findDuplicateMemories([
        { id: 30, text: 'We ate ramen at midnight.', timestamp: 300 },
        { id: 10, text: 'We ate ramen at midnight.', timestamp: 100 },
        { id: 20, text: 'Unique rooftop memory.', timestamp: 200 },
    ]);
    assert.equal(res.duplicateCount, 1);
    assert.deepEqual(res.duplicateIds, [30]);
    assert.equal(res.groups[0].keep.id, 10);
});

test('imageDirector buildOobPhotoTagsAsk trims excerpt and omits JSON example when nativeOob=true', () => {
    const longExcerpt = 'A'.repeat(850);
    const nativeAsk = buildOobPhotoTagsAsk({
        character: { name: 'Mika' },
        recentExcerpt: longExcerpt,
        nativeOob: true,
    });
    const statelessAsk = buildOobPhotoTagsAsk({
        character: { name: 'Mika' },
        recentExcerpt: longExcerpt,
        nativeOob: false,
    });
    assert.ok(nativeAsk.message.length < statelessAsk.message.length);
});
