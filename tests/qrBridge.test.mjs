import test from 'node:test';
import assert from 'node:assert/strict';
import {
    buildPairingUri,
    classifyBridgeEndpoints,
    parsePairingUri,
} from '../src/core/engines/bridgeProtocol.js';
import { generateQrMatrix } from '../src/core/engines/qrBridge.js';

test('classifyBridgeEndpoints separates Tailscale and LAN URLs cleanly', () => {
    const res = classifyBridgeEndpoints([
        'ws://192.168.1.42:8794',
        'ws://100.78.130.17:8794',
    ]);
    assert.equal(res.tailscale.length, 1);
    assert.equal(res.tailscale[0].host, '100.78.130.17');
    assert.equal(res.lan.length, 1);
    assert.equal(res.lan[0].host, '192.168.1.42');
    assert.equal(res.all[0].isTailscale, true);
});

test('buildPairingUri and parsePairingUri round-trip URIs, ws URLs & JSON (fail-closed on bad input)', () => {
    const uri = buildPairingUri({
        host: '100.78.130.17',
        port: 8794,
        code: 'DEN-XARK-9NTW',
        altHosts: ['192.168.202.143'],
        name: 'VS Code Den',
    });
    assert.ok(uri && uri.startsWith('gachachat://pair?'));
    const parsed = parsePairingUri(uri);
    assert.equal(parsed.host, '100.78.130.17');
    assert.equal(parsed.port, 8794);
    assert.equal(parsed.pairingCode, 'DEN-XARK-9NTW');
    assert.deepEqual(parsed.altHosts, ['192.168.202.143']);
    assert.equal(parsed.name, 'VS Code Den');

    const wsParsed = parsePairingUri('ws://100.78.130.17:9001/?token=DEN-XARK-9NTW');
    assert.equal(wsParsed.host, '100.78.130.17');
    assert.equal(wsParsed.port, 9001);
    assert.equal(wsParsed.pairingCode, 'DEN-XARK-9NTW');

    const jsonParsed = parsePairingUri(JSON.stringify({ host: '192.168.1.5', port: 8794, code: 'DEN-XARK-9NTW' }));
    assert.equal(jsonParsed.host, '192.168.1.5');
    assert.equal(jsonParsed.pairingCode, 'DEN-XARK-9NTW');

    assert.equal(parsePairingUri('https://example.com'), null);
    assert.equal(buildPairingUri({ host: '', code: 'DEN-XARK-9NTW' }), null);
    assert.equal(buildPairingUri({ host: '100.78.130.17', code: 'bad' }), null);
});

test('generateQrMatrix produces a valid square boolean QR matrix', () => {
    const m = generateQrMatrix('gachachat://pair?host=100.78.130.17&port=8794&code=DEN-XARK-9NTW');
    assert.ok(m && m.size >= 21);
    assert.equal(m.modules.length, m.size);
    assert.equal(m.modules[0].length, m.size);
    const darkCount = m.modules.flat().filter(Boolean).length;
    assert.ok(darkCount > 100 && darkCount < m.size * m.size);
});
