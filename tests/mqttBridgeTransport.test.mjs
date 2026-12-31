import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {
    resolveBridgeMqttTopics,
    deriveBridgeAesKey,
    encryptBridgeFrame,
    decryptBridgeFrame,
    splitEncryptedPayload,
} from '../src/core/engines/mqttBridgeTransport.js';
import { BRIDGE_MSG, parsePairingUri } from '../src/core/engines/bridgeProtocol.js';
import { buildSmartPairingUri, parseSmartPairingUri, normalizeRouteEntry } from '../src/core/engines/bridgeConnector.js';

const cryptoImpl = globalThis.crypto?.subtle ? globalThis.crypto : webcrypto;

test('GachaChat parsePairingUri preserves mqtt_wss routeType, mqttChannel, and rawText', () => {
    const built = buildSmartPairingUri({
        hubId: 'hub_web',
        hubName: 'GachaSwipe.com',
        code: 'DEN-K7M9-P3Q2',
        routes: [normalizeRouteEntry({
            type: 'mqtt_wss',
            host: 'mqtt-bridge',
            port: 8084,
            url: 'mqtt://mika-bridge',
            label: 'GachaSwipe.com Live Relay',
        }, 0)],
        mqttChannel: 'mika-bridge',
        overrideMode: 'mqtt_wss',
        forHttpsClient: true,
    });
    assert.ok(built?.uri);
    const parsed = parsePairingUri(built.uri);
    assert.ok(parsed);
    assert.equal(parsed.pairingCode, 'DEN-K7M9-P3Q2');
    assert.equal(parsed.name, 'GachaSwipe.com');
    assert.equal(parsed.routeType, 'mqtt_wss');
    assert.equal(parsed.mqttChannel, 'mika-bridge');
    assert.equal(parsed.rawText, built.uri);

    const smart = parseSmartPairingUri(parsed.rawText);
    assert.equal(smart.routes[0].type, 'mqtt_wss');
});

test('GachaChat mqttBridgeTransport matches topic & AES-GCM contract', async () => {
    const topics = await resolveBridgeMqttTopics('DEN-K7M9-P3Q2', cryptoImpl);
    assert.match(topics.prefix, /^mika-bridge\/v1\/[a-f0-9]{24}$/);
    const key = await deriveBridgeAesKey('DEN-K7M9-P3Q2', cryptoImpl);
    const payload = { type: BRIDGE_MSG.SOUL_SYNC_BUNDLE, count: 3, note: 'hello world' };
    const enc = await encryptBridgeFrame(payload, key, cryptoImpl);
    const dec = await decryptBridgeFrame(enc, key, cryptoImpl);
    assert.deepEqual(dec, payload);
    assert.equal(splitEncryptedPayload('x'.repeat(90_000), 40_000).length, 3);
});
