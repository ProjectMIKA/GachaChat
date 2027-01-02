// ✨ BUILT-IN CURATED DANBOORU TAG ENGINE ✨
// Pure ESM (zero DOM, zero node:*, zero host imports). Shared across GachaChat,
// VS Code Den, GachaSwipe, and GachaSwipe-Web.
// Lazy-indexes DANBOORU_TAG_PACK on first lookup (0 ms boot cost).

import { DANBOORU_TAG_PACK, DANBOORU_TAG_COUNT } from './danbooruTagData.js';

export { DANBOORU_TAG_COUNT };

let _index = null;

export function normalizeTagKey(raw = '') {
    return String(raw ?? '')
        .toLowerCase()
        .replace(/[`"']/g, '')
        .replace(/[.,;:!?]+$/g, '')
        .trim()
        .replace(/[\s\-_]+/g, '_')
        .replace(/^_+|_+$/g, '');
}

export function formatTagForDisplay(tag = '', useUnderscores = false) {
    const clean = String(tag ?? '').trim();
    if (!clean) return '';
    return useUnderscores ? clean.replace(/\s+/g, '_') : clean.replace(/_/g, ' ');
}

function ensureIndex() {
    if (_index) return _index;
    const lines = DANBOORU_TAG_PACK.split('\n');
    const tags = new Array(lines.length);
    const exactMap = new Map();
    const aliasMap = new Map();

    for (let rank = 0; rank < lines.length; rank += 1) {
        const line = lines[rank];
        if (!line) continue;
        const tabIdx = line.indexOf('\t');
        const canon = tabIdx >= 0 ? line.slice(0, tabIdx) : line;
        const rawAliases = tabIdx >= 0 ? line.slice(tabIdx + 1) : '';
        const norm = normalizeTagKey(canon);
        const aliases = rawAliases ? rawAliases.split(',').filter(Boolean) : [];
        const aliasNorms = aliases.map((a) => normalizeTagKey(a)).filter(Boolean);
        tags[rank] = { tag: canon, norm, rank, aliases, aliasNorms };
        if (norm && !exactMap.has(norm)) exactMap.set(norm, canon);
        for (const an of aliasNorms) {
            if (an && !aliasMap.has(an)) aliasMap.set(an, canon);
        }
    }

    _index = { tags: tags.filter(Boolean), exactMap, aliasMap };
    return _index;
}

export function getBuiltInDanbooruStats() {
    const idx = ensureIndex();
    return {
        totalTags: idx.tags.length,
        exactKeys: idx.exactMap.size,
        aliasKeys: idx.aliasMap.size,
    };
}

/**
 * Deduplicate a comma-separated string or string array strictly by normalizeTagKey,
 * so "long hair" and "long_hair" NEVER double. Preserves first occurrence order.
 */
export function dedupeTagList(input, { useUnderscores = null } = {}) {
    const rawParts = Array.isArray(input)
        ? input.flatMap((x) => String(x ?? '').split(','))
        : String(input ?? '').split(',');
    const seen = new Set();
    const out = [];
    for (const part of rawParts) {
        const trimmed = String(part ?? '').trim();
        if (!trimmed) continue;
        const key = normalizeTagKey(trimmed);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        if (useUnderscores === true) out.push(formatTagForDisplay(trimmed, true));
        else if (useUnderscores === false) out.push(formatTagForDisplay(trimmed, false));
        else out.push(trimmed);
    }
    return out;
}

export function dedupePromptCsv(input, opts = {}) {
    return dedupeTagList(input, opts).join(', ');
}

/**
 * Extract normalized keys for all comma-separated tokens in a field EXCEPT the active one.
 */
export function collectExistingTagKeys(text = '', activeToken = '') {
    const activeNorm = normalizeTagKey(activeToken);
    const out = new Set();
    const parts = String(text ?? '').split(',');
    let skippedActive = false;
    for (const part of parts) {
        const k = normalizeTagKey(part);
        if (!k) continue;
        if (!skippedActive && activeNorm && k === activeNorm) {
            skippedActive = true;
            continue;
        }
        out.add(k);
    }
    return out;
}

/**
 * Fast popularity-ranked search across the built-in curated Danbooru tag database.
 * Priority: exact > prefix > alias-exact > alias-prefix > word-boundary substring.
 */
export function searchBuiltInDanbooruTags(query, {
    limit = 8,
    excludeKeys = null,
    useUnderscores = false,
} = {}) {
    const qNorm = normalizeTagKey(query);
    if (!qNorm || qNorm.length < 1) return [];
    const maxResults = Math.max(1, Math.min(40, Number(limit) || 8));
    const excl = excludeKeys instanceof Set ? excludeKeys : (Array.isArray(excludeKeys) ? new Set(excludeKeys.map(normalizeTagKey)) : new Set());
    const { tags } = ensureIndex();

    const buckets = [[], [], [], [], []]; // exact, prefix, aliasExact, aliasPrefix, wordBoundary
    const seen = new Set();

    for (let i = 0; i < tags.length; i += 1) {
        const entry = tags[i];
        if (!entry || excl.has(entry.norm) || seen.has(entry.norm)) continue;

        let bucket = -1;
        let matchedAlias = '';

        if (entry.norm === qNorm) {
            bucket = 0;
        } else if (entry.norm.startsWith(qNorm)) {
            bucket = 1;
        } else if (entry.aliasNorms.length > 0) {
            for (let a = 0; a < entry.aliasNorms.length; a += 1) {
                const an = entry.aliasNorms[a];
                if (an === qNorm) {
                    bucket = 2;
                    matchedAlias = entry.aliases[a];
                    break;
                }
                if (an.startsWith(qNorm) && bucket < 0) {
                    bucket = 3;
                    matchedAlias = entry.aliases[a];
                }
            }
        }
        if (bucket < 0 && qNorm.length >= 2) {
            const idx = entry.norm.indexOf(`_${qNorm}`);
            if (idx >= 0) bucket = 4;
            else if (qNorm.length >= 3 && entry.norm.includes(qNorm)) bucket = 4;
        }

        if (bucket >= 0) {
            seen.add(entry.norm);
            buckets[bucket].push({
                tag: entry.tag,
                display: formatTagForDisplay(entry.tag, useUnderscores),
                norm: entry.norm,
                rank: entry.rank,
                source: 'builtin',
                matchType: bucket === 0 ? 'exact' : bucket === 1 ? 'prefix' : bucket === 2 ? 'alias' : bucket === 3 ? 'alias_prefix' : 'substring',
                alias: matchedAlias || '',
            });
            // Early exit when exact + prefix already fill generously
            if (buckets[0].length + buckets[1].length >= maxResults * 4 && bucket <= 1 && qNorm.length >= 3) {
                // keep scanning a bit more only if exact isn't full
            }
        }
    }

    const out = [];
    for (let b = 0; b < buckets.length && out.length < maxResults; b += 1) {
        for (let j = 0; j < buckets[b].length && out.length < maxResults; j += 1) {
            out.push(buckets[b][j]);
        }
    }
    return out;
}

function isSingleEditDistance(a, b) {
    if (a === b) return false;
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    if (la === lb) {
        let diffs = 0;
        let firstDiff = -1;
        for (let i = 0; i < la; i += 1) {
            if (a[i] !== b[i]) {
                diffs += 1;
                if (firstDiff < 0) firstDiff = i;
                if (diffs > 2) return false;
            }
        }
        if (diffs === 1) return true;
        // adjacent transposition
        return diffs === 2 && a[firstDiff] === b[firstDiff + 1] && a[firstDiff + 1] === b[firstDiff];
    }
    const shorter = la < lb ? a : b;
    const longer = la < lb ? b : a;
    let i = 0;
    let j = 0;
    let skipped = false;
    while (i < shorter.length && j < longer.length) {
        if (shorter[i] === longer[j]) { i += 1; j += 1; continue; }
        if (skipped) return false;
        skipped = true;
        j += 1;
    }
    return true;
}

function sortedTokensKey(norm) {
    if (!norm.includes('_')) return norm;
    return norm.split('_').filter(Boolean).sort().join('_');
}

/**
 * Safe-snap a single Danbooru tag to its canonical built-in tag.
 * ONLY snaps on:
 *   1. Exact normalized match
 *   2. Known alias match (e.g. catgirl -> cat_girl / nekomimi)
 *   3. Exact word-order permutation (e.g. "hoodie oversized" -> "oversized_hoodie")
 *   4. Simple singular/plural toggle (e.g. "blush" / "freckle" -> "freckles")
 *   5. Single-edit typo correction for tags >= 5 chars (same first char)
 * NEVER drops color/lighting modifiers or replaces multi-word creative phrases with unrelated tags.
 */
export function canonicalizeBuiltInTag(rawTag, { useUnderscores = false } = {}) {
    const raw = String(rawTag ?? '').trim();
    if (!raw) return { tag: '', norm: '', changed: false, source: 'unchanged', matchType: 'empty' };
    const norm = normalizeTagKey(raw);
    if (!norm) return { tag: raw, norm: '', changed: false, source: 'unchanged', matchType: 'none' };

    // Preserve weighted syntax like (blush:1.2) verbatim without snapping
    if (/[():]/.test(raw) && /\d/.test(raw)) {
        return { tag: raw, norm, changed: false, source: 'unchanged', matchType: 'weighted' };
    }

    const { exactMap, aliasMap, tags } = ensureIndex();

    // 1. Exact canonical match
    if (exactMap.has(norm)) {
        const canon = exactMap.get(norm);
        const formatted = formatTagForDisplay(canon, useUnderscores);
        return { tag: formatted, norm: normalizeTagKey(canon), changed: formatted !== raw, source: 'builtin', matchType: 'exact' };
    }

    // 2. Known alias match
    if (aliasMap.has(norm)) {
        const canon = aliasMap.get(norm);
        const formatted = formatTagForDisplay(canon, useUnderscores);
        return { tag: formatted, norm: normalizeTagKey(canon), changed: true, source: 'builtin', matchType: 'alias' };
    }

    // 3. Singular / plural exact match
    if (norm.length >= 4) {
        const variants = norm.endsWith('s')
            ? [norm.slice(0, -1), norm.endsWith('es') ? norm.slice(0, -2) : '']
            : [`${norm}s`, `${norm}es`];
        for (const v of variants) {
            if (v && exactMap.has(v)) {
                const canon = exactMap.get(v);
                const formatted = formatTagForDisplay(canon, useUnderscores);
                return { tag: formatted, norm: normalizeTagKey(canon), changed: true, source: 'builtin', matchType: 'plural' };
            }
        }
    }

    // 4. Exact word-order permutation (multi-word tags only, 2-4 tokens)
    const tokenParts = norm.split('_').filter(Boolean);
    if (tokenParts.length >= 2 && tokenParts.length <= 4) {
        const targetKey = sortedTokensKey(norm);
        for (let i = 0; i < tags.length; i += 1) {
            const entry = tags[i];
            if (!entry || !entry.norm.includes('_')) continue;
            if (entry.norm.length !== norm.length) continue;
            if (sortedTokensKey(entry.norm) === targetKey) {
                const formatted = formatTagForDisplay(entry.tag, useUnderscores);
                return { tag: formatted, norm: entry.norm, changed: true, source: 'builtin', matchType: 'reorder' };
            }
        }
    }

    // 5. Single-edit typo correction (conservative: >= 5 chars, matching first char, top 8000 tags)
    if (norm.length >= 5 && !/[^a-z_]/.test(norm)) {
        const firstCh = norm[0];
        const scanCap = Math.min(tags.length, 8000);
        for (let i = 0; i < scanCap; i += 1) {
            const entry = tags[i];
            if (!entry || entry.norm[0] !== firstCh) continue;
            if (Math.abs(entry.norm.length - norm.length) > 1) continue;
            if (isSingleEditDistance(norm, entry.norm)) {
                const formatted = formatTagForDisplay(entry.tag, useUnderscores);
                return { tag: formatted, norm: entry.norm, changed: true, source: 'builtin', matchType: 'correction' };
            }
        }
    }

    return { tag: formatTagForDisplay(raw, useUnderscores), norm, changed: false, source: 'unchanged', matchType: 'none' };
}
