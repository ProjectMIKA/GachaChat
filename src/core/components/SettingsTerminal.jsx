// ✨ GACHACHAT 6-BAY CARTRIDGE SETTINGS TERMINAL ✨
// Shared tabs + host-conditional cards for GachaChat (Layla) and VS Code Den.
import React, { useRef, useState } from 'react';
import {
    BUILT_IN_PRESETS,
    CARTRIDGE_MANIFEST,
    countSlottedCartridges,
    normalizeSlottedCartridges,
} from '../engines/cartridges.js';
import { THEME_PRESETS } from '../engines/themes.js';
import { CHAT_STYLES, NARRATION_PERSONS } from '../engines/narrationEngine.js';
import {
    DIRECTOR_STYLES,
    PROMPTING_STYLE_OPTIONS,
    TOKEN_BUDGET_TIERS,
    applyAutoEngineTuning,
    getRecommendedImageEngineProfile,
} from '../engines/imageDirector.js';
import {
    PERCHANCE_MODEL_ID,
    PERCHANCE_MODEL_OPTION,
    PERCHANCE_STYLE_PRESETS,
    VALID_PERCHANCE_RESOLUTIONS,
    getPerchanceStylePreset,
} from '../engines/perchanceRelay.js';
import { parsePresetPayload } from '../engines/presetEngine.js';
import {
    buildPairingUri,
    classifyBridgeEndpoints,
} from '../engines/bridgeProtocol.js';
import { BackIcon, BridgeBoltIcon, QrIcon, RefreshIcon, RomChipIcon, TrashIcon, UploadIcon } from './Icons.jsx';
import CyberDropdown from './CyberDropdown.jsx';
import QrCodeSvg from './QrCodeSvg.jsx';
import QrScannerModal from './QrScannerModal.jsx';

