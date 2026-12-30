// ✨ GACHACHAT & DEN ROM-06 PRESET ENGINE — SillyTavern / RisuAI / CharX Middleware ✨
// Supports ST `prompt_order`, Risu custom toggle CBS evaluation, regex scripts with
// envelope shielding (protects <send_image>, <current_location>, <reply>, <heat>, etc.),
// and KV-cache-safe `tail` injection mode.

const CORE_ST_PLACEHOLDERS = new Set([
    'charDescription', 'charPersonality', 'scenario', 'dialogueExamples',
    'chatHistory', 'worldInfoBefore', 'worldInfoAfter', 'personaDescription',
]);

const ENVELOPE_SHIELD_RE = /<(?:send_image|image_prompt|image-prompt|photo_prompt|current_location|routine_update|wardrobe_addition|dream_state|memory|heat|reply|speaker|message|think|thought|System_Event)\b[^>]*>[\s\S]*?<\/(?:send_image|image_prompt|image-prompt|photo_prompt|current_location|routine_update|wardrobe_addition|dream_state|memory|heat|reply|speaker|message|think|thought|System_Event)\s*>|<(?:send_image|heat|current_location)\b[^>]*\/>/gi;

export function evaluateSimpleCbs(text = '', toggleValues = {}) {
    const vars = toggleValues && typeof toggleValues === 'object' ? toggleValues : {};
    let out = String(text || '');
    out = out.replace(/\{\{\s*getglobalvar::([^}]+?)\s*\}\}/gi, (_m, k) => {
        const val = vars[String(k || '').trim()];
        return val === undefined || val === null ? '' : String(val);
    });
    out = out.replace(/\{\{#if\s+([^}]+?)\s*\}\}([\s\S]*?)\{\{\/if\}\}/gi, (_m, cond, body) => {
        const key = String(cond || '').trim().replace(/^toggle_/i, '');
        const val = vars[cond] ?? vars[key];
        const truthy = Boolean(val && val !== '0' && val !== 'false' && val !== 'off');
        return truthy ? body : '';
    });
    return out.trim();
}

export function applyPresetRegexWithShield(text = '', scripts = [], phase = 'output') {
    if (!text || !Array.isArray(scripts) || scripts.length === 0) return String(text || '');
    const shielded = [];
    let work = String(text).replace(ENVELOPE_SHIELD_RE, (match) => {
        const token = `\uE000GCENV${shielded.length}\uE001`;
        shielded.push(match);
        return token;
    });

    for (const sc of scripts) {
        if (!sc || sc.disabled || !sc.in) continue;
        const type = String(sc.type || 'editoutput').toLowerCase();
        if (phase === 'input' && type !== 'editinput' && type !== 'editprocess') continue;
        if (phase === 'output' && type !== 'editoutput' && type !== 'editdisplay') continue;
        try {
            const flags = String(sc.flag || 'g').replace(/[^gimsuy]/g, '') || 'g';
            const re = new RegExp(sc.in, flags);
            work = work.replace(re, String(sc.out ?? ''));
        } catch {
            // Skip malformed regex safely
        }
    }

    return work.replace(/\uE000GCENV(\d+)\uE001/g, (_m, idx) => shielded[Number(idx)] ?? '');
}

