// ✨ CROSS-APP RUNTIME & LAYLA PC AUTO-DETECTOR — Pure ESM ✨
// Classifies the active host environment so GachaChat / Den / GachaSwipe / Web
// automatically tune labels, default hardware tier, layout mode, and bridge routing.

export function detectRuntimePlatform({
    userAgent = '',
    platform = '',
    innerWidth = 0,
    hasCoarsePointer = null,
    isVsCode = false,
    isLaylaWebView = false,
    hasTouchPoints = null,
} = {}) {
    const ua = String(userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
    const plat = String(platform || (typeof navigator !== 'undefined' ? navigator.platform : '') || '');
    const width = Number(innerWidth) || (typeof window !== 'undefined' ? window.innerWidth : 0);
    const coarse = hasCoarsePointer !== null
        ? Boolean(hasCoarsePointer)
        : (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            ? window.matchMedia('(pointer: coarse)').matches
            : false);
    const touchPoints = hasTouchPoints !== null
        ? Number(hasTouchPoints) || 0
        : (typeof navigator !== 'undefined' ? (Number(navigator.maxTouchPoints) || 0) : 0);
    const inLayla = Boolean(
        isLaylaWebView
        || (typeof window !== 'undefined' && Boolean(window.ReactNativeWebView)),
    );
    const inVsCode = Boolean(
        isVsCode
        || (typeof document !== 'undefined' && Boolean(document.body?.dataset?.vscodeWebview)),
    );

    const isMobileOs = /android|iphone|ipad|ipod|mobile/i.test(ua) || /android|iphone|ipad|ipod/i.test(plat);
    const isDesktopOs = !isMobileOs && (/win|mac|linux|x11|cros/i.test(ua) || /win|mac|linux/i.test(plat));
    const isDesktopViewport = width >= 900;
    const isLikelyPc = isDesktopOs && !coarse && (touchPoints === 0 || isDesktopViewport);

    if (inVsCode) {
        return {
            id: 'vscode-den',
            label: 'VS Code Den',
            isDesktop: true,
            isLaylaPc: false,
            isLaylaMobile: false,
            isWeb: false,
            isSecureHttps: false,
            hardwareTier: 'desktop-gpu',
            computeNoun: 'PC GPU / LLM',
            supportsDirectLanWs: true,
        };
    }

    if (inLayla) {
        const laylaPc = isLikelyPc || (!isMobileOs && width >= 1024);
        return {
            id: laylaPc ? 'layla-pc' : 'layla-mobile',
            label: laylaPc ? 'Layla PC' : 'Layla Mobile',
            isDesktop: laylaPc,
            isLaylaPc: laylaPc,
            isLaylaMobile: !laylaPc,
            isWeb: false,
            isSecureHttps: false,
            hardwareTier: laylaPc ? 'desktop-gpu' : 'mobile-lite',
            computeNoun: laylaPc ? 'PC GPU / Local LLM' : 'Phone GPU / Local LLM',
            supportsDirectLanWs: true,
        };
    }

    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const isWebDesktop = isLikelyPc || isDesktopViewport;
    return {
        id: isWebDesktop ? 'web-desktop' : 'web-mobile',
        label: isWebDesktop ? 'Browser (Desktop)' : 'Browser (Mobile)',
        isDesktop: isWebDesktop,
        isLaylaPc: false,
        isLaylaMobile: false,
        isWeb: true,
        isSecureHttps: Boolean(isHttps),
        hardwareTier: isWebDesktop ? 'browser-desktop' : 'browser-mobile',
        computeNoun: isWebDesktop ? 'Browser / API' : 'Mobile Browser',
        supportsDirectLanWs: !isHttps,
    };
}
