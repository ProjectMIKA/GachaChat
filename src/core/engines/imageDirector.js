// ✨ GACHACHAT IMAGE DIRECTOR — OOB Camera Desk, 4 Prompting Styles, Deep Prompt Encoder & Scrubber ✨
// Full GachaSwipe parity (per-model deepPromptPrefs schema matches VS Code Den's denImageEngine.js).
// Deliberately excludes the experimental POV Positions Engine / Pose Packs.

export const PROMPTING_STYLES = Object.freeze({
    DANBOORU: 'danbooru',
    FLUX: 'flux',
    HYBRID_PERCHANCE: 'hybrid_perchance',
    CUSTOM: 'custom',
});

export const PROMPTING_STYLE_OPTIONS = Object.freeze([
    {
        id: PROMPTING_STYLES.DANBOORU,
        label: 'Danbooru Tags',
        badge: 'SD / SDXL / PONY',
        description: 'Best for SD1.5, SDXL, Illustrious, Pony, NoobAI, and anime tag-trained LoRAs. Keeps comma-separated booru tags.',
    },
    {
        id: PROMPTING_STYLES.FLUX,
        label: 'Flux / Natural Language',
        badge: 'FLUX / CHROMA',
        description: 'Best for pure FLUX, Chroma, HiDream, SANA, Lumina 2, and Qwen-Image. Converts tags into flowing natural prose.',
    },
    {
        id: PROMPTING_STYLES.HYBRID_PERCHANCE,
        label: 'Natural Language/Danbooru',
        badge: 'PERCHANCE HYBRID',
        description: 'Default for Perchance Cloud. Front-loads FLUX natural-language prose (with LEFT:/RIGHT: two-subject split) and appends unweighted Danbooru anchor tags underneath.',
    },
    {
        id: PROMPTING_STYLES.CUSTOM,
        label: 'Custom',
        badge: 'CUSTOM OOB DIRECTOR',
        description: 'Customize the exact instructions sent to the OOB Director when rewriting image prompts. (Warning: can break image prompting if misconfigured.)',
    },
]);

export const DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS = [
    'Rewrite these image tags into 2-3 vivid natural-language sentences for an AI image generator:',
    '{{TAGS}}',
    '',
    'Rules:',
    '- Preserve EVERY physical trait (hair, eyes, species, frame), outfit item, pose/expression, setting, and lighting.',
    '- If two subjects are interacting in the scene, prefix their spatial positions with LEFT: and RIGHT: lines first to prevent attribute bleed; omit LEFT:/RIGHT: for solo shots.',
    '- Describe character identity first, then clothing, pose/expression, background, and lighting/atmosphere.',
    '- Write natural English prose. NO underscores, NO comma-separated tag dumps, NO invented objects, NO XML/markdown.',
    '- Return ONLY JSON: {"prompt": "..."}',
].join('\n');

export const PHOTO_CONSENT_MODES = Object.freeze(['ask', 'auto', 'manual']);

export const SYSTEM_SCRUBBER_TAGS = Object.freeze(['phone', 'smartphone', '1girl', '1boy']);

export const TAG_SCRUBBER_PRESETS = Object.freeze({
    NO_MONSTERS: Object.freeze(['ears', 'tail', 'horns', 'wings', 'slime', 'scales', 'tentacles', 'claws', 'fur', 'monster']),
    NO_DEGEN_FACES: Object.freeze(['ahegao', 'drooling', 'messy', 'sweat', 'tears', 'heart pupils', 'heavy breathing']),
    NO_BDSM: Object.freeze(['collar', 'leash', 'chain', 'whip', 'blindfold', 'gag', 'piercing']),
});

