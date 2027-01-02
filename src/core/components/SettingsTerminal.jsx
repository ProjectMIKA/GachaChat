// ✨ GACHACHAT 6-BAY CARTRIDGE SETTINGS TERMINAL ✨
// Shared tabs + host-conditional cards for GachaChat (Layla) and VS Code Den.
import React, { useRef, useState } from 'react';
import {
    BUILT_IN_PRESETS,
    CARTRIDGE_MANIFEST,
    SYSTEM_DIRECTIVE_PRESETS,
    countSlottedCartridges,
    normalizeSlottedCartridges,
} from '../engines/cartridges.js';
import { THEME_PRESETS } from '../engines/themes.js';
import { CHAT_STYLES, NARRATION_PERSONS } from '../engines/narrationEngine.js';
import {
    ALLOC_PRESETS,
    DEEP_ECONOMY_SECTIONS,
    DEEP_MIXER_SECTIONS,
    DEEP_PROMPT_TIERS,
    DEFAULT_BANNED_TAGS,
    DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS,
    DEFAULT_IMAGE_PREFIX,
    PROMPTING_STYLES,
    PROMPTING_STYLE_OPTIONS,
    SCENE_ENRICHMENT_MODES,
    SYSTEM_SCRUBBER_TAGS,
    TAG_SCRUBBER_PRESETS,
    applyAutoEngineTuning,
    classifyImageModel,
    estimatePromptTokens,
    getDeepPromptPrefsForModel,
    getRecommendedImageEngineProfile,
    isOobProsePromptingStyle,
    resolveImageBudgets,
    resolvePromptingStyle,
    stepDeepAlloc,
} from '../engines/imageDirector.js';
import {
    PERCHANCE_MODEL_ID,
    PERCHANCE_MODEL_OPTION,
    PERCHANCE_STYLE_PRESETS,
    DEFAULT_PERCHANCE_SLUG,
    VALID_PERCHANCE_RESOLUTIONS,
    getPerchanceStylePreset,
    resolveRelayAuthorization,
} from '../engines/perchanceRelay.js';
import { getBuiltInDanbooruStats } from '../engines/danbooruTagDb.js';
import { parsePresetPayload } from '../engines/presetEngine.js';
import {
    buildPairingUri,
    classifyBridgeEndpoints,
} from '../engines/bridgeProtocol.js';
import {
    buildSmartPairingUri,
    classifyRouteType,
    parseSmartPairingUri,
    removeBridgeConnection,
    renameBridgeConnection,
    reorderBridgeRoute,
    upsertBridgeConnection,
} from '../engines/bridgeConnector.js';
import { BackIcon, BridgeBoltIcon, QrIcon, RefreshIcon, RomChipIcon, TrashIcon, UploadIcon } from './Icons.jsx';
import CyberDropdown from './CyberDropdown.jsx';
import QrCodeSvg from './QrCodeSvg.jsx';
import QrScannerModal from './QrScannerModal.jsx';
import TagAutocompleteField from './TagAutocompleteField.jsx';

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
    groupTelemetry = null,
    host,
    runtimePlatform = null,
    onBack,
    onOpenBridgeDeck,
    onOpenGuide,
    onToast,
}) {
    const slotted = normalizeSlottedCartridges(settings.slottedCartridges);
    const slottedCount = countSlottedCartridges(slotted);
    const caps = host.capabilities || {};
    const [tab, setTab] = useState('MODULES');
    const [customPresetName, setCustomPresetName] = useState('');
    const [bannedInput, setBannedInput] = useState('');
    const [activeDirectiveTab, setActiveDirectiveTab] = useState('global');
    const [isDeepAllocOpen, setIsDeepAllocOpen] = useState(false);
    const [showAllocManual, setShowAllocManual] = useState(false);
    const [showDiffusionTroubleshoot, setShowDiffusionTroubleshoot] = useState(false);
    const [presetList, setPresetList] = useState([]);
    const [showQrScanner, setShowQrScanner] = useState(false);
    const [qrRouteMode, setQrRouteMode] = useState('auto');
    const [portDraft, setPortDraft] = useState(String(bridgeStatus?.port || settings.bridgeSettings?.port || 8794));
    const [newConnHost, setNewConnHost] = useState('');
    const [newConnName, setNewConnName] = useState('');
    const [renamingConnId, setRenamingConnId] = useState('');
    const [renameConnDraft, setRenameConnDraft] = useState('');
    const [showOffloadLanes, setShowOffloadLanes] = useState(false);
    const [channelDraft, setChannelDraft] = useState(String(settings.imageSettings?.perchanceChannel || ''));
    const [showPerchanceGuide, setShowPerchanceGuide] = useState(false);
    const [showRelayConsentModal, setShowRelayConsentModal] = useState(false);
    const [relayConsentNeverAsk, setRelayConsentNeverAsk] = useState(Boolean(settings.imageSettings?.perchanceRelayNeverAsk));
    const [laylaTagDicts, setLaylaTagDicts] = useState([]);
    const [customGroupCtxInput, setCustomGroupCtxInput] = useState('');
    const presetFileRef = useRef(null);
    const laylaClientRef = caps.hasLaylaRuntime && typeof host?.getLaylaClient === 'function' ? host.getLaylaClient() : null;
    const tagDbStats = getBuiltInDanbooruStats();
    const imgSettingsForTag = settings.imageSettings || {};
    const tagFieldProps = {
        laylaClient: laylaClientRef,
        useLaylaTagDb: Boolean(imgSettingsForTag.useLaylaTagDb),
        laylaDictionary: String(imgSettingsForTag.laylaTagDictionary || ''),
        useUnderscores: Boolean(imgSettingsForTag.tagFormatUnderscores),
    };

    React.useEffect(() => {
        if (caps.hasLaylaRuntime && typeof host?.refreshLaylaTagDictionaries === 'function') {
            host.refreshLaylaTagDictionaries().then((list) => {
                if (Array.isArray(list)) setLaylaTagDicts(list);
            }).catch(() => {});
        }
    }, [caps.hasLaylaRuntime, host]);

    React.useEffect(() => {
        setChannelDraft(String(settings.imageSettings?.perchanceChannel || ''));
    }, [settings.imageSettings?.perchanceChannel]);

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

    const freePoolModels = Array.isArray(freePool?.models) ? freePool.models : [];
    const freePoolReadyCount = Number(freePool?.readyCount ?? 0);
    const freePoolTotalCount = Number(freePool?.totalCount ?? freePoolModels.length);
    const REASONING_EFFORT_OPTIONS = [
        { value: '', label: 'Auto (Model Default)' },
        { value: 'off', label: 'Off (No Thinking / Fast)' },
        { value: 'low', label: 'Low (Recommended for OOB)' },
        { value: 'medium', label: 'Medium' },
        { value: 'high', label: 'High (Deep Thinking)' },
    ];
    const phoneProv = providers.find((p) => p && p.id === 'layla-phone');
    const phoneOobEntry = phoneProv
        ? { ...phoneProv, label: phoneProv.label || 'Layla Phone (Local Offload)', statusLabel: bridgeStatus?.connected ? 'LINKED' : 'OFFLINE' }
        : {
            id: 'layla-phone',
            label: 'Layla Phone (Local Offload)',
            statusLabel: bridgeStatus?.connected ? 'LINKED' : 'OFFLINE',
            defaultModel: '',
            models: [],
        };
    const oobProviders = [
        {
            id: 'free-pool',
            label: 'MIKA Free OOB Pool (MIKA Usage)',
            statusLabel: `${freePoolReadyCount}/${freePoolTotalCount} READY`,
            defaultModel: '',
            models: [],
        },
        phoneOobEntry,
        ...providers.filter((p) => p && p.id !== 'free-pool' && p.id !== 'mock' && p.id !== 'layla-phone'),
    ];
    const buildOobModelOptions = (provId, currentModel = '', baseUrl = '') => {
        const cleanProv = String(provId || 'free-pool').trim().toLowerCase();
        if (cleanProv === 'layla-phone') {
            const phoneEngines = Array.isArray(bridgeStatus?.llmEngines) ? bridgeStatus.llmEngines : [];
            const list = Array.from(new Set([currentModel, ...phoneEngines].filter(Boolean)));
            return [
                { value: '', label: 'Default (Phone Active Engine)' },
                ...list.map((id) => ({ value: id, label: id })),
            ];
        }
        if (cleanProv === 'free-pool') {
            const formatted = freePoolModels.map((m, idx) => {
                const value = String(m?.key || m?.id || m || '').trim();
                if (!value) return null;
                const modelId = String(m?.id || value).trim();
                const shortProv = m?.provider === 'opencode-go'
                    ? 'GO'
                    : (m?.provider === 'opencode-zen' ? 'ZEN' : (m?.provider === 'commandcode' ? 'GOAT' : String(m?.provider || '').toUpperCase()));
                const minsLeft = Math.max(1, Math.ceil((Number(m?.cooldownRemainingSec) || 60) / 60));
                const status = m?.providerBlocked
                    ? `QUOTA ${minsLeft}m`
                    : (m?.unavailableUntilAudit
                        ? `UNAVAIL ${minsLeft}m`
                        : (m?.inCooldown ? `CD ${minsLeft}m` : 'OK'));
                return {
                    value,
                    label: `#${idx + 1} ${modelId}${shortProv ? ` [${shortProv} · ${status}]` : ''}`,
                };
            }).filter(Boolean);
            const knownVals = new Set(formatted.map((o) => o.value));
            const extra = currentModel && !knownVals.has(currentModel)
                ? [{ value: currentModel, label: `${currentModel} [SAVED]` }]
                : [];
            return [
                { value: '', label: 'Auto (Best Ready from MIKA Usage)' },
                ...extra,
                ...formatted,
            ];
        }
        const provObj = providers.find((p) => p.id === cleanProv);
        const cached = modelsCache?.[cleanProv]?.ids
            || modelsCache?.[`${cleanProv}:${baseUrl || ''}`]?.ids
            || [];
        const providerModels = Array.isArray(provObj?.models) ? provObj.models : [];
        const list = Array.from(new Set([currentModel, provObj?.defaultModel, ...providerModels, ...cached].filter(Boolean)));
        return [
            { value: '', label: provObj?.defaultModel ? `Provider Default (${provObj.defaultModel})` : 'Provider Default' },
            ...list.map((id) => ({ value: id, label: id })),
        ];
    };
    const oobMainProvider = settings.oobMainProvider || 'free-pool';
    const oobMainModel = settings.oobMainModel || '';
    const oobMainBaseUrl = settings.oobMainBaseUrl || '';
    const oobMainReasoning = settings.oobMainReasoning !== undefined ? String(settings.oobMainReasoning) : 'low';
    const oobFallbackEnabled = settings.oobFallbackEnabled !== undefined
        ? Boolean(settings.oobFallbackEnabled)
        : (settings.oobPaidFallbackEnabled !== false);
    const oobFallbackProvider = settings.oobFallbackProvider || 'opencode-go';
    const oobFallbackModel = settings.oobFallbackModel ?? settings.oobPaidFallbackModel ?? '';
    const oobFallbackBaseUrl = settings.oobFallbackBaseUrl || '';
    const oobFallbackReasoning = settings.oobFallbackReasoning !== undefined ? String(settings.oobFallbackReasoning) : 'low';
    const formatOobRouteLabel = (provId, modelId, reasoning = '') => {
        if (provId === 'layla-phone') {
            return `Phone OOB (${modelId || 'active engine'})`;
        }
        const suffix = reasoning ? ` · ${String(reasoning).toUpperCase()}` : '';
        if (provId === 'free-pool') {
            if (!modelId) return `FREE OOB (Auto)${suffix}`;
            const short = modelId.includes(':') ? modelId.slice(modelId.indexOf(':') + 1) : modelId;
            return `FREE OOB (${short})${suffix}`;
        }
        return `${provId} (${modelId || 'default'})${suffix}`;
    };

    const imgSettings = settings.imageSettings || {};
    const activeModelKey = imgSettings.selectedModel || 'auto';
    const currentPromptStyle = resolvePromptingStyle(imgSettings);
    const activeDeepPrefs = getDeepPromptPrefsForModel(imgSettings.deepPromptPrefs, activeModelKey);
    const activeBudgets = resolveImageBudgets(activeDeepPrefs);
    const activeBudgetTotal = DEEP_ECONOMY_SECTIONS.reduce((sum, k) => sum + resolveImageBudgets({ ...activeDeepPrefs, alloc: null })[k], 0);
    const activeBudgetSpent = DEEP_ECONOMY_SECTIONS.reduce((sum, k) => sum + (activeBudgets[k] ?? 0), 0);
    const imagePrefixTagList = String(imgSettings.imagePrefix ?? DEFAULT_IMAGE_PREFIX)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    const bannedTagsList = Array.isArray(imgSettings.bannedTags) ? imgSettings.bannedTags : [...DEFAULT_BANNED_TAGS];
    const systemDirectives = settings.systemDirectives && typeof settings.systemDirectives === 'object'
        ? settings.systemDirectives
        : { global: '', chat: '', group: '' };

    const updateDeepPrefs = (patch) => {
        const prevMap = (imgSettings.deepPromptPrefs && typeof imgSettings.deepPromptPrefs === 'object' && !Array.isArray(imgSettings.deepPromptPrefs))
            ? { ...imgSettings.deepPromptPrefs }
            : {};
        const nextEntry = {
            ...activeDeepPrefs,
            ...patch,
        };
        setImg({
            deepPromptPrefs: {
                ...prevMap,
                [activeModelKey]: nextEntry,
            },
        });
    };

    const handleStepDeepAlloc = (section, delta) => {
        const nextAlloc = stepDeepAlloc(activeBudgets, activeDeepPrefs.alloc, activeDeepPrefs.budget, section, delta);
        updateDeepPrefs({ alloc: nextAlloc });
    };

    const addBannedTags = (raw) => {
        const items = String(raw || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
        if (items.length === 0) return;
        const merged = Array.from(new Set([...bannedTagsList, ...items]));
        setImg({ bannedTags: merged });
        setBannedInput('');
    };

    const removeBannedTag = (tagToRemove) => {
        setImg({ bannedTags: bannedTagsList.filter((t) => t !== tagToRemove) });
    };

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
            dynamicExplicit: settings.dynamicExplicit,
            enableExplicitAnatomy: settings.enableExplicitAnatomy,
            strictImageCensor: settings.strictImageCensor,
            enableMeowEngine: settings.enableMeowEngine,
            meowGeofenceJudge: settings.meowGeofenceJudge,
            meowWardrobeScrubber: settings.meowWardrobeScrubber,
            autoMemoryEnabled: settings.autoMemoryEnabled,
            memoryRecallBudget: settings.memoryRecallBudget,
            lorebookEnabled: settings.lorebookEnabled,
            oobMemoryEngine: settings.oobMemoryEngine,
            oobPhotoTags: settings.oobPhotoTags,
            oobSceneDirector: settings.oobSceneDirector,
            sessionCompactorEnabled: settings.sessionCompactorEnabled,
            chatStyleMode: settings.chatStyleMode,
            groupChatStyleMode: settings.groupChatStyleMode,
            narrationPerson: settings.narrationPerson,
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
            const existing = Array.isArray(settings.savedPresets) ? settings.savedPresets : [];
            setPatch({ savedPresets: [parsed, ...existing], activePresetRecordId: parsed.id });
            onToast?.(`Imported & activated preset: ${parsed.name}`);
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
                <div style={{ display: 'flex', gap: 6 }}>
                    {onOpenGuide && (
                        <button
                            type="button"
                            className="gc-btn gc-btn-ghost"
                            onClick={() => onOpenGuide('guide')}
                            title="Getting Started & Changelog"
                            aria-label="Getting Started & Changelog"
                            style={{ padding: '4px 9px', minWidth: 28, fontWeight: 900 }}
                        >
                            ?
                        </button>
                    )}
                    <button type="button" className="gc-btn" onClick={onBack}>
                        <BackIcon size={13} /> BACK
                    </button>
                </div>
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
                                {Object.entries(BUILT_IN_PRESETS).map(([key, p]) => {
                                    const label = (key === 'GACHACHAT' && caps.hasBridgeServer) ? "★ MIKA'S DEN" : p.label;
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            className={`gc-btn ${settings.activePresetId === key ? '' : 'gc-btn-ghost'}`}
                                            title={p.desc || ''}
                                            onClick={() => handleApplyPreset(key, p.settings)}
                                        >
                                            {label}
                                        </button>
                                    );
                                })}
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
                            <div className="gc-micro-label" style={{ marginTop: 10, marginBottom: 4 }}>CHAT TEXT SIZE</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5, marginBottom: 10 }}>
                                {[
                                    { id: 'xs', label: 'XS' },
                                    { id: 'sm', label: 'SM' },
                                    { id: 'md', label: 'MD' },
                                    { id: 'lg', label: 'LG' },
                                    { id: 'xl', label: 'XL' },
                                ].map((sz) => (
                                    <button
                                        key={sz.id}
                                        type="button"
                                        className={`gc-btn ${(settings.fontSize || 'md') === sz.id ? '' : 'gc-btn-ghost'}`}
                                        style={{ fontSize: 10, padding: '5px 4px' }}
                                        onClick={() => setPatch({ fontSize: sz.id })}
                                    >
                                        {sz.label}
                                    </button>
                                ))}
                            </div>

                            <div className="gc-micro-label" style={{ marginBottom: 4 }}>SPOKEN DIALOGUE COLOR</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                                {[
                                    { label: 'Theme', hex: '' },
                                    { label: 'White', hex: '#F3F6F4' },
                                    { label: 'Mint', hex: '#B8FFD0' },
                                    { label: 'Ivory', hex: '#FFF2D9' },
                                    { label: 'Ice', hex: '#CCF6FF' },
                                ].map((sw) => (
                                    <button
                                        key={sw.label}
                                        type="button"
                                        title={sw.label}
                                        className={`gc-btn ${(settings.dialogueTextColor || '') === sw.hex ? '' : 'gc-btn-ghost'}`}
                                        style={{ fontSize: 9, padding: '3px 7px', color: sw.hex || undefined }}
                                        onClick={() => setPatch({ dialogueTextColor: sw.hex })}
                                    >
                                        {sw.label}
                                    </button>
                                ))}
                                <input
                                    type="color"
                                    value={settings.dialogueTextColor || '#E8F4EB'}
                                    onChange={(e) => setPatch({ dialogueTextColor: e.target.value })}
                                    style={{ width: 28, height: 22, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                                />
                            </div>

                            <div className="gc-micro-label" style={{ marginBottom: 4 }}>ACTION (*ITALIC*) COLOR</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                                {[
                                    { label: 'Theme', hex: '' },
                                    { label: 'Mint', hex: '#6BFF95' },
                                    { label: 'Gold', hex: '#FFD580' },
                                    { label: 'Pink', hex: '#FF8CD4' },
                                    { label: 'Violet', hex: '#D2A8FF' },
                                    { label: 'Mist', hex: '#9CB4A4' },
                                ].map((sw) => (
                                    <button
                                        key={sw.label}
                                        type="button"
                                        title={sw.label}
                                        className={`gc-btn ${(settings.roleplayTextColor || '') === sw.hex ? '' : 'gc-btn-ghost'}`}
                                        style={{ fontSize: 9, padding: '3px 7px', color: sw.hex || undefined }}
                                        onClick={() => setPatch({ roleplayTextColor: sw.hex })}
                                    >
                                        {sw.label}
                                    </button>
                                ))}
                                <input
                                    type="color"
                                    value={settings.roleplayTextColor || '#9CB4A4'}
                                    onChange={(e) => setPatch({ roleplayTextColor: e.target.value })}
                                    style={{ width: 28, height: 22, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                                />
                            </div>

                            <label className="gc-mono" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 9.5, color: 'var(--gc-text-dim)', marginBottom: 8 }}>
                                <span>BACKDROP OPACITY ({Math.round((Number(settings.backdropOpacity) || 0.28) * 100)}%)</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="0.6"
                                    step="0.02"
                                    value={Number(settings.backdropOpacity ?? 0.28)}
                                    onChange={(e) => setPatch({ backdropOpacity: Number(e.target.value) })}
                                />
                            </label>

                            <ToggleRow label="Chat Glow Effects" desc="Neon halos around chat bubbles, pills & composer. Disable for flat crisp text." checked={settings.chatGlowEnabled !== false} onChange={(v) => setPatch({ chatGlowEnabled: v })} />
                            <ToggleRow label="Compact Chat Layout" desc="Tighter bubble padding and vertical message spacing." checked={Boolean(settings.compactChatLayout)} onChange={(v) => setPatch({ compactChatLayout: v })} />
                            <ToggleRow label="Scanlines Overlay" checked={settings.scanlines !== false} onChange={(v) => setPatch({ scanlines: v })} />
                            <ToggleRow label="Cinematic Backdrop" checked={settings.cinematicChatBg !== false} onChange={(v) => setPatch({ cinematicChatBg: v })} />
                            <ToggleRow label="Quick Replies Bar" desc="Hidden by default — optional prompt pills above composer." checked={Boolean(settings.quickRepliesEnabled)} onChange={(v) => setPatch({ quickRepliesEnabled: v })} />
                            <ToggleRow label="Reasoning (THOUGHT) Chips" desc="Show collapsible reasoning pill under replies when emitted." checked={settings.showThoughtChips !== false} onChange={(v) => setPatch({ showThoughtChips: v })} />
                            <ToggleRow label="Wide Split-Pane View" desc="Side-by-side Inbox + Chat on wide Theater/Desktop windows. Drag the splitter bar to resize." checked={settings.theaterSplitView !== false} onChange={(v) => setPatch({ theaterSplitView: v })} />
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5, marginTop: 6 }}>
                                {[
                                    { id: 'auto', label: `AUTO (${runtimePlatform?.isLaylaPc ? 'PC' : 'RESP'})` },
                                    { id: 'split', label: '2-PANE' },
                                    { id: 'compact', label: 'COMPACT' },
                                ].map((lm) => (
                                    <button
                                        key={lm.id}
                                        type="button"
                                        className={`gc-btn ${(settings.layoutPreference || 'auto') === lm.id ? '' : 'gc-btn-ghost'}`}
                                        style={{ fontSize: 9, padding: '4px 4px' }}
                                        onClick={() => setPatch({ layoutPreference: lm.id })}
                                    >
                                        {lm.label}
                                    </button>
                                ))}
                            </div>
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
                                    <label className="gc-mono" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 6 }}>
                                        <span>1-ON-1 CONTEXT LIMIT ({settings.chatContextLimit ?? 50} MSGS)</span>
                                        <input
                                            type="range"
                                            min="10"
                                            max="120"
                                            step="2"
                                            value={Number(settings.chatContextLimit ?? 50)}
                                            onChange={(e) => setPatch({ chatContextLimit: Number(e.target.value) })}
                                        />
                                    </label>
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
                                            {activeProfile.provider !== 'layla-phone' && activeProfile.provider !== 'mock' && (
                                                <>
                                                    <div className="gc-micro-label">REASONING EFFORT</div>
                                                    <CyberDropdown
                                                        value={activeProfile.reasoning_effort || ''}
                                                        options={REASONING_EFFORT_OPTIONS}
                                                        onChange={(v) => host.saveProfile?.({ ...activeProfile, reasoning_effort: v })}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {caps.hasFreeOobPool && (
                            <>
                                <div className="gc-settings-section-title">&gt; OOB_ROUTING_&_MIKA_FREE_POOL (DEN)</div>
                                <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                        <div className="gc-mono" style={{ fontSize: 10.5, minWidth: 0 }}>
                                            <span style={{ color: freePoolReadyCount > 0 ? 'var(--gc-primary)' : '#FFB000', fontWeight: 800 }}>
                                                MIKA FREE OOB: {freePoolReadyCount}/{freePoolTotalCount} READY
                                            </span>
                                            {Number(freePool?.auditIntervalMin) > 0 && (
                                                <span style={{ color: 'var(--gc-secondary)', marginLeft: 6 }}>
                                                    · AUTO {Number(freePool.auditIntervalMin) < 60 ? `${freePool.auditIntervalMin}m` : `${Number(freePool.auditIntervalMin) / 60}h`}
                                                </span>
                                            )}
                                            {freePool?.activeModel && (
                                                <span style={{ color: 'var(--gc-text-dim)', marginLeft: 6 }}>
                                                    · {freePool.activeModel}
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            className="gc-btn"
                                            style={{ fontSize: 9.5, padding: '4px 8px', flexShrink: 0 }}
                                            onClick={() => host.auditFreePool?.()}
                                        >
                                            <RefreshIcon size={11} /> AUDIT
                                        </button>
                                    </div>

                                    <div
                                        className="gc-mono"
                                        style={{
                                            fontSize: 9.5,
                                            color: 'var(--gc-text-dim)',
                                            lineHeight: 1.4,
                                        }}
                                    >
                                        Camera Desk, scene building, memory extraction, location checks &amp; compaction use this lane. M.E.O.W. schedules &amp; chat always use your Active Profile above.
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                        <div className="gc-micro-label">MAIN OOB PROVIDER</div>
                                        <CyberDropdown
                                            value={oobMainProvider}
                                            options={oobProviders.map((p) => ({
                                                value: p.id,
                                                label: p.statusLabel ? `${p.label || p.id} [${p.statusLabel}]` : (p.label || p.id),
                                            }))}
                                            onChange={(prov) => {
                                                const nextProv = oobProviders.find((p) => p.id === prov);
                                                const nextModel = prov === 'free-pool'
                                                    ? ''
                                                    : (nextProv?.defaultModel || (Array.isArray(nextProv?.models) ? nextProv.models[0] : '') || '');
                                                setPatch({ oobMainProvider: prov, oobMainModel: nextModel });
                                            }}
                                        />
                                        <div className="gc-micro-label">
                                            {oobMainProvider === 'free-pool' ? 'PREFERRED FREE MODEL (OPTIONAL)' : 'MAIN OOB MODEL'}
                                        </div>
                                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <CyberDropdown
                                                    value={oobMainModel}
                                                    options={buildOobModelOptions(oobMainProvider, oobMainModel, oobMainBaseUrl)}
                                                    placeholder={oobMainProvider === 'layla-phone'
                                                        ? 'Default (Phone Active Engine)'
                                                        : (oobMainProvider === 'free-pool' ? 'Auto (Best Ready from MIKA Usage)' : 'Select or refresh model...')}
                                                    onChange={(m) => setPatch({ oobMainModel: m })}
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                className="gc-btn"
                                                title={oobMainProvider === 'free-pool' ? 'Audit Free OOB Pool' : 'Refresh Provider Models'}
                                                onClick={() => (oobMainProvider === 'free-pool'
                                                    ? host.auditFreePool?.()
                                                    : host.refreshModels?.(oobMainProvider, oobMainBaseUrl))}
                                            >
                                                <RefreshIcon size={12} />
                                            </button>
                                        </div>
                                        {oobMainProvider === 'layla-phone' ? (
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
                                                    : 'PHONE OFFLINE — Connect in SYNC & BRIDGE to offload OOB to your phone\'s local model'}
                                            </div>
                                        ) : (
                                            <>
                                                <div className="gc-micro-label">MAIN OOB REASONING</div>
                                                <CyberDropdown
                                                    value={oobMainReasoning}
                                                    options={REASONING_EFFORT_OPTIONS}
                                                    onChange={(v) => setPatch({ oobMainReasoning: v })}
                                                />
                                            </>
                                        )}
                                        {(oobMainProvider === 'local' || oobMainProvider === 'custom') && (
                                            <input
                                                className="gc-input"
                                                placeholder="http://127.0.0.1:11434/v1"
                                                value={oobMainBaseUrl}
                                                onChange={(e) => setPatch({ oobMainBaseUrl: e.target.value })}
                                            />
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                        <ToggleRow
                                            label="Enable OOB Fallback Lane"
                                            desc="Used automatically if Main OOB fails, times out, or hits 429."
                                            checked={oobFallbackEnabled}
                                            onChange={(v) => setPatch({ oobFallbackEnabled: v, oobPaidFallbackEnabled: v })}
                                        />
                                        {oobFallbackEnabled && (
                                            <>
                                                <div className="gc-micro-label">FALLBACK OOB PROVIDER</div>
                                                <CyberDropdown
                                                    value={oobFallbackProvider}
                                                    options={oobProviders.map((p) => ({
                                                        value: p.id,
                                                        label: p.statusLabel ? `${p.label || p.id} [${p.statusLabel}]` : (p.label || p.id),
                                                    }))}
                                                    onChange={(prov) => {
                                                        const nextProv = oobProviders.find((p) => p.id === prov);
                                                        const nextModel = prov === 'free-pool'
                                                            ? ''
                                                            : (nextProv?.defaultModel || (Array.isArray(nextProv?.models) ? nextProv.models[0] : '') || '');
                                                        setPatch({
                                                            oobFallbackProvider: prov,
                                                            oobFallbackModel: nextModel,
                                                            oobPaidFallbackModel: nextModel,
                                                        });
                                                    }}
                                                />
                                                <div className="gc-micro-label">
                                                    {oobFallbackProvider === 'free-pool' ? 'PREFERRED FREE MODEL (OPTIONAL)' : 'FALLBACK OOB MODEL'}
                                                </div>
                                                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <CyberDropdown
                                                            value={oobFallbackModel}
                                                            options={buildOobModelOptions(oobFallbackProvider, oobFallbackModel, oobFallbackBaseUrl)}
                                                            placeholder={oobFallbackProvider === 'layla-phone'
                                                                ? 'Default (Phone Active Engine)'
                                                                : (oobFallbackProvider === 'free-pool' ? 'Auto (Best Ready from MIKA Usage)' : 'Select or refresh model...')}
                                                            onChange={(m) => setPatch({ oobFallbackModel: m, oobPaidFallbackModel: m })}
                                                        />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="gc-btn"
                                                        title={oobFallbackProvider === 'free-pool' ? 'Audit Free OOB Pool' : 'Refresh Provider Models'}
                                                        onClick={() => (oobFallbackProvider === 'free-pool'
                                                            ? host.auditFreePool?.()
                                                            : host.refreshModels?.(oobFallbackProvider, oobFallbackBaseUrl))}
                                                    >
                                                        <RefreshIcon size={12} />
                                                    </button>
                                                </div>
                                                {oobFallbackProvider === 'layla-phone' ? (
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
                                                            : 'PHONE OFFLINE — Connect in SYNC & BRIDGE to offload OOB to your phone\'s local model'}
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="gc-micro-label">FALLBACK OOB REASONING</div>
                                                        <CyberDropdown
                                                            value={oobFallbackReasoning}
                                                            options={REASONING_EFFORT_OPTIONS}
                                                            onChange={(v) => setPatch({ oobFallbackReasoning: v })}
                                                        />
                                                    </>
                                                )}
                                                {(oobFallbackProvider === 'local' || oobFallbackProvider === 'custom') && (
                                                    <input
                                                        className="gc-input"
                                                        placeholder="http://127.0.0.1:11434/v1"
                                                        value={oobFallbackBaseUrl}
                                                        onChange={(e) => setPatch({ oobFallbackBaseUrl: e.target.value })}
                                                    />
                                                )}
                                            </>
                                        )}
                                    </div>

                                    <div
                                        className="gc-mono"
                                        style={{
                                            fontSize: 9.5,
                                            padding: '5px 8px',
                                            borderRadius: 4,
                                            color: 'var(--gc-primary)',
                                            border: '1px solid rgba(var(--gc-primary-rgb), 0.3)',
                                            background: 'rgba(var(--gc-primary-rgb), 0.06)',
                                            overflowWrap: 'anywhere',
                                        }}
                                    >
                                        ROUTE: {formatOobRouteLabel(oobMainProvider, oobMainModel, oobMainReasoning)}
                                        {oobFallbackEnabled ? ` → ${formatOobRouteLabel(oobFallbackProvider, oobFallbackModel, oobFallbackReasoning)}` : ' (no fallback)'}
                                    </div>
                                </div>
                            </>
                        )}

                        {(caps.hasKvAudit || kvAudit) && (
                            <>
                                <div className="gc-settings-section-title">&gt; SMART_KV_CACHE_AUDIT ({caps.hasBridgeServer ? 'DEN' : 'LAYLA'})</div>
                                <div className="gc-card gc-mono" style={{ fontSize: 10.5, lineHeight: 1.65 }}>
                                    <div>ANCHORED START: {kvAudit?.anchoredStart ?? 0} · COMPACTED: {kvAudit?.compactedMessages ?? 0} msgs{kvAudit?.cacheVerdict ? ` · ${kvAudit.cacheVerdict}` : ''}</div>
                                    <div>PREFIX: ~{kvAudit?.prefixTokens ?? 0}t · TAIL: ~{kvAudit?.tailTokens ?? 0}t · TOTAL: ~{kvAudit?.totalTokens ?? 0}t</div>
                                    <div style={{ color: 'var(--gc-primary)' }}>NEXT COMPACTION IN: {kvAudit?.messagesUntilCompact ?? '--'} msgs</div>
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

                        <div className="gc-settings-section-title">&gt; GROUP_CHAT_&amp;_DYNAMICS</div>
                        <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div>
                                <div className="gc-micro-label" style={{ marginBottom: 5 }}>GROUP CHAT STYLE</div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5 }}>
                                    {[
                                        { id: 'dynamic_sms', label: 'Dynamic SMS' },
                                        { id: 'long_sms', label: 'Long SMS' },
                                        { id: 'dynamic_rp', label: 'Dynamic RP' },
                                        { id: 'long_rp', label: 'Long RP' },
                                    ].map((mode) => (
                                        <button
                                            key={mode.id}
                                            type="button"
                                            className={`gc-btn ${(settings.groupChatStyleMode || 'dynamic_rp') === mode.id ? '' : 'gc-btn-ghost'}`}
                                            style={{ fontSize: 10, padding: '6px 4px' }}
                                            onClick={() => setPatch({ groupChatStyleMode: mode.id })}
                                        >
                                            {mode.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="gc-micro-label" style={{ marginBottom: 5 }}>GROUP FLOW / CADENCE</div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                                    {[
                                        { id: 'hyper', label: 'HYPER' },
                                        { id: 'chill', label: 'CHILL' },
                                        { id: 'relaxed', label: 'RELAXED' },
                                        { id: 'dynamic', label: 'DYNAMIC' },
                                    ].map((flow) => (
                                        <button
                                            key={flow.id}
                                            type="button"
                                            className={`gc-btn ${(settings.groupChatFlow || 'dynamic') === flow.id ? '' : 'gc-btn-ghost'}`}
                                            style={{ fontSize: 9.5, padding: '6px 2px' }}
                                            onClick={() => setPatch({ groupChatFlow: flow.id })}
                                        >
                                            {flow.label}
                                        </button>
                                    ))}
                                </div>
                                {(settings.groupChatFlow || 'dynamic') === 'dynamic' && (
                                    <div className="gc-mono" style={{ marginTop: 6, fontSize: 9.5, padding: '6px 8px', borderRadius: 4, color: 'var(--gc-primary)', border: '1px solid rgba(var(--gc-primary-rgb), 0.25)', background: 'rgba(var(--gc-primary-rgb), 0.05)', display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
                                        <span>{groupTelemetry?.sampleCount > 0 ? `${groupTelemetry.sampleCount} SAMPLES` : 'CALIBRATING...'}</span>
                                        <span>AVG: {((groupTelemetry?.avgLatencyMs || 3200) / 1000).toFixed(1)}s</span>
                                        <span>MULT: {groupTelemetry?.learnedMultiplier || 1.75}x</span>
                                        <span>SPOOL ≤{groupTelemetry?.learnedSpoolThreshold || 3}</span>
                                    </div>
                                )}
                            </div>

                            <div>
                                <div className="gc-micro-label" style={{ marginBottom: 5 }}>GROUP PROFILE DETAIL</div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                                    {[
                                        { id: 'dynamic', label: 'DYNAMIC' },
                                        { id: 'condensed', label: 'CONDENSED' },
                                        { id: 'truncated', label: 'TRUNCATED' },
                                        { id: 'full', label: 'FULL_LORE' },
                                    ].map((d) => (
                                        <button
                                            key={d.id}
                                            type="button"
                                            className={`gc-btn ${(settings.groupProfileDetail || 'dynamic') === d.id ? '' : 'gc-btn-ghost'}`}
                                            style={{ fontSize: 9, padding: '6px 2px' }}
                                            onClick={() => setPatch({ groupProfileDetail: d.id })}
                                        >
                                            {d.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="gc-mono" style={{ marginTop: 4, fontSize: 9, color: 'var(--gc-text-dim)', lineHeight: 1.35 }}>
                                    {(settings.groupProfileDetail || 'dynamic') === 'dynamic' && 'Auto-scales card detail by party size (duo fuller, 5+ crowd compact).'}
                                    {settings.groupProfileDetail === 'condensed' && 'Light name/vibe/tropes only — prevents bloat in large rooms.'}
                                    {settings.groupProfileDetail === 'truncated' && 'Medium ~150-char personality snippet per participant.'}
                                    {settings.groupProfileDetail === 'full' && 'Full uncompressed cards per participant (higher token cost).'}
                                </div>
                            </div>

                            <div>
                                <div className="gc-micro-label" style={{ marginBottom: 5 }}>
                                    GROUP CONTEXT LIMIT [{settings.groupChatContextLimit ?? 40} MSGS]
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5, marginBottom: 6 }}>
                                    {[15, 30, 40, 60, 100].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            className={`gc-btn ${(settings.groupChatContextLimit ?? 40) === val ? '' : 'gc-btn-ghost'}`}
                                            style={{ fontSize: 9.5, padding: '5px 2px' }}
                                            onClick={() => setPatch({ groupChatContextLimit: val })}
                                        >
                                            {val}
                                        </button>
                                    ))}
                                </div>
                                <div style={{ display: 'flex', gap: 6 }}>
                                    <input
                                        type="number"
                                        min="8"
                                        max="200"
                                        className="gc-input"
                                        placeholder="custom limit (8-200)..."
                                        value={customGroupCtxInput}
                                        onChange={(e) => setCustomGroupCtxInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && customGroupCtxInput.trim()) {
                                                const n = Math.max(8, Math.min(200, Math.floor(Number(customGroupCtxInput) || 40)));
                                                setPatch({ groupChatContextLimit: n });
                                                setCustomGroupCtxInput('');
                                            }
                                        }}
                                    />
                                    <button
                                        type="button"
                                        className="gc-btn"
                                        disabled={!customGroupCtxInput.trim()}
                                        onClick={() => {
                                            const n = Math.max(8, Math.min(200, Math.floor(Number(customGroupCtxInput) || 40)));
                                            setPatch({ groupChatContextLimit: n });
                                            setCustomGroupCtxInput('');
                                        }}
                                    >
                                        SET
                                    </button>
                                </div>
                            </div>

                            <ToggleRow
                                label="Background Spooling"
                                desc="Keep draining and spooling group chat banter when you switch away."
                                checked={settings.backgroundSpooling !== false}
                                onChange={(v) => setPatch({ backgroundSpooling: v })}
                            />
                            <ToggleRow
                                label="Auto-Pause Groups"
                                desc="Stop endless auto-banter after each batch and wait for you to speak."
                                checked={Boolean(settings.groupChatPause)}
                                onChange={(v) => setPatch({ groupChatPause: v })}
                            />
                        </div>

                        <div className="gc-settings-section-title">&gt; ADVANCED_PROMPTING</div>
                        <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div>
                                <div className="gc-micro-label" style={{ marginBottom: 4 }}>SYSTEM PROMPT OVERRIDE (OPTIONAL)</div>
                                <textarea className="gc-textarea" rows={2} placeholder="Supports {{user}} placeholder..." value={settings.systemPromptOverride || ''} onChange={(e) => setPatch({ systemPromptOverride: e.target.value })} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 84px', gap: 6, alignItems: 'end' }}>
                                <div>
                                    <div className="gc-micro-label" style={{ marginBottom: 4 }}>AUTHOR&apos;S NOTE</div>
                                    <textarea className="gc-textarea" rows={2} placeholder="Injected near conversation tail..." value={settings.authorsNote || ''} onChange={(e) => setPatch({ authorsNote: e.target.value })} />
                                </div>
                                <label className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                    Depth
                                    <input
                                        className="gc-input"
                                        type="number"
                                        min="0"
                                        max="20"
                                        value={settings.authorsNoteDepth ?? 2}
                                        onChange={(e) => setPatch({ authorsNoteDepth: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })}
                                    />
                                </label>
                            </div>
                            <div>
                                <div className="gc-micro-label" style={{ marginBottom: 4 }}>POST-HISTORY INSTRUCTIONS</div>
                                <textarea className="gc-textarea" rows={2} placeholder="Final directive appended after history..." value={settings.postHistoryInstructions || ''} onChange={(e) => setPatch({ postHistoryInstructions: e.target.value })} />
                            </div>
                        </div>

                        <div className="gc-card" style={{ borderColor: settings.enableSystemDirectives ? 'rgba(181, 51, 255, 0.55)' : 'rgba(181, 51, 255, 0.25)', background: 'rgba(181, 51, 255, 0.03)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <div className="gc-mono" style={{ fontSize: 11, fontWeight: 800, color: '#B533FF', letterSpacing: '0.08em' }}>
                                    &gt; SYSTEM_DIRECTIVE_OVERRIDES
                                </div>
                                <button
                                    type="button"
                                    className={`gc-toggle ${settings.enableSystemDirectives ? 'on' : ''}`}
                                    aria-pressed={Boolean(settings.enableSystemDirectives)}
                                    onClick={() => setPatch({ enableSystemDirectives: !settings.enableSystemDirectives })}
                                />
                            </div>
                            <div className="gc-mono" style={{ fontSize: 9.5, color: '#FF9A9A', padding: '6px 8px', borderRadius: 4, background: 'rgba(255, 51, 51, 0.09)', borderLeft: '2px solid #FF3333', lineHeight: 1.4 }}>
                                [!] WARNING: Custom directives can alter tone or break formatting. Disable and clear overrides if replies behave unexpectedly.
                            </div>
                            {settings.enableSystemDirectives && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                        {[
                                            { id: 'global', label: 'GLOBAL' },
                                            { id: 'chat', label: '1-ON-1 CHAT' },
                                            { id: 'group', label: 'GROUP CHAT' },
                                        ].map((dt) => (
                                            <button
                                                key={dt.id}
                                                type="button"
                                                className={`gc-btn ${activeDirectiveTab === dt.id ? '' : 'gc-btn-ghost'}`}
                                                style={{
                                                    fontSize: 9.5,
                                                    padding: '4px 9px',
                                                    borderColor: activeDirectiveTab === dt.id ? '#B533FF' : 'rgba(181, 51, 255, 0.3)',
                                                    color: activeDirectiveTab === dt.id ? '#E6B8FF' : 'rgba(181, 51, 255, 0.75)',
                                                    background: activeDirectiveTab === dt.id ? 'rgba(181, 51, 255, 0.18)' : 'transparent',
                                                }}
                                                onClick={() => setActiveDirectiveTab(dt.id)}
                                            >
                                                {dt.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div>
                                        <div className="gc-mono" style={{ fontSize: 9, fontWeight: 800, color: '#B533FF', marginBottom: 4, letterSpacing: '0.08em' }}>
                                            &gt; M.I.K.A._PRESETS
                                        </div>
                                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                            {(SYSTEM_DIRECTIVE_PRESETS[activeDirectiveTab] || []).map((preset) => (
                                                <button
                                                    key={preset.id}
                                                    type="button"
                                                    className="gc-btn gc-btn-ghost"
                                                    style={{ fontSize: 9, padding: '4px 7px', borderColor: 'rgba(181, 51, 255, 0.35)', color: '#D8A4FF' }}
                                                    onClick={() => {
                                                        setPatch({ systemDirectives: { ...systemDirectives, [activeDirectiveTab]: preset.text } });
                                                        onToast?.(`Loaded directive preset [${preset.label}]`);
                                                    }}
                                                >
                                                    {preset.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <textarea
                                        className="gc-textarea"
                                        rows={3}
                                        style={{ borderColor: 'rgba(181, 51, 255, 0.45)' }}
                                        value={systemDirectives[activeDirectiveTab] || ''}
                                        onChange={(e) => setPatch({ systemDirectives: { ...systemDirectives, [activeDirectiveTab]: e.target.value } })}
                                        placeholder={activeDirectiveTab === 'global'
                                            ? "e.g., 'Always refer to the user as Your Highness' or set a world rule..."
                                            : (activeDirectiveTab === 'chat'
                                                ? "e.g., 'Speak in Shakespearean English' or 'Act overly tsundere'..."
                                                : "e.g., 'Occasionally break the fourth wall' or 'Turn this into truth or dare'... ")}
                                    />
                                    <button
                                        type="button"
                                        className="gc-btn gc-btn-danger"
                                        style={{ fontSize: 9.5, width: '100%' }}
                                        onClick={() => {
                                            setPatch({ systemDirectives: { global: '', chat: '', group: '' } });
                                            onToast?.('System directives cleared.');
                                        }}
                                    >
                                        [ CLEAR_ALL_DIRECTIVES ]
                                    </button>
                                </div>
                            )}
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
                                    <ToggleRow label="Auto-Process Identity on Import" desc="After every import, offer the one-call identity extraction (core appearance, Soul Gem, M.E.O.W., wardrobe)." checked={settings.identityProcessAutoOffer !== false} onChange={(v) => setPatch({ identityProcessAutoOffer: v })} />
                                    <ToggleRow label="First-Person Auto-Memories" checked={settings.autoMemoryEnabled !== false} onChange={(v) => setPatch({ autoMemoryEnabled: v })} />
                                    <label className="gc-mono" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 9.5, color: 'var(--gc-text-dim)', padding: '6px 0' }}>
                                        <span>MEMORY RECALL MAX ENTRIES ({Math.min(3, Math.max(0, Number(settings.memoryRecallBudget ?? 1)))})</span>
                                        <input
                                            type="range"
                                            min="0"
                                            max="3"
                                            step="1"
                                            value={Math.min(3, Math.max(0, Number(settings.memoryRecallBudget ?? 1)))}
                                            onChange={(e) => setPatch({ memoryRecallBudget: Number(e.target.value), recallModelVersion: 2 })}
                                        />
                                        <span style={{ fontSize: 8.8 }}>Weighted top-match recall with 10-min cooldown &amp; similarity filter (1 = best single memory; 0 = off).</span>
                                    </label>
                                    <ToggleRow label="Lorebook Keyword Injection" checked={settings.lorebookEnabled !== false} onChange={(v) => setPatch({ lorebookEnabled: v })} />
                                    <ToggleRow label="Passive MOOD Badge" desc="Display-only mood indicator replacing SYNC. Never alters prompts." checked={settings.moodBadgeEnabled !== false} onChange={(v) => setPatch({ moodBadgeEnabled: v })} />
                                    <button
                                        type="button"
                                        className="gc-btn"
                                        style={{ marginTop: 8, width: '100%' }}
                                        onClick={async () => {
                                            if (typeof host.scanLaylaDuplicateMemories === 'function') {
                                                const scan = await host.scanLaylaDuplicateMemories();
                                                if (!scan?.ok) {
                                                    onToast?.('LTM scan unavailable on this host');
                                                    return;
                                                }
                                                if (scan.duplicateCount === 0) {
                                                    onToast?.(`Scanned ${scan.scanned} memories — 0 duplicates!`);
                                                    return;
                                                }
                                                const ok = typeof window !== 'undefined' ? window.confirm(`Found ${scan.duplicateCount} duplicate LTM memor${scan.duplicateCount === 1 ? 'y' : 'ies'} across ${scan.scanned} records. Purge duplicates (oldest kept)?`) : false;
                                                if (ok) await host.purgeLaylaDuplicateMemories?.(scan.duplicateIds);
                                            } else {
                                                host.soulPurgeDuplicates?.();
                                            }
                                        }}
                                    >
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
                                                        } else if (tuned.restored) {
                                                            onToast?.(`Restored saved setup for ${entry?.name || modelId}`);
                                                        }
                                                    }}
                                                />
                                            </div>
                                            <button type="button" className="gc-btn" title="Refresh Image Models" onClick={() => host.refreshLaylaImageModels?.()}>
                                                <RefreshIcon size={12} />
                                            </button>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                            <div className="gc-mono" style={{ flex: 1, fontSize: 9.5, color: 'var(--gc-primary)', padding: '3px 7px', borderRadius: 4, border: '1px solid rgba(var(--gc-primary-rgb), 0.28)', background: 'rgba(var(--gc-primary-rgb), 0.06)' }}>
                                                DETECTED: {rec.label}
                                            </div>
                                            <button
                                                type="button"
                                                className="gc-btn gc-btn-ghost"
                                                style={{ fontSize: 8.5, padding: '3px 7px', flexShrink: 0 }}
                                                title="Reset this model back to recommended style & token budget"
                                                onClick={() => {
                                                    const tuned = applyAutoEngineTuning(imgSettings, imgSettings.selectedModel || 'auto', selectedOpt?.name || '', { force: true });
                                                    setPatch({ imageSettings: tuned.imageSettings });
                                                    onToast?.(`Reset model to ${tuned.recommended.promptingStyle.toUpperCase()} // ${tuned.recommended.tokenBudget} tok`);
                                                }}
                                            >
                                                [RESET_MODEL]
                                            </button>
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
                                                const mapped = v === 'perchance'
                                                    ? PERCHANCE_MODEL_ID
                                                    : (v === 'openai'
                                                        ? 'openai-api'
                                                        : (imgSettings.lastPhoneImageModel || 'auto'));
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
                                                } else if (tuned.restored) {
                                                    onToast?.(`Restored saved setup for ${entry?.name || modelId}`);
                                                }
                                            }}
                                        />
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                            <div className="gc-mono" style={{ flex: 1, fontSize: 9.5, color: 'var(--gc-primary)', padding: '3px 7px', borderRadius: 4, border: '1px solid rgba(var(--gc-primary-rgb), 0.28)', background: 'rgba(var(--gc-primary-rgb), 0.06)' }}>
                                                DETECTED: {rec.label}
                                            </div>
                                            <button
                                                type="button"
                                                className="gc-btn gc-btn-ghost"
                                                style={{ fontSize: 8.5, padding: '3px 7px', flexShrink: 0 }}
                                                title="Reset this model back to recommended style & token budget"
                                                onClick={() => {
                                                    const tuned = applyAutoEngineTuning(imgSettings, imgSettings.selectedModel || 'auto', selectedOpt?.name || '', { force: true });
                                                    setPatch({ imageSettings: { ...tuned.imageSettings, backend: imgSettings.backend || 'auto' } });
                                                    onToast?.(`Reset model to ${tuned.recommended.promptingStyle.toUpperCase()} // ${tuned.recommended.tokenBudget} tok`);
                                                }}
                                            >
                                                [RESET_MODEL]
                                            </button>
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

                            {/* ─── > PROMPTING_STYLE (4 styles + Custom OOB Director) ─── */}
                            {(() => {
                                const styleColor = currentPromptStyle === PROMPTING_STYLES.CUSTOM
                                    ? '#FFB454'
                                    : (isOobProsePromptingStyle(currentPromptStyle) ? '#00FF41' : '#00E5FF');
                                const styleBadge = currentPromptStyle === PROMPTING_STYLES.HYBRID_PERCHANCE
                                    ? 'NL / DANBOORU HYBRID'
                                    : currentPromptStyle === PROMPTING_STYLES.CUSTOM
                                        ? 'CUSTOM OOB DIRECTOR'
                                        : currentPromptStyle === PROMPTING_STYLES.FLUX
                                            ? 'FLUX / NATURAL'
                                            : 'DANBOORU TAGS';
                                const activeModelObj = caps.hasLaylaRuntime
                                    ? (Array.isArray(laylaImageModels) ? laylaImageModels : []).find((m) => m.id === activeModelKey)
                                    : (Array.isArray(bridgeStatus?.imageModels) ? bridgeStatus.imageModels : []).find((m) => (typeof m === 'string' ? m : m?.id) === activeModelKey);
                                const activeModelName = typeof activeModelObj === 'string' ? activeModelObj : (activeModelObj?.name || '');
                                const activeModelClass = classifyImageModel(activeModelKey, activeModelName);
                                const isExtendedTier = !DEEP_PROMPT_TIERS.includes(activeDeepPrefs.budget);

                                return (
                                    <>
                                        <div style={{ marginTop: 4, paddingTop: 10, borderTop: '1px solid rgba(var(--gc-primary-rgb), 0.16)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                <span className="gc-mono" style={{ fontSize: 11, fontWeight: 800, color: styleColor }}>
                                                    &gt; PROMPTING_STYLE
                                                </span>
                                                <span className="gc-mono" style={{ fontSize: 8.5, fontWeight: 800, padding: '2px 6px', borderRadius: 4, color: styleColor, border: `1px solid ${styleColor}66`, background: `${styleColor}18` }}>
                                                    {styleBadge}
                                                </span>
                                            </div>
                                            <div className="gc-mono" style={{ fontSize: 9.2, color: 'var(--gc-text-dim)', lineHeight: 1.4 }}>
                                                Danbooru suits SD1.5/SDXL/Pony. FLUX outputs pure prose. Natural Language/Danbooru (Perchance default) combines front-loaded prose with unweighted tags.
                                            </div>
                                            <CyberDropdown
                                                value={currentPromptStyle}
                                                options={PROMPTING_STYLE_OPTIONS.map((o) => ({ value: o.id, label: `${o.label} [${o.badge}]` }))}
                                                onChange={(style) => {
                                                    setImg({ promptingStylePrefs: { ...(imgSettings.promptingStylePrefs || {}), [activeModelKey]: style } });
                                                    onToast?.(`Prompting style: ${style.toUpperCase()}`);
                                                }}
                                            />
                                            {currentPromptStyle === PROMPTING_STYLES.CUSTOM && (
                                                <div style={{ padding: 9, borderRadius: 6, border: '1px solid rgba(255, 180, 84, 0.45)', background: 'rgba(255, 180, 84, 0.06)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                    <div className="gc-mono" style={{ fontSize: 9.2, color: '#FFB4A2', padding: '6px 8px', borderRadius: 4, border: '1px solid rgba(255, 82, 82, 0.4)', background: 'rgba(255, 51, 51, 0.1)', lineHeight: 1.4 }}>
                                                        <strong style={{ color: '#FF5252' }}>WARNING // OOB OVERRIDE:</strong> Altering these instructions can break image prompting if traits or JSON rules are removed. Use <code style={{ color: '#00FF41' }}>{'{{TAGS}}'}</code> where Danbooru tags should inject.
                                                    </div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                                        <span className="gc-mono" style={{ fontSize: 9.5, fontWeight: 800, color: '#FFB454' }}>&gt; CUSTOM_OOB_DIRECTOR_INSTRUCTIONS</span>
                                                        <button
                                                            type="button"
                                                            className="gc-btn gc-btn-ghost"
                                                            style={{ fontSize: 9, padding: '2px 7px', color: '#00E5FF', borderColor: 'rgba(0,229,255,0.4)' }}
                                                            onClick={() => {
                                                                setImg({ customOobPromptInstructions: DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS });
                                                                onToast?.('Restored default OOB Director template.');
                                                            }}
                                                        >
                                                            ↺ RESTORE EXAMPLE
                                                        </button>
                                                    </div>
                                                    <textarea
                                                        className="gc-textarea"
                                                        rows={6}
                                                        style={{ borderColor: 'rgba(255, 180, 84, 0.4)', fontSize: 10 }}
                                                        value={imgSettings.customOobPromptInstructions || DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS}
                                                        onChange={(e) => setImg({ customOobPromptInstructions: e.target.value })}
                                                        placeholder={DEFAULT_CUSTOM_OOB_PROMPT_INSTRUCTIONS}
                                                    />
                                                </div>
                                            )}
                                            <div className="gc-mono" style={{ fontSize: 9.2, padding: '6px 8px', borderRadius: 4, border: `1px solid ${isOobProsePromptingStyle(currentPromptStyle) ? 'rgba(0,255,65,0.32)' : 'rgba(var(--gc-primary-rgb),0.18)'}`, background: isOobProsePromptingStyle(currentPromptStyle) ? 'rgba(0,255,65,0.05)' : 'rgba(0,0,0,0.2)', color: isOobProsePromptingStyle(currentPromptStyle) ? '#B9FFD0' : 'var(--gc-text-dim)' }}>
                                                {isOobProsePromptingStyle(currentPromptStyle)
                                                    ? '> OOB_DIRECTOR // FLUX_CONVERTER [ACTIVE]'
                                                    : '> OOB_DIRECTOR // FLUX_CONVERTER [STANDBY]'}
                                            </div>
                                        </div>

                                        {/* ─── > DEEP_PROMPT_ENCODER (per-model parity with denImageEngine.js) ─── */}
                                        <div style={{ marginTop: 4, paddingTop: 10, borderTop: '1px solid rgba(var(--gc-primary-rgb), 0.16)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            {activeModelKey !== 'auto' && activeModelClass === 'long_encoder' && (
                                                <div className="gc-mono" style={{ fontSize: 9.2, color: '#00FF41', padding: '5px 8px', borderRadius: 4, border: '1px solid rgba(0,255,65,0.3)', background: 'rgba(0,255,65,0.05)' }}>
                                                    &gt; T5_CLASS_ENCODER DETECTED // EXTENDED PROMPT BUDGET AVAILABLE
                                                </div>
                                            )}
                                            {activeModelKey !== 'auto' && activeModelClass === 'step_distilled' && (
                                                <div className="gc-mono" style={{ fontSize: 9.2, color: '#FFC107', padding: '5px 8px', borderRadius: 4, border: '1px solid rgba(255,193,7,0.35)', background: 'rgba(255,193,7,0.06)' }}>
                                                    &gt; CLIP_77 // STEP-DISTILLED LINEAGE — TURBO ≠ BIGGER ENCODER
                                                </div>
                                            )}
                                            <ToggleRow
                                                label="> DEEP_PROMPT_ENCODER"
                                                desc="Extended text-encoder budget (T5/Gemma/Llama). Remembered per model — leave OFF for CLIP-77 models."
                                                checked={activeDeepPrefs.enabled}
                                                onChange={(nextEnabled) => {
                                                    updateDeepPrefs({ enabled: nextEnabled });
                                                    if (nextEnabled && activeModelClass !== 'long_encoder') {
                                                        onToast?.('Heads up: CLIP-77 models truncate past 77 tokens.');
                                                    }
                                                }}
                                            />
                                            {activeDeepPrefs.enabled && activeModelClass !== 'long_encoder' && (
                                                <div className="gc-mono" style={{ fontSize: 9.2, color: '#FFC107', padding: '4px 7px', borderRadius: 4, border: '1px solid rgba(255,193,7,0.3)', background: 'rgba(255,193,7,0.06)' }}>
                                                    [!] CLIP-77 model may silently truncate tokens past 77!
                                                </div>
                                            )}
                                            {activeDeepPrefs.enabled && (
                                                <div style={{ padding: 9, borderRadius: 6, background: 'rgba(0, 229, 255, 0.03)', border: '1px solid rgba(0, 229, 255, 0.2)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                                                    <div className="gc-mono" style={{ fontSize: 9.2, color: '#00E5FF' }}>
                                                        {`> ALLOC (${activeDeepPrefs.alloc ? 'CUSTOM' : 'DYNAMIC'} · ${activeDeepPrefs.sceneMode.toUpperCase()}): prefix ${activeBudgets.prefix} · core ${activeBudgets.core} · outfit ${activeBudgets.outfit} · pose ${activeBudgets.pose} · env ${activeBudgets.env} · scene ${activeBudgets.deep}`}
                                                    </div>
                                                    <div className="gc-micro-label">&gt; TOKEN_BUDGET</div>
                                                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                                        {DEEP_PROMPT_TIERS.map((tier) => (
                                                            <button
                                                                key={tier}
                                                                type="button"
                                                                className={`gc-btn ${activeDeepPrefs.budget === tier ? '' : 'gc-btn-ghost'}`}
                                                                style={{ fontSize: 9.5, padding: '4px 9px' }}
                                                                onClick={() => updateDeepPrefs({ budget: tier })}
                                                            >
                                                                {tier}
                                                            </button>
                                                        ))}
                                                        <button
                                                            type="button"
                                                            className={`gc-btn ${isExtendedTier ? '' : 'gc-btn-ghost'}`}
                                                            style={{ fontSize: 9.5, padding: '4px 9px' }}
                                                            title="Extended encoder tiers — tap again to cycle 1024 ⇄ 2048"
                                                            onClick={() => updateDeepPrefs({ budget: activeDeepPrefs.budget === 1024 ? 2048 : 1024 })}
                                                        >
                                                            {activeDeepPrefs.budget === 2048 ? '2048' : '1024'}
                                                        </button>
                                                    </div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <span className="gc-micro-label">&gt; DIRECTOR_STYLE</span>
                                                        <button
                                                            type="button"
                                                            className="gc-btn gc-btn-ghost"
                                                            style={{ fontSize: 9.5, padding: '1px 7px', borderRadius: 999 }}
                                                            title="Open Allocation Field Manual"
                                                            onClick={() => setShowAllocManual(true)}
                                                        >
                                                            ?
                                                        </button>
                                                    </div>
                                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
                                                        {Object.entries(ALLOC_PRESETS).map(([id, preset]) => (
                                                            <button
                                                                key={id}
                                                                type="button"
                                                                title={preset.desc}
                                                                className={`gc-btn ${activeDeepPrefs.style === id && !activeDeepPrefs.alloc ? '' : 'gc-btn-ghost'}`}
                                                                style={{ fontSize: 8.5, padding: '4px 3px' }}
                                                                onClick={() => updateDeepPrefs({ style: id, alloc: null })}
                                                            >
                                                                {preset.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <div className="gc-mono" style={{ fontSize: 9, color: 'var(--gc-text-dim)' }}>
                                                        {`> LIVE EST: prefix ${Math.min(imagePrefixTagList.length, activeBudgets.prefix)}/${activeBudgets.prefix} tags ≈ ${estimatePromptTokens(imagePrefixTagList.slice(0, activeBudgets.prefix))} tokens · tier ${activeBudgets.tier}`}
                                                    </div>
                                                    <div style={{ borderTop: '1px dashed rgba(0,229,255,0.22)', paddingTop: 6 }}>
                                                        <button
                                                            type="button"
                                                            className="gc-mono"
                                                            style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', fontSize: 10, fontWeight: 800, color: activeDeepPrefs.alloc ? '#FFD700' : '#00E5FF' }}
                                                            onClick={() => setIsDeepAllocOpen((p) => !p)}
                                                        >
                                                            <span>&gt; ADVANCED_ALLOCATION {activeDeepPrefs.alloc ? '// CUSTOM' : '// DYNAMIC'}</span>
                                                            <span>{isDeepAllocOpen ? '▼' : '▶'}</span>
                                                        </button>
                                                        {isDeepAllocOpen && (
                                                            <div style={{ marginTop: 7, display: 'flex', flexDirection: 'column', gap: 7 }}>
                                                                <div className="gc-micro-label">&gt; SCENE_ENRICHMENT:</div>
                                                                <div style={{ display: 'flex', gap: 5 }}>
                                                                    {SCENE_ENRICHMENT_MODES.map((mode) => (
                                                                        <button
                                                                            key={mode}
                                                                            type="button"
                                                                            className={`gc-btn ${activeDeepPrefs.sceneMode === mode ? '' : 'gc-btn-ghost'}`}
                                                                            style={{ fontSize: 9, padding: '3px 9px', flex: 1 }}
                                                                            onClick={() => updateDeepPrefs({ sceneMode: mode })}
                                                                        >
                                                                            {mode.toUpperCase()}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                                <div className="gc-mono" style={{ fontSize: 9.2, color: activeDeepPrefs.alloc ? '#FFD700' : '#00E5FF' }}>
                                                                    {`> ALLOCATION_BUDGET: ${activeBudgetSpent}/${activeBudgetTotal} · ${Math.max(0, activeBudgetTotal - activeBudgetSpent)} unspent`}
                                                                </div>
                                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px 10px' }}>
                                                                    {DEEP_MIXER_SECTIONS.map((k) => (
                                                                        <div key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                                                                            <span className="gc-mono" style={{ fontSize: 9.5, color: k === 'deep' ? '#FFD700' : (DEEP_ECONOMY_SECTIONS.includes(k) ? '#00E5FF' : 'var(--gc-text-dim)') }}>
                                                                                {k === 'deep' ? 'scene' : k}
                                                                            </span>
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                                                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '1px 6px', fontSize: 10 }} onClick={() => handleStepDeepAlloc(k, -1)}>−</button>
                                                                                <span className="gc-mono" style={{ minWidth: 20, textAlign: 'center', fontSize: 10, color: '#00E5FF' }}>{activeBudgets[k]}</span>
                                                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '1px 6px', fontSize: 10 }} onClick={() => handleStepDeepAlloc(k, 1)}>+</button>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    className="gc-btn gc-btn-ghost"
                                                                    style={{ fontSize: 9, width: '100%' }}
                                                                    onClick={() => updateDeepPrefs({ alloc: null, sceneMode: 'smart' })}
                                                                >
                                                                    [ RESTORE_DEFAULT_ALLOCATION ]
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* ─── > ADVANCED_IMAGE_PROMPTING (Prefix + Tag Scrubber + Neg) ─── */}
                                        <div style={{ marginTop: 4, padding: 10, borderRadius: 8, border: '1px solid rgba(0, 229, 255, 0.2)', background: 'rgba(0, 229, 255, 0.02)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                                <span className="gc-mono" style={{ fontSize: 10.5, fontWeight: 800, color: '#00E5FF' }}>&gt; ADVANCED_IMAGE_PROMPTING</span>
                                                <button
                                                    type="button"
                                                    className="gc-btn gc-btn-ghost"
                                                    style={{ fontSize: 8.5, padding: '2px 7px' }}
                                                    onClick={() => {
                                                        setImg({
                                                            imagePrefix: DEFAULT_IMAGE_PREFIX,
                                                            useLocalDreamPrefix: false,
                                                            bannedTags: [...DEFAULT_BANNED_TAGS],
                                                        });
                                                        onToast?.('Image prompt settings restored.');
                                                    }}
                                                >
                                                    [RESTORE_DEFAULTS]
                                                </button>
                                            </div>
                                            <ToggleRow
                                                label="> LOCAL_DREAM_PREFIX"
                                                desc="Use host/native prefix instead of ours. Prefix tags switch to SCRUBBER_MODE."
                                                checked={Boolean(imgSettings.useLocalDreamPrefix)}
                                                onChange={(v) => setImg({ useLocalDreamPrefix: v })}
                                            />
                                            <div style={{ opacity: imgSettings.useLocalDreamPrefix ? 0.55 : 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                                                <div className="gc-micro-label">&gt; GLOBAL_POSITIVE_PREFIX</div>
                                                {imgSettings.useLocalDreamPrefix ? (
                                                    <div className="gc-mono" style={{ fontSize: 9, color: '#FFB000' }}>
                                                        {'// SCRUBBER_MODE: matching authored tags are purged instead of prepended.'}
                                                    </div>
                                                ) : (
                                                    <div className="gc-mono" style={{ fontSize: 9, color: activeDeepPrefs.enabled ? '#00E5FF' : '#FF8A8A' }}>
                                                        {activeDeepPrefs.enabled
                                                            ? `// DEEP_ENCODER ACTIVE: prefix budget ${activeBudgets.prefix} tags (~${estimatePromptTokens(imagePrefixTagList.slice(0, activeBudgets.prefix))} est. tokens).`
                                                            : '[!] Keep under 10 tags on CLIP-77. Enable Deep Prompt Encoder to wake DORMANT tags.'}
                                                    </div>
                                                )}
                                                <TagAutocompleteField
                                                    multiline
                                                    rows={2}
                                                    disabled={Boolean(imgSettings.useLocalDreamPrefix)}
                                                    value={imgSettings.imagePrefix ?? DEFAULT_IMAGE_PREFIX}
                                                    onChange={(e) => setImg({ imagePrefix: e.target.value })}
                                                    placeholder="masterpiece, best quality, ultra-detailed"
                                                    {...tagFieldProps}
                                                />
                                                {imagePrefixTagList.length > 0 && (
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                                        {imagePrefixTagList.map((tag, i) => {
                                                            const active = i < (activeDeepPrefs.enabled ? activeBudgets.prefix : 10);
                                                            const deepOnly = i >= 10;
                                                            return (
                                                                <span
                                                                    key={`${tag}-${i}`}
                                                                    className="gc-mono"
                                                                    style={{
                                                                        fontSize: 9,
                                                                        padding: '2px 6px',
                                                                        borderRadius: 4,
                                                                        border: `1px solid ${active ? 'rgba(0,229,255,0.4)' : 'rgba(255,51,51,0.5)'}`,
                                                                        color: active ? '#00E5FF' : '#FF6B6B',
                                                                        background: active ? 'rgba(0,229,255,0.06)' : 'rgba(255,51,51,0.06)',
                                                                    }}
                                                                >
                                                                    {tag}{deepOnly ? (activeDeepPrefs.enabled ? ' [DEEP]' : ' [DORMANT]') : ''}
                                                                </span>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Tag Scrubber */}
                                            <div style={{ borderTop: '1px solid rgba(255, 16, 122, 0.2)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: '#FF107A' }}>&gt; IMAGE_TAG_SCRUBBER</div>
                                                <div className="gc-mono" style={{ fontSize: 9, color: 'var(--gc-text-dim)', lineHeight: 1.4 }}>
                                                    Shreds matching tags from AI output before rendering. System anchors (cyan: phone/smartphone/1girl/1boy) prevent fused phones &amp; gender-bend drift.
                                                </div>
                                                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                                    {Object.entries(TAG_SCRUBBER_PRESETS).map(([presetKey, presetTags]) => (
                                                        <button
                                                            key={presetKey}
                                                            type="button"
                                                            className="gc-btn gc-btn-ghost"
                                                            style={{ fontSize: 8.5, padding: '3px 6px', borderColor: 'rgba(255,16,122,0.4)', color: '#FF70AD' }}
                                                            onClick={() => {
                                                                setImg({ bannedTags: Array.from(new Set([...bannedTagsList, ...presetTags])) });
                                                                onToast?.(`Added preset + ${presetKey}`);
                                                            }}
                                                        >
                                                            + {presetKey}
                                                        </button>
                                                    ))}
                                                    <button
                                                        type="button"
                                                        className="gc-btn gc-btn-ghost"
                                                        style={{ fontSize: 8.5, padding: '3px 6px', marginLeft: 'auto' }}
                                                        onClick={() => {
                                                            setImg({ bannedTags: [] });
                                                            onToast?.('Cleared scrubber tags.');
                                                        }}
                                                    >
                                                        [ CLEAR_ALL ]
                                                    </button>
                                                </div>
                                                {bannedTagsList.length > 0 && (
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                                        {[...bannedTagsList].sort((a, b) => {
                                                            const aSys = SYSTEM_SCRUBBER_TAGS.includes(a);
                                                            const bSys = SYSTEM_SCRUBBER_TAGS.includes(b);
                                                            return aSys === bSys ? 0 : (aSys ? -1 : 1);
                                                        }).map((tag) => {
                                                            const isSys = SYSTEM_SCRUBBER_TAGS.includes(tag);
                                                            return (
                                                                <button
                                                                    key={tag}
                                                                    type="button"
                                                                    className="gc-mono"
                                                                    title="Click to remove tag"
                                                                    onClick={() => removeBannedTag(tag)}
                                                                    style={{
                                                                        cursor: 'pointer',
                                                                        fontSize: 9.5,
                                                                        padding: '2px 7px',
                                                                        borderRadius: 4,
                                                                        color: isSys ? '#00E5FF' : '#FF70AD',
                                                                        border: `1px solid ${isSys ? 'rgba(0,229,255,0.4)' : 'rgba(255,16,122,0.4)'}`,
                                                                        background: isSys ? 'rgba(0,229,255,0.08)' : 'rgba(255,16,122,0.08)',
                                                                    }}
                                                                >
                                                                    {tag} ✕
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                                <div style={{ display: 'flex', gap: 5 }}>
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <TagAutocompleteField
                                                            value={bannedInput}
                                                            onChange={(e) => setBannedInput(e.target.value)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter' && bannedInput.trim()) {
                                                                    e.preventDefault();
                                                                    addBannedTags(bannedInput);
                                                                }
                                                            }}
                                                            placeholder="add_word_to_shred... (comma-separated)"
                                                            appendCommaOnSelect={false}
                                                            {...tagFieldProps}
                                                        />
                                                    </div>
                                                    <button type="button" className="gc-btn" disabled={!bannedInput.trim()} onClick={() => addBannedTags(bannedInput)}>+</button>
                                                </div>
                                            </div>

                                            <div className="gc-micro-label">&gt; NEGATIVE_PROMPT (GLOBAL · SENT TO LAYLA / BRIDGE / PERCHANCE)</div>
                                            <TagAutocompleteField
                                                multiline
                                                rows={2}
                                                value={imgSettings.negativePrompt || ''}
                                                onChange={(e) => setImg({ negativePrompt: e.target.value })}
                                                placeholder="Leave blank to use host/model default negative prompt..."
                                                {...tagFieldProps}
                                            />
                                        </div>

                                        {/* ─── > TAG_DATABASE_&_AUTOCOMPLETE ─── */}
                                        <div style={{ marginTop: 4, padding: 10, borderRadius: 8, border: '1px solid rgba(0, 229, 255, 0.25)', background: 'rgba(0, 229, 255, 0.03)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                <span className="gc-mono" style={{ fontSize: 10.2, fontWeight: 800, color: '#00E5FF' }}>&gt; TAG_DATABASE_&amp;_AUTOCOMPLETE</span>
                                                <span className="gc-mono" style={{ fontSize: 8.5, fontWeight: 800, padding: '2px 6px', borderRadius: 999, color: '#00FF41', border: '1px solid rgba(0,255,65,0.4)', background: 'rgba(0,255,65,0.08)' }}>
                                                    {`● BUILT-IN · ${tagDbStats.totalTags.toLocaleString()} TAGS`}
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                                <span className="gc-mono" style={{ fontSize: 9.8, color: 'var(--gc-text-dim)' }}>Tag Separator Style</span>
                                                <div style={{ display: 'flex', gap: 4 }}>
                                                    <button type="button" className={`gc-btn ${!imgSettings.tagFormatUnderscores ? '' : 'gc-btn-ghost'}`} style={{ fontSize: 9, padding: '3px 8px' }} onClick={() => setImg({ tagFormatUnderscores: false })}>SPACES</button>
                                                    <button type="button" className={`gc-btn ${imgSettings.tagFormatUnderscores ? '' : 'gc-btn-ghost'}`} style={{ fontSize: 9, padding: '3px 8px' }} onClick={() => setImg({ tagFormatUnderscores: true })}>UNDERSCORES</button>
                                                </div>
                                            </div>
                                            <ToggleRow
                                                label="Use BREAK Chunks (Multi-Char Danbooru)"
                                                desc="Isolates Character A & Character B into separate CLIP chunks on 2-character photos to cut attribute bleed."
                                                checked={imgSettings.multiCharBreakChunks !== false}
                                                onChange={(v) => setImg({ multiCharBreakChunks: v })}
                                            />
                                            <ToggleRow
                                                label="Danbooru Tag Canonicalizer [EXPERIMENTAL]"
                                                desc="Safely snaps OOB Danbooru aliases/typos to canonical tags (auto-bypasses FLUX prose). Deduplicates automatically."
                                                checked={Boolean(imgSettings.danbooruTagCanonicalizer)}
                                                onChange={(v) => setImg({ danbooruTagCanonicalizer: v })}
                                            />
                                            {caps.hasLaylaRuntime && (
                                                <div style={{ borderTop: '1px dashed rgba(255,215,0,0.28)', paddingTop: 7, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                    <ToggleRow
                                                        label="Layla Tag Database Mini-App [EXPERIMENTAL]"
                                                        desc="Prioritizes your uploaded Layla CSV tags FIRST ahead of built-in tags with zero duplicates."
                                                        checked={Boolean(imgSettings.useLaylaTagDb)}
                                                        onChange={(v) => setImg({ useLaylaTagDb: v })}
                                                    />
                                                    {imgSettings.useLaylaTagDb && (
                                                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                                <CyberDropdown
                                                                    value={imgSettings.laylaTagDictionary || ''}
                                                                    options={[
                                                                        { value: '', label: laylaTagDicts.length > 0 ? 'Select uploaded CSV dictionary...' : 'No CSV dictionaries found in Layla' },
                                                                        ...laylaTagDicts.map((d) => ({ value: d, label: d })),
                                                                    ]}
                                                                    onChange={(v) => setImg({ laylaTagDictionary: v })}
                                                                />
                                                            </div>
                                                            <button
                                                                type="button"
                                                                className="gc-btn"
                                                                title="Refresh Layla Tag Dictionaries"
                                                                onClick={async () => {
                                                                    const list = await host.refreshLaylaTagDictionaries?.();
                                                                    if (Array.isArray(list)) {
                                                                        setLaylaTagDicts(list);
                                                                        onToast?.(`Found ${list.length} Layla tag dictionary(ies)`);
                                                                    }
                                                                }}
                                                            >
                                                                <RefreshIcon size={12} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                );
                            })()}

                            {(imgSettings.selectedModel === PERCHANCE_MODEL_ID || imgSettings.backend === 'perchance') && (() => {
                                const activePreset = getPerchanceStylePreset(imgSettings.perchanceStylePreset || 'drawn_anime');
                                const auth = resolveRelayAuthorization({
                                    relayConsent: imgSettings.perchanceRelayConsent || 'ask',
                                    relayNeverAskAgain: Boolean(imgSettings.perchanceRelayNeverAsk),
                                }, perchanceStatus?.relayAuthorized ? 'allowed' : null);
                                const isAuthorized = perchanceStatus?.relayAuthorized !== undefined
                                    ? Boolean(perchanceStatus.relayAuthorized)
                                    : auth.authorized;
                                const online = Boolean(perchanceStatus?.ready);
                                const stale = Boolean(perchanceStatus?.relayStale);
                                const wsUp = Boolean(perchanceStatus?.relayConnected);
                                const netErr = Boolean(perchanceStatus?.hasNetworkError);
                                const badgeLabel = !isAuthorized
                                    ? (auth.mode?.startsWith('declined') ? '⛔ RELAY DECLINED' : '🔐 CONSENT REQUIRED')
                                    : (netErr
                                        ? '⛔ NETWORK BLOCKED'
                                        : (online
                                            ? `● RELAY ONLINE${perchanceStatus?.pendingCount > 0 ? ` (${perchanceStatus.pendingCount})` : ''}`
                                            : (stale
                                                ? '⚠ STALE // RE-SYNC'
                                                : (wsUp ? '◌ WAITING FOR TAB' : '○ STANDBY / OPEN BROWSER'))));
                                const badgeColor = !isAuthorized || netErr || stale
                                    ? '#FF5577'
                                    : (online ? 'var(--gc-primary)' : '#FFB000');
                                const commitChannel = () => {
                                    const cleaned = String(channelDraft || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
                                    if (cleaned !== String(imgSettings.perchanceChannel || '')) {
                                        setImg({ perchanceChannel: cleaned });
                                    }
                                };
                                return (
                                    <div style={{ marginTop: 4, padding: 10, borderRadius: 8, border: '1px solid rgba(var(--gc-primary-rgb), 0.38)', background: 'rgba(var(--gc-primary-rgb), 0.04)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                            <span className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-primary)' }}>
                                                &gt; PERCHANCE_CLOUD_BRIDGE
                                            </span>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                                                {caps.hasLaylaRuntime && imgSettings.perchanceDismissedNetworkGuide && (
                                                    <button
                                                        type="button"
                                                        className="gc-btn gc-btn-ghost"
                                                        style={{ fontSize: 8.5, padding: '2px 6px', color: '#00E5FF', borderColor: 'rgba(0,229,255,0.4)' }}
                                                        onClick={() => setImg({ perchanceDismissedNetworkGuide: false })}
                                                    >
                                                        🔓 Layla Network Guide
                                                    </button>
                                                )}
                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 8.5, padding: '2px 6px' }} onClick={() => setShowDiffusionTroubleshoot(true)}>
                                                    [?] TROUBLESHOOT
                                                </button>
                                                <span className="gc-mono" style={{ fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 999, border: `1px solid ${badgeColor}`, color: badgeColor }}>
                                                    {badgeLabel}
                                                </span>
                                            </div>
                                        </div>

                                        {caps.hasLaylaRuntime && !imgSettings.perchanceDismissedNetworkGuide && (
                                            <div className="gc-mono" style={{ padding: 8, borderRadius: 6, border: '1px solid rgba(0,229,255,0.4)', background: 'rgba(0,229,255,0.08)', fontSize: 9.2, lineHeight: 1.45, color: 'rgba(255,255,255,0.88)' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 6 }}>
                                                    <strong style={{ color: '#00E5FF' }}>🔓 ONE-TIME LAYLA NETWORK SETUP</strong>
                                                    <button
                                                        type="button"
                                                        className="gc-btn gc-btn-ghost"
                                                        style={{ fontSize: 8.5, padding: '2px 6px', color: '#00FF41', borderColor: 'rgba(0,255,65,0.45)' }}
                                                        onClick={() => setImg({ perchanceDismissedNetworkGuide: true })}
                                                    >
                                                        ✓ Got It
                                                    </button>
                                                </div>
                                                Add <code style={{ color: '#00FF41' }}>*</code> (or <code style={{ color: '#00FF41' }}>broker.emqx.io</code> &amp; <code style={{ color: '#00FF41' }}>broker.hivemq.com</code>) under Layla <b>Settings ▸ Mini-app Settings ▸ Allowed URLs</b>. Whitelist both brokers in AdGuard/Pi-hole/NextDNS if active.
                                            </div>
                                        )}

                                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                            <input
                                                className="gc-input"
                                                style={{ flex: '1 1 140px' }}
                                                placeholder="gs-mika-xxxxxx (Enter or SAVE)"
                                                value={channelDraft}
                                                onChange={(e) => setChannelDraft(e.target.value)}
                                                onBlur={commitChannel}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        commitChannel();
                                                        onToast?.('Perchance channel saved.');
                                                    }
                                                }}
                                            />
                                            <button type="button" className="gc-btn gc-btn-secondary" onClick={() => { commitChannel(); onToast?.('Perchance channel saved.'); }}>SAVE</button>
                                            <button type="button" className="gc-btn" onClick={() => host.perchanceAction?.('randomizeChannel')}>⟳ RND</button>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.2 }} onClick={() => host.perchanceAction?.('copyId')}>📋 COPY ID</button>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.2 }} onClick={() => host.perchanceAction?.('copyLink')}>📋 COPY LINK</button>
                                            <button type="button" className="gc-btn" style={{ fontSize: 9.2 }} onClick={() => host.perchanceAction?.('openBrowser')}>↗ OPEN TAB</button>
                                        </div>
                                        <div style={{ display: 'flex', gap: 5 }}>
                                            <input className="gc-input" style={{ flex: 1 }} placeholder="Perchance slug (default: gachaswipe-bridge)" value={imgSettings.perchanceSlug || DEFAULT_PERCHANCE_SLUG} onChange={(e) => setImg({ perchanceSlug: e.target.value })} />
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9 }} onClick={() => setImg({ perchanceSlug: DEFAULT_PERCHANCE_SLUG })}>Default</button>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: caps.hasLaylaRuntime ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)', gap: 5 }}>
                                            <button type="button" className="gc-btn" onClick={() => {
                                                if (!isAuthorized && !(online || wsUp)) {
                                                    setRelayConsentNeverAsk(Boolean(imgSettings.perchanceRelayNeverAsk));
                                                    setShowRelayConsentModal(true);
                                                    return;
                                                }
                                                host.perchanceAction?.(online || wsUp ? 'disconnect' : 'connect');
                                            }}>
                                                {online || wsUp ? 'STOP' : 'CONNECT'}
                                            </button>
                                            <button type="button" className="gc-btn gc-btn-secondary" onClick={() => {
                                                if (!isAuthorized) {
                                                    setRelayConsentNeverAsk(Boolean(imgSettings.perchanceRelayNeverAsk));
                                                    setShowRelayConsentModal(true);
                                                    return;
                                                }
                                                host.perchanceAction?.('ping');
                                            }}>⚡ PING</button>
                                            {caps.hasLaylaRuntime && (
                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.2 }} onClick={() => {
                                                    if (!isAuthorized) {
                                                        setRelayConsentNeverAsk(Boolean(imgSettings.perchanceRelayNeverAsk));
                                                        setShowRelayConsentModal(true);
                                                        return;
                                                    }
                                                    host.perchanceAction?.('openMonitor');
                                                }}>🌐 MONITOR</button>
                                            )}
                                            <button type="button" className="gc-btn gc-btn-ghost" onClick={() => host.perchanceAction?.('testSfw')}>TEST</button>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.2, borderColor: 'rgba(255,16,122,0.45)', color: '#FF70AD' }} onClick={() => {
                                                setRelayConsentNeverAsk(Boolean(imgSettings.perchanceRelayNeverAsk));
                                                setShowRelayConsentModal(true);
                                            }}>🛡️ RELAY CONSENT</button>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.2 }} onClick={() => setShowPerchanceGuide((v) => !v)}>
                                                {showPerchanceGuide ? '▼ HIDE SETUP CODE' : '📋 SETUP CODE'}
                                            </button>
                                        </div>
                                        {showPerchanceGuide && (
                                            <div className="gc-mono" style={{ fontSize: 9.2, color: 'var(--gc-text-dim)', lineHeight: 1.5, padding: 8, borderRadius: 6, background: 'rgba(0,0,0,0.32)', border: '1px solid rgba(var(--gc-primary-rgb),0.2)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                <div>1. On <b style={{ color: 'var(--gc-primary)' }}>perchance.org/minimal#edit</b>, create a generator (slug above).</div>
                                                <div>2. Tap <b>COPY LISTS</b> → paste into left Lists panel.</div>
                                                <div>3. Tap <b>COPY HTML</b> → paste into bottom-right HTML panel &amp; Save.</div>
                                                <div>4. Tap <b>OPEN TAB</b>, hit <b>▶ START RELAY</b> (and <b>VERIFY 18+</b> once), then tap <b>PING</b>!</div>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.2 }} onClick={() => host.perchanceAction?.('copyLists')}>COPY LISTS</button>
                                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.2 }} onClick={() => host.perchanceAction?.('copyHtml')}>COPY HTML</button>
                                                </div>
                                            </div>
                                        )}
                                        <div className="gc-micro-label">STYLE PRESET ({activePreset.badge})</div>
                                        <CyberDropdown
                                            value={imgSettings.perchanceStylePreset || 'drawn_anime'}
                                            options={PERCHANCE_STYLE_PRESETS.map((p) => ({ value: p.id, label: `${p.icon || ''} [${p.badge}] ${p.name}`.trim() }))}
                                            onChange={(v) => setImg({ perchanceStylePreset: v })}
                                        />
                                        {activePreset.description && (
                                            <div className="gc-mono" style={{ fontSize: 9, color: 'var(--gc-text-dim)' }}>{activePreset.description}</div>
                                        )}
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
                                        <div className="gc-micro-label">PERCHANCE NEGATIVE PROMPT (MERGED WITH PRESET)</div>
                                        <TagAutocompleteField
                                            value={imgSettings.perchanceNegativePrompt || ''}
                                            onChange={(e) => setImg({ perchanceNegativePrompt: e.target.value })}
                                            placeholder="blurry, low quality, deformed, bad anatomy..."
                                            {...tagFieldProps}
                                        />
                                    </div>
                                );
                            })()}

                            {(imgSettings.selectedModel === 'openai-api' || imgSettings.backend === 'openai') && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 10, borderRadius: 8, border: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                                    <div className="gc-micro-label">OPENAI IMAGE ENDPOINT</div>
                                    {caps.hasClineProfiles && (
                                        <CyberDropdown
                                            value={imgSettings.openaiImageSource || 'cline'}
                                            options={[
                                                { value: 'cline', label: 'Reuse Cline openai-compatible Key/URL' },
                                                { value: 'custom', label: 'Custom Endpoint URL Below' },
                                            ]}
                                            onChange={(v) => setImg({ openaiImageSource: v })}
                                        />
                                    )}
                                    <input className="gc-input" placeholder="https://api.openai.com/v1" value={imgSettings.openaiImageBaseUrl || ''} onChange={(e) => setImg({ openaiImageBaseUrl: e.target.value })} />
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                        <input className="gc-input" placeholder="gpt-image-1" value={imgSettings.openaiImageModel || 'gpt-image-1'} onChange={(e) => setImg({ openaiImageModel: e.target.value })} />
                                        <CyberDropdown value={imgSettings.openaiImageSize || '1024x1024'} options={['1024x1024', '1024x1536', '1536x1024', '512x512', '768x1024'].map((s) => ({ value: s, label: s }))} onChange={(v) => setImg({ openaiImageSize: v })} />
                                    </div>
                                </div>
                            )}

                            <div className="gc-micro-label" style={{ marginTop: 4 }}>PHOTO CONSENT MODE</div>
                            <CyberDropdown
                                value={imgSettings.consentMode || 'ask'}
                                options={[
                                    { value: 'ask', label: 'Ask First (Deferred Consent Bubble)' },
                                    { value: 'auto', label: 'Auto-Generate Immediately' },
                                    { value: 'manual', label: 'Manual Only (Request Button)' },
                                ]}
                                onChange={(v) => setImg({ consentMode: v })}
                            />
                            <ToggleRow label="Selfie Autonomy" desc="Allow characters to proactively decide to share a photo moment." checked={imgSettings.selfieAutonomy !== false} onChange={(v) => setImg({ selfieAutonomy: v })} />
                            <ToggleRow label="Reference Portrait (img2img)" desc="Attach character avatar as visual reference when supported." checked={Boolean(imgSettings.useReferencePortrait)} onChange={(v) => setImg({ useReferencePortrait: v })} />
                        </div>

                        {slotted.late_night && (
                            <>
                                <div className="gc-settings-section-title">&gt; ROM-05 // LATE_NIGHT_18+_ROM</div>
                                <div className="gc-card">
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 8 }}>
                                        {['SFW', 'TEASE', 'NUDE', 'EXTREME'].map((lbl, idx) => (
                                            <button key={lbl} type="button" className={`gc-btn ${Number(settings.explicitMode) === idx ? '' : 'gc-btn-ghost'}`} onClick={() => setPatch({ explicitMode: idx, imageSettings: { ...(settings.imageSettings || {}), explicitMode: idx } })}>
                                                {lbl}
                                            </button>
                                        ))}
                                    </div>
                                    <ToggleRow label="Dynamic Intensity Scaling" checked={settings.dynamicExplicit !== false} onChange={(v) => setPatch({ dynamicExplicit: v, imageSettings: { ...(settings.imageSettings || {}), dynamicExplicit: v } })} />
                                    <ToggleRow
                                        label="Explicit Anatomy Tags"
                                        desc="Contextually weave explicit anatomy tags (e.g. nipples, pussy) into nude/explicit Danbooru prompts."
                                        checked={settings.enableExplicitAnatomy !== false}
                                        onChange={(v) => setPatch({ enableExplicitAnatomy: v, imageSettings: { ...(settings.imageSettings || {}), enableExplicitAnatomy: v } })}
                                    />
                                    <ToggleRow label="Strict Image Censor" checked={Boolean(settings.strictImageCensor)} onChange={(v) => setPatch({ strictImageCensor: v })} />
                                </div>
                            </>
                        )}

                        {slotted.preset_engine && (
                            <>
                                <div className="gc-settings-section-title">&gt; ROM-06 // PRESET_ENGINE</div>
                                <div className="gc-card">
                                    <button type="button" className="gc-btn" style={{ width: '100%' }} onClick={() => presetFileRef.current?.click()}>
                                        <UploadIcon size={12} /> IMPORT .JSON / .RISUP / .RISUM / .CHARX
                                    </button>
                                    <input ref={presetFileRef} type="file" accept=".json,.risup,.risum,.charx" style={{ display: 'none' }} onChange={handlePresetImport} />
                                    {(() => {
                                        const saved = Array.isArray(settings.savedPresets) && settings.savedPresets.length > 0
                                            ? settings.savedPresets
                                            : presetList;
                                        if (saved.length === 0) return null;
                                        return (
                                            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
                                                {saved.map((p) => {
                                                    const active = settings.activePresetRecordId === p.id;
                                                    return (
                                                        <div key={p.id} style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                                            <button
                                                                type="button"
                                                                className={`gc-btn ${active ? '' : 'gc-btn-ghost'}`}
                                                                style={{ flex: 1, justifyContent: 'space-between', fontSize: 10 }}
                                                                onClick={() => setPatch({ activePresetRecordId: active ? '' : p.id })}
                                                            >
                                                                <span>{active ? '● ' : '○ '}{p.name}</span>
                                                                <span style={{ opacity: 0.6 }}>{p.injectionPosition || 'tail'}</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="gc-btn gc-btn-danger"
                                                                style={{ padding: '4px 7px' }}
                                                                onClick={() => {
                                                                    const next = saved.filter((x) => x.id !== p.id);
                                                                    setPresetList((prev) => prev.filter((x) => x.id !== p.id));
                                                                    setPatch({
                                                                        savedPresets: next,
                                                                        activePresetRecordId: active ? '' : settings.activePresetRecordId,
                                                                    });
                                                                }}
                                                            >
                                                                <TrashIcon size={11} />
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </div>
                            </>
                        )}
                        {onOpenGuide && (
                            <>
                                <div className="gc-settings-section-title">&gt; GETTING_STARTED_&_CHANGELOG</div>
                                <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-text-dim)' }}>
                                        Replay M.I.K.A. Proxy&apos;s onboarding walkthrough or read the latest patch notes.
                                    </div>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={() => onOpenGuide('guide')}>
                                            OPEN GETTING STARTED &amp; CHANGELOG
                                        </button>
                                    </div>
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
                    const smartRoutes = [
                        ...endpoints.tailscale.map((ep, i) => ({ type: 'tailscale', host: ep.host, port: ep.port || serverPort, url: ep.url, priority: 15 + i })),
                        ...endpoints.lan.map((ep, i) => ({ type: 'lan', host: ep.host, port: ep.port || serverPort, url: ep.url, priority: 20 + i })),
                        { type: 'localhost', host: '127.0.0.1', port: serverPort, url: `ws://127.0.0.1:${serverPort}`, priority: 10 },
                    ];
                    const smartQr = serverCode
                        ? buildSmartPairingUri({
                            hubId: `hub_${serverPort}`,
                            hubName: 'MIKA Den Hub',
                            code: serverCode,
                            routes: smartRoutes,
                            mqttChannel: settings.imageSettings?.perchanceChannel || '',
                            overrideMode: qrRouteMode === 'lan' ? 'lan' : (qrRouteMode === 'tailscale' ? 'tailscale' : 'auto'),
                        })
                        : null;
                    const pairingUri = smartQr?.uri || (primaryEp && serverCode
                        ? buildPairingUri({ host: primaryEp.host, port: primaryEp.port || serverPort, code: serverCode, altHosts: endpoints.all.map((e) => e.host).filter((h) => h && h !== primaryEp?.host), name: 'VS Code Den' })
                        : '');
                    const offload = settings.computeOffload || { mode: 'smart', lanes: { llm: 'auto', oob: 'auto', image: 'auto', tts: 'auto' } };
                    const savedConns = Array.isArray(settings.bridgeConnections) ? settings.bridgeConnections : [];
                    const statusLabel = bridgeStatus?.connected
                        ? `● CONNECTED${bridgeStatus?.hostName ? ` (${bridgeStatus.hostName})` : (bridgeStatus?.deviceName ? ` (${bridgeStatus.deviceName})` : '')}`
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
                                            <QrIcon size={14} /> SCAN DEN / WEB QR CODE
                                        </button>
                                        <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', textAlign: 'center', lineHeight: 1.4 }}>
                                            Scan the QR code in VS Code Den or GachaSwipe.com → BRIDGE to auto-fill Host, Port &amp; Pairing Code.
                                        </div>
                                        <input className="gc-input" placeholder="Den IP (100.x / 192.168.x) or mqtt-bridge (GachaSwipe.com)" value={settings.bridgeSettings?.host || ''} onChange={(e) => setBridge({ host: e.target.value, routeType: e.target.value.trim().toLowerCase() === 'mqtt-bridge' ? 'mqtt_wss' : (settings.bridgeSettings?.routeType === 'mqtt_wss' ? 'lan' : settings.bridgeSettings?.routeType) })} />
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 6 }}>
                                            <input className="gc-input" type="number" placeholder="Port" value={settings.bridgeSettings?.port || 8794} onChange={(e) => setBridge({ port: Number(e.target.value) })} />
                                            <input className="gc-input" placeholder="DEN-XXXX-XXXX" value={settings.bridgeSettings?.pairingCode || ''} onChange={(e) => setBridge({ pairingCode: e.target.value.toUpperCase() })} />
                                        </div>
                                        <ToggleRow label={runtimePlatform?.isLaylaPc ? 'Expose PC GPU (Image Gen)' : 'Expose Phone GPU (Image Gen)'} checked={settings.bridgeSettings?.exposeGpu !== false} onChange={(v) => setBridge({ exposeGpu: v })} />
                                        <ToggleRow label={runtimePlatform?.isLaylaPc ? 'Expose PC Local LLM' : 'Expose Phone Local LLM'} checked={settings.bridgeSettings?.exposeLlm !== false} onChange={(v) => setBridge({ exposeLlm: v })} />
                                        <ToggleRow
                                            label="Auto-Connect & Reconnect Bridge"
                                            desc="Automatically connects on launch and silently reconnects to VS Code Den or GachaSwipe.com."
                                            checked={settings.bridgeSettings?.autoConnect !== false}
                                            onChange={(v) => setBridge({ autoConnect: v })}
                                        />
                                        <ToggleRow
                                            label="Full Auto-Sync (Hub ⇄ Phone)"
                                            desc="Auto-syncs chats, groups, images, memories, journals & soul files on connect. Additive merge — never overwrites or deletes."
                                            checked={settings.bridgeSettings?.autoSync !== false}
                                            onChange={(v) => setBridge({ autoSync: v })}
                                        />
                                        {(bridgeStatus?.syncing || bridgeStatus?.lastSyncSummary) && (
                                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', padding: '5px 8px', borderRadius: 4, border: '1px solid rgba(var(--gc-primary-rgb), 0.28)', background: 'rgba(var(--gc-primary-rgb), 0.06)' }}>
                                                {bridgeStatus?.syncing ? `● SYNCING WITH ${String(bridgeStatus?.hostName || 'HUB').toUpperCase()}...` : `LAST SYNC: ${bridgeStatus.lastSyncSummary}`}
                                            </div>
                                        )}
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={() => host.bridgeAction?.(bridgeStatus?.connected ? 'disconnect' : 'connect')}>
                                                <BridgeBoltIcon size={12} /> {bridgeStatus?.connected ? 'DISCONNECT' : 'CONNECT'}
                                            </button>
                                            <button type="button" className="gc-btn gc-btn-secondary" disabled={!bridgeStatus?.connected || Boolean(bridgeStatus?.syncing)} onClick={() => host.bridgeAction?.('syncNow')}>
                                                SYNC NOW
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
                                        <ToggleRow
                                            label="Full Auto-Sync on Connect"
                                            desc="Automatically merges chats, groups, images, memories, journals & soul files whenever phone connects. Never overwrites or deletes."
                                            checked={settings.bridgeSettings?.autoSync !== false}
                                            onChange={(v) => setBridge({ autoSync: v })}
                                        />
                                        {(bridgeStatus?.syncing || bridgeStatus?.lastSyncSummary) && (
                                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', padding: '5px 8px', borderRadius: 4, border: '1px solid rgba(var(--gc-primary-rgb), 0.28)', background: 'rgba(var(--gc-primary-rgb), 0.06)' }}>
                                                {bridgeStatus?.syncing ? '● SYNCING WITH PHONE...' : `LAST SYNC: ${bridgeStatus.lastSyncSummary}`}
                                            </div>
                                        )}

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
                                                <div>1. On GachaChat or GachaSwipe, open Settings → BRIDGE / SYNC &amp; BRIDGE.</div>
                                                <div>2. Tap SCAN QR (or enter Host, Port {serverPort}, and Code above).</div>
                                                <div>3. If Layla blocks the socket, add the IP (or *) in Layla Settings → Mini-app Settings → Allowed URLs.</div>
                                                <div>4. On Linux/ufw with Tailscale: allow port {serverPort}/tcp on tailscale0.</div>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="gc-settings-section-title">&gt; COMPUTE_OFFLOAD // SMART_ROUTER</div>
                            <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', lineHeight: 1.4 }}>
                                    Choose where LLM, OOB Directors, Image Diffusion &amp; Voice run. SMART AUTO splits LLM and Image onto separate devices to protect KV-cache.
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                                    {[
                                        { id: 'local', label: 'THIS DEV' },
                                        { id: 'smart', label: 'SMART' },
                                        { id: 'offload', label: 'OFFLOAD' },
                                        { id: 'cloud', label: 'CLOUD' },
                                    ].map((m) => (
                                        <button
                                            key={m.id}
                                            type="button"
                                            className={`gc-btn ${(offload.mode || 'smart') === m.id ? '' : 'gc-btn-ghost'}`}
                                            style={{ fontSize: 9.5, padding: '6px 4px' }}
                                            onClick={() => setPatch({ computeOffload: { ...offload, mode: m.id } })}
                                        >
                                            {m.label}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    className="gc-btn gc-btn-ghost"
                                    style={{ fontSize: 9, padding: '3px 8px' }}
                                    onClick={() => setShowOffloadLanes((v) => !v)}
                                >
                                    {showOffloadLanes ? '▼ HIDE PER-LANE OVERRIDES' : '▶ PER-LANE OVERRIDES (LLM / OOB / IMAGE / TTS)'}
                                </button>
                                {showOffloadLanes && (
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                        {['llm', 'oob', 'image', 'tts'].map((lane) => (
                                            <label key={lane} className="gc-mono" style={{ fontSize: 9, color: 'var(--gc-text-dim)' }}>
                                                {lane.toUpperCase()}
                                                <CyberDropdown
                                                    value={offload.lanes?.[lane] || 'auto'}
                                                    options={[
                                                        { value: 'auto', label: 'Smart Auto' },
                                                        { value: 'local', label: 'This Device' },
                                                        { value: 'cloud', label: lane === 'image' ? 'Perchance / Cloud' : 'Cloud API' },
                                                    ]}
                                                    onChange={(val) => setPatch({
                                                        computeOffload: {
                                                            ...offload,
                                                            lanes: { ...(offload.lanes || {}), [lane]: val },
                                                        },
                                                    })}
                                                />
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {caps.hasBridgeClient && (
                                <>
                                    <div className="gc-settings-section-title">&gt; SAVED_HUB_CONNECTIONS ({savedConns.length})</div>
                                    <div className="gc-card" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                                        <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                                            Connections auto-save whenever you link — rename or delete anytime.
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 5 }}>
                                            <input className="gc-input" placeholder="Name (e.g. PC RTX)" value={newConnName} onChange={(e) => setNewConnName(e.target.value)} />
                                            <input className="gc-input" placeholder="IP / wss://host" value={newConnHost} onChange={(e) => setNewConnHost(e.target.value)} />
                                            <button
                                                type="button"
                                                className="gc-btn"
                                                disabled={!newConnHost.trim()}
                                                onClick={() => {
                                                    const h = newConnHost.trim();
                                                    const next = upsertBridgeConnection(savedConns, {
                                                        id: `hub_${Date.now().toString(36)}`,
                                                        name: newConnName.trim() || h,
                                                        pairingCode: settings.bridgeSettings?.pairingCode || '',
                                                        routes: [{ type: classifyRouteType(h), host: h, port: settings.bridgeSettings?.port || 8794 }],
                                                    });
                                                    setPatch({ bridgeConnections: next });
                                                    setNewConnHost('');
                                                    setNewConnName('');
                                                    onToast?.('Saved hub connection!');
                                                }}
                                            >
                                                + ADD
                                            </button>
                                        </div>
                                        {savedConns.map((conn) => (
                                            <div key={conn.id} style={{ padding: 7, borderRadius: 6, border: '1px solid rgba(var(--gc-primary-rgb),0.22)', background: 'rgba(0,0,0,0.28)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                                                {renamingConnId === conn.id ? (
                                                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                                                        <input
                                                            className="gc-input"
                                                            style={{ flex: 1, fontSize: 10, padding: '3px 6px' }}
                                                            value={renameConnDraft}
                                                            onChange={(e) => setRenameConnDraft(e.target.value)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter' && renameConnDraft.trim()) {
                                                                    setPatch({ bridgeConnections: renameBridgeConnection(savedConns, conn.id, renameConnDraft) });
                                                                    setRenamingConnId('');
                                                                } else if (e.key === 'Escape') {
                                                                    setRenamingConnId('');
                                                                }
                                                            }}
                                                            placeholder="Connection name"
                                                            autoFocus
                                                        />
                                                        <button
                                                            type="button"
                                                            className="gc-btn"
                                                            style={{ fontSize: 8.5, padding: '2px 6px' }}
                                                            onClick={() => {
                                                                if (!renameConnDraft.trim()) return;
                                                                setPatch({ bridgeConnections: renameBridgeConnection(savedConns, conn.id, renameConnDraft) });
                                                                setRenamingConnId('');
                                                            }}
                                                        >
                                                            SAVE
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="gc-btn gc-btn-ghost"
                                                            style={{ fontSize: 8.5, padding: '2px 6px' }}
                                                            onClick={() => setRenamingConnId('')}
                                                        >
                                                            CANCEL
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                                        <span className="gc-mono" style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--gc-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{conn.name}</span>
                                                        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                                                            <button
                                                                type="button"
                                                                className="gc-btn gc-btn-secondary"
                                                                style={{ fontSize: 8.5, padding: '2px 6px' }}
                                                                onClick={() => {
                                                                    const rt = conn.routes?.[0];
                                                                    if (rt) {
                                                                        setBridge({ host: rt.host, port: rt.port || 8794, pairingCode: conn.pairingCode || settings.bridgeSettings?.pairingCode || '', routeType: rt.type || '' });
                                                                        setTimeout(() => host.bridgeAction?.('connect'), 80);
                                                                    }
                                                                }}
                                                            >
                                                                USE
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="gc-btn gc-btn-ghost"
                                                                style={{ fontSize: 8.5, padding: '2px 6px' }}
                                                                onClick={() => {
                                                                    setRenamingConnId(conn.id);
                                                                    setRenameConnDraft(conn.name || '');
                                                                }}
                                                            >
                                                                RENAME
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="gc-btn gc-btn-danger"
                                                                style={{ fontSize: 8.5, padding: '2px 6px' }}
                                                                onClick={() => setPatch({ bridgeConnections: removeBridgeConnection(savedConns, conn.id) })}
                                                            >
                                                                <TrashIcon size={10} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                                {(conn.routes || []).map((r, rIdx) => (
                                                    <div key={r.id} className="gc-mono" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, fontSize: 9, color: 'var(--gc-text-dim)' }}>
                                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>[{r.type.toUpperCase()}] {r.host}:{r.port}</span>
                                                        <div style={{ display: 'flex', gap: 3 }}>
                                                            {rIdx > 0 && (
                                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '1px 5px', fontSize: 8 }} onClick={() => {
                                                                    const updated = savedConns.map((c) => (c.id === conn.id ? reorderBridgeRoute(c, r.id, -1) : c));
                                                                    setPatch({ bridgeConnections: updated });
                                                                }}>↑</button>
                                                            )}
                                                            {rIdx < (conn.routes.length - 1) && (
                                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '1px 5px', fontSize: 8 }} onClick={() => {
                                                                    const updated = savedConns.map((c) => (c.id === conn.id ? reorderBridgeRoute(c, r.id, 1) : c));
                                                                    setPatch({ bridgeConnections: updated });
                                                                }}>↓</button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}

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

            {showAllocManual && (
                <div onClick={() => setShowAllocManual(false)} style={{ position: 'fixed', inset: 0, zIndex: 10002, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2, 8, 12, 0.88)', backdropFilter: 'blur(8px)', padding: 14 }}>
                    <div onClick={(e) => e.stopPropagation()} className="gc-mono" style={{ background: '#041014', border: '1px solid #00E5FF', borderRadius: 12, boxShadow: '0 0 30px rgba(0,229,255,0.3)', maxWidth: 420, width: '100%', maxHeight: '82vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid rgba(0,229,255,0.3)' }}>
                            <span style={{ color: '#00E5FF', fontWeight: 800, fontSize: 12 }}>&gt; ALLOCATION_FIELD_MANUAL</span>
                            <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 7px', fontSize: 10 }} onClick={() => setShowAllocManual(false)}>✕</button>
                        </div>
                        <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 9, fontSize: 10.5, lineHeight: 1.5, color: 'rgba(235,244,250,0.88)' }}>
                            <div style={{ border: '1px solid rgba(0,229,255,0.4)', borderRadius: 7, padding: '8px 10px', background: 'rgba(0,229,255,0.06)' }}>
                                <div style={{ color: '#00E5FF', fontWeight: 800, marginBottom: 4 }}>&gt; RECOMMENDED: DYNAMIC</div>
                                Leave Director Style on DYNAMIC and skip the manual mixer — the director reads the live scene and spends tokens only where the shot earns them.
                            </div>
                            <div style={{ border: '1px solid rgba(0,229,255,0.22)', borderRadius: 7, padding: '8px 10px' }}>
                                <div style={{ color: '#00E5FF', fontWeight: 800, marginBottom: 4 }}>&gt; TOKEN_BUDGET</div>
                                77 = classic CLIP chunk. 128/256/512 = extended anchors. 1024 ⇄ 2048 = derived long-encoder tiers. Never raise above 77 on CLIP-77 models or tail tags truncate!
                            </div>
                            <div style={{ border: '1px solid rgba(0,229,255,0.22)', borderRadius: 7, padding: '8px 10px' }}>
                                <div style={{ color: '#00E5FF', fontWeight: 800, marginBottom: 4 }}>&gt; DIRECTOR_STYLE</div>
                                <div>• DYNAMIC — scene-driven spending</div>
                                <div>• CINEMATIC — camera, lighting &amp; atmosphere</div>
                                <div>• FASHION — wardrobe &amp; fabric detail</div>
                                <div>• SCENIC — environment &amp; vista depth</div>
                            </div>
                            <div style={{ border: '1px solid rgba(255,215,0,0.35)', borderRadius: 7, padding: '8px 10px' }}>
                                <div style={{ color: '#FFD700', fontWeight: 800, marginBottom: 4 }}>&gt; ADVANCED_ALLOCATION // OVERRIDE</div>
                                Touching any stepper switches to manual zero-sum control. <b>core</b> keeps a sacred 8-tag identity floor. Pick any Director Style above to hand control back.
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showDiffusionTroubleshoot && (
                <div onClick={() => setShowDiffusionTroubleshoot(false)} style={{ position: 'fixed', inset: 0, zIndex: 10003, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2, 8, 12, 0.88)', backdropFilter: 'blur(8px)', padding: 14 }}>
                    <div onClick={(e) => e.stopPropagation()} className="gc-mono" style={{ background: '#041014', border: '1px solid #00E5FF', borderRadius: 12, boxShadow: '0 0 30px rgba(0,229,255,0.3)', maxWidth: 440, width: '100%', maxHeight: '82vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid rgba(0,229,255,0.3)' }}>
                            <span style={{ color: '#00E5FF', fontWeight: 800, fontSize: 12 }}>&gt; DIFFUSION_BRIDGE // TROUBLESHOOT_TERMINAL</span>
                            <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 7px', fontSize: 10 }} onClick={() => setShowDiffusionTroubleshoot(false)}>✕</button>
                        </div>
                        <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 10.2, lineHeight: 1.5, color: 'rgba(235,244,250,0.88)' }}>
                            <div style={{ border: '1px solid rgba(255,16,122,0.4)', borderRadius: 7, padding: '8px 10px', background: 'rgba(255,16,122,0.06)' }}>
                                <div style={{ color: '#FF107A', fontWeight: 800, marginBottom: 3 }}>&gt; 01 // ADBLOCKER &amp; DNS WHITELIST</div>
                                Whitelist <code style={{ color: '#00FF41' }}>broker.emqx.io</code> and <code style={{ color: '#00FF41' }}>broker.hivemq.com</code> if WebSockets fail.
                            </div>
                            <div style={{ border: '1px solid rgba(0,229,255,0.35)', borderRadius: 7, padding: '8px 10px', background: 'rgba(0,229,255,0.05)' }}>
                                <div style={{ color: '#00E5FF', fontWeight: 800, marginBottom: 3 }}>&gt; 02 // LAYLA ALLOWED URLS</div>
                                Add <code style={{ color: '#00FF41' }}>*</code> (or both brokers) in Layla Settings → Mini-app Settings → Allowed URLs.
                            </div>
                            <div style={{ border: '1px solid rgba(0,255,65,0.35)', borderRadius: 7, padding: '8px 10px', background: 'rgba(0,255,65,0.05)' }}>
                                <div style={{ color: '#00FF41', fontWeight: 800, marginBottom: 3 }}>&gt; 03 // CHROME BACKGROUND KEEP-ALIVE</div>
                                On the Perchance browser tab, tap <b>START RELAY</b> so Chrome keeps the tab awake while switching back.
                            </div>
                            <div style={{ border: '1px solid rgba(255,193,7,0.35)', borderRadius: 7, padding: '8px 10px', background: 'rgba(255,193,7,0.05)' }}>
                                <div style={{ color: '#FFC107', fontWeight: 800, marginBottom: 3 }}>&gt; 04 // CHANNEL SYNC &amp; 18+ CHECK</div>
                                Ensure the Perchance tab channel ID matches above and clear the one-time age verification prompt in Chrome.
                            </div>
                            <div style={{ border: '1px solid rgba(168,85,247,0.4)', borderRadius: 7, padding: '8px 10px', background: 'rgba(168,85,247,0.06)' }}>
                                <div style={{ color: '#c084fc', fontWeight: 800, marginBottom: 3 }}>&gt; 05 // PROMPTING_STYLE GUIDE</div>
                                Use <b>Natural Language/Danbooru</b> (512 tok) for Perchance Cloud, <b>Flux / Natural Language</b> (256+) for FLUX/Chroma, and <b>Danbooru Tags</b> (77) for SD1.5/SDXL/Pony.
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showRelayConsentModal && (
                <div onClick={() => setShowRelayConsentModal(false)} style={{ position: 'fixed', inset: 0, zIndex: 10004, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2, 8, 12, 0.88)', backdropFilter: 'blur(8px)', padding: 14 }}>
                    <div onClick={(e) => e.stopPropagation()} className="gc-mono" style={{ background: '#041014', border: '1px solid #FF107A', borderRadius: 12, boxShadow: '0 0 30px rgba(255,16,122,0.3)', maxWidth: 400, width: '100%', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ color: '#FF70AD', fontWeight: 800, fontSize: 12.5 }}>🛡️ PERCHANCE CLOUD RELAY CONSENT</div>
                        <div style={{ fontSize: 10, color: 'rgba(235,244,250,0.88)', lineHeight: 1.5 }}>
                            Connecting to Perchance Cloud Relay opens an encrypted WebSocket (WSS) session to <code style={{ color: '#00FF41' }}>broker.emqx.io</code> / <code style={{ color: '#00FF41' }}>broker.hivemq.com</code> on your private channel ID so your browser tab can render images with 0 MB phone RAM.
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 10, color: 'var(--gc-text-dim)', cursor: 'pointer' }}>
                            <input type="checkbox" checked={relayConsentNeverAsk} onChange={(e) => setRelayConsentNeverAsk(e.target.checked)} />
                            Remember my choice — don&apos;t ask again
                        </label>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button
                                type="button"
                                className="gc-btn gc-btn-danger"
                                style={{ flex: 1 }}
                                onClick={() => {
                                    host.perchanceAction?.('setRelayConsent', { decision: 'declined', neverAsk: relayConsentNeverAsk });
                                    setShowRelayConsentModal(false);
                                }}
                            >
                                DECLINE
                            </button>
                            <button
                                type="button"
                                className="gc-btn"
                                style={{ flex: 1 }}
                                onClick={() => {
                                    host.perchanceAction?.('setRelayConsent', { decision: 'allowed', neverAsk: relayConsentNeverAsk });
                                    setShowRelayConsentModal(false);
                                }}
                            >
                                ALLOW RELAY
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showQrScanner && (
                <QrScannerModal
                    onClose={() => setShowQrScanner(false)}
                    onPaired={(parsed) => {
                        setShowQrScanner(false);
                        const smart = parseSmartPairingUri(parsed.rawText || JSON.stringify(parsed)) || parsed;
                        const nextConns = upsertBridgeConnection(settings.bridgeConnections || [], smart);
                        const routeType = smart.routes?.[0]?.type || parsed.routeType || (smart.mqttChannel ? 'mqtt_wss' : '');
                        setPatch({
                            bridgeConnections: nextConns,
                            bridgeSettings: {
                                ...(settings.bridgeSettings || {}),
                                host: smart.host || parsed.host || (routeType === 'mqtt_wss' ? 'mqtt-bridge' : ''),
                                port: smart.port || parsed.port || (routeType === 'mqtt_wss' ? 8084 : 8794),
                                pairingCode: smart.pairingCode || parsed.pairingCode,
                                routeType,
                            },
                        });
                        onToast?.(`Paired ${smart.name || parsed.host} (${(smart.routes || []).length || 1} route(s))!`);
                        setTimeout(() => host.bridgeAction?.('connect'), 120);
                    }}
                />
            )}
        </div>
    );
}
