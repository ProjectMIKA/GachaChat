// ✨ GACHACHAT PER-CHARACTER SOUL ENGINE, LOREBOOK & SILLYTAVERN CARD PARSER ✨
// Zero baked-in Mika soul — every character owns their own Soul Gem constellation,
// memories, lorebook, journal, core appearance, and M.E.O.W. schedule.

export const SOUL_GEM_PALETTES = Object.freeze([
    { id: 'emerald', label: 'Emerald', color: '#00FF41', accent: '#FFD54F' },
    { id: 'cyan', label: 'Neon Cyan', color: '#00E5FF', accent: '#FF6EC7' },
    { id: 'pink', label: 'Sakura', color: '#FF4FD8', accent: '#FFD54F' },
    { id: 'amber', label: 'Amber', color: '#FFB000', accent: '#FF6A00' },
    { id: 'violet', label: 'Amethyst', color: '#B533FF', accent: '#00E5FF' },
    { id: 'ice', label: 'Glacier', color: '#38BDF8', accent: '#818CF8' },
]);

export function createBlankCharacter(overrides = {}) {
    const id = overrides.id || `char_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    return {
        id,
        name: String(overrides.name || 'New Character').trim(),
        subtitle: String(overrides.subtitle || '').trim(),
        description: String(overrides.description || '').trim(),
        personality: String(overrides.personality || '').trim(),
        scenario: String(overrides.scenario || '').trim(),
        first_mes: String(overrides.first_mes || '').trim(),
        system_prompt: String(overrides.system_prompt || '').trim(),
        post_history_instructions: String(overrides.post_history_instructions || '').trim(),
        coreAppearance: String(overrides.coreAppearance || '').trim(),
        defaultOutfits: Array.isArray(overrides.defaultOutfits) ? overrides.defaultOutfits : [],
        avatarDataUrl: String(overrides.avatarDataUrl || ''),
        soulColor: overrides.soulColor || SOUL_GEM_PALETTES[0].color,
        soulAccent: overrides.soulAccent || SOUL_GEM_PALETTES[0].accent,
        tags: Array.isArray(overrides.tags) ? overrides.tags : [],
        favorite: Boolean(overrides.favorite),
        mood: String(overrides.mood || 'CALM').toUpperCase(),
        meowRoutine: overrides.meowRoutine || null,
        meowClosetOverride: String(overrides.meowClosetOverride || ''),
        liveLocation: overrides.liveLocation || null,
        createdAt: Number(overrides.createdAt) || Date.now(),
        updatedAt: Number(overrides.updatedAt) || Date.now(),
    };
}

export function buildSoulGraph({ character, memories = [], journal = [], lorebook = [], soulFiles = [] } = {}) {
    const c = character || createBlankCharacter({ name: 'Unbound' });
    const memEntries = Array.isArray(memories) ? memories : [];
    const journalEntries = Array.isArray(journal) ? journal : [];
    const loreEntries = Array.isArray(lorebook) ? lorebook : [];
    const files = Array.isArray(soulFiles) ? soulFiles : [];

    const pillars = [
        {
            id: 'identity',
            label: 'IDENTITY',
            angle: -90,
            color: c.soulColor || '#00FF41',
            summary: c.subtitle || c.personality?.slice(0, 140) || 'Core persona & appearance',
            items: [
                { id: 'id_bio', title: 'Bio / Description', content: c.description || '(No description yet)' },
                { id: 'id_pers', title: 'Personality', content: c.personality || '(No personality notes yet)' },
                { id: 'id_look', title: 'Core Appearance', content: c.coreAppearance || '(No appearance lock tags yet)' },
                ...files.filter((f) => /soul|boot/i.test(f.name || '')).map((f) => ({
                    id: `file_${f.name}`,
                    title: f.name,
                    content: String(f.content || ''),
                    readonly: true,
                })),
            ],
        },
        {
            id: 'heart',
            label: 'HEART',
            angle: -30,
            color: '#FF6EC7',
            summary: 'Voice, scenario & emotional core',
            items: [
                { id: 'ht_scen', title: 'Scenario', content: c.scenario || '(Open hangout scenario)' },
                { id: 'ht_first', title: 'Greeting', content: c.first_mes || '(No greeting set)' },
                { id: 'ht_sys', title: 'System Prompt', content: c.system_prompt || '(Default character prompt)' },
                ...files.filter((f) => /heart/i.test(f.name || '')).map((f) => ({
                    id: `file_${f.name}`,
                    title: f.name,
                    content: String(f.content || ''),
                    readonly: true,
                })),
            ],
        },
        {
            id: 'journal',
            label: 'JOURNAL',
            angle: 30,
            color: c.soulAccent || '#FFD54F',
            summary: `${journalEntries.length} chronicle entry(s)`,
            items: journalEntries.map((j, idx) => ({
                id: j.id || `jrnl_${idx}`,
                title: j.title || j.date || `Entry ${idx + 1}`,
                content: j.text || j.content || '',
                createdAt: j.createdAt || 0,
            })),
        },
        {
            id: 'memories',
            label: 'MEMORIES',
            angle: 90,
            color: '#00E5FF',
            summary: `${memEntries.length} long-term memory(s)`,
            items: memEntries.map((m) => ({
                id: m.id,
                title: (m.pinned ? '★ ' : '') + String(m.text || '').slice(0, 38),
                content: m.text || '',
                keywords: m.keywords || [],
                pinned: Boolean(m.pinned),
                createdAt: m.createdAt || 0,
            })),
        },
        {
            id: 'lore',
            label: 'LORE',
            angle: 150,
            color: '#B533FF',
            summary: `${loreEntries.length} lorebook trigger(s)`,
            items: loreEntries.map((l) => ({
                id: l.id,
                title: l.name || (Array.isArray(l.keys) ? l.keys.join(', ') : 'Lore'),
                content: l.content || '',
                keys: l.keys || [],
                enabled: l.enabled !== false,
            })),
        },
        {
            id: 'bond',
            label: 'BOND',
            angle: 210,
            color: '#39FF14',
            summary: 'Shared context & user profile',
            items: [
                { id: 'bd_mood', title: `Current Mood: ${c.mood || 'CALM'}`, content: 'Display-only passive mood indicator. Never gates prompts or consent.' },
                ...files.filter((f) => /user/i.test(f.name || '')).map((f) => ({
                    id: `file_${f.name}`,
                    title: f.name,
                    content: String(f.content || ''),
                    readonly: true,
                })),
            ],
        },
    ];

    return {
        characterId: c.id,
        name: c.name,
        subtitle: c.subtitle || '',
        mood: c.mood || 'CALM',
        soulColor: c.soulColor || '#00FF41',
        soulAccent: c.soulAccent || '#FFD54F',
        counts: {
            memories: memEntries.length,
            journal: journalEntries.length,
            lore: loreEntries.length,
        },
        pillars,
    };
}

export function matchLorebook(entries = [], recentText = '', scanDepthChars = 2400) {
    const haystack = String(recentText || '').slice(-scanDepthChars).toLowerCase();
    if (!haystack) return [];
    const hits = [];
    for (const entry of Array.isArray(entries) ? entries : []) {
        if (!entry || entry.enabled === false) continue;
        const keys = Array.isArray(entry.keys) ? entry.keys : [];
        if (entry.constant || keys.some((k) => k && haystack.includes(String(k).toLowerCase()))) {
            hits.push(entry);
        }
    }
    return hits.slice(0, 6);
}

export function recallMemories(memories = [], queryText = '', budget = 6) {
    const q = String(queryText || '').toLowerCase();
    const list = Array.isArray(memories) ? memories : [];
    const pinned = list.filter((m) => m?.pinned);
    const scored = list
        .filter((m) => m && !m.pinned)
        .map((m) => {
            const kws = Array.isArray(m.keywords) ? m.keywords : [];
            let score = 0;
            for (const kw of kws) {
                if (kw && q.includes(String(kw).toLowerCase())) score += 2;
            }
            const words = String(m.text || '').toLowerCase().split(/\s+/).filter((w) => w.length > 4);
            for (const w of words.slice(0, 12)) {
                if (q.includes(w)) score += 0.5;
            }
            return { m, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.m);
    return [...pinned, ...scored].slice(0, Math.max(1, budget));
}

export function deduplicateMemories(memories = []) {
    const seen = new Set();
    const kept = [];
    let removed = 0;
    for (const m of Array.isArray(memories) ? memories : []) {
        const key = String(m?.text || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 140);
        if (!key) continue;
        if (seen.has(key)) {
            removed += 1;
            continue;
        }
        seen.add(key);
        kept.push(m);
    }
    return { kept, removed };
}

function decodeBase64Utf8(b64) {
    if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}

/**
 * Pure browser/Node SillyTavern V2/V3 PNG (`tEXt` chara/ccv3) & JSON card parser.
 */
export function parseSillyTavernCardBytes(bytes, fileName = 'card') {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const isPng = u8.length > 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47;
    let jsonText = '';
    if (isPng) {
        const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        let offset = 8;
        const td = new TextDecoder('latin1');
        while (offset + 8 <= u8.length) {
            const len = view.getUint32(offset, false);
            const type = td.decode(u8.subarray(offset + 4, offset + 8));
            const dataStart = offset + 8;
            const dataEnd = dataStart + len;
            if (dataEnd > u8.length) break;
            if (type === 'tEXt') {
                const chunkData = u8.subarray(dataStart, dataEnd);
                const sep = chunkData.indexOf(0);
                if (sep > 0) {
                    const key = td.decode(chunkData.subarray(0, sep)).toLowerCase();
                    if (key === 'chara' || key === 'ccv3') {
                        const val = td.decode(chunkData.subarray(sep + 1));
                        jsonText = decodeBase64Utf8(val);
                        if (key === 'ccv3') break;
                    }
                }
            }
            offset = dataEnd + 4;
        }
    } else {
        jsonText = new TextDecoder('utf-8').decode(u8);
    }
    if (!jsonText) throw new Error(`No character card metadata found in ${fileName}`);
    const parsed = JSON.parse(jsonText);
    const data = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    const rawLore = Array.isArray(data?.character_book?.entries) ? data.character_book.entries : [];
    const lorebook = rawLore.map((e, i) => ({
        id: `lore_${i}_${Date.now().toString(36)}`,
        name: String(e.comment || e.name || (e.keys || [])[0] || `Lore ${i + 1}`),
        keys: Array.isArray(e.keys) ? e.keys.map(String) : [],
        content: String(e.content || ''),
        enabled: e.enabled !== false,
        constant: Boolean(e.constant),
    }));
    const character = createBlankCharacter({
        name: data.name || fileName.replace(/\.(png|json)$/i, ''),
        subtitle: data.creator_notes ? String(data.creator_notes).slice(0, 80) : '',
        description: data.description || '',
        personality: data.personality || '',
        scenario: data.scenario || '',
        first_mes: data.first_mes || '',
        system_prompt: data.system_prompt || '',
        post_history_instructions: data.post_history_instructions || '',
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    });
    return { character, lorebook };
}
