// ✨ GACHACHAT MEMORY HYGIENE — Manual Confirm-Gated Duplicate Purge (Layla SDK 8.0.x) ✨
// Finds duplicate host LTM memories and deletes ONLY the newer duplicates (oldest kept).

export function findDuplicateMemories(memories, normalizeFn) {
    const list = Array.isArray(memories) ? memories.filter((m) => m && Number.isFinite(Number(m.id))) : [];
    const normalize = typeof normalizeFn === 'function'
        ? normalizeFn
        : (text) => String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const byNorm = new Map();
    for (const m of list) {
        const text = String(m?.rawText || m?.summary || m?.fact || m?.text || '');
        const key = normalize(text);
        if (!key) continue;
        if (!byNorm.has(key)) byNorm.set(key, []);
        byNorm.get(key).push(m);
    }
    const groups = [];
    const duplicateIds = [];
    for (const [key, items] of byNorm) {
        if (items.length < 2) continue;
        const sorted = [...items].sort((a, b) => ((Number(a.timestamp) || 0) - (Number(b.timestamp) || 0)) || (Number(a.id) - Number(b.id)));
        const [keep, ...duplicates] = sorted;
        groups.push({ key, keep, duplicates });
        for (const d of duplicates) duplicateIds.push(Number(d.id));
    }
    return { groups, duplicateIds, duplicateCount: duplicateIds.length };
}

export async function scanDuplicateMemories(client, characterIds, normalizeFn) {
    if (!client?.memories || typeof client.memories.list !== 'function') {
        return { ok: false, scanned: 0, groups: [], duplicateIds: [], duplicateCount: 0, error: 'unsupported' };
    }
    let scanned = 0;
    const groups = [];
    const duplicateIds = [];
    try {
        for (const cid of Array.isArray(characterIds) ? characterIds : []) {
            if (!cid) continue;
            const memories = [];
            try {
                let offset = 0;
                for (let page = 0; page < 10; page += 1) {
                    const chunk = await client.memories.list(cid, offset, 500);
                    const list = Array.isArray(chunk) ? chunk : [];
                    memories.push(...list);
                    if (list.length < 500) break;
                    offset += 500;
                }
            } catch {
                continue;
            }
            scanned += memories.length;
            const res = findDuplicateMemories(memories, normalizeFn);
            groups.push(...res.groups);
            duplicateIds.push(...res.duplicateIds);
        }
        return { ok: true, scanned, groups, duplicateIds, duplicateCount: duplicateIds.length };
    } catch (err) {
        return { ok: false, scanned, groups: [], duplicateIds: [], duplicateCount: 0, error: String(err?.message || err || 'error') };
    }
}

export async function purgeDuplicateMemories(client, ids) {
    const list = [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter((n) => Number.isFinite(n) && n > 0))];
    if (!client?.memories || typeof client.memories.delete !== 'function') {
        return { ok: false, deleted: 0, ids: [], error: 'unsupported' };
    }
    if (list.length === 0) return { ok: true, deleted: 0, ids: [] };
    try {
        const deleted = await client.memories.delete(list);
        const deletedIds = Array.isArray(deleted) ? deleted.map(Number).filter(Number.isFinite) : list;
        return { ok: true, deleted: deletedIds.length, ids: deletedIds };
    } catch (err) {
        return { ok: false, deleted: 0, ids: [], error: String(err?.message || err || 'error') };
    }
}
