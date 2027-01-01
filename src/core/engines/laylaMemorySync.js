// ✨ PURE LAYLA ↔ LOCAL MEMORY SYNC ENGINE (GachaChat & Den Core) ✨
// Resolves raw Layla character IDs (stripping `layla_` prefix), merges & deduplicates
// Layla LTM records with local memories using GachaSwipe's semantic compare key,
// and identifies strictly missing local memories to backfill up to Layla LTM.

import { normalizeMemoryCompareKey } from './soulEngine.js';
import { isCanonicalMemoryFormat } from './compactorEngine.js';

export function resolveLaylaCharacterId(character) {
    if (!character || typeof character !== 'object') return '';
    if (character.laylaSyncUnlinked === true) return '';
    const explicit = String(character.laylaCharacterId || '').trim();
    if (explicit) return explicit;
    const id = String(character.id || '').trim();
    if (id.startsWith('layla_') && id.length > 6) return id.slice(6);
    return '';
}

export function stripStaleLaylaMemoryIds(memories = []) {
    if (!Array.isArray(memories)) return [];
    return memories.map((m) => (m && typeof m === 'object' ? { ...m, laylaId: null } : m));
}

export function mergeLaylaLinkMeta(localChar = {}, remoteChar = {}) {
    const lTs = Number(localChar?.laylaLinkedAt) || 0;
    const rTs = Number(remoteChar?.laylaLinkedAt) || 0;
    const safeL = Number.isFinite(lTs) && lTs > 0 ? Math.round(lTs) : 0;
    const safeR = Number.isFinite(rTs) && rTs > 0 ? Math.round(rTs) : 0;
    const lHasId = Boolean(String(localChar?.laylaCharacterId || '').trim());
    const rHasId = Boolean(String(remoteChar?.laylaCharacterId || '').trim());

    let winner = null;
    if (safeL || safeR) {
        winner = safeR > safeL ? remoteChar : (safeL > safeR ? localChar : (rHasId ? remoteChar : localChar));
    } else if (lHasId !== rHasId) {
        winner = rHasId ? remoteChar : localChar;
    } else {
        const lUpd = Number(localChar?.updatedAt) || 0;
        const rUpd = Number(remoteChar?.updatedAt) || 0;
        winner = rUpd >= lUpd ? remoteChar : localChar;
    }

    const lHyd = Number(localChar?.laylaMemoriesHydratedAt) || 0;
    const rHyd = Number(remoteChar?.laylaMemoriesHydratedAt) || 0;
    const winnerId = String(winner?.laylaCharacterId || '').trim();
    const sameLink = Boolean(winnerId)
        && winnerId === String(localChar?.laylaCharacterId || '').trim()
        && winnerId === String(remoteChar?.laylaCharacterId || '').trim();

    return {
        laylaCharacterId: winnerId,
        laylaCardName: String(winner?.laylaCardName || '').trim(),
        laylaLinkedAt: Math.max(safeL, safeR),
        laylaMemoriesHydratedAt: sameLink
            ? Math.max(Number.isFinite(lHyd) && lHyd > 0 ? Math.round(lHyd) : 0, Number.isFinite(rHyd) && rHyd > 0 ? Math.round(rHyd) : 0)
            : (Number(winner?.laylaMemoriesHydratedAt) > 0 ? Math.round(Number(winner.laylaMemoriesHydratedAt)) : 0),
        laylaSyncIgnored: Boolean(winner?.laylaSyncIgnored),
        laylaSyncUnlinked: Boolean(winner?.laylaSyncUnlinked),
    };
}

