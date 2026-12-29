// ✨ GACHACHAT THEME ENGINE — Terminal Green default + switchable neon presets ✨

export const THEME_PRESETS = Object.freeze([
    {
        id: 'terminal_green',
        label: 'Terminal Green',
        subtitle: 'Matches VS Code obsidian emerald layout',
        bg: '#050806',
        bgElev: '#08100A',
        panel: '#0A120C',
        primary: '#00FF41',
        secondary: '#FFB000',
        meow: '#00FF41',
        accent: '#39FF14',
        rpText: '#9DF7B1',
    },
    {
        id: 'gachaswipe_neon',
        label: 'GachaSwipe Neon',
        subtitle: 'Classic cyan & hot pink glass holography',
        bg: '#050308',
        bgElev: '#0B0914',
        panel: '#0D0A18',
        primary: '#00E5FF',
        secondary: '#FF107A',
        meow: '#00FF41',
        accent: '#B533FF',
        rpText: '#A8F1FF',
    },
    {
        id: 'phosphor_amber',
        label: 'Phosphor Amber',
        subtitle: 'Warm retro CRT phosphor glow',
        bg: '#090603',
        bgElev: '#120C05',
        panel: '#150E06',
        primary: '#FFB000',
        secondary: '#FF6A00',
        meow: '#58FF8A',
        accent: '#FFD54F',
        rpText: '#FFE19C',
    },
    {
        id: 'cyber_violet',
        label: 'Cyber Violet',
        subtitle: 'Synthwave orchid & electric cyan',
        bg: '#07040C',
        bgElev: '#10091A',
        panel: '#120B1F',
        primary: '#B533FF',
        secondary: '#00E5FF',
        meow: '#00FF9D',
        accent: '#FF4FD8',
        rpText: '#E2BAFF',
    },
    {
        id: 'ice_blue',
        label: 'Ice Blue',
        subtitle: 'Crisp glacial terminal & indigo',
        bg: '#04080E',
        bgElev: '#08111D',
        panel: '#0A1422',
        primary: '#38BDF8',
        secondary: '#818CF8',
        meow: '#34D399',
        accent: '#7DD3FC',
        rpText: '#BAE6FD',
    },
    {
        id: 'custom',
        label: 'Custom Hex',
        subtitle: 'Pick your own primary & secondary glow colors',
        bg: '#050806',
        bgElev: '#08100A',
        panel: '#0A120C',
        primary: '#00FF41',
        secondary: '#FFB000',
        meow: '#00FF41',
        accent: '#39FF14',
        rpText: '#9DF7B1',
    },
]);

export const DEFAULT_THEME_ID = 'terminal_green';

export function hexToRgbTriplet(hex, fallback = '0, 255, 65') {
    const clean = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(clean)) {
        const r = parseInt(clean[0] + clean[0], 16);
        const g = parseInt(clean[1] + clean[1], 16);
        const b = parseInt(clean[2] + clean[2], 16);
        return `${r}, ${g}, ${b}`;
    }
    if (/^[0-9a-f]{6}$/i.test(clean)) {
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return `${r}, ${g}, ${b}`;
    }
    return fallback;
}

export function sanitizeHex(hex, fallback = '#00FF41') {
    const raw = String(hex || '').trim();
    if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) return raw.toUpperCase();
    return fallback;
}

export function resolveThemeVars(settings = {}) {
    const themeId = THEME_PRESETS.some((t) => t.id === settings.themeId)
        ? settings.themeId
        : DEFAULT_THEME_ID;
    const preset = THEME_PRESETS.find((t) => t.id === themeId) || THEME_PRESETS[0];
    const primary = themeId === 'custom'
        ? sanitizeHex(settings.customThemePrimary, preset.primary)
        : preset.primary;
    const secondary = themeId === 'custom'
        ? sanitizeHex(settings.customThemeSecondary, preset.secondary)
        : preset.secondary;
    const rpText = sanitizeHex(settings.roleplayTextColor, preset.rpText);
    const meow = themeId === 'custom' ? primary : preset.meow;
    const accent = themeId === 'custom' ? primary : preset.accent;

    return {
        themeId,
        vars: {
            '--gc-bg': preset.bg,
            '--gc-bg-elev': preset.bgElev,
            '--gc-panel': preset.panel,
            '--gc-primary': primary,
            '--gc-primary-rgb': hexToRgbTriplet(primary, '0, 255, 65'),
            '--gc-secondary': secondary,
            '--gc-secondary-rgb': hexToRgbTriplet(secondary, '255, 176, 0'),
            '--gc-meow': meow,
            '--gc-meow-rgb': hexToRgbTriplet(meow, '0, 255, 65'),
            '--gc-accent': accent,
            '--gc-accent-rgb': hexToRgbTriplet(accent, '57, 255, 20'),
            '--gc-rp-text': rpText,
        },
    };
}
