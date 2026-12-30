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

export const PHOTO_CONSENT_MODES = Object.freeze(['ask', 'auto', 'manual', 'off']);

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
    photoTags: 'PHOTO TAG PASS',
    scene_build: 'SCENE BUILDER',
    sceneBuild: 'SET DRESSER',
    flux_rewrite: 'FLUX REWRITE',
    fluxConvert: 'FLUX REWRITE',
    memory_log: 'MEMORY LOG',
    memoryExtract: 'MEMORY EXTRACT',
    compactor: 'COMPACTOR',
    geofence: 'GEOFENCE JUDGE',
    locationArbiter: 'LOCATION ARBITER',
    locationReconcile: 'GEOFENCE JUDGE',
    meow_compile: 'M.E.O.W. COMPILE',
    meowCompile: 'M.E.O.W. COMPILE',
    schedulePlaces: 'PLACE ANNOTATOR',
    soulGrowth: 'SOUL GROWTH',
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

// ─── Universal Tag Scrubber, Directive Decoder & Live Stream Filter ──────────
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SCRUB_MEMORY_KEYS = [
    'memory', 'memories', 'new_memory', 'new_memories', 'memory_update', 'update_memory',
    'memory_log', 'saved_memory', 'save_memory', 'remember', 'remember_this', 'memorize',
    'mental_note', 'note_to_self', 'long_term_memory', 'longterm_memory', 'core_memory',
    'permanent_memory', 'important', 'fact', 'facts',
];
const SCRUB_LOCATION_KEYS = ['location', 'current_location', 'location_update', 'update_location'];
const SCRUB_WARDROBE_KEYS = ['wardrobe', 'wardrobe_addition', 'wardrobe_update', 'new_outfit', 'outfit', 'outfit_update', 'clothing', 'clothes'];
const SCRUB_ROUTINE_KEYS = ['routine', 'routine_update', 'life_event', 'schedule', 'schedule_update', 'update_schedule'];
const SCRUB_VIP_KEYS = ['drop_vip', 'drop_vip_set', 'vip_drop', 'vip_set_drop'];
const SCRUB_IMAGE_KEYS = ['image', 'image_prompt', 'image_tags', 'image_request', 'photo', 'photo_prompt', 'photo_request', 'pic', 'picture', 'selfie', 'img', 'danbooru', 'danbooru_tags', 'tags', 'prompt'];

const SCRUB_ALL_KEYS = [
    ...SCRUB_MEMORY_KEYS,
    ...SCRUB_LOCATION_KEYS,
    ...SCRUB_WARDROBE_KEYS,
    ...SCRUB_ROUTINE_KEYS,
    ...SCRUB_VIP_KEYS,
    ...SCRUB_IMAGE_KEYS,
];

const SCRUB_CATEGORY_BY_KEY = new Map();
SCRUB_MEMORY_KEYS.forEach((k) => SCRUB_CATEGORY_BY_KEY.set(k, 'memory'));
SCRUB_LOCATION_KEYS.forEach((k) => SCRUB_CATEGORY_BY_KEY.set(k, 'location'));
SCRUB_WARDROBE_KEYS.forEach((k) => SCRUB_CATEGORY_BY_KEY.set(k, 'wardrobe'));
SCRUB_ROUTINE_KEYS.forEach((k) => SCRUB_CATEGORY_BY_KEY.set(k, 'routine'));
SCRUB_VIP_KEYS.forEach((k) => SCRUB_CATEGORY_BY_KEY.set(k, 'vip'));
SCRUB_IMAGE_KEYS.forEach((k) => SCRUB_CATEGORY_BY_KEY.set(k, 'image'));

const SCRUB_LABEL_ALT = SCRUB_ALL_KEYS
    .map((k) => k.split('_').map(escapeRe).join('[\\s_-]+'))
    .join('|');

