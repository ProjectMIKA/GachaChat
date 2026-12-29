// ✨ GACHACHAT HOST ADAPTER CONTRACT ✨
// Shared UI (`src/core/**`) NEVER imports @layla-network/sdk or calls the VS Code webview API directly.
// Both `laylaHost.js` (Layla mini-app) and `vscodeDenHost.js` (VS Code Den) implement this shape.

export const DEFAULT_CAPABILITIES = Object.freeze({
    hasBootSequence: false,
    hasBridgeIntercept: false,
    hasLaylaRuntime: false,
    hasClineProfiles: false,
    hasFreeOobPool: false,
    hasMikaSoulMount: false,
    hasCompanionVoice: false,
    hasTheaterPanel: false,
    hasSoulPanel: false,
    hasBridgeServer: false,
    hasBridgeClient: false,
    hasKvAudit: false,
});

export function normalizeCapabilities(raw = {}) {
    return { ...DEFAULT_CAPABILITIES, ...(raw || {}) };
}