export const DEFAULT_BANNED_TAGS = Object.freeze([
    'phone', 'smartphone', '1girl', '1boy',
    'drooling', 'messy', 'tears', 'heart pupils', 'heavy breathing', 'original', 'ahegao',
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

// ─── Deep Prompt Encoder Constants (parity with denImageEngine.js) ────────────
export const LONG_ENCODER_HINTS = /flux|schnell|perchance|sd3(?:\.5)?|sana|pixart|lumina[ _-]?2|qwen[ _-]?image|hidream|chroma|auraflow|hunyuan/i;
export const STEP_DISTILL_HINTS = /turbo|lightning|hyper|lcm|distill/i;

export const DEEP_PROMPT_TIERS = Object.freeze([77, 128, 256, 512]);
export const DEEP_PROMPT_EXTENDED = Object.freeze([1024, 2048]);
export const DEFAULT_DEEP_PROMPT_BUDGET = 256;
export const DEEP_PROMPT_AUTO_KEY = 'auto';
export const DEEP_PROMPT_MAX_BUDGET = 2048;
export const LEGACY_CORE_FLOOR = 8;

export const DEEP_ALLOC_SECTIONS = Object.freeze(['prefix', 'core', 'dynamic', 'outfit', 'pose', 'env', 'deep']);
export const DEEP_MIXER_SECTIONS = Object.freeze(['prefix', 'core', 'outfit', 'pose', 'env', 'deep']);
export const DEEP_ECONOMY_SECTIONS = Object.freeze(['outfit', 'pose', 'env', 'deep']);
export const SCENE_ENRICHMENT_MODES = Object.freeze(['off', 'pools', 'smart']);

export const ALLOC_PRESETS = Object.freeze({
    dynamic: Object.freeze({ label: 'DYNAMIC', desc: 'Scene-driven spending (recommended).' }),
    cinematic: Object.freeze({ label: 'CINEMATIC', desc: 'Leans camera angles, lighting, and atmosphere.' }),
    fashion: Object.freeze({ label: 'FASHION', desc: 'Leans wardrobe detail and fabric texture.' }),
    scenic: Object.freeze({ label: 'SCENIC', desc: 'Leans environment and vista depth.' }),
});

export const DIRECTOR_STYLES = Object.freeze(['dynamic', 'cinematic', 'fashion', 'scenic']);

const BUDGET_TABLE = {
    77: { prefix: 10, core: 8, dynamic: 12, outfit: 3, pose: 4, env: 4, deep: 0 },
    128: { prefix: 12, core: 10, dynamic: 16, outfit: 4, pose: 6, env: 6, deep: 5 },
    256: { prefix: 14, core: 12, dynamic: 22, outfit: 5, pose: 8, env: 8, deep: 8 },
    512: { prefix: 16, core: 16, dynamic: 30, outfit: 6, pose: 10, env: 10, deep: 12 },
};

// ─── Tag Weight & Hybrid Perchance / Custom OOB Helpers ───────────────────────
export function stripTagWeights(scrubbedDanbooruTags = '') {
    const raw = String(scrubbedDanbooruTags || '').trim();
    if (!raw) return '';
    return raw
        .split(',')
        .map((part) => {
            let t = String(part || '').trim();
            t = t.replace(/^[({[]+/, '').replace(/[)}\]]+$/, '');
            t = t.replace(/:\s*\d+(?:\.\d+)?\s*$/, '');
            t = t.replace(/^[({[]+/, '').replace(/[)}\]]+$/, '');
            return t.replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean)
        .join(', ');
}

export function composeHybridPerchancePrompt(fluxNaturalLanguageProse = '', scrubbedDanbooruTags = '') {
    const prose = String(fluxNaturalLanguageProse || '').trim();
    const cleanedTags = stripTagWeights(scrubbedDanbooruTags);
    if (!prose) return cleanedTags;
    if (!cleanedTags) return prose;
    if (prose.includes('\n\n') && prose.endsWith(cleanedTags)) return prose;
    return `${prose}\n\n${cleanedTags}`;
}

export function buildCustomOobAsk(rawTags = '', customInstructions = '') {
    const tpl = String(customInstructions || '').trim() || DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS;
    const hasPlaceholder = /\{\{\s*(?:TAGS|PROMPT)\s*\}\}|\{\s*(?:tags|prompt)\s*\}/i.test(tpl);
    let body = hasPlaceholder
        ? tpl.replace(/\{\{\s*(?:TAGS|PROMPT)\s*\}\}|\{\s*(?:tags|prompt)\s*\}/gi, rawTags)
        : `${tpl}\n\nImage Tags:\n${rawTags}`;
    if (!/return\s+only\s+json/i.test(body)) {
        body += '\n\nReturn ONLY JSON: {"prompt": "..."}';
    }
    return body;
}

// ─── Model Classification & Auto-Tuning ───────────────────────────────────────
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
            deepEnabled: true,
            label: 'PERCHANCE FLUX CHROMA // T5-512',
        };
    }
    if (low === 'openai-api' || low === 'openai' || classifyImageModel(id, modelName) === 'long_encoder') {
        return {
            modelClass: 'long_encoder',
            promptingStyle: PROMPTING_STYLES.FLUX,
            tokenBudget: 256,
            deepEnabled: true,
            label: 'LONG-ENCODER // T5/GEMMA/LLAMA',
        };
    }
    return {
        modelClass: 'clip_77',
        promptingStyle: PROMPTING_STYLES.DANBOORU,
        tokenBudget: 77,
        deepEnabled: false,
        label: 'CLIP-77 // SD1.5/SDXL/ILLUSTRIOUS/PONY',
    };
}