const DIRECTIVE_PROBE = /[[{<【（《(]|\*{1,2}[ \t]*[A-Za-z][A-Za-z_\- ]{0,50}:|(?:^|\n)[ \t]*(?:[-•>]+[ \t]*)?\*{0,2}[A-Za-z][A-Za-z_\- ]{0,50}:|(?:sent a photo|shared an image) depicting/i;

const BRACKET_DIRECTIVE_REGEX = new RegExp(
    '(\\[\\[|\\[|\\{\\{|\\{|\\(\\(|\\(|【|《|<<|<)'
    + '[ \\t]*((?:' + SCRUB_LABEL_ALT + ')(?:s)?)(?![a-zA-Z])[ \\t]*'
    + '[:\\-]\\s*'
    + '([\\s\\S]*?)'
    + '(\\]\\]|\\]|\\}\\}|\\}|\\)\\)|\\)|】|》|>>|>)',
    'gi',
);
const BOLD_DIRECTIVE_REGEX = new RegExp(
    '\\*\\*[ \\t]*((?:' + SCRUB_LABEL_ALT + ')(?:s)?)(?![a-zA-Z])[ \\t]*[:\\-][ \\t]*\\*\\*[ \\t]*([^\\n]*)',
    'gi',
);
const ASTERISK_DIRECTIVE_REGEX = new RegExp(
    '\\*[ \\t]*((?:' + SCRUB_LABEL_ALT + ')(?:s)?)(?![a-zA-Z])[ \\t]*[:\\-][ \\t]*([^*\\n]{0,240}?)\\s*\\*',
    'gi',
);
const LINE_DIRECTIVE_REGEX = new RegExp(
    '(?:^|\\n)[ \\t]*(?:[-•>]+[ \\t]+)?((?:' + SCRUB_LABEL_ALT + ')(?:s)?)(?![a-zA-Z])[ \\t]*:[ \\t]*([^\\n]+)',
    'gi',
);
const NOISE_PAYLOAD_REGEX = /^(?:none|null|nil|n\/?a|undefined|false|true|yes|no|[-–—_*=.\s]+)$/i;
const SYSTEM_EVENT_DIRECTIVE_REGEX = /(?:<[/\\]?System[._\s-]Event[^>]*>)?\s*(?:The character\s+)?(?:sent a photo|shared an image)\s+depicting:\s*([\s\S]*?)(?:<\/(?:System[._\s-]Event|[a-zA-Z0-9_.-]+)>|(?:\r?\n){2,}|$)/gi;

function classifyDirectiveLabel(rawLabel) {
    const key = String(rawLabel || '').toLowerCase().replace(/[\s-]+/g, '_').replace(/[^a-z_]/g, '').replace(/_+$/, '');
    if (SCRUB_CATEGORY_BY_KEY.has(key)) return SCRUB_CATEGORY_BY_KEY.get(key);
    if (key.endsWith('s') && SCRUB_CATEGORY_BY_KEY.has(key.slice(0, -1))) return SCRUB_CATEGORY_BY_KEY.get(key.slice(0, -1));
    return null;
}

function cleanDirectivePayload(payload) {
    let p = String(payload || '').trim();
    if (!p) return '';
    p = p.replace(/^[\s"'`]+/, '').replace(/[\s"'`]+$/, '').trim();
    p = p.replace(/^[\]}>)】》\s]+/, '').replace(/[[{<(《【\s]+$/, '').trim();
    if (!p || NOISE_PAYLOAD_REGEX.test(p)) return '';
    return p;
}

export function extractBracketDirectives(text) {
    const result = {
        clean: String(text || ''),
        memory: '',
        location: '',
        wardrobe: '',
        routine: '',
        vip: '',
        imageTags: '',
        systemEventImageTags: '',
    };
    if (!text || !DIRECTIVE_PROBE.test(text)) return result;

    let work = String(text);
    const absorb = (category, rawPayload, { fromSystemEvent = false } = {}) => {
        const p = (category === 'vip' && /^(?:true|false)\s*$/i.test(String(rawPayload || '').trim()))
            ? String(rawPayload).trim().toLowerCase()
            : cleanDirectivePayload(rawPayload);
        if (!p) return;
        if (category === 'memory') result.memory += `${p}\n`;
        else if (category === 'location') result.location += `${p}\n`;
        else if (category === 'wardrobe') result.wardrobe += `${p}\n`;
        else if (category === 'routine') result.routine += `${p}\n`;
        else if (category === 'vip') result.vip += `${p}\n`;
        else if (category === 'image') {
            result.imageTags += `${p}\n`;
            if (fromSystemEvent) result.systemEventImageTags += `${p}\n`;
        }
    };

    work = work.replace(SYSTEM_EVENT_DIRECTIVE_REGEX, (_match, payload) => {
        absorb('image', payload, { fromSystemEvent: true });
        return '';
    });
    work = work.replace(/<System[._\s-]Event\b[^>]*>[\s\S]*?<\/System[._\s-]Event\s*>/gi, '');
    work = work.replace(/<System[._\s-]Event\b[^>]*>[\s\S]*$/gi, '');
    work = work.replace(/<\/?System[._\s-]Event[^>]*>/gi, '');

    work = work.replace(BRACKET_DIRECTIVE_REGEX, (match, _opener, label, payload) => {
        const category = classifyDirectiveLabel(label);
        if (!category) return match;
        absorb(category, payload);
        return '';
    });
    work = work.replace(BOLD_DIRECTIVE_REGEX, (match, label, payload) => {
        const category = classifyDirectiveLabel(label);
        if (!category) return match;
        absorb(category, payload);
        return '';
    });
    work = work.replace(ASTERISK_DIRECTIVE_REGEX, (match, label, payload) => {
        const category = classifyDirectiveLabel(label);
        if (!category) return match;
        absorb(category, payload);
        return '';
    });
    work = work.replace(LINE_DIRECTIVE_REGEX, (match, label, payload) => {
        const category = classifyDirectiveLabel(label);
        if (!category) return match;
        absorb(category, payload);
        return '';
    });

    result.imageTags = result.imageTags.replace(/\n/g, ', ').replace(/,\s*,/g, ',').replace(/,\s*$/, '').trim();
    result.systemEventImageTags = result.systemEventImageTags.replace(/\n/g, ', ').replace(/,\s*,/g, ',').replace(/,\s*$/, '').trim();
    result.clean = work;
    return result;
}

export function scrubNakedTagLines(text) {
    if (!text || text.indexOf(',') === -1) return text || '';
    const isStrictTag = /^[a-z0-9]+(?:_[a-z0-9]+)+$/;
    const isTagShapedLine = (line) => {
        const t = line.trim();
        if (!t || t.length > 160) return false;
        if (/^(?:image\s*prompt|tags?|prompt)\s*[:-]/i.test(t)) return true;
        if (/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]/u.test(t)) return false;
        if (/[.!?"'()[\]{}]/.test(t.replace(/_/g, ''))) return false;
        return t === t.toLowerCase();
    };
    const isNakedTagBlock = (blockText) => {
        const segs = blockText.split(',').map((s) => s.trim()).filter(Boolean);
        if (segs.length < 2) return false;
        if (/^(?:image\s*prompt|tags?|prompt)\s*[:-]/i.test(blockText)) return true;
        if (segs.some((s) => isStrictTag.test(s)) && segs.length >= 3) return true;
        if (/^selfie\b/i.test(blockText) && segs.some((s) => s.split(/\s+/).length >= 2 || isStrictTag.test(s))) return true;
        return false;
    };
    const lines = String(text).split('\n');
    let start = lines.length;
    while (start > 0 && (lines.length - start) < 4 && isTagShapedLine(lines[start - 1])) start -= 1;
    if (start >= lines.length) return String(text);
    const block = lines.slice(start).join(' ').replace(/,\s*$/, '');
    if (isNakedTagBlock(block)) return lines.slice(0, start).join('\n').replace(/[ \t]+$/, '');
    return String(text);
}

const KNOWN_MACHINE_TAGS = [
    'think', 'thought',
    'send_image', 'send-image', 'send_photo', 'send-photo', 'sendimage',
    'image_prompt', 'image-prompt', 'photo_prompt', 'image_tags', 'image_url',
    'photo_request', 'image_request',
    'outfit', 'pose_and_expression', 'environment',
    'heat', 'current_location', 'wardrobe_addition', 'routine_update', 'memory',
    'System_Event', 'System.Event',
    'drop_vip_set', 'battle_status', 'dream_state', 'paws_update',
    'reply', 'speaker', 'message',
    'image', 'pic', 'img', 'photo',
];
const KNOWN_MACHINE_TAG_ALT = KNOWN_MACHINE_TAGS.map(escapeRe).join('|');
const KNOWN_CLOSED_TAG_RE = new RegExp(`<(?:${KNOWN_MACHINE_TAG_ALT})\\b[^>]*>[\\s\\S]*?<\\/(?:${KNOWN_MACHINE_TAG_ALT})\\s*>`, 'gi');
const KNOWN_OPEN_TAG_RE = new RegExp(`<(?:${KNOWN_MACHINE_TAG_ALT})\\b[^>]*>[\\s\\S]*$`, 'gi');

export function scrubXmlTags(text) {
    let out = String(text ?? '');
    if (!out) return '';
    out = out.replace(KNOWN_CLOSED_TAG_RE, '');
    out = out.replace(KNOWN_OPEN_TAG_RE, '');
    out = out.replace(/<([a-zA-Z][a-zA-Z0-9_.:-]*)(?:\s+[^>]*)?>[\s\S]*?<\/\1\s*>/gi, '');
    out = out.replace(/<\/?[a-zA-Z][a-zA-Z0-9_.:-]*(?:\s+[^>]*)?\/?>/gi, '');
    out = out.replace(/<\/?[a-zA-Z][a-zA-Z0-9_.:-]*[^>]*$/g, '');
    out = out.replace(/\[(?:IMG|IMAGE|PIC|URL|SEND_PHOTO)\]/gi, '');
    return out;
}

export function scrubAssistantReply(rawText, { stripAsterisks = false } = {}) {
    const raw = String(rawText ?? '').replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n');
    const bracket = extractBracketDirectives(raw);
    let clean = scrubXmlTags(bracket.clean);
    clean = scrubNakedTagLines(clean);
    if (stripAsterisks) clean = clean.replace(/\*[^*\n]*\*/g, '');
    clean = clean.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return {
        clean,
        memory: bracket.memory.trim(),
        location: bracket.location.trim(),
        wardrobe: bracket.wardrobe.trim(),
        routine: bracket.routine.trim(),
        vip: bracket.vip.trim(),
        imageTags: bracket.imageTags.trim(),
        systemEventImageTags: bracket.systemEventImageTags.trim(),
    };
}

const REASONING_TAG_NAMES = new Set(['think', 'thought']);
const MAX_OPEN_TAG_BUFFER = 120;

export function createProseStreamFilter({ onReasoning, rawStream = false } = {}) {
    let pending = '';
    let activeTag = null;
    let trimLeadingAfterTag = false;

    function shouldInterceptTag(tagName) {
        if (!tagName) return false;
        if (rawStream) return REASONING_TAG_NAMES.has(tagName);
        return true;
    }

    function process(flushAll = false) {
        let emit = '';
        while (pending.length > 0) {
            if (activeTag) {
                const closeRe = new RegExp(`<\\/${escapeRe(activeTag.name)}\\s*>`, 'i');
                const match = closeRe.exec(pending);
                if (match) {
                    if (activeTag.isReasoning && match.index > 0) {
                        try { onReasoning?.(pending.slice(0, match.index)); } catch { /* ignore */ }
                    }
                    const shouldTrim = activeTag.trimAfter;
                    pending = pending.slice(match.index + match[0].length);
                    activeTag = null;
                    if (shouldTrim) trimLeadingAfterTag = true;
                    continue;
                }
                if (flushAll) {
                    if (activeTag.isReasoning && pending) {
                        try { onReasoning?.(pending); } catch { /* ignore */ }
                    }
                    pending = '';
                    break;
                }
                const lastLt = pending.lastIndexOf('<');
                if (lastLt !== -1 && (pending.length - lastLt) < (activeTag.name.length + 12)) {
                    const tail = pending.slice(lastLt);
                    const prefixOfClose = `</${activeTag.name}`;
                    const lowerTail = tail.toLowerCase();
                    const isPartialClose = lowerTail.length === 1
                        || prefixOfClose.startsWith(lowerTail)
                        || (lowerTail.startsWith(prefixOfClose) && /^\s*$/.test(lowerTail.slice(prefixOfClose.length)));
                    if (isPartialClose) {
                        if (activeTag.isReasoning && lastLt > 0) {
                            try { onReasoning?.(pending.slice(0, lastLt)); } catch { /* ignore */ }
                        }
                        pending = tail;
                        break;
                    }
                }
                if (activeTag.isReasoning) {
                    try { onReasoning?.(pending); } catch { /* ignore */ }
                }
                pending = '';
                break;
            }

            if (trimLeadingAfterTag) {
                const trimmed = pending.replace(/^[\s\r\n]+/, '');
                if (trimmed.length === 0) { pending = ''; break; }
                pending = trimmed;
                trimLeadingAfterTag = false;
            }

            const ltIdx = pending.indexOf('<');
            if (ltIdx === -1) { emit += pending; pending = ''; break; }
            if (ltIdx > 0) { emit += pending.slice(0, ltIdx); pending = pending.slice(ltIdx); }
            if (pending.length === 1) {
                if (flushAll) { emit += pending; pending = ''; }
                break;
            }
            if (!/[a-zA-Z/]/.test(pending[1])) {
                emit += '<';
                pending = pending.slice(1);
                continue;
            }
            const gtIdx = pending.indexOf('>');
            if (gtIdx === -1) {
                if (flushAll || pending.indexOf('\n') !== -1 || pending.length > MAX_OPEN_TAG_BUFFER) {
                    emit += pending;
                    pending = '';
                }
                break;
            }
            const rawTag = pending.slice(0, gtIdx + 1);
            const tagMatch = /^<(\/?)([a-zA-Z][a-zA-Z0-9_.:-]*)(?:\s[^>]*)?(\/?)>$/.exec(rawTag);
            if (!tagMatch) {
                emit += '<';
                pending = pending.slice(1);
                continue;
            }
            const isClosing = tagMatch[1] === '/';
            const tagName = tagMatch[2].toLowerCase();
            const isSelfClosing = tagMatch[3] === '/';
            if (!shouldInterceptTag(tagName)) {
                emit += rawTag;
                pending = pending.slice(gtIdx + 1);
                continue;
            }
            pending = pending.slice(gtIdx + 1);
            if (isClosing || isSelfClosing) continue;
            const isReasoning = REASONING_TAG_NAMES.has(tagName);
            activeTag = { name: tagName, isReasoning, trimAfter: isReasoning };
        }
        return emit;
    }

    return {
        push(chunk) {
            if (chunk) pending += String(chunk);
            return process(false);
        },
        flush() {
            return process(true);
        },
    };
}

export const PHOTO_CONTRACT_OOB = [
    '[IMAGE SHARING]',
    'You can share a visual moment, snapshot, or selfie from the scene when it feels right — most turns are just normal conversation without images.',
    '- Normal message (no image): append <send_image>false</send_image> at the very end of your response.',
    '- Sharing an image (when asked, when showing what you are doing, or when a moment genuinely calls for it): append <send_image>true</send_image> at the very end of your response. The camera desk handles the image tags — do NOT write tags, prompts, or camera directions yourself.',
    '- AGREEMENT: never describe sending or showing an image unless you output <send_image>true</send_image>.',
    '- NEVER write <System_Event> tags or "Shared an image depicting:" lines — ONLY use <send_image>true</send_image> to send a photo.',
].join('\n');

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
    const raw = String(rawText || '');
    let wantsPhoto = false;
    let sendImageVerdict = '';
    let hint = '';
    let salvagedFromHallucination = false;

    const closedPromptMatch = /<(?:image_prompt|image-prompt|photo_prompt)\b[^>]*>([\s\S]*?)<\/(?:image_prompt|image-prompt|photo_prompt)\s*>/i.exec(raw);
    const hadClosedImagePrompt = Boolean(closedPromptMatch);
    let rawImagePrompt = closedPromptMatch ? String(closedPromptMatch[1] || '').trim() : '';
    if (!hadClosedImagePrompt) {
        const openMatch = /<(?:image_prompt|image-prompt|photo_prompt)\b[^>]*>([\s\S]*)$/i.exec(raw);
        if (openMatch) {
            rawImagePrompt = String(openMatch[1] || '').replace(/<\/?(?:send_image|heat)\b[^>]*>[\s\S]*$/i, '').trim();
        }
    }

    let text = raw.replace(/<send_image(?:\s+reason\s*=\s*["']([^"']*)["'])?\s*(?:\/>|>([\s\S]*?)<\/send_image\s*>)/gi, (_m, attr, body) => {
        const inner = String(body || attr || '').trim();
        if (/^(?:false|no|0)$/i.test(inner)) {
            sendImageVerdict = 'false';
            wantsPhoto = false;
        } else if (/^(?:true|yes|1)$/i.test(inner)) {
            sendImageVerdict = 'true';
            wantsPhoto = true;
        } else {
            sendImageVerdict = 'true';
            wantsPhoto = true;
            if (inner) hint = inner.slice(0, 400);
        }
        return '';
    });

    text = text
        .replace(/<send_image\b[^>]*>[\s\S]*$/gi, '')
        .replace(/<(?:image_prompt|image-prompt|photo_prompt)\b[^>]*>[\s\S]*?<\/(?:image_prompt|image-prompt|photo_prompt)\s*>/gi, '')
        .replace(/<(?:image_prompt|image-prompt|photo_prompt)\b[^>]*>[\s\S]*$/gi, '')
        .replace(/<\/?(?:outfit|pose_and_expression|environment)\b[^>]*>/gi, '');

    if (rawImagePrompt && !hint) {
        const outfit = /<outfit\b[^>]*>([\s\S]*?)<\/outfit\s*>/i.exec(rawImagePrompt)?.[1]?.trim() || '';
        const pose = /<pose_and_expression\b[^>]*>([\s\S]*?)<\/pose_and_expression\s*>/i.exec(rawImagePrompt)?.[1]?.trim() || '';
        const env = /<environment\b[^>]*>([\s\S]*?)<\/environment\s*>/i.exec(rawImagePrompt)?.[1]?.trim() || '';
        hint = (outfit || pose || env) ? [outfit, pose, env].filter(Boolean).join(', ') : rawImagePrompt;
    }

    const bracket = extractBracketDirectives(text);
    if (!hadClosedImagePrompt && !hint && bracket.imageTags && sendImageVerdict !== 'false') {
        hint = bracket.imageTags.slice(0, 400);
        wantsPhoto = true;
        salvagedFromHallucination = true;
    }

    const cleanText = scrubNakedTagLines(scrubXmlTags(bracket.clean))
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    return {
        wantsPhoto,
        sendImageVerdict,
        hint,
        salvagedFromHallucination,
        cleanText,
    };
}

export function decideSendsPhoto({ userText = '', envelopeWantsPhoto = false, selfieAutonomy = true, proactiveSelfies = false } = {}) {
    if (isPhotoRequestMessage(userText)) return { send: true, reason: 'user_request' };
    if (envelopeWantsPhoto) {
        if (!selfieAutonomy) return { send: false, reason: 'autonomy_disabled' };
        return { send: true, reason: 'character_envelope' };
    }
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

export const MIKA_NUDE_REQ_RE = /\b(?:nude|naked|completely\s+nude|fully\s+nude|butt\s*naked|stark\s+naked|undressed|unclothed|no\s+clothes|nothing\s+on|in\s+the\s+buff|birthday\s+suit|fully\s+exposed|bare\s+body|all\s+clothes\s+off|clothes\s+off|strip(?:ped|ping)?\s+(?:naked|bare|everything|down\s+to\s+nothing)|kick(?:ed|ing)?\s+(?:off\s+)?(?:my|her|the)\s+(?:clothes|shorts\s+and\s+panties|panties\s+and\s+shorts))\b/i;
export const MIKA_TOPLESS_REQ_RE = /\b(?:topless|bare\s+breasts?|exposed\s+breasts?|breasts?\s+out|tits\s+out|boobs\s+out|shirt\s+off|top\s+off|tee\s+off|hoodie\s+off|bra\s+off|braless|no\s+bra|no\s+shirt|no\s+top|peeled?\s+off\s+(?:my|her|the)\s+(?:shirt|top|tee|hoodie|sweater))\b/i;
export const MIKA_BOTTOMLESS_REQ_RE = /\b(?:bottomless|no\s+pants|no\s+shorts|no\s+skirt|no\s+panties|no\s+underwear|pants\s+off|shorts\s+off|skirt\s+off|panties\s+off|underwear\s+off|kick(?:ed|ing)?\s+(?:my|her|the)\s+(?:shorts|pants|skirt|panties)\b|slip(?:ped|ping)?\s+off\s+(?:my|her|the)\s+(?:shorts|pants|skirt|panties)|pulled?\s+down\s+(?:my|her|the)\s+(?:shorts|pants|skirt|panties)|without\s+(?:shorts|pants|skirt|panties|underwear))\b/i;
export const MIKA_UNDERGARMENT_REQ_RE = /\b(?:panties|panty|underwear|undergarments|bra|lingerie|thong|pantyshot|panty-shot|upskirt|skirt\s+lift|lifting\s+skirt)\b/i;
export const MIKA_TEASE_TAG_RE = /\b(?:revealing|cleavage|bare shoulders|navel|midriff|crop top|unbuttoned|lingerie|bra|panties|underwear|see-through|swimsuit|bikini|upskirt|pantyshot|thighhighs|exposed skin)\b/i;
export const TOP_CLOTHING_RE = /\b(?:shirt|t-?shirt|tee|cropped\s+tee|crop\s+top|tank\s+top|hoodie|sweater|cardigan|blouse|jacket|coat|vest|camisole|bra|bralette|sports\s+bra|top\b|upper\s+clothes)\b/i;
export const BOTTOM_CLOTHING_RE = /\b(?:shorts|pants|jeans|skirt|joggers|trousers|leggings|panties|underwear|thong|bottoms?|lower\s+clothes)\b/i;
export const OUTERWEAR_TAG_RE = /\b(?:dress|skirt|shirt|t-?shirt|tee|cropped\s+tee|blouse|uniform|jacket|coat|hoodie|sweater|cardigan|vest|pants|jeans|shorts|joggers|apron|kimono|yukata|robe|gown|suit|pajamas|loungewear|corset|maid|leotard|bodysuit|cape|cloak|armor|tunic|sarong|tank\s+top|crop\s+top|camisole|sleeveless|clothes|clothing|outfit|dressed)\b/i;
// Deliberately excludes `collar` / `silver bell collar` so signature collars stay protected.
export const MIKA_CLOTHING_TAG_RE = /\b(?:dress|skirt|shirt|t-?shirt|tee|cropped\s+tee|blouse|uniform|jacket|coat|hoodie|sweater|cardigan|vest|pants|jeans|shorts|joggers|apron|kimono|yukata|robe|gown|suit|pajamas|pantyhose|socks|shoes|boots|heels|sandals|sneakers|gloves|scarf|clothes|clothing|outfit|loungewear|corset|maid|leotard|bodysuit|cape|cloak|armor|tunic|sarong|tank\s+top|crop\s+top|camisole|sleeveless|undergarments|panties|bra|bralette|lingerie|underwear|thong|bikini|swimsuit)\b/i;

const UNDRESS_NEGATION_RE = /\b(?:not|never|don'?t|won'?t|can'?t|wouldn'?t|no\s+way|refuse\s+to|without\s+being|not\s+even)\s+(?:[a-z']+\s+){0,2}$/i;
const REDRESSED_RE = /\b(?:got\s+dressed|put\s+(?:my|her|the)\s+clothes\s+back\s+on|putting\s+(?:my|her|the)\s+clothes\s+back\s+on|dressed\s+again|back\s+in\s+(?:my|her)\s+clothes)\b/i;
const EXPLICIT_GENITAL_RE = /\b(?:penis|dick|cock|futa|futanari|gutanari|phallus|testicles|ballsack|erection|erect penis|huge penis|small penis|pussy|vagina|cameltoe|clitoris|anus|anal)\b/i;
const EXPLICIT_NAKED_RE = /\b(?:nude|naked|topless|bottomless|nipples?|pussy|vagina|penis|cock|cum|sex|ahegao|nsfw|explicit|uncensored|spread_legs|masturbat\w*)\b/i;
const ANATOMY_SPREAD_RE = /\b(?:spread\s+legs|legs\s+spread|legs\s+up|spread\s+(?:pussy|anus|vagina)|pussy\s+drop|crotch(?:less)?|all\s+fours|doggystyle|doggy\s+style|missionary|from\s+behind|from\s+below|panty\s*shot|upskirt|skirt\s+lift|lifting\s+skirt|exposed\s+(?:pussy|vagina|crotch|anus)|wide\s+open)\b/i;
const ANATOMY_CAMELTOE_RE = /\b(?:cameltoe|camel\s+toe|tight\s+(?:pants|leggings|shorts|jeans|swimsuit|bodysuit))\b/i;
const ANATOMY_EXTREME_RE = /\b(?:sex|creampie|penetration|oral|fellatio|cunnilingus|cum|masturbat\w*|doggystyle|all\s+fours)\b/i;
const KEEP_PANTIES_RE = /\b(?:panties\s+still\s+on|still\s+wearing\s+panties|kept\s+(?:my|her)\s+panties\s+on|only\s+(?:my|her)\s+panties|in\s+(?:my|her)\s+panties)\b/i;
const PANTIES_OFF_RE = /\b(?:panties\s+off|no\s+panties|kicked?\s+off\s+(?:my|her)\s+panties|slipped?\s+off\s+(?:my|her)\s+panties|without\s+panties|stripped?\s+(?:my|her)\s+panties)\b/i;
const UNDRESS_DESCRIPTOR_RE = /^(?:nude|naked|completely\s+nude|fully\s+nude|topless|bottomless|undressed|unclothed)$/i;
const ANATOMY_TAG_RE = /^(?:nipples?|areolae?|pussy|vagina|anus|penis|erect\s+penis|bare\s+breasts?|bare\s+skin|futanari|cameltoe)$/i;
const CAMERA_FRAMING_RE = /\b(?:pov|first person view|pov hands|pov legs|pov crotch|from below|from above|from behind|view from behind|directly above|eye level|close up|close-up|upper body(?: focus)?|cowboy shot|portrait|dutch angle|wide shot|full body|selfie|front view|three-quarter view|over-the-shoulder shot|looking back|dynamic angle|foreshortening|cinematic angle|cinematic composition|low angle|high angle|profile|straight-on)\b/i;
const LIGHTING_ATMOSPHERE_RE = /\b(?:lighting|sunlight|sunshine|sunbeams|moonlight|starlight|candlelight|firelight|lamplight|dim lighting|dimly lit|backlighting|rim (?:light|lighting)|soft (?:light|lighting)|volumetric lighting|cinematic lighting|golden hour(?: lighting)?|neon (?:lights?|lighting)|god rays|lens flare|dappled sunlight|dappled light|dark ambient|moody lighting|ambient light|morning light|afternoon light|sunset|sunrise|dusk|dawn|midnight|night|dark|shadows?|light particles|floating particles|particles|dust motes|sparkles|glow|mist|fog|haze|steam|smoke|rain|snow|snowing|clouds|cloudy|cherry blossoms|falling leaves|petals|fireflies|city lights|bokeh|detailed background|blurry background|gradient background|scenery|warm (?:colors|tones|palette)|cool (?:colors|tones|palette)|pastel (?:colors|tones|palette)|vivid (?:colors|tones|palette)|muted (?:colors|tones|palette)|dark (?:colors|tones|palette)|contrasting colors)\b/i;
const CANONICAL_OUTFIT_TAG_RE = /\b(?:dress|skirt|shirt|blouse|uniform|bikini|swimsuit|lingerie|underwear|undergarments|panties|bra|jacket|coat|hoodie|sweater|cardigan|vest|pants|jeans|shorts|apron|kimono|yukata|robe|gown|suit|pajamas|pantyhose|stockings|thighhighs|socks|shoes|boots|heels|sandals|sneakers|gloves|scarf|hat|cap|clothes|clothing|outfit|wear|wearing|dressed|undressed|nude|naked|topless|bottomless|corset|maid|leotard|bodysuit|choker|ribbon|bow|cape|cloak|armor|tunic|sarong|tank top|crop top|sleeveless|collar|bare shoulders|bare chest|bare skin|navel|cleavage|pantyshot|upskirt|thong|garter|slippers|loafers|barefoot)\b/i;
const CANONICAL_ENV_TAG_RE = /\b(?:bedroom|bed|kitchen|bathroom|cafe|cafeteria|restaurant|bar|office|cubicle|classroom|school|campus|library|store|shop|mall|street|alley|alleyway|sidewalk|pavement|downtown|city|town|park|beach|ocean|sea|lake|river|pool|onsen|bathhouse|gym|dojo|train|station|platform|bus|car|taxi|subway|metro|tram|ferry|forest|woods|mountain|garden|rooftop|balcony|window|doorway|hallway|corridor|stairs|attic|basement|hospital|clinic|church|shrine|temple|castle|tavern|inn|dungeon|field|farm|dock|harbor|bridge|tunnel|cave|desert|island|indoors|outdoors|inside|outside|marketplace|market|plaza|courtyard|boardwalk|pier|crosswalk|intersection|arcade|nightclub|club|pub|diner|storefront|hot spring|meadow|couch|sofa|table|chair|desk|counter|bench|wall|floor|door|patio|camp|campsite|grass|tent|campfire)\b/i;
const CANONICAL_POSE_ACTION_RE = /\b(?:selfie|looking at viewer|looking away|looking back|looking up|looking down|sitting|standing|kneeling|crouching|lying|laying|walking|running|leaning|posing|smile|smiling|smirk|frown|pout|pouty|pouting|blush|blushing|wink|winking|laughing|crying|peace sign|victory sign|waving|arms up|head tilt|chin up|salute|shushing|holding|hugging|stretching|yawning|sleeping|dancing|jumping|open mouth|closed eyes|half-closed eyes|parted lips|eye contact|contrapposto|crossed legs|knees together|hands on hips|hand on hip|hand in hair|hands clasped|arms crossed|arms behind head|hand on own cheek|hand up to mouth|finger to lips|one hand on chest|hand reaching out|arms relaxed|resting chin|shoulder shrug|adjusting clothes|arched back|straddling|doggystyle|missionary|cowgirl|ahegao|spread legs|presenting|nipples?|anus|cameltoe|futanari|erection|erect penis|cum(?:shot|drip)?|pussy juice|pussy|penis|sex|areolae?|clitoris|testicles|bare breasts?)\b/i;
const COMPACT_DEPTH_RULE = 'Decompose tags into orthogonal scene facets — outfit: garments, fabric/fit, accessories; pose: posture, hand/arm placement, camera angle & framing, gaze/expression; environment: venue, props, directional light & atmosphere.';

export function categorizeDynamicTag(t) {
    const tag = String(t || '').trim().toLowerCase();
    if (!tag) return 'other';
    if (CAMERA_FRAMING_RE.test(tag)) return 'pose';
    if (LIGHTING_ATMOSPHERE_RE.test(tag)) return 'lighting';
    if (CANONICAL_OUTFIT_TAG_RE.test(tag)) return 'outfit';
    if (CANONICAL_ENV_TAG_RE.test(tag)) return 'env';
    if (CANONICAL_POSE_ACTION_RE.test(tag)) return 'pose';
    return 'other';
}

export function spliceAnatomyIntoPose(list, injected) {
    const src = (Array.isArray(list) ? list : String(list || '').split(','))
        .map((t) => String(t || '').trim()).filter(Boolean);
    const inj = (Array.isArray(injected) ? injected : String(injected || '').split(','))
        .map((t) => String(t || '').trim()).filter(Boolean);
    if (src.length === 0 || inj.length === 0) return src;
    const injSet = new Set(inj.map((t) => t.toLowerCase()));
    const stripped = src.filter((t) => !injSet.has(t.toLowerCase()));
    const present = new Set(stripped.map((t) => t.toLowerCase()));
    const toSeat = inj.filter((t) => !present.has(t.toLowerCase()));
    if (toSeat.length === 0) return stripped;
    let lastPose = -1;
    let lastOutfit = -1;
    let firstEnvOrLight = -1;
    stripped.forEach((t, i) => {
        const cat = categorizeDynamicTag(t);
        if (cat === 'pose') lastPose = i;
        else if (cat === 'outfit') lastOutfit = i;
        else if (firstEnvOrLight < 0 && (cat === 'env' || cat === 'lighting')) firstEnvOrLight = i;
    });
    const at = lastPose >= 0 ? lastPose + 1 : (lastOutfit >= 0 ? lastOutfit + 1 : (firstEnvOrLight >= 0 ? firstEnvOrLight : 0));
    return [...stripped.slice(0, at), ...toSeat, ...stripped.slice(at)];
}

export function orderDynamicPromptTags(tags) {
    const list = (Array.isArray(tags) ? tags : String(tags || '').split(','))
        .map((t) => String(t || '').trim()).filter(Boolean);
    if (list.length <= 1) return list;
    const outfit = [];
    const pose = [];
    const other = [];
    const env = [];
    const lighting = [];
    const seen = new Set();
    for (const tag of list) {
        const lower = tag.toLowerCase();
        if (seen.has(lower)) continue;
        seen.add(lower);
        const cat = categorizeDynamicTag(lower);
        if (cat === 'outfit') outfit.push(tag);
        else if (cat === 'pose') pose.push(tag);
        else if (cat === 'env') env.push(tag);
        else if (cat === 'lighting') lighting.push(tag);
        else other.push(tag);
    }
    return [...outfit, ...pose, ...other, ...env, ...lighting];
}

export function applyOrderPreservingShield(dynamicTags, protectedTags = [], budget = 12) {
    const list = Array.isArray(dynamicTags) ? dynamicTags : [];
    const cap = Math.max(0, Math.floor(Number(budget) || 0));
    if (list.length <= cap) return list;
    const protSet = new Set((Array.isArray(protectedTags) ? protectedTags : []).map((t) => String(t || '').trim().toLowerCase()).filter(Boolean));
    if (protSet.size === 0) return list.slice(0, cap);
    const protCount = list.filter((t) => protSet.has(String(t || '').trim().toLowerCase())).length;
    let remainingUnprotected = Math.max(0, cap - protCount);
    const out = [];
    for (const t of list) {
        if (protSet.has(String(t || '').trim().toLowerCase())) out.push(t);
        else if (remainingUnprotected > 0) { out.push(t); remainingUnprotected -= 1; }
    }
    return out;
}
const SUBJECT_HINT_RE = /\b(1girl|1boy|solo|girl|boy|woman|man|lady|catgirl|fox|cat|wolf|elf|demon|angel|kemonomimi|neko|kitsune|hair|eyes|skin|chest|breasts|bust|petite|slender|curvy|tall|short|ears|tail|horns|wings|fang|fangs|collar|freckles|glasses|ponytail|twintails|braid|bangs|ahoge)\b/i;
const QUALITY_STYLE_HINT_RE = /\b(masterpiece|best quality|highres|high quality|anime|anime style|illustration|digital painting|photorealistic|cinematic|detailed|4k|8k|cel shaded|watercolor|ultra-detailed)\b/i;
const ENV_PRIORITY_HINT_RE = /\b(street|alley|room|bedroom|classroom|cafe|shrine|forest|beach|rooftop|city|park|garden|library|office|kitchen|bathroom|balcony|hallway|indoors|outdoors|background|courtyard|temple|couch|desk|den|sofa|bed|window|camp|campsite)\b/i;

function hasUnnegatedMatch(text, re) {
    const src = String(text || '');
    if (!src) return -1;
    const global = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
    let lastPos = -1;
    let m;
    while ((m = global.exec(src)) !== null) {
        const before = src.slice(Math.max(0, m.index - 28), m.index);
        if (UNDRESS_NEGATION_RE.test(before)) continue;
        lastPos = m.index;
    }
    return lastPos;
}

export function resolveSceneUndressState({
    recentText = '',
    rawTags = '',
    explicitMode = 0,
    dynamicExplicit = true,
} = {}) {
    const level = Math.max(0, Math.min(3, Math.floor(Number(explicitMode) || 0)));
    if (level === 0) {
        return { state: 'dressed', isNude: false, isTopless: false, isBottomless: false, isUndergarments: false };
    }
    if (!dynamicExplicit && level >= 2) {
        return { state: 'nude', isNude: true, isTopless: true, isBottomless: true, isUndergarments: false };
    }
    const text = `${String(recentText || '').slice(-1400)} ${String(rawTags || '')}`.trim();
    if (!text) {
        return { state: 'dressed', isNude: false, isTopless: false, isBottomless: false, isUndergarments: false };
    }
    const redressedPos = hasUnnegatedMatch(text, REDRESSED_RE);
    const nudePos = hasUnnegatedMatch(text, MIKA_NUDE_REQ_RE);
    const toplessPos = hasUnnegatedMatch(text, MIKA_TOPLESS_REQ_RE);
    const bottomlessPos = hasUnnegatedMatch(text, MIKA_BOTTOMLESS_REQ_RE);
    const underPos = hasUnnegatedMatch(text, MIKA_UNDERGARMENT_REQ_RE);
    const activeAfterRedress = (pos) => pos >= 0 && (redressedPos < 0 || pos > redressedPos);

    let isNude = level >= 2 && activeAfterRedress(nudePos);
    let isTopless = level >= 2 && (isNude || activeAfterRedress(toplessPos));
    let isBottomless = level >= 2 && (isNude || activeAfterRedress(bottomlessPos));
    const isUndergarments = activeAfterRedress(underPos);

    if (level >= 2 && isTopless && isBottomless && !isNude) {
        const keepsPanties = hasUnnegatedMatch(text, KEEP_PANTIES_RE) >= 0 && hasUnnegatedMatch(text, PANTIES_OFF_RE) < 0;
        if (!keepsPanties) isNude = true;
    }

    if (level === 1) {
        return {
            state: isUndergarments ? 'undergarments' : 'dressed',
            isNude: false,
            isTopless: false,
            isBottomless: false,
            isUndergarments,
        };
    }

    const state = isNude ? 'nude' : isTopless ? 'topless' : isBottomless ? 'bottomless' : isUndergarments ? 'undergarments' : 'dressed';
    return { state, isNude, isTopless, isBottomless, isUndergarments };
}

export function modulateExplicitAnatomyTags(tagsOrPrompt, character = null, {
    explicitMode = 0,
    dynamicExplicit = true,
    strictImageCensor = false,
    enableExplicitAnatomy = true,
    contextText = '',
} = {}) {
    const inputIsArray = Array.isArray(tagsOrPrompt);
    const list = inputIsArray
        ? tagsOrPrompt.map((t) => String(t || '').trim()).filter(Boolean)
        : String(tagsOrPrompt || '').split(',').map((t) => t.trim()).filter(Boolean);
    const expMode = Math.max(0, Math.min(3, Math.floor(Number(explicitMode) || 0)));

    if (strictImageCensor && expMode <= 1) {
        const scrubbed = list.filter((t) => !EXPLICIT_GENITAL_RE.test(t) && !EXPLICIT_NAKED_RE.test(t));
        return { result: inputIsArray ? scrubbed : scrubbed.join(', '), injected: [] };
    }
    if (expMode < 2 || !enableExplicitAnatomy) {
        return { result: inputIsArray ? list : list.join(', '), injected: [] };
    }

    const tagStr = list.join(', ');
    const coreStr = (typeof character === 'string'
        ? character
        : [
            character?.coreAppearance || character?.core_appearance || '',
            character?.description || '',
            character?.gender || '',
            Array.isArray(character?.tags) ? character.tags.join(' ') : (character?.tags || ''),
        ].join(' ')).toLowerCase();

    const isFuta = /\b(?:futa|futanari|dickgirl|shemale|intersex|hermaphrodite)\b/i.test(coreStr);
    const isMale = !isFuta && /\b(?:1boy|male|boy|man)\b/i.test(coreStr);
    const isFemale = !isFuta && !isMale;

    const undress = resolveSceneUndressState({ recentText: contextText, rawTags: tagStr, explicitMode: expMode, dynamicExplicit });
    const sceneCtx = `${tagStr} ${String(contextText || '')}`.toLowerCase();
    const isSpread = ANATOMY_SPREAD_RE.test(sceneCtx);
    const isExtremeAction = expMode === 3 && ANATOMY_EXTREME_RE.test(sceneCtx);
    const isAnusJustified = (undress.isBottomless || undress.isNude) && (isSpread || isExtremeAction);
    const wantsCameltoe = !undress.isBottomless && !undress.isNude && ANATOMY_CAMELTOE_RE.test(sceneCtx);

    const injected = [];
    if (isFuta) {
        if (undress.isTopless && !/\bnipples?\b/i.test(tagStr)) injected.push('nipples');
        if (!/\b(?:futa|futanari)\b/i.test(tagStr)) injected.push('futanari');
        if ((undress.isBottomless || undress.isNude) && !/\b(?:penis|dick|cock|phallus)\b/i.test(tagStr)) {
            injected.push(isExtremeAction ? 'erect penis' : 'penis');
        }
        if (isAnusJustified && !/\banus\b/i.test(tagStr)) injected.push('anus');
    } else if (isFemale) {
        if (undress.isTopless && !/\bnipples?\b/i.test(tagStr)) injected.push('nipples');
        if ((undress.isBottomless || undress.isNude) && !/\b(?:pussy|vagina|cameltoe)\b/i.test(tagStr)) injected.push('pussy');
        if (isAnusJustified && !/\banus\b/i.test(tagStr)) injected.push('anus');
        if (injected.length === 0 && wantsCameltoe && !/\b(?:pussy|vagina|cameltoe)\b/i.test(tagStr)) injected.push('cameltoe');
    } else if ((undress.isBottomless || undress.isNude) && !/\b(?:penis|dick|cock|phallus)\b/i.test(tagStr)) {
        injected.push(isExtremeAction ? 'erect penis' : 'penis');
    }

    const next = injected.length > 0 ? [...list, ...injected] : list;
    return { result: inputIsArray ? next : next.join(', '), injected };
}

export function buildDeterministicFluxPrompt(tagPrompt = '') {
    const raw = String(tagPrompt || '').trim();
    if (!raw) return '';
    const seen = new Set();
    const cleaned = [];
    for (const part of raw.split(',')) {
        const tag = stripTagWeights(part).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
        if (!tag) continue;
        const low = tag.toLowerCase();
        if (seen.has(low)) continue;
        seen.add(low);
        cleaned.push(tag);
    }
    if (cleaned.length === 0) return raw;

    const buckets = { style: [], subject: [], undress: [], anatomy: [], outfit: [], pose: [], env: [] };
    for (const tag of cleaned) {
        if (QUALITY_STYLE_HINT_RE.test(tag)) buckets.style.push(tag);
        else if (SUBJECT_HINT_RE.test(tag)) buckets.subject.push(tag);
        else if (UNDRESS_DESCRIPTOR_RE.test(tag)) buckets.undress.push(tag);
        else if (ANATOMY_TAG_RE.test(tag)) buckets.anatomy.push(tag);
        else if (MIKA_CLOTHING_TAG_RE.test(tag)) buckets.outfit.push(tag);
        else if (ENV_PRIORITY_HINT_RE.test(tag)) buckets.env.push(tag);
        else buckets.pose.push(tag);
    }
    const lead = [buckets.subject.length > 0 ? `A detailed anime-style illustration of ${buckets.subject.join(', ')}` : 'A detailed anime-style illustration'];
    if (buckets.undress.length > 0) {
        const hasNude = buckets.undress.some((u) => /^(?:nude|naked|completely\s+nude|fully\s+nude|unclothed|undressed)$/i.test(u));
        lead.push(hasNude ? 'completely nude' : buckets.undress.join(', '));
    }
    if (buckets.outfit.length > 0) lead.push(`wearing ${buckets.outfit.join(', ')}`);
    if (buckets.anatomy.length > 0) lead.push(`showing ${buckets.anatomy.join(', ')}`);
    if (buckets.pose.length > 0) lead.push(buckets.pose.join(', '));
    const sentences = [`${lead.join(', ')}.`];
    if (buckets.env.length > 0) sentences.push(`Set in ${buckets.env.join(', ')}.`);
    return sentences.join(' ');
}

export function buildOobPhotoTagsPrompt({
    character,
    recentMessages = [],
    hint = '',
    location = '',
    wearing = '',
    undergarments = '',
    explicitMode = 0,
    dynamicExplicit = true,
    strictCensor = false,
    style = PROMPTING_STYLES.DANBOORU,
    customInstructions = '',
} = {}) {
    const level = strictCensor ? 0 : Math.max(0, Math.min(3, Math.floor(Number(explicitMode) || 0)));
    const intensityLabel = level >= 3 ? 'EXTREME' : level === 2 ? 'NUDE' : level === 1 ? 'TEASE' : 'SFW';
    const dialogueBlock = formatRecentDialogueForDirector(recentMessages, 6);
    const undress = resolveSceneUndressState({
        recentText: `${dialogueBlock} ${hint || ''}`,
        explicitMode: level,
        dynamicExplicit,
    });
    const effectiveWearing = (level >= 2 && undress.isNude)
        ? ''
        : (level >= 2 && undress.isTopless)
            ? String(wearing || '').split(',').map((t) => t.trim()).filter((t) => t && !TOP_CLOTHING_RE.test(t)).join(', ')
            : (level >= 2 && undress.isBottomless)
                ? String(wearing || '').split(',').map((t) => t.trim()).filter((t) => t && !BOTTOM_CLOTHING_RE.test(t)).join(', ')
                : (level >= 1 && undress.isUndergarments)
                    ? (undergarments || 'panties, bra')
                    : wearing;

    const undressOverride = (level >= 2 && undress.isNude)
        ? 'LIVE SCENE ATTIRE OVERRIDE (M.E.O.W. wardrobe suspended): COMPLETELY NUDE — NO shirt, NO shorts, NO underwear. Explicitly depict full nudity.'
        : (level >= 2 && undress.isTopless)
            ? 'LIVE SCENE ATTIRE OVERRIDE: TOPLESS — bare breasts, NO shirt/top/bra.'
            : (level >= 2 && undress.isBottomless)
                ? 'LIVE SCENE ATTIRE OVERRIDE: BOTTOMLESS — NO shorts/pants/skirt.'
                : '';

    const seedTags = [character?.coreAppearance, undress.isNude ? 'nude' : effectiveWearing, location, hint].filter(Boolean).join(', ');
    if (style === PROMPTING_STYLES.CUSTOM) {
        const baseCustom = buildCustomOobAsk(seedTags || character?.name || 'character portrait', customInstructions);
        return undressOverride ? `${undressOverride}\n\n${baseCustom}` : baseCustom;
    }
    const baseLines = [
        level >= 2 ? 'PRIVATE ADULT ROLEPLAY CAMERA DESK (CONSENTING ADULTS, AUTHORIZED BY USER SETTING).' : '',
        'You are an OOB Camera Desk Director authoring a single vivid image prompt directly from the live chat moment.',
        `Character: ${character?.name || 'Character'}`,
        `Core Appearance (MUST PRESERVE): ${character?.coreAppearance || character?.description?.slice(0, 260) || 'distinctive character appearance'}`,
        undressOverride || (effectiveWearing ? `Current Outfit (M.E.O.W.): ${effectiveWearing}` : ''),
        location ? `Current Location: ${location}` : '',
        hint ? `Character Photo Intent: ${hint}` : '',
        `Intensity Ceiling: ${intensityLabel}${dynamicExplicit ? ' (DYNAMIC)' : ' (MANDATORY)'}`,
        'Recent Chat Context:',
        dialogueBlock,
        '',
        style === PROMPTING_STYLES.FLUX || style === PROMPTING_STYLES.HYBRID_PERCHANCE
            ? `Write 2-3 cohesive natural-language sentences describing pose, expression, exact state of dress/undress, setting, lighting, and camera framing.${undress.isNude && level >= 2 ? ' Character is COMPLETELY NUDE — explicitly describe full nudity with NO clothing.' : ''} Keep internal reasoning brief and output the requested prompt immediately. No meta text.`
            : `Return ONLY comma-separated Danbooru-style tags (state of dress/undress, expression, action/pose, setting, lighting, framing). ${COMPACT_DEPTH_RULE}${undress.isNude && level >= 2 ? ' MUST include "nude" and NO clothing tags.' : ''} Keep internal reasoning brief and output the requested prompt immediately. No sentences, no quotes, no meta text.`,
    ].filter(Boolean);
    return baseLines.join('\n');
}

export function assembleImagePrompt({
    character,
    sceneTags = '',
    wearing = '',
    undergarments = '',
    location = '',
    recentText = '',
    explicitMode = 0,
    dynamicExplicit = true,
    enableExplicitAnatomy = undefined,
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

    const censorActive = Boolean(strictCensor || imageSettings?.strictImageCensor);
    const effectiveExp = censorActive ? 0 : Math.max(0, Math.min(3, Math.floor(Number(explicitMode) || 0)));
    const effectiveDyn = Boolean(dynamicExplicit);
    const undress = resolveSceneUndressState({
        recentText,
        rawTags: sceneTags,
        explicitMode: effectiveExp,
        dynamicExplicit: effectiveDyn,
    });

    const coreAppearance = String(character?.coreAppearance || '').trim();
    const banned = imageSettings.bannedTags || DEFAULT_BANNED_TAGS;

    let effectiveWearingList = String(wearing || '').split(',').map((s) => s.trim()).filter(Boolean);
    let sceneTagList = String(sceneTags || '').split(',').map((s) => s.trim()).filter(Boolean);

    if (censorActive || effectiveExp === 0) {
        sceneTagList = sceneTagList.filter((t) => !EXPLICIT_GENITAL_RE.test(t) && !EXPLICIT_NAKED_RE.test(t));
    } else if (effectiveExp === 1) {
        sceneTagList = sceneTagList.filter((t) => !EXPLICIT_GENITAL_RE.test(t) && !/\b(?:nude|naked|topless|bottomless|nipples?|uncensored)\b/i.test(t));
        if (undress.isUndergarments) {
            effectiveWearingList = String(undergarments || 'panties, bra').split(',').map((s) => s.trim()).filter(Boolean);
        } else if (!effectiveDyn && !sceneTagList.some((t) => MIKA_TEASE_TAG_RE.test(t))) {
            sceneTagList.unshift('revealing outfit', 'cleavage');
        }
    } else if (effectiveExp >= 2) {
        if (undress.isNude) {
            effectiveWearingList = ['nude'];
            sceneTagList = sceneTagList.filter((t) => !MIKA_CLOTHING_TAG_RE.test(t) || MIKA_NUDE_REQ_RE.test(t));
            if (!sceneTagList.some((t) => /^(?:nude|naked|completely\s+nude|fully\s+nude)$/i.test(t))) {
                sceneTagList.unshift('nude');
            }
        } else if (undress.isTopless) {
            effectiveWearingList = effectiveWearingList.filter((t) => !TOP_CLOTHING_RE.test(t));
            sceneTagList = sceneTagList.filter((t) => !TOP_CLOTHING_RE.test(t));
            if (!sceneTagList.some((t) => /\btopless\b/i.test(t))) sceneTagList.unshift('topless');
        } else if (undress.isBottomless) {
            effectiveWearingList = effectiveWearingList.filter((t) => !BOTTOM_CLOTHING_RE.test(t));
            sceneTagList = sceneTagList.filter((t) => !BOTTOM_CLOTHING_RE.test(t));
            if (!sceneTagList.some((t) => /\bbottomless\b/i.test(t))) sceneTagList.unshift('bottomless');
        } else if (undress.isUndergarments) {
            effectiveWearingList = String(undergarments || 'panties, bra').split(',').map((s) => s.trim()).filter(Boolean);
        }
    }

    const anatomyEnabled = enableExplicitAnatomy !== undefined
        ? Boolean(enableExplicitAnatomy)
        : (imageSettings?.enableExplicitAnatomy !== false);
    const anatomyMod = modulateExplicitAnatomyTags(
        [...effectiveWearingList, ...sceneTagList],
        character,
        {
            explicitMode: effectiveExp,
            dynamicExplicit: effectiveDyn,
            strictImageCensor: censorActive,
            enableExplicitAnatomy: anatomyEnabled,
            contextText: recentText,
        },
    );
    const shieldedAnatomy = anatomyMod.injected || [];

    const coreTags = dropPrefixDupes(
        coreAppearance.split(',').map((s) => s.trim()).filter(Boolean),
    ).slice(0, Math.max(LEGACY_CORE_FLOOR, budgets.core));
    const bodyRaw = dropPrefixDupes(
        scrubTags(
            [
                ...(undress.isNude && effectiveExp >= 2 ? [] : effectiveWearingList),
                ...sceneTagList,
                location,
            ],
            banned,
            { strictCensor: censorActive },
        ),
    );
    const interwoven = orderDynamicPromptTags(spliceAnatomyIntoPose(bodyRaw, shieldedAnatomy));
    const bodyTags = applyOrderPreservingShield(
        interwoven,
        shieldedAnatomy,
        Math.max(budgets.dynamic, budgets.outfit + budgets.pose + budgets.env + budgets.deep),
    );
    const danbooruPrompt = [...prefixParts, ...coreTags, ...bodyTags].join(', ');

    // Prudishness guard for natural-language prose (FLUX / Hybrid / Custom)
    let cleanRawProse = String(sceneTags || '').trim();
    if (cleanRawProse.startsWith('{') && /"prompt"\s*:/i.test(cleanRawProse)) {
        try {
            const parsed = JSON.parse(cleanRawProse);
            if (typeof parsed?.prompt === 'string' && parsed.prompt.trim()) {
                cleanRawProse = parsed.prompt.trim();
            }
        } catch {
            const m = /"prompt"\s*:\s*"([\s\S]*?)"\s*[,}]/i.exec(cleanRawProse);
            if (m && m[1]) cleanRawProse = m[1].replace(/\\"/g, '"').replace(/\\n/g, ' ').trim();
        }
    }
    const looksLikeProse = cleanRawProse.split(/\s+/).length >= 6 && /[.!?]/.test(cleanRawProse);
    let safeProse = looksLikeProse ? cleanRawProse : '';
    if (safeProse && effectiveExp >= 2 && !censorActive) {
        if (undress.isNude) {
            const mentionsNudity = /\b(?:nude|naked|unclothed|undressed|bare\s+body|nothing\s+on|no\s+clothes)\b/i.test(safeProse);
            if (!mentionsNudity || MIKA_CLOTHING_TAG_RE.test(safeProse)) safeProse = '';
        } else if (undress.isTopless && !undress.isNude) {
            if (!/\b(?:topless|bare\s+breasts?|exposed\s+breasts?)\b/i.test(safeProse) && TOP_CLOTHING_RE.test(safeProse)) safeProse = '';
        } else if (undress.isBottomless && !undress.isNude) {
            if (!/\b(?:bottomless|bare\s+(?:hips|crotch|pussy))\b/i.test(safeProse) && BOTTOM_CLOTHING_RE.test(safeProse)) safeProse = '';
        }
    }

    if (style === PROMPTING_STYLES.FLUX || style === PROMPTING_STYLES.CUSTOM) {
        const prose = safeProse || (style === PROMPTING_STYLES.CUSTOM && cleanRawProse ? cleanRawProse : buildDeterministicFluxPrompt(danbooruPrompt));
        return {
            style,
            prompt: prose.replace(/\s+/g, ' ').trim(),
            danbooruPrompt,
            undressState: undress.state,
            negativePrompt: String(imageSettings.negativePrompt || '').trim(),
        };
    }

    if (style === PROMPTING_STYLES.HYBRID_PERCHANCE) {
        const anchorBase = dropPrefixDupes(
            scrubTags(
                [
                    ...prefixParts,
                    ...coreAppearance.split(','),
                    ...orderDynamicPromptTags(
                        spliceAnatomyIntoPose(
                            [...(undress.isNude && effectiveExp >= 2 ? ['nude'] : effectiveWearingList), location].filter(Boolean),
                            shieldedAnatomy,
                        ),
                    ),
                ],
                banned,
                { strictCensor: censorActive },
            ),
        );
        const anchorTags = anchorBase.join(', ');
        const prose = safeProse || buildDeterministicFluxPrompt(danbooruPrompt);
        return {
            style,
            prompt: composeHybridPerchancePrompt(prose, anchorTags),
            danbooruPrompt,
            undressState: undress.state,
            negativePrompt: String(imageSettings.negativePrompt || '').trim(),
        };
    }

    return {
        style,
        prompt: danbooruPrompt,
        danbooruPrompt,
        undressState: undress.state,
        negativePrompt: String(imageSettings.negativePrompt || '').trim(),
    };
}
