// ✨ SHARED SOUL GROWTH ENGINE — Personal Journal · Dim Echoes · Growth Traits · Bond ✨
// Pure ESM (zero DOM, zero node:*, zero host imports). Unifies Den & GachaSwipe
// judge-first milestone grading (importance 1-5) and extends it to GachaChat with
// qualitative non-gamified Bond updates, growthTraits[], and Heart Page reflection.

export const SOUL_GROWTH_CADENCE = 10;
export const SOUL_GROWTH_COOLDOWN_TURNS = 8;
export const SOUL_EXPLICIT_COOLDOWN_TURNS = 3;
export const SOUL_INK_THRESHOLD = 4;
export const DIM_ECHO_PROMOTION_HITS = 2;
export const MAX_DIM_ECHOES = 12;
export const MAX_GROWTH_TRAITS = 6;

export const PERSONAL_JOURNAL_PROMPT_RULE = 'SOUL_JOURNAL: You keep a personal Soul Journal for rare moments that truly shift you (vows, confessions, realizations, turning points). Most days pass uninked; never overuse it.';

export const MILESTONE_CUE_RE = /\b(?:promise(?:\s+me)?|never\s+forget|from\s+now\s+on|officially?|new\s+rule|protocol|inside\s+joke|call\s+me|love\s+you|i\s+trust\s+you|thank\s+you\s+for|breakthrough|milestone|forever|our\s+spot|secret\s+name|journal)\b/i;

const JOURNAL_INK_TAG_RE = /<journal_ink>([\s\S]*?)<\/journal_ink>/gi;

const DIM_ECHO_STOPWORDS = new Set([
    'that', 'this', 'with', 'from', 'just', 'like', 'about', 'were', 'been', 'have',
    'they', 'them', 'really', 'master', 'mika', 'tonight', 'today', 'would', 'could',
    'there', 'their', 'these', 'those', 'because', 'while', 'after', 'before', 'again',
]);

function stripThink(raw = '') {
    return String(raw || '')
        .replace(/<(?:think|thought|reasoning)\b[^>]*>[\s\S]*?<\/(?:think|thought|reasoning)\s*>/gi, '')
        .trim();
}

