// ✨ GACHACHAT SOUL IDENTITY ENGINE — CORE APPEARANCE · SOUL GEM · M.E.O.W. · WARDROBE ✨
// One out-of-band LLM call extracts the character's image-lock identity from their card.
// Pure module (zero host imports): prompt builder + fail-closed parser.
// EXTRACTION ONLY — never rewrites bio / personality / greetings / first message.
// Fail-closed law: garbage reply → { ok: false } → the character stays exactly as it was.

import { SOUL_GEM_PALETTES } from './soulEngine.js';
import { parseMeowScheduleXml } from './meowEngine.js';
import { MOOD_KEYS } from './moodEngine.js';

export const IDENTITY_PROCESS_PHASES = Object.freeze([
    { id: 'reading', label: 'READING CARD PROFILE' },
    { id: 'extracting', label: 'EXTRACTING CORE APPEARANCE' },
    { id: 'soulgem', label: 'FORGING SOUL GEM' },
    { id: 'meow', label: 'COMPILING M.E.O.W. ROUTINE' },
    { id: 'wardrobe', label: 'SEEDING WARDROBE' },
    { id: 'injecting', label: 'INJECTING MATRIX' },
]);

export const IDENTITY_CORE_APPEARANCE_TAG_CAP = 12;
export const IDENTITY_CORE_APPEARANCE_CHAR_CAP = 340;

function stripThinkBlocks(raw = '') {
    return String(raw || '')
        .replace(/<(?:think|thought|reasoning)\b[^>]*>[\s\S]*?<\/(?:think|thought|reasoning)\s*>/gi, '')
        .trim();
}

// Balanced-brace rescue: walk the text and return the first parseable JSON object.
// Reasoning models sometimes wrap JSON in prose or fences — never fail over formatting noise alone.
export function rescueJsonObject(raw = '') {
    const text = String(raw || '');
    const tries = [];
    for (let i = 0; i < text.length; i += 1) {
        if (text[i] !== '{') continue;
        let depth = 0;
        let inString = false;
        let escaped = false;
        for (let j = i; j < text.length; j += 1) {
            const ch = text[j];
            if (inString) {
                if (escaped) escaped = false;
                else if (ch === '\\') escaped = true;
                else if (ch === '"') inString = false;
                continue;
            }
            if (ch === '"') { inString = true; continue; }
            if (ch === '{') depth += 1;
            else if (ch === '}') {
                depth -= 1;
                if (depth === 0) {
                    tries.push(text.slice(i, j + 1));
                    break;
                }
            }
        }
        if (tries.length >= 4) break; // bounded search — first few candidates only
    }
    for (const candidate of tries) {
        try {
            const parsed = JSON.parse(candidate);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
        } catch { /* try next candidate */ }
    }
    return null;
}

// Normalize an LLM tag string into a clean comma-separated image-lock list.
export function sanitizeCoreAppearanceTags(raw = '') {
    let s = String(raw || '');
    if (!s) return '';
    s = s.replace(/<core_appearance>/gi, '').replace(/<\/core_appearance>/gi, '');
    // Strip SD weight syntax: (tag:1.2), (tag), [tag], {tag}
    s = s.replace(/\(([^():]+):\s*[\d.]+\)/g, '$1').replace(/[()[\]{}]/g, '');
    s = s.replace(/_/g, ' ');
    const tags = s
        .split(/[,\n;|]+/)
        .map((t) => t.replace(/\s+/g, ' ').trim().toLowerCase())
        .map((t) => t.replace(/^(?:[-*\u2022]+|\d+[.)])\s*/, '').trim())
        .filter(Boolean)
        .filter((t, idx, arr) => arr.indexOf(t) === idx);
    let out = tags.slice(0, IDENTITY_CORE_APPEARANCE_TAG_CAP).join(', ');
    if (out.length > IDENTITY_CORE_APPEARANCE_CHAR_CAP) {
        out = out.slice(0, IDENTITY_CORE_APPEARANCE_CHAR_CAP).replace(/,\s*[^,]*$/, '').trim();
    }
    // A single lonely tag is not an identity lock.
    if (out && out.split(',').length < 2) return '';
    return out;
}

function resolvePalette(raw = '') {
    const key = String(raw || '').trim().toLowerCase().replace(/[^a-z]/g, '');
    if (!key) return null;
    return SOUL_GEM_PALETTES.find(
        (p) => p.id.toLowerCase() === key || p.label.toLowerCase().replace(/[^a-z]/g, '') === key,
    ) || null;
}

function resolveMood(raw = '') {
    const key = String(raw || '').trim().toUpperCase().replace(/[^A-Z_]/g, '');
    return MOOD_KEYS.includes(key) ? key : null;
}

export function deriveDefaultOutfits(routine) {
    const o = routine?.outfits || {};
    return [o.work, o.casual, o.sleep]
        .map((s) => String(s || '').trim())
        .filter(Boolean)
        .slice(0, 3);
}