export function extractLaylaCardFields(rawCard = {}, avatarDataUrl = '') {
    const raw = rawCard?.raw || rawCard || {};
    const d = raw?.data?.data || raw?.data || raw || {};
    const rawId = String(rawCard?.id ?? raw?.id ?? '').trim();
    const bookEntries = Array.isArray(d?.character_book?.entries) ? d.character_book.entries : [];
    const lorebook = bookEntries.map((e, i) => ({
        id: `lore_${rawId || 'layla'}_${i}`,
        name: String(e?.comment || e?.name || (e?.keys || [])[0] || `Lore ${i + 1}`).trim(),
        keys: Array.isArray(e?.keys) ? e.keys.map((k) => String(k || '').trim()).filter(Boolean) : [],
        content: String(e?.content || '').trim(),
        enabled: e?.enabled !== false,
        constant: Boolean(e?.constant),
    })).filter((e) => e.content || e.name);

    const extImg = typeof d?.extensions?.image === 'string' && d.extensions.image.startsWith('data:image/')
        ? d.extensions.image
        : '';

    return {
        id: rawId,
        name: String(d?.name || rawCard?.name || '').trim(),
        subtitle: d?.creator_notes ? String(d.creator_notes).trim().slice(0, 80) : '',
        description: String(d?.description || '').trim(),
        personality: String(d?.personality || '').trim(),
        scenario: String(d?.scenario || '').trim(),
        first_mes: String(d?.first_mes || '').trim(),
        alternate_greetings: Array.isArray(d?.alternate_greetings)
            ? d.alternate_greetings.map((g) => String(g || '').trim()).filter(Boolean)
            : [],
        system_prompt: String(d?.system_prompt || '').trim(),
        post_history_instructions: String(d?.post_history_instructions || '').trim(),
        tags: Array.isArray(d?.tags) ? d.tags.map((t) => String(t || '').trim()).filter(Boolean) : [],
        avatarDataUrl: String(avatarDataUrl || rawCard?.avatarDataUrl || extImg || ''),
        lorebook,
    };
}

const NON_DESTRUCTIVE_STRING_FIELDS = [
    'subtitle',
    'description',
    'personality',
    'scenario',
    'first_mes',
    'system_prompt',
    'post_history_instructions',
];

function unionStrings(localArr = [], remoteArr = []) {
    const out = [];
    const seen = new Set();
    for (const raw of [...(Array.isArray(localArr) ? localArr : []), ...(Array.isArray(remoteArr) ? remoteArr : [])]) {
        const s = String(raw || '').trim();
        if (!s || seen.has(s)) continue;
        seen.add(s);
        out.push(s);
    }
    return out;
}

/**
 * Strictly non-destructive card sync helper — fills blank local string fields only,
 * performs additive union on tags & alternate_greetings, and never overwrites existing prose.
 */
export function applyNonDestructiveCardSync(localChar = {}, laylaCardFields = {}, { syncCardData = false, syncAvatar = false } = {}) {
    const patch = {};
    const filledFields = [];

    if (syncCardData) {
        for (const key of NON_DESTRUCTIVE_STRING_FIELDS) {
            const localVal = String(localChar?.[key] || '').trim();
            const remoteVal = String(laylaCardFields?.[key] || '').trim();
            if (!localVal && remoteVal) {
                patch[key] = remoteVal;
                filledFields.push(key);
            }
        }
        const localTags = Array.isArray(localChar?.tags) ? localChar.tags.map((t) => String(t || '').trim()).filter(Boolean) : [];
        const mergedTags = unionStrings(localTags, laylaCardFields?.tags || []);
        if (mergedTags.length > localTags.length) {
            patch.tags = mergedTags;
            filledFields.push('tags');
        }
        const localAlts = Array.isArray(localChar?.alternate_greetings) ? localChar.alternate_greetings.map((g) => String(g || '').trim()).filter(Boolean) : [];
        const mergedAlts = unionStrings(localAlts, laylaCardFields?.alternate_greetings || []);
        if (mergedAlts.length > localAlts.length) {
            patch.alternate_greetings = mergedAlts;
            filledFields.push('alternate_greetings');
        }
    }

    if (syncAvatar && laylaCardFields?.avatarDataUrl) {
        patch.avatarDataUrl = laylaCardFields.avatarDataUrl;
        filledFields.push('avatarDataUrl');
    }

    return { patch, filledFields };
}

export function getBlankFillableFields(localChar = {}, laylaCardFields = {}) {
    const fillable = [];
    for (const key of NON_DESTRUCTIVE_STRING_FIELDS) {
        if (!String(localChar?.[key] || '').trim() && String(laylaCardFields?.[key] || '').trim()) {
            fillable.push(key);
        }
    }
    const localTags = new Set((Array.isArray(localChar?.tags) ? localChar.tags : []).map((t) => String(t || '').trim()).filter(Boolean));
    if ((laylaCardFields?.tags || []).some((t) => String(t || '').trim() && !localTags.has(String(t || '').trim()))) {
        fillable.push('tags');
    }
    const localAlts = new Set((Array.isArray(localChar?.alternate_greetings) ? localChar.alternate_greetings : []).map((g) => String(g || '').trim()).filter(Boolean));
    if ((laylaCardFields?.alternate_greetings || []).some((g) => String(g || '').trim() && !localAlts.has(String(g || '').trim()))) {
        fillable.push('alternate_greetings');
    }
    return fillable;
}

