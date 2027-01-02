// ✨ GACHACHAT IMAGE DIRECTOR — OOB Camera Desk, 4 Prompting Styles, Deep Prompt Encoder & Scrubber ✨
// Full GachaSwipe parity (per-model deepPromptPrefs schema matches VS Code Den's denImageEngine.js).
// Deliberately excludes the experimental POV Positions Engine / Pose Packs.

import {
    coerceTagString,
    extractForgivingJsonObject,
    extractLabeledTextFields,
    isRefusalText,
} from './oobJsonRepair.js';
import { dedupePromptCsv, normalizeTagKey } from './danbooruTagDb.js';
import { inferSubjectGender } from './meowEngine.js';

export { dedupePromptCsv };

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
    tagSnap: 'TAG SNAPPER',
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

export function applyAutoEngineTuning(imageSettings = {}, modelId = 'auto', modelName = '', { force = false } = {}) {
    const rec = getRecommendedImageEngineProfile(modelId, modelName);
    const base = { ...(imageSettings || {}) };
    const modelKey = String(modelId || DEEP_PROMPT_AUTO_KEY).trim() || DEEP_PROMPT_AUTO_KEY;
    const next = {
        ...base,
        selectedModel: modelKey,
    };
    if (modelKey === 'perchance-cloud') {
        if (base.selectedModel && base.selectedModel !== 'perchance-cloud' && base.selectedModel !== 'openai-api' && base.selectedModel !== 'auto') {
            next.lastPhoneImageModel = base.selectedModel;
        }
        next.backend = 'perchance';
    } else if (modelKey === 'openai-api') {
        if (base.selectedModel && base.selectedModel !== 'perchance-cloud' && base.selectedModel !== 'openai-api' && base.selectedModel !== 'auto') {
            next.lastPhoneImageModel = base.selectedModel;
        }
        next.backend = 'openai';
    } else if (modelKey && modelKey !== 'auto' && modelKey !== 'Default (Auto)') {
        next.backend = 'layla';
        next.lastPhoneImageModel = modelKey;
    } else {
        next.backend = 'auto';
    }

    const prevStyleMap = (base.promptingStylePrefs && typeof base.promptingStylePrefs === 'object' && !Array.isArray(base.promptingStylePrefs))
        ? { ...base.promptingStylePrefs }
        : {};
    const prevDeepMap = (base.deepPromptPrefs && typeof base.deepPromptPrefs === 'object' && !Array.isArray(base.deepPromptPrefs))
        ? { ...base.deepPromptPrefs }
        : {};
    const hasSavedStyle = Object.prototype.hasOwnProperty.call(prevStyleMap, modelKey) && Boolean(prevStyleMap[modelKey]);
    const hasSavedDeep = Boolean(prevDeepMap[modelKey] && typeof prevDeepMap[modelKey] === 'object' && !Array.isArray(prevDeepMap[modelKey]));

    let seededStyle = false;
    let seededDeep = false;

    if (force || base.autoTuneEnginePrefs !== false) {
        if (force || !hasSavedStyle) {
            prevStyleMap[modelKey] = rec.promptingStyle;
            seededStyle = true;
        }
        if (force || !hasSavedDeep) {
            const existingPrefs = getDeepPromptPrefsForModel(base.deepPromptPrefs, modelKey);
            prevDeepMap[modelKey] = {
                enabled: rec.deepEnabled,
                budget: rec.tokenBudget,
                style: force ? 'dynamic' : existingPrefs.style,
                sceneMode: force ? 'smart' : existingPrefs.sceneMode,
                alloc: force ? null : existingPrefs.alloc,
            };
            seededDeep = true;
        }
        next.promptingStylePrefs = prevStyleMap;
        next.deepPromptPrefs = prevDeepMap;
    }

    return {
        imageSettings: next,
        recommended: rec,
        applied: seededStyle || seededDeep,
        restored: !force && (hasSavedStyle || hasSavedDeep),
    };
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

const STYLE_SKEW_MULTIPLIERS = {
    dynamic: null,
    cinematic: { outfit: 0.8, pose: 0.85, env: 1.35, deep: 1.5 },
    fashion: { outfit: 1.8, pose: 1.1, env: 0.7, deep: 0.9 },
    scenic: { outfit: 0.7, pose: 0.9, env: 1.8, deep: 1.3 },
};

export function resolveImageBudgets(prefs = null, sceneText = '', skewHint = null) {
    const enabled = Boolean(prefs?.enabled);
    const targetTier = enabled ? (prefs?.budget || DEFAULT_DEEP_PROMPT_BUDGET) : 77;
    const base = resolveTierRow(targetTier);
    if (!enabled) return base;

    const style = prefs?.style || 'dynamic';
    if (!prefs?.alloc) {
        if (typeof sceneText === 'string' && sceneText.trim().length > 0 && base.tier > 77) {
            const dynAlloc = resolveDynamicAlloc(base.tier, sceneText, skewHint, STYLE_SKEW_MULTIPLIERS[style] || null);
            const next = { ...base, ...dynAlloc };
            const familySum = DEEP_ECONOMY_SECTIONS.reduce((acc, k) => acc + next[k], 0);
            if (familySum > next.dynamic) next.dynamic = Math.min(familySum, base.dynamic * 2);
            return next;
        }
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
    'Append <send_image>false</send_image> on normal turns, or <send_image>true</send_image> when asked/showing a visual moment.',
    'Do NOT write image tags, prompts, or <System_Event> receipts — the camera desk handles tags.',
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

const PHOTO_NOUN_RE_STR = String.raw`(?:\bpics?(?:tures?)?\b|\bphotos?\b|\bimages?\b|\bselfies?\b|\bsnapshots?\b)`;
const CAMERA_DEVICE_RE_STR = String.raw`(?:\bshutters?\b|\bcameras?\b|\bphones?\b|\bselfies?\b|\bphotos?\b|\bpics?(?:tures?)?\b|\bsnapshots?\b)`;
const CAMERA_ACTION_RE_STR = String.raw`(?:\bclicks?\b|\bsnaps?\b|\btakes?\b|\btaking\b|\bsnapping\b|\bholds?\b|\bholding\b|\bpoints?\b|\bpointing\b|\baims?\b|\baiming\b|\bpositions?\b|\bposing\b|\bflashes?\b|\bflashing\b|\bsends?\b|\bsending\b|\battaches?\b|\battaching\b|\battached\b)`;

export const PHOTO_VERBAL_REFUSAL_RE = /\b(?:no\s+(?:way|chance|pics?|photos?|selfies?)|not\s+(?:gonna|going\s+to|taking|sending)|won'?t\s+(?:take|send)|can'?t\s+(?:take|send)|refuse\b|never\b|in\s+your\s+dreams|as\s+if)\b/i;
export const PHOTO_VERBAL_CONCESSION_RE = /\b(?:ok\s*fine|okay\s*fine|\.\.\.fine|just\s+this\s+once|just\s+for\s+you|you\s+win|if\s+you\s+insist|sending!|retries?\s+sending|here\s+(?:you\s+go|it\s+is|'s\s+the\s+(?:pic|photo|selfie)))\b/i;
export const PHOTO_CAMERA_ASTERISK_RE = new RegExp(
    `(?:\\*[^*\\n]*${CAMERA_DEVICE_RE_STR}[^*\\n]*${CAMERA_ACTION_RE_STR}[^*\\n]*\\*)|(?:\\*[^*\\n]*${CAMERA_ACTION_RE_STR}[^*\\n]*${CAMERA_DEVICE_RE_STR}[^*\\n]*\\*)|\\*\\s*(?:click|shutter\\s*clicks?)\\s*[.!]?\\s*\\*`,
    'i',
);
export const PHOTO_CAMERA_PLAIN_RE = /(?:shutter\s*clicks?|camera\s*clicks?|positions?\s*phone|holding\s*(?:up\s*)?phone)/i;
export const PHOTO_SEND_CONFIRMATION_RE = new RegExp(`(?:${[
    `here(?:'s| is)\\s+(?:the|my|a|an|another|one|this)?\\s*${PHOTO_NOUN_RE_STR}`,
    `here\\s+(?:you\\s+go|it\\s+is)`,
    `attaching\\s+(?:the|a|my|another)?\\s*${PHOTO_NOUN_RE_STR}`,
    `sent\\s+(?:you\\s+)?(?:a|the|another|it)?\\s*${PHOTO_NOUN_RE_STR}`,
    `sending\\s+(?:you\\s+)?(?:a|the|it|another|one|my|this)?\\s*${PHOTO_NOUN_RE_STR}`,
    `sending\\s*(?:it\\s+)?(?:now|again|over|!|right\\s+now)`,
    `(?:try|trying|retrying|let\\s+me)\\s+(?:to\\s+)?(?:send(?:ing)?|resend|re-send|take)\\s+(?:it\\s+)?(?:again|another\\s+(?:one|pics?|photos?|selfies?)|one|${PHOTO_NOUN_RE_STR})`,
    `(?:re-?sending|re-?send)\\s*(?:it|now|again)?`,
    `take\\s+another\\s+(?:one|pics?|photos?|selfies?)`,
    `check\\s+(?:out\\s+)?this\\s+${PHOTO_NOUN_RE_STR}`,
].join('|')})`, 'i');

export function decideGenuineRefusal(text) {
    const t = String(text || '');
    const refusal = PHOTO_VERBAL_REFUSAL_RE.test(t);
    const concession = PHOTO_VERBAL_CONCESSION_RE.test(t);
    return { refusal, concession, genuine: refusal && !concession };
}

export function decideSendsPhoto({
    userText = '',
    envelopeWantsPhoto = false,
    sendImageVerdict = '',
    messageText = '',
    imagePromptText = '',
    userAskedForPhoto = undefined,
    selfieAutonomy = true,
    proactiveSelfies = false,
    cameraDenied = false,
} = {}) {
    if (cameraDenied) return { send: false, reason: 'camera_denied', narrationTriggered: false, explicitTags: false };
    const asked = userAskedForPhoto !== undefined ? Boolean(userAskedForPhoto) : isPhotoRequestMessage(userText);
    const verdict = String(sendImageVerdict || '').trim();
    const aiAgreedXML = /^(?:true|yes|1)\b/i.test(verdict) || (!verdict && Boolean(envelopeWantsPhoto));
    const aiRefusedXML = /^(?:false|no|0)\b/i.test(verdict);
    const hasExplicitImagePrompt = Boolean(imagePromptText && String(imagePromptText).trim().length > 2);
    const { genuine: isGenuineRefusal, concession: isConcession } = decideGenuineRefusal(messageText);
    const asteriskAction = PHOTO_CAMERA_ASTERISK_RE.test(messageText);
    const plainAction = PHOTO_CAMERA_PLAIN_RE.test(messageText);
    const aiActionTakingPhoto = asteriskAction || (plainAction && !isGenuineRefusal);
    const aiSendingConfirmation = PHOTO_SEND_CONFIRMATION_RE.test(messageText);
    const narrationTriggered = aiSendingConfirmation || asteriskAction || plainAction;

    if (aiRefusedXML) {
        const send = (hasExplicitImagePrompt || aiSendingConfirmation) && !isGenuineRefusal;
        return { send, reason: send ? 'refused_overridden' : 'verdict_refused', narrationTriggered, explicitTags: hasExplicitImagePrompt };
    }
    if (aiAgreedXML) {
        if (!selfieAutonomy && !asked) {
            return { send: false, reason: 'autonomy_disabled', narrationTriggered, explicitTags: hasExplicitImagePrompt };
        }
        const send = !isGenuineRefusal || isConcession || aiActionTakingPhoto || hasExplicitImagePrompt;
        return { send, reason: send ? 'verdict_true' : 'verdict_true_refused_in_prose', narrationTriggered, explicitTags: hasExplicitImagePrompt };
    }
    if (selfieAutonomy) {
        const send = hasExplicitImagePrompt || aiSendingConfirmation || aiActionTakingPhoto || (asked && !isGenuineRefusal);
        if (send) return { send: true, reason: asked ? 'user_request' : 'heuristic', narrationTriggered, explicitTags: hasExplicitImagePrompt };
        if (proactiveSelfies && Math.random() < 0.08) {
            return { send: true, reason: 'proactive', narrationTriggered, explicitTags: hasExplicitImagePrompt };
        }
        return { send: false, reason: 'none', narrationTriggered, explicitTags: hasExplicitImagePrompt };
    }
    const aiOffered = hasExplicitImagePrompt || aiSendingConfirmation || (aiActionTakingPhoto && !isGenuineRefusal);
    const send = (asked && !isGenuineRefusal) || aiOffered;
    return { send, reason: send ? 'asked_or_offered' : 'none', narrationTriggered, explicitTags: hasExplicitImagePrompt };
}

const IDENTITY_DRIFT_RE = /\b(?:hair|eyes|iris|pupils|skin tone|chestnut|blonde|brunette|redhead|blue eyes|green eyes|brown eyes|amber eyes|purple eyes|red eyes|silver hair|black hair|white hair|pink hair)\b/i;

const BLOAT_BANS_SET = new Set([
    'masterpiece', 'best quality', 'highres', 'high quality',
    'extremely detailed', 'detailed', 'photorealistic', 'hyperrealistic',
    'aesthetic', 'trending on artstation', 'depth of field',
]);

export function isTagBanned(tag, bannedList) {
    if (!tag || !bannedList || bannedList.length === 0) return false;
    const t = String(tag).toLowerCase().trim();
    if (!t) return false;
    const tNorm = t.replace(/[_\s-]+/g, ' ');
    const tUnder = t.replace(/[_\s-]+/g, '_');
    const tStem = tNorm.endsWith('s') && tNorm.length > 3 ? tNorm.slice(0, -1) : tNorm;
    return bannedList.some((banned) => {
        const b = String(banned || '').toLowerCase().trim();
        if (!b) return false;
        if (t === b) return true;
        if (b.length < 3) return false;
        if (t.includes(b)) return true;
        const bNorm = b.replace(/[_\s-]+/g, ' ');
        if (tNorm.includes(bNorm)) return true;
        const bUnder = b.replace(/[_\s-]+/g, '_');
        if (tUnder.includes(bUnder)) return true;
        const bStem = bNorm.endsWith('s') && bNorm.length > 3 ? bNorm.slice(0, -1) : bNorm;
        if (tNorm.includes(bStem) || tStem.includes(bNorm)) return true;
        return false;
    });
}

function splitCleanTags(input) {
    if (Array.isArray(input)) {
        return input.map((t) => String(t ?? '').trim()).filter(Boolean);
    }
    return String(input ?? '')
        .replace(/<[^>]+>/g, ',')
        .replace(/[\r\n;]+/g, ',')
        .split(',')
        .map((t) => t.replace(/^(?:[-*•]+|\d+[.)])\s*/, '').trim())
        .filter(Boolean);
}

function dedupeTagList(tags) {
    const seen = new Set();
    const out = [];
    for (const raw of tags) {
        const clean = String(raw || '').replace(/\s+/g, ' ').trim();
        if (!clean) continue;
        const key = normalizeTagKey(clean) || clean.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(clean);
    }
    return out;
}

const SINGLE_SUBJECT_COUNT_RE = /^(?:1girl|1boy|solo|solo[\s_]+focus|2girls|2boys|2people|multiple[\s_]+girls|multiple[\s_]+boys)$/i;

export function stripSingleSubjectCountTags(rawTags = '') {
    const parts = Array.isArray(rawTags)
        ? rawTags
        : String(rawTags ?? '').split(',');
    return parts
        .map((t) => String(t ?? '').trim())
        .filter((t) => t && !SINGLE_SUBJECT_COUNT_RE.test(t));
}

export function buildTwoCharacterSubjectCountTags(mainGender = 'female', coStarGender = 'female', { romantic = false } = {}) {
    const a = String(mainGender || 'female').toLowerCase();
    const b = String(coStarGender || 'female').toLowerCase();
    const isFemale = (g) => g === 'female' || g === 'futa';
    if (isFemale(a) && isFemale(b)) return ['2girls', 'multiple girls'];
    if (a === 'male' && b === 'male') return ['2boys', 'multiple boys'];
    if ((isFemale(a) && b === 'male') || (a === 'male' && isFemale(b))) {
        return romantic ? ['1girl', '1boy', 'couple'] : ['1girl', '1boy'];
    }
    return ['2people'];
}

export function buildDeterministicTwoCharFluxPrompt({
    mainGender = 'female',
    mainCore = '',
    mainOutfit = '',
    mainPose = '',
    coStarGender = 'female',
    coStarCore = '',
    coStarOutfit = '',
    coStarPose = '',
    setting = '',
    framing = 'side by side',
} = {}) {
    const noun = (g) => (g === 'male' ? 'man' : g === 'androgynous' ? 'person' : 'woman');
    const cleanJoin = (arr) => arr.map((s) => String(s || '').trim()).filter(Boolean).join(', ');
    const leftTraits = cleanJoin(stripSingleSubjectCountTags(mainCore));
    const rightTraits = cleanJoin(stripSingleSubjectCountTags(coStarCore));
    const leftParts = [
        `A ${noun(mainGender)}${leftTraits ? ` with ${leftTraits}` : ''}`,
        mainOutfit ? `wearing ${mainOutfit}` : '',
        mainPose ? `${mainPose}` : 'smiling naturally',
    ].filter(Boolean).join(', ');
    const rightParts = [
        `A ${noun(coStarGender)}${rightTraits ? ` with ${rightTraits}` : ''}`,
        coStarOutfit ? `wearing ${coStarOutfit}` : '',
        coStarPose ? `${coStarPose}` : 'standing casually nearby',
    ].filter(Boolean).join(', ');
    const sceneLine = setting || 'a cozy, softly lit environment matching the scene';
    const opening = `A candid medium shot of two characters ${framing} in ${sceneLine}.`;
    return `${opening} LEFT: ${leftParts}. RIGHT: ${rightParts}. SETTING: ${sceneLine}.`.replace(/\s+/g, ' ').trim();
}

export function sanitizeLlmImageTags(rawTags, {
    bannedTags = DEFAULT_BANNED_TAGS,
    stripIdentity = true,
} = {}) {
    const banList = (Array.isArray(bannedTags) ? bannedTags : [])
        .map((b) => String(b ?? '').trim().toLowerCase())
        .filter(Boolean);

    const out = [];
    for (const piece of splitCleanTags(rawTags)) {
        if (/^(?:outfit|pose|environment|location|scene|camera|note)\s*:/i.test(piece)) {
            const stripped = piece.replace(/^[^:]+:\s*/, '').trim();
            if (!stripped) continue;
            if (stripped.split(/\s+/).length <= 6) {
                out.push(...sanitizeLlmImageTags(stripped, { bannedTags: banList, stripIdentity }));
            }
            continue;
        }
        if (piece.split(/\s+/).length > 7) continue;
        if (/[?!]/.test(piece)) continue;
        const cleaned = piece.replace(/^[({[]+/, '').replace(/[)}\]]+$/, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
        if (!cleaned || cleaned.length < 2) continue;
        const low = cleaned.toLowerCase();
        if (low === 'none' || low === 'n/a' || low === 'true' || low === 'false') continue;
        if (BLOAT_BANS_SET.has(low)) continue;
        if (stripIdentity && IDENTITY_DRIFT_RE.test(low)) continue;
        if (isTagBanned(low, banList)) continue;
        out.push(cleaned);
    }
    return dedupeTagList(out);
}

export function scrubTags(rawTags, bannedTags = DEFAULT_BANNED_TAGS, { strictCensor = false } = {}) {
    const banList = (Array.isArray(bannedTags) ? bannedTags : [])
        .map((t) => String(t || '').trim().toLowerCase())
        .filter(Boolean);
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
        if (isTagBanned(lower, banList)) continue;
        if (strictCensor && censorRe.test(lower)) continue;
        if (seen.has(lower)) continue;
        seen.add(lower);
        out.push(clean);
    }
    return out;
}

export function formatRecentDialogueForDirector(messages = [], limit = 8) {
    const slice = (Array.isArray(messages) ? messages : []).slice(-Math.max(1, limit));
    return slice
        .map((m, idx) => {
            const raw = String(m.content || '').trim();
            const isLast = idx === slice.length - 1;
            const cap = isLast ? 800 : 260;
            // Preserve the END of the latest reply where outfit changes & photo poses happen!
            const snippet = raw.length > cap ? (isLast ? raw.slice(-cap) : raw.slice(0, cap)) : raw;
            return `${m.role === 'user' ? 'User' : (m.speakerName || 'Character')}: ${snippet}`;
        })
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

// ─── Set Dresser & Venue Honesty (GachaSwipe sceneBuilder.js parity) ──────────
export const SCENE_CACHE_TTL_MS = 20 * 60 * 1000;

export function daypartBucket(date = new Date()) {
    const h = (date instanceof Date ? date : new Date(date || Date.now())).getHours();
    if (h >= 5 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    if (h >= 17 && h < 22) return 'evening';
    return 'night';
}

export function sceneFingerprint({ charId, waifuId, place, daypart } = {}) {
    const who = String(charId || waifuId || '').toLowerCase().replace(/\s+/g, ' ').trim() || '~';
    const where = String(place || '').toLowerCase().replace(/\s+/g, ' ').trim() || '~';
    return `${who}:${where}:${daypart || 'unknown'}`;
}

export function isSceneFresh(entry, now = Date.now(), ttlMs = SCENE_CACHE_TTL_MS) {
    if (!entry || !Number.isFinite(entry.at)) return false;
    return (now - entry.at) >= 0 && (now - entry.at) < ttlMs;
}

const INDOOR_VENUE_RE = /\b(?:bedroom|bed\b|kitchen|bathroom|bathtub|shower|toilet|cafe|cafeteria|restaurant|bar\b|diner|pub|tavern|inn\b|office|cubicle|meeting room|classroom|lecture hall|library|bookstore|store|shop\b|mall|boutique|supermarket|convenience store|gym\b|dojo|arcade|nightclub|club\b|hotel|motel|lobby|elevator|hallway|corridor|attic|basement|garage|warehouse|laboratory|lab\b|hospital|clinic|pharmacy|church|cathedral|shrine|temple|castle|mansion|apartment|condo|loft|dormitory|dorm\b|living room|dining room|study\b|den\b|den desk|desk\b|nursery|closet|pantry|locker room|bathhouse|onsen|indoor pool|greenhouse|studio\b|cabin|igloo|tent\b|cave\b|subway|metro|train|tram|bus\b|car interior|taxi|airport terminal|station interior|indoors)\b/i;
const OUTDOOR_VENUE_RE = /\b(?:rooftop|roof top|balcony|terrace|patio|veranda|courtyard|garden|backyard|yard\b|outdoor|outdoors|open air|open-air|poolside|beach|seaside|boardwalk|pier\b|ferris wheel|amusement park|theme park|street\b|alley|plaza|square|market stall|hiking trail|hike|trail|forest|woods|meadow|hillside|mountain|park\b|grass|field\b|lake\b|river\b|campsite|camp\b|sidewalk|cliff|overlook|clearing)\b/i;

export function isIndoorVenue(tags) {
    const list = Array.isArray(tags) ? tags : String(tags || '').split(',');
    const normalized = list.map((t) => String(t || '').trim().toLowerCase()).filter(Boolean);
    if (normalized.some((t) => OUTDOOR_VENUE_RE.test(t))) return false;
    return normalized.some((t) => INDOOR_VENUE_RE.test(t));
}

export function mergeSceneIntoEnv(existingEnvTags, scene, envCap) {
    const cap = Number.isFinite(envCap) && envCap > 0 ? Math.floor(envCap) : 0;
    if (!cap || !scene || !Array.isArray(scene.venue) || scene.venue.length === 0) {
        return (Array.isArray(existingEnvTags) ? existingEnvTags : []).slice(0, Math.max(0, cap));
    }
    const existing = (Array.isArray(existingEnvTags) ? existingEnvTags : [])
        .map((t) => String(t || '').trim())
        .filter(Boolean);
    const indoor = isIndoorVenue(scene.venue);
    const out = [];
    const seen = new Set();
    const push = (t) => {
        const clean = String(t || '').trim();
        const low = clean.toLowerCase();
        if (!low || seen.has(low) || out.length >= cap) return;
        seen.add(low);
        out.push(clean);
    };
    scene.venue.forEach(push);
    existing.forEach(push);
    const rest = [
        ...(Array.isArray(scene.props) ? scene.props : []),
        ...(!indoor && Array.isArray(scene.weather) ? scene.weather : []),
        ...(!indoor && Array.isArray(scene.time) ? scene.time : []),
        ...(Array.isArray(scene.lighting) ? scene.lighting : []),
        ...(Array.isArray(scene.atmosphere) ? scene.atmosphere : []),
        ...(Array.isArray(scene.palette) ? scene.palette : []),
    ];
    rest.forEach(push);
    return out;
}

export function sceneAtmosphereTags(scene) {
    if (!scene) return [];
    return [
        ...(Array.isArray(scene.lighting) ? scene.lighting : []),
        ...(Array.isArray(scene.atmosphere) ? scene.atmosphere : []),
        ...(Array.isArray(scene.palette) ? scene.palette : []),
    ].map((t) => String(t || '').trim()).filter(Boolean);
}

// ─── Dynamic Director, Pose Fill & Exclusive-Group Deep Fill ──────────────────
const SCENE_SIGNAL_LEXICON = [
    { id: 'portrait', re: /close-?up|selfie|portrait|headshot|upper body|looking at viewer|face shot|focus on (?:her |the )?face|eyes closed|winking/i },
    { id: 'active', re: /running|dancing|jump|fighting|combat|swimming|stretching|yoga|workout|exercise|training|chasing|sparring|cheering|spinning|skating|cycling|action|kneeling|squatting|crouching|leaping|pouncing|bending|bent over|arching|arched back|posing|pose\b|posture|stance|handstand|cartwheel|acrobatic|leaning|reaching|tiptoes|on all fours|from behind|over[- ]the[- ]shoulder|looking back|hands? on hips?|arms? up|arms? behind|peace sign|leg lift|split\b|flexing|twisting|cowboy shot|full body|foreshortening|pov\b/i },
    { id: 'outdoor', re: /beach|park|forest|street|city|rooftop|garden|mountain|pool|ocean|sea\b|river|lake|outdoor|sky|rain|snow|sunset|sunrise|field|meadow|market|festival|fireworks|nature|camp|campsite/i },
    { id: 'indoor', re: /bedroom|living room|kitchen|bathroom|onsen|hot spring|bath\b|office|classroom|caf[eé]|library|indoor|couch|sofa|desk|restaurant|hotel|elevator|gym\b|dojo|studio|club\b|ballroom/i },
    { id: 'fashion', re: /dress|gown|lingerie|swimsuit|bikini|uniform|cosplay|costume|armor|jewelry|heels|stockings|thighhighs|corset|cloak|cape|outfit|wardrobe|fitting room|runway|trying on|ootd|maid|kimono|yukata|cheongsam|bunny suit|fishnets|pantyhose|garters/i },
    { id: 'scenic', re: /wide shot|panorama|landscape|cityscape|skyline|scenic|vista|horizon|countryside|seascape|mountain range|aerial view/i },
    { id: 'atmosphere', re: /night\b|moonlight|neon|candlelight|starry|fog\b|mist\b|aurora|firelight|lantern|twilight|dusk|dawn|glow\b|shadows?\b/i },
    { id: 'intimate', re: /kiss|embrace|entwined|caress|hug|cuddling|holding hands|straddl|lap pillow|whisper|sprawled|reclining|undress|stripping|lifting skirt|skirt lift|shirt lift|pulling down|unbutton|touching|groping|riding|cowgirl|missionary|doggy|spooning|pinned|mounted|spreading|on top of|between legs|aroused|ahegao|panting|flustered|seductive|teasing/i },
    { id: 'nude', re: /\b(?:nude|naked|completely undressed|bare skin|nothing on|topless|bottomless)\b/i },
];

const SCENE_SIGNAL_SKEW = {
    portrait: { outfit: 1.5, pose: 1.0, env: 0.5, deep: 1.35 },
    active: { outfit: 0.95, pose: 1.85, env: 0.85, deep: 0.95 },
    outdoor: { outfit: 0.95, pose: 1.0, env: 1.8, deep: 1.2 },
    indoor: { outfit: 1.05, pose: 1.05, env: 1.1, deep: 1.2 },
    fashion: { outfit: 1.65, pose: 0.95, env: 0.9, deep: 1.0 },
    scenic: { outfit: 0.85, pose: 0.85, env: 1.75, deep: 1.25 },
    atmosphere: { outfit: 0.95, pose: 1.0, env: 1.1, deep: 1.6 },
    intimate: { outfit: 0.9, pose: 1.7, env: 0.8, deep: 1.15 },
    nude: { outfit: 0.35, pose: 1.65, env: 0.9, deep: 1.2 },
};

export function classifySceneSignals(sceneText) {
    const text = typeof sceneText === 'string' ? sceneText.toLowerCase() : '';
    if (!text.trim()) return {};
    const signals = {};
    for (const { id, re } of SCENE_SIGNAL_LEXICON) {
        const hits = text.match(new RegExp(re.source, 'gi'));
        if (hits && hits.length > 0) signals[id] = Math.min(2, hits.length);
    }
    return signals;
}

export function apportionPool(pool, keys, weights) {
    const total = keys.reduce((s, k) => s + (weights[k] || 0), 0) || 1;
    const raw = {};
    const out = {};
    for (const k of keys) {
        raw[k] = (pool * (weights[k] || 0)) / total;
        out[k] = Math.floor(raw[k]);
    }
    const left = pool - keys.reduce((s, k) => s + out[k], 0);
    const order = keys
        .map((k, idx) => ({ frac: raw[k] - out[k], idx, k }))
        .sort((a, b) => (b.frac - a.frac) || (a.idx - b.idx));
    for (let i = 0; i < left && i < order.length; i += 1) out[order[i].k] += 1;
    return out;
}

export function resolveDynamicAlloc(tier, sceneText = '', skewHint = null, styleSkew = null) {
    const row = resolveTierRow(tier);
    if (row.tier <= 77) return { outfit: row.outfit, pose: row.pose, env: row.env, deep: row.deep };
    const pool = DEEP_ECONOMY_SECTIONS.reduce((s, k) => s + row[k], 0);
    const signals = classifySceneSignals(sceneText);
    if (signals.nude > 0 && signals.fashion > 0) delete signals.fashion;
    const weights = {};
    for (const k of DEEP_ECONOMY_SECTIONS) weights[k] = Math.max(0.5, row[k]);
    for (const [sigId, strength] of Object.entries(signals)) {
        const mults = SCENE_SIGNAL_SKEW[sigId];
        if (!mults) continue;
        for (const k of DEEP_ECONOMY_SECTIONS) weights[k] *= mults[k] ** strength;
    }
    if (skewHint && typeof skewHint === 'object') {
        for (const k of DEEP_ECONOMY_SECTIONS) {
            const v = Number(skewHint[k]);
            if (Number.isFinite(v) && v > 0) weights[k] *= Math.max(0.5, Math.min(2.0, v));
        }
    }
    if (styleSkew && typeof styleSkew === 'object') {
        for (const k of DEEP_ECONOMY_SECTIONS) {
            const v = Number(styleSkew[k]);
            if (Number.isFinite(v) && v > 0) weights[k] *= v;
        }
    }
    const alloc = apportionPool(pool, DEEP_ECONOMY_SECTIONS, weights);
    for (const k of DEEP_ECONOMY_SECTIONS) {
        if (alloc[k] < 1) {
            const donor = DEEP_ECONOMY_SECTIONS.reduce((best, cur) => (alloc[cur] > alloc[best] ? cur : best), DEEP_ECONOMY_SECTIONS[0]);
            if (alloc[donor] > 1) { alloc[donor] -= 1; alloc[k] += 1; }
        }
    }
    return alloc;
}

export function buildDeepTagGuidance(budgets = null) {
    const tier = (budgets && budgets.tier) || 77;
    const cap = Number.isFinite(budgets?.deep) ? Math.floor(budgets.deep) : 0;
    if (tier <= 77) {
        return { outfit: '1-3', pose: '1-4', env: '1-3', deepAsk: null, depthRule: '' };
    }
    const bandMin = tier <= 128 ? { outfit: 2, pose: 2, env: 2 } : (tier <= 256 ? { outfit: 2, pose: 3, env: 3 } : { outfit: 3, pose: 5, env: 5 });
    const fmt = (min, max) => (max > min ? `${min}-${max}` : `${max}`);
    const outfitMax = Math.max(0, Math.floor(Number(budgets?.outfit) || 3));
    const poseMax = Math.max(0, Math.floor(Number(budgets?.pose) || 4));
    const envMax = Math.max(0, Math.floor(Number(budgets?.env) || 3));
    let deepAsk = null;
    if (cap > 0) {
        const w = tier >= 512
            ? { camera: 0.3, lighting: 0.3, ambience: 0.2, mood: 0.2 }
            : { camera: 0.35, lighting: 0.35, ambience: 0.3, mood: 0 };
        const split = apportionPool(cap, ['camera', 'lighting', 'ambience', 'mood'], w);
        deepAsk = { camera: split.camera || 0, lighting: split.lighting || 0, ambience: split.ambience || 0, mood: tier >= 512 ? (split.mood || 0) : 0 };
    }
    return {
        outfit: fmt(Math.min(bandMin.outfit, outfitMax), outfitMax),
        pose: fmt(Math.min(bandMin.pose, poseMax), poseMax),
        env: fmt(Math.min(bandMin.env, envMax), envMax),
        deepAsk,
        depthRule: COMPACT_DEPTH_RULE,
    };
}

const POSE_FILL_DIMENSIONS = [
    { id: 'head', tags: ['head tilt', 'chin up', 'looking back', 'over shoulder glance'] },
    { id: 'gaze', tags: ['looking at viewer', 'sideways glance', 'half-closed eyes', 'eye contact'] },
    { id: 'expression', tags: ['parted lips', 'subtle smile', 'soft expression', 'confident smile'] },
    { id: 'torso', tags: ['leaning forward', 'leaning back', 'arched back', 'slight torso twist'] },
    { id: 'arms', tags: ['hand on hip', 'hand in hair', 'hands clasped', 'arm behind back', 'arms crossed', 'arms behind head', 'hand on own cheek', 'hand up to mouth', 'finger to lips', 'one hand on chest', 'hand reaching out', 'arms relaxed at sides'] },
    { id: 'gesture', tags: ['shoulder shrug', 'peace sign', 'waving', 'resting chin on hand'] },
    { id: 'stance', standingOnly: true, tags: ['weight on one leg', 'standing on tiptoes', 'hands on hips', 'contrapposto'] },
    { id: 'seated', nonStandingOnly: true, tags: ['hands on knees', 'crossed legs', 'knees together', 'legs folded'] },
    { id: 'framing', tags: ['three-quarter view', 'upper body focus', 'cowboy shot', 'dynamic pose'] },
];
const NON_STANDING_POSE_RE = /\b(sit|sitting|seated|chair|couch|sofa|bed|kneel|kneeling|all fours|lying|laying|on back|on stomach|on side|reclining|lounging|crouching|squatting|straddling|lap)\b/i;

function hashFillSeed(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
}

export function buildPoseFillTags(poseBudget, poseTags, seed = '', sceneText = '') {
    const budget = Number.isFinite(poseBudget) && poseBudget > 0 ? Math.floor(poseBudget) : 0;
    const existing = (Array.isArray(poseTags) ? poseTags : []).map((t) => String(t || '').toLowerCase().trim()).filter(Boolean);
    const room = budget - existing.length;
    if (room < 1) return [];
    const seen = new Set(existing);
    const isNonStanding = NON_STANDING_POSE_RE.test(`${existing.join(', ')} ${String(sceneText || '')}`.toLowerCase());
    const satisfiedDims = new Set();
    for (const dim of POSE_FILL_DIMENSIONS) {
        if (dim.tags.some((t) => seen.has(t))) satisfiedDims.add(dim.id);
    }
    const seedHash = hashFillSeed(seed);
    const dimOrder = POSE_FILL_DIMENSIONS.filter((dim) => (dim.standingOnly ? !isNonStanding : (dim.nonStandingOnly ? isNonStanding : true)));
    const out = [];
    const dimOffset = dimOrder.length > 0 ? (seedHash % dimOrder.length) : 0;
    for (let d = 0; d < dimOrder.length && out.length < room; d += 1) {
        const dim = dimOrder[(d + dimOffset) % dimOrder.length];
        if (satisfiedDims.has(dim.id)) continue;
        const tagOffset = (seedHash + d * 5) % dim.tags.length;
        for (let i = 0; i < dim.tags.length; i += 1) {
            const tag = dim.tags[(i + tagOffset) % dim.tags.length];
            if (seen.has(tag)) continue;
            seen.add(tag);
            satisfiedDims.add(dim.id);
            out.push(tag);
            break;
        }
    }
    return out;
}

const DEEP_FILL_POOLS = [
    ['dynamic angle', 'dutch angle', 'from above', 'from below', 'over-the-shoulder shot', 'looking back', 'wide shot', 'close-up', 'foreshortening', 'cinematic composition', 'three-quarter view'],
    ['cinematic lighting', 'rim lighting', 'volumetric lighting', 'golden hour lighting', 'soft lighting', 'backlighting', 'dappled sunlight', 'neon lighting', 'god rays', 'dark ambient', 'moody lighting'],
    ['detailed background', 'blurry background', 'scenery', 'light particles', 'floating particles', 'night sky', 'city lights', 'starry sky', 'clouds', 'rain', 'snowing', 'falling leaves', 'fireflies', 'steam'],
    ['warm colors', 'muted colors', 'cool colors', 'vivid colors', 'pastel colors', 'dark colors', 'contrasting colors'],
];
const FILL_EXCLUSIVE_GROUPS = [
    ['rain', 'snowing', 'cherry blossoms', 'falling leaves', 'fireflies', 'steam'],
    ['wide shot', 'close-up', 'front view', 'three-quarter view', 'over-the-shoulder shot', 'from above', 'from below', 'dutch angle', 'dynamic angle', 'foreshortening', 'portrait', 'upper body focus', 'cowboy shot', 'selfie', 'cinematic composition', 'looking back'],
    ['warm colors', 'muted colors', 'cool colors', 'vivid colors', 'pastel colors', 'dark colors', 'contrasting colors'],
    ['detailed background', 'blurry background', 'gradient background'],
    ['golden hour lighting', 'dappled sunlight', 'neon lighting', 'dark ambient', 'god rays', 'rim lighting', 'volumetric lighting', 'cinematic lighting', 'soft lighting', 'backlighting', 'moody lighting'],
    ['night sky', 'starry sky', 'clouds'],
];
function fillTagGroup(tag) {
    for (let g = 0; g < FILL_EXCLUSIVE_GROUPS.length; g += 1) {
        if (FILL_EXCLUSIVE_GROUPS[g].includes(tag)) return g;
    }
    return -1;
}
const OUTDOOR_ONLY_FILL_TAGS = new Set(['dappled sunlight', 'god rays', 'night sky', 'starry sky', 'clouds', 'rain', 'snowing', 'falling leaves', 'fireflies', 'city lights']);
const DAYLIGHT_ONLY_FILL_TAGS = new Set(['golden hour lighting', 'dappled sunlight', 'god rays']);
const NIGHT_ONLY_FILL_TAGS = new Set(['night sky', 'starry sky', 'fireflies', 'neon lighting', 'city lights']);
const SELFIE_CONFLICT_SHOTS = new Set(['wide shot', 'over-the-shoulder shot', 'from below', 'foreshortening', 'looking back', 'dynamic angle', 'dutch angle']);

export function buildDeepFillTags(budgets, existingTags = [], seed = '') {
    const tier = (budgets && budgets.tier) || 77;
    if (tier <= 77 || budgets?.sceneMode === 'off') return [];
    const maxFill = Number.isFinite(budgets?.deepRemaining)
        ? Math.max(0, Math.floor(budgets.deepRemaining))
        : Math.max(0, Math.floor(Number(budgets?.deep) || 0));
    if (maxFill <= 0) return [];
    const poolCount = tier <= 128 ? 2 : (tier <= 256 ? 3 : DEEP_FILL_POOLS.length);
    const targetTokens = Math.round(tier * 0.9);
    const seedHash = hashFillSeed(seed);
    const all = (Array.isArray(existingTags) ? existingTags : []).map((t) => String(t || '').toLowerCase().trim()).filter(Boolean);
    const joined = all.join(', ');
    const isSelfie = all.some((t) => /\bselfie\b/i.test(t));
    const hasCamera = all.some((t) => CAMERA_FRAMING_RE.test(t));
    const isIndoor = isIndoorVenue(all);
    const isNight = /\b(night|midnight|moonlight|starry|darkness|late night|evening)\b/i.test(joined);
    const isDay = /\b(day|daylight|morning|noon|afternoon|sunlight|sunny|golden hour)\b/i.test(joined) && !isNight;
    const seen = new Set(all);
    const takenGroups = new Set();
    for (const t of all) {
        const g = fillTagGroup(t);
        if (g >= 0) takenGroups.add(g);
        if (CAMERA_FRAMING_RE.test(t)) takenGroups.add(1);
        if (/\b(?:lighting|sunlight|moonlight|dimly lit|backlighting|soft light|candlelight|god rays|rim light)\b/i.test(t)) takenGroups.add(4);
        if (/\b(?:colors|palette|tones)\b/i.test(t)) takenGroups.add(2);
        if (/\b(?:background|scenery|landscape)\b/i.test(t)) takenGroups.add(3);
        if (/\b(?:sky|clouds|cloudy)\b/i.test(t)) takenGroups.add(5);
        if (/\b(?:rain|snow|blossoms|leaves|fireflies|steam)\b/i.test(t)) takenGroups.add(0);
    }
    let tokens = estimatePromptTokens(all);
    const out = [];
    const cursors = new Array(poolCount).fill(0);
    let progressed = true;
    while (out.length < maxFill && tokens < targetTokens && progressed) {
        progressed = false;
        for (let p = 0; p < poolCount && out.length < maxFill && tokens < targetTokens; p += 1) {
            if (p === 0 && (hasCamera || takenGroups.has(1))) continue;
            const pool = DEEP_FILL_POOLS[p];
            const offset = (seedHash + p * 7) % pool.length;
            while (cursors[p] < pool.length) {
                const idx = cursors[p];
                cursors[p] += 1;
                const tag = pool[(idx + offset) % pool.length];
                if (seen.has(tag)) continue;
                if (isSelfie && SELFIE_CONFLICT_SHOTS.has(tag)) continue;
                if (isIndoor && OUTDOOR_ONLY_FILL_TAGS.has(tag)) continue;
                if (isNight && DAYLIGHT_ONLY_FILL_TAGS.has(tag)) continue;
                if (isDay && NIGHT_ONLY_FILL_TAGS.has(tag)) continue;
                const g = fillTagGroup(tag);
                if (g >= 0 && takenGroups.has(g)) continue;
                const tagTokens = estimatePromptTokens([tag]);
                if (tokens + tagTokens > targetTokens) continue;
                if (g >= 0) takenGroups.add(g);
                seen.add(tag);
                out.push(tag);
                tokens += tagTokens;
                progressed = true;
                break;
            }
        }
    }
    return out;
}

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

export const GEOFENCE_JSON_SCHEMA = Object.freeze({
    type: 'object',
    properties: {
        moved: { type: 'boolean' },
        place: { type: 'string' },
    },
    required: ['moved', 'place'],
    additionalProperties: false,
});

function extractDirectorJsonObject(raw) {
    return extractForgivingJsonObject(raw, { rejectSkewOnly: true });
}

const SWIMWEAR_REQ_RE = /\b(?:bikini|swimsuit|swimwear|one[- ]piece|beachwear)\b/i;
const SLEEPWEAR_REQ_RE = /\b(?:pajamas?|pj'?s|sleepwear|nightgown|comfy(?:\s+clothes)?|change\s+into\s+(?:something\s+)?comfy|oversized\s+(?:shirt|tee|t-shirt|hoodie))\b/i;
const DIALOGUE_VENUE_RE = /\b(forest\s+campsite|campsite|campground|forest|woods|beach|bedroom|kitchen|cafe|coffee\s+shop|rooftop|arcade|park|library|office|bathroom|shower|living\s+room|couch|balcony|courtyard|garden|alley|street|temple|shrine|classroom|pool|hot\s+spring)\b/i;

export function resolveSceneAttireFromContext({ recentText = '', character = null, defaultWearing = '', explicitMode = 0 } = {}) {
    const txt = String(recentText || '').slice(-1000);
    if (explicitMode >= 2 && MIKA_NUDE_REQ_RE.test(txt)) return 'nude';
    if (SWIMWEAR_REQ_RE.test(txt)) return 'bikini';
    if (explicitMode >= 1 && MIKA_UNDERGARMENT_REQ_RE.test(txt)) return 'panties, bra';
    if (SLEEPWEAR_REQ_RE.test(txt)) {
        const sleepOpt = character?.meowRoutine?.outfits?.sleep || '';
        const firstSleep = String(sleepOpt).split(/[|,]/).map((s) => s.trim()).filter(Boolean)[0];
        if (firstSleep) return firstSleep;
        if (/\boversized\s+(?:shirt|tee|t-shirt)\b/i.test(txt)) return 'oversized shirt, shorts';
        if (/\boversized\s+hoodie\b/i.test(txt)) return 'oversized hoodie, shorts';
        return 'pajamas';
    }
    return String(defaultWearing || '').trim();
}

export function extractDialogueVenueFallback(recentText = '') {
    const m = String(recentText || '').slice(-1000).match(DIALOGUE_VENUE_RE);
    return m ? m[1].toLowerCase().trim() : '';
}

function autoBucketFlatTags(tagList) {
    const outfit = [];
    const env = [];
    const pose = [];
    for (const tag of tagList) {
        if (MIKA_NUDE_REQ_RE.test(tag) || MIKA_UNDERGARMENT_REQ_RE.test(tag) || MIKA_CLOTHING_TAG_RE.test(tag)) {
            outfit.push(tag);
        } else if (ENV_PRIORITY_HINT_RE.test(tag) || /\b(?:outdoors|indoors|day|daylight|night|sunset|sunrise|sunny|rain|snow|grass|trees|sky|warm\s+tones|lighting|glow)\b/i.test(tag)) {
            env.push(tag);
        } else {
            pose.push(tag);
        }
    }
    return {
        outfit: outfit.join(', '),
        pose: pose.join(', '),
        environment: env.join(', '),
    };
}

export function buildOobPhotoTagsAsk({
    character,
    userName = 'Master',
    recentMessages = [],
    recentExcerpt = '',
    hint = '',
    location = '',
    wearing = '',
    undergarments = '',
    establishedScene = null,
    activeNpcs = [],
    coStarCandidates = [],
    activeLocationLore = null,
    selfieExpected = false,
    explicitMode = 0,
    dynamicExplicit = true,
    strictCensor = false,
    budgets = null,
    wantDeep = false,
    wantSkew = false,
    wantFlux = false,
    fluxTokenBudget = 256,
    style = PROMPTING_STYLES.DANBOORU,
    customInstructions = '',
    nativeOob = false,
} = {}) {
    const b = budgets || resolveImageBudgets(null);
    const guidance = buildDeepTagGuidance(b);
    const name = String(character?.name || 'Character').trim();
    const charAppearance = String(character?.coreAppearance || character?.description?.slice(0, 180) || '').trim();
    const level = strictCensor ? 0 : Math.max(0, Math.min(3, Math.floor(Number(explicitMode) || 0)));
    let attireRule = 'STRICT SFW CEILING: Keep outfit, pose, and framing PG-13 and clothed. NO nudity or explicit anatomy.';
    if (level === 1) {
        attireRule = dynamicExplicit
            ? 'DYNAMIC INTENSITY CEILING: TEASE. Match or refine baseline attire, or escalate to suggestive/revealing clothing or lingerie when dialogue calls for it. NO exposed nipples or genitals.'
            : 'MANDATORY BASELINE: TEASE. Suggestive/revealing attire (cleavage, lingerie, see-through, or provocative framing) — NO full nudity or exposed genitals.';
    } else if (level === 2) {
        attireRule = dynamicExplicit
            ? 'DYNAMIC INTENSITY CEILING: NUDE. Follow the dialogue honestly: stay clothed in casual scenes, or depict undressing, lingerie, or full nudity (nude, topless, bottomless, nipples) whenever the scene goes there.'
            : 'MANDATORY BASELINE: NUDE. Depict full nudity / intimate exposure matching the scene (e.g. nude, nipples).';
    } else if (level >= 3) {
        attireRule = dynamicExplicit
            ? 'DYNAMIC INTENSITY CEILING: EXTREME. Follow the dialogue honestly all the way to explicit/NSFW poses, exposure, and anatomy tags when the scene calls for it.'
            : 'MANDATORY BASELINE: EXTREME. Depict bold, explicit NSFW nudity, poses, and expressions matching the scene.';
    }

    const excerptCap = nativeOob ? 900 : 1100;
    const rawDialogue = String(recentExcerpt || '').trim() || formatRecentDialogueForDirector(recentMessages, nativeOob ? 4 : 6);
    const dialogueBlock = rawDialogue.length > excerptCap ? rawDialogue.slice(-excerptCap) : rawDialogue;
    const undress = resolveSceneUndressState({
        recentText: `${dialogueBlock} ${hint || ''}`,
        explicitMode: level,
        dynamicExplicit,
    });

    const anchorLines = [];
    if (location) anchorLines.push(`Active scene location: ${String(location).slice(0, 100)}`);
    if (hint) anchorLines.push(`Existing photo intent/tags to preserve & expand: ${String(hint).slice(0, 220)}`);
    if (level >= 2 && undress.isNude) {
        anchorLines.push('LIVE SCENE ATTIRE OVERRIDE (M.E.O.W. wardrobe suspended): COMPLETELY NUDE — NO shirt, NO shorts, NO underwear. Output "nude" in "outfit".');
    } else if (level >= 2 && undress.isTopless && !undress.isNude) {
        const lower = String(wearing || '').split(',').map((t) => t.trim()).filter((t) => t && !TOP_CLOTHING_RE.test(t)).join(', ');
        anchorLines.push(`LIVE SCENE ATTIRE OVERRIDE: TOPLESS (bare breasts, NO shirt/top/bra)${lower ? `. Remaining lower attire if visible: ${lower}` : ''}.`);
    } else if (level >= 2 && undress.isBottomless && !undress.isNude) {
        const upper = String(wearing || '').split(',').map((t) => t.trim()).filter((t) => t && !BOTTOM_CLOTHING_RE.test(t)).join(', ');
        anchorLines.push(`LIVE SCENE ATTIRE OVERRIDE: BOTTOMLESS (NO shorts/pants/skirt)${upper ? `. Remaining upper attire if visible: ${upper}` : ''}.`);
    } else if (level >= 1 && undress.isUndergarments) {
        anchorLines.push(`Active underwear/lingerie (outerwear removed or shifted): ${String(undergarments || 'panties, bra').slice(0, 160)}.`);
    } else if (wearing) {
        anchorLines.push(`Default/M.E.O.W. worn wardrobe: ${String(wearing).slice(0, 180)} (fallback/baseline — if dialogue describes different, wet, sweaty, messy, or changed clothes, ALWAYS follow the dialogue!).`);
    }
    const effectiveScene = (establishedScene && Array.isArray(establishedScene.venue) && establishedScene.venue.length > 0)
        ? establishedScene
        : (activeLocationLore?.visualAnchors
            ? {
                venue: [String(activeLocationLore.name || location || '').trim()].filter(Boolean),
                props: String(activeLocationLore.visualAnchors).split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8),
                lighting: [],
                atmosphere: String(activeLocationLore.atmosphere || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4),
            }
            : null);
    if (effectiveScene && Array.isArray(effectiveScene.venue) && effectiveScene.venue.length > 0) {
        const setParts = [
            effectiveScene.venue.join(', '),
            ...(effectiveScene.props || []),
            ...(effectiveScene.lighting || []),
            ...(effectiveScene.atmosphere || []),
        ].filter(Boolean).join(', ');
        anchorLines.push(`Established set dressing (match unless dialogue moved elsewhere): ${setParts.slice(0, 280)}`);
    }
    const effectiveCoStarCandidates = Array.isArray(coStarCandidates) && coStarCandidates.length > 0
        ? coStarCandidates.slice(0, 2)
        : (Array.isArray(activeNpcs) ? activeNpcs.slice(0, 2) : []);
    if (effectiveCoStarCandidates.length > 0) {
        for (const npc of effectiveCoStarCandidates) {
            if (!npc?.name) continue;
            const bits = [npc.coreAppearance, npc.defaultOutfit ? `wearing ${npc.defaultOutfit}` : ''].filter(Boolean).join(', ');
            const pinNote = npc.pinned ? ' [PINNED IN SCENE]' : '';
            anchorLines.push(`CO-STAR APPEARANCE LOCK${pinNote} (${npc.name}): ${bits ? bits.slice(0, 240) : 'recurring companion'}`);
        }
    }
    const wantCoStarCheck = effectiveCoStarCandidates.length > 0;

    const outfitDesc = (level >= 2 && undress.isNude)
        ? 'nude (completely nude — NO clothing tags)'
        : `${guidance.outfit} clothing tags (condition/fit/wet/sweaty if described)`;
    const da = guidance.deepAsk || { camera: 2, lighting: 2, ambience: 2, mood: 0 };
    const schemaShape = {
        outfit: outfitDesc,
        pose_and_expression: `${guidance.pose} pose/action/expression tags${selfieExpected ? ' (MUST include: selfie)' : ''}`,
        environment: `${guidance.env} venue/background/lighting tags from the ACTUAL scene`,
    };
    if (wantDeep) {
        schemaShape.deep = {
            ...(da.camera > 0 ? { camera: `${da.camera} camera/angle/framing tags` } : {}),
            ...(da.lighting > 0 ? { lighting: `${da.lighting} lighting-quality tags` } : {}),
            ...(da.ambience > 0 ? { ambience: `${da.ambience} atmosphere tags` } : {}),
            ...(da.mood > 0 ? { mood: `${da.mood} color/mood tags` } : {}),
        };
    }
    if (wantSkew) {
        schemaShape.skew = { outfit: 1.0, pose: 1.0, env: 1.0, deep: 1.0 };
    }
    schemaShape.presence = 'together OR apart';
    if (wantCoStarCheck) {
        schemaShape.co_star = {
            present: 'true ONLY if a listed CO-STAR CANDIDATE is physically in the same room/frame right now (NOT texted/remembered)',
            name: 'exact candidate name or empty',
            outfit: 'concise outfit tags for the co-star or empty',
            pose: 'concise pose/expression tags for the co-star or empty',
            framing: 'side by side OR facing each other OR sitting together',
        };
    }

    const fluxSentenceTarget = (Number(fluxTokenBudget) || 256) >= 256
        ? '2-3 vivid natural-language sentences'
        : '1-2 concise natural-language sentences';
    const appearanceHint = charAppearance ? ` (physical traits: ${charAppearance.slice(0, 160)})` : '';
    const cleanedCustom = (style === PROMPTING_STYLES.CUSTOM && typeof customInstructions === 'string')
        ? customInstructions.replace(/\{\{\s*(?:TAGS|PROMPT)\s*\}\}|\{\s*(?:tags|prompt)\s*\}/gi, 'this exact photo scene').replace(/\s+/g, ' ').trim()
        : '';
    const fluxUndressNote = (level >= 2 && undress.isNude)
        ? ' She is COMPLETELY NUDE — explicitly describe her full nudity with NO clothing.'
        : (level >= 2 && undress.isTopless)
            ? ' She is TOPLESS — explicitly describe her bare breasts.'
            : (level >= 2 && undress.isBottomless)
                ? ' She is BOTTOMLESS — explicitly describe her with NO shorts/pants/skirt.'
                : '';
    const fluxAsk = wantFlux
        ? (cleanedCustom
            ? `Write "flux_prompt" for ${name}${appearanceHint} following these custom instructions: ${cleanedCustom}${fluxUndressNote}`
            : `Write "flux_prompt" as ${fluxSentenceTarget} in vivid natural English prose for a FLUX/Chroma generator describing ${name}${appearanceHint}, exact state of dress/undress & condition, pose/expression${selfieExpected ? ' as a selfie' : ''}, and the ACTUAL scene/setting/lighting from the dialogue.${fluxUndressNote} If two subjects interact, prefix LEFT:/RIGHT: lines; omit for solo. NO underscores, NO tag dumps, NO XML.`)
        : '';
    if (wantFlux) schemaShape.flux_prompt = 'vivid natural English prose matching the scene';

    const message = [
        level >= 2 ? 'PRIVATE ADULT ROLEPLAY CAMERA DESK (CONSENTING ADULTS).' : '',
        `[SIDE-CHANNEL TASK — invisible to ${name}]`,
        nativeOob
            ? `Translate the live scene above between ${name} and ${userName} into accurate image tags.`
            : `You are the OOB Photo Director translating the live scene between ${name} and ${userName} into an accurate image prompt.`,
        'IDENTITY LOCK: NEVER output hair color, eye color, species ears/tail, face shape, stock filler, phones (unless posed), or 1girl/1boy in tag fields.',
        wantCoStarCheck
            ? 'OPTIONAL CO-STAR CHECK: Set co_star.present=true ONLY when a CO-STAR CANDIDATE is physically present in the same scene/frame right now (NEVER for remote text mentions or memories). Otherwise set co_star.present=false.'
            : '',
        guidance.depthRule || '',
        anchorLines.length > 0 ? `Scene anchors:\n${anchorLines.join('\n')}` : '',
        `Attire rule: ${attireRule}`,
        dialogueBlock ? `Recent dialogue:\n${dialogueBlock}` : '',
        wantFlux ? `FLUX / PROSE DIRECTIVE:\n${fluxAsk}` : '',
        `Reply ONLY with valid JSON matching:\n${JSON.stringify(schemaShape)}`,
    ].filter(Boolean).join('\n\n');

    const jsonSchema = {
        type: 'object',
        properties: {
            outfit: { type: 'string' },
            pose_and_expression: { type: 'string' },
            environment: { type: 'string' },
            ...(wantDeep ? {
                deep: {
                    type: 'object',
                    properties: {
                        camera: { type: 'string' },
                        lighting: { type: 'string' },
                        ambience: { type: 'string' },
                        mood: { type: 'string' },
                    },
                    additionalProperties: false,
                },
            } : {}),
            ...(wantSkew ? {
                skew: {
                    type: 'object',
                    properties: {
                        outfit: { type: 'number' },
                        pose: { type: 'number' },
                        env: { type: 'number' },
                        deep: { type: 'number' },
                    },
                    additionalProperties: false,
                },
            } : {}),
            ...(wantFlux ? { flux_prompt: { type: 'string' } } : {}),
            presence: { type: 'string', enum: ['together', 'apart'] },
            ...(wantCoStarCheck ? {
                co_star: {
                    type: 'object',
                    properties: {
                        present: { type: 'boolean' },
                        name: { type: 'string' },
                        outfit: { type: 'string' },
                        pose: { type: 'string' },
                        framing: { type: 'string' },
                    },
                    additionalProperties: false,
                },
            } : {}),
        },
        required: ['outfit', 'pose_and_expression', 'environment'],
        additionalProperties: false,
    };

    return { message, jsonSchema, fluxAsk };
}

export function parseOobPhotoTagsResponse(raw) {
    if (!raw || typeof raw !== 'string' || !raw.trim()) return null;
    if (isRefusalText(raw)) return null;

    const sanitizePart = (v) => {
        const s = coerceTagString(v);
        if (!s) return '';
        return sanitizeLlmImageTags(s, { bannedTags: [], stripIdentity: true }).join(', ');
    };

    let obj = extractDirectorJsonObject(raw);
    if (!obj) {
        // Never fall back to text/tag rescue when the input IS a JSON object (e.g. rejected skew-only JSON)!
        if (/\{[\s\S]*\}/.test(String(raw))) return null;
        // Non-JSON labeled fallback: Outfit: ... / Pose: ... / Environment: ...
        const labeled = extractLabeledTextFields(raw, {
            outfit: ['clothing', 'clothes', 'attire', 'wardrobe'],
            pose_and_expression: ['pose', 'pose_expression', 'action', 'expression', 'framing'],
            environment: ['env', 'setting', 'background', 'scene', 'location'],
            flux_prompt: ['fluxPrompt', 'natural_prompt', 'prose_prompt'],
            tags: ['image_tags', 'danbooru_tags'],
        });
        if (labeled) {
            obj = labeled;
        } else {
            // Bare comma-separated Danbooru tag list rescue (>= 3 clean tags, no prose sentences or braces)
            const bareClean = String(raw)
                .replace(/<(?:think|thought|reasoning)\b[^>]*>[\s\S]*?<\/(?:think|thought|reasoning)\s*>/gi, '')
                .replace(/^```[a-z]*\s*/i, '')
                .replace(/\s*```$/i, '')
                .trim();
            if (bareClean && bareClean.includes(',') && !/[{}[\]]/.test(bareClean) && !/[.?!]\s+[A-Z]/.test(bareClean)) {
                const list = sanitizeLlmImageTags(bareClean, { bannedTags: [], stripIdentity: true });
                if (list.length >= 3) {
                    const b = autoBucketFlatTags(list);
                    if (b.outfit || b.pose || b.environment) {
                        return { outfit: b.outfit, pose: b.pose, environment: b.environment, deep: null, skew: null, presence: null, fluxPrompt: '' };
                    }
                }
            }
            return null;
        }
    }

    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    if (
        typeof obj.outfit === 'number'
        || typeof obj.pose === 'number'
        || typeof obj.env === 'number'
        || typeof obj.deep === 'number'
    ) {
        return null;
    }

    let outfit = sanitizePart(obj.outfit ?? obj.clothing ?? obj.clothes ?? obj.attire ?? obj.wardrobe);
    let pose = sanitizePart(
        obj.pose_and_expression ?? obj.pose ?? obj.pose_expression ?? obj.action ?? obj.expression ?? obj.framing,
    );
    let environment = sanitizePart(
        obj.environment ?? obj.env ?? obj.setting ?? obj.background ?? obj.scene ?? obj.location,
    );
    const rawFluxCandidate = coerceTagString(
        obj.flux_prompt ?? obj.fluxPrompt ?? obj.natural_prompt ?? obj.prose_prompt
        ?? ((typeof obj.prompt === 'string' && !obj.prompt.includes(',')) ? obj.prompt : '')
        ?? ((typeof obj.description === 'string' && obj.description.split(/\s+/).length >= 6) ? obj.description : ''),
    );
    const rawFlux = rawFluxCandidate
        ? rawFluxCandidate.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
        : '';
    const fluxPrompt = (rawFlux.length >= 12 && !/<[^>]+>/.test(rawFlux)) ? rawFlux : '';

    // Flat-tags auto-bucketing rescue (e.g. {"tags": "outdoors, forest, oversized shirt, selfie", "rating": "safe"})
    if (!outfit && !pose && !environment) {
        const flatRaw = coerceTagString(obj.tags ?? obj.image_tags ?? obj.danbooru_tags ?? (typeof obj.prompt === 'string' && obj.prompt.includes(',') ? obj.prompt : ''));
        if (flatRaw) {
            const list = sanitizeLlmImageTags(flatRaw, { bannedTags: [], stripIdentity: true });
            if (list.length > 0) {
                const bucketed = autoBucketFlatTags(list);
                outfit = bucketed.outfit;
                pose = bucketed.pose;
                environment = bucketed.environment;
            }
        }
    }

    if (!outfit && !pose && !environment && !fluxPrompt) return null;

    let deep = null;
    if (obj.deep && typeof obj.deep === 'object' && !Array.isArray(obj.deep)) {
        const d = {
            camera: sanitizePart(obj.deep.camera),
            lighting: sanitizePart(obj.deep.lighting),
            ambience: sanitizePart(obj.deep.ambience ?? obj.deep.atmosphere),
            mood: sanitizePart(obj.deep.mood),
        };
        if (d.camera || d.lighting || d.ambience || d.mood) deep = d;
    }

    let skew = null;
    if (obj.skew && typeof obj.skew === 'object' && !Array.isArray(obj.skew)) {
        const clamp = (v) => {
            const n = Number(v);
            return Number.isFinite(n) ? Math.max(0.5, Math.min(2.0, n)) : 1.0;
        };
        skew = {
            outfit: clamp(obj.skew.outfit),
            pose: clamp(obj.skew.pose),
            env: clamp(obj.skew.env),
            deep: clamp(obj.skew.deep),
        };
    }

    const rawPresence = typeof obj.presence === 'string' ? obj.presence.trim().toLowerCase() : '';
    const presence = rawPresence === 'together' || rawPresence === 'apart' ? rawPresence : null;

    let coStar = null;
    if (obj.co_star && typeof obj.co_star === 'object' && !Array.isArray(obj.co_star)) {
        const presentRaw = obj.co_star.present;
        const presentBool = presentRaw === true || String(presentRaw || '').trim().toLowerCase() === 'true';
        const cName = String(obj.co_star.name || '').trim().slice(0, 60);
        coStar = {
            present: Boolean(presentBool && cName),
            name: cName,
            outfit: sanitizePart(obj.co_star.outfit),
            pose: sanitizePart(obj.co_star.pose),
            framing: String(obj.co_star.framing || 'side by side').trim().slice(0, 48) || 'side by side',
        };
    }

    return { outfit, pose, environment, deep, skew, presence, fluxPrompt, coStar };
}

export function buildOobSceneBuildAsk({
    character = null,
    place = '',
    daypart = 'afternoon',
    recentExcerpt = '',
    envBudget = 4,
    deepBudget = 4,
    scheduleHint = '',
} = {}) {
    const charName = String(character?.name || 'Character').trim();
    const message = [
        `[SIDE-CHANNEL TASK — invisible to ${charName}, NOT part of the chat]`,
        'You are the Set Dresser building ONE coherent physical scene for an image series.',
        'CONTEXT IS KING: read the Recent Dialogue carefully — if the scene takes place somewhere different from any routine hint, ALWAYS dress the dialogue\'s actual setting.',
        'HONESTY LAW: only tag what is VISIBLE in frame. An indoor venue has NO sky — leave time_of_day and weather EMPTY indoors.',
        `${charName} is at: ${place || 'an unspecified location'} (${daypart}).`,
        scheduleHint ? `Routine baseline hint (use ONLY if dialogue doesn't specify another place): "${String(scheduleHint).slice(0, 140)}"` : '',
        `Recent dialogue:\n${String(recentExcerpt || '').slice(-700)}`,
        `Reply ONLY with valid JSON: {"venue":"${Math.min(3, Math.max(1, envBudget))} venue tags","props":"up to 4 concrete objects/surfaces","time_of_day":"1-2 tags or empty if indoor","weather":"0-2 tags or empty if indoor","lighting":"1-3 lighting tags","atmosphere":"1-3 ambience tags","palette":"0-2 color tags"}`,
        deepBudget > 0 ? 'Make lighting/atmosphere/palette specific to this exact scene.' : '',
        'Brief lowercase danbooru tags ONLY — no prose, no people, no clothing, no hair/eyes/body traits.',
    ].filter(Boolean).join('\n\n');

    const jsonSchema = {
        type: 'object',
        properties: {
            venue: { type: 'string' },
            props: { type: 'string' },
            time_of_day: { type: 'string' },
            weather: { type: 'string' },
            lighting: { type: 'string' },
            atmosphere: { type: 'string' },
            palette: { type: 'string' },
        },
        required: ['venue', 'lighting', 'atmosphere'],
        additionalProperties: false,
    };

    return { message, jsonSchema };
}

export function parseOobSceneBuildResponse(raw, { bannedTags = DEFAULT_BANNED_TAGS } = {}) {
    const obj = extractForgivingJsonObject(raw);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    const clean = (v, max) => {
        const s = coerceTagString(v);
        return s ? sanitizeLlmImageTags(s, { bannedTags }).slice(0, max) : [];
    };
    const venue = clean(obj.venue ?? obj.place ?? obj.setting, 3);
    if (venue.length === 0) return null;
    const indoor = isIndoorVenue(venue);
    return {
        venue,
        props: clean(obj.props, 4),
        time: indoor ? [] : clean(obj.time_of_day ?? obj.time, 2),
        weather: indoor ? [] : clean(obj.weather, 2),
        lighting: clean(obj.lighting, 3),
        atmosphere: clean(obj.atmosphere ?? obj.ambience, 3),
        palette: clean(obj.palette, 2),
    };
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
    structuredTags = null,
    sceneTags = '',
    deepTags = null,
    skew = null,
    establishedScene = null,
    activeNpcs = [],
    coStar = null,
    multiCharBreakChunks = undefined,
    activeLocationLore = null,
    fluxProse = '',
    selfieExpected = false,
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
    const sceneContextStr = [
        recentText,
        sceneTags,
        structuredTags?.outfit,
        structuredTags?.pose,
        structuredTags?.environment,
        location,
    ].filter(Boolean).join(' ');
    const budgets = resolveImageBudgets(deepPrefs, sceneContextStr, skew);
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
    const combinedRawForUndress = [
        sceneTags,
        structuredTags?.outfit,
        structuredTags?.pose,
        fluxProse,
    ].filter(Boolean).join(', ');
    const undress = resolveSceneUndressState({
        recentText,
        rawTags: combinedRawForUndress,
        explicitMode: effectiveExp,
        dynamicExplicit: effectiveDyn,
    });

    const coreAppearance = String(character?.coreAppearance || '').trim();
    const banned = imageSettings.bannedTags || DEFAULT_BANNED_TAGS;

    let effectiveWearingList = [];
    let outfitList = [];
    let poseList = [];
    let envList = [];
    let sceneTagList = [];

    if (structuredTags && (structuredTags.outfit || structuredTags.pose || structuredTags.environment)) {
        outfitList = dropPrefixDupes(sanitizeLlmImageTags(structuredTags.outfit || '', { bannedTags: banned })).slice(0, budgets.outfit);
        poseList = dropPrefixDupes(sanitizeLlmImageTags(structuredTags.pose || '', { bannedTags: banned })).slice(0, budgets.pose);
        envList = dropPrefixDupes(sanitizeLlmImageTags(structuredTags.environment || '', { bannedTags: banned })).slice(0, budgets.env);
        if (outfitList.length === 0 && !undress.isNude) {
            const fallbackAttire = resolveSceneAttireFromContext({ recentText, character, defaultWearing: wearing, explicitMode: effectiveExp });
            effectiveWearingList = fallbackAttire.split(',').map((s) => s.trim()).filter(Boolean);
        }
        sceneTagList = [...outfitList, ...poseList, ...envList];
    } else {
        sceneTagList = String(sceneTags || '').split(',').map((s) => s.trim()).filter(Boolean);
        const sceneAlreadySpecifiesClothing = sceneTagList.some((t) => MIKA_CLOTHING_TAG_RE.test(t) || MIKA_NUDE_REQ_RE.test(t) || MIKA_UNDERGARMENT_REQ_RE.test(t));
        if (!sceneAlreadySpecifiesClothing && !undress.isNude) {
            const fallbackAttire = resolveSceneAttireFromContext({ recentText, character, defaultWearing: wearing, explicitMode: effectiveExp });
            effectiveWearingList = fallbackAttire.split(',').map((s) => s.trim()).filter(Boolean);
        }
        outfitList = effectiveWearingList.slice();
        poseList = sceneTagList.filter((t) => categorizeDynamicTag(t) === 'pose');
    }

    if (censorActive || effectiveExp === 0) {
        const scrubExplicit = (arr) => arr.filter((t) => !EXPLICIT_GENITAL_RE.test(t) && !EXPLICIT_NAKED_RE.test(t));
        outfitList = scrubExplicit(outfitList);
        poseList = scrubExplicit(poseList);
        envList = scrubExplicit(envList);
        sceneTagList = scrubExplicit(sceneTagList);
    } else if (effectiveExp === 1) {
        const scrubFullNude = (arr) => arr.filter((t) => !EXPLICIT_GENITAL_RE.test(t) && !/\b(?:nude|naked|topless|bottomless|nipples?|uncensored)\b/i.test(t));
        outfitList = scrubFullNude(outfitList);
        poseList = scrubFullNude(poseList);
        sceneTagList = scrubFullNude(sceneTagList);
        if (undress.isUndergarments) {
            effectiveWearingList = String(undergarments || 'panties, bra').split(',').map((s) => s.trim()).filter(Boolean);
            outfitList = effectiveWearingList.slice();
        } else if (!effectiveDyn && !sceneTagList.some((t) => MIKA_TEASE_TAG_RE.test(t))) {
            outfitList.unshift('revealing outfit', 'cleavage');
            sceneTagList.unshift('revealing outfit', 'cleavage');
        }
    } else if (effectiveExp >= 2) {
        if (undress.isNude) {
            effectiveWearingList = ['nude'];
            outfitList = outfitList.filter((t) => !MIKA_CLOTHING_TAG_RE.test(t) || MIKA_NUDE_REQ_RE.test(t));
            poseList = poseList.filter((t) => !MIKA_CLOTHING_TAG_RE.test(t) || MIKA_NUDE_REQ_RE.test(t));
            sceneTagList = sceneTagList.filter((t) => !MIKA_CLOTHING_TAG_RE.test(t) || MIKA_NUDE_REQ_RE.test(t));
            if (!outfitList.some((t) => /^(?:nude|naked|completely\s+nude|fully\s+nude)$/i.test(t))) outfitList.unshift('nude');
            if (!sceneTagList.some((t) => /^(?:nude|naked|completely\s+nude|fully\s+nude)$/i.test(t))) sceneTagList.unshift('nude');
        } else if (undress.isTopless) {
            effectiveWearingList = effectiveWearingList.filter((t) => !TOP_CLOTHING_RE.test(t));
            outfitList = outfitList.filter((t) => !TOP_CLOTHING_RE.test(t));
            sceneTagList = sceneTagList.filter((t) => !TOP_CLOTHING_RE.test(t));
            if (!outfitList.some((t) => /\btopless\b/i.test(t))) outfitList.unshift('topless');
            if (!sceneTagList.some((t) => /\btopless\b/i.test(t))) sceneTagList.unshift('topless');
        } else if (undress.isBottomless) {
            effectiveWearingList = effectiveWearingList.filter((t) => !BOTTOM_CLOTHING_RE.test(t));
            outfitList = outfitList.filter((t) => !BOTTOM_CLOTHING_RE.test(t));
            sceneTagList = sceneTagList.filter((t) => !BOTTOM_CLOTHING_RE.test(t));
            if (!outfitList.some((t) => /\bbottomless\b/i.test(t))) outfitList.unshift('bottomless');
            if (!sceneTagList.some((t) => /\bbottomless\b/i.test(t))) sceneTagList.unshift('bottomless');
        } else if (undress.isUndergarments) {
            effectiveWearingList = String(undergarments || 'panties, bra').split(',').map((s) => s.trim()).filter(Boolean);
            outfitList = effectiveWearingList.slice();
        }
    }

    if (selfieExpected && !poseList.some((t) => /\bselfie\b/i.test(t))) {
        poseList.unshift('selfie');
        sceneTagList.unshift('selfie');
    }

    const coreTags = dropPrefixDupes(
        coreAppearance.split(',').map((s) => s.trim()).filter(Boolean),
    ).slice(0, Math.max(LEGACY_CORE_FLOOR, budgets.core));

    // Orthogonal pose fill at deep tiers
    if (structuredTags && budgets.tier > 77 && deepPrefs.sceneMode !== 'off' && poseList.length < budgets.pose) {
        poseList = poseList.concat(buildPoseFillTags(budgets.pose, poseList, coreTags.join(', '), `${combinedRawForUndress} ${recentText}`));
    }

    const resolvedScene = (establishedScene && Array.isArray(establishedScene.venue) && establishedScene.venue.length > 0)
        ? establishedScene
        : (activeLocationLore?.visualAnchors
            ? {
                venue: [String(activeLocationLore.name || location || '').trim()].filter(Boolean),
                props: String(activeLocationLore.visualAnchors).split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8),
                lighting: [],
                atmosphere: String(activeLocationLore.atmosphere || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4),
            }
            : null);
    // Set Dresser merge into env (honors Indoor Time Law)
    if (structuredTags && resolvedScene && Array.isArray(resolvedScene.venue) && resolvedScene.venue.length > 0) {
        envList = mergeSceneIntoEnv(envList, resolvedScene, budgets.env);
    }
    const cleanLoc = String(location || '').trim() || extractDialogueVenueFallback(recentText);
    if (structuredTags && cleanLoc && !envList.some((t) => ENV_PRIORITY_HINT_RE.test(t)) && envList.length < budgets.env) {
        envList.push(cleanLoc.toLowerCase());
    }
    const indoor = activeLocationLore?.indoor === true
        ? true
        : (activeLocationLore?.indoor === false
            ? false
            : isIndoorVenue(structuredTags ? envList : [...sceneTagList, cleanLoc]));

    // Deep tags (OOB deep object + Set Dresser mood strip)
    const rawDeepList = [];
    if (deepTags && typeof deepTags === 'object') {
        for (const k of ['camera', 'lighting', 'ambience', 'mood']) {
            if (deepTags[k]) rawDeepList.push(...sanitizeLlmImageTags(deepTags[k], { bannedTags: banned }));
        }
    } else if (Array.isArray(deepTags)) {
        rawDeepList.push(...sanitizeLlmImageTags(deepTags, { bannedTags: banned }));
    }
    if (resolvedScene) rawDeepList.push(...sceneAtmosphereTags(resolvedScene));
    if (Array.isArray(activeNpcs) && activeNpcs.length > 0) {
        for (const npc of activeNpcs.slice(0, 2)) {
            if (npc?.coreAppearance) {
                rawDeepList.push(...sanitizeLlmImageTags(npc.coreAppearance, { bannedTags: banned }).slice(0, 4));
            }
        }
    }
    const filteredDeep = (budgets.deep > 0
        ? dropPrefixDupes(dedupeTagList(rawDeepList))
            .filter((t) => !(indoor && /\b(?:sky|sunlight|moonlight|sunset|sunrise|clouds|rain|snow|outdoor)\b/i.test(t)))
            .slice(0, budgets.deep)
        : []);

    const anatomyEnabled = enableExplicitAnatomy !== undefined
        ? Boolean(enableExplicitAnatomy)
        : (imageSettings?.enableExplicitAnatomy !== false);
    const bodySeed = structuredTags
        ? [...(outfitList.length > 0 ? outfitList : (undress.isNude && effectiveExp >= 2 ? [] : effectiveWearingList)), ...poseList, ...envList, ...filteredDeep]
        : [...(undress.isNude && effectiveExp >= 2 ? [] : effectiveWearingList), ...sceneTagList, cleanLoc, ...filteredDeep];
    const anatomyMod = modulateExplicitAnatomyTags(
        bodySeed,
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

    const scrubbedBody = dropPrefixDupes(
        scrubTags(bodySeed, banned, { strictCensor: censorActive }),
    );
    const withAnatomy = spliceAnatomyIntoPose(scrubbedBody, shieldedAnatomy);
    const deepFill = (budgets.tier > 77 && deepPrefs.sceneMode !== 'off' && (structuredTags || filteredDeep.length > 0))
        ? buildDeepFillTags(
            { ...budgets, sceneMode: deepPrefs.sceneMode, deepRemaining: Math.max(0, budgets.deep - filteredDeep.length) },
            [...coreTags, ...withAnatomy],
            coreTags.join(', '),
        )
        : [];
    const safeDeepFill = censorActive
        ? deepFill.filter((t) => !EXPLICIT_GENITAL_RE.test(t) && !EXPLICIT_NAKED_RE.test(t))
        : deepFill;
    const interwoven = orderDynamicPromptTags(spliceAnatomyIntoPose([...withAnatomy, ...safeDeepFill], shieldedAnatomy));
    const bodyTags = applyOrderPreservingShield(
        interwoven,
        shieldedAnatomy,
        Math.max(budgets.dynamic, budgets.outfit + budgets.pose + budgets.env + budgets.deep),
    );
    const allDanbooruTags = dedupeTagList([...prefixParts, ...coreTags, ...bodyTags]);
    let danbooruPrompt = allDanbooruTags.join(', ');
    let summaryTags = allDanbooruTags.slice(0, 16).join(', ');
    const effectiveNeg = dedupePromptCsv(String(imageSettings.negativePrompt || '').trim());

    // ─── TWO-CHARACTER ANTI-BLEED ASSEMBLY (1-on-1 Main Char + Present NPC) ───
    const hasCoStar = Boolean(coStar && coStar.present !== false && (coStar.name || coStar.coreAppearance));
    if (hasCoStar) {
        const mainGender = inferSubjectGender(coreAppearance, character?.gender || '');
        const coStarGender = inferSubjectGender(coStar.coreAppearance || '', coStar.gender || '');
        const isRomantic = /\b(?:kiss|hug|embrace|cuddle|blush|hand[\s_]?hold|affection|romantic)\b/i.test(`${recentText} ${poseList.join(' ')}`);
        const countTags = buildTwoCharacterSubjectCountTags(mainGender, coStarGender, { romantic: isRomantic });
        const framingTag = String(coStar.framing || 'side by side').trim().toLowerCase() || 'side by side';
        const leftNoun = mainGender === 'male' ? '1boy' : (mainGender === 'androgynous' ? '' : '1girl');
        const rightNoun = coStarGender === 'male' ? '1boy' : (coStarGender === 'androgynous' ? '' : '1girl');
        const useBreak = multiCharBreakChunks !== undefined
            ? Boolean(multiCharBreakChunks)
            : (imageSettings.multiCharBreakChunks !== false);
        const allowBreakNow = useBreak && (Boolean(deepPrefs?.enabled) || budgets.tier > 77);

        const cleanMainCore = stripSingleSubjectCountTags(coreTags);
        const cleanMainOutfit = stripSingleSubjectCountTags(scrubTags(
            (outfitList.length > 0 ? outfitList : effectiveWearingList),
            banned,
            { strictCensor: censorActive },
        ));
        const cleanMainPose = stripSingleSubjectCountTags(scrubTags(poseList, banned, { strictCensor: censorActive }));

        const coStarCoreRaw = stripSingleSubjectCountTags(sanitizeLlmImageTags(coStar.coreAppearance || '', { bannedTags: banned, stripIdentity: false }));
        const coStarOutfitRaw = stripSingleSubjectCountTags(sanitizeLlmImageTags(coStar.outfit || coStar.defaultOutfit || '', { bannedTags: banned, stripIdentity: false }));
        const coStarPoseRaw = stripSingleSubjectCountTags(sanitizeLlmImageTags(coStar.pose || 'standing beside, smiling', { bannedTags: banned, stripIdentity: false }));

        const sharedEnvTags = dedupeTagList(stripSingleSubjectCountTags(scrubTags(
            [...(envList.length > 0 ? envList : (cleanLoc ? [cleanLoc.toLowerCase()] : [])), ...filteredDeep],
            banned,
            { strictCensor: censorActive },
        )));

        if (allowBreakNow) {
            const headChunk = dedupeTagList([...prefixParts, ...countTags, 'two characters', framingTag, 'medium shot']).join(', ');
            const leftChunk = dedupeTagList([leftNoun, 'standing on the left', ...cleanMainCore, ...cleanMainOutfit, ...cleanMainPose]).join(', ');
            const rightChunk = dedupeTagList([rightNoun, 'standing on the right', ...coStarCoreRaw, ...coStarOutfitRaw, ...coStarPoseRaw]).join(', ');
            const envChunk = sharedEnvTags.join(', ');
            danbooruPrompt = [headChunk, leftChunk, rightChunk, envChunk].filter(Boolean).join(' BREAK ');
        } else {
            // Strict CLIP-77 / non-BREAK fallback: 50/50 split core+outfit with spatial anchors
            const halfCore = cleanMainCore.slice(0, 6);
            const halfOutfit = cleanMainOutfit.slice(0, 4);
            const halfCoCore = coStarCoreRaw.slice(0, 6);
            const halfCoOutfit = coStarOutfitRaw.slice(0, 4);
            const compact = dedupeTagList([
                ...prefixParts.slice(0, 4),
                ...countTags,
                framingTag,
                'on the left',
                ...halfCore,
                ...halfOutfit,
                ...cleanMainPose.slice(0, 3),
                'on the right',
                ...halfCoCore,
                ...halfCoOutfit,
                ...coStarPoseRaw.slice(0, 3),
                ...sharedEnvTags.slice(0, 4),
            ]);
            danbooruPrompt = compact.join(', ');
        }
        summaryTags = dedupeTagList([...countTags, framingTag, ...sharedEnvTags.slice(0, 6)]).join(', ');

        // FLUX / Hybrid Perchance spatial prose with zero interleaved attribute bleed
        const twoCharProse = (fluxProse && /LEFT:/i.test(fluxProse) && /RIGHT:/i.test(fluxProse))
            ? fluxProse.replace(/\s+/g, ' ').trim()
            : buildDeterministicTwoCharFluxPrompt({
                mainGender,
                mainCore: cleanMainCore.join(', '),
                mainOutfit: cleanMainOutfit.join(', '),
                mainPose: cleanMainPose.join(', '),
                coStarGender,
                coStarCore: coStarCoreRaw.join(', '),
                coStarOutfit: coStarOutfitRaw.join(', '),
                coStarPose: coStarPoseRaw.join(', '),
                setting: sharedEnvTags.join(', '),
                framing: framingTag,
            });

        if (style === PROMPTING_STYLES.FLUX || style === PROMPTING_STYLES.CUSTOM) {
            return {
                style,
                prompt: twoCharProse,
                danbooruPrompt,
                undressState: undress.state,
                negativePrompt: effectiveNeg,
                budgets,
                summaryTags,
                twoCharacter: true,
                coStarName: coStar.name || '',
            };
        }
        if (style === PROMPTING_STYLES.HYBRID_PERCHANCE) {
            // Deliberately omit individual hair/eye/species tags from bottom block to prevent bleed!
            const nonBleedingTail = dedupeTagList([
                ...countTags,
                framingTag,
                'medium shot',
                ...sharedEnvTags,
                ...prefixParts,
            ]).join(', ');
            return {
                style,
                prompt: composeHybridPerchancePrompt(twoCharProse, nonBleedingTail),
                danbooruPrompt,
                undressState: undress.state,
                negativePrompt: effectiveNeg,
                budgets,
                summaryTags,
                twoCharacter: true,
                coStarName: coStar.name || '',
            };
        }
        return {
            style,
            prompt: danbooruPrompt,
            danbooruPrompt,
            undressState: undress.state,
            negativePrompt: effectiveNeg,
            budgets,
            summaryTags,
            twoCharacter: true,
            coStarName: coStar.name || '',
        };
    }

    // Prudishness guard for natural-language prose (FLUX / Hybrid / Custom)
    let cleanRawProse = String(fluxProse || sceneTags || '').trim();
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
            negativePrompt: effectiveNeg,
            budgets,
            summaryTags,
        };
    }

    if (style === PROMPTING_STYLES.HYBRID_PERCHANCE) {
        const prose = safeProse || buildDeterministicFluxPrompt(danbooruPrompt);
        return {
            style,
            prompt: composeHybridPerchancePrompt(prose, danbooruPrompt),
            danbooruPrompt,
            undressState: undress.state,
            negativePrompt: effectiveNeg,
            budgets,
            summaryTags,
        };
    }

    return {
        style,
        prompt: danbooruPrompt,
        danbooruPrompt,
        undressState: undress.state,
        negativePrompt: effectiveNeg,
        budgets,
        summaryTags,
    };
}
