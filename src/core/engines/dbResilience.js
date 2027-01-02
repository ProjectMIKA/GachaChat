// ✨ GACHACHAT DB BRIDGE VITAL SIGNS & BOOT RETRY (ported from GachaSwipe) ✨
// Combines bootRetry.js (1s -> 2s -> 4s backoff for Layla SQLite boot race) and
// dbBridge.js (fail-closed NativeDatabase NPE / bridge-offline classifier).

export const BOOT_RETRY_DELAYS_MS = [1000, 2000, 4000];

const BRIDGE_DEAD_PATTERN = /NullPointerException|has been rejected|Layla API message|Database bridge unavailable/i;

export const BRIDGE_RECOVERY_HINT = 'The host database bridge looks offline. Fully close Layla (swipe it away) and reopen — the boot probe will re-arm the bridge — then retry.';

const defaultDelay = (ms) => new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    t.unref?.();
});

export async function withRetry(fn, {
    attempts = 4,
    delays = BOOT_RETRY_DELAYS_MS,
    delayFn = defaultDelay,
    onRetry = null,
} = {}) {
    if (typeof fn !== 'function') throw new Error('withRetry: fn must be a function');
    if (!Number.isFinite(attempts) || attempts < 1) {
        throw new Error(`withRetry: attempts must be >= 1 (got ${attempts})`);
    }
    let lastError = null;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
        try {
            return await fn(attempt);
        } catch (err) {
            lastError = err;
            if (attempt < attempts - 1) {
                const wait = Number.isFinite(delays?.[attempt])
                    ? delays[attempt]
                    : (Number.isFinite(delays?.[delays.length - 1]) ? delays[delays.length - 1] : 0);
                if (typeof onRetry === 'function') onRetry(attempt + 1, attempts, wait, err);
                if (wait > 0) await delayFn(wait);
            }
        }
    }
    throw lastError;
}

export function isBridgeDeadError(err) {
    if (!err) return false;
    let text = '';
    try {
        text = typeof err === 'string' ? err : (err.message || String(err));
    } catch {
        return false;
    }
    return BRIDGE_DEAD_PATTERN.test(text);
}

export function describeSaveError(err) {
    let message = 'Unknown error';
    try {
        message = (err && err.message) ? err.message : String(err);
    } catch {
        message = 'Unknown error';
    }
    return isBridgeDeadError(err) ? `${message} — ${BRIDGE_RECOVERY_HINT}` : message;
}
