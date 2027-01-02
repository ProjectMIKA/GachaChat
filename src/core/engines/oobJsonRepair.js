// ✨ GACHACHAT & DEN FORGIVING OOB JSON REPAIR UTILITY ✨
// Repairs common real-world LLM JSON formatting quirks (trailing commas, raw newlines/tabs
// inside strings, smart quotes, JS comments, unclosed <think> blocks, truncated closing
// braces) while staying strictly fail-closed on empty replies and refusal prose.

const REFUSAL_RE = /^(?:i(?:'m|\s+am)?\s+(?:sorry|afraid|unable)|sorry,?\s+i\s+can'?t|i\s+can(?:not|'t)\s+(?:fulfill|help|assist|comply|generate|create|provide|describe)|as\s+an\s+ai\b|unfortunately,?\s+i\s+can(?:not|'t))/i;

export function stripReasoningBlocks(raw = '') {
    let out = String(raw || '')
        .replace(/<(?:think|thought|reasoning)\b[^>]*>[\s\S]*?<\/(?:think|thought|reasoning)\s*>/gi, '')
        .trim();
    const openMatch = out.match(/<(?:think|thought|reasoning)\b[^>]*>/i);
    if (openMatch && typeof openMatch.index === 'number') {
        const before = out.slice(0, openMatch.index).trim();
        out = before || out.slice(openMatch.index + openMatch[0].length).trim();
    }
    return out.trim();
}

export function isRefusalText(text = '') {
    const clean = stripReasoningBlocks(text).replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/i, '').trim();
    if (!clean) return false;
    return REFUSAL_RE.test(clean);
}

export function repairJsonString(src = '') {
    const text = String(src || '');
    if (!text) return '';
    // Normalize smart quotes to ASCII double quotes outside/around tokens
    let s = text.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");

    // Walk char-by-char to escape raw control chars inside double-quoted strings and strip comments outside
    let out = '';
    let inStr = false;
    let escaped = false;
    let braceDepth = 0;
    let bracketDepth = 0;

    for (let i = 0; i < s.length; i += 1) {
        const ch = s[i];
        const next = s[i + 1] || '';

        if (inStr) {
            if (escaped) {
                out += ch;
                escaped = false;
            } else if (ch === '\\') {
                out += ch;
                escaped = true;
            } else if (ch === '"') {
                out += ch;
                inStr = false;
            } else if (ch === '\n') {
                out += '\\n';
            } else if (ch === '\r') {
                out += '\\r';
            } else if (ch === '\t') {
                out += '\\t';
            } else {
                out += ch;
            }
            continue;
        }

        // Strip single-line // comments outside strings
        if (ch === '/' && next === '/') {
            while (i < s.length && s[i] !== '\n') i += 1;
            continue;
        }
        // Strip /* ... */ block comments outside strings
        if (ch === '/' && next === '*') {
            i += 2;
            while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i += 1;
            i += 1;
            continue;
        }

        if (ch === '"') {
            inStr = true;
            out += ch;
        } else {
            if (ch === '{') braceDepth += 1;
            else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
            else if (ch === '[') bracketDepth += 1;
            else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
            out += ch;
        }
    }

    // If truncated mid-string at end of object, close quote gently
    if (inStr) out += '"';

    // Remove trailing commas before } or ]
    out = out.replace(/,\s*([}\]])/g, '$1');

    // Close unclosed trailing brackets/braces if body was slightly truncated
    while (bracketDepth > 0) {
        out += ']';
        bracketDepth -= 1;
    }
    while (braceDepth > 0) {
        out += '}';
        braceDepth -= 1;
    }

    // Re-clean trailing commas in case closing exposed one
    out = out.replace(/,\s*([}\]])/g, '$1');
    return out.trim();
}

