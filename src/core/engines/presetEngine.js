// ✨ GACHACHAT ROM-06 PRESET ENGINE — SillyTavern / RisuAI / CharX Middleware ✨

export function parsePresetPayload(rawText, fileName = 'preset.json') {
    const parsed = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
    if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid preset file');
    }
    const name = String(parsed.name || parsed.title || fileName.replace(/\.(json|risup|risum|charx)$/i, '')).trim();
    const prompts = Array.isArray(parsed.prompts)
        ? parsed.prompts.filter((p) => p && typeof p === 'object')
        : [];
    const systemPrompt = String(
        parsed.system_prompt ||
        parsed.main_prompt ||
        prompts.find((p) => p.identifier === 'main' && p.content)?.content ||
        '',
    ).trim();
    const postHistory = String(
        parsed.post_history_instructions ||
        parsed.jailbreak_prompt ||
        prompts.find((p) => p.identifier === 'jailbreak' && p.content)?.content ||
        '',
    ).trim();
    return {
        id: `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        name: name || 'Imported Preset',
        systemPrompt: systemPrompt.slice(0, 6000),
        postHistory: postHistory.slice(0, 4000),
        temperature: Number.isFinite(Number(parsed.temperature)) ? Number(parsed.temperature) : null,
        topP: Number.isFinite(Number(parsed.top_p)) ? Number(parsed.top_p) : null,
        source: fileName,
        importedAt: Date.now(),
    };
}

export function applyPresetMiddleware({ systemPrompt = '', postHistory = '', activePreset = null } = {}) {
    if (!activePreset) return { systemPrompt, postHistory };
    return {
        systemPrompt: [systemPrompt, activePreset.systemPrompt].filter(Boolean).join('\n\n'),
        postHistory: [postHistory, activePreset.postHistory].filter(Boolean).join('\n\n'),
    };
}
