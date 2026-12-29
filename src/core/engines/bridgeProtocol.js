// ✨ GACHACHAT <-> VS CODE DEN LAN BRIDGE PROTOCOL — Pure ESM ✨
// Shared pairing code, message types, manifest diff & merge helpers.

export const BRIDGE_MSG = Object.freeze({
    HELLO: 'HELLO',
    HOST_HELLO: 'HOST_HELLO',
    PING: 'PING',
    PONG: 'PONG',
    SYNC_MANIFEST: 'SYNC_MANIFEST',
    SYNC_REQUEST: 'SYNC_REQUEST',
    SYNC_DELTA: 'SYNC_DELTA',
    SYNC_PUSH: 'SYNC_PUSH',
    RPC_IMAGE_GEN: 'RPC_IMAGE_GEN',
    RPC_IMAGE_PROGRESS: 'RPC_IMAGE_PROGRESS',
    RPC_IMAGE_RESULT: 'RPC_IMAGE_RESULT',
    RPC_CHAT_STREAM: 'RPC_CHAT_STREAM',
    RPC_CHAT_DELTA: 'RPC_CHAT_DELTA',
    RPC_CHAT_DONE: 'RPC_CHAT_DONE',
    RPC_CHAT_ERROR: 'RPC_CHAT_ERROR',
    RPC_ABORT: 'RPC_ABORT',
});

export const PAIRING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PAIRING_CODE_RE = /^DEN-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

export function generatePairingCode() {
    const bytes = new Uint8Array(8);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
    else for (let i = 0; i < 8; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    let body = '';
    for (let i = 0; i < 8; i += 1) body += PAIRING_ALPHABET[bytes[i] % PAIRING_ALPHABET.length];
    return `DEN-${body.slice(0, 4)}-${body.slice(4, 8)}`;
}

export function normalizePairingCode(raw) {
    const s = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const body = s.startsWith('DEN') && s.length === 11 ? s.slice(3) : s;
    if (body.length !== 8) return null;
    const fmt = `DEN-${body.slice(0, 4)}-${body.slice(4, 8)}`;
    return PAIRING_CODE_RE.test(fmt) ? fmt : null;
}

/**
 * Tailscale uses CGNAT range 100.64.0.0/10 (100.64.x.x – 100.127.x.x).
 */
export function isTailscaleIp(value = '') {
    const m = String(value || '').match(/(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})/);
    if (!m) return false;
    const a = Number(m[1]);
    const b = Number(m[2]);
    return a === 100 && b >= 64 && b <= 127;
}

/**
 * Build an authenticated WebSocket URL accepted by VS Code Den's denBridgeServer.
 * Accepts bare IP (LAN or Tailscale 100.x.x.x), MagicDNS hostname, or full ws(s):// URL.
 */
export function buildBridgeWsUrl(hostInput = '', port = 8794, pairingCode = '') {
    const raw = String(hostInput || '').trim();
    if (!raw) return null;
    const token = normalizePairingCode(pairingCode);
    if (!token) return null;
    const safePort = Math.max(1, Math.min(65535, Math.floor(Number(port) || 8794)));
    let candidate = raw;
    if (!/^wss?:\/\//i.test(candidate)) {
        if (/^https?:\/\//i.test(candidate)) {
            candidate = candidate.replace(/^http/i, 'ws');
        } else {
            const hasPort = /:\d+(?:\/|$)/.test(candidate);
            candidate = `ws://${candidate}${hasPort ? '' : `:${safePort}`}`;
        }
    }
    try {
        const u = new URL(candidate);
        u.searchParams.set('token', token);
        return u.toString();
    } catch {
        return null;
    }
}

