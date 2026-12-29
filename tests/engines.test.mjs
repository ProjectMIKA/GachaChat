import test from 'node:test';
import assert from 'node:assert/strict';
import {
    PROMPTING_STYLES,
    assembleImagePrompt,
    extractPhotoEnvelope,
} from '../src/core/engines/imageDirector.js';
import { buildGroupParticipantSystemPrompt, pickNextGroupSpeakers } from '../src/core/engines/groupChatEngine.js';
import {
    estimatePayloadAudit,
    resolveAnchoredStartIndex,
    shouldCompactThread,
} from '../src/core/engines/compactorEngine.js';
import {
    buildSoulGraph,
    createBlankCharacter,
    deduplicateMemories,
    matchLorebook,
    parseSillyTavernCardBytes,
} from '../src/core/engines/soulEngine.js';

test('imageDirector supports all 4 styles and scrubs banned tags', () => {
    const char = { name: 'Lyra', coreAppearance: 'silver hair, amber eyes' };
    const dan = assembleImagePrompt({
        character: char,
        sceneTags: 'smile, drooling, phone, neon alley',
        wearing: 'black jacket',
        location: 'arcade',
        imageSettings: { selectedModel: 'sdxl', promptingStylePrefs: { sdxl: PROMPTING_STYLES.DANBOORU }, bannedTags: ['drooling', 'phone'] },
    });
    assert.ok(dan.prompt.includes('silver hair'));
    assert.ok(!dan.prompt.includes('drooling'));
    assert.ok(!dan.prompt.includes('phone'));

    const hyb = assembleImagePrompt({
        character: char,
        sceneTags: 'She leans against a glowing vending machine at night.',
        imageSettings: { selectedModel: 'pc', promptingStylePrefs: { pc: PROMPTING_STYLES.HYBRID_PERCHANCE } },
    });
    assert.ok(hyb.prompt.startsWith('She leans against'));

    const env = extractPhotoEnvelope('Hold on! <send_image>smiling at the counter</send_image>');
    assert.equal(env.wantsPhoto, true);
    assert.equal(env.hint, 'smiling at the counter');
});

test('groupChatEngine honors @mentions and scales participant detail', () => {
    const participants = [
        { id: 'a', name: 'Nova', description: 'Calm navigator' },
        { id: 'b', name: 'Vex', description: 'Chaotic hacker' },
    ];
    const picked = pickNextGroupSpeakers({ group: { flow: 'dynamic' }, userText: 'Hey @Vex what happened?', participants });
    assert.equal(picked[0].id, 'b');
    const prompt = buildGroupParticipantSystemPrompt({ group: { name: 'Lounge' }, speaker: participants[1], participants });
    assert.ok(prompt.includes('Vex (YOU)'));
});

test('compactorEngine preserves KV-cache anchored chunks', () => {
    const msgs = Array.from({ length: 40 }, (_, i) => ({ role: i % 2 === 0 ? 'user' : 'assistant', content: `Message ${i}` }));
    const a1 = resolveAnchoredStartIndex(msgs, { maxMessages: 30, anchoredWindowEnabled: true, existingAnchor: 0 });
    assert.ok(a1 > 0 && a1 < 30);
    const cmp = shouldCompactThread(msgs, { softFloor: 16, hardCeiling: 36, anchoredStart: 0 });
    assert.equal(cmp.shouldCompact, true);
    const audit = estimatePayloadAudit({ systemPrompt: 'sys', messages: msgs, anchoredStart: a1, hardCeiling: 36 });
    assert.equal(audit.anchoredStart, a1);
    assert.ok(audit.totalTokens > 0);
});

test('soulEngine builds 6-pillar graph with orbiting shards, resonance edges & alternate greetings', () => {
    const c = createBlankCharacter({ name: 'Astra', mood: 'WARM', alternate_greetings: ['Alt hi!'] });
    assert.deepEqual(c.alternate_greetings, ['Alt hi!']);
    const graph = buildSoulGraph({
        character: c,
        memories: [{ id: '1', text: 'Shared ramen in rain', keywords: ['ramen'] }],
        lorebook: [{ id: 'l1', keys: ['ramen'], content: 'Midnight noodle stall' }],
    });
    assert.equal(graph.pillars.length, 6);
    assert.ok(graph.center && graph.center.x === 500 && graph.center.y === 360);
    assert.ok(graph.nodes.length >= 6);
    assert.ok(graph.edges.some((e) => e.kind === 'shard'));
    assert.ok(graph.edges.some((e) => e.kind === 'resonance' && e.keyword === 'ramen'));
    const ded = deduplicateMemories([{ text: 'Hello world!' }, { text: 'hello world' }]);
    assert.equal(ded.removed, 1);
    const hits = matchLorebook([{ keys: ['ramen'], content: 'Noodle stall' }], 'Want some ramen tonight?');
    assert.equal(hits.length, 1);
    const bytes = new TextEncoder().encode(JSON.stringify({
        data: {
            name: 'CardGirl',
            description: 'Test bio',
            alternate_greetings: ['Second hello'],
            character_book: { entries: [{ keys: ['moon'], content: 'Moon lore' }] },
        },
    }));
    const parsed = parseSillyTavernCardBytes(bytes, 'card.json');
    assert.equal(parsed.character.name, 'CardGirl');
    assert.deepEqual(parsed.character.alternate_greetings, ['Second hello']);
    assert.equal(parsed.lorebook.length, 1);
});