function collectBalancedObjects(text) {
    const src = String(text || '');
    const blocks = [];
    let depth = 0;
    let start = -1;
    let inString = false;
    let escaped = false;
    for (let i = 0; i < src.length; i += 1) {
        const ch = src[i];
        if (inString) {
            if (escaped) escaped = false;
            else if (ch === '\\') escaped = true;
            else if (ch === '"') inString = false;
            continue;
        }
        if (ch === '"') {
            if (depth > 0) inString = true;
        } else if (ch === '{') {
            if (depth === 0) start = i;
            depth += 1;
        } else if (ch === '}') {
            if (depth > 0) {
                depth -= 1;
                if (depth === 0 && start !== -1) {
                    blocks.push(src.slice(start, i + 1));
                    start = -1;
                }
            }
        }
    }
    // Capture unclosed trailing object if a model cut off right before the final '}'
    if (depth > 0 && start !== -1) {
        blocks.push(src.slice(start));
    }
    return blocks;
}

function tryParseObject(candidate) {
    if (!candidate || typeof candidate !== 'string') return null;
    try {
        const direct = JSON.parse(candidate);
        if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct;
    } catch { /* try repair */ }
    try {
        const repaired = repairJsonString(candidate);
        const parsed = JSON.parse(repaired);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch { /* nope */ }
    return null;
}

function isSkewOnlyObject(obj) {
    if (!obj || typeof obj !== 'object') return false;
    return (
        typeof obj.outfit === 'number'
        || typeof obj.pose === 'number'
        || typeof obj.env === 'number'
        || typeof obj.deep === 'number'
    );
}

export function extractForgivingJsonObject(raw, { rejectSkewOnly = false } = {}) {
    const cleaned = stripReasoningBlocks(raw);
    if (!cleaned) return null;

    // Unwrap fenced JSON block when present (even with prose around it)
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidates = [];
    if (fenceMatch && fenceMatch[1]) candidates.push(fenceMatch[1].trim());
    const unwrapped = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    if (unwrapped && !candidates.includes(unwrapped)) candidates.push(unwrapped);

    for (const c of candidates) {
        const direct = tryParseObject(c);
        if (direct && (!rejectSkewOnly || !isSkewOnlyObject(direct))) return direct;
    }

    for (const c of candidates) {
        const blocks = collectBalancedObjects(c);
        for (let i = blocks.length - 1; i >= 0; i -= 1) {
            const parsed = tryParseObject(blocks[i]);
            if (parsed && (!rejectSkewOnly || !isSkewOnlyObject(parsed))) return parsed;
        }
    }
    return null;
}

export function coerceTagString(val) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val.trim();
    if (Array.isArray(val)) {
        return val
            .map((item) => (typeof item === 'string' ? item.trim() : (typeof item === 'number' ? String(item) : '')))
            .filter(Boolean)
            .join(', ');
    }
    if (typeof val === 'object') {
        return Object.values(val)
            .map((item) => coerceTagString(item))
            .filter(Boolean)
            .join(', ');
    }
    return '';
}

export function extractLabeledTextFields(raw = '', fieldAliases = {}) {
    const cleaned = stripReasoningBlocks(raw)
        .replace(/^```[a-z]*\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
    if (!cleaned || isRefusalText(cleaned)) return null;

    const aliasToCanonical = new Map();
    for (const [canonical, aliases] of Object.entries(fieldAliases || {})) {
        aliasToCanonical.set(canonical.toLowerCase(), canonical);
        for (const a of Array.isArray(aliases) ? aliases : []) {
            aliasToCanonical.set(String(a).toLowerCase(), canonical);
        }
    }
    if (aliasToCanonical.size === 0) return null;

    const out = {};
    let hits = 0;
    for (const line of cleaned.split(/\r?\n/)) {
        const m = line.match(/^\s*(?:[-*•>]\s*)?\*{0,2}([A-Za-z][A-Za-z0-9_ -]{1,32})\*{0,2}\s*:\s*(.+?)\s*$/);
        if (!m) continue;
        const normKey = m[1].trim().toLowerCase().replace(/[\s-]+/g, '_');
        const canonical = aliasToCanonical.get(normKey) || aliasToCanonical.get(m[1].trim().toLowerCase());
        if (!canonical) continue;
        const val = m[2].replace(/^["'`]+|["'`]+$/g, '').trim();
        if (!val) continue;
        out[canonical] = out[canonical] ? `${out[canonical]}, ${val}` : val;
        hits += 1;
    }
    return hits > 0 ? out : null;
}
