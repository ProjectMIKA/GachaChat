import test from 'node:test';
import assert from 'node:assert/strict';
import {
    applyAutoEngineTuning,
    assembleImagePrompt,
    buildOobPhotoTagsAsk,
    parseOobPhotoTagsResponse,
    PROMPTING_STYLES,
} from '../src/core/engines/imageDirector.js';
import {
    clearOobScenePresenceOnMove,
    resolveActiveSceneNpcs,
    setNpcScenePresence,
} from '../src/core/engines/meowEngine.js';

test('applyAutoEngineTuning preserves user-saved per-model style & deepPromptPrefs and resets only with force', () => {
    const initial = {
        autoTuneEnginePrefs: true,
        selectedModel: 'model-a',
        promptingStylePrefs: {},
        deepPromptPrefs: {},
    };
    const first = applyAutoEngineTuning(initial, 'model-a', 'Illustrious XL');
    assert.equal(first.applied, true);

    // User customizes Model A: turns Deep Prompt Encoder ON with 256 budget and FLUX style
    const userSaved = {
        ...first.imageSettings,
        promptingStylePrefs: { ...first.imageSettings.promptingStylePrefs, 'model-a': PROMPTING_STYLES.FLUX },
        deepPromptPrefs: { ...first.imageSettings.deepPromptPrefs, 'model-a': { enabled: true, budget: 256, style: 'cinematic', sceneMode: 'smart', alloc: null } },
    };

    // Switch to Model B -> Model A saved config MUST remain untouched
    const switchedToB = applyAutoEngineTuning(userSaved, 'model-b', 'Pony Diffusion');
    assert.equal(switchedToB.imageSettings.promptingStylePrefs['model-a'], PROMPTING_STYLES.FLUX);
    assert.equal(switchedToB.imageSettings.deepPromptPrefs['model-a'].enabled, true);
    assert.equal(switchedToB.imageSettings.deepPromptPrefs['model-a'].budget, 256);

    // Switch back to Model A -> restores saved config instead of overwriting!
    const backToA = applyAutoEngineTuning(switchedToB.imageSettings, 'model-a', 'Illustrious XL');
    assert.equal(backToA.restored, true);
    assert.equal(backToA.applied, false);
    assert.equal(backToA.imageSettings.promptingStylePrefs['model-a'], PROMPTING_STYLES.FLUX);
    assert.equal(backToA.imageSettings.deepPromptPrefs['model-a'].enabled, true);
    assert.equal(backToA.imageSettings.deepPromptPrefs['model-a'].budget, 256);

    // Force reset snaps Model A back to recommended defaults
    const forced = applyAutoEngineTuning(backToA.imageSettings, 'model-a', 'Illustrious XL', { force: true });
    assert.equal(forced.applied, true);
    assert.equal(forced.imageSettings.promptingStylePrefs['model-a'], PROMPTING_STYLES.DANBOORU);
    assert.equal(forced.imageSettings.deepPromptPrefs['model-a'].enabled, false);
    assert.equal(forced.imageSettings.deepPromptPrefs['model-a'].budget, 77);
});

test('MEOW scenePresence pin/TTL/move-clear & linked character live resolution', () => {
    const baseChar = { id: 'mika', name: 'Mika', coreAppearance: '1girl, chestnut hair, amber eyes' };
    const npcLore = {
        id: 'lore_kira',
        category: 'npc',
        name: 'Kira',
        npcProfile: {
            coreAppearance: '1girl, silver hair, blue eyes',
            defaultOutfit: 'navy cardigan',
            linkedCharacterId: 'char_kira',
        },
    };
    const linkedCard = {
        id: 'char_kira',
        name: 'Kira',
        coreAppearance: '1girl, long silver hair, sapphire eyes, glasses',
        meowClosetOverride: 'black trenchcoat',
    };

    const pinnedChar = { ...baseChar, scenePresence: setNpcScenePresence(baseChar, npcLore, { present: true, source: 'pinned', nowMs: 1000 }) };
    const resolvedPinned = resolveActiveSceneNpcs(pinnedChar, [npcLore], [linkedCard], 1000 + 5 * 60 * 60 * 1000);
    assert.equal(resolvedPinned.length, 1);
    assert.match(resolvedPinned[0].coreAppearance, /sapphire eyes/i);

    const oobChar = { ...baseChar, scenePresence: setNpcScenePresence(baseChar, npcLore, { present: true, source: 'oob', nowMs: 1000 }) };
    const expiredOob = resolveActiveSceneNpcs(oobChar, [npcLore], [], 1000 + 3 * 60 * 60 * 1000);
    assert.equal(expiredOob.length, 0);

    const movedPinned = clearOobScenePresenceOnMove(pinnedChar, 'Beach', 'Cafe');
    assert.equal(movedPinned.presentNpcs.length, 1);
    const movedOob = clearOobScenePresenceOnMove(oobChar, 'Beach', 'Cafe');
    assert.equal(movedOob.presentNpcs.length, 0);
});

