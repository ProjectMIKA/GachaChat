// ✨ GACHACHAT GROUP CHAT ENGINE — Multi-character rooms, @mentions & scaling ✨

export function resolveParticipantDetailBudget(participantCount, preferred = 'dynamic') {
    if (preferred === 'full') return 600;
    if (preferred === 'condensed') return 180;
    if (participantCount <= 2) return 520;
    if (participantCount <= 4) return 320;
    return 180;
}

export function extractMentions(text = '', participants = []) {
    const raw = String(text || '').toLowerCase();
    const mentioned = [];
    for (const p of Array.isArray(participants) ? participants : []) {
        const name = String(p?.name || '').trim();
        if (!name) continue;
        const firstToken = name.split(/\s+/)[0].toLowerCase();
        if (
            raw.includes(`@${name.toLowerCase()}`) ||
            (firstToken.length >= 2 && new RegExp(`@${firstToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(raw))
        ) {
            mentioned.push(p);
        }
    }
    return mentioned;
}

export function pickNextGroupSpeakers({
    group,
    userText = '',
    participants = [],
    lastSpeakerId = '',
    maxSpeakers = 2,
} = {}) {
    if (!Array.isArray(participants) || participants.length === 0) return [];
    const mentioned = extractMentions(userText, participants);
    if (mentioned.length > 0) return mentioned.slice(0, Math.max(1, maxSpeakers));

    const flow = group?.flow || 'dynamic';
    if (flow === 'round_robin') {
        const idx = participants.findIndex((p) => p.id === lastSpeakerId);
        const nextIdx = (idx + 1) % participants.length;
        return [participants[nextIdx]];
    }
    const candidates = participants.filter((p) => p.id !== lastSpeakerId);
    const pool = candidates.length > 0 ? candidates : participants;
    const picked = [pool[Math.floor(Math.random() * pool.length)]];
    if (pool.length > 1 && maxSpeakers >= 2 && Math.random() < 0.45) {
        const others = pool.filter((p) => p.id !== picked[0].id);
        if (others.length > 0) picked.push(others[Math.floor(Math.random() * others.length)]);
    }
    return picked;
}

export function buildGroupParticipantSystemPrompt({
    group,
    speaker,
    participants = [],
    profileDetail = 'dynamic',
    userName = 'Master',
    userBio = '',
    narrationDirective = '',
    chaosHint = '',
} = {}) {
    const budget = resolveParticipantDetailBudget(participants.length, profileDetail);
    const rosterLines = participants.map((p) => {
        const isSelf = p.id === speaker?.id;
        const snippet = String(p.description || p.personality || '').slice(0, isSelf ? budget : Math.min(180, budget));
        return `- ${p.name}${isSelf ? ' (YOU)' : ''}: ${snippet || 'group member'}`;
    });

    return [
        `You are ${speaker?.name || 'Character'} in a live group chat room called "${group?.name || 'Group Chat'}".`,
        group?.scenario ? `Room Scenario: ${group.scenario}` : '',
        `Other members present:\n${rosterLines.join('\n')}`,
        `User: ${userName}${userBio ? ` — ${userBio.slice(0, 240)}` : ''}`,
        speaker?.system_prompt ? `Character Guidance: ${speaker.system_prompt.slice(0, 800)}` : '',
        narrationDirective ? `Style: ${narrationDirective}` : '',
        chaosHint ? `[ROOM EVENT]: ${chaosHint}` : '',
        `Reply ONLY as ${speaker?.name || 'Character'}. Do NOT speak or write actions for other characters.`,
    ].filter(Boolean).join('\n\n');
}
