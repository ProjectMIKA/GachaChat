// ✨ LAYERED LAYLA TAG DATABASE ADAPTER (USER CSV PRIORITY + BUILT-IN FALLBACK) ✨
// Pure ESM (zero DOM, zero node:*). Wraps @layla-network/sdk image_gen_tag_* APIs
// read-only & fail-closed, layering user-uploaded CSV tags FIRST ahead of our built-in
// curated Danbooru tag DB with strict normalized deduplication (zero doubled tags).

import {
    normalizeTagKey,
    formatTagForDisplay,
    dedupeTagList,
    collectExistingTagKeys,
    searchBuiltInDanbooruTags,
    canonicalizeBuiltInTag,
} from './danbooruTagDb.js';

const LRU_MAX_ENTRIES = 1000;
const DEFAULT_BATCH_TIMEOUT_MS = 150;
const MIN_FUZZY_TOKEN_JACCARD = 0.78;

const _suggestCache = new Map();

function lruGet(key) {
    if (!_suggestCache.has(key)) return undefined;
    const val = _suggestCache.get(key);
    _suggestCache.delete(key);
    _suggestCache.set(key, val);
    return val;
}

function lruSet(key, val) {
    if (_suggestCache.has(key)) _suggestCache.delete(key);
    _suggestCache.set(key, val);
    while (_suggestCache.size > LRU_MAX_ENTRIES) {
        const firstKey = _suggestCache.keys().next().value;
        _suggestCache.delete(firstKey);
    }
}

export function clearLaylaTagCache() {
    _suggestCache.clear();
}

function tokenJaccard(aNorm, bNorm) {
    const aSet = new Set(String(aNorm || '').split('_').filter(Boolean));
    const bSet = new Set(String(bNorm || '').split('_').filter(Boolean));
    if (aSet.size === 0 || bSet.size === 0) return 0;
    let inter = 0;
    for (const t of aSet) {
        if (bSet.has(t)) inter += 1;
    }
    const union = aSet.size + bSet.size - inter;
    return union > 0 ? inter / union : 0;
}

function withTimeout(promise, timeoutMs) {
    let timer = null;
    return Promise.race([
        promise.finally(() => { if (timer) clearTimeout(timer); }),
        new Promise((resolve) => {
            timer = setTimeout(() => resolve(null), Math.max(20, timeoutMs));
        }),
    ]);
}

export async function listLaylaTagDictionaries(laylaClient) {
    const fn = laylaClient?.images?.getTagDictionaries;
    if (typeof fn !== 'function') return [];
    try {
        const res = await withTimeout(fn.call(laylaClient.images), 1500);
        if (!res) return [];
        const rawList = Array.isArray(res)
            ? res
            : (Array.isArray(res.dictionaries) ? res.dictionaries : (Array.isArray(res.filenames) ? res.filenames : []));
        return rawList
            .map((item) => (typeof item === 'string' ? item : String(item?.filename || item?.name || '')))
            .map((s) => s.trim())
            .filter(Boolean);
    } catch {
        return [];
    }
}

async function fetchLaylaSuggestions(laylaClient, dictionary, query, limit = 8, timeoutMs = DEFAULT_BATCH_TIMEOUT_MS) {
    const fn = laylaClient?.images?.suggestTags;
    const dict = String(dictionary || '').trim();
    const q = String(query || '').trim();
    if (typeof fn !== 'function' || !dict || !q) return [];
    const cacheKey = `${dict}::${normalizeTagKey(q)}::${limit}`;
    const cached = lruGet(cacheKey);
    if (cached !== undefined) return cached;
    try {
        const res = await withTimeout(fn.call(laylaClient.images, dict, q, { limit }), timeoutMs);
        const list = Array.isArray(res) ? res : [];
        lruSet(cacheKey, list);
        return list;
    } catch {
        return [];
    }
}

/**
 * Unified tag autocomplete query.
 * USER PRIORITY LAW: if useLaylaTagDb && laylaDictionary, Layla user CSV tags ALWAYS
 * appear FIRST, and built-in Danbooru tags fill remaining slots without duplicates.
 * Any tag already present in existingText is excluded automatically.
 */
