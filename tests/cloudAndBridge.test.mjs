import test from 'node:test';
import assert from 'node:assert/strict';
import crypto, { webcrypto } from 'node:crypto';
import {
    decryptSoulPayload,
    encryptSoulPayload,
    generateSoulSyncCode,
    normalizeSoulSyncCode,
} from '../src/core/engines/cloudSoulSync.js';
import {
    buildBridgeWsUrl,
    buildFullSyncManifest,
    chunkSyncDeltaPayload,
    computeMediaIdFromDataUrl,
    computeMediaIdFromDataUrlSync,
    createBudgetedTask,
    diffFullSyncManifests,
    generatePairingCode,
    isTailscaleIp,
    mergeCharactersNonDestructive,
    mergeGroupsNonDestructive,
    mergeJournalsNonDestructive,
    mergeLorebooksNonDestructive,
    mergeMemoriesNonDestructive,
    mergeRecordsByUpdatedAt,
    mergeSoulFilesNonDestructive,
    mergeThreadsNonDestructive,
    normalizePairingCode,
    pickCanonicalThreadForCharacter,
    reconcileThreadWithBranchSplit,
} from '../src/core/engines/bridgeProtocol.js';
import { buildArchivePayload, parseArchivePayload } from '../src/core/engines/archiveFormats.js';
import { createDefaultSettings } from '../src/core/engines/cartridges.js';

test('SOUL sync code normalizer preserves valid L character (never corrupts L -> 1)', () => {
    const code = normalizeSoulSyncCode('SOUL-LABC-DEFG');
    assert.equal(code, 'SOUL-LABC-DEFG');
    const generated = generateSoulSyncCode();
    assert.match(generated, /^SOUL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
});

test('E2E AES-256-GCM soul payload round-trips cleanly', async () => {
    const code = 'SOUL-L2M3-K4P5';
    const env = await encryptSoulPayload({ name: 'TestSoul', memories: ['m1'] }, code, webcrypto);
    const out = await decryptSoulPayload(env, code, webcrypto);
    assert.equal(out.name, 'TestSoul');
    assert.deepEqual(out.memories, ['m1']);
});

test('LAN bridge pairing codes, Tailscale IP detection, ws URL token & updatedAt merge', () => {
    const code = generatePairingCode();
    assert.equal(normalizePairingCode(code), code);
    assert.equal(isTailscaleIp('100.78.130.17'), true);
    assert.equal(isTailscaleIp('192.168.1.42'), false);
    assert.equal(buildBridgeWsUrl('100.78.130.17', 8794, 'DEN-ABCD-EFGH'), 'ws://100.78.130.17:8794/?token=DEN-ABCD-EFGH');
    assert.equal(buildBridgeWsUrl('dell-7310-popos', 8794, 'DEN-ABCD-EFGH'), 'ws://dell-7310-popos:8794/?token=DEN-ABCD-EFGH');
    assert.equal(buildBridgeWsUrl('ws://192.168.1.42:9000', 8794, 'DEN-ABCD-EFGH'), 'ws://192.168.1.42:9000/?token=DEN-ABCD-EFGH');
    assert.equal(buildBridgeWsUrl('100.78.130.17', 8794, 'bad'), null);
    const merged = mergeRecordsByUpdatedAt(
        [{ id: '1', name: 'old', updatedAt: 10 }],
        [{ id: '1', name: 'new', updatedAt: 20 }, { id: '2', name: 'extra', updatedAt: 5 }],
    );
    assert.equal(merged.find((x) => x.id === '1').name, 'new');
    assert.equal(merged.length, 2);
});

test('archive round-trip preserves messages and memories', () => {
    const payload = buildArchivePayload({
        character: { name: 'Vera' },
        messages: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'hey!' }],
        memories: [{ text: 'met on Tuesday' }],
    });
    const parsed = parseArchivePayload(JSON.stringify(payload));
    assert.equal(parsed.messages.length, 2);
    assert.equal(parsed.memories.length, 1);
});

