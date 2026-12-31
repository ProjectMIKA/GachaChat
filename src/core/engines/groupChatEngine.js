// ✨ GACHACHAT GROUP CHAT ENGINE — Pooled Discord-Style Multi-Character Rooms ✨
// Pure browser+Node ESM (zero node:* deps). Keeps legacy single-speaker helpers intact
// while powering GachaSwipe-style pooled `<reply>` batches, living cadence & strict recall.

import { extractPhotoEnvelope, scrubAssistantReply } from './imageDirector.js';
import { expandCharacterMacros } from './characterSafety.js';
import { normalizeMemoryCompareKey, recallMemories } from './soulEngine.js';

export const GROUP_STYLE_MODES = Object.freeze(['dynamic_sms', 'long_sms', 'dynamic_rp', 'long_rp']);
export const GROUP_FLOW_MODES = Object.freeze(['hyper', 'chill', 'relaxed', 'dynamic']);
export const GROUP_PROFILE_DETAILS = Object.freeze(['dynamic', 'condensed', 'truncated', 'full']);

const DEFAULT_TELEMETRY = Object.freeze({
    sampleCount: 0,
    avgLatencyMs: 3200,
    avgCharsPerSec: 45,
    learnedMultiplier: 1.75,
    learnedSpoolThreshold: 3,
    lastUpdated: 0,
});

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
            raw.includes(`@${name.toLowerCase()}`)
            || (firstToken.length >= 2 && new RegExp(`@${firstToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(raw))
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
        // ✨ MACRO LAW: room scenario + per-speaker guidance expand {{char}}/{{user}} to real names.
        group?.scenario ? `Room Scenario: ${expandCharacterMacros(group.scenario, { charName: speaker?.name || 'Character', userName })}` : '',
        `Other members present:\n${rosterLines.join('\n')}`,
        `User: ${userName}${userBio ? ` — ${userBio.slice(0, 240)}` : ''}`,
        speaker?.system_prompt ? `Character Guidance: ${expandCharacterMacros(speaker.system_prompt.slice(0, 800), { charName: speaker?.name || 'Character', userName })}` : '',
        narrationDirective ? `Style: ${narrationDirective}` : '',
        chaosHint ? `[ROOM EVENT]: ${chaosHint}` : '',
        `Reply ONLY as ${speaker?.name || 'Character'}. Do NOT speak or write actions for other characters.`,
    ].filter(Boolean).join('\n\n');
}

function narrationLabel(narrationPerson) {
    return String(narrationPerson || '1st').toLowerCase().startsWith('3') || String(narrationPerson || '').toLowerCase() === 'third'
        ? 'Third-person'
        : 'First-person';
}

function narrationAsteriskRule(narrationPerson) {
    const isThird = String(narrationPerson || '1st').toLowerCase().startsWith('3') || String(narrationPerson || '').toLowerCase() === 'third';
    return isThird
        ? 'Write *actions* in third-person by character name (e.g. *Mika grins and waves*). Spoken dialogue stays first-person.'
        : 'Write *actions* in first-person (e.g. *I grin and wave*).';
}

export function getGroupStyleDirectives({
    styleMode = 'dynamic_rp',
    narrationPerson = '1st',
    banterCountOverride = null,
    photoProtocolMode = 'oob',
    meowActive = false,
} = {}) {
    const mode = GROUP_STYLE_MODES.includes(styleMode) ? styleMode : 'dynamic_rp';
    const isSMS = mode === 'dynamic_sms' || mode === 'long_sms';
    const isLong = mode === 'long_sms' || mode === 'long_rp';
    const isLongRP = mode === 'long_rp';
    const isDynamicRP = mode === 'dynamic_rp';
    const isDynamicSMS = mode === 'dynamic_sms';
    const isLongSMS = mode === 'long_sms';

    const meowFields = meowActive
        ? '  <current_location>Location tag or NONE</current_location>\n'
        : '';

    const groupPhotoExample = photoProtocolMode === 'off'
        ? ''
        : (photoProtocolMode === 'oob'
            ? '  <send_image>false</send_image>\n'
            : '  <send_image>false</send_image>\n  <!-- If sending photo: <send_image>true</send_image><image_prompt><outfit>1-3 tags</outfit><pose_and_expression>1-4 tags</pose_and_expression><environment>1-3 tags</environment></image_prompt> -->\n');

    let groupStyleRule = '';
    if (isDynamicSMS) {
        groupStyleRule = [
            '1. SMS_STYLE (DYNAMIC / SHORT): Casual, snappy texting.',
            '- LENGTH: Very short replies (1-2 sentences max, under 25 words per message) in a SINGLE TEXT BLOCK.',
            '- RESTRICTIONS: NO paragraphs, NO line breaks, NO asterisks, NO roleplay actions/narration. Proper punctuation (.,?!).',
            '- FORMAT OVERRIDE: Ignore any previous asterisks or long roleplay in chat history. Output ONLY short, clean text bubbles.',
        ].join('\n');
    } else if (isLongSMS) {
        groupStyleRule = [
            '1. SMS_STYLE (LONG): Casual texting with fuller descriptive detail.',
            '- LENGTH: Multiple sentences permitted in a SINGLE COHESIVE TEXT BLOCK (one text bubble).',
            '- RESTRICTIONS: NO multiple paragraphs, NO line breaks, NO asterisks, NO roleplay actions/narration.',
            '- FORMAT OVERRIDE: Ignore any previous roleplay asterisks or multi-paragraph formatting in chat history.',
        ].join('\n');
    } else if (isDynamicRP) {
        groupStyleRule = [
            `1. ROLEPLAY_STYLE (DYNAMIC): ${narrationLabel(narrationPerson)} fast-paced roleplay in a SINGLE COMPACT PARAGRAPH.`,
            '- LENGTH: VERY SHORT (1-2 short sentences max, strictly under 30 words per message). Fast-paced group flow.',
            `- STRUCTURE: Combine *brief action* and spoken dialogue in ONE line. ${narrationAsteriskRule(narrationPerson)} NO quotation marks around speech.`,
            '- RESTRICTIONS: NO multi-paragraph responses, NO blank lines, NO lengthy narration.',
            '- FORMAT OVERRIDE: Ignore any long, multi-paragraph roleplay in chat history. Keep replies snappy and compact!',
        ].join('\n');
    } else {
        groupStyleRule = [
            `1. ROLEPLAY_STYLE (LONG RP): ${narrationLabel(narrationPerson)} immersive roleplay with rich scene depth and dialogue. ${narrationAsteriskRule(narrationPerson)} NO quotation marks around speech.`,
            '- FORMAT: Each <message> MUST use 2+ distinct paragraphs separated by a blank line (double newline).',
            '- Paragraph 1: Atmospheric narration, setting, and physical actions (*inside asterisks*).',
            '- Paragraph 2+: Natural spoken dialogue mixed with physical reactions (*inside asterisks*).',
            '- FORMAT OVERRIDE: Expand into rich multi-paragraph roleplay even if previous messages were short.',
        ].join('\n');
    }

    let xmlFormatExample = '';
    if (isDynamicSMS) {
        xmlFormatExample = `<reply>
  <speaker>Exact Name</speaker>
  <message>Hey! Are you guys ready yet?</message>
${groupPhotoExample}${meowFields}</reply>
<reply>
  <speaker>Other Character</speaker>
  <message>[Replying to Exact Name: "Hey! Are you guys ready yet?"] Almost done, give me five minutes!</message>
${groupPhotoExample}${meowFields}</reply>`;
    } else if (isLongSMS) {
        xmlFormatExample = `<reply>
  <speaker>Exact Name</speaker>
  <message>Yeah I just got back from the store with everything on our list. Traffic was brutal on the bridge, though we are completely set for tonight.</message>
${groupPhotoExample}${meowFields}</reply>
<reply>
  <speaker>Other Character</speaker>
  <message>[Replying to Exact Name: "Yeah I just got back..."] Awesome, thanks for grabbing all of that! Ping me once you unpack and we will jump right in.</message>
${groupPhotoExample}${meowFields}</reply>`;
    } else if (isDynamicRP) {
        xmlFormatExample = `<reply>
  <speaker>Exact Name</speaker>
  <message>*Tilts head with a curious smile, glancing over.* What are you up to over there?</message>
${groupPhotoExample}${meowFields}</reply>
<reply>
  <speaker>Other Character</speaker>
  <message>[Replying to Exact Name: "What are you up to over there?"] *Chuckles softly and shrugs.* Just sorting through my bag, nothing too crazy!</message>
${groupPhotoExample}${meowFields}</reply>`;
    } else {
        xmlFormatExample = `<reply>
  <speaker>Exact Name</speaker>
  <message>*Detailed physical actions, environment description, and body language setting the scene.*

Spoken dialogue here, *leans thoughtfully against the desk,* continuing the conversation with natural banter.</message>
${groupPhotoExample}${meowFields}</reply>
<reply>
  <speaker>Other Character</speaker>
  <message>[Replying to Exact Name: "Spoken dialogue here..."] *Character physical reaction and movement across the room.*

Spoken dialogue continuing the banter and responding to the scene, *chuckles softly* with follow-up thoughts.</message>
${groupPhotoExample}${meowFields}</reply>`;
    }

    let formatOverrideDirective = '';
    if (isDynamicRP) {
        formatOverrideDirective = '[CRITICAL FORMAT OVERRIDE — DYNAMIC RP]: Max 1-2 short sentences (under 30 words) per character. ONE compact line combining *brief action* and spoken speech. NO blank lines, NO quotation marks around dialogue.';
    } else if (isDynamicSMS) {
        formatOverrideDirective = '[CRITICAL FORMAT OVERRIDE — DYNAMIC SMS]: Max 1-2 short sentences (under 25 words) per character. Pure text bubble. NO asterisks, NO narration, NO blank lines.';
    } else if (isLongSMS) {
        formatOverrideDirective = '[CRITICAL FORMAT OVERRIDE — LONG SMS]: Single cohesive text block per character. NO asterisks, NO roleplay actions, NO multiple paragraphs.';
    } else {
        formatOverrideDirective = '[CRITICAL FORMAT OVERRIDE — RP LONG]: Multi-paragraph per character (2+ paragraphs separated by a blank line). Paragraph 1 sets the scene with *asterisks*; Paragraph 2+ mixes dialogue and reactions.';
    }

    const cleanHistoryContent = (rawContent = '') => {
        const text = String(rawContent || '').replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n');
        if (isLongRP) return text.trim();
        if (isSMS) return text.replace(/[\r\n]+/g, ' ').replace(/\*[^*\n]*\*/g, '').replace(/[ \t]{2,}/g, ' ').trim();
        return text.replace(/[\r\n]+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
    };

    const banterCount = banterCountOverride || (isLong ? '2-4' : '3-6');
    return {
        mode,
        isSMS,
        isLong,
        isLongRP,
        isDynamicRP,
        isDynamicSMS,
        isLongSMS,
        groupStyleRule,
        xmlFormatExample,
        formatOverrideDirective,
        cleanHistoryContent,
        banterCount,
    };
}

function buildPooledParticipantLine(p, detailMode, participantCount) {
    const tags = Array.isArray(p.tags) ? p.tags : [];
    const rawPersona = String(p.personality || p.description || '').replace(/\s+/g, ' ').trim();
    const rawDesc = String(p.description || '').replace(/\s+/g, ' ').trim();
    const vibe = String(p.subtitle || '').replace(/^["']+|["']+$/g, '').trim();

    if (detailMode === 'full') {
        return `[ ${p.name}${tags.length ? ` | Tropes: ${tags.join(', ')}` : ''}${rawDesc ? ` | Desc: ${rawDesc.slice(0, 900)}` : ''}${rawPersona ? ` | Persona: ${rawPersona.slice(0, 600)}` : ''} ]`;
    }
    if (detailMode === 'truncated') {
        const snippet = rawPersona.length > 150 ? `${rawPersona.slice(0, 150)}...` : rawPersona;
        return `[ ${p.name}${tags.length ? ` | Tropes: ${tags.slice(0, 4).join(', ')}` : ''}${snippet ? ` | Persona: ${snippet}` : ''} ]`;
    }
    if (detailMode === 'condensed') {
        return `[ ${p.name}${tags.length ? ` | Tropes: ${tags.slice(0, 3).join(', ')}` : ''}${vibe ? ` | Vibe: ${vibe}` : ''} ]`;
    }
    if (participantCount <= 2) {
        const snippet = rawPersona.length > 110 ? `${rawPersona.slice(0, 110)}...` : rawPersona;
        return `[ ${p.name}${tags.length ? ` | Tropes: ${tags.slice(0, 4).join(', ')}` : ''}${vibe ? ` | Vibe: ${vibe}` : ''}${snippet ? ` | Persona: ${snippet}` : ''} ]`;
    }
    if (participantCount <= 4) {
        const snippet = rawPersona.length > 60 ? `${rawPersona.slice(0, 60)}...` : rawPersona;
        return `[ ${p.name}${tags.length ? ` | Tropes: ${tags.slice(0, 3).join(', ')}` : ''}${vibe ? ` | Vibe: ${vibe}` : ''}${snippet ? ` | Persona: ${snippet}` : ''} ]`;
    }
    return `[ ${p.name}${tags.length ? ` | Tropes: ${tags.slice(0, 3).join(', ')}` : ''}${vibe ? ` | Vibe: ${vibe}` : ''} ]`;
}

export function buildPooledGroupSystemPrompt({
    group = {},
    participants = [],
    profileDetail = 'dynamic',
    styleMode = 'dynamic_rp',
    narrationPerson = '1st',
    userName = 'Master',
    userBio = '',
    banterCountOverride = null,
    customGroupDirectives = [],
    photoProtocolMode = 'oob',
    meowActive = false,
} = {}) {
    const safeParticipants = Array.isArray(participants) ? participants : [];
    const safeDetail = GROUP_PROFILE_DETAILS.includes(profileDetail) ? profileDetail : 'dynamic';
    const cleanUser = String(userName || 'Master').trim() || 'Master';

    const rosterText = safeParticipants
        .map((p) => buildPooledParticipantLine(p, safeDetail, safeParticipants.length))
        .join('\n');

    const directives = getGroupStyleDirectives({
        styleMode,
        narrationPerson,
        banterCountOverride,
        photoProtocolMode,
        meowActive,
    });

    const rules = [
        directives.groupStyleRule,
        `2. BANTER_CHAIN: Generate ${directives.banterCount} messages. Rotate speakers naturally like a lively Discord group chat. NO back-to-back messages from the same character!`,
        '3. REPLIES: Optional Discord-style quote tag — at most ONE per message, ONLY at the very start: [Replying to Name: "Short Quote"] Text.',
    ];
    if (photoProtocolMode === 'oob') {
        rules.push('4. PHOTOS & SELFIES: Most messages are normal chat without photos. EVERY <reply> ends with <send_image>false</send_image> (or <send_image>true</send_image> ONLY when requested, agreed, teasing, or a rare spontaneous selfie). Do NOT write <image_prompt>.');
    } else if (photoProtocolMode === 'inband') {
        rules.push('4. PHOTOS & SELFIES: Default <send_image>false</send_image>. If sending a photo, emit <send_image>true</send_image><image_prompt><outfit>1-3 tags</outfit><pose_and_expression>1-4 tags</pose_and_expression><environment>1-3 tags</environment></image_prompt>.');
    } else {
        rules.push('4. PHOTOS: Image sharing is disabled for this room.');
    }
    rules.push(`5. NAMING: Address the user as ${cleanUser}. Stay strictly in each character's unique voice.`);
    rules.push('6. NO <System_Event>: NEVER write <System_Event> tags or "Shared an image depicting:" lines.');
    if (meowActive) {
        rules.push('7. LIVE LOCATION: Include <current_location>1-3 word place</current_location> if moved off-schedule, else <current_location>NONE</current_location>.');
    }
    rules.push('8. FORMAT: Output ONLY <reply>...</reply> XML blocks matching the template below. No preamble or commentary outside <reply> blocks:');

    const cleanOverrides = (Array.isArray(customGroupDirectives) ? customGroupDirectives : [])
        .map((s) => String(s || '').trim())
        .filter(Boolean);

    const systemPrompt = [
        '[SYSTEM: GROUP CHAT SERVER]',
        `Room: "${String(group?.name || 'Group Chat').trim()}"`,
        group?.scenario ? `Room Scenario: ${String(group.scenario).trim().replace(/\{\{\s*user\s*\}\}/gi, () => cleanUser)}` : '',
        `User: ${cleanUser}${userBio ? ` — ${String(userBio).slice(0, 240)}` : ''}`,
        `Participants:\n${rosterText}`,
        `CRITICAL RULES:\n${rules.join('\n')}\n\n${directives.xmlFormatExample}`,
        ...cleanOverrides,
    ].filter(Boolean).join('\n\n');

    return { systemPrompt, directives };
}

function matchParticipantByName(speakerName, participants = []) {
    const clean = String(speakerName || '').trim();
    if (!clean) return null;
    const low = clean.toLowerCase();
    const list = Array.isArray(participants) ? participants : [];

    const exact = list.find((p) => String(p?.name || '').trim().toLowerCase() === low);
    if (exact) return exact;
    const firstExact = list.find((p) => {
        const first = String(p?.name || '').trim().split(/\s+/)[0]?.toLowerCase() || '';
        return first && (first === low || low.split(/\s+/)[0] === first);
    });
    if (firstExact) return firstExact;
    return list.find((p) => {
        const pname = String(p?.name || '').trim().toLowerCase();
        return pname && (pname.includes(low) || low.includes(pname));
    }) || null;
}

const REPLY_TO_RE = /^\s*\[Replying\s+to\s+([^:\]]+?)\s*:\s*["“]?([\s\S]*?)["”]?\s*\]\s*/i;