function ToggleRow({ label, desc, checked, onChange }) {
    return (
        <div className="gc-setting-row">
            <div style={{ minWidth: 0 }}>
                <div className="gc-mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--gc-text)' }}>{label}</div>
                {desc && <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2, lineHeight: 1.35 }}>{desc}</div>}
            </div>
            <button type="button" className={`gc-toggle ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)} aria-pressed={Boolean(checked)} />
        </div>
    );
}

export default function SettingsTerminal({
    settings = {},
    profiles = [],
    activeProfileId = '',
    providers = [],
    modelsCache = {},
    laylaEngines = [],
    laylaImageModels = [],
    perchanceStatus = {},
    kvAudit = null,
    freePool = null,
    bridgeStatus = {},
    cloudStatus = {},
    host,
    onBack,
    onOpenBridgeDeck,
    onToast,
}) {
    const slotted = normalizeSlottedCartridges(settings.slottedCartridges);
    const slottedCount = countSlottedCartridges(slotted);
    const caps = host.capabilities || {};
    const [tab, setTab] = useState('MODULES');
    const [customPresetName, setCustomPresetName] = useState('');
    const [bannedInput, setBannedInput] = useState((settings.imageSettings?.bannedTags || []).join(', '));
    const [presetList, setPresetList] = useState([]);
    const [showQrScanner, setShowQrScanner] = useState(false);
    const [qrRouteMode, setQrRouteMode] = useState('auto');
    const [portDraft, setPortDraft] = useState(String(bridgeStatus?.port || settings.bridgeSettings?.port || 8794));
    const presetFileRef = useRef(null);

    const copyToClipboard = async (text, label) => {
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(String(text || ''));
                onToast?.(`Copied ${label}!`);
                return;
            }
        } catch { /* fallback */ }
        onToast?.(`${label}: ${String(text || '').slice(0, 64)}`);
    };

    const setPatch = (patch) => host.updateSettings?.(patch);
    const setImg = (patch) => setPatch({ imageSettings: { ...(settings.imageSettings || {}), ...patch } });
    const setBridge = (patch) => setPatch({ bridgeSettings: { ...(settings.bridgeSettings || {}), ...patch } });
    const setCloud = (patch) => setPatch({ cloudSync: { ...(settings.cloudSync || {}), ...patch } });

    const tabs = [
        { id: 'MODULES', label: `MODULES (${slottedCount}/6)` },
        { id: 'CORE', label: 'CORE & CHAT' },
        ...(slotted.meow || slotted.soul_os ? [{ id: 'WORLD', label: 'WORLD & SOUL' }] : []),
        ...(slotted.purr ? [{ id: 'AUDIO', label: 'AUDIO' }] : []),
        { id: 'SYSTEM', label: 'IMAGE & SYSTEM' },
        { id: 'SYNC', label: 'SYNC & BRIDGE' },
    ];
    const activeTab = tabs.some((t) => t.id === tab) ? tab : 'MODULES';

    const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;
    const activeProviderObj = activeProfile ? providers.find((p) => p.id === activeProfile.provider) : null;
    const modelOptions = (() => {
        if (!activeProfile) return [];
        const cached = modelsCache?.[activeProfile.provider]?.ids
            || modelsCache?.[`${activeProfile.provider}:${activeProfile.baseUrl || ''}`]?.ids
            || [];
        const providerModels = Array.isArray(activeProviderObj?.models) ? activeProviderObj.models : [];
        const phoneFallback = activeProfile.provider === 'layla-phone' && Array.isArray(bridgeStatus?.llmEngines)
            ? bridgeStatus.llmEngines
            : [];
        const list = Array.from(new Set([activeProfile.model, ...providerModels, ...phoneFallback, ...cached].filter(Boolean)));
        const opts = list.map((id) => ({ value: id, label: id }));
        if (activeProfile.provider === 'layla-phone') {
            return [{ value: '', label: 'Default (Phone Active Engine)' }, ...opts];
        }
        return opts;
    })();

    const imgSettings = settings.imageSettings || {};
    const activeModelKey = imgSettings.selectedModel || 'auto';
    const currentPromptStyle = imgSettings.promptingStylePrefs?.[activeModelKey] || imgSettings.promptingStylePrefs?.auto || 'danbooru';
    const deepPrefs = imgSettings.deepPromptPrefs || { tokenBudget: 77, directorStyle: 'dynamic', sceneEnrichment: 'smart' };

    const handleToggleCartridge = (cart) => {
        const next = !slotted[cart.id];
        const nextMap = { ...slotted, [cart.id]: next };
        const patch = { slottedCartridges: nextMap, activePresetId: '' };
        if (cart.id === 'meow') patch.enableMeowEngine = next;
        setPatch(patch);
        onToast?.(next ? `Slotted [${cart.code}: ${cart.title}]` : `Ejected [${cart.code}: ${cart.title}]`);
    };

    const handleApplyPreset = (presetId, presetSettings) => {
        setPatch({ ...presetSettings, activePresetId: presetId });
        onToast?.(`Loaded preset [${presetId}]`);
    };

    const handleSaveCustomPreset = () => {
        const name = customPresetName.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
        if (!name) return;
        const snapshot = {
            slottedCartridges: { ...slotted },
            explicitMode: settings.explicitMode,
            enableMeowEngine: settings.enableMeowEngine,
            chatContextLimit: settings.chatContextLimit,
            groupChatContextLimit: settings.groupChatContextLimit,
            moodBadgeEnabled: settings.moodBadgeEnabled,
        };
        setPatch({
            customPresets: { ...(settings.customPresets || {}), [name]: snapshot },
            activePresetId: name,
        });
        setCustomPresetName('');
        onToast?.(`Saved loadout [${name}]`);
    };

    const handlePresetImport = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = parsePresetPayload(text, file.name);
            setPresetList((prev) => [parsed, ...prev]);
            onToast?.(`Imported preset: ${parsed.name}`);
        } catch (err) {
            onToast?.(`Preset error: ${err.message}`);
        }
        e.target.value = '';
    };

    return (
        <div className="gc-settings">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.2)' }}>
                <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--gc-primary)', fontWeight: 800, fontSize: 14, letterSpacing: '0.1em' }}>
                    <RomChipIcon size={15} /> &gt; DIRECTOR_SETTINGS
                </div>
                <button type="button" className="gc-btn" onClick={onBack}>
                    <BackIcon size={13} /> BACK
                </button>
            </div>

            <div className="gc-settings-tabs">
                {tabs.map((t) => (
                    <button key={t.id} type="button" className={`gc-tab-pill ${activeTab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="gc-scroll" style={{ flex: 1, minHeight: 0, padding: '8px 14px 32px' }}>
                {/* ─── TAB 1: MODULES (6-BAY CYBERDECK ROM RACK) ─── */}
                {activeTab === 'MODULES' && (
                    <>
                        <div className="gc-settings-section-title">&gt; QUICK_LOADOUT_PRESETS</div>
                        <div className="gc-card">
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginBottom: 10 }}>
                                {Object.entries(BUILT_IN_PRESETS).map(([key, p]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        className={`gc-btn ${settings.activePresetId === key ? '' : 'gc-btn-ghost'}`}
                                        onClick={() => handleApplyPreset(key, p.settings)}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                            {Object.keys(settings.customPresets || {}).length > 0 && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 10 }}>
                                    {Object.entries(settings.customPresets).map(([key, cfg]) => (
                                        <div key={key} style={{ display: 'flex', gap: 5 }}>
                                            <button type="button" className={`gc-btn ${settings.activePresetId === key ? '' : 'gc-btn-ghost'}`} style={{ flex: 1 }} onClick={() => handleApplyPreset(key, cfg)}>
                                                {key}
                                            </button>
                                            <button type="button" className="gc-btn gc-btn-danger" onClick={() => {
                                                const next = { ...(settings.customPresets || {}) };
                                                delete next[key];
                                                setPatch({ customPresets: next });
                                            }}>
                                                <TrashIcon size={11} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: 6 }}>
                                <input className="gc-input" placeholder="save_current_loadout_as..." value={customPresetName} onChange={(e) => setCustomPresetName(e.target.value)} />
                                <button type="button" className="gc-btn" onClick={handleSaveCustomPreset}>SAVE</button>
                            </div>
                        </div>

                        <div className="gc-settings-section-title">&gt; EXPANSION_BAY // 6-BAY ROM RACK ({slottedCount}/6)</div>
                        <div className="gc-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }} className="gc-mono">
                                <span style={{ fontSize: 10, color: 'var(--gc-primary)' }}>MOTHERBOARD_BUS</span>
                                <span style={{ fontSize: 10, color: 'var(--gc-text-dim)' }}>LOAD: {Math.round((slottedCount / 6) * 100)}%</span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 5 }}>
                                {CARTRIDGE_MANIFEST.map((c) => {
                                    const on = Boolean(slotted[c.id]);
                                    return (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => handleToggleCartridge(c)}
                                            className="gc-mono"
                                            style={{
                                                padding: '8px 2px',
                                                borderRadius: 6,
                                                cursor: 'pointer',
                                                fontSize: 9,
                                                fontWeight: 800,
                                                border: on ? '1px solid var(--gc-primary)' : '1px dashed rgba(255,255,255,0.2)',
                                                background: on ? 'rgba(var(--gc-primary-rgb), 0.16)' : 'rgba(0,0,0,0.35)',
                                                color: on ? 'var(--gc-primary)' : 'var(--gc-text-dim)',
                                            }}
                                        >
                                            {c.code.replace('ROM-', '')}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {CARTRIDGE_MANIFEST.map((cart) => {
                            const on = Boolean(slotted[cart.id]);
                            return (
                                <div key={cart.id} className="gc-card" style={{ borderColor: on ? 'rgba(var(--gc-primary-rgb), 0.5)' : 'rgba(255,255,255,0.12)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                        <div>
                                            <span className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-secondary)', fontWeight: 800, marginRight: 6 }}>{cart.code}</span>
                                            <span className="gc-mono" style={{ fontSize: 11.5, color: on ? 'var(--gc-primary)' : 'var(--gc-text)', fontWeight: 800 }}>{cart.title}</span>
                                        </div>
                                        <button type="button" className={`gc-btn ${on ? '' : 'gc-btn-ghost'}`} onClick={() => handleToggleCartridge(cart)}>
                                            {on ? 'SLOTTED' : 'INSERT'}
                                        </button>
                                    </div>
                                    <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-text-dim)', lineHeight: 1.4 }}>
                                        {cart.desc}
                                    </div>
                                </div>
                            );
                        })}
                    </>
                )}

                {/* ─── TAB 2: CORE & CHAT ─── */}
                {activeTab === 'CORE' && (
                    <>
                        <div className="gc-settings-section-title">&gt; THEME &amp; VISUALS</div>
                        <div className="gc-card">
                            <div className="gc-micro-label" style={{ marginBottom: 4 }}>THEME PRESET</div>
                            <CyberDropdown
                                value={settings.themeId || 'terminal_green'}
                                options={THEME_PRESETS.map((t) => ({ value: t.id, label: `${t.label} — ${t.subtitle}` }))}
                                onChange={(val) => setPatch({ themeId: val })}
                            />
                            {settings.themeId === 'custom' && (
                                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                                    <label className="gc-mono" style={{ fontSize: 10, flex: 1 }}>
                                        Primary <input type="color" value={settings.customThemePrimary || '#00FF41'} onChange={(e) => setPatch({ customThemePrimary: e.target.value })} style={{ width: '100%' }} />
                                    </label>
                                    <label className="gc-mono" style={{ fontSize: 10, flex: 1 }}>
                                        Secondary <input type="color" value={settings.customThemeSecondary || '#FFB000'} onChange={(e) => setPatch({ customThemeSecondary: e.target.value })} style={{ width: '100%' }} />
                                    </label>
                                </div>
                            )}
                            <ToggleRow label="Scanlines Overlay" checked={settings.scanlines !== false} onChange={(v) => setPatch({ scanlines: v })} />
                            <ToggleRow label="Cinematic Backdrop" checked={settings.cinematicChatBg !== false} onChange={(v) => setPatch({ cinematicChatBg: v })} />
                            <ToggleRow label="Quick Replies Bar" desc="Hidden by default — optional prompt pills above composer." checked={Boolean(settings.quickRepliesEnabled)} onChange={(v) => setPatch({ quickRepliesEnabled: v })} />
                            <ToggleRow label="Reasoning (THOUGHT) Chips" desc="Show collapsible reasoning pill under replies when emitted." checked={settings.showThoughtChips !== false} onChange={(v) => setPatch({ showThoughtChips: v })} />
                            <ToggleRow label="Wide Split-Pane View" desc="Side-by-side Inbox + Chat on wide Theater/Desktop windows." checked={settings.theaterSplitView !== false} onChange={(v) => setPatch({ theaterSplitView: v })} />
                        </div>

                        {/* GachaChat (Layla Mini-App) Only: Boot & Native Controls */}
                        {caps.hasBootSequence && (
                            <>
                                <div className="gc-settings-section-title">&gt; BOOT_&_STARTUP (GACHACHAT)</div>
                                <div className="gc-card">
                                    <ToggleRow label="> BOOT_ANIMATION_SFX" desc="Synthesized Web Audio chimes during the 2.4s startup routine." checked={settings.bootAudioEnabled !== false} onChange={(v) => setPatch({ bootAudioEnabled: v })} />
                                    <ToggleRow label="> BOOT_BRIDGE_INTERCEPT" desc="Hijack post-boot screen to choose [Continue to GachaChat] or [Launch Den Bridge]." checked={Boolean(settings.bootBridgeIntercept)} onChange={(v) => setPatch({ bootBridgeIntercept: v })} />
                                    <div style={{ marginTop: 8 }}>
                                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>STARTUP SCREEN</div>
                                        <CyberDropdown
                                            value={settings.startupScreen || 'inbox'}
                                            options={[{ value: 'inbox', label: '> MESSAGES Inbox' }, { value: 'last_chat', label: '> LAST_ACTIVE_CHAT' }]}
                                            onChange={(v) => setPatch({ startupScreen: v })}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {caps.hasLaylaRuntime && (
                            <>
                                <div className="gc-settings-section-title">&gt; LAYLA_ON_DEVICE_ENGINE</div>
                                <div className="gc-card">
                                    <div className="gc-micro-label" style={{ marginBottom: 4 }}>SAVED_LLM_ENGINE</div>
                                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 }}>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <CyberDropdown
                                                value={settings.selectedLlmEngine || 'Default (Auto)'}
                                                options={[
                                                    { value: 'Default (Auto)', label: 'Default (Auto) — Host default LLM' },
                                                    ...(Array.isArray(laylaEngines) ? laylaEngines : []).map((eng) => ({
                                                        value: String(eng),
                                                        label: String(eng),
                                                    })),
                                                ]}
                                                onChange={(eng) => host.setLaylaInferenceEngine?.(eng)}
                                            />
                                        </div>
                                        <button type="button" className="gc-btn" title="Refresh Saved LLM Engines" onClick={() => host.refreshLaylaEngines?.()}>
                                            <RefreshIcon size={12} />
                                        </button>
                                    </div>
                                    <div className="gc-micro-label" style={{ marginBottom: 4 }}>NEURAL_LINK_MODE</div>
                                    <CyberDropdown
                                        value={settings.neuralLinkMode || 'auto'}
                                        options={[{ value: 'auto', label: 'Auto' }, { value: 'local', label: 'Local (Phone LLM)' }, { value: 'cloud', label: 'Cloud' }]}
                                        onChange={(v) => setPatch({ neuralLinkMode: v })}
                                    />
                                    <ToggleRow label="> RAM_RELIEF" desc="Unload idle local models after 3 min outside chat." checked={settings.ramReliefEnabled !== false} onChange={(v) => setPatch({ ramReliefEnabled: v })} />
                                    <ToggleRow label="> SYNC_WITH_LAYLA_PERSONA" checked={Boolean(settings.syncWithLaylaPersona)} onChange={(v) => setPatch({ syncWithLaylaPersona: v })} />
                                    <ToggleRow label="> AUTO_UPDATE_LAYLA_CARDS" checked={Boolean(settings.autoUpdateLaylaCards)} onChange={(v) => setPatch({ autoUpdateLaylaCards: v })} />
                                </div>
                            </>
                        )}

                        {/* VS Code Den Only: Cline Profiles, Smart KV-Cache Audit & Free OOB Pool */}
                        {caps.hasClineProfiles && (
                            <>
                                <div className="gc-settings-section-title">&gt; CLINE_INFERENCE_PROFILES (DEN)</div>
                                <div className="gc-card">
                                    <div className="gc-micro-label" style={{ marginBottom: 4 }}>ACTIVE PROFILE</div>
                                    <CyberDropdown
                                        value={activeProfile?.id || ''}
                                        options={profiles.map((p) => ({ value: p.id, label: `${p.name} (${p.provider})` }))}
                                        onChange={(id) => host.selectProfile?.(id)}
                                    />
                                    <div style={{ display: 'flex', gap: 5, marginTop: 6, flexWrap: 'wrap' }}>
                                        <button
                                            type="button"
                                            className="gc-btn gc-btn-ghost"
                                            style={{ fontSize: 9.5, padding: '4px 8px' }}
                                            onClick={() => host.saveProfile?.({
                                                name: 'New Profile',
                                                provider: activeProfile?.provider || 'openrouter',
                                                model: '',
                                            })}
                                        >
                                            + NEW
                                        </button>
                                        <button
                                            type="button"
                                            className="gc-btn gc-btn-ghost"
                                            style={{ fontSize: 9.5, padding: '4px 8px' }}
                                            disabled={!activeProfile}
                                            onClick={() => activeProfile && host.duplicateProfile?.(activeProfile.id)}
                                        >
                                            DUPE
                                        </button>
                                        <button
                                            type="button"
                                            className="gc-btn gc-btn-danger"
                                            style={{ fontSize: 9.5, padding: '4px 8px' }}
                                            disabled={profiles.length <= 1 || !activeProfile}
                                            onClick={() => activeProfile && host.deleteProfile?.(activeProfile.id)}
                                        >
                                            DEL
                                        </button>
                                        {bridgeStatus?.connected && !profiles.some((p) => p.provider === 'layla-phone') && (
                                            <button
                                                type="button"
                                                className="gc-btn"
                                                style={{ fontSize: 9.5, padding: '4px 8px', marginLeft: 'auto' }}
                                                onClick={() => host.saveProfile?.({
                                                    name: 'Layla Phone LLM',
                                                    provider: 'layla-phone',
                                                    model: (Array.isArray(bridgeStatus?.llmEngines) && bridgeStatus.llmEngines[0]) || '',
                                                })}
                                            >
                                                + PHONE LLM
                                            </button>
                                        )}
                                    </div>
                                    {activeProfile && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                                            <div className="gc-micro-label">PROVIDER</div>
                                            <CyberDropdown
                                                value={activeProfile.provider}
                                                options={providers.map((p) => ({
                                                    value: p.id,
                                                    label: p.statusLabel ? `${p.label || p.id} [${p.statusLabel}]` : (p.label || p.id),
                                                }))}
                                                onChange={(prov) => {
                                                    const nextProv = providers.find((p) => p.id === prov);
                                                    const nextModels = Array.isArray(nextProv?.models) ? nextProv.models : [];
                                                    const keepModel = activeProfile.model && nextModels.includes(activeProfile.model);
                                                    const nextModel = keepModel
                                                        ? activeProfile.model
                                                        : (nextProv?.defaultModel || nextModels[0] || '');
                                                    host.saveProfile?.({ ...activeProfile, provider: prov, model: nextModel });
                                                }}
                                            />
                                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <CyberDropdown
                                                        value={activeProfile.model || ''}
                                                        options={modelOptions}
                                                        placeholder={activeProfile.provider === 'layla-phone' ? 'Default (Phone Active Engine)' : 'Select or refresh model...'}
                                                        onChange={(m) => host.saveProfile?.({ ...activeProfile, model: m })}
                                                    />
                                                </div>
                                                <button type="button" className="gc-btn" onClick={() => host.refreshModels?.(activeProfile.provider, activeProfile.baseUrl)}>
                                                    <RefreshIcon size={12} />
                                                </button>
                                            </div>
                                            {activeProfile.provider === 'layla-phone' && (
                                                <div
                                                    className="gc-mono"
                                                    style={{
                                                        fontSize: 9.5,
                                                        padding: '4px 7px',
                                                        borderRadius: 4,
                                                        color: bridgeStatus?.connected ? 'var(--gc-primary)' : '#FFB000',
                                                        border: `1px solid ${bridgeStatus?.connected ? 'rgba(var(--gc-primary-rgb), 0.3)' : 'rgba(255,176,0,0.35)'}`,
                                                        background: bridgeStatus?.connected ? 'rgba(var(--gc-primary-rgb), 0.06)' : 'rgba(255,176,0,0.06)',
                                                    }}
                                                >
                                                    {bridgeStatus?.connected
                                                        ? `PHONE LINKED (${bridgeStatus.deviceName || 'Layla'}) · ${(Array.isArray(bridgeStatus.llmEngines) ? bridgeStatus.llmEngines : []).length} saved engine(s)`
                                                        : 'PHONE OFFLINE — Connect in SYNC & BRIDGE to list saved Layla engines'}
                                                </div>
                                            )}
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                                <label className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                                    Temp
                                                    <input className="gc-input" type="number" step="0.05" value={activeProfile.temperature ?? 0.9} onChange={(e) => host.saveProfile?.({ ...activeProfile, temperature: Number(e.target.value) })} />
                                                </label>
                                                <label className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                                    Context Msgs
                                                    <input className="gc-input" type="number" value={activeProfile.maxContextMessages ?? 40} onChange={(e) => host.saveProfile?.({ ...activeProfile, maxContextMessages: Number(e.target.value) })} />
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {caps.hasKvAudit && (
                            <>
                                <div className="gc-settings-section-title">&gt; SMART_KV_CACHE_AUDIT (DEN)</div>
                                <div className="gc-card gc-mono" style={{ fontSize: 10.5, lineHeight: 1.65 }}>
                                    <div>ANCHORED START: {kvAudit?.anchoredStart ?? 0} · COMPACTED: {kvAudit?.compactedMessages ?? 0} msgs</div>
                                    <div>PREFIX: ~{kvAudit?.prefixTokens ?? 0}t · TAIL: ~{kvAudit?.tailTokens ?? 0}t · TOTAL: ~{kvAudit?.totalTokens ?? 0}t</div>
                                    <div style={{ color: 'var(--gc-primary)' }}>NEXT COMPACTION IN: {kvAudit?.messagesUntilCompact ?? '--'} msgs</div>
                                    {caps.hasFreeOobPool && (
                                        <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                            FREE OOB POOL: {freePool?.healthyCount ?? 0} healthy
                                            <ToggleRow label="OOB Paid Fallback" desc="Fall back to efficient paid model if Free OOB pool is exhausted." checked={settings.oobPaidFallbackEnabled !== false} onChange={(v) => setPatch({ oobPaidFallbackEnabled: v })} />
                                            <input className="gc-input" placeholder="Paid fallback model id..." value={settings.oobPaidFallbackModel || ''} onChange={(e) => setPatch({ oobPaidFallbackModel: e.target.value })} />
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        <div className="gc-settings-section-title">&gt; USER_PERSONA &amp; CONTEXT_MATRIX</div>
                        <div className="gc-card">
                            <input className="gc-input" placeholder="Your Name" value={settings.userName || ''} onChange={(e) => setPatch({ userName: e.target.value })} style={{ marginBottom: 6 }} />
                            <textarea className="gc-textarea" rows={2} placeholder="Short user bio..." value={settings.userBio || ''} onChange={(e) => setPatch({ userBio: e.target.value })} style={{ marginBottom: 8 }} />
                            <ToggleRow label="Anchored KV Context Window" desc="Shifts context in chunks so KV prefix caches stay warm." checked={settings.anchoredWindowEnabled !== false} onChange={(v) => setPatch({ anchoredWindowEnabled: v })} />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8 }}>
                                <label className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                    Chat Style
                                    <CyberDropdown value={settings.chatStyleMode || 'rp_short'} options={CHAT_STYLES.map((s) => ({ value: s.id, label: s.label }))} onChange={(v) => setPatch({ chatStyleMode: v })} />
                                </label>
                                <label className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                    Narration Person
                                    <CyberDropdown value={settings.narrationPerson || '1st'} options={NARRATION_PERSONS.map((s) => ({ value: s.id, label: s.label }))} onChange={(v) => setPatch({ narrationPerson: v })} />
                                </label>
                            </div>
                        </div>

                        <div className="gc-settings-section-title">&gt; ADVANCED_PROMPTING</div>
                        <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <textarea className="gc-textarea" rows={2} placeholder="System directive override (optional)" value={settings.systemPromptOverride || ''} onChange={(e) => setPatch({ systemPromptOverride: e.target.value })} />
                            <textarea className="gc-textarea" rows={2} placeholder="Author's Note (injected near tail)" value={settings.authorsNote || ''} onChange={(e) => setPatch({ authorsNote: e.target.value })} />
                            <textarea className="gc-textarea" rows={2} placeholder="Post-history instructions" value={settings.postHistoryInstructions || ''} onChange={(e) => setPatch({ postHistoryInstructions: e.target.value })} />
                        </div>
                    </>
                )}

                {/* ─── TAB 3: WORLD & SOUL (ROM-01 & ROM-03) ─── */}
                {activeTab === 'WORLD' && (
                    <>
                        {slotted.meow && (
                            <>
                                <div className="gc-settings-section-title">&gt; ROM-01 // M.E.O.W._LIFE_OS</div>
                                <div className="gc-card">
                                    <ToggleRow label="Enable M.E.O.W. Schedules" desc="Persistent 6-block schedules, strict XML GPS, dynamic attire." checked={settings.enableMeowEngine !== false} onChange={(v) => setPatch({ enableMeowEngine: v })} />
                                    <ToggleRow label="Geofence Judge" desc="Only updates live GPS when explicit movement occurs." checked={settings.meowGeofenceJudge !== false} onChange={(v) => setPatch({ meowGeofenceJudge: v })} />
                                    <ToggleRow label="Wardrobe Scrubber" desc="Cleans meta image tags out of attire descriptions." checked={settings.meowWardrobeScrubber !== false} onChange={(v) => setPatch({ meowWardrobeScrubber: v })} />
                                </div>
                            </>
                        )}
                        {slotted.soul_os && (
                            <>
                                <div className="gc-settings-section-title">&gt; ROM-03 // SOUL_SANCTUARY_OS</div>
                                <div className="gc-card">
                                    <ToggleRow label="First-Person Auto-Memories" checked={settings.autoMemoryEnabled !== false} onChange={(v) => setPatch({ autoMemoryEnabled: v })} />
                                    <ToggleRow label="Lorebook Keyword Injection" checked={settings.lorebookEnabled !== false} onChange={(v) => setPatch({ lorebookEnabled: v })} />
                                    <ToggleRow label="Passive MOOD Badge" desc="Display-only mood indicator replacing SYNC. Never alters prompts." checked={settings.moodBadgeEnabled !== false} onChange={(v) => setPatch({ moodBadgeEnabled: v })} />
                                    <button type="button" className="gc-btn" style={{ marginTop: 8, width: '100%' }} onClick={() => host.soulPurgeDuplicates?.()}>
                                        &gt; SCAN_&_PURGE_DUPLICATE_MEMORIES
                                    </button>
                                </div>
                            </>
                        )}
                        {caps.hasMikaSoulMount && (
                            <>
                                <div className="gc-settings-section-title">&gt; MIKA_SHARED_SOUL &amp; CLINE_CONTINUITY (DEN)</div>
                                <div className="gc-card">
                                    <div className="gc-micro-label" style={{ marginBottom: 4 }}>MIKA_SOUL DIRECTORY</div>
                                    <input className="gc-input" value={settings.denSoulDir || '~/Documents/MIKA_Soul'} onChange={(e) => setPatch({ denSoulDir: e.target.value })} style={{ marginBottom: 6 }} />
                                    <ToggleRow label="Cline Continuity Pulse" checked={settings.continuityEnabled !== false} onChange={(v) => setPatch({ continuityEnabled: v })} />
                                    <ToggleRow label="Journal Recall" checked={settings.journalRecallEnabled !== false} onChange={(v) => setPatch({ journalRecallEnabled: v })} />
                                    <ToggleRow label="Shared Memory" checked={settings.sharedMemoryEnabled !== false} onChange={(v) => setPatch({ sharedMemoryEnabled: v })} />
                                    <ToggleRow label="Time-Gap Awareness" checked={settings.timeGapEnabled !== false} onChange={(v) => setPatch({ timeGapEnabled: v })} />
                                </div>
                            </>
                        )}
                    </>
                )}

                {/* ─── TAB 4: AUDIO (ROM-04) ─── */}
                {activeTab === 'AUDIO' && (
                    <>
                        <div className="gc-settings-section-title">&gt; ROM-04 // P.U.R.R._VOICE_SYNTH</div>
                        <div className="gc-card">
                            <ToggleRow label="1-on-1 Chat Voice" checked={Boolean(settings.enableTtsStandard)} onChange={(v) => setPatch({ enableTtsStandard: v })} />
                            <ToggleRow label="Group Chat Voice" checked={Boolean(settings.enableTtsGroup)} onChange={(v) => setPatch({ enableTtsGroup: v })} />
                            <ToggleRow label="Auto-Play Replies" checked={Boolean(settings.ttsAutoPlay)} onChange={(v) => setPatch({ ttsAutoPlay: v })} />
                            <ToggleRow label="Skip *actions* When Speaking" checked={settings.ttsSkipAsterisks !== false} onChange={(v) => setPatch({ ttsSkipAsterisks: v })} />
                        </div>
                        {caps.hasCompanionVoice && (
                            <>
                                <div className="gc-settings-section-title">&gt; MIKA_COMPANION_BRIDGE (DEN)</div>
                                <div className="gc-card">
                                    <CyberDropdown
                                        value={settings.companionMode || 'commentary'}
                                        options={[
                                            { value: 'commentary', label: 'Autonomous Witty Commentary (Default)' },
                                            { value: 'voice', label: 'Full Mika Voice (Speak Replies)' },
                                            { value: 'both', label: 'Both Commentary + Full Voice' },
                                            { value: 'quiet', label: 'Quiet' },
                                        ]}
                                        onChange={(v) => setPatch({ companionMode: v })}
                                    />
                                    <ToggleRow label="Speak *asterisk actions*" checked={Boolean(settings.denVoiceSpeakAsterisks)} onChange={(v) => setPatch({ denVoiceSpeakAsterisks: v })} />
                                </div>
                            </>
                        )}
                    </>
                )}

                {/* ─── TAB 5: IMAGE & SYSTEM (ROM-02, ROM-05, ROM-06) ─── */}
                {activeTab === 'SYSTEM' && (
                    <>
                        {slotted.oob_glass && (
                            <>
                                <div className="gc-settings-section-title">&gt; ROM-02 // OOB_GLASS_DIRECTORS</div>
                                <div className="gc-card">
                                    <ToggleRow label="OOB Memory Engine" checked={settings.oobMemoryEngine !== false} onChange={(v) => setPatch({ oobMemoryEngine: v })} />
                                    <ToggleRow label="OOB Photo Tags (Camera Desk)" checked={settings.oobPhotoTags !== false} onChange={(v) => setPatch({ oobPhotoTags: v })} />
                                    <ToggleRow label="OOB Scene Director" checked={settings.oobSceneDirector !== false} onChange={(v) => setPatch({ oobSceneDirector: v })} />
                                    <ToggleRow label="Session Compactor" checked={settings.sessionCompactorEnabled !== false} onChange={(v) => setPatch({ sessionCompactorEnabled: v })} />
                                </div>
                            </>
                        )}

                        <div className="gc-settings-section-title">&gt; IMAGE_DIFFUSION_ENGINE</div>
                        <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div className="gc-micro-label">IMAGE ENGINE</div>
                            {caps.hasLaylaRuntime ? (() => {
                                const installed = Array.isArray(laylaImageModels) ? laylaImageModels : [];
                                const selectedOpt = installed.find((m) => m.id === imgSettings.selectedModel);
                                const rec = getRecommendedImageEngineProfile(imgSettings.selectedModel || 'auto', selectedOpt?.name || '');
                                return (
                                    <>
                                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <CyberDropdown
                                                    value={imgSettings.selectedModel || 'auto'}
                                                    options={[
                                                        { value: 'auto', label: 'Default (Auto) — Host default' },
                                                        { value: PERCHANCE_MODEL_ID, label: `${PERCHANCE_MODEL_OPTION.name}` },
                                                        { value: 'openai-api', label: 'OpenAI-Compatible Image API' },
                                                        ...installed.map((m) => ({
                                                            value: m.id,
                                                            label: m.name || m.id,
                                                        })),
                                                    ]}
                                                    onChange={(modelId) => {
                                                        const entry = installed.find((m) => m.id === modelId);
                                                        const tuned = applyAutoEngineTuning(imgSettings, modelId, entry?.name || '');
                                                        setPatch({ imageSettings: tuned.imageSettings });
                                                        if (tuned.applied) {
                                                            onToast?.(`Auto-tuned: ${tuned.recommended.promptingStyle.toUpperCase()} // ${tuned.recommended.tokenBudget} tok`);
                                                        }
                                                    }}
                                                />
                                            </div>
                                            <button type="button" className="gc-btn" title="Refresh Image Models" onClick={() => host.refreshLaylaImageModels?.()}>
                                                <RefreshIcon size={12} />
                                            </button>
                                        </div>
                                        <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', padding: '3px 7px', borderRadius: 4, border: '1px solid rgba(var(--gc-primary-rgb), 0.28)', background: 'rgba(var(--gc-primary-rgb), 0.06)' }}>
                                            DETECTED: {rec.label}
                                        </div>
                                    </>
                                );
                            })() : (() => {
                                const phoneModels = (Array.isArray(bridgeStatus?.imageModels) ? bridgeStatus.imageModels : [])
                                    .map((m) => (typeof m === 'string'
                                        ? { id: m, name: m }
                                        : { id: String(m?.id || m?.name || ''), name: String(m?.name || m?.id || '') }))
                                    .filter((m) => m.id);
                                const selectedOpt = phoneModels.find((m) => m.id === imgSettings.selectedModel);
                                const rec = getRecommendedImageEngineProfile(imgSettings.selectedModel || 'auto', selectedOpt?.name || '');
                                return (
                                    <>
                                        <CyberDropdown
                                            value={imgSettings.backend || 'auto'}
                                            options={[
                                                { value: 'auto', label: 'Auto (Phone -> Perchance -> OpenAI)' },
                                                { value: 'phone', label: 'Phone Layla GPU (LAN Bridge)' },
                                                { value: 'perchance', label: 'Perchance Cloud Relay' },
                                                { value: 'openai', label: 'OpenAI-Compatible Image API' },
                                            ]}
                                            onChange={(v) => {
                                                const mapped = v === 'perchance' ? PERCHANCE_MODEL_ID : (v === 'openai' ? 'openai-api' : 'auto');
                                                const tuned = applyAutoEngineTuning({ ...imgSettings, backend: v }, mapped, '');
                                                setPatch({ imageSettings: { ...tuned.imageSettings, backend: v } });
                                            }}
                                        />
                                        <div className="gc-micro-label" style={{ marginTop: 2 }}>PHONE / RELAY IMAGE MODEL</div>
                                        <CyberDropdown
                                            value={imgSettings.selectedModel || 'auto'}
                                            options={[
                                                { value: 'auto', label: 'Default (Auto) — Phone active default' },
                                                { value: PERCHANCE_MODEL_ID, label: `${PERCHANCE_MODEL_OPTION.name}` },
                                                { value: 'openai-api', label: 'OpenAI-Compatible Image API' },
                                                ...phoneModels.map((m) => ({ value: m.id, label: m.name })),
                                            ]}
                                            onChange={(modelId) => {
                                                const entry = phoneModels.find((m) => m.id === modelId);
                                                const nextBackend = modelId === PERCHANCE_MODEL_ID
                                                    ? 'perchance'
                                                    : (modelId === 'openai-api'
                                                        ? 'openai'
                                                        : ((modelId !== 'auto' && (imgSettings.backend === 'perchance' || imgSettings.backend === 'openai'))
                                                            ? 'phone'
                                                            : (imgSettings.backend || 'auto')));
                                                const tuned = applyAutoEngineTuning({ ...imgSettings, backend: nextBackend }, modelId, entry?.name || '');
                                                setPatch({ imageSettings: { ...tuned.imageSettings, backend: nextBackend } });
                                                if (tuned.applied) {
                                                    onToast?.(`Auto-tuned: ${tuned.recommended.promptingStyle.toUpperCase()} // ${tuned.recommended.tokenBudget} tok`);
                                                }
                                            }}
                                        />
                                        <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', padding: '3px 7px', borderRadius: 4, border: '1px solid rgba(var(--gc-primary-rgb), 0.28)', background: 'rgba(var(--gc-primary-rgb), 0.06)' }}>
                                            DETECTED: {rec.label}
                                        </div>
                                        <div className="gc-mono" style={{ fontSize: 9.5, color: bridgeStatus?.connected ? 'var(--gc-primary)' : 'var(--gc-text-dim)' }}>
                                            {bridgeStatus?.connected
                                                ? `PHONE GPU LINKED (${bridgeStatus.deviceName || 'Layla'}) · ${phoneModels.length} image model(s) synced`
                                                : 'Connect phone in SYNC & BRIDGE to list installed Layla image models.'}
                                        </div>
                                    </>
                                );
                            })()}
                            <ToggleRow
                                label="Auto-Tune Style & Token Budget"
                                desc="Automatically adjusts Prompting Style & Token Budget when switching image engines."
                                checked={imgSettings.autoTuneEnginePrefs !== false}
                                onChange={(v) => setImg({ autoTuneEnginePrefs: v })}
                            />
                            <div className="gc-micro-label">PROMPTING STYLE</div>
                            <CyberDropdown
                                value={currentPromptStyle}
                                options={PROMPTING_STYLE_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
                                onChange={(style) => setImg({ promptingStylePrefs: { ...(imgSettings.promptingStylePrefs || {}), [activeModelKey]: style } })}
                            />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                <label className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                    Token Budget
                                    <CyberDropdown
                                        value={Number(deepPrefs.tokenBudget) || 77}
                                        options={TOKEN_BUDGET_TIERS.map((t) => ({ value: t, label: `${t} tok` }))}
                                        onChange={(v) => setImg({ deepPromptPrefs: { ...deepPrefs, tokenBudget: Number(v) } })}
                                    />
                                </label>
                                <label className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                    Director Style
                                    <CyberDropdown
                                        value={deepPrefs.directorStyle || 'dynamic'}
                                        options={DIRECTOR_STYLES.map((s) => ({ value: s, label: s.toUpperCase() }))}
                                        onChange={(v) => setImg({ deepPromptPrefs: { ...deepPrefs, directorStyle: v } })}
                                    />
                                </label>
                            </div>
                            <div className="gc-micro-label">BANNED TAG SCRUBBER</div>
                            <input
                                className="gc-input"
                                value={bannedInput}
                                onChange={(e) => setBannedInput(e.target.value)}
                                onBlur={() => setImg({ bannedTags: bannedInput.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) })}
                                placeholder="drooling, messy, tears, phone..."
                            />
                            <div className="gc-micro-label">NEGATIVE PROMPT</div>
                            <textarea className="gc-textarea" rows={2} value={imgSettings.negativePrompt || ''} onChange={(e) => setImg({ negativePrompt: e.target.value })} />

                            {(imgSettings.selectedModel === PERCHANCE_MODEL_ID || imgSettings.backend === 'perchance') && (() => {
                                const activePreset = getPerchanceStylePreset(imgSettings.perchanceStylePreset || 'drawn_anime');
                                const online = Boolean(perchanceStatus?.ready);
                                return (
                                    <div style={{ marginTop: 4, padding: 10, borderRadius: 8, border: '1px solid rgba(var(--gc-primary-rgb), 0.38)', background: 'rgba(var(--gc-primary-rgb), 0.04)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                            <span className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-primary)' }}>
                                                &gt; PERCHANCE_CLOUD_BRIDGE
                                            </span>
                                            <span className="gc-mono" style={{ fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 999, border: `1px solid ${online ? 'var(--gc-primary)' : 'rgba(255,176,0,0.5)'}`, color: online ? 'var(--gc-primary)' : '#FFB000' }}>
                                                {online ? '● RELAY ONLINE' : '○ STANDBY'}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <input className="gc-input" placeholder="Relay channel id" value={imgSettings.perchanceChannel || ''} onChange={(e) => setImg({ perchanceChannel: e.target.value })} />
                                            <button type="button" className="gc-btn" onClick={() => host.perchanceAction?.('randomizeChannel')}>RND</button>
                                        </div>
                                        <input className="gc-input" placeholder="Perchance slug (default: gachaswipe-bridge)" value={imgSettings.perchanceSlug || 'gachaswipe-bridge'} onChange={(e) => setImg({ perchanceSlug: e.target.value })} />
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                                            <button type="button" className="gc-btn" onClick={() => host.perchanceAction?.(online ? 'disconnect' : 'connect')}>
                                                {online ? 'STOP' : 'CONNECT'}
                                            </button>
                                            <button type="button" className="gc-btn gc-btn-secondary" onClick={() => host.perchanceAction?.('ping')}>PING</button>
                                            <button type="button" className="gc-btn gc-btn-ghost" onClick={() => host.perchanceAction?.('copyUrl')}>OPEN URL</button>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.5 }} onClick={() => host.perchanceAction?.('copyLists')}>COPY LISTS</button>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.5 }} onClick={() => host.perchanceAction?.('copyHtml')}>COPY HTML</button>
                                        </div>
                                        <div className="gc-micro-label">STYLE PRESET ({activePreset.badge})</div>
                                        <CyberDropdown
                                            value={imgSettings.perchanceStylePreset || 'drawn_anime'}
                                            options={PERCHANCE_STYLE_PRESETS.map((p) => ({ value: p.id, label: `[${p.badge}] ${p.name}` }))}
                                            onChange={(v) => setImg({ perchanceStylePreset: v })}
                                        />
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                            <CyberDropdown
                                                value={imgSettings.perchanceResolution || '512x768'}
                                                options={VALID_PERCHANCE_RESOLUTIONS.map((r) => ({ value: r, label: r }))}
                                                onChange={(v) => setImg({ perchanceResolution: v })}
                                            />
                                            <label className="gc-mono" style={{ fontSize: 9, color: 'var(--gc-text-dim)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                                                CFG Guidance ({imgSettings.perchanceGuidance || 7})
                                                <input type="range" min="1" max="30" value={imgSettings.perchanceGuidance || 7} onChange={(e) => setImg({ perchanceGuidance: Number(e.target.value) })} />
                                            </label>
                                        </div>
                                        <input className="gc-input" placeholder="Art style / quality suffix..." value={imgSettings.perchanceArtStyleSuffix || ''} onChange={(e) => setImg({ perchanceArtStyleSuffix: e.target.value })} />
                                    </div>
                                );
                            })()}

                            {(imgSettings.selectedModel === 'openai-api' || imgSettings.backend === 'openai') && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 10, borderRadius: 8, border: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                                    <div className="gc-micro-label">OPENAI IMAGE ENDPOINT</div>
                                    <input className="gc-input" placeholder="https://api.openai.com/v1" value={imgSettings.openaiImageBaseUrl || ''} onChange={(e) => setImg({ openaiImageBaseUrl: e.target.value })} />
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                        <input className="gc-input" placeholder="gpt-image-1" value={imgSettings.openaiImageModel || 'gpt-image-1'} onChange={(e) => setImg({ openaiImageModel: e.target.value })} />
                                        <CyberDropdown value={imgSettings.openaiImageSize || '1024x1024'} options={['1024x1024', '1024x1536', '1536x1024', '512x512', '768x1024'].map((s) => ({ value: s, label: s }))} onChange={(v) => setImg({ openaiImageSize: v })} />
                                    </div>
                                </div>
                            )}

                            {caps.hasLaylaRuntime && (
                                <>
                                    <ToggleRow label="LocalDream Prefix Mode" checked={Boolean(imgSettings.useLocalDreamPrefix)} onChange={(v) => setImg({ useLocalDreamPrefix: v })} />
                                    <ToggleRow label="Reference Portrait (img2img)" checked={Boolean(imgSettings.useReferencePortrait)} onChange={(v) => setImg({ useReferencePortrait: v })} />
                                </>
                            )}
                            <ToggleRow label="Deferred Photo Consent (Ask First)" checked={(imgSettings.consentMode || 'ask') === 'ask'} onChange={(v) => setImg({ consentMode: v ? 'ask' : 'auto' })} />
                        </div>

                        {slotted.late_night && (
                            <>
                                <div className="gc-settings-section-title">&gt; ROM-05 // LATE_NIGHT_18+_ROM</div>
                                <div className="gc-card">
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 8 }}>
                                        {['SFW', 'TEASE', 'NUDE', 'EXTREME'].map((lbl, idx) => (
                                            <button key={lbl} type="button" className={`gc-btn ${Number(settings.explicitMode) === idx ? '' : 'gc-btn-ghost'}`} onClick={() => { setPatch({ explicitMode: idx }); setImg({ explicitMode: idx }); }}>
                                                {lbl}
                                            </button>
                                        ))}
                                    </div>
                                    <ToggleRow label="Dynamic Intensity Scaling" checked={settings.dynamicExplicit !== false} onChange={(v) => setPatch({ dynamicExplicit: v })} />
                                    <ToggleRow label="Strict Image Censor" checked={Boolean(settings.strictImageCensor)} onChange={(v) => setPatch({ strictImageCensor: v })} />
                                </div>
                            </>
                        )}

                        {slotted.preset_engine && (
                            <>
                                <div className="gc-settings-section-title">&gt; ROM-06 // PRESET_ENGINE</div>
                                <div className="gc-card">
                                    <button type="button" className="gc-btn" style={{ width: '100%' }} onClick={() => presetFileRef.current?.click()}>
                                        <UploadIcon size={12} /> IMPORT .RISUP / .RISUM / .CHARX / .JSON
                                    </button>
                                    <input ref={presetFileRef} type="file" accept=".json,.risup,.risum,.charx" style={{ display: 'none' }} onChange={handlePresetImport} />
                                    {presetList.length > 0 && (
                                        <div className="gc-mono" style={{ marginTop: 8, fontSize: 10, color: 'var(--gc-primary)' }}>
                                            Loaded: {presetList.map((p) => p.name).join(', ')}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </>
                )}

                {/* ─── TAB 6: SYNC & BRIDGE ─── */}
                {activeTab === 'SYNC' && (() => {
                    const endpoints = classifyBridgeEndpoints(bridgeStatus?.lanUrls || []);
                    const hasTs = endpoints.tailscale.length > 0;
                    const hasLan = endpoints.lan.length > 0;
                    const activeRoute = qrRouteMode === 'lan'
                        ? (hasLan ? 'lan' : 'tailscale')
                        : (qrRouteMode === 'tailscale' ? (hasTs ? 'tailscale' : 'lan') : (hasTs ? 'tailscale' : 'lan'));
                    const primaryEp = activeRoute === 'tailscale' ? endpoints.tailscale[0] : endpoints.lan[0];
                    const serverPort = Number(bridgeStatus?.port || settings.bridgeSettings?.port || 8794);
                    const serverCode = bridgeStatus?.pairingCode || settings.bridgeSettings?.pairingCode || '';
                    const altHosts = endpoints.all.map((e) => e.host).filter((h) => h && h !== primaryEp?.host);
                    const pairingUri = primaryEp && serverCode
                        ? buildPairingUri({ host: primaryEp.host, port: primaryEp.port || serverPort, code: serverCode, altHosts, name: 'VS Code Den' })
                        : '';
                    const statusLabel = bridgeStatus?.connected
                        ? `● CONNECTED${bridgeStatus?.deviceName ? ` (${bridgeStatus.deviceName})` : ''}`
                        : (bridgeStatus?.listening ? `● LISTENING ON :${serverPort}` : '○ STANDBY');

                    return (
                        <>
                            <div className="gc-settings-section-title">&gt; {caps.hasBridgeServer ? 'DEN_BRIDGE_SERVER' : 'GACHACHAT_BRIDGE_CLIENT'}</div>
                            <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <div className="gc-mono" style={{ fontSize: 11, fontWeight: 700, color: bridgeStatus?.connected || bridgeStatus?.listening ? 'var(--gc-primary)' : 'var(--gc-text-dim)' }}>
                                    STATUS: {statusLabel}
                                </div>
                                {caps.hasBridgeServer && bridgeStatus?.connected && (
                                    <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', padding: '4px 7px', borderRadius: 4, border: '1px solid rgba(var(--gc-primary-rgb), 0.28)', background: 'rgba(var(--gc-primary-rgb), 0.06)' }}>
                                        SYNCED FROM PHONE: {(Array.isArray(bridgeStatus.imageModels) ? bridgeStatus.imageModels : []).length} image model(s) · {(Array.isArray(bridgeStatus.llmEngines) ? bridgeStatus.llmEngines : []).length} LLM engine(s)
                                    </div>
                                )}
                                {bridgeStatus?.error && (
                                    <div className="gc-mono" style={{ fontSize: 10, color: '#FF5577' }}>
                                        ERROR: {bridgeStatus.error}
                                    </div>
                                )}

                                {caps.hasBridgeClient && (
                                    <>
                                        <button type="button" className="gc-btn" style={{ width: '100%', padding: '10px 12px', fontSize: 12 }} onClick={() => setShowQrScanner(true)}>
                                            <QrIcon size={14} /> SCAN DEN QR CODE
                                        </button>
                                        <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', textAlign: 'center', lineHeight: 1.4 }}>
                                            Scan the QR in VS Code Den → SYNC &amp; BRIDGE to auto-fill Host, Port &amp; Pairing Code.
                                        </div>
                                        <input className="gc-input" placeholder="Laptop LAN or Tailscale IP (e.g. 100.x.x.x / 192.168.x.x)" value={settings.bridgeSettings?.host || ''} onChange={(e) => setBridge({ host: e.target.value })} />
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 6 }}>
                                            <input className="gc-input" type="number" placeholder="Port" value={settings.bridgeSettings?.port || 8794} onChange={(e) => setBridge({ port: Number(e.target.value) })} />
                                            <input className="gc-input" placeholder="DEN-XXXX-XXXX" value={settings.bridgeSettings?.pairingCode || ''} onChange={(e) => setBridge({ pairingCode: e.target.value.toUpperCase() })} />
                                        </div>
                                        <ToggleRow label="Expose Phone GPU (Image Gen)" checked={settings.bridgeSettings?.exposeGpu !== false} onChange={(v) => setBridge({ exposeGpu: v })} />
                                        <ToggleRow label="Expose Phone Local LLM" checked={settings.bridgeSettings?.exposeLlm !== false} onChange={(v) => setBridge({ exposeLlm: v })} />
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={() => host.bridgeAction?.(bridgeStatus?.connected ? 'disconnect' : 'connect')}>
                                                <BridgeBoltIcon size={12} /> {bridgeStatus?.connected ? 'DISCONNECT' : 'CONNECT'}
                                            </button>
                                            {onOpenBridgeDeck && (
                                                <button type="button" className="gc-btn gc-btn-secondary" onClick={onOpenBridgeDeck}>
                                                    BRIDGE DECK
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}

                                {caps.hasBridgeServer && (
                                    <>
                                        <ToggleRow label="Enable Bridge Server" desc="Listens on 0.0.0.0 for both Home LAN and Tailscale." checked={bridgeStatus?.listening || bridgeStatus?.enabled || settings.bridgeSettings?.enabled !== false} onChange={(v) => host.bridgeAction?.('toggle', { enabled: v })} />

                                        {/* Instant QR Code Pairing */}
                                        {pairingUri ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '10px 8px', borderRadius: 10, border: '1px solid rgba(var(--gc-primary-rgb), 0.3)', background: 'rgba(var(--gc-primary-rgb), 0.04)' }}>
                                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-primary)', letterSpacing: '0.1em' }}>
                                                    &gt; SCAN_WITH_GACHACHAT
                                                </div>
                                                {hasTs && hasLan && (
                                                    <div style={{ display: 'flex', gap: 6 }}>
                                                        <button type="button" className={`gc-tab-pill ${activeRoute === 'tailscale' ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: 9.5 }} onClick={() => setQrRouteMode('tailscale')}>
                                                            TAILSCALE (GUEST WI-FI)
                                                        </button>
                                                        <button type="button" className={`gc-tab-pill ${activeRoute === 'lan' ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: 9.5 }} onClick={() => setQrRouteMode('lan')}>
                                                            HOME LAN
                                                        </button>
                                                    </div>
                                                )}
                                                <QrCodeSvg value={pairingUri} size={172} />
                                                <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                                    {activeRoute === 'tailscale' ? '[TAILSCALE]' : '[LAN]'} {primaryEp.host}:{primaryEp.port || serverPort}
                                                </div>
                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ width: '100%' }} onClick={() => copyToClipboard(pairingUri, 'Pairing Link')}>
                                                    COPY PAIRING LINK
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="gc-mono" style={{ fontSize: 10, color: '#FFB000', padding: 8, border: '1px dashed rgba(255,176,0,0.4)', borderRadius: 8 }}>
                                                Enable the bridge server above to generate your pairing QR code.
                                            </div>
                                        )}

                                        {/* Rich Manual Setup Info */}
                                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                                            <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-primary)', letterSpacing: '0.1em' }}>
                                                &gt; MANUAL_SETUP_INFO
                                            </div>

                                            {endpoints.tailscale.map((ep) => (
                                                <div key={ep.url} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 10 }} className="gc-mono">
                                                    <div style={{ minWidth: 0 }}>
                                                        <span style={{ color: '#00E5FF', fontWeight: 800, marginRight: 6 }}>[TAILSCALE]</span>
                                                        <span style={{ color: 'var(--gc-text)' }}>{ep.host}</span>
                                                        <div style={{ fontSize: 9, color: 'var(--gc-text-dim)' }}>Use on work / guest Wi-Fi (both devices on Tailscale)</div>
                                                    </div>
                                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '3px 7px', fontSize: 9 }} onClick={() => copyToClipboard(ep.host, 'Tailscale IP')}>COPY</button>
                                                </div>
                                            ))}

                                            {endpoints.lan.map((ep) => (
                                                <div key={ep.url} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 10 }} className="gc-mono">
                                                    <div style={{ minWidth: 0 }}>
                                                        <span style={{ color: 'var(--gc-primary)', fontWeight: 800, marginRight: 6 }}>[LAN]</span>
                                                        <span style={{ color: 'var(--gc-text)' }}>{ep.host}</span>
                                                        <div style={{ fontSize: 9, color: 'var(--gc-text-dim)' }}>Use when phone &amp; laptop share home Wi-Fi</div>
                                                    </div>
                                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '3px 7px', fontSize: 9 }} onClick={() => copyToClipboard(ep.host, 'LAN IP')}>COPY</button>
                                                </div>
                                            ))}

                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <span className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', width: 42 }}>PORT:</span>
                                                <input className="gc-input" type="number" style={{ flex: 1 }} value={portDraft} onChange={(e) => setPortDraft(e.target.value)} />
                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '5px 8px', fontSize: 9.5 }} onClick={() => host.bridgeAction?.('setPort', { port: Number(portDraft) || 8794 })}>SET</button>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: 10.5 }} className="gc-mono">
                                                <span style={{ color: 'var(--gc-primary)', fontWeight: 800 }}>CODE: {serverCode || '(generating...)'}</span>
                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '3px 7px', fontSize: 9 }} onClick={() => copyToClipboard(serverCode, 'Pairing Code')}>COPY</button>
                                            </div>

                                            <div style={{ display: 'flex', gap: 6 }}>
                                                <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={() => host.bridgeAction?.('rotateCode')}>ROTATE CODE</button>
                                                <button type="button" className="gc-btn gc-btn-secondary" style={{ flex: 1 }} onClick={() => host.bridgeAction?.('syncNow')}>SYNC NOW</button>
                                            </div>

                                            <div className="gc-mono" style={{ fontSize: 9.2, color: 'var(--gc-text-dim)', lineHeight: 1.5, marginTop: 4, padding: 8, borderRadius: 6, background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                                <div style={{ color: 'var(--gc-primary)', fontWeight: 700, marginBottom: 3 }}>QUICK MANUAL SETUP:</div>
                                                <div>1. On GachaChat, open Settings → SYNC &amp; BRIDGE.</div>
                                                <div>2. Tap SCAN DEN QR (or enter Host, Port {serverPort}, and Code above).</div>
                                                <div>3. If Layla blocks the socket, add the IP (or *) in Layla Settings → Mini-app Settings → Allowed URLs.</div>
                                                <div>4. On Linux/ufw with Tailscale: allow port {serverPort}/tcp on tailscale0.</div>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="gc-settings-section-title">&gt; OFF_WI-FI_SOUL_CLOUD_SYNC</div>
                            <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-text-dim)' }}>
                                    Syncs character soul data ONLY (never bloated chat media). E2E AES-256-GCM encrypted.
                                </div>
                                <input className="gc-input" placeholder="SOUL-XXXX-XXXX" value={settings.cloudSync?.syncCode || ''} onChange={(e) => setCloud({ syncCode: e.target.value })} />
                                <div style={{ display: 'flex', gap: 6 }}>
                                    <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={() => host.cloudSyncAction?.('push')}>PUSH SOUL</button>
                                    <button type="button" className="gc-btn gc-btn-secondary" style={{ flex: 1 }} onClick={() => host.cloudSyncAction?.('pull')}>PULL SOUL</button>
                                </div>
                                {cloudStatus?.message && (
                                    <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-primary)' }}>{cloudStatus.message}</div>
                                )}
                            </div>
                        </>
                    );
                })()}
            </div>

            {showQrScanner && (
                <QrScannerModal
                    onClose={() => setShowQrScanner(false)}
                    onPaired={(parsed) => {
                        setShowQrScanner(false);
                        setBridge({
                            host: parsed.host,
                            port: parsed.port,
                            pairingCode: parsed.pairingCode,
                        });
                        onToast?.(`Paired with ${parsed.host}:${parsed.port}! Connecting...`);
                        setTimeout(() => host.bridgeAction?.('connect'), 120);
                    }}
                />
            )}
        </div>
    );
}
