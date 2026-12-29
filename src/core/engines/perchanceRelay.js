// ✨ GACHACHAT PERCHANCE CLOUD RELAY — Helpers & Channel Sanitizer ✨

export const DEFAULT_PERCHANCE_SLUG = 'ai-text-to-image-generator';
export const VALID_PERCHANCE_RESOLUTIONS = Object.freeze(['512x768', '768x512', '512x512', '768x1024', '1024x768']);
export const PERCHANCE_STYLE_PRESETS = Object.freeze([
    { id: 'drawn_anime', label: 'Drawn Anime' },
    { id: 'cinematic', label: 'Cinematic Photo' },
    { id: 'digital_art', label: 'Digital Art' },
    { id: 'none', label: 'Raw / None' },
]);

export function extractRelayChannel(raw = '') {
    const s = String(raw || '').trim();
    if (!s) return '';
    return s.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function sanitizePerchancePrompt(prompt = '') {
    return String(prompt || '')
        .replace(/\[([^\]]*)\]/g, '$1')
        .replace(/\{([^}]*)\}/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
}

export function resolvePerchancePageUrl(slug = DEFAULT_PERCHANCE_SLUG) {
    const clean = String(slug || DEFAULT_PERCHANCE_SLUG).trim().replace(/^https?:\/\/perchance\.org\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
    return `https://perchance.org/${clean || DEFAULT_PERCHANCE_SLUG}`;
}