function extractTagValue(block, tagName) {
    const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}\\s*>`, 'i');
    const m = re.exec(block);
    return m ? String(m[1] || '').trim() : '';
}

function parseSingleReplyMessage(rawMsgBody, styleMode) {
    const mode = GROUP_STYLE_MODES.includes(styleMode) ? styleMode : 'dynamic_rp';
    const isSMS = mode === 'dynamic_sms' || mode === 'long_sms';
    const isLongRP = mode === 'long_rp';

    const photoEnv = extractPhotoEnvelope(rawMsgBody);
    const scrubbed = scrubAssistantReply(photoEnv.cleanText, { stripAsterisks: isSMS });

    let content = scrubbed.clean;
    let replyTo = null;
    const rtMatch = REPLY_TO_RE.exec(content);
    if (rtMatch) {
        const target = String(rtMatch[1] || '').trim().slice(0, 48);
        const quote = String(rtMatch[2] || '').replace(/\s+/g, ' ').trim().slice(0, 140);
        if (target) {
            replyTo = { target, quote };
            content = content.slice(rtMatch[0].length).trim();
        }
    }

    if (isLongRP) {
        content = content.replace(/\n{3,}/g, '\n\n').trim();
    } else if (isSMS) {
        content = content.replace(/[\r\n]+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
    } else {
        content = content.replace(/[\r\n]+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
        content = content.replace(/^"([^"]+)"$/, '$1').trim();
    }

    return {
        content,
        replyTo,
        sendImageVerdict: photoEnv.sendImageVerdict,
        wantsPhoto: photoEnv.wantsPhoto,
        hint: photoEnv.hint,
        salvagedFromHallucination: Boolean(photoEnv.salvagedFromHallucination),
        scrubbed,
    };
}

export function parseGroupBatchXml(rawText, {
    styleMode = 'dynamic_rp',
    participants = [],
    allowFallback = false,
} = {}) {
    const raw = String(rawText ?? '');
    if (!raw.trim()) return [];

    const matches = [...raw.matchAll(/<reply\b[^>]*>([\s\S]*?)<\/reply\s*>/gi)];
    const results = [];

    for (const m of matches) {
        const block = String(m[1] || '');
        const speakerRaw = extractTagValue(block, 'speaker').replace(/<[^>]+>/g, '').trim();
        const messageRaw = extractTagValue(block, 'message');
        if (!speakerRaw && !messageRaw) continue;

        const participant = matchParticipantByName(speakerRaw, participants);
        const speakerName = participant?.name || speakerRaw || (participants[0]?.name ?? 'Member');
        const speakerId = participant?.id || '';

        const outerSendImage = extractTagValue(block, 'send_image');
        const outerLocation = extractTagValue(block, 'current_location');

        const parsedMsg = parseSingleReplyMessage(messageRaw, styleMode);
        if (!parsedMsg.content) continue;

        const sendImage = (outerSendImage || parsedMsg.sendImageVerdict || '').trim();
        const wantsPhoto = /^(?:true|yes|1)$/i.test(sendImage) || (sendImage !== 'false' && parsedMsg.wantsPhoto);
        const cleanLoc = outerLocation && outerLocation.toUpperCase() !== 'NONE'
            ? outerLocation.replace(/[.,;:!?]+$/, '').trim().slice(0, 48)
            : (parsedMsg.scrubbed.location.split('\n')[0]?.trim().slice(0, 48) || '');

        results.push({
            speaker: speakerName,
            speakerId,
            participant,
            content: parsedMsg.content,
            replyTo: parsedMsg.replyTo,
            sendImage,
            wantsPhoto,
            hint: parsedMsg.hint,
            salvagedFromHallucination: parsedMsg.salvagedFromHallucination,
            location: cleanLoc,
        });
    }

    if (results.length > 0 || !allowFallback) return results;

    for (const line of raw.split(/\r?\n/)) {
        const lineMatch = /^\s*\*{0,2}([A-Za-z][A-Za-z0-9 _'-]{0,36})\*{0,2}\s*:\s*(.+)$/.exec(line);
        if (!lineMatch) continue;
        const participant = matchParticipantByName(lineMatch[1], participants);
        if (!participant) continue;
        const parsedMsg = parseSingleReplyMessage(lineMatch[2], styleMode);
        if (!parsedMsg.content) continue;
        results.push({
            speaker: participant.name,
            speakerId: participant.id,
            participant,
            content: parsedMsg.content,
            replyTo: parsedMsg.replyTo,
            sendImage: parsedMsg.sendImageVerdict || '',
            wantsPhoto: parsedMsg.wantsPhoto,
            hint: parsedMsg.hint,
            salvagedFromHallucination: parsedMsg.salvagedFromHallucination,
            location: '',
        });
    }
    return results;
}

export function getGroupCadenceConfig(groupChatFlow = 'dynamic', telemetry = null) {
    const flow = GROUP_FLOW_MODES.includes(groupChatFlow) ? groupChatFlow : 'dynamic';
    if (flow === 'hyper') return { flow, flowMult: 1.0, spoolThreshold: 3, spoolCooldownMs: 3000, banterCount: '4-6', isDynamic: false };
    if (flow === 'chill') return { flow, flowMult: 1.75, spoolThreshold: 3, spoolCooldownMs: 5000, banterCount: '3-5', isDynamic: false };
    if (flow === 'relaxed') return { flow, flowMult: 2.8, spoolThreshold: 2, spoolCooldownMs: 7000, banterCount: '3-4', isDynamic: false };

    const t = telemetry && typeof telemetry === 'object' ? telemetry : DEFAULT_TELEMETRY;
    const learnedMult = Number.isFinite(Number(t.learnedMultiplier)) ? Number(t.learnedMultiplier) : 1.75;
    const learnedThreshold = Number.isFinite(Number(t.learnedSpoolThreshold)) ? Math.round(Number(t.learnedSpoolThreshold)) : 3;
    return {
        flow: 'dynamic',
        flowMult: Math.round(Math.max(1.35, Math.min(2.3, learnedMult)) * 100) / 100,
        spoolThreshold: Math.max(2, Math.min(4, learnedThreshold)),
        spoolCooldownMs: learnedMult > 1.9 ? 8000 : 4000,
        banterCount: '3-5',
        isDynamic: true,
    };
}

export function updateGroupTelemetry(prevTelemetry = null, { durationMs = 0, charCount = 0, totalReplies = 1 } = {}, nowMs = Date.now()) {
    const cur = prevTelemetry && typeof prevTelemetry === 'object'
        ? { ...DEFAULT_TELEMETRY, ...prevTelemetry }
        : { ...DEFAULT_TELEMETRY };
    if (!Number.isFinite(durationMs) || durationMs < 50) return cur;
    const safeChars = Math.max(Number(charCount) || 0, Math.max(1, Number(totalReplies) || 1) * 40);
    const cps = safeChars / Math.max(0.5, durationMs / 1000);
    const alpha = cur.sampleCount === 0 ? 1.0 : 0.25;
    const avgLatencyMs = Math.round(cur.avgLatencyMs * (1 - alpha) + durationMs * alpha);
    const avgCharsPerSec = Math.round((cur.avgCharsPerSec * (1 - alpha) + cps * alpha) * 10) / 10;
    const isSlow = avgCharsPerSec < 24 || avgLatencyMs > 8000;
    let learnedMultiplier = 1.75;
    if (avgLatencyMs > 12000) learnedMultiplier = 2.15;
    else if (avgLatencyMs > 6500) learnedMultiplier = 1.95;
    else if (avgLatencyMs < 2000) learnedMultiplier = 1.55;
    return {
        sampleCount: cur.sampleCount + 1,
        avgLatencyMs,
        avgCharsPerSec,
        learnedMultiplier,
        learnedSpoolThreshold: isSlow ? 2 : 3,
        lastUpdated: nowMs,
    };
}

function getArchetypeModifiers(participant) {
    if (!participant) return { reactionFactor: 1.0, typeSpeedFactor: 1.0, overlapChance: 0.40 };
    const blob = [
        ...(Array.isArray(participant.tags) ? participant.tags : []),
        participant.personality || '',
        participant.description || '',
    ].join(' ').toLowerCase();
    if (/tsundere|brat|delinquent|chaotic|gremlin|impatient|hot-headed|feisty|hyper|explosive/i.test(blob)) {
        return { reactionFactor: 0.65, typeSpeedFactor: 0.78, overlapChance: 0.62 };
    }
    if (/yandere|obsessive|clingy|possessive|overprotective/i.test(blob)) {
        return { reactionFactor: 0.58, typeSpeedFactor: 0.85, overlapChance: 0.55 };
    }
    if (/dandere|shy|timid|introvert|anxious|clumsy|flustered|meek|hesitant|sleepy/i.test(blob)) {
        return { reactionFactor: 1.40, typeSpeedFactor: 1.30, overlapChance: 0.22 };
    }
    if (/kuudere|emotionless|stoic|android|robot|maid|butler|calm|quiet|serious/i.test(blob)) {
        return { reactionFactor: 1.20, typeSpeedFactor: 1.02, overlapChance: 0.28 };
    }
    if (/playful|tease|genki|cheerful|troll|bubbly|mischievous|whimsical/i.test(blob)) {
        return { reactionFactor: 0.75, typeSpeedFactor: 0.88, overlapChance: 0.52 };
    }
    return { reactionFactor: 1.0, typeSpeedFactor: 1.0, overlapChance: 0.40 };
}

export function calculateGroupTurnCadence(replies = [], participants = [], {
    isUserInteraction = false,
    flowMult = 1.75,
    cumulativeTime = Date.now(),
    nowMs = Date.now(),
    randomFn = Math.random,
} = {}) {
    if (!Array.isArray(replies) || replies.length === 0) return [];
    let totalExcl = 0;
    let totalQ = 0;
    let totalHype = 0;
    let totalActions = 0;
    let totalChars = 0;
    for (const m of replies) {
        const text = String(m.content ?? m.message ?? '');
        totalChars += text.length;
        totalExcl += (text.match(/!/g) || []).length;
        totalQ += (text.match(/\?/g) || []).length;
        totalActions += (text.match(/\*[^*]+\*/g) || []).length;
        totalHype += (text.match(/\b(omg|lol|haha|lmao|nya|baka|wait|what|no way|really|woah|wow|yes|hurry|hey)\b/gi) || []).length;
    }
    const avgLen = totalChars / replies.length;
    const brevityBoost = avgLen < 40 ? 0.30 : (avgLen < 80 ? 0.15 : -0.08);
    const excitement = (totalExcl * 0.14) + (totalQ * 0.08) + (totalHype * 0.18) + (totalActions * 0.10);
    const chatIntensity = Math.max(0.15, Math.min(1.0, 0.35 + brevityBoost + excitement / replies.length));
    const pacingFactor = Math.max(0.7, Math.min(1.45, Math.max(0.75, Math.min(2.8, Number(flowMult) || 1.75)) / 1.4));

    let prevStartTyping = 0;
    let prevSend = 0;
    let prevTypeDelay = 0;
    let prevEstimatedFinish = Math.max(nowMs, Number(cumulativeTime) || nowMs);

    return replies.map((mObj, i) => {
        const participant = mObj.participant || matchParticipantByName(mObj.speaker || mObj.speakerName, participants);
        const mods = getArchetypeModifiers(participant);
        const content = String(mObj.content ?? mObj.message ?? '');
        const charCount = content.length;
        const isFirstPriority = isUserInteraction && i === 0;

        const baseReadDelay = isFirstPriority
            ? (300 + Math.floor(randomFn() * 350))
            : (charCount < 25 ? 550 + Math.floor(randomFn() * 500) : (charCount < 80 ? 1000 + Math.floor(randomFn() * 750) : 1500 + Math.floor(randomFn() * 1000)));
        const readDelay = Math.floor(baseReadDelay * mods.reactionFactor * (1.1 - chatIntensity * 0.25) * pacingFactor);

        const baseTypeTime = charCount < 25
            ? (1100 + Math.floor(randomFn() * 900))
            : (charCount < 60 ? 1900 + Math.floor(randomFn() * 1400) : (charCount < 120 ? 3200 + Math.floor(randomFn() * 2000) : 5000 + Math.floor(randomFn() * 3500)));
        const minFloor = charCount < 25 ? 900 : (charCount < 60 ? 1500 : 2400);
        const typeDelay = Math.max(minFloor, Math.floor(baseTypeTime * mods.typeSpeedFactor * (1.0 - chatIntensity * 0.20) * pacingFactor * (0.92 + randomFn() * 0.16)));

        const dynamicOverlapChance = Math.min(0.80, mods.overlapChance * (0.75 + chatIntensity * 0.85));
        const willOverlap = i > 0 && randomFn() < dynamicOverlapChance;
        const postSpeechBuffer = Math.floor(900 * (1.1 - chatIntensity * 0.25) * pacingFactor);
        const estimatedReadMs = Math.max(600, Math.min(2800, charCount * 16));

        let startTypingTime;
        let sendTime;
        if (willOverlap) {
            const overlapAnchor = (randomFn() < 0.65 && prevTypeDelay > 0)
                ? (prevStartTyping + Math.floor(prevTypeDelay * (0.35 + randomFn() * 0.40)))
                : (prevSend + Math.floor(randomFn() * 600));
            startTypingTime = Math.max(nowMs + 200, overlapAnchor);
            sendTime = Math.max(startTypingTime + typeDelay, prevEstimatedFinish + postSpeechBuffer);
        } else {
            startTypingTime = Math.max(nowMs + 200, prevEstimatedFinish + readDelay);
            sendTime = startTypingTime + typeDelay;
        }

        prevStartTyping = startTypingTime;
        prevSend = sendTime;
        prevTypeDelay = typeDelay;
        prevEstimatedFinish = sendTime + estimatedReadMs;

        return {
            ...mObj,
            participant,
            speakerName: participant?.name || mObj.speaker || mObj.speakerName || 'Member',
            speakerId: participant?.id || mObj.speakerId || '',
            originalIndex: i,
            startTypingTime,
            sendTime,
            typeDelay,
            chatIntensity,
        };
    });
}

function groupTokenSet(text) {
    return new Set(String(text || '').toLowerCase().match(/[a-z0-9_-]{4,}/g) || []);
}

function groupJaccard(a, b) {
    if (!a.size || !b.size) return 0;
    let inter = 0;
    for (const tok of a) if (b.has(tok)) inter += 1;
    const union = a.size + b.size - inter;
    return union > 0 ? inter / union : 0;
}

export function recallGroupMemories({
    participants = [],
    recentTexts = [],
    memoriesByChar = {},
    excludeTexts = [],
    cooldownKeys = null,
    contextMemories = [],
    activeContextText = '',
    activeWindowStartTs = 0,
    similarityThreshold = 0.45,
    maxTotal = 1,
} = {}) {
    const cap = Math.max(0, Math.floor(Number(maxTotal) || 0));
    if (cap === 0 || !Array.isArray(participants) || participants.length === 0) {
        return { formatted: '', recalledList: [] };
    }
    const query = Array.isArray(recentTexts) ? recentTexts.join(' ') : String(recentTexts || '');
    const seen = new Set();
    const candidates = [];
    for (const p of participants) {
        if (!p?.id) continue;
        const list = Array.isArray(memoriesByChar?.[p.id]) ? memoriesByChar[p.id] : [];
        const hits = recallMemories(list, query, cap, {
            excludeTexts,
            cooldownKeys,
            contextMemories,
            activeContextText,
            activeWindowStartTs,
            similarityThreshold,
            includeScores: true,
        });
        for (const { item: m, score } of hits) {
            const text = String(m?.text || m?.fact || '').trim();
            const key = normalizeMemoryCompareKey(text) || text.toLowerCase().replace(/\s+/g, ' ');
            if (!text || seen.has(key)) continue;
            seen.add(key);
            candidates.push({
                charName: p.name || p.id,
                text,
                tokens: groupTokenSet(normalizeMemoryCompareKey(text) || text),
                score: Number(score) || 0,
                pinned: Boolean(m.pinned),
            });
        }
    }
    candidates.sort((a, b) => b.score - a.score);
    const picked = [];
    for (const cand of candidates) {
        if (picked.length >= cap) break;
        const tooSimilar = picked.some((p) => (
            cand.tokens.size >= 2 && p.tokens.size >= 2 && groupJaccard(cand.tokens, p.tokens) >= similarityThreshold
        ));
        if (tooSimilar) continue;
        picked.push(cand);
    }
    if (picked.length === 0) return { formatted: '', recalledList: [] };
    return {
        formatted: `[GROUP_RECALLED_MEMORIES]\n${picked.map((x) => `- [${x.charName}] ${x.text}`).join('\n')}`,
        recalledList: picked.map((x) => `[${x.charName}] ${x.text}`),
    };
}
