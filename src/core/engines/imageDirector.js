// ✨ GACHACHAT IMAGE DIRECTOR — OOB Camera Desk, 4 Prompting Styles & Scrubber ✨
// Deliberately excludes the experimental POV Positions Engine / Pose Packs.

export const PROMPTING_STYLES = Object.freeze({
    DANBOORU: 'danbooru',
    FLUX: 'flux',
    HYBRID_PERCHANCE: 'hybrid_perchance',
    CUSTOM: 'custom',
});

export const PROMPTING_STYLE_OPTIONS = Object.freeze([
    { id: PROMPTING_STYLES.DANBOORU, label: 'Danbooru Tags (SD1.5 / SDXL / Illustrious / Pony)' },
    { id: PROMPTING_STYLES.FLUX, label: 'FLUX / Natural Language' },
    { id: PROMPTING_STYLES.HYBRID_PERCHANCE, label: 'Natural Language / Danbooru (Perchance)' },
    { id: PROMPTING_STYLES.CUSTOM, label: 'Custom OOB Director Instructions' },
]);

export const PHOTO_CONSENT_MODES = Object.freeze(['ask', 'auto', 'manual']);

export const DEFAULT_BANNED_TAGS = Object.freeze([
    'drooling', 'messy', 'tears', 'heart pupils', 'heavy breathing', 'original', 'ahegao', 'phone', 'smartphone',
]);

export const DEFAULT_IMAGE_PREFIX = 'masterpiece, best quality, ultra-detailed';

export const OOB_TRACE_KIND_LABELS = Object.freeze({
    photo_tags: 'CAMERA DESK',
    scene_build: 'SCENE BUILDER',
    flux_rewrite: 'FLUX REWRITE',
    memory_log: 'MEMORY LOG',
    compactor: 'COMPACTOR',
    geofence: 'GEOFENCE JUDGE',
    meow_compile: 'M.E.O.W. COMPILE',
});

export const DIRECTOR_STYLES = Object.freeze(['dynamic', 'cinematic', 'fashion']);

export const TOKEN_BUDGET_TIERS = Object.freeze([77, 128, 256, 512, 1024, 2048]);

export const LONG_ENCODER_HINTS = /flux|schnell|perchance|sd3(?:\.5)?|sana|pixart|lumina[ _-]?2|qwen[ _-]?image|hidream|chroma|auraflow|hunyuan/i;
export const STEP_DISTILL_HINTS = /turbo|lightning|hyper|lcm|distill/i;

export function classifyImageModel(id = '', name = '') {
    const haystack = `${id || ''} ${name || ''}`.trim();
    if (!haystack) return 'unknown';
    if (LONG_ENCODER_HINTS.test(haystack)) return 'long_encoder';
    if (STEP_DISTILL_HINTS.test(haystack)) return 'step_distilled';
    return 'unknown';
}

export function getRecommendedImageEngineProfile(modelId = '', modelName = '') {
    const id = String(modelId || '').trim();
    const low = id.toLowerCase();
    if (low === 'perchance-cloud' || low === 'perchance') {
        return {
            modelClass: 'perchance',
            promptingStyle: PROMPTING_STYLES.HYBRID_PERCHANCE,
            tokenBudget: 512,
            label: 'PERCHANCE FLUX CHROMA // T5-512',
        };
    }
    if (low === 'openai-api' || low === 'openai' || classifyImageModel(id, modelName) === 'long_encoder') {
        return {
            modelClass: 'long_encoder',
            promptingStyle: PROMPTING_STYLES.FLUX,
            tokenBudget: 256,
            label: 'LONG-ENCODER // T5/GEMMA/LLAMA',
        };
    }
    return {
        modelClass: 'clip_77',
        promptingStyle: PROMPTING_STYLES.DANBOORU,
        tokenBudget: 77,
        label: 'CLIP-77 // SD1.5/SDXL/ILLUSTRIOUS/PONY',
    };
}

export function applyAutoEngineTuning(imageSettings = {}, modelId = 'auto', modelName = '') {
    const rec = getRecommendedImageEngineProfile(modelId, modelName);
    const base = { ...(imageSettings || {}) };
    const next = {
        ...base,
        selectedModel: modelId || 'auto',
    };
    if (modelId === 'perchance-cloud') next.backend = 'perchance';
    else if (modelId === 'openai-api') next.backend = 'openai';
    else if (modelId && modelId !== 'auto' && modelId !== 'Default (Auto)') next.backend = 'layla';
    else next.backend = 'auto';

    if (base.autoTuneEnginePrefs !== false) {
        next.promptingStylePrefs = {
            ...(base.promptingStylePrefs || {}),
            [next.selectedModel]: rec.promptingStyle,
        };
        next.deepPromptPrefs = {
            ...(base.deepPromptPrefs || {}),
            tokenBudget: rec.tokenBudget,
        };
    }
    return { imageSettings: next, recommended: rec, applied: base.autoTuneEnginePrefs !== false };
}