export function extractHostFromWsUrl(wsUrl = '') {
    const raw = String(wsUrl || '').trim();
    if (!raw) return '';
    try {
        const u = new URL(/^wss?:\/\//i.test(raw) ? raw : `ws://${raw}`);
        return u.hostname || '';
    } catch {
        return raw.replace(/^wss?:\/\//i, '').split(/[/:?#]/)[0] || '';
    }
}

export function classifyBridgeEndpoints(lanUrls = []) {
    const tailscale = [];
    const lan = [];
    for (const rawUrl of Array.isArray(lanUrls) ? lanUrls : []) {
        const url = String(rawUrl || '').trim();
        if (!url) continue;
        let host = '';
        let port = 8794;
        try {
            const u = new URL(/^wss?:\/\//i.test(url) ? url : `ws://${url}`);
            host = u.hostname;
            port = Number(u.port) || 8794;
        } catch {
            continue;
        }
        const entry = { url, host, port, isTailscale: isTailscaleIp(host) };
        if (entry.isTailscale) tailscale.push(entry);
        else lan.push(entry);
    }
    return { tailscale, lan, all: [...tailscale, ...lan] };
}

export function buildPairingUri({ host = '', port = 8794, code = '', altHosts = [], name = '' } = {}) {
    const cleanHost = extractHostFromWsUrl(host) || String(host || '').trim();
    const token = normalizePairingCode(code);
    if (!cleanHost || !token) return null;
    const safePort = Math.max(1, Math.min(65535, Math.floor(Number(port) || 8794)));
    const u = new URL('gachachat://pair');
    u.searchParams.set('host', cleanHost);
    u.searchParams.set('port', String(safePort));
    u.searchParams.set('code', token);
    const alts = (Array.isArray(altHosts) ? altHosts : [])
        .map((h) => extractHostFromWsUrl(h) || String(h || '').trim())
        .filter((h) => h && h !== cleanHost);
    if (alts.length > 0) u.searchParams.set('alt', [...new Set(alts)].join(','));
    if (name) u.searchParams.set('name', String(name).trim().slice(0, 48));
    return u.toString();
}

export function parsePairingUri(raw = '') {
    const text = String(raw || '').trim();
    if (!text) return null;

    // 1. JSON payload fallback
    if (text.startsWith('{')) {
        try {
            const parsed = JSON.parse(text);
            const code = normalizePairingCode(parsed.code || parsed.pairingCode || parsed.token || '');
            const host = extractHostFromWsUrl(parsed.host || parsed.url || '');
            if (!host || !code) return null;
            return {
                host,
                port: Math.max(1, Math.min(65535, Math.floor(Number(parsed.port) || 8794))),
                pairingCode: code,
                altHosts: Array.isArray(parsed.altHosts) ? parsed.altHosts.map(String).filter(Boolean) : [],
                name: String(parsed.name || '').trim(),
            };
        } catch {
            return null;
        }
    }

    // 2. gachachat://pair?... | den://pair?... | ws(s)://host:port/?token=DEN-...
    try {
        const u = new URL(text);
        const proto = u.protocol.toLowerCase();
        if (proto === 'gachachat:' || proto === 'den:') {
            const host = extractHostFromWsUrl(u.searchParams.get('host') || '');
            const code = normalizePairingCode(u.searchParams.get('code') || u.searchParams.get('token') || '');
            if (!host || !code) return null;
            const port = Math.max(1, Math.min(65535, Math.floor(Number(u.searchParams.get('port')) || 8794)));
            const altRaw = u.searchParams.get('alt') || '';
            return {
                host,
                port,
                pairingCode: code,
                altHosts: altRaw ? altRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
                name: String(u.searchParams.get('name') || '').trim(),
            };
        }
        if (proto === 'ws:' || proto === 'wss:') {
            const code = normalizePairingCode(u.searchParams.get('token') || u.searchParams.get('code') || '');
            if (!u.hostname || !code) return null;
            return {
                host: u.hostname,
                port: Math.max(1, Math.min(65535, Math.floor(Number(u.port) || 8794))),
                pairingCode: code,
                altHosts: [],
                name: '',
            };
        }
    } catch {
        return null;
    }
    return null;
}

export function mergeRecordsByUpdatedAt(localList = [], remoteList = []) {
    const map = new Map();
    for (const item of [...localList, ...remoteList]) {
        if (!item?.id) continue;
        const prev = map.get(item.id);
        if (!prev || (Number(item.updatedAt) || 0) >= (Number(prev.updatedAt) || 0)) {
            map.set(item.id, item);
        }
    }
    return Array.from(map.values());
}
