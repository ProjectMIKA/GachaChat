import test from 'node:test';
import assert from 'node:assert/strict';
import { installLaylaMock } from '@layla-network/sdk';

// Keep ONE persistent window shim because LaylaBridge.shared() caches listening=true
// after binding window.addEventListener('message', ...) on its first call.
const sharedListeners = new Map();
const sharedWindow = {
    addEventListener(type, fn) {
        if (!sharedListeners.has(type)) sharedListeners.set(type, new Set());
        sharedListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
        sharedListeners.get(type)?.delete(fn);
    },
    dispatchEvent(evt) {
        const set = sharedListeners.get(evt?.type);
        if (!set) return true;
        for (const fn of [...set]) fn(evt);
        return true;
    },
};

function useSharedWindow() {
    const prevWindow = globalThis.window;
    const prevMsgEvt = globalThis.MessageEvent;
    globalThis.window = sharedWindow;
    if (typeof globalThis.MessageEvent === 'undefined') {
        globalThis.MessageEvent = class MessageEvent {
            constructor(type, init = {}) {
                this.type = type;
                this.data = init.data;
            }
        };
    }
    return () => {
        if (prevWindow === undefined) delete globalThis.window;
        else globalThis.window = prevWindow;
        if (prevMsgEvt === undefined) delete globalThis.MessageEvent;
        else globalThis.MessageEvent = prevMsgEvt;
    };
}

test('laylaHost keeps Message #0 KV prefix byte-identical, freezes ephemTail, and avoids mid/trailing system messages', async () => {
    const restoreWindow = useSharedWindow();
    const prevLS = globalThis.localStorage;
    const lsStore = new Map();
    globalThis.localStorage = {
        getItem: (k) => (lsStore.has(k) ? lsStore.get(k) : null),
        setItem: (k, v) => lsStore.set(k, String(v)),
        removeItem: (k) => lsStore.delete(k),
    };

    const capturedTurns = [];
    const wireCommands = [];
    const mock = installLaylaMock({
        executionContext: { app_version: '8.0.0', character: null, session_id: null },
        latencyMs: 5,
        tokenDelayMs: 1,
        respond: (messages, request) => {
            capturedTurns.push({
                messages: messages.map((m) => ({ role: m.role, content: m.content })),
                request,
            });
            return `Reply #${capturedTurns.length} from cloud!`;
        },
        outOfBandMessage: () => '{"moved":false,"place":""}',
    });

    const origPost = globalThis.window.ReactNativeWebView.postMessage;
    globalThis.window.ReactNativeWebView.postMessage = (raw) => {
        try { wireCommands.push(JSON.parse(raw)); } catch { /* ignore */ }
        return origPost(raw);
    };

    try {
        const { createLaylaHost } = await import(`../src/hosts/laylaHost.js?t=${Date.now()}`);
        const host = createLaylaHost();
        let latest = await host.loadState();
        host.subscribe((snap) => { latest = snap; });

        if (!latest.characters[0]) {
            await host.createCharacter({
                name: 'Astra',
                description: 'A playful test companion.',
                personality: 'Warm and witty.',
                first_mes: 'Hey there!',
                post_history_instructions: 'Stay in character.',
            });
        }
        const char = latest.characters[0];
        host.updateCharacter(char.id, { post_history_instructions: 'Stay in character.' });
        host.updateSettings({
            authorsNote: 'Keep the banter crisp.',
            postHistoryInstructions: 'Never break tone.',
            enableMeowEngine: true,
            autoMemoryEnabled: true,
            lorebookEnabled: true,
            slottedCartridges: { meow: true, oob_glass: true, soul_os: true, purr: false, late_night: false, preset_engine: false },
            meowGeofenceJudge: true,
        });
        host.newThread(char.id, { title: 'Cache Test' });
        const threadId = latest.activeThreadId;
        assert.ok(threadId, 'expected active thread after newThread');

        // Turn 1
        await host.sendMessage({ characterId: char.id, threadId, text: 'First hello!' });
        assert.equal(latest.isStreaming, false);

        // Turn 2 (fires after Turn 1 finishes — must not send unscoped cancel or hang)
        await host.sendMessage({ characterId: char.id, threadId, text: 'Second hello!' });
        assert.equal(latest.isStreaming, false);

        assert.equal(capturedTurns.length, 2);
        const turn1 = capturedTurns[0].messages;
        const turn2 = capturedTurns[1].messages;

        // Message #0 must be byte-identical across turns (KV prefix cache preserved)
        assert.equal(turn1[0].role, 'system');
        assert.equal(turn2[0].role, 'system');
        assert.equal(turn1[0].content, turn2[0].content);

        // Zero mid-chat or trailing role:'system' messages
        for (const msg of turn1.slice(1)) {
            assert.notEqual(msg.role, 'system', 'turn1 must not have mid/trailing system messages');
        }
        for (const msg of turn2.slice(1)) {
            assert.notEqual(msg.role, 'system', 'turn2 must not have mid/trailing system messages');
        }

        // Dynamic blocks (Author's Note / post-history) rode the frozen user ephemTail
        const turn1UserIdx = turn1.findIndex((m) => m.role === 'user');
        assert.ok(turn1UserIdx >= 1);
        assert.ok(turn1[turn1UserIdx].content.includes('Keep the banter crisp.'));
        assert.ok(turn1[turn1UserIdx].content.includes('Never break tone.'));
        // Turn 1's user message inside Turn 2 stays byte-identical (frozen ephemTail)
        assert.equal(turn2[turn1UserIdx].content, turn1[turn1UserIdx].content);

        // No hardcoded max_tokens/temperature override leaked into send_message_v2
        assert.equal(capturedTurns[0].request?.max_tokens, undefined);
        assert.equal(capturedTurns[0].request?.temperature, undefined);

        // Zero destructive unscoped cancel commands fired during Turn 1 -> Turn 2
        const cancelCmds = wireCommands.filter((c) => c?.cmd === 'cancel');
        assert.equal(cancelCmds.length, 0);
    } finally {
        mock.uninstall();
        restoreWindow();
        if (prevLS === undefined) delete globalThis.localStorage;
        else globalThis.localStorage = prevLS;
    }
});