const PHOTO_REQUEST_RE = /\b(?:send|show|take|snap|share)\s+(?:me\s+)?(?:a\s+)?(?:pic(?:ture)?|photo|selfie|image|snap|shot)\b|\bcan i see (?:you|what you(?:'re| are) wearing)\b/i;

export function isPhotoRequestMessage(text = '') {
    return PHOTO_REQUEST_RE.test(String(text || ''));
}

export function isOobProsePromptingStyle(style) {
    return style === PROMPTING_STYLES.FLUX || style === PROMPTING_STYLES.HYBRID_PERCHANCE || style === PROMPTING_STYLES.CUSTOM;
}

export function resolvePromptingStyle(imageSettings = {}) {
    const model = String(imageSettings.selectedModel || 'auto');
    const prefs = imageSettings.promptingStylePrefs || {};
    const style = prefs[model] || prefs.auto || PROMPTING_STYLES.DANBOORU;
    return Object.values(PROMPTING_STYLES).includes(style) ? style : PROMPTING_STYLES.DANBOORU;
}

export function resolveImageBudgets(deepPrefs = {}) {
    const budget = Number(deepPrefs?.tokenBudget) || 77;
    const style = DIRECTOR_STYLES.includes(deepPrefs?.directorStyle) ? deepPrefs.directorStyle : 'dynamic';
    const baseMaxTags = budget <= 77 ? 24 : budget <= 128 ? 36 : budget <= 256 ? 52 : budget <= 512 ? 72 : 96;
    const defaults = style === 'cinematic'
        ? { subject: 8, outfit: 5, pose: 4, scene: 9, lighting: 6 }
        : style === 'fashion'
            ? { subject: 8, outfit: 10, pose: 4, scene: 5, lighting: 5 }
            : { subject: 9, outfit: 6, pose: 5, scene: 7, lighting: 5 };
    const custom = deepPrefs?.alloc && typeof deepPrefs.alloc === 'object' ? deepPrefs.alloc : null;
    const alloc = custom
        ? {
            subject: Math.max(2, Math.min(40, Number(custom.subject) || defaults.subject)),
            outfit: Math.max(0, Math.min(30, Number(custom.outfit) || defaults.outfit)),
            pose: Math.max(0, Math.min(20, Number(custom.pose) || defaults.pose)),
            scene: Math.max(0, Math.min(30, Number(custom.scene) || defaults.scene)),
            lighting: Math.max(0, Math.min(20, Number(custom.lighting) || defaults.lighting)),
        }
        : defaults;
    return { tokenBudget: budget, directorStyle: style, maxTags: baseMaxTags, alloc };
}

export function extractPhotoEnvelope(rawText = '') {
    let text = String(rawText || '');
    let wantsPhoto = false;
    let hint = '';
    text = text.replace(/<send_image(?:\s+reason\s*=\s*["']([^"']*)["'])?\s*(?:\/>|>([\s\S]*?)<\/send_image>)/gi, (_m, attr, body) => {
        wantsPhoto = true;
        hint = String(body || attr || '').trim().slice(0, 400);
        return '';
    });
    return { wantsPhoto, hint, cleanText: text.trim() };
}

export function decideSendsPhoto({ userText = '', envelopeWantsPhoto = false, selfieAutonomy = true, proactiveSelfies = false } = {}) {
    if (envelopeWantsPhoto) return { send: true, reason: 'character_envelope' };
    if (isPhotoRequestMessage(userText)) return { send: true, reason: 'user_request' };
    if (selfieAutonomy && proactiveSelfies && Math.random() < 0.08) {
        return { send: true, reason: 'proactive' };
    }
    return { send: false, reason: 'none' };
}

export function scrubTags(rawTags, bannedTags = DEFAULT_BANNED_TAGS, { strictCensor = false } = {}) {
    const bannedSet = new Set(
        (Array.isArray(bannedTags) ? bannedTags : [])
            .map((t) => String(t || '').trim().toLowerCase())
            .filter(Boolean),
    );
    const censorRe = /\b(?:nude|naked|nipples|pussy|penis|nsfw|explicit|sex|cum|blowjob|anal|areola|genitals|topless|undressed)\b/i;
    const parts = Array.isArray(rawTags)
        ? rawTags
        : String(rawTags || '').split(',').map((s) => s.trim());
    const seen = new Set();
    const out = [];
    for (const part of parts) {
        const clean = String(part || '').trim().replace(/^[,;\s]+|[,;\s]+$/g, '');
        if (!clean) continue;
        const lower = clean.toLowerCase();
        if (bannedSet.has(lower)) continue;
        if (strictCensor && censorRe.test(lower)) continue;
        if (seen.has(lower)) continue;
        seen.add(lower);
        out.push(clean);
    }
    return out;
}

export function formatRecentDialogueForDirector(messages = [], limit = 8) {
    return (Array.isArray(messages) ? messages : [])
        .slice(-Math.max(1, limit))
        .map((m) => `${m.role === 'user' ? 'User' : (m.speakerName || 'Character')}: ${String(m.content || '').slice(0, 320)}`)
        .join('\n');
}

export function buildOobPhotoTagsPrompt({
    character,
    recentMessages = [],
    hint = '',
    location = '',
    wearing = '',
    explicitMode = 0,
    style = PROMPTING_STYLES.DANBOORU,
    customInstructions = '',
} = {}) {
    const intensityLabel = explicitMode >= 3 ? 'EXTREME' : explicitMode === 2 ? 'NUDE' : explicitMode === 1 ? 'TEASE' : 'SFW';
    const baseLines = [
        style === PROMPTING_STYLES.CUSTOM && customInstructions
            ? customInstructions
            : 'You are an OOB Camera Desk Director authoring a single vivid image prompt directly from the live chat moment.',
        `Character: ${character?.name || 'Character'}`,
        `Core Appearance (MUST PRESERVE): ${character?.coreAppearance || character?.description?.slice(0, 260) || 'distinctive character appearance'}`,
        wearing ? `Current Outfit (M.E.O.W.): ${wearing}` : '',
        location ? `Current Location: ${location}` : '',
        hint ? `Character Photo Intent: ${hint}` : '',
        `Intensity Ceiling: ${intensityLabel}`,
        'Recent Chat Context:',
        formatRecentDialogueForDirector(recentMessages, 6),
        '',
        style === PROMPTING_STYLES.FLUX || style === PROMPTING_STYLES.HYBRID_PERCHANCE
            ? 'Write 2-3 cohesive natural-language sentences describing pose, expression, outfit, setting, lighting, and camera framing. No meta text.'
            : 'Return ONLY comma-separated Danbooru-style tags (expression, action/pose, outfit, setting, lighting, framing). No sentences, no quotes, no meta text.',
    ].filter(Boolean);
    return baseLines.join('\n');
}

export function assembleImagePrompt({
    character,
    sceneTags = '',
    wearing = '',
    location = '',
    imageSettings = {},
    strictCensor = false,
} = {}) {
    const style = resolvePromptingStyle(imageSettings);
    const prefix = imageSettings.useLocalDreamPrefix ? '' : String(imageSettings.imagePrefix ?? DEFAULT_IMAGE_PREFIX).trim();
    const coreAppearance = String(character?.coreAppearance || '').trim();
    const banned = imageSettings.bannedTags || DEFAULT_BANNED_TAGS;

    if (style === PROMPTING_STYLES.FLUX) {
        const chunks = [
            coreAppearance,
            wearing ? `wearing ${wearing}` : '',
            sceneTags,
            location ? `in ${location}` : '',
        ].filter(Boolean);
        return {
            style,
            prompt: chunks.join(', ').replace(/\s+/g, ' ').trim(),
            negativePrompt: String(imageSettings.negativePrompt || '').trim(),
        };
    }

    if (style === PROMPTING_STYLES.HYBRID_PERCHANCE) {
        const cleanedTags = scrubTags([coreAppearance, wearing, location, prefix], banned, { strictCensor }).join(', ');
        const prose = String(sceneTags || '').trim();
        return {
            style,
            prompt: [prose, cleanedTags].filter(Boolean).join(', '),
            negativePrompt: String(imageSettings.negativePrompt || '').trim(),
        };
    }

    const tags = scrubTags(
        [
            ...prefix.split(','),
            ...coreAppearance.split(','),
            ...String(wearing || '').split(','),
            ...String(sceneTags || '').split(','),
            location,
        ],
        banned,
        { strictCensor },
    );
    const { maxTags } = resolveImageBudgets(imageSettings.deepPromptPrefs);
    return {
        style,
        prompt: tags.slice(0, maxTags).join(', '),
        negativePrompt: String(imageSettings.negativePrompt || '').trim(),
    };
}
