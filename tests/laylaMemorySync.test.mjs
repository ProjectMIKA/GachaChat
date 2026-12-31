import test from 'node:test';
import assert from 'node:assert/strict';
import {
    resolveLaylaCharacterId,
    mergeLaylaAndLocalMemories,
} from '../src/core/engines/laylaMemorySync.js';
import {
    formatCanonicalMemoryText,
    parseFirstPersonMemoryResponse,
} from '../src/core/engines/compactorEngine.js';
import { deduplicateMemories } from '../src/core/engines/soulEngine.js';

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
