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
import {
    buildOobPhotoTagsAsk,
    decideSendsPhoto,
    formatRecentDialogueForDirector,
    parseOobPhotoTagsResponse,
    resolveSceneAttireFromContext,
} from '../src/core/engines/imageDirector.js';
import { parseGeofenceJudgeResponse } from '../src/core/engines/meowEngine.js';
import { parseFirstPersonMemoryResponse } from '../src/core/engines/compactorEngine.js';
import { withRetry, isBridgeDeadError, describeSaveError } from '../src/core/engines/dbResilience.js';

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

test('imageDirector buildOobPhotoTagsAsk always embeds inline JSON keys even when nativeOob=true', () => {
    const longExcerpt = 'A'.repeat(1050);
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
    assert.ok(nativeAsk.message.includes('"outfit"'));
    assert.ok(nativeAsk.message.includes('"pose_and_expression"'));
    assert.ok(nativeAsk.message.includes('"environment"'));
    assert.ok(nativeAsk.message.length < statelessAsk.message.length);
});

test('parseOobPhotoTagsResponse rescues screenshot flat-tags JSON, arrays, aliases, trailing commas, and labeled text while failing closed', () => {
    // Exact screenshot payload wrapped in markdown fence
    const screenshotPayload = '```json\n{\n  "tags": "outdoors, forest, campsite, grass, day, oversized shirt, shorts, lying on top, looking up, smug, grin, selfie pose",\n  "rating": "safe",\n  "send_image": true\n}\n```';
    const shot = parseOobPhotoTagsResponse(screenshotPayload);
    assert.ok(shot);
    assert.ok(shot.outfit.includes('oversized shirt'));
    assert.ok(shot.environment.includes('campsite'));
    assert.ok(shot.pose.includes('selfie pose'));

    // Arrays + key aliases + trailing comma + unclosed think tag
    const messy = '<think>hmm\n{"clothing": ["black hoodie", "pleated skirt",], "action": ["peace sign", "wink"], "setting": "rooftop, sunset",}';
    const messyRes = parseOobPhotoTagsResponse(messy);
    assert.ok(messyRes);
    assert.ok(messyRes.outfit.includes('black hoodie'));
    assert.ok(messyRes.pose.includes('peace sign'));
    assert.ok(messyRes.environment.includes('rooftop'));

    // Labeled non-JSON fallback
    const labeled = 'Outfit: oversized white tee, black shorts\nPose: selfie, grin\nEnvironment: forest campsite, golden hour';
    const labRes = parseOobPhotoTagsResponse(labeled);
    assert.ok(labRes);
    assert.ok(labRes.outfit.includes('oversized white tee'));
    assert.ok(labRes.pose.includes('selfie'));

    // Fail-closed on refusals and numeric skew-only objects
    assert.equal(parseOobPhotoTagsResponse("I'm sorry, I can't generate that image description."), null);
    assert.equal(parseOobPhotoTagsResponse('{"outfit":1,"pose":1,"env":1,"deep":1}'), null);
    assert.equal(parseOobPhotoTagsResponse(''), null);
});

test('formatRecentDialogueForDirector preserves the trailing end of the latest multi-paragraph reply', () => {
    const longReply = `${'intro chatter '.repeat(45)}*I pull off the work polo and slip into an oversized tee, snapping a selfie.*`;
    const formatted = formatRecentDialogueForDirector([
        { role: 'user', content: 'Get comfy and send a selfie!' },
        { role: 'assistant', speakerName: 'Raevi', content: longReply },
    ], 4);
    assert.ok(formatted.includes('oversized tee'));
    assert.ok(formatted.includes('snapping a selfie'));
});

test('forgiving geofence & memoryExtract parsers handle trailing commas and raw newlines', () => {
    const geo = parseGeofenceJudgeResponse('{"moved": "true", "canonical_place": "Forest Campsite",}');
    assert.deepEqual(geo, { moved: true, place: 'Forest Campsite' });

    const mem = parseFirstPersonMemoryResponse('{"memory": "I laughed by the fire\nwith Master all night.", "location": "Campsite",}');
    assert.ok(mem && !mem.skipped);
    assert.ok(mem.text.includes('laughed by the fire'));
    assert.equal(mem.location, 'Campsite');
});

test('verdict-first decideSendsPhoto triggers on *Click.* and honors explicit false & refusals', () => {
    assert.equal(decideSendsPhoto({ messageText: '*Click.* There, happy?' }).send, true);
    assert.equal(decideSendsPhoto({ sendImageVerdict: 'false', messageText: '*adjusts her phone* Not yet!' }).send, false);
    assert.equal(decideSendsPhoto({ sendImageVerdict: 'true', messageText: 'No way, not sending a pic!' }).send, false);
    assert.equal(decideSendsPhoto({ sendImageVerdict: 'true', messageText: 'No way... ok fine, just for you!' }).send, true);
});

test('resolveSceneAttireFromContext detects swimwear and comfy/sleepwear swaps', () => {
    assert.equal(resolveSceneAttireFromContext({ recentText: 'Jumping into the pool in my bikini!' }), 'bikini');
    assert.equal(resolveSceneAttireFromContext({ recentText: 'Changing into an oversized shirt and getting comfy' }), 'oversized shirt, shorts');
});

test('dbResilience retries transient failures and classifies dead bridge errors', async () => {
    let calls = 0;
    const val = await withRetry(async () => {
        calls += 1;
        if (calls < 3) throw new Error('NativeDatabase NullPointerException');
        return 'ok';
    }, { attempts: 3, delays: [0, 0] });
    assert.equal(val, 'ok');
    assert.equal(calls, 3);
    assert.equal(isBridgeDeadError(new Error('Error processing Layla API message: NullPointerException')), true);
    assert.equal(isBridgeDeadError(new Error('syntax error near SELECT')), false);
    assert.ok(describeSaveError(new Error('NullPointerException')).includes('Fully close Layla'));
});