test('laylaHost stopStream aborts an active stream cleanly via body.signal and clears isStreaming', async () => {
    const restoreWindow = useSharedWindow();
    const prevLS = globalThis.localStorage;
    const lsStore = new Map();
    globalThis.localStorage = {
        getItem: (k) => (lsStore.has(k) ? lsStore.get(k) : null),
        setItem: (k, v) => lsStore.set(k, String(v)),
        removeItem: (k) => lsStore.delete(k),
    };

    const wireCommands = [];
    const mock = installLaylaMock({
        executionContext: { app_version: '8.0.0', character: null, session_id: null },
        latencyMs: 5,
        tokenDelayMs: 40,
        respond: () => ['alpha ', 'beta ', 'gamma ', 'delta ', 'epsilon ', 'zeta '],
    });

    const origPost = globalThis.window.ReactNativeWebView.postMessage;
    globalThis.window.ReactNativeWebView.postMessage = (raw) => {
        try { wireCommands.push(JSON.parse(raw)); } catch { /* ignore */ }
        return origPost(raw);
    };

    try {
        const { createLaylaHost } = await import(`../src/hosts/laylaHost.js?t=${Date.now() + 1}`);
        const host = createLaylaHost();
        let latest = await host.loadState();
        host.subscribe((snap) => { latest = snap; });

        await host.createCharacter({ name: 'Nova', description: 'Test bot.' });
        const char = latest.characters[0];
        host.newThread(char.id, { title: 'Stop Test' });
        const threadId = latest.activeThreadId;

        const sendPromise = host.sendMessage({ characterId: char.id, threadId, text: 'Stream long!' });
        await new Promise((r) => setTimeout(r, 25));
        host.stopStream();
        await sendPromise;

        assert.equal(latest.isStreaming, false);
        assert.equal(latest.streamingText, '');
        assert.ok(wireCommands.some((c) => c?.cmd === 'cancel'), 'expected body.signal abort to post cancel to Layla bridge');
    } finally {
        mock.uninstall();
        restoreWindow();
        if (prevLS === undefined) delete globalThis.localStorage;
        else globalThis.localStorage = prevLS;
    }
});