function cleanShort(raw, maxLen = 200) {
    return String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function extractEchoKeywords(text) {
    const words = String(text ?? '').toLowerCase().match(/[a-z0-9_-]{4,}/g) || [];
    const out = [];
    for (const w of words) {
        if (DIM_ECHO_STOPWORDS.has(w) || out.includes(w)) continue;
        out.push(w);
        if (out.length >= 6) break;
    }
    return out;
}

export function extractJournalInkIntent(raw = '') {
    const src = String(raw || '');
    let intentText = '';
    const cleanText = src.replace(JOURNAL_INK_TAG_RE, (_m, inner) => {
        if (inner && String(inner).trim()) intentText = cleanShort(inner, 280);
        return '';
    }).trim();
    return { cleanText, intentText };
}

export function shouldEvaluateSoulGrowth(messages = [], {
    cadence = SOUL_GROWTH_CADENCE,
    cooldownTurns = SOUL_GROWTH_COOLDOWN_TURNS,
    minAssistantMessages = 4,
    explicitIntent = false,
} = {}) {
    const msgs = Array.isArray(messages) ? messages : [];
    const assistantIndices = [];
    let lastSoulUpdateIdx = -1;
    for (let i = 0; i < msgs.length; i += 1) {
        const r = String(msgs[i]?.role || '').toLowerCase();
        if (r === 'assistant' || r === 'mika' || r === 'model') {
            assistantIndices.push(i);
            if (msgs[i]?.soulUpdate) lastSoulUpdateIdx = assistantIndices.length - 1;
        }
    }
    const assistantCount = assistantIndices.length;
    if (assistantCount < minAssistantMessages && !explicitIntent) {
        return { shouldRun: false, reason: 'too_early' };
    }
    const activeCooldown = explicitIntent ? SOUL_EXPLICIT_COOLDOWN_TURNS : cooldownTurns;
    if (lastSoulUpdateIdx >= 0 && (assistantCount - 1 - lastSoulUpdateIdx) < activeCooldown) {
        return { shouldRun: false, reason: 'cooldown' };
    }
    if (explicitIntent) return { shouldRun: true, reason: 'explicit_intent' };
    if (cadence > 0 && assistantCount % cadence === 0) return { shouldRun: true, reason: 'cadence' };
    const tail = msgs.slice(-2).map((m) => String(m?.text || m?.content || '')).join('\n');
    if (MILESTONE_CUE_RE.test(tail)) return { shouldRun: true, reason: 'milestone_cue' };
    return { shouldRun: false, reason: 'idle' };
}

export function buildSoulGrowthPrompt({
    character = null,
    userName = 'Master',
    recentExcerpt = '',
    heartPage = '',
    existingJournalTail = [],
    existingLoreNames = [],
    bond = null,
    intentHint = '',
    locationHint = '',
} = {}) {
    const charName = String(character?.name || 'Companion').trim();
    const systemPrompt = [
        `[SIDE-CHANNEL SOUL LEDGER — invisible to ${charName}, NOT part of the chat]`,
        `You curate ${charName}'s personal Soul Journal, earned growth traits, Lorebook canon, and qualitative Bond with ${userName}.`,
        'BLINK PHILOSOPHY: Most conversations earn NOTHING. FIRST rate significance 1-5:',
        '  1-2 = ordinary chatter. 3 = Dim Echo (sweet/recurring, NOT yet permanent ink).',
        '  4-5 = GENUINE milestone (vow, emotional shift, confession, vulnerability, turning point).',
        'RATING LAW: if importance < 4, you MUST return "should_update": false (3-rated entries park in Dim Echoes).',
        'PERSONAL JOURNAL VOICE: journal_entry MUST be reflective 1st-person prose expressing WHY it mattered emotionally — NEVER a dry event recap.',
        'BOND UPDATE: only include bond_update if the relationship dynamic, trust tone, nicknames, shared rituals, or current beat genuinely shifted.',
        'Do NOT duplicate Existing Journal or Existing Lorebook.',
        'Reply STRICTLY with valid JSON only (no markdown fences):',
        '{"importance":1|2|3|4|5,"should_update":true|false,"journal_entry":{"content":"1-2 reflective 1st-person sentences","reason":"why it matters","tags":"Personal, Milestone"}|null,"lore_entry":{"category":"canon|npc|location","name":"Short Title","keys":["kw1","kw2"],"content":"Concise 1-2 sentence fact/rule/place"}|null,"growth_note":{"trait":"1-3 word nuance","rationale":"short evidence"}|null,"bond_update":{"dynamic":"","trustTone":"","nicknames":"","sharedRituals":"","currentBeat":""}|null}',
    ].join('\n');

    const parts = [
        `CHARACTER: ${charName} | USER: ${userName}`,
        locationHint ? `SCENE LOCATION: ${cleanShort(locationHint, 64)}` : '',
        heartPage ? `HEART PAGE: ${cleanShort(heartPage, 280)}` : '',
        bond?.dynamic ? `CURRENT BOND: ${cleanShort(bond.dynamic, 140)}${bond.trustTone ? ` (${cleanShort(bond.trustTone, 80)})` : ''}` : '',
        intentHint ? `CHARACTER JOURNAL INTENT HINT: ${cleanShort(intentHint, 220)}` : '',
        Array.isArray(existingJournalTail) && existingJournalTail.length > 0
            ? `EXISTING RECENT JOURNAL:\n${existingJournalTail.slice(-5).map((l) => `- ${cleanShort(l, 140)}`).join('\n')}`
            : '',
        Array.isArray(existingLoreNames) && existingLoreNames.length > 0
            ? `EXISTING LOREBOOK TITLES: ${existingLoreNames.slice(0, 24).join(', ')}`
            : '',
        `RECENT EXCHANGE:\n${String(recentExcerpt || '').slice(-2600)}`,
    ].filter(Boolean);

    return { systemPrompt, prompt: parts.join('\n\n') };
}

function extractEchoCandidate(obj) {
    let text = '';
    let keys = [];
    if (obj.journal_entry && typeof obj.journal_entry === 'object') {
        text = cleanShort(obj.journal_entry.content, 280);
    } else if (obj.lore_entry && typeof obj.lore_entry === 'object') {
        text = cleanShort(obj.lore_entry.content, 280);
        const rawKeys = Array.isArray(obj.lore_entry.keys) ? obj.lore_entry.keys : [];
        keys = rawKeys.map((k) => cleanShort(k, 32).toLowerCase()).filter((k) => k.length >= 3);
    } else if (obj.growth_note && typeof obj.growth_note === 'object') {
        text = cleanShort(obj.growth_note.rationale || obj.growth_note.trait, 280);
    }
    if (text.length < 12) return null;
    if (keys.length === 0) keys = extractEchoKeywords(text);
    return { text, keys: keys.slice(0, 6) };
}

export function parseSoulGrowthResponse(raw) {
    const cleaned = stripThink(raw)
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first === -1 || last <= first) return null;
    let obj = null;
    try { obj = JSON.parse(cleaned.slice(first, last + 1)); } catch { return null; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

    const imp = Number(obj.importance);
    if (!Number.isInteger(imp) || imp < 1 || imp > 5) return null;

    if (obj.should_update !== true || imp < SOUL_INK_THRESHOLD) {
        const dimEcho = imp === 3 ? extractEchoCandidate(obj) : null;
        return { shouldUpdate: false, importance: imp, dimEcho, journalEntry: null, loreEntry: null, growthNote: null, bondUpdate: null };
    }

    let journalEntry = null;
    if (obj.journal_entry && typeof obj.journal_entry === 'object') {
        const content = cleanShort(obj.journal_entry.content, 420);
        if (content.length >= 12) {
            journalEntry = {
                content,
                reason: cleanShort(obj.journal_entry.reason || 'A meaningful turning point.', 180),
                tags: cleanShort(obj.journal_entry.tags || 'Personal, Milestone', 80),
                ts: Date.now(),
            };
        }
    }

    let loreEntry = null;
    if (obj.lore_entry && typeof obj.lore_entry === 'object') {
        const name = cleanShort(obj.lore_entry.name, 60);
        const content = cleanShort(obj.lore_entry.content, 420);
        const keysRaw = Array.isArray(obj.lore_entry.keys)
            ? obj.lore_entry.keys
            : (typeof obj.lore_entry.keys === 'string' ? obj.lore_entry.keys.split(',') : []);
        const keys = [...new Set(keysRaw.map((k) => cleanShort(k, 32)).filter((k) => k.length >= 2))].slice(0, 6);
        const catRaw = String(obj.lore_entry.category || 'canon').trim().toLowerCase();
        const category = ['canon', 'npc', 'location'].includes(catRaw) ? catRaw : 'canon';
        if (name.length >= 2 && content.length >= 10 && keys.length >= 1) {
            loreEntry = { category, name, keys, content };
        }
    }

    let growthNote = null;
    if (obj.growth_note && typeof obj.growth_note === 'object') {
        const trait = cleanShort(obj.growth_note.trait, 36);
        const rationale = cleanShort(obj.growth_note.rationale, 180);
        if (trait.length >= 2 && rationale.length >= 6) {
            growthNote = { trait, rationale };
        }
    }

    let bondUpdate = null;
    if (obj.bond_update && typeof obj.bond_update === 'object' && !Array.isArray(obj.bond_update)) {
        const bu = {};
        for (const field of ['dynamic', 'trustTone', 'nicknames', 'sharedRituals', 'currentBeat']) {
            const val = cleanShort(obj.bond_update[field], 160);
            if (val) bu[field] = val;
        }
        if (Object.keys(bu).length > 0) bondUpdate = bu;
    }

    if (!journalEntry && !loreEntry && !growthNote && !bondUpdate) {
        return { shouldUpdate: false, importance: imp, dimEcho: null, journalEntry: null, loreEntry: null, growthNote: null, bondUpdate: null };
    }
    return { shouldUpdate: true, importance: imp, dimEcho: null, journalEntry, loreEntry, growthNote, bondUpdate };
}

export function mergeDimEcho(echoesInput, candidate, {
    nowMs = Date.now(),
    maxEchoes = MAX_DIM_ECHOES,
    promoteHits = DIM_ECHO_PROMOTION_HITS,
} = {}) {
    const echoes = (Array.isArray(echoesInput) ? echoesInput : []).map((e) => ({ ...e }));
    const text = cleanShort(candidate?.text, 280);
    if (text.length < 12) return { echoes, promoted: null };
    const keys = Array.isArray(candidate?.keys) && candidate.keys.length > 0
        ? candidate.keys.map((k) => cleanShort(k, 32).toLowerCase()).filter(Boolean)
        : extractEchoKeywords(text);
    const keySet = new Set(keys);

    const matchIdx = echoes.findIndex((e) => {
        if (String(e.text || '').toLowerCase() === text.toLowerCase()) return true;
        const shared = (Array.isArray(e.keys) ? e.keys : []).filter((k) => keySet.has(String(k).toLowerCase()));
        return shared.length >= 2;
    });

    if (matchIdx >= 0) {
        const prev = echoes[matchIdx];
        const nextHits = (Number(prev.hits) || 1) + 1;
        if (nextHits >= promoteHits) {
            echoes.splice(matchIdx, 1);
            return {
                echoes,
                promoted: {
                    content: cleanShort(prev.text || text, 420),
                    reason: 'Graduated from repeated Dim Echoes',
                    tags: 'Personal, Echo Graduated',
                    ts: nowMs,
                },
            };
        }
        echoes[matchIdx] = { ...prev, hits: nextHits, lastSeenAt: nowMs };
        return { echoes, promoted: null };
    }

    echoes.push({
        id: `echo_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        text,
        keys: keys.slice(0, 6),
        hits: 1,
        ts: nowMs,
        lastSeenAt: nowMs,
    });
    echoes.sort((a, b) => (Number(b.lastSeenAt || b.ts) || 0) - (Number(a.lastSeenAt || a.ts) || 0));
    return { echoes: echoes.slice(0, Math.max(1, maxEchoes)), promoted: null };
}

export function buildHeartRefreshPrompt({
    character = null,
    userName = 'Master',
    recentJournal = [],
    bond = null,
    growthTraits = [],
} = {}) {
    const charName = String(character?.name || 'Companion').trim();
    const systemPrompt = [
        `[HEART PAGE REFLECTION — invisible to ${charName}]`,
        `Write ${charName}'s updated Heart Page (UID 000): a concise 2-3 sentence 1st-person emotional thesis of who she is right now with ${userName}, grounded in her recent Journal turning points, earned growth traits, and Bond.`,
        'Keep it warm, specific, and under 380 characters. Output ONLY the plain 2-3 sentence paragraph (no JSON, no markdown, no tags).',
    ].join('\n');
    const prompt = [
        `CHARACTER: ${charName} | USER: ${userName}`,
        growthTraits.length > 0 ? `GROWTH TRAITS: ${growthTraits.join(', ')}` : '',
        bond?.dynamic ? `BOND: ${bond.dynamic}${bond.trustTone ? ` · ${bond.trustTone}` : ''}` : '',
        recentJournal.length > 0
            ? `RECENT JOURNAL:\n${recentJournal.slice(0, 6).map((j) => `- ${cleanShort(j?.content || j?.text || j, 180)}`).join('\n')}`
            : '',
    ].filter(Boolean).join('\n\n');
    return { systemPrompt, prompt };
}

export function parseHeartRefreshResponse(raw) {
    const cleaned = stripThink(raw)
        .replace(/^["'`]+|["'`]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (cleaned.length < 16) return '';
    return cleaned.slice(0, 420);
}

/**
 * Compact, byte-stable Message #0 anchors (KV prefix cache safe — only changes on rare milestones).
 */
export function formatStableSoulAnchors({
    character = null,
    heartPage = '',
    includeJournalRule = true,
} = {}) {
    const blocks = [];
    const hp = cleanShort(heartPage, 420);
    if (hp) blocks.push(`[HEART_PAGE]\n${hp}`);

    const traits = Array.isArray(character?.growthTraits)
        ? character.growthTraits.map((t) => cleanShort(t, 36)).filter(Boolean).slice(0, MAX_GROWTH_TRAITS)
        : [];
    if (traits.length > 0) {
        blocks.push(`[EARNED_GROWTH_TRAITS]\n${traits.join(', ')}`);
    }

    const bond = character?.bond && typeof character.bond === 'object' ? character.bond : null;
    if (bond) {
        const bondLines = [
            bond.dynamic ? `Dynamic: ${cleanShort(bond.dynamic, 140)}` : '',
            bond.trustTone ? `Trust: ${cleanShort(bond.trustTone, 120)}` : '',
            bond.nicknames ? `Nicknames: ${cleanShort(bond.nicknames, 120)}` : '',
            bond.sharedRituals ? `Rituals: ${cleanShort(bond.sharedRituals, 160)}` : '',
            bond.currentBeat ? `Current Beat: ${cleanShort(bond.currentBeat, 160)}` : '',
        ].filter(Boolean);
        if (bondLines.length > 0) {
            blocks.push(`[BOND]\n${bondLines.join('\n')}`);
        }
    }

    if (includeJournalRule) {
        blocks.push(PERSONAL_JOURNAL_PROMPT_RULE);
    }

    return blocks.join('\n\n');
}
