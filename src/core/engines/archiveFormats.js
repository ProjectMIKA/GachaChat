// ✨ GACHACHAT ARCHIVE FORMATS — Lossless ARCHIVE & LAYLA plain-text interop ✨

export const ARCHIVE_VERSION = 1;

export function buildArchivePayload({ character, thread, messages = [], memories = [], lorebook = [] } = {}) {
    return {
        format: 'GACHACHAT_ARCHIVE',
        version: ARCHIVE_VERSION,
        createdAt: new Date().toISOString(),
        characterName: character?.name || 'Character',
        messageCount: messages.length,
        character: character || null,
        thread: thread || null,
        messages,
        memories,
        lorebook,
    };
}

export function buildLaylaPlainTextExport({ characterName = 'Character', userName = 'Master', messages = [] } = {}) {
    return (Array.isArray(messages) ? messages : [])
        .map((m) => `${m.role === 'user' ? userName : (m.speakerName || characterName)}: ${String(m.content || '').trim()}`)
        .join('\n\n');
}

export function parseArchivePayload(rawText) {
    const parsed = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid archive JSON');
    if (Array.isArray(parsed.messages)) {
        return {
            format: parsed.format || 'GACHACHAT_ARCHIVE',
            characterName: String(parsed.characterName || parsed.character?.name || 'Imported Chat'),
            messages: parsed.messages.map((m, i) => ({
                id: m.id || `imp_${i}_${Date.now().toString(36)}`,
                role: m.role === 'user' ? 'user' : 'assistant',
                content: String(m.content || ''),
                timestamp: Number(m.timestamp) || Date.now(),
                speakerName: m.speakerName || '',
                imageDataUrl: m.imageDataUrl || '',
                generatedImagePrompt: m.generatedImagePrompt || '',
                mood: m.mood || '',
            })),
            memories: Array.isArray(parsed.memories) ? parsed.memories : [],
            lorebook: Array.isArray(parsed.lorebook) ? parsed.lorebook : [],
            character: parsed.character || null,
        };
    }
    throw new Error('Archive missing messages array');
}
