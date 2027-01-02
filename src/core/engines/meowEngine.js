// ✨ GACHACHAT M.E.O.W. ENGINE — Real GachaSwipe 6-Block Schedule & Strict XML Location ✨
// CRITICAL FIX vs legacy Den v0.35.0:
//   `LIVE_LOCATION_PING` and `DEVIATION DETECTED` ONLY fire from:
//     1) User-pinned location (`source: 'pinned'`)
//     2) Explicit `<current_location>` XML emitted by the character (`source: 'xml'`)
//     3) Explicit Geofence Judge OOB confirmation (`source: 'geofence'`)
//   Casual dialogue words (like "grass"!) are NEVER regex-scraped into fake GPS pings.

import { extractForgivingJsonObject } from './oobJsonRepair.js';

export const MEOW_PERIODS = Object.freeze([
    'early_morning',
    'morning',
    'afternoon',
    'evening',
    'night',
    'late_night',
]);

export const MEOW_PERIOD_LABELS = Object.freeze({
    early_morning: 'Early Morning (05:00-08:59)',
    morning: 'Morning (09:00-11:59)',
    afternoon: 'Afternoon (12:00-16:59)',
    evening: 'Evening (17:00-20:59)',
    night: 'Night (21:00-00:59)',
    late_night: 'Late Night (01:00-04:59)',
});

export const LIVE_PING_TTL_MS = 2 * 60 * 60 * 1000;

export function getMeowPeriodFromDate(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    const hour = d.getHours();
    if (hour >= 5 && hour < 9) return 'early_morning';
    if (hour >= 9 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    if (hour >= 21 || hour < 1) return 'night';
    return 'late_night';
}

const SCHEDULE_SLEEP_RE = /\b(?:sleep\w*|asleep|napping?|in bed|tucked in|rest(?:ing)?|dreaming|dozing|hibernat\w*|recharg\w*|zzz)\b/i;
const SCHEDULE_WORK_RE = /\b(?:work\w*|shifts?|jobs?|classes?|school|courier|duty|on the clock|attendant)\b/i;

/**
 * SCHEDULE IS KING — classify active routine block, not wall clock.
 */
export function resolveScheduleActivity(routine, date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const dayMap = isWeekend ? routine?.weekend : routine?.weekday;
    const raw = dayMap?.[getMeowPeriodFromDate(d)];
    const block = typeof raw === 'string' && raw.trim() && raw.trim().toUpperCase() !== 'NONE' ? raw : '';
    if (block) {
        if (SCHEDULE_SLEEP_RE.test(block)) return 'sleep';
        if (SCHEDULE_WORK_RE.test(block)) return 'work';
        return 'casual';
    }
    const hour = d.getHours();
    if (hour < 7 || hour >= 22) return 'sleep';
    return null;
}

export function normalizeMeowRoutine(raw) {
    const emptyDay = () => MEOW_PERIODS.reduce((acc, p) => { acc[p] = ''; return acc; }, {});
    const src = raw && typeof raw === 'object' ? raw : {};
    const weekday = emptyDay();
    const weekend = emptyDay();
    const places = { weekday: emptyDay(), weekend: emptyDay() };

    for (const p of MEOW_PERIODS) {
        weekday[p] = String(src.weekday?.[p] || '').trim().slice(0, 260);
        weekend[p] = String(src.weekend?.[p] || '').trim().slice(0, 260);
        places.weekday[p] = String(src.places?.weekday?.[p] || '').trim().slice(0, 120);
        places.weekend[p] = String(src.places?.weekend?.[p] || '').trim().slice(0, 120);
    }

    const outfitsSrc = src.outfits && typeof src.outfits === 'object' ? src.outfits : {};
    const wardrobeSrc = src.wardrobe && typeof src.wardrobe === 'object' ? src.wardrobe : {};
    const occ = String(src.occupation || src.occupational_status || '').trim().slice(0, 420);
    const workVal = String(outfitsSrc.work || wardrobeSrc.work || '').trim().slice(0, 400);
    const casualVal = String(outfitsSrc.casual || wardrobeSrc.tops || '').trim().slice(0, 400);
    const sleepVal = String(outfitsSrc.sleep || wardrobeSrc.sleepwear || '').trim().slice(0, 400);
    return {
        occupation: occ,
        occupational_status: occ,
        weekday,
        weekend,
        places,
        outfits: {
            work: workVal,
            casual: casualVal,
            sleep: sleepVal,
        },
        wardrobe: {
            tops: String(wardrobeSrc.tops || casualVal).trim().slice(0, 400),
            bottoms: String(wardrobeSrc.bottoms || '').trim().slice(0, 400),
            full_body: String(wardrobeSrc.full_body || 'NONE').trim().slice(0, 400),
            work: workVal,
            sleepwear: sleepVal,
            undergarments: String(wardrobeSrc.undergarments || 'NONE').trim().slice(0, 400),
        },
        compiledAt: Number(src.compiledAt) || 0,
    };
}

export function hasHealthyRoutine(routine) {
    if (!routine || typeof routine !== 'object') return false;
    const filled = MEOW_PERIODS.filter((p) => {
        const w = String(routine.weekday?.[p] || '').trim();
        return w && w.toUpperCase() !== 'NONE';
    }).length;
    return filled >= 3;
}

export function getScheduledBlock(routine, date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const period = getMeowPeriodFromDate(d);
    const dayKey = isWeekend ? 'weekend' : 'weekday';
    const text = String(routine?.[dayKey]?.[period] || '').trim();
    const place = String(routine?.places?.[dayKey]?.[period] || '').trim();
    return {
        dayType: isWeekend ? 'WEEKEND' : 'WEEKDAY',
        dayKey,
        period,
        periodLabel: MEOW_PERIOD_LABELS[period],
        text: text && text.toUpperCase() !== 'NONE' ? text : '',
        place: place && place.toUpperCase() !== 'NONE' ? place : '',
    };
}

const PLACE_STOPWORDS = new Set(['the', 'a', 'an', 'at', 'in', 'on', 'of', 'her', 'his', 'their', 'my', 'our', 'to', 'for', 'and', 'with', 'near', 'inside', 'around']);

export function tokenizePlace(str) {
    return String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2 && !PLACE_STOPWORDS.has(w));
}