export function parsePresetPayload(rawText, fileName = 'preset.json') {
    let parsed = rawText;
    if (typeof rawText === 'string') {
        const trimmed = rawText.trim();
        if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
            throw new Error('Binary .risup/.risum/.charx archives require JSON export (SillyTavern/Risu JSON supported directly).');
        }
        parsed = JSON.parse(trimmed);
    }
    if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid preset file');
    }
    const name = String(parsed.name || parsed.title || fileName.replace(/\.(json|risup|risum|charx)$/i, '')).trim();
    const prompts = Array.isArray(parsed.prompts)
        ? parsed.prompts.filter((p) => p && typeof p === 'object')
        : [];

    // Honor SillyTavern prompt_order when present
    let orderedPrompts = prompts;
    const orderBlocks = Array.isArray(parsed.prompt_order) ? parsed.prompt_order : [];
    const targetBlock = orderBlocks.find((b) => Number(b?.character_id) === 100001) || orderBlocks[orderBlocks.length - 1];
    if (targetBlock && Array.isArray(targetBlock.order) && prompts.length > 0) {
        const byId = new Map(prompts.map((p) => [String(p.identifier || ''), p]));
        orderedPrompts = targetBlock.order
            .filter((o) => o && o.enabled !== false)
            .map((o) => byId.get(String(o.identifier || '')))
            .filter((p) => p && !CORE_ST_PLACEHOLDERS.has(String(p.identifier || '')));
    } else if (prompts.length > 0) {
        orderedPrompts = prompts.filter((p) => p.enabled !== false && !CORE_ST_PLACEHOLDERS.has(String(p.identifier || '')));
    }

    const compiledBlocks = orderedPrompts
        .filter((p) => p.identifier !== 'jailbreak' && typeof p.content === 'string' && p.content.trim())
        .map((p) => p.content.trim());

    const systemPrompt = String(
        parsed.system_prompt
        || parsed.main_prompt
        || compiledBlocks.join('\n\n')
        || '',
    ).trim();
    const postHistory = String(
        parsed.post_history_instructions
        || parsed.jailbreak_prompt
        || prompts.find((p) => p.identifier === 'jailbreak' && p.enabled !== false && p.content)?.content
        || '',
    ).trim();

    const regexScripts = Array.isArray(parsed.regex)
        ? parsed.regex
        : (Array.isArray(parsed.extensions?.regex_scripts)
            ? parsed.extensions.regex_scripts.map((r) => ({
                in: r.findRegex || r.in || '',
                out: r.replaceString ?? r.out ?? '',
                type: r.placement?.includes?.(1) ? 'editinput' : 'editoutput',
                flag: r.flags || 'g',
                disabled: Boolean(r.disabled),
            }))
            : []);

    const rawTemp = Number(parsed.temperature);
    const temperature = Number.isFinite(rawTemp)
        ? (rawTemp > 2 ? Number((rawTemp / 100).toFixed(2)) : rawTemp) // normalize Risu 0..200 scale
        : null;

    return {
        id: `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        name: name || 'Imported Preset',
        systemPrompt: systemPrompt.slice(0, 8000),
        postHistory: postHistory.slice(0, 4000),
        injectionPosition: parsed.injectionPosition === 'append' ? 'append' : 'tail',
        regexScripts,
        toggleValues: parsed.toggleValues && typeof parsed.toggleValues === 'object' ? parsed.toggleValues : {},
        temperature,
        topP: Number.isFinite(Number(parsed.top_p)) ? Number(parsed.top_p) : null,
        source: fileName,
        importedAt: Date.now(),
    };
}

export function applyPresetMiddleware({
    systemPrompt = '',
    postHistory = '',
    activePreset = null,
    toggleValues = null,
} = {}) {
    if (!activePreset) return { systemPrompt, postHistory, tailDirective: '', temperature: null, topP: null };
    const toggles = toggleValues || activePreset.toggleValues || {};
    const evaluatedSys = evaluateSimpleCbs(activePreset.systemPrompt || '', toggles);
    const evaluatedPost = evaluateSimpleCbs(activePreset.postHistory || '', toggles);
    const isTail = activePreset.injectionPosition !== 'append';
    return {
        systemPrompt: isTail ? systemPrompt : [systemPrompt, evaluatedSys].filter(Boolean).join('\n\n'),
        tailDirective: isTail ? evaluatedSys : '',
        postHistory: [postHistory, evaluatedPost].filter(Boolean).join('\n\n'),
        temperature: activePreset.temperature ?? null,
        topP: activePreset.topP ?? null,
    };
}

export function applyPresetOutputRegex(text = '', activePreset = null) {
    if (!activePreset || !Array.isArray(activePreset.regexScripts) || activePreset.regexScripts.length === 0) {
        return String(text || '');
    }
    return applyPresetRegexWithShield(text, activePreset.regexScripts, 'output');
}