export function applyAutoEngineTuning(imageSettings = {}, modelId = 'auto', modelName = '') {
    const rec = getRecommendedImageEngineProfile(modelId, modelName);
    const base = { ...(imageSettings || {}) };
    const modelKey = String(modelId || DEEP_PROMPT_AUTO_KEY).trim() || DEEP_PROMPT_AUTO_KEY;
    const next = {
        ...base,
        selectedModel: modelKey,
    };
    if (modelKey === 'perchance-cloud') next.backend = 'perchance';
    else if (modelKey === 'openai-api') next.backend = 'openai';
    else if (modelKey && modelKey !== 'auto' && modelKey !== 'Default (Auto)') next.backend = 'layla';
    else next.backend = 'auto';

    if (base.autoTuneEnginePrefs !== false) {
        const existingPrefs = getDeepPromptPrefsForModel(base.deepPromptPrefs, modelKey);
        const prevMap = (base.deepPromptPrefs && typeof base.deepPromptPrefs === 'object' && !Array.isArray(base.deepPromptPrefs))
            ? { ...base.deepPromptPrefs }
            : {};
        // Remove legacy flat keys only when migrating to per-model map is not destructive
        next.promptingStylePrefs = {
            ...(base.promptingStylePrefs || {}),
            [modelKey]: rec.promptingStyle,
        };
        next.deepPromptPrefs = {
            ...prevMap,
            [modelKey]: {
                enabled: rec.deepEnabled,
                budget: rec.tokenBudget,
                style: existingPrefs.style,
                sceneMode: existingPrefs.sceneMode,
                alloc: existingPrefs.alloc,
            },
        };
    }
    return { imageSettings: next, recommended: rec, applied: base.autoTuneEnginePrefs !== false };
}

// ─── Deep Prompt Encoder Tier & Allocation Math ───────────────────────────────
function resolveTierRow(budget) {
    const n = Math.floor(Number(budget));
    const clamped = !Number.isFinite(n)
        ? 77
        : Math.max(77, Math.min(DEEP_PROMPT_MAX_BUDGET, n));
    if (BUDGET_TABLE[clamped]) return { tier: clamped, ...BUDGET_TABLE[clamped] };

    const anchors = DEEP_PROMPT_TIERS;
    for (let i = 0; i < anchors.length - 1; i += 1) {
        const lo = anchors[i];
        const hi = anchors[i + 1];
        if (clamped >= lo && clamped <= hi) {
            const t = (clamped - lo) / (hi - lo);
            const row = { tier: clamped };
            for (const k of DEEP_ALLOC_SECTIONS) {
                row[k] = Math.round(BUDGET_TABLE[lo][k] + (BUDGET_TABLE[hi][k] - BUDGET_TABLE[lo][k]) * t);
            }
            return row;
        }
    }
    const lo = anchors[anchors.length - 2];
    const hi = anchors[anchors.length - 1];
    const row = { tier: clamped };
    for (const k of DEEP_ALLOC_SECTIONS) {
        row[k] = Math.round(
            BUDGET_TABLE[hi][k] + ((BUDGET_TABLE[hi][k] - BUDGET_TABLE[lo][k]) / (hi - lo)) * (clamped - hi),
        );
    }
    row.prefix = Math.max(row.prefix, BUDGET_TABLE[hi].prefix);
    row.core = Math.max(row.core, LEGACY_CORE_FLOOR);
    for (const k of DEEP_ECONOMY_SECTIONS) row[k] = Math.max(1, row[k]);
    return row;
}

