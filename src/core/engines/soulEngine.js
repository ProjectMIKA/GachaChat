// ✨ GACHACHAT PER-CHARACTER SOUL ENGINE, LOREBOOK & SILLYTAVERN CARD PARSER ✨
// Zero baked-in Mika soul — every character owns their own Soul Gem constellation,
// memories, lorebook, journal, core appearance, bond, growth traits, and M.E.O.W. schedule.
import { matchLorebookEntries, normalizeLoreCategory } from './lorebookEngine.js';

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
        alternate_greetings: Array.isArray(overrides.alternate_greetings)
            ? overrides.alternate_greetings.map((g) => (typeof g === 'string' ? g : (g?.text || ''))).map((s) => String(s).trim()).filter(Boolean)
            : [],
        greetingTitles: Array.isArray(overrides.greetingTitles)
            ? overrides.greetingTitles.map((t) => String(t || '').trim())
            : [],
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
        growthTraits: Array.isArray(overrides.growthTraits)
            ? overrides.growthTraits.map((t) => String(t || '').trim()).filter(Boolean).slice(0, 6)
            : [],
        bond: (overrides.bond && typeof overrides.bond === 'object' && !Array.isArray(overrides.bond))
            ? {
                dynamic: String(overrides.bond.dynamic || '').trim(),
                trustTone: String(overrides.bond.trustTone || '').trim(),
                nicknames: String(overrides.bond.nicknames || '').trim(),
                sharedRituals: String(overrides.bond.sharedRituals || '').trim(),
                currentBeat: String(overrides.bond.currentBeat || '').trim(),
            }
            : { dynamic: '', trustTone: '', nicknames: '', sharedRituals: '', currentBeat: '' },
        meowRoutine: overrides.meowRoutine || null,
        meowClosetOverride: String(overrides.meowClosetOverride || ''),
        liveLocation: overrides.liveLocation || null,
        laylaCharacterId: String(overrides.laylaCharacterId || '').trim(),
        laylaCardName: String(overrides.laylaCardName || '').trim(),
        laylaLinkedAt: Number(overrides.laylaLinkedAt) || 0,
        laylaMemoriesHydratedAt: Number(overrides.laylaMemoriesHydratedAt) || 0,
        laylaSyncIgnored: Boolean(overrides.laylaSyncIgnored),
        laylaSyncUnlinked: Boolean(overrides.laylaSyncUnlinked),
        createdAt: Number(overrides.createdAt) || Date.now(),
        updatedAt: Number(overrides.updatedAt) || Date.now(),
    };
}