test('full sync media ID matches Node SHA-256 bit-for-bit', async () => {
    const sampleBytes = Buffer.from('hello-mika-image-bytes');
    const dataUrl = `data:image/jpeg;base64,${sampleBytes.toString('base64')}`;
    const expectedHash = crypto.createHash('sha256').update(sampleBytes).digest('hex').slice(0, 32);
    assert.equal(computeMediaIdFromDataUrlSync(dataUrl), `${expectedHash}.jpg`);
    assert.equal(await computeMediaIdFromDataUrl(dataUrl), `${expectedHash}.jpg`);
});

test('full sync diff & merges are strictly non-destructive (zero delete, zero overwrite)', () => {
    const phoneThread = {
        id: 't1',
        characterId: 'mika',
        title: 'Phone Chat',
        updatedAt: 5000,
        messages: [
            { id: 'm1', role: 'user', content: 'Hey Mika!', timestamp: 1000 },
            { id: 'm2', role: 'assistant', content: 'Phone reply!', timestamp: 2000, photoStatus: 'pending' },
            { id: 'm3', role: 'user', content: 'Offline from phone', timestamp: 4000 },
        ],
    };
    const denThread = {
        id: 't1',
        characterId: 'mika',
        title: 'Den Session',
        updatedAt: 4500,
        summary: 'A cozy afternoon chat summary from laptop.',
        messages: [
            { id: 'm1', role: 'user', text: 'Hey Mika!', ts: 1000 },
            {
                id: 'm2',
                role: 'mika',
                text: 'Laptop reply!',
                ts: 2000,
                mediaId: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png',
                photoRequest: { status: 'done', mediaId: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png', prompt: 'catgirl cafe' },
            },
            { id: 'm4', role: 'mika', text: 'Offline from laptop', ts: 3500 },
        ],
    };

    const mergedThread = mergeThreadsNonDestructive(phoneThread, denThread);
    assert.equal(mergedThread.messages.length, 4);
    assert.equal(mergedThread.title, 'Phone Chat'); // keeps meaningful custom title over default
    assert.equal(mergedThread.summary, 'A cozy afternoon chat summary from laptop.');
    const m2 = mergedThread.messages.find((m) => m.id === 'm2');
    assert.equal(m2.photoStatus, 'done'); // never overwrites done with pending
    assert.equal(m2.mediaId, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png');
    assert.equal(m2.swipes.length, 2); // preserves both divergent texts!

    const mergedGroup = mergeGroupsNonDestructive(
        { id: 'g1', name: 'Cafe', participantIds: ['mika'], messages: [{ id: 'gm1', role: 'user', content: 'hi', timestamp: 100 }], updatedAt: 100 },
        { id: 'g1', name: 'Cafe', participantIds: ['mika', 'luna'], messages: [{ id: 'gm2', role: 'assistant', speakerName: 'Luna', text: 'yo!', ts: 200 }], updatedAt: 200 },
    );
    assert.equal(mergedGroup.participantIds.length, 2);
    assert.equal(mergedGroup.messages.length, 2);

    const mergedChar = mergeCharactersNonDestructive(
        { id: 'mika', name: 'Mika', description: 'Canonical Mika', coreAppearance: 'brown cat ears', updatedAt: 100 },
        { id: 'mika', name: 'Mika', avatarDataUrl: 'data:image/png;base64,AA==', alternate_greetings: ['Nyaa~'], updatedAt: 200 },
    );
    assert.equal(mergedChar.id, 'mika');
    assert.equal(mergedChar.builtin, true);
    assert.equal(mergedChar.coreAppearance, 'brown cat ears');
    assert.equal(mergedChar.avatarDataUrl, 'data:image/png;base64,AA==');
    assert.deepEqual(mergedChar.alternate_greetings, ['Nyaa~']);

    const mems = mergeMemoriesNonDestructive(
        [{ id: 'mem1', text: 'Master loves matcha', keywords: ['matcha'], pinned: true, timestamp: 10 }],
        { v: 1, entries: [{ id: 'mem2', fact: 'master loves matcha', keywords: ['tea'], importance: 5, ts: 20 }, { id: 'mem3', fact: 'Hikes on Sundays', keywords: ['hiking'], ts: 30 }] },
    );
    assert.equal(mems.length, 2);
    assert.equal(mems.find((m) => m.text.toLowerCase().includes('matcha')).pinned, true);
    assert.ok(mems.find((m) => m.text.toLowerCase().includes('matcha')).keywords.includes('tea'));

    // Strata fields merge conservatively: stale remote copies never un-archive or
    // roll back rehearsal/habit counters coming from the Den vault.
    const strataMerged = mergeMemoriesNonDestructive(
        [{ id: 'memS', text: 'Den archived moment', keywords: ['den'], timestamp: 10, archived: true, archivedAt: 5000, recallCount: 7, lastRecalledAt: 9000 }],
        [{ id: 'memS', fact: 'Den archived moment', keywords: [], timestamp: 20, archived: false, archivedAt: 0, recallCount: 0, lastRecalledAt: 0 }],
    );
    const strataE = strataMerged.find((m) => m.id === 'memS');
    assert.equal(strataE.archived, true);
    assert.equal(strataE.archivedAt, 5000);
    assert.equal(strataE.recallCount, 7);
    assert.equal(strataE.lastRecalledAt, 9000);

    const lore = mergeLorebooksNonDestructive(
        [{ id: 'l1', name: 'Cafe', keys: ['cafe'], content: 'Cozy corner cafe', enabled: true }],
        { v: 1, entries: [{ id: 'l1', name: 'Cafe', keys: ['coffee'], content: 'Cozy corner cafe with warm neon glow', enabled: true }] },
    );
    assert.equal(lore.length, 1);
    assert.ok(lore[0].keys.includes('coffee'));
    assert.ok(lore[0].content.includes('neon glow'));

    const journal = mergeJournalsNonDestructive(
        [{ id: 'j_phone', title: 'Phone note', text: 'Walked by the lake today.', createdAt: 100 }],
        { heart_page: { uid: '000', content: 'Forever Mika.' }, blinks: [{ uid: 'b1', content: 'blink!' }], timeline: [{ uid: 'j_den', content: 'Fixed the Den bridge.', tags: 'Den', ts: 200 }] },
    );
    assert.equal(journal.heart_page.content, 'Forever Mika.');
    assert.equal(journal.blinks.length, 1);
    assert.equal(journal.timeline.length, 2);

    const soul = mergeSoulFilesNonDestructive(
        [{ name: 'SOUL.md', content: 'Short' }, { name: 'NOTES.md', content: 'Local note' }],
        [{ name: 'SOUL.md', content: 'Longer canonical soul file content' }],
    );
    assert.equal(soul.length, 2);
    assert.equal(soul.find((f) => f.name === 'SOUL.md').content, 'Longer canonical soul file content');

    const mLocal = buildFullSyncManifest({
        deviceId: 'phone',
        threads: [phoneThread, { id: 'only_phone', characterId: 'mika', messages: [] }],
        groups: [mergedGroup],
        characters: [mergedChar],
        memoriesByChar: { mika: mems },
        mediaIds: ['11111111111111111111111111111111.png'],
    });
    const mRemote = buildFullSyncManifest({
        deviceId: 'den',
        threads: [denThread, { id: 'only_den', characterId: 'mika', messages: [] }],
        characters: [mergedChar],
        soulFilesByChar: { mika: soul },
        mediaIds: ['22222222222222222222222222222222.png'],
    });
    const diff = diffFullSyncManifests(mLocal, mRemote);
    assert.deepEqual(diff.deleteLocalThreads, []);
    assert.deepEqual(diff.deleteLocalCharacters, []);
    assert.deepEqual(diff.wantThreads, ['only_den', 't1']);
    assert.deepEqual(diff.pushThreads, ['only_phone', 't1']);
    assert.deepEqual(diff.pushGroups, ['g1']);
    assert.deepEqual(diff.wantSoulFiles, ['mika']);
    assert.deepEqual(diff.wantMedia, ['22222222222222222222222222222222.png']);
    assert.deepEqual(diff.pushMedia, ['11111111111111111111111111111111.png']);

    const chunks = chunkSyncDeltaPayload({ threads: [phoneThread, denThread], characters: [mergedChar] }, 64 * 1024);
    assert.ok(chunks.length >= 1);

    const defaults = createDefaultSettings();
    assert.equal(defaults.bridgeSettings.autoConnect, true);
    assert.equal(defaults.bridgeSettings.autoSync, true);
});

// ─── BUDGETED TASK: sync must never wedge on hung host-store IPC ──────────────
test('createBudgetedTask: hung run never blocks beyond its budget; dedup + cooldown + force', async () => {
    // hung run — simulates a wedged loadMediaFromStore inside the media-id scan
    let started = 0;
    const logs = [];
    const ensure = createBudgetedTask(
        () => new Promise(() => { started += 1; }),
        { budgetMs: 250, cooldownMs: 10_000, label: 'test-scan', onLog: (t) => logs.push(t) },
    );
    const t0 = Date.now();
    assert.equal(await ensure(), false, 'hung run must report timeout');
    assert.ok(Date.now() - t0 < 2000, 'caller must return within budget+slop');
    assert.ok(logs.some((l) => l.includes('test-scan')), 'timeout logged for observability');

    // concurrent callers join the SAME in-flight run (no duplicate scans)
    const p1 = ensure();
    const p2 = ensure();
    await p1;
    await p2;
    assert.equal(started, 1, 'in-flight run must be deduped');

    // completing run: returns true, cooldown skips re-runs, force bypasses
    let calls = 0;
    const ensure2 = createBudgetedTask(async () => { calls += 1; }, { budgetMs: 250, cooldownMs: 60_000 });
    assert.equal(await ensure2(), true);
    assert.equal(await ensure2(), true);
    assert.equal(calls, 1, 'cooldown must skip the second call');
    assert.equal(await ensure2({ force: true }), true);
    assert.equal(calls, 2, 'force must bypass cooldown');

    // run errors are swallowed (best-effort) and the caller still completes
    const ensure3 = createBudgetedTask(async () => { throw new Error('boom'); }, { budgetMs: 250, cooldownMs: 0 });
    assert.equal(await ensure3(), true, 'run errors must not wedge the caller');
});

test('mergeMemoriesNonDestructive honors strataUpdatedAt LWW and buildFullSyncManifest hashes archived without char updatedAt churn', () => {
    const merged = mergeMemoriesNonDestructive(
        [{ id: 'm1', text: 'Shared fact', ts: 1000, archived: false, archivedAt: 0, strataUpdatedAt: 20_000 }],
        [{ id: 'm1', text: 'Shared fact', ts: 1000, archived: true, archivedAt: 10_000, strataUpdatedAt: 10_000 }],
    );
    assert.equal(merged[0].archived, false);
    assert.equal(merged[0].strataUpdatedAt, 20_000);

    const pinnedMerged = mergeMemoriesNonDestructive(
        [{ id: 'm2', text: 'Pinned fact', ts: 1000, pinned: true, archived: false }],
        [{ id: 'm2', text: 'Pinned fact', ts: 1000, pinned: false, archived: true, archivedAt: 99_000, strataUpdatedAt: 99_000 }],
    );
    assert.equal(pinnedMerged[0].pinned, true);
    assert.equal(pinnedMerged[0].archived, false);

    const mA = buildFullSyncManifest({
        characters: [{ id: 'mika', name: 'Mika', updatedAt: 1000 }],
        memoriesByChar: { mika: [{ id: 'm1', text: 'F', pinned: false, archived: false }] },
    });
    const mB = buildFullSyncManifest({
        characters: [{ id: 'mika', name: 'Mika', updatedAt: 9999 }],
        memoriesByChar: { mika: [{ id: 'm1', text: 'F', pinned: false, archived: true }] },
    });
    assert.equal(mA.characters.mika.hash, mB.characters.mika.hash);
    assert.notEqual(mA.memories.mika.hash, mB.memories.mika.hash);
});

test('reconcileThreadWithBranchSplit handles fast-forward, symmetric branch split, and idempotent re-sync', () => {
    const baseMsgs = [
        { id: 'm1', role: 'user', content: 'Hi Mika', timestamp: 1000 },
        { id: 'm2', role: 'assistant', content: 'Hey Master!', timestamp: 2000 },
    ];
    // 1. Linear fast-forward: no branch
    const ffLocal = { id: 't1', characterId: 'mika', title: 'Camp', createdAt: 1000, updatedAt: 2000, messages: baseMsgs };
    const ffRemote = {
        id: 't1',
        characterId: 'mika',
        title: 'Camp',
        createdAt: 1000,
        updatedAt: 3500,
        messages: [...baseMsgs, { id: 'm3', role: 'user', content: 'Look at the stars', timestamp: 3500 }],
    };
    const ffRes = reconcileThreadWithBranchSplit(ffLocal, ffRemote);
    assert.equal(ffRes.branched, false);
    assert.equal(ffRes.archivedBranch, null);
    assert.equal(ffRes.thread.messages.length, 3);

    // 2. Diverged branch: newer wins original id, older splits deterministically with shared prefix
    const phoneBranch = {
        id: 't1',
        characterId: 'mika',
        title: 'Forest Camp',
        createdAt: 1000,
        updatedAt: 4000,
        messages: [
            ...baseMsgs,
            { id: 'p3', role: 'user', content: 'Phone turn', timestamp: 4000 },
        ],
    };
    const denBranch = {
        id: 't1',
        characterId: 'mika',
        title: 'Forest Camp',
        createdAt: 1000,
        updatedAt: 6000,
        messages: [
            ...baseMsgs,
            { id: 'd3', role: 'user', content: 'Den turn', timestamp: 6000 },
        ],
    };
    const r1 = reconcileThreadWithBranchSplit(phoneBranch, denBranch);
    const r2 = reconcileThreadWithBranchSplit(denBranch, phoneBranch);
    assert.equal(r1.branched, true);
    assert.equal(r1.winnerSide, 'remote');
    assert.equal(r2.winnerSide, 'local');
    assert.equal(r1.thread.id, 't1');
    assert.deepEqual(r1.thread.messages.map((m) => m.id), ['m1', 'm2', 'd3']);
    assert.match(r1.archivedBranch.id, /^br_[0-9a-f]{14}$/);
    assert.equal(r1.archivedBranch.id, r2.archivedBranch.id);
    assert.equal(r1.archivedBranch.branchedFrom, 't1');
    assert.equal(r1.archivedBranch.title, 'Forest Camp (Branch)');
    assert.deepEqual(r1.archivedBranch.messages.map((m) => m.id), ['m1', 'm2', 'p3']);

    // 3. Re-sync after split is idempotent (no duplicate branch)
    const afterResync = reconcileThreadWithBranchSplit(r1.thread, denBranch);
    assert.equal(afterResync.branched, false);
    assert.equal(afterResync.archivedBranch, null);
    assert.deepEqual(afterResync.thread.messages.map((m) => m.id), ['m1', 'm2', 'd3']);
});

test('pickCanonicalThreadForCharacter prefers started conversations over passive greetings and honors explicitNew', () => {
    const oldReal = {
        id: 't_old',
        characterId: 'mika',
        updatedAt: 1000,
        messages: [{ id: 'm1', role: 'user', content: 'Hello', timestamp: 1000 }],
    };
    const newerReal = {
        id: 't_new',
        characterId: 'mika',
        updatedAt: 5000,
        messages: [{ id: 'm2', role: 'user', content: 'Still here', timestamp: 5000 }],
    };
    const passiveGreeting = {
        id: 't_greet',
        characterId: 'mika',
        updatedAt: 99999,
        messages: [{ id: 'g1', role: 'assistant', content: 'Boot greeting', timestamp: 99999 }],
    };
    assert.equal(pickCanonicalThreadForCharacter([oldReal, passiveGreeting, newerReal], 'mika')?.id, 't_new');

    const explicitFresh = {
        id: 't_fresh',
        characterId: 'mika',
        explicitNew: true,
        updatedAt: 100000,
        messages: [{ id: 'g2', role: 'assistant', content: 'Fresh chat greeting', timestamp: 100000 }],
    };
    assert.equal(pickCanonicalThreadForCharacter([oldReal, newerReal, explicitFresh], 'mika')?.id, 't_fresh');
});