export function getDeepPromptPrefsForModel(deepPromptPrefs, modelKey = DEEP_PROMPT_AUTO_KEY) {
    const key = String(modelKey || DEEP_PROMPT_AUTO_KEY).trim() || DEEP_PROMPT_AUTO_KEY;
    const obj = deepPromptPrefs && typeof deepPromptPrefs === 'object' && !Array.isArray(deepPromptPrefs)
        ? deepPromptPrefs
        : null;
    const nested = obj && obj[key] && typeof obj[key] === 'object' && !Array.isArray(obj[key]) ? obj[key] : null;
    // Back-compat fallback for legacy flat { tokenBudget, directorStyle, sceneEnrichment, alloc }
    const isLegacyFlat = !nested && obj && ('tokenBudget' in obj || 'directorStyle' in obj || 'sceneEnrichment' in obj);
    const raw = nested || (isLegacyFlat ? obj : null);

    const budgetSrc = raw?.budget ?? raw?.tokenBudget;
    const budgetNum = Math.floor(Number(budgetSrc));
    const budget = Number.isFinite(budgetNum) && budgetNum >= 77
        ? Math.min(DEEP_PROMPT_MAX_BUDGET, budgetNum)
        : DEFAULT_DEEP_PROMPT_BUDGET;
    const enabled = nested
        ? Boolean(nested.enabled)
        : (isLegacyFlat ? budget > 77 : false);
    const styleSrc = raw?.style ?? raw?.directorStyle;
    const style = styleSrc && Object.prototype.hasOwnProperty.call(ALLOC_PRESETS, styleSrc)
        ? styleSrc
        : 'dynamic';
    const sceneSrc = raw?.sceneMode ?? raw?.sceneEnrichment;
    const sceneMode = SCENE_ENRICHMENT_MODES.includes(sceneSrc) ? sceneSrc : 'smart';
    const alloc = (raw?.alloc && typeof raw.alloc === 'object' && !Array.isArray(raw.alloc))
        ? { ...raw.alloc }
        : null;
    return { enabled, budget, style, sceneMode, alloc };
}

export function resolveImageBudgets(prefs = null) {
    const enabled = Boolean(prefs?.enabled);
    const targetTier = enabled ? (prefs?.budget || DEFAULT_DEEP_PROMPT_BUDGET) : 77;
    const base = resolveTierRow(targetTier);
    if (!enabled) return base;

    const style = prefs?.style || 'dynamic';
    if (!prefs?.alloc) {
        if (style === 'cinematic') {
            base.deep = Math.max(2, base.deep + 2);
            base.pose = Math.max(3, base.pose - 1);
            base.outfit = Math.max(2, base.outfit - 1);
        } else if (style === 'fashion') {
            base.outfit = Math.max(3, base.outfit + 2);
            base.env = Math.max(3, base.env - 1);
            base.deep = Math.max(1, base.deep - 1);
        } else if (style === 'scenic') {
            base.env = Math.max(3, base.env + 2);
            base.pose = Math.max(3, base.pose - 1);
            base.outfit = Math.max(2, base.outfit - 1);
        }
        return base;
    }

    // Custom zero-sum mixer allocation (with sacred 8-tag core floor)
    const poolTotal = DEEP_ECONOMY_SECTIONS.reduce((acc, k) => acc + base[k], 0);
    const next = { ...base };
    if (Number.isFinite(Number(prefs.alloc.prefix))) {
        next.prefix = Math.max(0, Math.min(32, Math.floor(Number(prefs.alloc.prefix))));
    }
    if (Number.isFinite(Number(prefs.alloc.core))) {
        next.core = Math.max(LEGACY_CORE_FLOOR, Math.min(24, Math.floor(Number(prefs.alloc.core))));
    }
    let spent = 0;
    for (const k of DEEP_ECONOMY_SECTIONS) {
        const rawVal = Number(prefs.alloc[k]);
        const wanted = Number.isFinite(rawVal) ? Math.max(0, Math.floor(rawVal)) : base[k];
        const allow = Math.max(0, Math.min(wanted, poolTotal - spent));
        next[k] = allow;
        spent += allow;
    }
    next.dynamic = Math.max(base.dynamic, next.outfit + next.pose + next.env + next.deep);
    return next;
}

export function stepDeepAlloc(currentBudgets, currentAlloc, tierBudget, section, delta) {
    const baseRow = resolveTierRow(tierBudget || currentBudgets?.tier || DEFAULT_DEEP_PROMPT_BUDGET);
    const poolTotal = DEEP_ECONOMY_SECTIONS.reduce((acc, k) => acc + baseRow[k], 0);
    const seed = currentAlloc && typeof currentAlloc === 'object'
        ? currentAlloc
        : {
            prefix: currentBudgets?.prefix ?? baseRow.prefix,
            core: currentBudgets?.core ?? baseRow.core,
            outfit: currentBudgets?.outfit ?? baseRow.outfit,
            pose: currentBudgets?.pose ?? baseRow.pose,
            env: currentBudgets?.env ?? baseRow.env,
            deep: currentBudgets?.deep ?? baseRow.deep,
        };
    const next = {
        prefix: Math.max(0, Math.min(32, Math.floor(Number(seed.prefix ?? baseRow.prefix)))),
        core: Math.max(LEGACY_CORE_FLOOR, Math.min(24, Math.floor(Number(seed.core ?? baseRow.core)))),
        outfit: Math.max(0, Math.floor(Number(seed.outfit ?? baseRow.outfit))),
        pose: Math.max(0, Math.floor(Number(seed.pose ?? baseRow.pose))),
        env: Math.max(0, Math.floor(Number(seed.env ?? baseRow.env))),
        deep: Math.max(0, Math.floor(Number(seed.deep ?? baseRow.deep))),
    };
    const step = Number(delta) >= 0 ? 1 : -1;
    if (section === 'prefix') {
        next.prefix = Math.max(0, Math.min(32, next.prefix + step));
    } else if (section === 'core') {
        next.core = Math.max(LEGACY_CORE_FLOOR, Math.min(24, next.core + step));
    } else if (DEEP_ECONOMY_SECTIONS.includes(section)) {
        const otherSpent = DEEP_ECONOMY_SECTIONS
            .filter((k) => k !== section)
            .reduce((acc, k) => acc + next[k], 0);
        const maxAllowed = Math.max(0, poolTotal - otherSpent);
        next[section] = Math.max(0, Math.min(maxAllowed, next[section] + step));
    }
    return next;
}