export function convertLaylaSessionToThread({
    characterId = '',
    characterName = 'Character',
    sessionId = '',
    messages = [],
    nowMs = Date.now(),
} = {}) {
    const cleanSessionId = String(sessionId || '').trim();
    const rawList = Array.isArray(messages) ? messages : [];
    const chronological = [...rawList].sort((a, b) => {
        const ta = Number(a?.timestamp ?? a?.ts ?? 0) || 0;
        const tb = Number(b?.timestamp ?? b?.ts ?? 0) || 0;
        if (ta !== tb) return ta - tb;
        return (Number(a?.id) || 0) - (Number(b?.id) || 0);
    });
    const convertedMsgs = chronological.map((entry, idx) => {
        const rawRole = String(entry?.role || '').toLowerCase();
        const isUser = rawRole === 'user' || String(entry?.character_id || '').toLowerCase() === 'user';
        const content = String(entry?.display_message ?? entry?.content ?? entry?.message ?? '').trim();
        if (!content) return null;
        const ts = Number(entry?.timestamp ?? entry?.ts ?? 0) || (nowMs + idx);
        const msgIdPart = entry?.id !== undefined && entry?.id !== null ? String(entry.id) : `${idx}_${ts}`;
        return {
            id: `layla_msg_${cleanSessionId || 'sess'}_${msgIdPart}`,
            role: isUser ? 'user' : 'assistant',
            content,
            timestamp: Math.round(ts),
            ...(isUser ? {} : { speakerName: characterName }),
        };
    }).filter(Boolean);

    const lastTs = convertedMsgs.length > 0 ? convertedMsgs[convertedMsgs.length - 1].timestamp : nowMs;
    const dateLabel = (() => {
        try { return new Date(lastTs).toLocaleDateString(); } catch { return ''; }
    })();

    return {
        id: `thr_layla_${cleanSessionId || nowMs.toString(36)}`,
        characterId,
        laylaSessionId: cleanSessionId,
        title: `${characterName} (Layla${dateLabel ? ` · ${dateLabel}` : ''})`,
        anchoredStart: 0,
        summary: '',
        messages: convertedMsgs,
        createdAt: convertedMsgs[0]?.timestamp || lastTs || nowMs,
        updatedAt: lastTs,
    };
}

export function evaluateLaylaDesync({ character, roster = [] } = {}) {
    if (!character || typeof character !== 'object') return { status: 'ignored', linkedId: '', nameMatches: [] };
    if (character.laylaSyncIgnored === true) return { status: 'ignored', linkedId: '', nameMatches: [] };

    const list = Array.isArray(roster) ? roster : [];
    const linkedId = resolveLaylaCharacterId(character);
    const targetName = String(character.name || '').trim().toLowerCase();
    const nameMatches = targetName
        ? list.filter((item) => {
            const rawName = item?.name ?? item?.raw?.data?.data?.name ?? item?.data?.data?.name ?? item?.data?.name ?? '';
            return String(rawName || '').trim().toLowerCase() === targetName;
        })
        : [];

    if (linkedId) {
        const exists = list.some((item) => String(item?.id ?? '') === linkedId);
        if (exists) return { status: 'synced', linkedId, nameMatches };
        return { status: 'missing_card', linkedId, nameMatches };
    }

    if (character.laylaSyncUnlinked === true) {
        return { status: 'ignored', linkedId: '', nameMatches: [] };
    }

    return { status: 'unlinked', linkedId: '', nameMatches };
}

export function buildLaylaCardPayloadFromCharacter(character = {}, { nowMs = Date.now() } = {}) {
    const avatar = String(character?.avatarDataUrl || '').trim();
    const extensions = avatar.startsWith('data:image/') ? { image: avatar } : {};
    return {
        id: `gc_sync_${nowMs}`,
        data: {
            spec: 'chara_card_v2',
            spec_version: '2.0',
            data: {
                name: String(character?.name || 'Character').trim(),
                description: String(character?.description || ''),
                personality: String(character?.personality || ''),
                scenario: String(character?.scenario || ''),
                first_mes: String(character?.first_mes || ''),
                mes_example: '',
                creator_notes: String(character?.subtitle || ''),
                system_prompt: String(character?.system_prompt || ''),
                post_history_instructions: String(character?.post_history_instructions || ''),
                alternate_greetings: Array.isArray(character?.alternate_greetings) ? character.alternate_greetings : [],
                tags: Array.isArray(character?.tags) ? character.tags : [],
                creator: 'GachaChat',
                character_version: '1.0',
                extensions,
            },
        },
    };
}