export function buildSoulGraph({
    character,
    memories = [],
    journal = [],
    lorebook = [],
    soulFiles = [],
    dimEchoes = [],
    castSparks = [],
    allCharacters = [],
    recentRecalledIds = [],
} = {}) {
    const c = character || createBlankCharacter({ name: 'Unbound' });
    const memEntries = Array.isArray(memories) ? memories : [];
    const journalEntries = Array.isArray(journal) ? journal : [];
    const loreEntries = Array.isArray(lorebook) ? lorebook : [];
    const echoEntries = Array.isArray(dimEchoes) ? dimEchoes : [];
    const sparkEntries = Array.isArray(castSparks) ? castSparks : [];
    const recalledSet = new Set(Array.isArray(recentRecalledIds) ? recentRecalledIds : []);
    const files = Array.isArray(soulFiles) ? soulFiles : [];
    const growthTraits = Array.isArray(c.growthTraits) ? c.growthTraits.filter(Boolean) : [];
    const bond = (c.bond && typeof c.bond === 'object')
        ? c.bond
        : { dynamic: '', trustTone: '', nicknames: '', sharedRituals: '', currentBeat: '' };

    const CX = 500;
    const CY = 360;
    const PILLAR_R = 195;

    const toXY = (deg, radius) => {
        const rad = (deg * Math.PI) / 180;
        return {
            x: Math.round((CX + Math.cos(rad) * radius) * 10) / 10,
            y: Math.round((CY + Math.sin(rad) * radius) * 10) / 10,
        };
    };

    const heartEntry = journalEntries.find((j) => /heart\s*page/i.test(String(j?.title || j?.id || '')));
    const heartPageText = heartEntry ? String(heartEntry.text || heartEntry.content || '') : '';

    const rawPillars = [
        {
            id: 'identity',
            label: 'IDENTITY',
            angle: -90,
            color: c.soulColor || '#00FF41',
            summary: c.subtitle || c.personality?.slice(0, 140) || 'Core persona & appearance',
            items: [
                { id: 'id_bio', kind: 'identity', title: 'Bio / Description', content: c.description || '(No description yet)' },
                { id: 'id_pers', kind: 'identity', title: 'Personality', content: c.personality || '(No personality notes yet)' },
                { id: 'id_look', kind: 'identity', title: 'Core Appearance', content: c.coreAppearance || '(No appearance lock tags yet)' },
                { id: 'id_traits', kind: 'growth_traits', title: `Growth Traits (${growthTraits.length}/6)`, content: growthTraits.length > 0 ? growthTraits.join(' · ') : '(Earned naturally through rare milestones)' },
                ...files.filter((f) => /soul|boot/i.test(f.name || '')).map((f) => ({
                    id: `file_${f.name}`,
                    kind: 'soul_file',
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
                { id: 'ht_page', kind: 'heart_page', title: 'Heart Page', content: heartPageText || '(Tap to write or reflect her Heart Page — UID 000)' },
                { id: 'ht_scen', kind: 'heart', title: 'Scenario', content: c.scenario || '(Open hangout scenario)' },
                { id: 'ht_first', kind: 'heart', title: 'Greeting', content: c.first_mes || '(No greeting set)' },
                { id: 'ht_sys', kind: 'heart', title: 'System Prompt', content: c.system_prompt || '(Default character prompt)' },
                ...files.filter((f) => /heart/i.test(f.name || '')).map((f) => ({
                    id: `file_${f.name}`,
                    kind: 'soul_file',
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
            summary: `${journalEntries.length} chronicle entry(s)${echoEntries.length > 0 ? ` · ${echoEntries.length} echo(es)` : ''}`,
            items: journalEntries.map((j, idx) => ({
                id: j.id || `jrnl_${idx}`,
                kind: 'journal',
                rawId: j.id || `jrnl_${idx}`,
                title: j.title || j.date || `Entry ${idx + 1}`,
                content: j.text || j.content || '',
                tags: Array.isArray(j.tags) ? j.tags : (typeof j.tags === 'string' && j.tags.trim() ? j.tags.split(',').map((s) => s.trim()).filter(Boolean) : []),
                source: j.source || '',
                recalled: recalledSet.has(j.id),
                createdAt: j.createdAt || j.ts || 0,
            })),
        },
        {
            id: 'memories',
            label: 'MEMORIES',
            angle: 90,
            color: '#00E5FF',
            summary: (() => {
                const archivedCount = memEntries.filter((m) => m && m.archived).length;
                if (archivedCount > 0) {
                    return `${memEntries.length - archivedCount} live · ${archivedCount} archived`;
                }
                return `${memEntries.length} long-term memory(s)`;
            })(),
            // Live memories first so the visible orbit shards (first 14 items) are always live.
            items: [
                ...memEntries.filter((m) => !m.archived),
                ...memEntries.filter((m) => m.archived),
            ].map((m) => ({
                id: m.id,
                kind: 'memory',
                rawId: m.id,
                title: (m.pinned ? '★ ' : '') + String(m.text || m.fact || '').slice(0, 38),
                content: m.text || m.fact || '',
                keywords: Array.isArray(m.keywords) ? m.keywords : [],
                pinned: Boolean(m.pinned),
                createdAt: m.createdAt || 0,
                archived: Boolean(m.archived),
                archivedAt: Number(m.archivedAt) || 0,
            })),
        },
        {
            id: 'lore',
            label: 'LORE',
            angle: 150,
            color: '#B533FF',
            summary: `${loreEntries.length} lore entry(s)${sparkEntries.length > 0 ? ` · ${sparkEntries.length} spark(s)` : ''}`,
            items: loreEntries.map((l) => {
                const cat = normalizeLoreCategory(l.category);
                const linkedId = String(l.npcProfile?.linkedCharacterId || '').trim();
                const linkedChar = linkedId && Array.isArray(allCharacters)
                    ? allCharacters.find((x) => x && (x.id === linkedId || x.canonicalId === linkedId))
                    : null;
                return {
                    id: l.id,
                    kind: 'lore',
                    category: cat,
                    rawId: l.id,
                    title: l.name || (Array.isArray(l.keys) ? l.keys.join(', ') : 'Lore'),
                    content: l.content || '',
                    keys: Array.isArray(l.keys) ? l.keys : [],
                    secondaryKeys: Array.isArray(l.secondaryKeys) ? l.secondaryKeys : [],
                    keywords: Array.isArray(l.keys) ? l.keys : [],
                    sticky: l.sticky,
                    cooldown: l.cooldown,
                    constant: Boolean(l.constant),
                    enabled: l.enabled !== false,
                    linkedCharacterId: linkedId,
                    linkedCharacterName: linkedChar?.name || '',
                    npcProfile: l.npcProfile || null,
                    locationProfile: l.locationProfile || null,
                    episodeMeta: l.episodeMeta || null,
                    recalled: recalledSet.has(l.id),
                };
            }),
        },
        {
            id: 'bond',
            label: 'BOND',
            angle: 210,
            color: '#39FF14',
            summary: bond.dynamic || 'Qualitative relationship & shared context',
            items: [
                {
                    id: 'bd_card',
                    kind: 'bond_card',
                    title: 'Relationship Bond',
                    content: [
                        bond.dynamic ? `Dynamic: ${bond.dynamic}` : '',
                        bond.trustTone ? `Trust: ${bond.trustTone}` : '',
                        bond.nicknames ? `Nicknames: ${bond.nicknames}` : '',
                        bond.sharedRituals ? `Rituals: ${bond.sharedRituals}` : '',
                        bond.currentBeat ? `Current Beat: ${bond.currentBeat}` : '',
                    ].filter(Boolean).join('\n') || '(No qualitative Bond written yet — click BOND to shape it)',
                },
                { id: 'bd_mood', kind: 'bond', title: `Current Mood: ${c.mood || 'CALM'}`, content: 'Display-only passive mood indicator. Never gates prompts or consent.' },
                ...files.filter((f) => /user/i.test(f.name || '')).map((f) => ({
                    id: `file_${f.name}`,
                    kind: 'soul_file',
                    title: f.name,
                    content: String(f.content || ''),
                    readonly: true,
                })),
            ],
        },
    ];

    const pillars = [];
    const nodes = [];
    const edges = [];

    for (const p of rawPillars) {
        const pos = toXY(p.angle, PILLAR_R);
        const pillarObj = {
            id: p.id,
            label: p.label,
            angle: p.angle,
            x: pos.x,
            y: pos.y,
            color: p.color,
            summary: p.summary,
            count: p.items.length,
            items: p.items,
        };
        pillars.push(pillarObj);
        edges.push({ id: `e_center_${p.id}`, from: 'soul_gem', to: p.id, kind: 'pillar' });

        // Fan out individual sub-module shards around each pillar's radial arc (up to 14 visible shards per pillar)
        const visibleItems = p.items.slice(0, 14);
        const n = visibleItems.length;
        const arcSpan = Math.min(54, Math.max(0, (n - 1) * 10));
        visibleItems.forEach((item, idx) => {
            const offsetDeg = n === 1 ? 0 : (-arcSpan / 2) + (arcSpan * idx) / (n - 1);
            const ringTier = n > 6 ? (idx % 2 === 0 ? 298 : 352) : (n > 3 ? (idx % 2 === 0 ? 296 : 334) : 302);
            const sPos = toXY(p.angle + offsetDeg, ringTier);
            const shardId = `shard_${p.id}_${item.id || idx}`;
            const rawTitle = String(item.title || 'Shard').trim();
            const shortLabel = rawTitle.length > 20 ? `${rawTitle.slice(0, 18)}…` : rawTitle;
            nodes.push({
                id: shardId,
                pillarId: p.id,
                kind: item.kind || p.id,
                rawId: item.rawId || item.id,
                label: shortLabel,
                title: rawTitle,
                content: String(item.content || ''),
                keywords: Array.isArray(item.keywords) ? item.keywords : (Array.isArray(item.keys) ? item.keys : []),
                tags: Array.isArray(item.tags) ? item.tags : [],
                pinned: Boolean(item.pinned),
                archived: Boolean(item.archived),
                readonly: Boolean(item.readonly),
                category: item.category || '',
                linkedCharacterId: item.linkedCharacterId || '',
                recalled: Boolean(item.recalled),
                createdAt: item.createdAt || 0,
                x: sPos.x,
                y: sPos.y,
                color: p.color,
            });
            edges.push({ id: `e_${p.id}_${shardId}`, from: p.id, to: shardId, kind: 'shard' });
        });
    }

    // Build associative keyword resonance edges between memories, lore, and journal shards
    const kwCandidates = nodes.filter((n) => n.kind === 'memory' || n.kind === 'lore' || n.kind === 'journal');
    const seenPairs = new Set();
    let resCount = 0;
    for (let i = 0; i < kwCandidates.length && resCount < 24; i += 1) {
        const a = kwCandidates[i];
        const aTerms = new Set(
            [...a.keywords, ...a.tags]
                .map((k) => String(k || '').trim().toLowerCase())
                .filter((k) => k.length >= 3),
        );
        if (aTerms.size === 0) continue;
        for (let j = i + 1; j < kwCandidates.length && resCount < 24; j += 1) {
            const b = kwCandidates[j];
            if (a.pillarId === b.pillarId) continue;
            const hay = `${b.title} ${b.content} ${b.keywords.join(' ')} ${b.tags.join(' ')}`.toLowerCase();
            let hit = '';
            for (const term of aTerms) {
                if (hay.includes(term)) { hit = term; break; }
            }
            if (hit) {
                const pairKey = `${a.id}|${b.id}`;
                if (!seenPairs.has(pairKey)) {
                    seenPairs.add(pairKey);
                    edges.push({ id: `e_res_${i}_${j}`, from: a.id, to: b.id, kind: 'resonance', keyword: hit });
                    resCount += 1;
                }
            }
        }
    }

    return {
        characterId: c.id,
        name: c.name,
        subtitle: c.subtitle || '',
        mood: c.mood || 'CALM',
        soulColor: c.soulColor || '#00FF41',
        soulAccent: c.soulAccent || '#FFD54F',
        center: {
            id: 'soul_gem',
            x: CX,
            y: CY,
            name: c.name,
            subtitle: c.subtitle || '',
            mood: c.mood || 'CALM',
            heartPage: heartPageText,
            soulColor: c.soulColor || '#00FF41',
            soulAccent: c.soulAccent || '#FFD54F',
        },
        counts: {
            memories: memEntries.length,
            journal: journalEntries.length,
            lore: loreEntries.length,
            dimEchoes: echoEntries.length,
            castSparks: sparkEntries.length,
        },
        pillars,
        nodes,
        edges,
        dimEchoes: echoEntries,
        castSparks: sparkEntries,
    };
}

export function matchLorebook(entries = [], recentText = '', scanDepthChars = 2400) {
    const haystack = String(recentText || '').slice(-scanDepthChars);
    if (!haystack) return [];
    const res = matchLorebookEntries(entries, [haystack], {
        maxEntries: 6,
        maxChars: 2400,
        enableRecursion: false,
    });
    return res.matched;
}

const MEMORY_STOPWORDS = new Set([
    'that', 'this', 'with', 'from', 'your', 'have', 'been', 'were', 'what', 'when',
    'where', 'which', 'their', 'about', 'would', 'could', 'should', 'there', 'here',
    'just', 'like', 'know', 'into', 'more', 'some', 'them', 'then', 'than', 'very',
    'also', 'only', 'even', 'back', 'over', 'they', 'will', 'want', 'going', 'doing',
    'really', 'still', 'well', 'much', 'good', 'make', 'made', 'tell', 'told', 'mika',
    'master', 'today', 'tonight', 'night', 'yeah', 'okay', 'sure', 'said', 'talked',
    'asked', 'look', 'looking', 'looks', 'looked', 'right', 'left', 'around', 'little',
    'something', 'anything', 'everything', 'nothing', 'because', 'before', 'after',
    'first', 'last', 'next', 'take', 'took', 'give', 'gave', 'come', 'came', 'keep',
    'kept', 'feel', 'felt', 'feels', 'hand', 'hands', 'head', 'eyes', 'face', 'smile',
    'smiles', 'smirk', 'grin', 'laugh', 'chuckle', 'sigh', 'whisper', 'voice', 'words',
    'thing', 'things', 'time', 'times', 'moment', 'place', 'start', 'started', 'stop',
    'turn', 'turned', 'pull', 'pulled', 'push', 'hold', 'held', 'again', 'already',
    'always', 'never', 'every', 'other', 'another', 'being', 'having', 'think', 'thought',
    'knew', 'wanted', 'need', 'needed', 'seem', 'seems', 'almost', 'enough', 'pretty',
    'quite', 'whole', 'part', 'kind', 'sort', 'actually', 'literally', 'honestly',
    'maybe', 'probably', 'definitely', 'please', 'thanks', 'sorry', 'nope', 'wait',
    'these', 'those', 'while', 'until', 'since', 'though', 'through', 'across',
    'against', 'between', 'without', 'within', 'under', 'above', 'below', 'down',
    'away', 'along', 'onto', 'someone', 'anyone', 'everyone', 'folder', 'archive',
    'session', 'work', 'working', 'worked', 'read', 'wrote', 'write', 'found', 'find',
    'open', 'close', 'closed', 'check', 'checked', 'line', 'lines', 'note', 'notes',
    'dont', 'cant', 'wont', 'didnt', 'doesnt', 'isnt', 'arent', 'wasnt', 'werent',
    'youre', 'theyre', 'thats', 'whats', 'theres', 'heres', 'lets', 'gonna', 'wanna',
    'gotta', 'hehe', 'nyaa', 'nyan', 'purr', 'prrr', 'mmhm', 'hmmm',
]);

function tokenizeMemoryText(text) {
    const words = String(text || '').toLowerCase().match(/[a-z0-9_-]{3,}/g) || [];
    const out = new Set();
    for (const w of words) {
        if (!MEMORY_STOPWORDS.has(w)) out.add(w);
    }
    return out;
}

export function normalizeMemoryCompareKey(text) {
    const s = String(text ?? '').trim();
    if (!s) return '';
    const monologueMatch = s.match(/»([\s\S]*?)«/);
    const core = monologueMatch ? monologueMatch[1] : s.replace(/^\s*\[[^\]]+\]\s*/g, '').replace(/\([^)]*\)/g, ' ');
    return core
        .toLowerCase()
        .replace(/<[^>]+>/g, ' ')
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export const DEFAULT_MEMORY_COOLDOWN_MS = 10 * 60 * 1000;
export const DEFAULT_MEMORY_SIMILARITY_THRESHOLD = 0.45;
export const RESURRECT_RELEVANCE = 6.0;
export const HABIT_RECALL_THRESHOLD = 5;
export const FADE_TAG = '[FADE: dim recollection]';
export const REMEMBERED_TAG = '[REMEMBERED]';
const DAY_MS = 24 * 60 * 60 * 1000;

export function createMemoryCooldownTracker(defaultCooldownMs = DEFAULT_MEMORY_COOLDOWN_MS) {
    const store = new Map(); // targetKey -> Map<normKey, timestamp>

    const pruneBucket = (bucket, nowMs, cooldownMs) => {
        for (const [key, ts] of bucket.entries()) {
            if ((nowMs - ts) >= cooldownMs) bucket.delete(key);
        }
    };

    return {
        isTimedOut(targetKey, text, nowMs = Date.now(), cooldownMs = defaultCooldownMs) {
            if (!targetKey || !text) return false;
            const bucket = store.get(targetKey);
            if (!bucket) return false;
            const normKey = normalizeMemoryCompareKey(text);
            if (!normKey) return false;
            const last = bucket.get(normKey);
            if (!last) return false;
            if ((nowMs - last) < cooldownMs) return true;
            bucket.delete(normKey);
            return false;
        },
        recordInjection(targetKey, text, nowMs = Date.now()) {
            if (!targetKey || !text) return;
            const normKey = normalizeMemoryCompareKey(text);
            if (!normKey) return;
            if (!store.has(targetKey)) store.set(targetKey, new Map());
            store.get(targetKey).set(normKey, nowMs);
        },
        getActiveKeys(targetKey, nowMs = Date.now(), cooldownMs = defaultCooldownMs) {
            const out = new Set();
            if (!targetKey) return out;
            const bucket = store.get(targetKey);
            if (!bucket) return out;
            pruneBucket(bucket, nowMs, cooldownMs);
            for (const key of bucket.keys()) out.add(key);
            return out;
        },
        clear(targetKey) {
            if (targetKey) store.delete(targetKey);
            else store.clear();
        },
    };
}

function tokenJaccard(setA, setB) {
    if (!setA?.size || !setB?.size) return 0;
    let inter = 0;
    for (const tok of setA) {
        if (setB.has(tok)) inter += 1;
    }
    const union = setA.size + setB.size - inter;
    return union > 0 ? inter / union : 0;
}

export function recallMemories(memories = [], queryText = '', budget = 1, {
    excludeTexts = [],
    cooldownKeys = null,
    contextMemories = [],
    activeContextText = '',
    activeWindowStartTs = 0,
    minRelevance = 3.0,
    similarityThreshold = DEFAULT_MEMORY_SIMILARITY_THRESHOLD,
    includeScores = false,
    nowMs = Date.now(),
} = {}) {
    const cap = Math.max(0, Math.floor(Number(budget) || 0));
    const list = Array.isArray(memories) ? memories.filter(Boolean) : [];
    if (cap === 0 || list.length === 0) return [];

    const queryTokens = tokenizeMemoryText(queryText);
    if (queryTokens.size === 0) return [];

    const excludedExact = new Set(
        (Array.isArray(excludeTexts) ? excludeTexts : [])
            .map((t) => String(typeof t === 'string' ? t : (t?.text || t?.fact || '')).replace(/\s+/g, ' ').trim().toLowerCase())
            .filter(Boolean),
    );
    const excludedKeys = new Set(
        (Array.isArray(excludeTexts) ? excludeTexts : [])
            .map((t) => normalizeMemoryCompareKey(typeof t === 'string' ? t : (t?.text || t?.fact || '')))
            .filter(Boolean),
    );
    const cooldownKeyList = cooldownKeys
        ? [...cooldownKeys].map((k) => normalizeMemoryCompareKey(k) || String(k || '').trim().toLowerCase()).filter(Boolean)
        : [];
    const cooldownTokenSets = cooldownKeyList.map((ck) => tokenizeMemoryText(ck)).filter((s) => s.size >= 2);
    const isInCooldown = (rawText, factTokens = null) => {
        if (cooldownKeyList.length === 0) return false;
        const key = normalizeMemoryCompareKey(rawText);
        if (!key) return false;
        if (cooldownKeyList.some((ck) => {
            if (ck === key) return true;
            if (ck.length > 12 && key.length > 12) return ck.includes(key) || key.includes(ck);
            return false;
        })) return true;
        if (factTokens && factTokens.size >= 2 && cooldownTokenSets.length > 0) {
            return cooldownTokenSets.some((cts) => tokenJaccard(factTokens, cts) >= similarityThreshold);
        }
        return false;
    };

    const contextMemKeys = (Array.isArray(contextMemories) ? contextMemories : [])
        .map((m) => normalizeMemoryCompareKey(typeof m === 'string' ? m : (m?.text || m?.fact || '')))
        .filter(Boolean);
    const isAlreadyInContextMemories = (rawText) => {
        if (contextMemKeys.length === 0) return false;
        const key = normalizeMemoryCompareKey(rawText);
        if (!key) return false;
        return contextMemKeys.some((ck) => {
            if (ck === key) return true;
            if (ck.length > 12 && key.length > 12) {
                return ck.includes(key) || key.includes(ck);
            }
            return false;
        });
    };
    const contextTokens = activeContextText ? tokenizeMemoryText(activeContextText) : new Set();
    const winStartTs = Number(activeWindowStartTs) || 0;

    const docCount = list.length;
    const dfMap = new Map();
    const prepared = list.map((m) => {
        const kwSet = new Set();
        for (const kw of Array.isArray(m.keywords) ? m.keywords : []) {
            for (const tok of tokenizeMemoryText(kw)) kwSet.add(tok);
            const low = String(kw || '').trim().toLowerCase();
            if (low && !MEMORY_STOPWORDS.has(low)) kwSet.add(low);
        }
        const factTokens = tokenizeMemoryText(m.text || m.fact || '');
        const seen = new Set([...kwSet, ...factTokens]);
        for (const tok of seen) dfMap.set(tok, (dfMap.get(tok) || 0) + 1);
        return { m, kwSet, factTokens };
    });

    const idfScaleOf = (tok) => {
        if (docCount <= 2) return 1.0;
        const df = dfMap.get(tok) || 1;
        const idf = 1 + Math.log((docCount + 1) / (df + 1));
        return Math.min(1.5, Math.max(0.85, idf / 1.4));
    };

    const scored = [];
    for (const { m, kwSet, factTokens } of prepared) {
        const rawText = String(m.text || m.fact || '').replace(/\s+/g, ' ').trim();
        const ts = Number(m.timestamp || m.createdAt || 0);

        // Unconditional active-context & 10-minute cooldown suppression (no relevance override!)
        if (winStartTs > 0 && ts > 0 && ts >= winStartTs) continue;
        if (isInCooldown(rawText, factTokens)) continue;
        if (isAlreadyInContextMemories(rawText)) continue;
        if (contextTokens.size > 0 && factTokens.size >= 4) {
            let overlap = 0;
            for (const tok of factTokens) {
                if (contextTokens.has(tok)) overlap += 1;
            }
            if (overlap / factTokens.size >= 0.60) continue;
        }

        let relevanceScore = 0;
        for (const qt of queryTokens) {
            const scale = idfScaleOf(qt);
            if (kwSet.has(qt)) relevanceScore += 3.0 * scale;
            else if (factTokens.has(qt)) relevanceScore += 1.5 * scale;
        }
        if (m.archived) {
            if (relevanceScore < RESURRECT_RELEVANCE) continue;
        } else if (relevanceScore < minRelevance) {
            continue;
        }
        const normText = rawText.toLowerCase();
        const normKey = normalizeMemoryCompareKey(rawText);
        if ((excludedExact.has(normText) || (normKey && excludedKeys.has(normKey))) && relevanceScore < 6.0) continue;

        // Weighted like Den graceful fade: importance scales half-life, decay anchors on last recall.
        const anchorTs = Number(m.lastRecalledAt) > 0 ? Number(m.lastRecalledAt) : ts;
        const ageDays = anchorTs > 0 ? Math.max(0, (nowMs - anchorTs) / DAY_MS) : 30;
        const imp = Math.max(1, Math.min(5, Number(m.importance) || 3));
        const halfLifeDays = 7 * 2 ** (imp - 1);
        const recencyBoost = 1 / (1 + ageDays / halfLifeDays);
        const pinBoost = m.pinned ? 0.8 : 0;
        const habitBoost = (Number(m.recallCount) || 0) >= HABIT_RECALL_THRESHOLD ? 0.5 : 0;
        const resurrected = Boolean(m.archived);
        const faded = !resurrected && !m.pinned && ageDays > halfLifeDays * 2;
        scored.push({ m, factTokens, score: relevanceScore + pinBoost + recencyBoost + habitBoost, relevanceScore, faded, resurrected });
    }

    scored.sort((a, b) => b.score - a.score);

    // Greedy similarity filter: prevent near-identical memories from stacking when budget > 1.
    const picked = [];
    for (const cand of scored) {
        if (picked.length >= cap) break;
        const tooSimilar = picked.some((p) => (
            cand.factTokens.size >= 2 && p.factTokens.size >= 2
            && tokenJaccard(cand.factTokens, p.factTokens) >= similarityThreshold
        ));
        if (tooSimilar) continue;
        picked.push(cand);
    }

    if (includeScores) {
        return picked.map((x) => ({
            item: x.m,
            score: x.score,
            relevanceScore: x.relevanceScore,
            faded: x.faded,
            resurrected: x.resurrected,
        }));
    }
    return picked.map((x) => x.m);
}

export function deduplicateMemories(memories = []) {
    const byKey = new Map();
    const kept = [];
    let removed = 0;
    for (const m of Array.isArray(memories) ? memories : []) {
        const rawText = String(m?.fact || m?.text || '').trim();
        const key = normalizeMemoryCompareKey(rawText) || rawText.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!key) { kept.push(m); continue; }
        const existingIdx = byKey.get(key);
        if (existingIdx !== undefined) {
            const prev = kept[existingIdx];
            const prevText = String(prev?.fact || prev?.text || '').trim();
            const prevCanon = /^\([^)]+\)\s*»[\s\S]+«$/.test(prevText);
            const curCanon = /^\([^)]+\)\s*»[\s\S]+«$/.test(rawText);
            const bestText = (!prevCanon && curCanon) ? rawText : (rawText.length > prevText.length && prevCanon === curCanon ? rawText : prevText);
            const mergedKw = [...new Set([...(Array.isArray(prev?.keywords) ? prev.keywords : []), ...(Array.isArray(m?.keywords) ? m.keywords : [])])];
            const pinned = Boolean(prev?.pinned || m?.pinned);
            const recallCount = Math.max(Number(prev?.recallCount) || 0, Number(m?.recallCount) || 0);
            const prevStrataTs = Math.max(Number(prev?.strataUpdatedAt) || 0, Number(prev?.archivedAt) || 0);
            const rawStrataTs = Math.max(Number(m?.strataUpdatedAt) || 0, Number(m?.archivedAt) || 0);
            let archived;
            let archivedAt;
            let strataUpdatedAt;
            if (pinned) {
                archived = false;
                archivedAt = 0;
                strataUpdatedAt = Math.max(prevStrataTs, rawStrataTs);
            } else if (rawStrataTs > prevStrataTs) {
                archived = Boolean(m?.archived);
                archivedAt = archived ? (Number(m?.archivedAt) || rawStrataTs) : 0;
                strataUpdatedAt = rawStrataTs;
            } else if (prevStrataTs > rawStrataTs) {
                archived = Boolean(prev?.archived);
                archivedAt = archived ? (Number(prev?.archivedAt) || prevStrataTs) : 0;
                strataUpdatedAt = prevStrataTs;
            } else {
                archived = Boolean(prev?.archived || m?.archived);
                archivedAt = archived ? Math.max(Number(prev?.archivedAt) || 0, Number(m?.archivedAt) || 0) : 0;
                strataUpdatedAt = Math.max(prevStrataTs, rawStrataTs);
            }
            kept[existingIdx] = {
                ...prev,
                text: bestText,
                fact: bestText,
                keywords: mergedKw,
                pinned,
                importance: Math.max(Number(prev?.importance) || 1, Number(m?.importance) || 1),
                recallCount,
                lastRecalledAt: Math.max(Number(prev?.lastRecalledAt) || 0, Number(m?.lastRecalledAt) || 0),
                archived,
                archivedAt,
                strataUpdatedAt,
                laylaId: prev?.laylaId || m?.laylaId || null,
            };
            removed += 1;
            continue;
        }
        byKey.set(key, kept.length);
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
        alternate_greetings: Array.isArray(data.alternate_greetings) ? data.alternate_greetings.map((g) => String(g || '').trim()).filter(Boolean) : [],
        system_prompt: data.system_prompt || '',
        post_history_instructions: data.post_history_instructions || '',
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    });
    return { character, lorebook };
}
