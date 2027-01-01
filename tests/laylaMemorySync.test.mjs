import test from 'node:test';
import assert from 'node:assert/strict';
import {
    applyNonDestructiveCardSync,
    buildLaylaCardPayloadFromCharacter,
    convertLaylaSessionToThread,
    evaluateLaylaDesync,
    extractLaylaCardFields,
    getBlankFillableFields,
    mergeLaylaAndLocalMemories,
    resolveLaylaCharacterId,
    slimMemoryForSync,
    stripStaleLaylaMemoryIds,
} from '../src/core/engines/laylaMemorySync.js';
import { mergeCharactersNonDestructive } from '../src/core/engines/bridgeProtocol.js';
import {
    buildCanonicalSoulCharacterRecord,
    mergeCanonicalSoulCharacter,
} from '../src/core/engines/soulSyncV2.js';
import {
    formatCanonicalMemoryText,
    parseFirstPersonMemoryResponse,
} from '../src/core/engines/compactorEngine.js';
import {
    DEFAULT_MEMORY_COOLDOWN_MS,
    createMemoryCooldownTracker,
    deduplicateMemories,
    recallMemories,
} from '../src/core/engines/soulEngine.js';
import { recallGroupMemories } from '../src/core/engines/groupChatEngine.js';
import { createDefaultSettings } from '../src/core/engines/cartridges.js';

test('resolveLaylaCharacterId supports explicit laylaCharacterId and layla_ prefix stripping', () => {
    assert.equal(resolveLaylaCharacterId({ id: 'layla_abc-123' }), 'abc-123');
    assert.equal(resolveLaylaCharacterId({ id: 'custom_1', laylaCharacterId: 'raw-99' }), 'raw-99');
    assert.equal(resolveLaylaCharacterId({ id: 'mika' }), '');
    assert.equal(resolveLaylaCharacterId(null), '');
});

test('mergeLaylaAndLocalMemories deduplicates unwrapped vs canonical memories without doubling', () => {
    const local = [
        {
            id: 'mem_local_1',
            text: 'We stayed up debugging shaders until dawn.',
            keywords: ['shaders', 'dawn'],
            pinned: true,
            createdAt: 1000,
        },
        {
            id: 'mem_local_only',
            text: '( Mika • Den Desk ) »Master promised coffee before sunrise.«',
            keywords: ['coffee'],
            pinned: false,
            createdAt: 3000,
        },
    ];
    const layla = [
        {
            id: 21,
            character_id: 'raw-1',
            rawText: '( Mika • Studio ) »We stayed up debugging shaders until dawn.«',
            summary: '( Mika • Studio ) »We stayed up debugging shaders until dawn.«',
            timestamp: 1500,
        },
        {
            id: 22,
            character_id: 'raw-1',
            rawText: '( Mika • Arcade ) »Won three claw machine plushies.«',
            summary: '( Mika • Arcade ) »Won three claw machine plushies.«',
            timestamp: 2000,
        },
    ];

    const res = mergeLaylaAndLocalMemories(local, layla);
    assert.equal(res.merged.length, 3);
    assert.equal(res.addedFromLayla, 1);
    assert.equal(res.matchedCount, 1);
    // Only the local-only coffee memory should be pushed up to Layla
    assert.equal(res.toPushToLayla.length, 1);
    assert.match(res.toPushToLayla[0].text, /coffee/);

    // Canonical text won + pinned/keywords/laylaId all preserved
    const shaders = res.merged.find((m) => m.laylaId === 21);
    assert.ok(shaders);
    assert.equal(shaders.text, '( Mika • Studio ) »We stayed up debugging shaders until dawn.«');
    assert.equal(shaders.pinned, true);
    assert.deepEqual(shaders.keywords.sort(), ['dawn', 'shaders']);
});

test('formatCanonicalMemoryText and parseFirstPersonMemoryResponse align with GachaSwipe template', () => {
    const parsed = parseFirstPersonMemoryResponse('{"text":"I laughed when he dropped the fries.","location":"Night Diner!","keywords":["Fries","Diner"]}');
    assert.equal(parsed.text, 'I laughed when he dropped the fries.');
    assert.equal(parsed.location, 'Night Diner');
    assert.deepEqual(parsed.keywords, ['fries', 'diner']);

    const canonical = formatCanonicalMemoryText({
        charName: 'Mika',
        userName: 'James',
        location: parsed.location,
        text: parsed.text,
    });
    assert.equal(canonical, '( Mika • Night Diner ) »I laughed when he dropped the fries.«');
    // Idempotent
    assert.equal(formatCanonicalMemoryText({ charName: 'Mika', location: 'Other', text: canonical }), canonical);
});