function pickPreferredText(aText = '', bText = '') {
    const a = String(aText || '').trim();
    const b = String(bText || '').trim();
    if (!a) return b;
    if (!b) return a;
    const aCanon = isCanonicalMemoryFormat(a);
    const bCanon = isCanonicalMemoryFormat(b);
    if (aCanon !== bCanon) return bCanon ? b : a;
    return b.length > a.length ? b : a;
}

function extractMemoryText(raw) {
    if (typeof raw === 'string') return raw.trim();
    if (!raw || typeof raw !== 'object') return '';
    return String(raw.text ?? raw.fact ?? raw.summary ?? raw.rawText ?? '').trim();
}

function extractMemoryTs(raw, fallback = 0) {
    if (!raw || typeof raw !== 'object') return fallback;
    const ts = Number(raw.createdAt ?? raw.timestamp ?? raw.ts ?? 0);
    return Number.isFinite(ts) && ts > 0 ? Math.round(ts) : fallback;
}

function extractLaylaId(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const explicit = Number(raw.laylaId);
    if (Number.isFinite(explicit) && explicit > 0) return explicit;
    const rawId = Number(raw.id);
    if (Number.isFinite(rawId) && rawId > 0) return rawId;
    return null;
}

function semanticKey(text) {
    const norm = normalizeMemoryCompareKey(text);
    if (norm) return norm;
    return String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

// ─── SYNC-SAFE MEMORY SLIMMING (2026-12-31 vault wave) ───────────────────────
// Layla LTM rows carry heavy host-internal fields (knowledgeGraphJSON — the
// per-memory knowledge graph — embeddings, session ids, ...). 1,395 of those in
// one sync message blows past every frame cap (Den WS parser = 16 MB) and the
// memories delta gets silently dropped while slim character docs sail through.
// These helpers strip every memory down to the fields the 4-app contract uses.
const SYNC_MEMORY_FIELDS = [
    'id', 'text', 'fact', 'keywords', 'pinned', 'importance', 'location', 'emotion',
    'ts', 'createdAt', 'timestamp', 'lastRecalledAt', 'laylaId',
    'archived', 'archivedAt', 'strataUpdatedAt', 'recallCount', 'threadId', 'threadTitle', 'title', 'body',
];

export function slimMemoryForSync(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const text = String(raw.text ?? raw.fact ?? raw.summary ?? raw.rawText ?? '').trim();
    if (!text || text.toUpperCase() === 'NONE') return null;
    const out = { text, fact: text };
    for (const key of SYNC_MEMORY_FIELDS) {
        if (key === 'text' || key === 'fact') continue;
        const val = raw[key];
        if (val === undefined || val === null) continue;
        out[key] = val;
    }
    if (Array.isArray(out.keywords)) {
        out.keywords = [...new Set(out.keywords.map((k) => String(k || '').trim()).filter(Boolean))];
    }
    return out;
}

export function slimMemoriesForSync(list) {
    return (Array.isArray(list) ? list : [])
        .map((m) => slimMemoryForSync(m))
        .filter(Boolean);
}

/**
 * Merges local memories with official Layla LTM memories without doubling.
 * Returns `{ merged, toPushToLayla, addedFromLayla, matchedCount }`.
 */
export function mergeLaylaAndLocalMemories(localMemories = [], laylaMemories = [], { nowMs = Date.now() } = {}) {
    const byKey = new Map();
    const laylaKeySet = new Set();
    let addedFromLayla = 0;
    let matchedCount = 0;

    // 1. Seed map with local memories (preserving id, pinned, keywords, metadata)
    for (const raw of Array.isArray(localMemories) ? localMemories : []) {
        const text = extractMemoryText(raw);
        if (!text || text.toUpperCase() === 'NONE') continue;
        const key = semanticKey(text);
        if (!key) continue;
        const ts = extractMemoryTs(raw, nowMs);
        const laylaId = extractLaylaId(raw);
        const prev = byKey.get(key);
        if (!prev) {
            byKey.set(key, {
                ...(raw && typeof raw === 'object' ? raw : {}),
                id: (raw && typeof raw === 'object' && raw.id) ? String(raw.id) : `mem_${ts}_${Math.random().toString(36).slice(2, 6)}`,
                text,
                fact: text,
                keywords: Array.isArray(raw?.keywords) ? [...new Set(raw.keywords.map((k) => String(k || '').trim().toLowerCase()).filter(Boolean))] : [],
                pinned: Boolean(raw?.pinned),
                laylaId: laylaId || null,
                createdAt: ts,
                timestamp: ts,
            });
        } else {
            const bestText = pickPreferredText(prev.text, text);
            const bestTs = Math.max(prev.createdAt || 0, ts || 0) || nowMs;
            const mergedKw = [...new Set([...(prev.keywords || []), ...(Array.isArray(raw?.keywords) ? raw.keywords.map((k) => String(k || '').trim().toLowerCase()).filter(Boolean) : [])])];
            const prevStrataTs = Math.max(Number(prev.strataUpdatedAt) || 0, Number(prev.archivedAt) || 0);
            const rawStrataTs = Math.max(Number(raw?.strataUpdatedAt) || 0, Number(raw?.archivedAt) || 0);
            const pinned = Boolean(prev.pinned || raw?.pinned);
            const recallCount = Math.max(Number(prev.recallCount) || 0, Number(raw?.recallCount) || 0);
            let archived;
            let archivedAt;
            let strataUpdatedAt;
            if (pinned) {
                archived = false;
                archivedAt = 0;
                strataUpdatedAt = Math.max(prevStrataTs, rawStrataTs);
            } else if (rawStrataTs > prevStrataTs) {
                archived = Boolean(raw?.archived);
                archivedAt = archived ? (Number(raw?.archivedAt) || rawStrataTs) : 0;
                strataUpdatedAt = rawStrataTs;
            } else if (prevStrataTs > rawStrataTs) {
                archived = Boolean(prev.archived);
                archivedAt = archived ? (Number(prev.archivedAt) || prevStrataTs) : 0;
                strataUpdatedAt = prevStrataTs;
            } else {
                archived = Boolean(prev.archived || raw?.archived);
                archivedAt = archived ? Math.max(Number(prev.archivedAt) || 0, Number(raw?.archivedAt) || 0) : 0;
                strataUpdatedAt = Math.max(prevStrataTs, rawStrataTs);
            }
            byKey.set(key, {
                ...prev,
                text: bestText,
                fact: bestText,
                keywords: mergedKw,
                pinned,
                importance: Math.max(Number(prev.importance) || 1, Number(raw?.importance) || 1),
                recallCount,
                lastRecalledAt: Math.max(Number(prev.lastRecalledAt) || 0, Number(raw?.lastRecalledAt) || 0),
                archived,
                archivedAt,
                strataUpdatedAt,
                laylaId: prev.laylaId || laylaId || null,
                createdAt: bestTs,
                timestamp: bestTs,
            });
        }
    }

    // 2. Fold in official Layla LTM memories
    for (const raw of Array.isArray(laylaMemories) ? laylaMemories : []) {
        const text = extractMemoryText(raw);
        if (!text || text.toUpperCase() === 'NONE') continue;
        const key = semanticKey(text);
        if (!key) continue;
        const laylaId = extractLaylaId(raw);
        const ts = extractMemoryTs(raw, nowMs);
        laylaKeySet.add(key);

        const prev = byKey.get(key);
        if (!prev) {
            addedFromLayla += 1;
            byKey.set(key, {
                id: laylaId ? `layla_${laylaId}` : `mem_layla_${ts}_${Math.random().toString(36).slice(2, 6)}`,
                text,
                fact: text,
                keywords: Array.isArray(raw?.keywords) ? [...new Set(raw.keywords.map((k) => String(k || '').trim().toLowerCase()).filter(Boolean))] : [],
                pinned: false,
                laylaId: laylaId || null,
                createdAt: ts,
                timestamp: ts,
            });
        } else {
            matchedCount += 1;
            const bestText = pickPreferredText(prev.text, text);
            const bestTs = Math.max(prev.createdAt || 0, ts || 0) || nowMs;
            byKey.set(key, {
                ...prev,
                text: bestText,
                fact: bestText,
                laylaId: prev.laylaId || laylaId || null,
                createdAt: bestTs,
                timestamp: bestTs,
            });
        }
    }

    const merged = [...byKey.values()].sort((a, b) => (Number(b.createdAt || b.timestamp) || 0) - (Number(a.createdAt || a.timestamp) || 0));

    // Only push local memories that do NOT already exist in Layla LTM (strict semantic dedupe)
    const toPushToLayla = merged.filter((m) => {
        const key = semanticKey(m.text || m.fact);
        return Boolean(key) && !laylaKeySet.has(key);
    });

    return { merged, toPushToLayla, addedFromLayla, matchedCount };
}
