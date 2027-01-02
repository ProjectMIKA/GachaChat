import test from 'node:test';
import assert from 'node:assert/strict';
import {
    BUILT_IN_PRESETS,
    CARTRIDGE_MANIFEST,
    countSlottedCartridges,
    createDefaultSettings,
    mergeSettings,
} from '../src/core/engines/cartridges.js';
import { MOOD_AFFECTS_PROMPT, extractMoodFromReply } from '../src/core/engines/moodEngine.js';
import { THEME_PRESETS, resolveThemeVars } from '../src/core/engines/themes.js';

test('6-bay ROM rack contains only chat-focused cartridges (no Positions Engine or P.A.W.S.)', () => {
    assert.equal(CARTRIDGE_MANIFEST.length, 6);
    const ids = CARTRIDGE_MANIFEST.map((c) => c.id);
    assert.deepEqual(ids, ['meow', 'oob_glass', 'soul_os', 'purr', 'late_night', 'preset_engine']);
    assert.ok(!ids.includes('arcade'));
    assert.ok(!ids.includes('daw'));
    assert.ok(!ids.includes('obsession'));
    assert.ok(!ids.includes('mika_proxy'));
});

test('built-in loadout presets and default settings', () => {
    const def = createDefaultSettings();
    assert.equal(def.themeId, 'terminal_green');
    assert.equal(def.quickRepliesEnabled, false);
    assert.equal(def.bootBridgeIntercept, false);
    assert.equal(countSlottedCartridges(BUILT_IN_PRESETS.IMMERSIVE.settings.slottedCartridges), 6);
    assert.equal(countSlottedCartridges(BUILT_IN_PRESETS.LOCAL_ECO.settings.slottedCartridges), 4);
    assert.ok(BUILT_IN_PRESETS.BALANCED);
    assert.equal(BUILT_IN_PRESETS.SFW_CLEAN, undefined);
    for (const [id, preset] of Object.entries(BUILT_IN_PRESETS)) {
        assert.equal(preset.settings.slottedCartridges.late_night, true, `${id} enables late_night`);
        assert.equal(preset.settings.explicitMode, 2, `${id} sets explicitMode=2`);
        assert.equal(preset.settings.dynamicExplicit, true, `${id} enables dynamicExplicit`);
    }
});

test('MOOD engine is strictly display-only and never affects prompts', () => {
    assert.equal(MOOD_AFFECTS_PROMPT, false);
    const tagged = extractMoodFromReply('*grins* Gotcha! <mood>PLAYFUL</mood>');
    assert.equal(tagged.mood, 'PLAYFUL');
    assert.ok(!tagged.cleanText.includes('<mood>'));
    const cue = extractMoodFromReply('*blushes furiously and hides her face*');
    assert.equal(cue.mood, 'FLUSTERED');
});

test('mergeSettings preserves late_night cartridge, explicitMode, and cleared activePresetId', () => {
    const s0 = createDefaultSettings();
    const s1 = mergeSettings(s0, { slottedCartridges: { late_night: true }, activePresetId: '' });
    assert.equal(s1.slottedCartridges.late_night, true);
    assert.equal(s1.slottedCartridges.meow, true);
    assert.equal(s1.activePresetId, '');

    const s2 = mergeSettings(s1, { explicitMode: 2, imageSettings: { explicitMode: 2 } });
    assert.equal(s2.slottedCartridges.late_night, true);
    assert.equal(s2.explicitMode, 2);
    assert.equal(s2.imageSettings.explicitMode, 2);
    assert.equal(s2.activePresetId, '');

    const s3 = mergeSettings(s2, { themeId: 'cyber_violet' });
    assert.equal(s3.slottedCartridges.late_night, true);
    assert.equal(s3.explicitMode, 2);
    assert.equal(s3.themeId, 'cyber_violet');
    assert.equal(s0.oobMainReasoning, 'low');
    assert.equal(s0.oobFallbackReasoning, 'low');
    const s4 = mergeSettings(s3, { oobMainReasoning: 'off', oobFallbackReasoning: '' });
    assert.equal(s4.oobMainReasoning, 'off');
    assert.equal(s4.oobFallbackReasoning, '');
});

test('dedicated localStorage settings key survives quota failure on media state key', async () => {
    const store = new Map();
    const prevLS = globalThis.localStorage;
    globalThis.localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => {
            if (k === 'gachachat_state_v1') {
                const err = new Error('QuotaExceededError');
                err.name = 'QuotaExceededError';
                throw err;
            }
            store.set(k, String(v));
        },
        removeItem: (k) => store.delete(k),
    };
    try {
        const { createLaylaHost } = await import('../src/hosts/laylaHost.js');
        const host = createLaylaHost();
        host.updateSettings({ slottedCartridges: { late_night: true }, activePresetId: '', explicitMode: 2 });
        const raw = store.get('gachachat_settings_v1');
        assert.ok(raw, 'expected dedicated settings key to be persisted even when gachachat_state_v1 throws QuotaExceededError');
        const parsed = JSON.parse(raw);
        assert.equal(parsed.slottedCartridges.late_night, true);
        assert.equal(parsed.activePresetId, '');
        assert.equal(parsed.explicitMode, 2);

        // Second fresh host session hydrates the persisted settings back!
        const host2 = createLaylaHost();
        const loaded = await host2.loadState();
        assert.equal(loaded.settings.slottedCartridges.late_night, true);
        assert.equal(loaded.settings.activePresetId, '');
        assert.equal(loaded.settings.explicitMode, 2);
    } finally {
        if (prevLS === undefined) delete globalThis.localStorage;
        else globalThis.localStorage = prevLS;
    }
});

test('Theme engine defaults to Terminal Green and supports custom hex', () => {
    assert.ok(THEME_PRESETS.some((t) => t.id === 'terminal_green'));
    const def = resolveThemeVars({});
    assert.equal(def.themeId, 'terminal_green');
    assert.equal(def.vars['--gc-primary'], '#00FF41');
    const custom = resolveThemeVars({ themeId: 'custom', customThemePrimary: '#ff55aa' });
    assert.equal(custom.vars['--gc-primary'], '#FF55AA');
    assert.equal(custom.vars['--gc-primary-rgb'], '255, 85, 170');
});
