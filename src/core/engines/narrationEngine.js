// ✨ GACHACHAT NARRATION STYLE & THINKING STRIPPER ✨

export const CHAT_STYLES = Object.freeze([
    { id: 'rp_short', label: 'Roleplay (Short)', desc: 'Natural conversation mixed with crisp *action beats*.' },
    { id: 'rp_detailed', label: 'Roleplay (Detailed)', desc: 'Rich atmospheric prose & expressive *stage directions*.' },
    { id: 'natural', label: 'Natural Chat', desc: 'Conversational hang-out vibe, light or optional actions.' },
    { id: 'casual', label: 'Casual / SMS', desc: 'Snappy, playful, low-friction text replies.' },
]);

export const NARRATION_PERSONS = Object.freeze([
    { id: '1st', label: '1st Person (I / me)' },
    { id: '2nd', label: '2nd Person (you)' },
    { id: '3rd', label: '3rd Person (she / he / name)' },
]);

export function buildNarrationDirective({ style = 'rp_short', person = '1st', charName = 'Character' } = {}) {
    const styleNote = style === 'rp_detailed'
        ? 'Write rich, immersive responses with vivid sensory *action beats* and expressive dialogue.'
        : style === 'natural'
            ? 'Respond naturally like a close friend hanging out; keep actions light and grounded.'
            : style === 'casual'
                ? 'Keep messages punchy, witty, and casual like live texting.'
                : 'Blend snappy dialogue with concise *italicized action beats*.';

    const personNote = person === '3rd'
        ? `Narrate actions in third person using ${charName}'s name/pronouns.`
        : person === '2nd'
            ? 'Lean into second-person framing when describing shared moments.'
            : 'Write dialogue and actions in first person (I / me / my).';

    return `${styleNote} ${personNote}`;
}

export function stripThinkingBlocks(raw = '') {
    let text = String(raw || '');
    const thoughts = [];
    text = text.replace(/<(think|thinking|reasoning)>([\s\S]*?)<\/\1>/gi, (_m, _tag, inner) => {
        const cleaned = String(inner || '').trim();
        if (cleaned) thoughts.push(cleaned);
        return '';
    });
    return {
        text: text.trim(),
        reasoning: thoughts.join('\n\n').trim(),
    };
}

export function stripAsteriskActionsForSpeech(raw = '') {
    return String(raw || '')
        .replace(/\*[^*]+\*/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
