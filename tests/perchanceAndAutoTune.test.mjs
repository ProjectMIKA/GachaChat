import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS,
    PROMPTING_STYLES,
    applyAutoEngineTuning,
    assembleImagePrompt,
    buildCustomOobAsk,
    classifyImageModel,
    composeHybridPerchancePrompt,
    getDeepPromptPrefsForModel,
    getRecommendedImageEngineProfile,
    resolveImageBudgets,
    stepDeepAlloc,
    stripTagWeights,
} from '../src/core/engines/imageDirector.js';
import {
    SYSTEM_DIRECTIVE_PRESETS,
    createDefaultSettings,
    mergeSettings,
} from '../src/core/engines/cartridges.js';
import {
    PERCHANCE_MODEL_ID,
    PERCHANCE_STYLE_PRESETS,
    buildPerchanceStyledPrompt,
    normalizePerchanceSlug,
    resolvePerchancePageUrl,
    sanitizePerchancePrompt,
} from '../src/core/engines/perchanceRelay.js';

test('auto engine tuning selects optimal prompting style and per-model deepPromptPrefs', () => {
    assert.equal(classifyImageModel('flux-schnell-q4', 'FLUX.1 Schnell'), 'long_encoder');
    assert.equal(classifyImageModel('sdxl-turbo', 'DreamShaper Turbo'), 'step_distilled');
    assert.equal(classifyImageModel('illustrious-xl', 'Illustrious XL'), 'unknown');

    const pc = applyAutoEngineTuning({ autoTuneEnginePrefs: true }, PERCHANCE_MODEL_ID, 'Perchance Cloud');
    assert.equal(pc.recommended.promptingStyle, PROMPTING_STYLES.HYBRID_PERCHANCE);
    assert.equal(pc.recommended.tokenBudget, 512);
    assert.equal(pc.recommended.deepEnabled, true);
    assert.equal(pc.imageSettings.backend, 'perchance');
    assert.equal(pc.imageSettings.promptingStylePrefs[PERCHANCE_MODEL_ID], PROMPTING_STYLES.HYBRID_PERCHANCE);
    assert.equal(pc.imageSettings.deepPromptPrefs[PERCHANCE_MODEL_ID].enabled, true);
    assert.equal(pc.imageSettings.deepPromptPrefs[PERCHANCE_MODEL_ID].budget, 512);

    const fl = getRecommendedImageEngineProfile('chroma-v1', 'Chroma FLUX');
    assert.equal(fl.promptingStyle, PROMPTING_STYLES.FLUX);
    assert.equal(fl.tokenBudget, 256);

    const sd = getRecommendedImageEngineProfile('pony-v6', 'Pony Diffusion XL');
    assert.equal(sd.promptingStyle, PROMPTING_STYLES.DANBOORU);
    assert.equal(sd.tokenBudget, 77);
    assert.equal(sd.deepEnabled, false);

    // Manual override respected when autoTuneEnginePrefs is false
    const manual = applyAutoEngineTuning(
        {
            autoTuneEnginePrefs: false,
            promptingStylePrefs: { 'flux-dev': PROMPTING_STYLES.DANBOORU },
            deepPromptPrefs: { 'flux-dev': { enabled: true, budget: 128, style: 'fashion', sceneMode: 'pools', alloc: null } },
        },
        'flux-dev',
        'FLUX Dev',
    );
    assert.equal(manual.applied, false);
    assert.equal(manual.imageSettings.promptingStylePrefs['flux-dev'], PROMPTING_STYLES.DANBOORU);
    assert.equal(manual.imageSettings.deepPromptPrefs['flux-dev'].budget, 128);
});