export function buildCoreIdentityPrompt(character = {}) {
    const name = String(character?.name || 'Character').trim();
    const description = String(character?.description || '').slice(0, 1500);
    const personality = String(character?.personality || '').slice(0, 600);
    const scenario = String(character?.scenario || '').slice(0, 400);
    const tags = Array.isArray(character?.tags) ? character.tags.map(String).join(', ').slice(0, 300) : '';
    const existingAppearance = String(character?.coreAppearance || '').trim().slice(0, 240);
    const paletteList = SOUL_GEM_PALETTES.map((p) => p.id).join(' | ');

    return [
        'You are the Soul Identity Extractor for a chat character. Read the character card below and extract ONLY their stable identity data.',
        'Do NOT rewrite or paraphrase their bio, personality, scenario, or greetings. EXTRACTION ONLY.',
        '',
        '[CHARACTER_CARD]',
        `Name: ${name}`,
        description ? `Description: ${description}` : '',
        personality ? `Personality: ${personality}` : '',
        scenario ? `Scenario: ${scenario}` : '',
        tags ? `Tags: ${tags}` : '',
        existingAppearance ? `Existing Core Appearance (keep if accurate): ${existingAppearance}` : '',
        '',
        'Return ONLY one JSON object (no markdown fences, no commentary) with EXACTLY these keys:',
        '{',
        '  "coreAppearance": "4-10 comma-separated LOWERCASE stable visual identity tags: one gender tag first (1girl | 1boy | androgynous), then species traits (e.g. cat ears, fluffy tail), hair color+length, eye color, build, signature accessories. No weights, no parentheses, no quality/style words, no outfit or pose words.",',
        `  "soulGemPalette": "one of: ${paletteList}",`,
        `  "mood": "one of: ${MOOD_KEYS.join(' | ')}",`,
        '  "meowXml": "a M.E.O.W. routine in strict XML (schema below)"',
        '}',
        '',
        'meowXml schema (fill ALL blocks, character-faithful, concise):',
        '<meow>',
        '  <occupation>1-2 sentence occupational status / daily role</occupation>',
        '  <schedule day="weekday" period="early_morning">...</schedule>',
        '  <schedule day="weekday" period="morning">...</schedule>',
        '  <schedule day="weekday" period="afternoon">...</schedule>',
        '  <schedule day="weekday" period="evening">...</schedule>',
        '  <schedule day="weekday" period="night">...</schedule>',
        '  <schedule day="weekday" period="late_night">...</schedule>',
        '  <schedule day="weekend" period="early_morning">...</schedule>',
        '  <schedule day="weekend" period="morning">...</schedule>',
        '  <schedule day="weekend" period="afternoon">...</schedule>',
        '  <schedule day="weekend" period="evening">...</schedule>',
        '  <schedule day="weekend" period="night">...</schedule>',
        '  <schedule day="weekend" period="late_night">...</schedule>',
        '  <place day="weekday" period="early_morning">Short canonical place name</place>',
        '  <place day="weekday" period="morning">Short canonical place name</place>',
        '  <place day="weekday" period="afternoon">Short canonical place name</place>',
        '  <place day="weekday" period="evening">Short canonical place name</place>',
        '  <place day="weekday" period="night">Short canonical place name</place>',
        '  <place day="weekday" period="late_night">Short canonical place name</place>',
        '  <place day="weekend" period="early_morning">Short canonical place name</place>',
        '  <place day="weekend" period="morning">Short canonical place name</place>',
        '  <place day="weekend" period="afternoon">Short canonical place name</place>',
        '  <place day="weekend" period="evening">Short canonical place name</place>',
        '  <place day="weekend" period="night">Short canonical place name</place>',
        '  <place day="weekend" period="late_night">Short canonical place name</place>',
        '  <outfit category="work">comma-separated concise clothing tags</outfit>',
        '  <outfit category="casual">comma-separated concise clothing tags</outfit>',
        '  <outfit category="sleep">comma-separated concise sleepwear tags</outfit>',
        '</meow>',
        '',
        'Remember: reply with ONLY the single JSON object.',
    ].filter(Boolean).join('\n');
}

export function parseCoreIdentityResponse(raw = '') {
    const clean = stripThinkBlocks(raw);
    if (!clean) return { ok: false, patch: null, report: null, error: 'empty_reply' };

    const obj = rescueJsonObject(clean);
    if (!obj) return { ok: false, patch: null, report: null, error: 'invalid_format' };

    const patch = {};
    const report = { coreAppearance: '', palette: '', mood: '', meow: false, outfits: 0 };

    const coreAppearance = sanitizeCoreAppearanceTags(obj.coreAppearance || obj.core_appearance || '');
    if (coreAppearance) {
        patch.coreAppearance = coreAppearance;
        report.coreAppearance = coreAppearance;
    }

    const palette = resolvePalette(obj.soulGemPalette || obj.palette || '');
    if (palette) {
        patch.soulColor = palette.color;
        patch.soulAccent = palette.accent;
        report.palette = palette.id;
    }

    const mood = resolveMood(obj.mood || '');
    if (mood) {
        patch.mood = mood;
        report.mood = mood;
    }

    const meowRaw = obj.meowXml || obj.meow || '';
    if (typeof meowRaw === 'string' && meowRaw.trim()) {
        const routine = parseMeowScheduleXml(meowRaw);
        if (routine) {
            patch.meowRoutine = routine;
            report.meow = true;
            const outfits = deriveDefaultOutfits(routine);
            if (outfits.length) {
                patch.defaultOutfits = outfits;
                report.outfits = outfits.length;
            }
        }
    }

    const hasAnything = Boolean(patch.coreAppearance || patch.meowRoutine);
    if (!hasAnything) {
        return { ok: false, patch: null, report: null, error: 'invalid_format' };
    }
    return { ok: true, patch, report, error: '' };
}

// One-line human summary for toasts / terminal-done states.
export function summarizeIdentityReport(report = {}, characterName = 'Character') {
    const bits = [];
    if (report.coreAppearance) bits.push('appearance locked');
    if (report.palette) bits.push(`soul gem: ${report.palette}`);
    if (report.mood) bits.push(`mood: ${report.mood}`);
    if (report.meow) bits.push('M.E.O.W. compiled');
    if (report.outfits) bits.push(`${report.outfits} outfits`);
    return bits.length
        ? `${characterName}: ${bits.join(' · ')}`
        : `${characterName}: no identity data extracted`;
}
