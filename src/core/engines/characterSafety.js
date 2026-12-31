// ✨ GACHACHAT CHARACTER SAFETY ENGINE — macro expansion + protected-soul guard ✨
// Pure, zero-dep, node:test-able (no React, no window, no host). Shared core —
// mirrored byte-for-byte into the VS Code Den via scripts/sync-den-core.cjs.

const CHAR_MACRO_RE = /\{\{\s*char\s*\}\}/gi;
const USER_MACRO_RE = /\{\{\s*user\s*\}\}/gi;

export const DEFAULT_USER_NAME = 'Master';
export const DEFAULT_CHAR_NAME = 'Companion';

function cleanName(raw, fallback) {
    const clean = String(raw ?? '').replace(/\s+/g, ' ').trim();
    return clean || fallback;
}

/**
 * Expand SillyTavern `{{char}}` / `{{user}}` macros in free text.
 * - Case-insensitive with optional inner whitespace (`{{ CHAR }}` matches).
 * - Replacer functions keep `$&`-style sequences in character/user names safe.
 * - Idempotent: expanding already-expanded text is a no-op.
 */
export function expandCharacterMacros(text, { charName = DEFAULT_CHAR_NAME, userName = DEFAULT_USER_NAME } = {}) {
    const raw = String(text ?? '');
    if (!raw) return '';
    const cName = cleanName(charName, DEFAULT_CHAR_NAME);
    const uName = cleanName(userName, DEFAULT_USER_NAME);
    return raw
        .replace(CHAR_MACRO_RE, () => cName)
        .replace(USER_MACRO_RE, () => uName);
}

/**
 * Protected-soul predicate shared by BOTH hosts (Layla mini-app + VS Code Den).
 * A character is undeletable when:
 *   - it is the built-in Den soul (`builtin === true`), or
 *   - it carries an explicit `protected === true` flag (bridge-synced), or
 *   - its id is the canonical `mika` soul id, or
 *   - (Cline-mount hosts only) it is the currently linked Cline character.
 * Id/flag checks apply EVERYWHERE (so the Den-synced MIKA soul stays locked in
 * GachaChat); the linked-id check stays capability-gated exactly as before.
 */
export function isProtectedCharacter(character, settings = {}, { hasClineLink = false } = {}) {
    if (!character || typeof character !== 'object') return false;
    if (character.builtin === true || character.protected === true) return true;
    if (String(character.id || '').trim() === 'mika') return true;
    if (hasClineLink) {
        const linkedId = String(settings?.clineLinkedCharacterId || 'mika').trim() || 'mika';
        if (String(character.id || '').trim() === linkedId) return true;
    }
    return false;
}
