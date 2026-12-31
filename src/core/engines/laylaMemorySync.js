// ✨ PURE LAYLA ↔ LOCAL MEMORY SYNC ENGINE (GachaChat & Den Core) ✨
// Resolves raw Layla character IDs (stripping `layla_` prefix), merges & deduplicates
// Layla LTM records with local memories using GachaSwipe's semantic compare key,
// and identifies strictly missing local memories to backfill up to Layla LTM.

import { normalizeMemoryCompareKey } from './soulEngine.js';
import { isCanonicalMemoryFormat } from './compactorEngine.js';

export function resolveLaylaCharacterId(character) {
    if (!character || typeof character !== 'object') return '';
    const explicit = String(character.laylaCharacterId || '').trim();
    if (explicit) return explicit;
    const id = String(character.id || '').trim();
    if (id.startsWith('layla_') && id.length > 6) return id.slice(6);
    return '';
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
            byKey.set(key, {
                ...prev,
                text: bestText,
                fact: bestText,
                keywords: mergedKw,
                pinned: Boolean(prev.pinned || raw?.pinned),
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