export async function queryUnifiedTagSuggestions({
    query = '',
    laylaClient = null,
    useLaylaTagDb = false,
    laylaDictionary = '',
    existingText = '',
    limit = 8,
    useUnderscores = false,
} = {}) {
    const qClean = String(query ?? '').trim();
    if (!qClean) return [];
    const maxResults = Math.max(1, Math.min(20, Number(limit) || 8));
    const excludeKeys = collectExistingTagKeys(existingText, qClean);
    const seen = new Set();
    const out = [];

    // 1. User's Layla CSV tags FIRST (highest priority)
    if (useLaylaTagDb && laylaDictionary && typeof laylaClient?.images?.suggestTags === 'function') {
        const laylaHits = await fetchLaylaSuggestions(laylaClient, laylaDictionary, qClean, maxResults, 220);
        for (const hit of laylaHits) {
            const rawTag = String(hit?.replacement_tag || hit?.primary_text || '').trim();
            if (!rawTag) continue;
            const norm = normalizeTagKey(rawTag);
            if (!norm || seen.has(norm) || excludeKeys.has(norm)) continue;
            seen.add(norm);
            out.push({
                tag: rawTag,
                display: formatTagForDisplay(rawTag, useUnderscores),
                norm,
                source: 'layla',
                matchType: String(hit?.match_type || 'fuzzy'),
                alias: hit?.secondary_text ? String(hit.secondary_text) : '',
                postCount: Number(hit?.post_count) || 0,
            });
            if (out.length >= maxResults) return out;
        }
    }

    // 2. Built-in curated Danbooru tags fill remaining slots (zero duplicates)
    const remaining = maxResults - out.length;
    if (remaining > 0) {
        const mergedExclude = new Set([...excludeKeys, ...seen]);
        const builtInHits = searchBuiltInDanbooruTags(qClean, {
            limit: remaining,
            excludeKeys: mergedExclude,
            useUnderscores,
        });
        for (const hit of builtInHits) {
            if (seen.has(hit.norm)) continue;
            seen.add(hit.norm);
            out.push(hit);
            if (out.length >= maxResults) break;
        }
    }

    return out;
}

/**
 * Post-OOB Danbooru Tag Canonicalizer ("Tag Snapper").
 * - Auto-bypasses pure FLUX natural-language prose (`promptingStyle === 'flux'`).
 * - In `hybrid_perchance`, callers pass ONLY the trailing Danbooru tag list, NEVER prose.
 * - Checks user's Layla CSV first (when enabled), then built-in curated Danbooru DB.
 * - Deduplicates strictly by normalizeTagKey so snapped aliases never produce doubles.
 */
export async function canonicalizePromptTagList({
    tags = [],
    promptingStyle = 'danbooru',
    enabled = false,
    laylaClient = null,
    useLaylaTagDb = false,
    laylaDictionary = '',
    useUnderscores = false,
    batchTimeoutMs = DEFAULT_BATCH_TIMEOUT_MS,
} = {}) {
    const rawList = Array.isArray(tags)
        ? tags.flatMap((t) => String(t ?? '').split(','))
        : String(tags ?? '').split(',');
    const trimmed = rawList.map((t) => t.trim()).filter(Boolean);

    // Pure FLUX prose MUST bypass Danbooru canonicalization.
    if (!enabled || promptingStyle === 'flux') {
        const deduped = dedupeTagList(trimmed);
        return { tags: deduped, text: deduped.join(', '), replacements: [], bypassed: promptingStyle === 'flux' };
    }

    const canQueryLayla = Boolean(
        useLaylaTagDb
        && laylaDictionary
        && typeof laylaClient?.images?.suggestTags === 'function'
    );
    const deadline = Date.now() + Math.max(40, batchTimeoutMs);
    const replacements = [];
    const snapped = [];

    for (const raw of trimmed) {
        const norm = normalizeTagKey(raw);
        if (!norm || (/[():]/.test(raw) && /\d/.test(raw))) {
            snapped.push(raw);
            continue;
        }

        let matched = null;

        // 1. Layla user CSV priority
        if (canQueryLayla && Date.now() < deadline) {
            const left = Math.max(25, deadline - Date.now());
            const hits = await fetchLaylaSuggestions(laylaClient, laylaDictionary, raw, 3, left);
            for (const h of hits) {
                const candidate = String(h?.replacement_tag || '').trim();
                const candNorm = normalizeTagKey(candidate);
                if (!candidate || !candNorm) continue;
                const mt = String(h?.match_type || '');
                const accept = candNorm === norm
                    || mt === 'alias'
                    || mt === 'correction'
                    || tokenJaccard(norm, candNorm) >= MIN_FUZZY_TOKEN_JACCARD;
                if (accept) {
                    const display = formatTagForDisplay(candidate, useUnderscores);
                    matched = { tag: display, norm: candNorm, changed: candNorm !== norm || display !== raw, source: 'layla', matchType: mt || 'exact' };
                    break;
                }
            }
        }

        // 2. Built-in curated Danbooru fallback
        if (!matched) {
            matched = canonicalizeBuiltInTag(raw, { useUnderscores });
        }

        if (matched.changed && matched.norm !== norm) {
            replacements.push({ from: raw, to: matched.tag, source: matched.source, matchType: matched.matchType });
        }
        snapped.push(matched.tag);
    }

    // Final normalized deduplication so snapped synonyms never double up!
    const deduped = dedupeTagList(snapped);
    return {
        tags: deduped,
        text: deduped.join(', '),
        replacements,
        bypassed: false,
    };
}
