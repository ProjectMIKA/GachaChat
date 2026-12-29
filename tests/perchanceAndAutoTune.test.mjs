import test from 'node:test';
import assert from 'node:assert/strict';
import {
    PROMPTING_STYLES,
    applyAutoEngineTuning,
    classifyImageModel,
    getRecommendedImageEngineProfile,
} from '../src/core/engines/imageDirector.js';
import {
    PERCHANCE_MODEL_ID,
    PERCHANCE_STYLE_PRESETS,
    buildPerchanceStyledPrompt,
    normalizePerchanceSlug,
    resolvePerchancePageUrl,
    sanitizePerchancePrompt,
} from '../src/core/engines/perchanceRelay.js';

test('auto engine tuning selects optimal prompting style and token budget per architecture', () => {
    assert.equal(classifyImageModel('flux-schnell-q4', 'FLUX.1 Schnell'), 'long_encoder');
    assert.equal(classifyImageModel('sdxl-turbo', 'DreamShaper Turbo'), 'step_distilled');
    assert.equal(classifyImageModel('illustrious-xl', 'Illustrious XL'), 'unknown');

    const pc = applyAutoEngineTuning({ autoTuneEnginePrefs: true }, PERCHANCE_MODEL_ID, 'Perchance Cloud');
    assert.equal(pc.recommended.promptingStyle, PROMPTING_STYLES.HYBRID_PERCHANCE);
    assert.equal(pc.recommended.tokenBudget, 512);
    assert.equal(pc.imageSettings.backend, 'perchance');
    assert.equal(pc.imageSettings.promptingStylePrefs[PERCHANCE_MODEL_ID], PROMPTING_STYLES.HYBRID_PERCHANCE);
    assert.equal(pc.imageSettings.deepPromptPrefs.tokenBudget, 512);

    const fl = getRecommendedImageEngineProfile('chroma-v1', 'Chroma FLUX');
    assert.equal(fl.promptingStyle, PROMPTING_STYLES.FLUX);
    assert.equal(fl.tokenBudget, 256);

    const sd = getRecommendedImageEngineProfile('pony-v6', 'Pony Diffusion XL');
    assert.equal(sd.promptingStyle, PROMPTING_STYLES.DANBOORU);
    assert.equal(sd.tokenBudget, 77);

    // Manual override respected when autoTuneEnginePrefs is false
    const manual = applyAutoEngineTuning(
        {
            autoTuneEnginePrefs: false,
            promptingStylePrefs: { 'flux-dev': PROMPTING_STYLES.DANBOORU },
            deepPromptPrefs: { tokenBudget: 128 },
        },
        'flux-dev',
        'FLUX Dev',
    );
    assert.equal(manual.applied, false);
    assert.equal(manual.imageSettings.promptingStylePrefs['flux-dev'], PROMPTING_STYLES.DANBOORU);
    assert.equal(manual.imageSettings.deepPromptPrefs.tokenBudget, 128);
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