test('deepPromptPrefs resolves tiers, style skews, zero-sum custom alloc, and sacred core floor', () => {
    // Legacy flat fallback works seamlessly
    const legacy = getDeepPromptPrefsForModel({ tokenBudget: 256, directorStyle: 'cinematic' }, 'flux-1');
    assert.equal(legacy.enabled, true);
    assert.equal(legacy.budget, 256);
    assert.equal(legacy.style, 'cinematic');

    // Disabled always uses legacy 77 row
    const offRow = resolveImageBudgets({ enabled: false, budget: 512, style: 'cinematic' });
    assert.equal(offRow.tier, 77);
    assert.equal(offRow.core, 8);
    assert.equal(offRow.deep, 0);

    // Style skew adjusts non-alloc budgets
    const dyn256 = resolveImageBudgets({ enabled: true, budget: 256, style: 'dynamic', alloc: null });
    const cin256 = resolveImageBudgets({ enabled: true, budget: 256, style: 'cinematic', alloc: null });
    assert.ok(cin256.deep > dyn256.deep);

    // Interpolated extended tier 1024
    const row1024 = resolveImageBudgets({ enabled: true, budget: 1024, style: 'dynamic', alloc: null });
    assert.equal(row1024.tier, 1024);
    assert.ok(row1024.core >= 8);

    // stepDeepAlloc enforces 8-tag core floor and zero-sum pool cap
    const floorAlloc = stepDeepAlloc(dyn256, { prefix: 14, core: 8, outfit: 5, pose: 8, env: 8, deep: 8 }, 256, 'core', -1);
    assert.equal(floorAlloc.core, 8);
    const overPool = stepDeepAlloc(dyn256, { prefix: 14, core: 12, outfit: 5, pose: 8, env: 8, deep: 8 }, 256, 'outfit', 1);
    assert.equal(overPool.outfit, 5); // pool already full (29/29)
    const freed = stepDeepAlloc(dyn256, { prefix: 14, core: 12, outfit: 5, pose: 8, env: 7, deep: 8 }, 256, 'outfit', 1);
    assert.equal(freed.outfit, 6);
});

test('hybrid Perchance prompt, tag weights, custom OOB ask, and LocalDream scrubber mode', () => {
    assert.equal(stripTagWeights('(crimson eyes:1.4), ((masterpiece)), [smile]'), 'crimson eyes, masterpiece, smile');
    const hyb = composeHybridPerchancePrompt('LEFT: A catgirl smiles.', '(masterpiece:1.2), neon alley');
    assert.equal(hyb, 'LEFT: A catgirl smiles.\n\nmasterpiece, neon alley');
    // Idempotent if already composed
    assert.equal(composeHybridPerchancePrompt(hyb, '(masterpiece:1.2), neon alley'), hyb);

    const ask = buildCustomOobAsk('silver hair, smirk', 'Rewrite: {{TAGS}}');
    assert.ok(ask.includes('silver hair, smirk'));
    assert.match(ask, /return only json/i);
    assert.ok(DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS.includes('{{TAGS}}'));

    // LocalDream Scrubber Mode strips prefix tags out of body instead of prepending them
    const scrubbed = assembleImagePrompt({
        character: { coreAppearance: 'silver hair, amber eyes' },
        sceneTags: 'masterpiece, cozy cafe, warm lighting',
        imageSettings: {
            selectedModel: 'sdxl',
            useLocalDreamPrefix: true,
            imagePrefix: 'masterpiece, best quality',
        },
    });
    assert.ok(!scrubbed.prompt.toLowerCase().includes('masterpiece'));
    assert.ok(scrubbed.prompt.toLowerCase().includes('cozy cafe'));
});

test('systemDirectives defaults, presets, and deep merge preserve existing scopes', () => {
    assert.ok(SYSTEM_DIRECTIVE_PRESETS.global.length >= 3);
    assert.ok(SYSTEM_DIRECTIVE_PRESETS.chat.length >= 3);
    assert.ok(SYSTEM_DIRECTIVE_PRESETS.group.length >= 3);
    const s0 = createDefaultSettings();
    assert.equal(s0.enableSystemDirectives, false);
    const s1 = mergeSettings(s0, { enableSystemDirectives: true, systemDirectives: { global: 'WORLD' } });
    const s2 = mergeSettings(s1, { systemDirectives: { chat: 'CHAT' } });
    assert.equal(s2.enableSystemDirectives, true);
    assert.equal(s2.systemDirectives.global, 'WORLD');
    assert.equal(s2.systemDirectives.chat, 'CHAT');
});

test('perchanceRelay slug, URL, sanitizer, and 7 style presets work cleanly', () => {
    assert.equal(PERCHANCE_MODEL_ID, 'perchance-cloud');
    assert.equal(PERCHANCE_STYLE_PRESETS.length, 7);
    assert.equal(normalizePerchanceSlug('https://perchance.org/my-bridge#channel=abc'), 'my-bridge');
    assert.equal(resolvePerchancePageUrl('my-bridge', 'gs-test-1'), 'https://perchance.org/my-bridge#channel=gs-test-1');
    assert.equal(sanitizePerchancePrompt('[catgirl] {smirk}\nrain'), '(catgirl) (smirk) rain');
    const styled = buildPerchanceStyledPrompt('catgirl on rooftop', { stylePreset: 'drawn_anime', negativePrompt: 'watermark' });
    assert.match(styled.prompt, /drawn anime art/i);
    assert.match(styled.prompt, /catgirl on rooftop/i);
    assert.match(styled.negativePrompt, /watermark/i);
});
