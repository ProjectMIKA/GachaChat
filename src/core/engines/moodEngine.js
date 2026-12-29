// ✨ GACHACHAT PASSIVE MOOD ENGINE — Strictly Display-Only ✨
// Replaces GachaSwipe's SYNC: +100% pill with a non-gating MOOD badge.
// INVARIANT: MOOD_AFFECTS_PROMPT is ALWAYS false. Mood NEVER gates consent,
// affection, relationship arcs, or system prompts.

export const MOOD_AFFECTS_PROMPT = false;

export const MOOD_CATALOG = Object.freeze({
    CALM: { label: 'CALM', color: '#00FF41', glyph: '●', intensity: 45, desc: 'Relaxed baseline — steady, unhurried presence.' },
    WARM: { label: 'WARM', color: '#FFB000', glyph: '●', intensity: 68, desc: 'Affectionate & inviting — golden conversation vibe.' },
    COZY: { label: 'COZY', color: '#FFD54F', glyph: '●', intensity: 62, desc: 'Wrapped in comfort — soft lounge energy.' },
    PLAYFUL: { label: 'PLAYFUL', color: '#39FF14', glyph: '●', intensity: 74, desc: 'Lighthearted & bouncy — teasing energy up.' },
    MISCHIEVOUS: { label: 'MISCHIEVOUS', color: '#B533FF', glyph: '●', intensity: 82, desc: 'Plotting harmless chaos — smug smirk detected.' },
    CURIOUS: { label: 'CURIOUS', color: '#00E5FF', glyph: '●', intensity: 65, desc: 'Locked in & intrigued — leaning closer.' },
    FLUSTERED: { label: 'FLUSTERED', color: '#FF6EC7', glyph: '●', intensity: 86, desc: 'Blushing & caught off guard — composure wobbling.' },
    HEATED: { label: 'HEATED', color: '#FF107A', glyph: '●', intensity: 95, desc: 'High intensity — pulse spiked, electric atmosphere.' },
    TENSE: { label: 'TENSE', color: '#FF5533', glyph: '●', intensity: 78, desc: 'Sharp edge active — dramatic tension rising.' },
    SOFT: { label: 'SOFT', color: '#9DF7B1', glyph: '●', intensity: 58, desc: 'Gentle & tender — quiet, close warmth.' },
    TIRED: { label: 'TIRED', color: '#88A29A', glyph: '●', intensity: 30, desc: 'Sleepy & low-battery — late-night drowsy mood.' },
    FOCUSED: { label: 'FOCUSED', color: '#38BDF8', glyph: '●', intensity: 70, desc: 'Sharp concentration — dialed into the moment.' },
});

export const MOOD_KEYS = Object.freeze(Object.keys(MOOD_CATALOG));

const HEAT_TO_MOOD = Object.freeze({
    calm: 'CALM',
    warm: 'WARM',
    flirty: 'PLAYFUL',
    flustered: 'FLUSTERED',
    heated: 'HEATED',
    feverish: 'HEATED',
    intense: 'HEATED',
    afterglow: 'SOFT',
    cozy: 'COZY',
    tense: 'TENSE',
});

const DISPLAY_CUES = [
    ['HEATED', /\b(?:breathless|moan\w*|panting|desperat\w*|aching|pressed against|arched)\b/i],
    ['FLUSTERED', /\b(?:blush\w*|flustered|stammer\w*|face burns|hides? (?:her|his|their) face|ears? pin)\b/i],
    ['MISCHIEVOUS', /\b(?:smirk\w*|grin\w* wickedly|teas\w*|mischiev\w*|plot(?:ting)?|trouble)\b/i],
    ['PLAYFUL', /\b(?:giggle\w*|chuckle\w*|laugh\w*|wink\w*|playful\w*|poke\w*|boop\w*|hehe|haha)\b/i],
    ['TENSE', /\b(?:glare\w*|snarl\w*|frown\w*|crosses? (?:her|his|their) arms|sighs? sharply|annoyed|tense)\b/i],
    ['TIRED', /\b(?:yawn\w*|sleepy|drowsy|tired|half[- ]asleep|rubs? (?:her|his|their) eyes)\b/i],
    ['COZY', /\b(?:snuggl\w*|cuddl\w*|curls? up|blanket|cozy|warm tea|matcha|purr\w*)\b/i],
    ['FOCUSED', /\b(?:focus\w*|concentrat\w*|squint\w*|analyz\w*|inspect\w*|debugging)\b/i],
    ['CURIOUS', /\b(?:tilts? (?:her|his|their) head|curious|wonder\w*|intrigu\w*)\b/i],
    ['SOFT', /\b(?:gentl\w*|softly|tender\w*|affectionat\w*|fond\w*|smiles? softly)\b/i],
];

export function normalizeMoodLabel(raw) {
    const clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z_]/g, '');
    if (clean && MOOD_CATALOG[clean]) return clean;
    const mapped = HEAT_TO_MOOD[String(raw || '').trim().toLowerCase()];
    return mapped || 'CALM';
}

export function getMoodMeta(label) {
    const key = normalizeMoodLabel(label);
    return MOOD_CATALOG[key] || MOOD_CATALOG.CALM;
}

/**
 * Extract a purely visual mood label from a reply string (and optional heat tag).
 * Strips <mood>...</mood> tags from display text so replies stay spotless.
 */
export function extractMoodFromReply(text = '', heatTag = '') {
    let cleanText = String(text || '');
    let tagMood = '';
    cleanText = cleanText.replace(/<mood>\s*([^<]{1,24})\s*<\/mood>/gi, (_m, val) => {
        tagMood = String(val || '').trim();
        return '';
    }).trim();

    if (tagMood) {
        return { mood: normalizeMoodLabel(tagMood), source: 'tag', cleanText };
    }
    if (heatTag) {
        const mapped = HEAT_TO_MOOD[String(heatTag || '').trim().toLowerCase()];
        if (mapped) return { mood: mapped, source: 'heat', cleanText };
    }
    for (const [label, re] of DISPLAY_CUES) {
        if (re.test(cleanText)) {
            return { mood: label, source: 'display', cleanText };
        }
    }
    return { mood: 'CALM', source: 'default', cleanText };
}
