import test from 'node:test';
import assert from 'node:assert/strict';
import {
    BUILT_IN_PRESETS,
    CARTRIDGE_MANIFEST,
    countSlottedCartridges,
    createDefaultSettings,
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
    assert.equal(countSlottedCartridges(BUILT_IN_PRESETS.LOCAL_ECO.settings.slottedCartridges), 2);
});

test('MOOD engine is strictly display-only and never affects prompts', () => {
    assert.equal(MOOD_AFFECTS_PROMPT, false);
    const tagged = extractMoodFromReply('*grins* Gotcha! <mood>PLAYFUL</mood>');
    assert.equal(tagged.mood, 'PLAYFUL');
    assert.ok(!tagged.cleanText.includes('<mood>'));
    const cue = extractMoodFromReply('*blushes furiously and hides her face*');
    assert.equal(cue.mood, 'FLUSTERED');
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