export function estimatePromptTokens(tagList) {
    const items = Array.isArray(tagList)
        ? tagList
        : String(tagList || '').split(',').map((t) => t.trim()).filter(Boolean);
    if (items.length === 0) return 0;
    let total = 0;
    for (const tag of items) {
        const words = String(tag || '').trim().split(/\s+/).filter(Boolean).length;
        total += Math.max(1, words) + 1;
    }
    return total;
}

// ─── Photo Envelope & Consent Gate ────────────────────────────────────────────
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
    const style = prefs[model] || prefs.auto || (model.toLowerCase().includes('perchance') ? PROMPTING_STYLES.HYBRID_PERCHANCE : PROMPTING_STYLES.DANBOORU);
    return Object.values(PROMPTING_STYLES).includes(style) ? style : PROMPTING_STYLES.DANBOORU;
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
    const seedTags = [character?.coreAppearance, wearing, location, hint].filter(Boolean).join(', ');
    if (style === PROMPTING_STYLES.CUSTOM) {
        return buildCustomOobAsk(seedTags || character?.name || 'character portrait', customInstructions);
    }
    const baseLines = [
        'You are an OOB Camera Desk Director authoring a single vivid image prompt directly from the live chat moment.',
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
    modelId = '',
    strictCensor = false,
} = {}) {
    const modelKey = String(modelId || imageSettings.selectedModel || DEEP_PROMPT_AUTO_KEY).trim() || DEEP_PROMPT_AUTO_KEY;
    const style = resolvePromptingStyle({ ...imageSettings, selectedModel: modelKey });
    const deepPrefs = getDeepPromptPrefsForModel(imageSettings.deepPromptPrefs, modelKey);
    const budgets = resolveImageBudgets(deepPrefs);
    const useLocalDreamPrefix = Boolean(imageSettings.useLocalDreamPrefix);
    const rawPrefixParts = String(imageSettings.imagePrefix ?? DEFAULT_IMAGE_PREFIX)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    const prefixParts = useLocalDreamPrefix ? [] : rawPrefixParts.slice(0, budgets.prefix);
    const prefixScrubSet = useLocalDreamPrefix
        ? new Set(rawPrefixParts.map((t) => t.toLowerCase()))
        : new Set();

    const dropPrefixDupes = (tags) => (
        prefixScrubSet.size === 0 ? tags : tags.filter((t) => !prefixScrubSet.has(t.toLowerCase()))
    );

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
        const anchorTags = dropPrefixDupes(
            scrubTags(
                [...prefixParts, ...coreAppearance.split(','), ...String(wearing || '').split(','), location],
                banned,
                { strictCensor },
            ),
        ).join(', ');
        const prose = String(sceneTags || '').trim();
        return {
            style,
            prompt: composeHybridPerchancePrompt(prose, anchorTags),
            negativePrompt: String(imageSettings.negativePrompt || '').trim(),
        };
    }

    const coreTags = dropPrefixDupes(
        coreAppearance.split(',').map((s) => s.trim()).filter(Boolean),
    ).slice(0, Math.max(LEGACY_CORE_FLOOR, budgets.core));
    const bodyTags = dropPrefixDupes(
        scrubTags(
            [
                ...String(wearing || '').split(','),
                ...String(sceneTags || '').split(','),
                location,
            ],
            banned,
            { strictCensor },
        ),
    ).slice(0, Math.max(budgets.dynamic, budgets.outfit + budgets.pose + budgets.env + budgets.deep));

    const combined = [...prefixParts, ...coreTags, ...bodyTags];
    return {
        style,
        prompt: combined.join(', '),
        negativePrompt: String(imageSettings.negativePrompt || '').trim(),
    };
}
