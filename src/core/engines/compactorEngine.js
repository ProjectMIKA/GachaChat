// ✨ GACHACHAT KV-CACHE-SAFE ANCHORED COMPACTOR ENGINE ✨

import { extractForgivingJsonObject, isRefusalText, stripReasoningBlocks } from './oobJsonRepair.js';

export function estimateTokens(text = '') {
    const s = String(text || '');
    return s ? Math.max(1, Math.ceil(s.length / 4)) : 0;
}

export function resolveAnchoredStartIndex(messages = [], { maxMessages = 40, anchoredWindowEnabled = true, existingAnchor = 0 } = {}) {
    const len = Array.isArray(messages) ? messages.length : 0;
    if (len === 0) return 0;
    if (!anchoredWindowEnabled) return Math.max(0, len - maxMessages);
    const safeAnchor = Math.max(0, Math.min(existingAnchor || 0, len));
    const windowSize = len - safeAnchor;
    if (windowSize <= maxMessages) return safeAnchor;
    // Shift anchor forward in a chunk (never slide by 1 message) to preserve KV prefix cache!
    const targetKeep = Math.max(6, Math.floor(maxMessages * 0.55));
    return Math.max(safeAnchor, len - targetKeep);
}

export function shouldCompactThread(messages = [], { softFloor = 16, hardCeiling = 36, anchoredStart = 0 } = {}) {
    const len = Array.isArray(messages) ? messages.length : 0;
    const activeCount = len - Math.max(0, Math.min(anchoredStart || 0, len));
    if (activeCount < hardCeiling) return { shouldCompact: false, compactEndIndex: anchoredStart, activeCount };
    const compactCount = Math.max(0, activeCount - softFloor);
    return {
        shouldCompact: compactCount >= 6,
        compactEndIndex: Math.max(0, anchoredStart) + compactCount,
        activeCount,
    };
}

export function estimatePayloadAudit({ systemPrompt = '', messages = [], anchoredStart = 0, hardCeiling = 36 } = {}) {
    const safeAnchor = Math.max(0, Math.min(anchoredStart || 0, messages.length));
    const systemTokens = estimateTokens(systemPrompt);
    const activeSlice = messages.slice(safeAnchor);
    const tailTokens = activeSlice.reduce((sum, m) => sum + estimateTokens(m.content || ''), 0);
    return {
        totalMessages: messages.length,
        anchoredStart: safeAnchor,
        activeMessages: activeSlice.length,
        compactedMessages: safeAnchor,
        prefixTokens: systemTokens,
        tailTokens,
        totalTokens: systemTokens + tailTokens,
        messagesUntilCompact: Math.max(0, hardCeiling - activeSlice.length),
    };
}

export function formatTimeGapCue(prevTimestampMs, nowMs = Date.now()) {
    const prev = Number(prevTimestampMs) || 0;
    if (!prev || nowMs <= prev) return '';
    const diffMin = Math.floor((nowMs - prev) / 60000);
    if (diffMin < 45) return '';
    if (diffMin < 180) return `[Time passed: about ${Math.max(1, Math.round(diffMin / 60))}h since the last message.]`;
    const diffDays = Math.floor(diffMin / 1440);
    if (diffDays < 1) return `[Time passed: ${Math.round(diffMin / 60)} hours since the last message.]`;
    if (diffDays === 1) return '[Time passed: about a day since the last message.]';
    return `[Time passed: ${diffDays} days since the last message.]`;
}

export function buildCompactionPrompt({ existingSummary = '', messages = [], characterName = 'Character' } = {}) {
    const transcript = (Array.isArray(messages) ? messages : [])
        .map((m) => `${m.role === 'user' ? 'User' : characterName}: ${String(m.content || '').slice(0, 500)}`)
        .join('\n');
    return [
        'Summarize the earlier chat segment into a concise, durable continuity summary.',
        'Preserve key facts, emotional beats, inside jokes, promises, location changes, and unresolved threads.',
        existingSummary ? `PREVIOUS SUMMARY:\n${existingSummary}` : '',
        `NEW SEGMENT:\n${transcript}`,
        'Return ONLY the updated summary (120-260 words, plain text).',
    ].filter(Boolean).join('\n\n');
}

export function parseCompactionResponse(raw = '') {
    return String(raw || '').replace(/```[\s\S]*?```/g, '').trim().slice(0, 2200);
}

export const MAX_MEMORY_FACT_CHARS = 800;

export function trimToCleanBoundary(raw, maxLen = MAX_MEMORY_FACT_CHARS) {
    const clean = String(raw ?? '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    const cap = Math.max(1, Math.floor(Number(maxLen) || MAX_MEMORY_FACT_CHARS));
    if (clean.length <= cap) return clean;
    const minSentenceIdx = Math.floor(cap * 0.65);
    for (let i = Math.min(clean.length - 1, cap - 1); i >= minSentenceIdx; i -= 1) {
        const ch = clean[i];
        if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
            return clean.slice(0, i + 1).trim();
        }
    }
    const slice = clean.slice(0, cap);
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace >= Math.floor(cap * 0.5) ? slice.slice(0, lastSpace) : slice;
    return `${cut.replace(/[,;:\s]+$/, '').trimEnd()}…`;
}