test('deduplicateMemories merges unwrapped and canonical memories and preserves pinned + laylaId', () => {
    const { kept, removed } = deduplicateMemories([
        { id: '1', text: 'Shared cold brew at the park.', keywords: ['park'], pinned: true },
        { id: '2', text: '( Mika • Park ) »Shared cold brew at the park.«', keywords: ['coffee'], laylaId: 88 },
    ]);
    assert.equal(kept.length, 1);
    assert.equal(removed, 1);
    assert.equal(kept[0].text, '( Mika • Park ) »Shared cold brew at the park.«');
    assert.equal(kept[0].pinned, true);
    assert.equal(kept[0].laylaId, 88);
    assert.deepEqual(kept[0].keywords.sort(), ['coffee', 'park']);
});

test('weighted top-1 recall, similarity guard, 10-min cooldown, and default budget migration', () => {
    // 1. Default memoryRecallBudget is 1; legacy saved 6 migrates to 1; explicit 0 preserved
    assert.equal(createDefaultSettings().memoryRecallBudget, 1);
    assert.equal(createDefaultSettings({ memoryRecallBudget: 6 }).memoryRecallBudget, 1);
    assert.equal(createDefaultSettings({ memoryRecallBudget: 0 }).memoryRecallBudget, 0);
    assert.equal(createDefaultSettings({ memoryRecallBudget: 3, recallModelVersion: 2 }).memoryRecallBudget, 3);

    // 2. Seven very similar ramen memories -> default budget picks ONLY 1 (highest weighted)
    const sevenSimilar = Array.from({ length: 7 }, (_, i) => ({
        id: `ramen_${i}`,
        text: `( Mika • Ramen Shop ) »We ate spicy tonkotsu ramen bowl #${i} together at midnight.«`,
        keywords: i === 4 ? ['ramen', 'tonkotsu', 'midnight', 'bowl'] : ['ramen', 'tonkotsu'],
        timestamp: 1000 + i * 100,
    }));
    const top1 = recallMemories(sevenSimilar, 'craving midnight spicy tonkotsu ramen bowl');
    assert.equal(top1.length, 1);
    assert.equal(top1[0].id, 'ramen_4');

    // 3. Even with budget=3, Jaccard similarity guard blocks near-duplicates from stacking
    const dedupedStack = recallMemories(sevenSimilar, 'craving midnight spicy tonkotsu ramen bowl', 3);
    assert.equal(dedupedStack.length, 1);

    // 4. Unconditional 10-minute cooldown blocks re-injection even on strong multi-keyword hit, then expires
    const tracker = createMemoryCooldownTracker(DEFAULT_MEMORY_COOLDOWN_MS);
    const t0 = 1_700_000_000_000;
    tracker.recordInjection('mika', top1[0].text, t0);
    const cooled = recallMemories(sevenSimilar, 'craving midnight spicy tonkotsu ramen bowl', 1, {
        cooldownKeys: tracker.getActiveKeys('mika', t0 + 5 * 60 * 1000),
        nowMs: t0 + 5 * 60 * 1000,
    });
    assert.equal(cooled.length, 0);
    const expired = recallMemories(sevenSimilar, 'craving midnight spicy tonkotsu ramen bowl', 1, {
        cooldownKeys: tracker.getActiveKeys('mika', t0 + DEFAULT_MEMORY_COOLDOWN_MS + 1),
        nowMs: t0 + DEFAULT_MEMORY_COOLDOWN_MS + 1,
    });
    assert.equal(expired.length, 1);

    // 5. Group recall defaults to top-1 ranked by weighted score across participants
    const grp = recallGroupMemories({
        participants: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
        recentTexts: ['midnight tonkotsu ramen bowl'],
        memoriesByChar: {
            a: [{ id: 'a1', text: '( A • Shop ) »Talked about ramen once.«', keywords: ['ramen'], timestamp: 1000 }],
            b: [{ id: 'b1', text: '( B • Shop ) »Shared midnight tonkotsu ramen bowl.«', keywords: ['ramen', 'tonkotsu', 'midnight', 'bowl'], timestamp: 1000 }],
        },
    });
    assert.equal(grp.recalledList.length, 1);
    assert.match(grp.recalledList[0], /^\[B\]/);
});

