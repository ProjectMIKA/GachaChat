import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {
    decryptSoulPayload,
    encryptSoulPayload,
    generateSoulSyncCode,
    normalizeSoulSyncCode,
} from '../src/core/engines/cloudSoulSync.js';
import { buildBridgeWsUrl, generatePairingCode, isTailscaleIp, mergeRecordsByUpdatedAt, normalizePairingCode } from '../src/core/engines/bridgeProtocol.js';
import { buildArchivePayload, parseArchivePayload } from '../src/core/engines/archiveFormats.js';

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