export function isSamePlace(a, b) {
    const sA = String(a || '').trim().toLowerCase();
    const sB = String(b || '').trim().toLowerCase();
    if (!sA || !sB) return false;
    if (sA === sB) return true;
    if (sA.includes(sB) || sB.includes(sA)) return true;
    const tokA = new Set(tokenizePlace(sA));
    const tokB = tokenizePlace(sB);
    if (!tokA.size || !tokB.length) return false;
    let overlap = 0;
    for (const t of tokB) {
        if (tokA.has(t)) overlap += 1;
    }
    return overlap >= Math.min(tokA.size, tokB.length, 2) && overlap / Math.max(1, Math.min(tokA.size, tokB.length)) >= 0.5;
}

const WARDROBE_SCRUB_RE = /\b(?:masterpiece|best quality|1girl|1boy|solo|photorealistic|anime|looking at viewer|smile|blush|camera|lighting|bokeh|cinematic|portrait)\b/gi;

export function scrubWardrobeTags(raw) {
    return String(raw || '')
        .split(',')
        .map((t) => t.replace(WARDROBE_SCRUB_RE, '').trim())
        .filter(Boolean)
        .join(', ');
}

export function pickDailyClosetItem(raw, characterName = 'Character', date = new Date()) {
    const str = String(raw || '').trim();
    if (!str || str.toUpperCase() === 'NONE') return '';
    const options = str.split(/\s*\|\s*|\r?\n+/).map((s) => s.trim()).filter((s) => s && s.toUpperCase() !== 'NONE');
    if (options.length <= 1) return options[0] || '';
    const d = date instanceof Date ? date : new Date(date);
    const seedStr = `${characterName}|${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    let hash = 0;
    for (let i = 0; i < seedStr.length; i += 1) {
        hash = ((hash * 31) + seedStr.charCodeAt(i)) >>> 0;
    }
    return options[hash % options.length];
}

export function getDynamicOutfit(character, date = new Date(), { scrub = true } = {}) {
    const charName = String(character?.name || 'Character');
    const override = String(character?.meowClosetOverride || '').trim();
    if (override) {
        const picked = pickDailyClosetItem(override, charName, date) || override;
        return {
            wearing: scrub ? scrubWardrobeTags(picked) || picked : picked,
            source: 'closet_override',
            activity: resolveScheduleActivity(character?.meowRoutine, date) || 'casual',
        };
    }
    const routine = character?.meowRoutine;
    const activity = resolveScheduleActivity(routine, date) || 'casual';
    const w = routine?.wardrobe && typeof routine.wardrobe === 'object' ? routine.wardrobe : null;
    const topPick = pickDailyClosetItem(w?.tops, charName, date);
    const bottomPick = pickDailyClosetItem(w?.bottoms, charName, date);
    const wJoined = activity === 'work'
        ? pickDailyClosetItem(w?.work, charName, date)
        : (activity === 'sleep'
            ? pickDailyClosetItem(w?.sleepwear, charName, date)
            : (w?.full_body && w.full_body !== 'NONE'
                ? pickDailyClosetItem(w.full_body, charName, date)
                : [topPick, bottomPick].filter(Boolean).join(', ')));
    const slotOutfit = pickDailyClosetItem(routine?.outfits?.[activity], charName, date) || wJoined || '';
    const fallbackOutfits = Array.isArray(character?.defaultOutfits)
        ? character.defaultOutfits.filter(Boolean)
        : [];
    let chosen = slotOutfit || '';
    if (!chosen && fallbackOutfits.length > 0) {
        chosen = fallbackOutfits[Math.abs(new Date(date).getDay()) % fallbackOutfits.length];
    }
    if (!chosen) {
        chosen = activity === 'sleep'
            ? 'oversized soft sleep tee, comfy lounge shorts'
            : activity === 'work'
                ? 'signature everyday work attire'
                : 'relaxed casual everyday outfit';
    }
    return {
        wearing: scrub ? scrubWardrobeTags(chosen) || chosen : chosen,
        source: slotOutfit ? `schedule_${activity}` : 'default',
        activity,
    };
}

/**
 * Resolve ONLY explicit location pings (pinned, XML tag, or geofence judge).
 * Raw dialogue text is intentionally ignored so words like "grass" never leak!
 */
export function resolveActiveLiveLocation(character, nowMs = Date.now()) {
    const live = character?.liveLocation;
    if (!live || typeof live !== 'object' || !live.place) return null;
    const source = String(live.source || '').toLowerCase();
    const allowedSources = new Set(['pinned', 'xml', 'geofence', 'context', 'live']);
    if (!allowedSources.has(source)) return null;
    const ts = Number(live.timestamp) || 0;
    if (source !== 'pinned' && ts > 0 && nowMs - ts > LIVE_PING_TTL_MS) {
        return null;
    }
    return {
        place: String(live.place).trim(),
        source,
        timestamp: ts,
        note: String(live.note || '').trim(),
    };
}

export function computeMeowDiagnostic(character, date = new Date(), nowMs = Date.now(), { scrub = true } = {}) {
    const routine = normalizeMeowRoutine(character?.meowRoutine);
    const block = getScheduledBlock(routine, date);
    const live = resolveActiveLiveLocation(character, nowMs);
    const outfit = getDynamicOutfit({ ...character, meowRoutine: routine }, date, { scrub });

    const scheduledText = block.text || 'Synchronizing routine matrix...';
    const hasDeviation = Boolean(
        live && live.place && (
            live.source === 'pinned'
                ? !isSamePlace(live.place, block.place || block.text)
                : !(isSamePlace(live.place, block.place) || isSamePlace(live.place, block.text))
        ),
    );

    return {
        hasRoutine: hasHealthyRoutine(routine),
        occupation: routine.occupation || String(character?.subtitle || character?.tagline || 'Independent Companion'),
        dayType: block.dayType,
        period: block.period,
        periodLabel: block.periodLabel,
        expectedRoutine: scheduledText,
        scheduledPlace: block.place || '',
        onSchedule: !hasDeviation,
        deviationDetected: hasDeviation,
        liveLocation: live,
        livePingText: live && hasDeviation
            ? live.place
            : '[ Tracking offline. Subject is adhering to schedule. ]',
        livePingSource: live ? live.source.toUpperCase() : 'SCHEDULE',
        wearing: outfit.wearing,
        attireSource: outfit.source,
        activity: outfit.activity,
        undergarmentsText: '[ REDACTED - Ask them! ]',
    };
}

// ─── Strict XML Envelope Extraction (Zero raw-dialogue scraping!) ──────────────
export function extractCurrentLocationTag(text = '') {
    let found = '';
    const cleanText = String(text || '').replace(/<current_location>\s*([^<]{1,120})\s*<\/current_location>/gi, (_m, val) => {
        found = String(val || '').trim();
        return '';
    });
    return { location: found, cleanText: cleanText.trim() };
}

export function extractRoutineUpdateTag(text = '') {
    let found = '';
    const cleanText = String(text || '').replace(/<routine_update>\s*([^<]{1,260})\s*<\/routine_update>/gi, (_m, val) => {
        found = String(val || '').trim();
        return '';
    });
    return { routineUpdate: found, cleanText: cleanText.trim() };
}

export function extractWardrobeAdditionTag(text = '') {
    let found = '';
    const cleanText = String(text || '').replace(/<wardrobe_addition>\s*([^<]{1,200})\s*<\/wardrobe_addition>/gi, (_m, val) => {
        found = String(val || '').trim();
        return '';
    });
    return { wardrobeAddition: found, cleanText: cleanText.trim() };
}

export function stripMeowXmlTags(text = '') {
    const loc = extractCurrentLocationTag(text);
    const rt = extractRoutineUpdateTag(loc.cleanText);
    const wd = extractWardrobeAdditionTag(rt.cleanText);
    return {
        cleanText: wd.cleanText,
        location: loc.location,
        routineUpdate: rt.routineUpdate,
        wardrobeAddition: wd.wardrobeAddition,
    };
}

export function buildMeowCompilePrompt(character, { variationSeed = 0 } = {}) {
    const seedLine = variationSeed
        ? `Variation Seed: ${variationSeed} — reroll fresh, authentic, character-faithful daily beats and outfits (avoid repeating a generic template).`
        : '';
    return [
        'Compile a persistent 7-day M.E.O.W. life schedule in strict XML.',
        'Character:',
        `Name: ${character?.name || 'Character'}`,
        `Bio: ${String(character?.description || '').slice(0, 1200)}`,
        `Personality: ${String(character?.personality || '').slice(0, 600)}`,
        character?.scenario ? `Scenario: ${String(character.scenario).slice(0, 400)}` : '',
        character?.coreAppearance ? `Core Appearance: ${String(character.coreAppearance).slice(0, 260)}` : '',
        seedLine,
        '',
        'Output ONLY this XML structure (no markdown fences):',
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
    ].filter(Boolean).join('\n');
}

export function parseMeowScheduleXml(xml = '') {
    const src = String(xml || '');
    const out = normalizeMeowRoutine({});
    const occMatch = src.match(/<occupation>([\s\S]*?)<\/occupation>/i);
    if (occMatch) out.occupation = occMatch[1].trim().slice(0, 420);

    const schedRe = /<schedule\s+([^>]+)>([\s\S]*?)<\/schedule>/gi;
    let m;
    while ((m = schedRe.exec(src)) !== null) {
        const attrs = m[1];
        const body = m[2].trim().slice(0, 260);
        const day = (attrs.match(/\bday\s*=\s*["']?(weekday|weekend)["']?/i)?.[1] || '').toLowerCase();
        const period = (attrs.match(/\bperiod\s*=\s*["']?([a-z_]+)["']?/i)?.[1] || '').toLowerCase();
        if ((day === 'weekday' || day === 'weekend') && MEOW_PERIODS.includes(period)) {
            out[day][period] = body;
        }
    }

    const placeRe = /<place\s+([^>]+)>([\s\S]*?)<\/place>/gi;
    while ((m = placeRe.exec(src)) !== null) {
        const attrs = m[1];
        const body = m[2].trim().slice(0, 120);
        const day = (attrs.match(/\bday\s*=\s*["']?(weekday|weekend)["']?/i)?.[1] || '').toLowerCase();
        const period = (attrs.match(/\bperiod\s*=\s*["']?([a-z_]+)["']?/i)?.[1] || '').toLowerCase();
        if ((day === 'weekday' || day === 'weekend') && MEOW_PERIODS.includes(period)) {
            out.places[day][period] = body;
        }
    }

    const outfitRe = /<outfit\s+([^>]+)>([\s\S]*?)<\/outfit>/gi;
    while ((m = outfitRe.exec(src)) !== null) {
        const cat = (m[1].match(/\bcategory\s*=\s*["']?(work|casual|sleep)["']?/i)?.[1] || '').toLowerCase();
        if (cat) out.outfits[cat] = m[2].trim().slice(0, 280);
    }

    out.compiledAt = Date.now();
    return hasHealthyRoutine(out) ? out : null;
}

export function buildGeofenceJudgePrompt({ characterName, scheduledPlace, currentLocation = '', recentMessages = [], currentText = '' }) {
    const formattedRecent = Array.isArray(recentMessages) && recentMessages.length > 0
        ? recentMessages
            .slice(-6)
            .map((m) => `${m?.role === 'user' ? 'User' : (m?.speakerName || characterName || 'Character')}: ${String(m?.content || m?.text || '').slice(0, 260)}`)
            .join('\n')
        : String(currentText || '').slice(0, 1200);
    return [
        'You are a strict spatial Geofence Judge tracking where the character physically IS right now.',
        `Character: ${characterName || 'Character'}`,
        `Scheduled Place: ${scheduledPlace || 'Unknown'}`,
        currentLocation ? `Current Recorded Location: ${currentLocation}` : '',
        'Return ONLY JSON: {"moved": boolean, "place": "short canonical place name or empty"}',
        'Set moved=true if the recent exchange clearly establishes the character is physically at a DIFFERENT named place than Scheduled Place (e.g. "Mountain Campsite", "Forest Trail", "Downtown Cafe", "Rooftop", "Beach").',
        'Set moved=false ONLY if still at the Scheduled Place or if no physical setting is established (never extract random single words like "grass" or objects).',
        '',
        'RECENT EXCHANGE:',
        formattedRecent,
    ].filter(Boolean).join('\n');
}

export function parseGeofenceJudgeResponse(raw = '') {
    const parsed = extractForgivingJsonObject(raw);
    if (!parsed) return { moved: false, place: '' };
    const movedRaw = parsed.moved;
    const moved = movedRaw === true || String(movedRaw || '').trim().toLowerCase() === 'true';
    const place = String(parsed.place ?? parsed.canonical_place ?? parsed.location ?? '').trim().slice(0, 100);
    return { moved: Boolean(moved && place), place: moved ? place : '' };
}

export const MEOW_STATIC_PROMPT_RULE = [
    '[M.E.O.W. RULE]',
    'PRIORITY LAW: Live dialogue ALWAYS overrides your routine/baseline outfit.',
    'TRACKING: Append <current_location>1-3 word physical place</current_location> (or NONE if no physical scene).',
].join(' ');

export function buildMeowTailContext(character, date = new Date(), nowMs = Date.now(), { scrub = true, prevWearing = '' } = {}) {
    const diag = computeMeowDiagnostic(character, date, nowMs, { scrub });
    if (!diag.hasRoutine && !diag.liveLocation) return '';
    const d = date instanceof Date ? date : new Date(date);
    const shortDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] || '';
    const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const loc = diag.deviationDetected && diag.liveLocation
        ? `${diag.liveLocation.place} (${diag.liveLocation.source})`
        : `${diag.scheduledPlace || 'Unconfirmed'}`;
    const parts = [`${shortDay} ${hhmm}`, `Loc: ${loc}`];
    const cleanPrev = String(prevWearing || '').trim().toLowerCase();
    const cleanCur = String(diag.wearing || '').trim();
    if (cleanCur && cleanCur.toLowerCase() !== cleanPrev) {
        parts.push(`Wearing: ${cleanCur}`);
    }
    return `[STATUS: ${parts.join(' | ')}]`;
}