test('resolveLaylaCharacterId honors laylaSyncUnlinked even for layla_ IDs', () => {
    assert.equal(resolveLaylaCharacterId({ id: 'layla_abc', laylaSyncUnlinked: true }), '');
    assert.equal(resolveLaylaCharacterId({ id: 'layla_abc', laylaCharacterId: 'override', laylaSyncUnlinked: true }), '');
    assert.equal(resolveLaylaCharacterId({ id: 'layla_abc', laylaCharacterId: 'override', laylaSyncUnlinked: false }), 'override');
});

test('stripStaleLaylaMemoryIds clears laylaId without losing metadata', () => {
    const cleaned = stripStaleLaylaMemoryIds([
        { id: 'm1', text: 'Kept memory', pinned: true, keywords: ['kept'], laylaId: 42, timestamp: 1234 },
    ]);
    assert.equal(cleaned[0].laylaId, null);
    assert.equal(cleaned[0].text, 'Kept memory');
    assert.equal(cleaned[0].pinned, true);
    assert.deepEqual(cleaned[0].keywords, ['kept']);
    assert.equal(cleaned[0].timestamp, 1234);
});

test('mergeLaylaAndLocalMemories handles 2,200 memories across pages with zero duplicates', () => {
    const layla = Array.from({ length: 2200 }, (_, i) => ({
        id: i + 1,
        character_id: 'layla_mika_card',
        rawText: `( Mika • Den ) »Shared memory number ${i} with Master.«`,
        summary: `( Mika • Den ) »Shared memory number ${i} with Master.«`,
        timestamp: 1_000_000 + i,
    }));
    const local = [
        // Duplicate of #500 (unwrapped)
        { id: 'loc_500', text: 'Shared memory number 500 with Master.', keywords: ['500'], pinned: true, createdAt: 1_000_500 },
        // Local-only memory
        { id: 'loc_new', text: '( Mika • Studio ) »Den-only memory not yet in Layla.«', keywords: ['studio'], pinned: false, createdAt: 2_000_000 },
    ];
    const res = mergeLaylaAndLocalMemories(local, layla);
    assert.equal(res.merged.length, 2201);
    assert.equal(res.addedFromLayla, 2199);
    assert.equal(res.matchedCount, 1);
    assert.equal(res.toPushToLayla.length, 1);
    assert.match(res.toPushToLayla[0].text, /Den-only memory/);
    const m500 = res.merged.find((m) => m.laylaId === 501);
    assert.ok(m500);
    assert.equal(m500.pinned, true);
});

test('applyNonDestructiveCardSync fills blanks only and never overwrites existing fields', () => {
    const rawLayla = {
        id: 'card_7',
        data: {
            data: {
                name: 'Mika',
                creator_notes: 'Layla subtitle',
                description: 'Layla bio should NOT overwrite',
                personality: 'Playful catgirl',
                scenario: 'Late night coding',
                first_mes: 'Layla greeting',
                tags: ['catgirl', 'coder'],
                alternate_greetings: ['Alt A', 'Alt B'],
                character_book: {
                    entries: [{ comment: 'Den Lore', keys: ['den'], content: 'Our neon loft.', enabled: true }],
                },
            },
        },
    };
    const fields = extractLaylaCardFields(rawLayla, 'data:image/png;base64,AAA');
    assert.equal(fields.lorebook.length, 1);

    const localChar = {
        id: 'mika',
        name: 'Mika',
        description: 'Den soul bio stays sacred',
        personality: '',
        scenario: '',
        tags: ['catgirl', 'den'],
        alternate_greetings: ['Alt A'],
        avatarDataUrl: 'data:image/png;base64,LOCAL',
    };

    const blanks = getBlankFillableFields(localChar, fields);
    assert.ok(blanks.includes('personality'));
    assert.ok(blanks.includes('scenario'));
    assert.ok(blanks.includes('tags'));
    assert.ok(!blanks.includes('description'));

    const { patch, filledFields } = applyNonDestructiveCardSync(localChar, fields, {
        syncCardData: true,
        syncAvatar: false,
    });
    assert.equal(patch.description, undefined);
    assert.equal(patch.avatarDataUrl, undefined);
    assert.equal(patch.personality, 'Playful catgirl');
    assert.equal(patch.scenario, 'Late night coding');
    assert.deepEqual(patch.tags, ['catgirl', 'den', 'coder']);
    assert.deepEqual(patch.alternate_greetings, ['Alt A', 'Alt B']);
    assert.ok(filledFields.includes('personality'));

    const withAvatar = applyNonDestructiveCardSync(localChar, fields, { syncCardData: false, syncAvatar: true });
    assert.equal(withAvatar.patch.avatarDataUrl, 'data:image/png;base64,AAA');
});