export function isCanonicalMemoryFormat(text) {
    return /^\([^)]+\)\s*»[\s\S]+«$/.test(String(text || '').trim());
}

/**
 * Canonical GachaSwipe memory format shared across all 4 apps:
 *  - Solo:  `( Name • Physical Place ) »monologue«`
 *  - Group: `( Speaker with Other1, Other2, User • Physical Place ) »monologue«`
 */
export function formatCanonicalMemoryText({
    charName = 'Character',
    otherNames = [],
    userName = 'Master',
    location = '',
    text = '',
} = {}) {
    const raw = String(text ?? '').trim();
    if (!raw) return '';
    if (isCanonicalMemoryFormat(raw)) return raw;

    const cleanBody = raw
        .replace(/^["'“”»]+|["'“”«]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!cleanBody) return '';

    const cleanChar = String(charName || 'Character').trim() || 'Character';
    const rawLoc = String(location || '').replace(/\s+/g, ' ').trim();
    const locValid = rawLoc && rawLoc.toUpperCase() !== 'NONE' && rawLoc.split(/\s+/).length <= 5;
    const cleanLoc = locValid
        ? rawLoc.replace(/[.,;:!?]+$/, '').slice(0, 48).trim() || 'Around'
        : 'Around';

    const others = (Array.isArray(otherNames) ? otherNames : [])
        .map((n) => String(n || '').trim())
        .filter((n) => n && n.toLowerCase() !== cleanChar.toLowerCase());
    const cleanUser = String(userName || 'Master').trim() || 'Master';

    const header = others.length > 0
        ? `${cleanChar} with ${others.join(', ')}, ${cleanUser} • ${cleanLoc}`
        : `${cleanChar} • ${cleanLoc}`;
    return `( ${header} ) »${cleanBody}«`;
}

export function buildFirstPersonMemoryPrompt({ characterName = 'Character', userName = 'Master', messages = [], otherNames = [], locationHint = '' } = {}) {
    const others = (Array.isArray(otherNames) ? otherNames : []).map((n) => String(n || '').trim()).filter(Boolean);
    const groupLine = others.length > 0
        ? `This is a GROUP chat with ${others.join(', ')} and ${userName}. Mention the others naturally where they matter.`
        : '';
    const locLine = locationHint ? `The scene is likely near: "${String(locationHint).slice(0, 64)}".` : '';
    const transcript = (Array.isArray(messages) ? messages : [])
        .slice(-10)
        .map((m) => `${m.role === 'user' ? userName : (m.speakerName || characterName)}: ${String(m.content || '').slice(0, 320)}`)
        .join('\n');
    return [
        `Write ONE durable first-person diary/memory note AS ${characterName} (using "I", "me", "my") about something meaningful worth remembering from this exchange.`,
        groupLine,
        locLine,
        'If the exchange is purely mundane filler, small talk, or greetings with NOTHING meaningful worth remembering long-term, reply with ONLY: {"skip": true}',
        'Otherwise return ONLY JSON: {"text": "first-person memory (1-3 complete sentences)", "location": "1-3 word concrete PHYSICAL place or NONE", "keywords": ["specific_kw1", "specific_kw2", "specific_kw3"]}',
        '',
        transcript,
    ].filter(Boolean).join('\n');
}

export function parseFirstPersonMemoryResponse(raw = '') {
    const parsed = extractForgivingJsonObject(raw);
    if (!parsed) {
        // Non-JSON plain-text 1st-person fallback when clearly not empty or a refusal
        const bare = stripReasoningBlocks(raw).replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/i, '').trim();
        if (!bare || bare.length < 18 || isRefusalText(bare) || /[{}\[\]]/.test(bare)) return null;
        if (bare.toUpperCase() === 'NONE') return { skipped: true };
        return { text: trimToCleanBoundary(bare, MAX_MEMORY_FACT_CHARS), location: '', keywords: [] };
    }
    if (parsed?.skip === true || String(parsed?.skip || '').toLowerCase() === 'true') return { skipped: true };
    const rawText = String(parsed?.text ?? parsed?.memory ?? parsed?.fact ?? '').trim();
    if (rawText.toUpperCase() === 'NONE') return { skipped: true };
    const text = trimToCleanBoundary(rawText, MAX_MEMORY_FACT_CHARS);
    if (!text) return null;
    const rawLoc = String(parsed?.location ?? '').replace(/\s+/g, ' ').trim();
    const location = (rawLoc && rawLoc.toUpperCase() !== 'NONE' && rawLoc.split(/\s+/).length <= 5)
        ? rawLoc.replace(/[.,;:!?]+$/, '').slice(0, 48).trim()
        : '';
    const keywords = Array.isArray(parsed.keywords)
        ? parsed.keywords.map((k) => String(k || '').trim().toLowerCase()).filter(Boolean).slice(0, 8)
        : [];
    return { text, location, keywords };
}