test('2-character Danbooru BREAK chunks, CLIP-77 fallback, FLUX LEFT/RIGHT, Hybrid tail, and co_star OOB parsing', () => {
    const mainChar = { id: 'mika', name: 'Mika', coreAppearance: '1girl, solo, orange hair, amber eyes, tiger ears' };
    const coStar = { name: 'Kira', coreAppearance: '1girl, solo, silver hair, blue eyes', outfit: 'navy cardigan', pose: 'leaning smiling', framing: 'side by side', present: true };

    // OOB co_star ask & parse
    const ask = buildOobPhotoTagsAsk({ character: mainChar, coStarCandidates: [coStar], recentExcerpt: 'Kira leans beside Mika at the arcade.' });
    assert.match(ask.message, /CO-STAR APPEARANCE LOCK/);
    const parsed = parseOobPhotoTagsResponse('{"outfit":"black hoodie","pose_and_expression":"smiling","environment":"retro arcade","co_star":{"present":true,"name":"Kira","outfit":"navy cardigan","pose":"waving","framing":"side by side"}}');
    assert.equal(parsed.coStar.present, true);
    assert.equal(parsed.coStar.name, 'Kira');

    // Danbooru with BREAK chunks
    const breakRes = assembleImagePrompt({
        character: mainChar,
        structuredTags: { outfit: 'black hoodie', pose: 'grinning', environment: 'retro arcade' },
        coStar,
        imageSettings: {
            selectedModel: 'sdxl-illustrious',
            promptingStylePrefs: { 'sdxl-illustrious': PROMPTING_STYLES.DANBOORU },
            deepPromptPrefs: { 'sdxl-illustrious': { enabled: true, budget: 256, style: 'dynamic', sceneMode: 'off', alloc: null } },
            multiCharBreakChunks: true,
        },
        modelId: 'sdxl-illustrious',
    });
    assert.match(breakRes.prompt, /\b2girls\b/);
    assert.match(breakRes.prompt, / BREAK /);
    assert.ok(!/\bsolo\b/i.test(breakRes.prompt), 'solo must be stripped in 2-character prompt');
    assert.match(breakRes.prompt, /standing on the left/i);
    assert.match(breakRes.prompt, /standing on the right/i);

    // CLIP-77 fallback (no BREAK)
    const clipRes = assembleImagePrompt({
        character: mainChar,
        structuredTags: { outfit: 'black hoodie', pose: 'grinning', environment: 'retro arcade' },
        coStar,
        imageSettings: {
            selectedModel: 'sd15-clip',
            promptingStylePrefs: { 'sd15-clip': PROMPTING_STYLES.DANBOORU },
            deepPromptPrefs: { 'sd15-clip': { enabled: false, budget: 77, style: 'dynamic', sceneMode: 'off', alloc: null } },
            multiCharBreakChunks: true,
        },
        modelId: 'sd15-clip',
    });
    assert.match(clipRes.prompt, /\b2girls\b/);
    assert.ok(!/ BREAK /.test(clipRes.prompt));

    // FLUX LEFT/RIGHT/SETTING
    const fluxRes = assembleImagePrompt({
        character: mainChar,
        structuredTags: { outfit: 'black hoodie', pose: 'grinning', environment: 'retro arcade' },
        coStar: { ...coStar, coreAppearance: '1boy, short black hair, green eyes' },
        imageSettings: {
            selectedModel: 'flux-dev',
            promptingStylePrefs: { 'flux-dev': PROMPTING_STYLES.FLUX },
            deepPromptPrefs: { 'flux-dev': { enabled: true, budget: 256, style: 'dynamic', sceneMode: 'off', alloc: null } },
        },
        modelId: 'flux-dev',
    });
    assert.match(fluxRes.prompt, /LEFT:/);
    assert.match(fluxRes.prompt, /RIGHT:/);
    assert.match(fluxRes.prompt, /SETTING:/);

    // Perchance Hybrid omits individual hair/eye tags from bottom tail block
    const hybridRes = assembleImagePrompt({
        character: mainChar,
        structuredTags: { outfit: 'black hoodie', pose: 'grinning', environment: 'retro arcade' },
        coStar,
        imageSettings: {
            selectedModel: 'perchance-cloud',
            promptingStylePrefs: { 'perchance-cloud': PROMPTING_STYLES.HYBRID_PERCHANCE },
            deepPromptPrefs: { 'perchance-cloud': { enabled: true, budget: 512, style: 'dynamic', sceneMode: 'off', alloc: null } },
        },
        modelId: 'perchance-cloud',
    });
    const [prose, tail] = hybridRes.prompt.split(/\n\n/, 2);
    assert.match(prose, /LEFT:/);
    assert.match(prose, /RIGHT:/);
    assert.match(tail, /\b2girls\b/);
    assert.ok(!/silver hair|orange hair/i.test(tail), 'bottom hybrid anchor must not interleave character traits');
});