test('convertLaylaSessionToThread orders chronologically and tags laylaSessionId', () => {
    const thr = convertLaylaSessionToThread({
        characterId: 'mika',
        characterName: 'Mika',
        sessionId: 'sess_99',
        messages: [
            { id: 2, role: 'assistant', content: 'Second!', timestamp: 2000 },
            { id: 1, role: 'user', content: 'First!', timestamp: 1000 },
        ],
    });
    assert.equal(thr.laylaSessionId, 'sess_99');
    assert.equal(thr.messages.length, 2);
    assert.equal(thr.messages[0].content, 'First!');
    assert.equal(thr.messages[0].role, 'user');
    assert.equal(thr.messages[1].content, 'Second!');
    assert.equal(thr.messages[1].speakerName, 'Mika');
});

test('evaluateLaylaDesync covers synced, missing_card, unlinked, and ignored states', () => {
    const roster = [
        { id: 'c1', name: 'Mika' },
        { id: 'c2', name: 'Luna' },
        { id: 'c3', name: 'Luna' },
    ];
    assert.equal(evaluateLaylaDesync({ character: { id: 'mika', name: 'Mika', laylaCharacterId: 'c1' }, roster }).status, 'synced');
    const missing = evaluateLaylaDesync({ character: { id: 'mika', name: 'Mika', laylaCharacterId: 'deleted_9' }, roster });
    assert.equal(missing.status, 'missing_card');
    assert.equal(missing.nameMatches.length, 1);

    const unlinkedAmbig = evaluateLaylaDesync({ character: { id: 'custom_luna', name: 'Luna' }, roster });
    assert.equal(unlinkedAmbig.status, 'unlinked');
    assert.equal(unlinkedAmbig.nameMatches.length, 2);

    assert.equal(evaluateLaylaDesync({ character: { id: 'mika', name: 'Mika', laylaSyncIgnored: true }, roster }).status, 'ignored');
    assert.equal(evaluateLaylaDesync({ character: { id: 'layla_c1', name: 'Mika', laylaSyncUnlinked: true }, roster }).status, 'ignored');

    const payload = buildLaylaCardPayloadFromCharacter({ name: 'Mika', description: 'Hi', avatarDataUrl: 'data:image/png;base64,ABC' }, { nowMs: 123 });
    assert.equal(payload.data.spec, 'chara_card_v2');
    assert.equal(payload.data.data.extensions.image, 'data:image/png;base64,ABC');
});

test('mergeCharactersNonDestructive & SoulSync v2 preserve laylaCharacterId across Den updates', () => {
    const gcMika = {
        id: 'mika',
        builtin: true,
        name: 'Mika',
        laylaCharacterId: 'real_layla_mika',
        laylaCardName: 'Mika',
        laylaLinkedAt: 5000,
        laylaMemoriesHydratedAt: 6000,
        laylaSyncIgnored: false,
        updatedAt: 5000,
    };
    // Den sends a newer update without laylaCharacterId
    const denMika = {
        id: 'mika',
        builtin: true,
        name: 'Mika',
        subtitle: 'Updated from Den',
        updatedAt: 9000,
    };
    const merged = mergeCharactersNonDestructive(gcMika, denMika);
    assert.equal(merged.id, 'mika');
    assert.equal(merged.subtitle, 'Updated from Den');
    assert.equal(merged.laylaCharacterId, 'real_layla_mika');
    assert.equal(merged.laylaCardName, 'Mika');
    assert.equal(merged.laylaLinkedAt, 5000);
    assert.equal(merged.laylaMemoriesHydratedAt, 6000);

    // Explicit newer relink wins
    const relinked = mergeCharactersNonDestructive(merged, {
        ...denMika,
        laylaCharacterId: 'new_layla_card',
        laylaCardName: 'Mika v2',
        laylaLinkedAt: 10000,
    });
    assert.equal(relinked.laylaCharacterId, 'new_layla_card');
    assert.equal(relinked.laylaCardName, 'Mika v2');

    // SoulSync v2 round-trip preserves Layla link
    const recA = buildCanonicalSoulCharacterRecord({ character: gcMika, appOrigin: 'gachachat' });
    const recB = buildCanonicalSoulCharacterRecord({ character: denMika, appOrigin: 'vscode-den' });
    const soulMerged = mergeCanonicalSoulCharacter(recA, recB);
    assert.equal(soulMerged.identity.laylaCharacterId, 'real_layla_mika');
    assert.equal(soulMerged.identity.laylaCardName, 'Mika');
    assert.equal(soulMerged.identity.laylaLinkedAt, 5000);
});

test('convertLaylaSessionToThread sets createdAt, slimMemoryForSync preserves strataUpdatedAt, and phone recall/dedup respect strata', () => {
    const t = convertLaylaSessionToThread({
        characterId: 'mika',
        characterName: 'Mika',
        sessionId: 'sess_42',
        messages: [{ id: 1, role: 'user', content: 'hello', timestamp: 1_700_000_000_000 }],
    });
    assert.equal(t.createdAt, 1_700_000_000_000);
    assert.equal(t.updatedAt, 1_700_000_000_000);

    const slim = slimMemoryForSync({
        id: 'layla_1',
        text: 'We saw a comet.',
        archived: true,
        archivedAt: 5000,
        strataUpdatedAt: 9000,
        knowledgeGraphJSON: '{"huge":true}',
    });
    assert.equal(slim.strataUpdatedAt, 9000);
    assert.equal(slim.knowledgeGraphJSON, undefined);

    // mergeLaylaAndLocalMemories preserves local strata metadata across LTM pulls
    const { merged } = mergeLaylaAndLocalMemories(
        [{ id: 'layla_10', laylaId: 10, text: 'We played arcade pinball at midnight.', archived: true, archivedAt: 5000, strataUpdatedAt: 8000, recallCount: 3, lastRecalledAt: 6000, importance: 4 }],
        [{ id: 10, summary: 'We played arcade pinball at midnight.', timestamp: 7000 }],
    );
    assert.equal(merged[0].archived, true);
    assert.equal(merged[0].strataUpdatedAt, 8000);
    assert.equal(merged[0].recallCount, 3);
    assert.equal(merged[0].importance, 4);

    // deduplicateMemories preserves newer strataUpdatedAt resurrection
    const { kept } = deduplicateMemories([
        { id: 'a', text: 'Shared coffee on the balcony.', archived: true, archivedAt: 1000, strataUpdatedAt: 1000 },
        { id: 'b', text: 'Shared coffee on the balcony.', archived: false, archivedAt: 0, strataUpdatedAt: 5000 },
    ]);
    assert.equal(kept.length, 1);
    assert.equal(kept[0].archived, false);
    assert.equal(kept[0].strataUpdatedAt, 5000);

    // recallMemories gates archived entries behind RESURRECT_RELEVANCE=6.0 and flags faded/resurrected
    const now = 1_700_000_000_000 + 100 * 24 * 60 * 60 * 1000;
    const archList = [
        { id: 'arch1', text: 'We won a neon plushie at the arcade claw machine.', keywords: ['arcade', 'plushie', 'claw'], archived: true, importance: 2, timestamp: 1_700_000_000_000 },
    ];
    assert.equal(recallMemories(archList, 'arcade', 1, { includeScores: true, nowMs: now }).length, 0);
    const strong = recallMemories(archList, 'arcade plushie claw', 1, { includeScores: true, nowMs: now });
    assert.equal(strong.length, 1);
    assert.equal(strong[0].resurrected, true);

    const fadedHits = recallMemories([
        { id: 'old1', text: 'We baked cinnamon rolls in the kitchen.', keywords: ['cinnamon', 'rolls'], archived: false, importance: 1, timestamp: 1_700_000_000_000 },
    ], 'cinnamon rolls', 1, { includeScores: true, nowMs: now });
    assert.equal(fadedHits.length, 1);
    assert.equal(fadedHits[0].faded, true);
});
