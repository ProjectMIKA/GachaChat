// ✨ GACHACHAT LAYLA HOST ADAPTER — @layla-network/sdk ^8.0.2 + Browser Fallback ✨
// Also implements the LAN WebSocket Den Bridge Client (GPU + Local LLM RPC).
import LaylaSDK from '@layla-network/sdk';
import { createDefaultSettings, mergeSettings } from '../core/engines/cartridges.js';
import {
    MEOW_STATIC_PROMPT_RULE,
    buildGeofenceJudgePrompt,
    buildMeowCompilePrompt,
    buildMeowTailContext,
    clearOobScenePresenceOnMove,
    computeMeowDiagnostic,
    isSamePlace,
    parseGeofenceJudgeResponse,
    parseMeowScheduleXml,
    resolveActiveSceneNpcs,
    setNpcScenePresence,
    stripMeowXmlTags,
} from '../core/engines/meowEngine.js';
import { extractMoodFromReply } from '../core/engines/moodEngine.js';
import {
    buildCoreIdentityPrompt,
    parseCoreIdentityResponse,
    summarizeIdentityReport,
} from '../core/engines/identityEngine.js';
import {
    GEOFENCE_JSON_SCHEMA,
    PHOTO_CONTRACT_OOB,
    assembleImagePrompt,
    buildOobPhotoTagsAsk,
    buildOobSceneBuildAsk,
    createProseStreamFilter,
    daypartBucket,
    decideSendsPhoto,
    dedupePromptCsv,
    extractPhotoEnvelope,
    formatRecentDialogueForDirector,
    getDeepPromptPrefsForModel,
    isOobProsePromptingStyle,
    isSceneFresh,
    parseOobPhotoTagsResponse,
    parseOobSceneBuildResponse,
    resolveImageBudgets,
    resolvePromptingStyle,
    sceneFingerprint,
    scrubAssistantReply,
} from '../core/engines/imageDirector.js';
import {
    buildPooledGroupSystemPrompt,
    calculateGroupTurnCadence,
    getGroupCadenceConfig,
    parseGroupBatchXml,
    recallGroupMemories,
    updateGroupTelemetry,
} from '../core/engines/groupChatEngine.js';
import {
    buildCompactionPrompt,
    buildFirstPersonMemoryPrompt,
    estimatePayloadAudit,
    formatCanonicalMemoryText,
    formatTimeGapCue,
    parseCompactionResponse,
    parseFirstPersonMemoryResponse,
    resolveAnchoredStartIndex,
    shouldCompactThread,
} from '../core/engines/compactorEngine.js';
import {
    describeSaveError,
    isBridgeDeadError,
    withRetry,
} from '../core/engines/dbResilience.js';
import {
    estimateCacheHit,
    getEffectiveNeuralLinkTier,
    getPrefillEstimate,
    recordLlmTelemetry,
} from '../core/engines/neuralCadenceEngine.js';
import {
    askDecision,
    getDecisionStatus,
    initDecisionCapability,
    isDecisionAvailable,
    probeDecisionModel,
} from '../core/engines/decisionChannel.js';
import {
    purgeDuplicateMemories,
    scanDuplicateMemories,
} from '../core/engines/memoryHygiene.js';
import {
    applyNonDestructiveCardSync,
    buildLaylaCardPayloadFromCharacter,
    convertLaylaSessionToThread,
    evaluateLaylaDesync,
    extractLaylaCardFields,
    mergeLaylaAndLocalMemories,
    resolveLaylaCharacterId,
    slimMemoriesForSync,
    stripStaleLaylaMemoryIds,
} from '../core/engines/laylaMemorySync.js';
import {
    buildCastAndLocationPrompt,
    buildEpisodeCompilePrompt,
    matchLorebookEntries,
    mergeCastSpark,
    mergeRollingNpcProfile,
    normalizeLoreEntry,
    parseCastAndLocationResponse,
    parseEpisodeCompileResponse,
} from '../core/engines/lorebookEngine.js';
import { arbitrateAutoRecall } from '../core/engines/recallArbiter.js';
import {
    buildFallbackSoulBirthCard,
    buildReciprocalOriginNpcLore,
    buildSoulBirthPrompt,
    parseSoulBirthResponse,
} from '../core/engines/soulBirthEngine.js';
import {
    buildHeartRefreshPrompt,
    buildSoulGrowthPrompt,
    extractJournalInkIntent,
    formatStableSoulAnchors,
    mergeDimEcho,
    parseHeartRefreshResponse,
    parseSoulGrowthResponse,
    shouldEvaluateSoulGrowth,
} from '../core/engines/soulGrowthEngine.js';
import {
    DEFAULT_MEMORY_COOLDOWN_MS,
    createBlankCharacter,
    createMemoryCooldownTracker,
    deduplicateMemories,
    normalizeMemoryCompareKey,
    parseSillyTavernCardBytes,
    recallMemories,
} from '../core/engines/soulEngine.js';
import { buildNarrationDirective, stripAsteriskActionsForSpeech, stripThinkingBlocks } from '../core/engines/narrationEngine.js';
import { parseArchivePayload } from '../core/engines/archiveFormats.js';
import {
    BRIDGE_MSG,
    buildBridgeWsUrl,
    buildFullSyncManifest,
    chunkSyncDeltaPayload,
    compareThreadPriority,
    computeMediaIdFromDataUrl,
    createBudgetedTask,
    diffFullSyncManifests,
    isValidMediaId,
    mergeCharactersNonDestructive,
    mergeGroupsNonDestructive,
    mergeJournalsNonDestructive,
    mergeLorebooksNonDestructive,
    mergeMemoriesNonDestructive,
    mergeSoulFilesNonDestructive,
    mergeThreadsNonDestructive,
    normalizeMessageForSync,
    normalizePairingCode,
    parseDataUrlToBase64,
    pickCanonicalThreadForCharacter,
    reconcileThreadWithBranchSplit,
    toGachaJournalList,
    toGachaMemoriesList,
} from '../core/engines/bridgeProtocol.js';
import { normalizeSoulSyncCode } from '../core/engines/cloudSoulSync.js';
import {
    buildCanonicalSoulCharacterRecord,
    buildSoulSyncBundleV2,
    mergeCanonicalSoulCharacter,
    pullSoulBundleMqtt,
    pushSoulBundleMqtt,
} from '../core/engines/soulSyncV2.js';
import {
    classifyRouteType,
    parseSmartPairingUri,
    upsertBridgeConnection,
} from '../core/engines/bridgeConnector.js';
import { createMqttBridgePeer } from '../core/engines/mqttBridgeTransport.js';
import { expandCharacterMacros, isProtectedCharacter } from '../core/engines/characterSafety.js';
import {
    PERCHANCE_HTML_TEMPLATE,
    PERCHANCE_LISTS_TEMPLATE,
    PERCHANCE_MODEL_ID,
    configurePerchanceBridge,
    generateImageViaPerchance,
    generateRandomRelayChannel,
    getPerchanceBridgeStatus,
    normalizePerchanceConfig,
    pingPerchanceBridge,
    resolvePerchancePageUrl,
    resolveRelayAuthorization,
    setPerchanceMonitorVisible,
    stopRelayListener,
    subscribePerchanceBridgeStatus,
} from '../core/engines/perchanceRelay.js';
import {
    canonicalizePromptTagList,
    listLaylaTagDictionaries,
} from '../core/engines/laylaTagDb.js';

const STORAGE_KEY = 'gachachat_state_v1';
const SETTINGS_STORAGE_KEY = 'gachachat_settings_v1';
const DEVICE_ID_STORAGE_KEY = 'gachachat_device_id_v1';

function getOrCreateDeviceId() {
    try {
        if (typeof localStorage !== 'undefined') {
            const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
            if (existing) return existing;
            const created = `gc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
            localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
            return created;
        }
    } catch { /* ignore */ }
    return `gc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function isInsideLaylaWebView() {
    return typeof window !== 'undefined' && Boolean(window.ReactNativeWebView);
}

async function loadLaylaSdk() {
    if (!isInsideLaylaWebView()) return null;
    try {
        return new LaylaSDK();
    } catch {
        return null;
    }
}

function makeId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function loadSettingsLocal() {
    try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

function saveSettingsLocal(settings) {
    try {
        if (typeof localStorage === 'undefined') return false;
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
        return true;
    } catch {
        return false;
    }
}

function buildDataSnapshot(snapshot) {
    return {
        characters: snapshot.characters,
        groups: snapshot.groups,
        threads: snapshot.threads,
        activeThreadId: snapshot.activeThreadId,
        activeCharacterId: snapshot.activeCharacterId,
        memoriesByChar: snapshot.memoriesByChar,
        lorebookByChar: snapshot.lorebookByChar,
        journalByChar: snapshot.journalByChar,
        dimEchoesByChar: snapshot.dimEchoesByChar || {},
        castSparksByChar: snapshot.castSparksByChar || {},
        soulFilesByChar: snapshot.soulFilesByChar,
    };
}

function stripInlineMediaForLocalQuota(data) {
    const stripMsg = (m) => {
        if (!m || typeof m !== 'object' || !m.mediaId || !m.imageDataUrl) return m;
        const copy = { ...m };
        delete copy.imageDataUrl;
        return copy;
    };
    return {
        ...data,
        threads: (Array.isArray(data.threads) ? data.threads : []).map((t) => ({
            ...t,
            messages: (Array.isArray(t?.messages) ? t.messages : []).map(stripMsg),
        })),
        groups: (Array.isArray(data.groups) ? data.groups : []).map((g) => ({
            ...g,
            messages: (Array.isArray(g?.messages) ? g.messages : []).map(stripMsg),
        })),
    };
}

function hasAnyData(doc) {
    if (!doc || typeof doc !== 'object') return false;
    return (Array.isArray(doc.characters) && doc.characters.length > 0)
        || (Array.isArray(doc.groups) && doc.groups.length > 0)
        || (Array.isArray(doc.threads) && doc.threads.length > 0)
        || (doc.memoriesByChar && Object.keys(doc.memoriesByChar).length > 0)
        || (doc.lorebookByChar && Object.keys(doc.lorebookByChar).length > 0)
        || (doc.journalByChar && Object.keys(doc.journalByChar).length > 0)
        || (doc.soulFilesByChar && Object.keys(doc.soulFilesByChar).length > 0);
}

function loadPersisted() {
    let legacy = {};
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') legacy = parsed;
            }
        }
    } catch {
        legacy = {};
    }
    const dedicatedSettings = loadSettingsLocal();
    const baseSettings = (legacy.settings && typeof legacy.settings === 'object') ? legacy.settings : {};
    return {
        ...legacy,
        settings: dedicatedSettings ? { ...baseSettings, ...dedicatedSettings } : baseSettings,
    };
}

function saveDataLocal(snapshot) {
    const data = buildDataSnapshot(snapshot);
    try {
        if (typeof localStorage === 'undefined') return false;
        // Intentionally excludes settings & keeps media separate from gachachat_settings_v1
        // so QuotaExceededError from base64 portraits/images can never drop settings.
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch {
        try {
            // Fallback: omit inline base64 images that already have content-addressed mediaId in SQLite
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stripInlineMediaForLocalQuota(data)));
            return true;
        } catch {
            return false;
        }
    }
}

function savePersisted(snapshot) {
    // ALWAYS persist tiny ~3KB settings first in its own dedicated key.
    saveSettingsLocal(snapshot.settings);
    saveDataLocal(snapshot);
}

export function createLaylaHost() {
    let sdk = null;
    let bridgeWs = null;
    let bridgeMqtt = null;
    let keepAliveTimer = null;
    let manualDisconnect = false;
    let reconnectTimer = null;
    let reconnectAttempt = 0;
    let lastSilentLogAt = 0;
    let connectBridge = () => {};
    let abortCtrl = null;
    const MAIN_TURN_HOLD_EXPIRE_MS = 180_000;
    let mainLaneBusyUntil = 0;
    const isMainTurnActive = () => Date.now() < mainLaneBusyUntil;
    let dbReady = null;
    let dbHydrated = false;
    let settingsMutatedBeforeHydrate = false;
    let dataMutatedBeforeHydrate = false;
    let dataDbTimer = null;
    const deviceId = getOrCreateDeviceId();
    const mediaCache = new Map(); // mediaId -> dataUrl
    let applyingRemoteSync = false;
    let syncToastPending = false; // one 'SYNCED' toast per bridge connection (anti spam-scar 2026-12-31)
    let peerAutoSync = true;
    let laylaLtmAvailable = false;
    let laylaLtmProbed = false;
    let laylaLtmProbePromise = null;
    const lastCharMemSyncAt = new Map();
    const verifiedLaylaIds = new Set();
    const memoryCooldown = createMemoryCooldownTracker(DEFAULT_MEMORY_COOLDOWN_MS);
    const mediaPullQueue = [];
    const mediaPullQueuedSet = new Set();
    let mediaPullBusy = false;
    let saveMediaToStore = async () => false;
    let pushLiveSync = () => {};
    const listeners = new Set();

    const saved = loadPersisted() || {};
    const state = {
        characters: Array.isArray(saved.characters) ? saved.characters : [],
        groups: Array.isArray(saved.groups) ? saved.groups : [],
        threads: Array.isArray(saved.threads) ? saved.threads : [],
        activeThreadId: saved.activeThreadId || '',
        activeCharacterId: saved.activeCharacterId || (saved.characters?.[0]?.id || ''),
        memoriesByChar: saved.memoriesByChar && typeof saved.memoriesByChar === 'object' ? saved.memoriesByChar : {},
        lorebookByChar: saved.lorebookByChar && typeof saved.lorebookByChar === 'object' ? saved.lorebookByChar : {},
        journalByChar: saved.journalByChar && typeof saved.journalByChar === 'object' ? saved.journalByChar : {},
        dimEchoesByChar: saved.dimEchoesByChar && typeof saved.dimEchoesByChar === 'object' ? saved.dimEchoesByChar : {},
        castSparksByChar: saved.castSparksByChar && typeof saved.castSparksByChar === 'object' ? saved.castSparksByChar : {},
        soulFilesByChar: saved.soulFilesByChar && typeof saved.soulFilesByChar === 'object' ? saved.soulFilesByChar : {},
        settings: createDefaultSettings(saved.settings || {}),
        bridgeStatus: { connected: false, syncing: false, lastSyncAt: 0, lastSyncSummary: '', peerAutoSync: true, logs: [] },
        meowCompiling: false,
        laylaEngines: [],
        laylaImageModels: [],
        perchanceStatus: {},
        cloudStatus: { message: '' },
        groupActivityById: {},
        groupTelemetry: {
            sampleCount: 0,
            avgLatencyMs: 3200,
            avgCharsPerSec: 45,
            learnedMultiplier: 1.75,
            learnedSpoolThreshold: 3,
            lastUpdated: 0,
        },
        isStreaming: false,
        streamingText: '',
        engineError: null,
        streamTelemetry: null,
        kvAudit: null,
        oobActivity: null,
        decisionStatus: getDecisionStatus(),
        toast: '',
    };

    const setStreamFreeze = (active) => {
        if (typeof document === 'undefined' || !document.body?.classList) return;
        try {
            document.body.classList.toggle('gc-stream-freeze', Boolean(active));
        } catch { /* ignore */ }
    };

    let executionContextInfo = null;
    let oobInflightCount = 0;
    const inFlightYieldControllers = new Set();
    const sessionFrozenAnchors = new Map();
    const lastSentWearingByThread = new Map();
    const warmCacheByThread = new Map();
    const lastSystemPromptHashByThread = new Map();
    const hashPromptFast = (str = '') => {
        let h = 2166136261;
        const s = String(str || '');
        for (let i = 0; i < s.length; i += 1) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(16);
    };
    const isLocalInferenceTier = () => {
        const mode = state.settings.neuralLinkMode || 'auto';
        const engine = state.settings.selectedLlmEngine || 'Default (Auto)';
        if (mode === 'local') return true;
        if (mode === 'cloud') return false;
        if (executionContextInfo && typeof executionContextInfo.isLocal === 'boolean') return executionContextInfo.isLocal;
        if (/local|gguf|q4|q5|q6|q8|llama|mistral|qwen|gemma|vulkan|opencl|cpu/i.test(engine)) return true;
        return getEffectiveNeuralLinkTier(engine, mode) === 'local';
    };

    // Pooled Discord-style group chat runtime state
    const groupQueues = new Map();
    const groupSpooling = new Set();
    const groupLastSpoolAt = new Map();
    const groupPausedById = new Map();
    const groupControllers = new Map();
    const groupLastPhotoUserMsgId = new Map();
    let activeViewingGroupId = '';
    let groupTicker = null;

    const ensureDbTable = (client) => {
        if (!client?.db?.executeSql) return Promise.resolve(false);
        if (!dbReady) {
            dbReady = client.db.executeSql(
                'CREATE TABLE IF NOT EXISTS gc_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)',
            ).then(() => true).catch(() => {
                dbReady = null;
                return false;
            });
        }
        return dbReady;
    };

    const safeExecuteSql = async (client, sql, params = [], { timeoutMs = 8000, retries = 2 } = {}) => {
        if (!client?.db?.executeSql) throw new Error('Database bridge unavailable');
        return withRetry(
            () => Promise.race([
                client.db.executeSql(sql, params),
                new Promise((_, reject) => {
                    const t = setTimeout(() => reject(new Error('SQL timeout — host database bridge unresponsive')), timeoutMs);
                    t.unref?.();
                }),
            ]),
            {
                attempts: 1 + Math.max(0, retries),
                delays: [350, 900],
                onRetry: (done, total, _wait, err) => {
                    console.warn(`[DB] executeSql retry ${done}/${total}: ${err?.message || err}`);
                },
            },
        );
    };

    const dbGet = async (client, key) => {
        if (!(await ensureDbTable(client))) return null;
        try {
            const res = await safeExecuteSql(
                client,
                'SELECT value, updated_at FROM gc_kv WHERE key = ?',
                [key],
            );
            const row = res?.rows?.[0];
            if (!row || typeof row.value !== 'string') return null;
            return { value: JSON.parse(row.value), updatedAt: Number(row.updated_at) || 0 };
        } catch (err) {
            if (isBridgeDeadError(err)) {
                console.warn(`[DB] Read bridge error (${key}): ${describeSaveError(err)}`);
            }
            return null;
        }
    };

    const dbSet = async (client, key, obj) => {
        if (!(await ensureDbTable(client))) return false;
        try {
            await safeExecuteSql(
                client,
                'INSERT OR REPLACE INTO gc_kv (key, value, updated_at) VALUES (?, ?, ?)',
                [key, JSON.stringify(obj), Date.now()],
            );
            return true;
        } catch (err) {
            if (isBridgeDeadError(err)) {
                const msg = describeSaveError(err);
                console.warn(`[DB] Write bridge error (${key}): ${msg}`);
                state.toast = msg;
                if (typeof listeners !== 'undefined') {
                    const snap = { ...state };
                    for (const fn of listeners) {
                        try { fn(snap); } catch { /* ignore */ }
                    }
                }
            }
            return false;
        }
    };

    const ensureSdk = async () => {
        if (!sdk) sdk = await loadLaylaSdk();
        return sdk;
    };

    const probeLaylaLtm = async (clientArg = null) => {
        if (laylaLtmProbed) return laylaLtmAvailable;
        if (laylaLtmProbePromise) return laylaLtmProbePromise;
        laylaLtmProbePromise = (async () => {
            try {
                const client = clientArg || await ensureSdk();
                if (!client?.memories || typeof client.memories.list !== 'function') {
                    throw new Error('Native Layla memory service unavailable');
                }
                await client.memories.list('system_probe', 0, 1);
                laylaLtmAvailable = true;
                console.log('[GachaChat LTM] Official Layla Memory Engine: ONLINE');
            } catch {
                laylaLtmAvailable = false;
                console.log('[GachaChat LTM] Official Engine Offline. Internal memory fallback: ONLINE');
            } finally {
                laylaLtmProbed = true;
                laylaLtmProbePromise = null;
            }
            return laylaLtmAvailable;
        })();
        return laylaLtmProbePromise;
    };

    const syncCharacterMemoriesInternal = async (charId, { force = false, pushLocal = true, fullScan = false, onProgress = null } = {}) => {
        const char = state.characters.find((c) => c.id === charId);
        if (!char) return { ok: false, skipped: true };
        const laylaCharId = resolveLaylaCharacterId(char);
        if (!laylaCharId) return { ok: false, skipped: true };
        const client = await ensureSdk();
        if (!await probeLaylaLtm(client)) return { ok: false, skipped: true };

        const now = Date.now();
        if (!force && !fullScan && (now - (lastCharMemSyncAt.get(charId) || 0)) < 60_000) {
            return { ok: true, throttled: true };
        }
        lastCharMemSyncAt.set(charId, now);

        const needFullScan = Boolean(fullScan || force || !char.laylaMemoriesHydratedAt);
        const pageSize = 200;
        const maxPages = needFullScan ? 100 : 2; // Up to 20,000 memories on full scan; fast top-400 check when hydrated
        const laylaItems = [];
        try {
            let offset = 0;
            for (let page = 0; page < maxPages; page += 1) {
                const chunk = await client.memories.list(laylaCharId, offset, pageSize);
                const list = Array.isArray(chunk) ? chunk : [];
                if (list.length === 0) break;
                laylaItems.push(...slimMemoriesForSync(list));
                onProgress?.({ phase: 'pulling', count: laylaItems.length, page: page + 1 });
                if (list.length < pageSize) break;
                offset += pageSize;
            }
        } catch {
            verifiedLaylaIds.delete(laylaCharId);
            return { ok: false, error: 'layla_list_failed' };
        }

        const localBefore = state.memoriesByChar[charId] || [];
        const { merged, toPushToLayla, addedFromLayla, matchedCount } = mergeLaylaAndLocalMemories(localBefore, laylaItems, { nowMs: now });

        let pushedCount = 0;
        if (pushLocal && toPushToLayla.length > 0 && typeof client.memories.createOrUpdate === 'function') {
            const CHUNK = 25;
            for (let i = 0; i < toPushToLayla.length; i += CHUNK) {
                const batch = toPushToLayla.slice(i, i + CHUNK);
                onProgress?.({ phase: 'pushing', done: i, total: toPushToLayla.length });
                try {
                    const saved = await client.memories.createOrUpdate(batch.map((m) => ({
                        id: 0,
                        character_id: laylaCharId,
                        session_id: state.activeThreadId || charId,
                        rawText: m.text || m.fact,
                        summary: m.text || m.fact,
                        timestamp: m.createdAt || m.timestamp || now,
                        knowledgeGraphJSON: null,
                    })));
                    const savedList = Array.isArray(saved) ? saved : [];
                    for (let j = 0; j < batch.length; j += 1) {
                        const s = savedList[j];
                        if (s && Number(s.id) > 0) batch[j].laylaId = Number(s.id);
                    }
                    pushedCount += batch.length;
                } catch {
                    break;
                }
            }
            onProgress?.({ phase: 'pushing', done: pushedCount, total: toPushToLayla.length });
        }

        state.memoriesByChar[charId] = merged;
        if (needFullScan) {
            state.characters = state.characters.map((c) => (
                c.id === charId ? { ...c, laylaMemoriesHydratedAt: now } : c
            ));
        }
        emit(); // eslint-disable-line no-use-before-define -- const hoisting-safe: only invoked post-init
        if (addedFromLayla > 0) {
            pushLiveSync({ memoryCharIds: [charId] });
        }
        return { ok: true, total: merged.length, addedFromLayla, matchedCount, pushed: pushedCount };
    };

    const writeMemoryToLaylaAsync = async (charId, entry, sessionId = '') => {
        try {
            if (!entry || entry.laylaId) return;
            const char = state.characters.find((c) => c.id === charId);
            const laylaCharId = resolveLaylaCharacterId(char);
            if (!laylaCharId) return;
            const entryKey = normalizeMemoryCompareKey(entry.text || entry.fact || '');
            if (entryKey) {
                const alreadyLinked = (state.memoriesByChar[charId] || []).some(
                    (m) => m && m.id !== entry.id && m.laylaId && normalizeMemoryCompareKey(m.text || m.fact || '') === entryKey,
                );
                if (alreadyLinked) return;
            }
            const client = await ensureSdk();
            if (!await probeLaylaLtm(client) || typeof client.memories.createOrUpdate !== 'function') return;
            const saved = await client.memories.createOrUpdate([{
                id: 0,
                character_id: laylaCharId,
                session_id: sessionId || state.activeThreadId || charId,
                rawText: entry.text,
                summary: entry.text,
                timestamp: entry.createdAt || Date.now(),
                knowledgeGraphJSON: null,
            }]);
            const first = Array.isArray(saved) ? saved[0] : saved;
            if (first && Number(first.id) > 0) {
                state.memoriesByChar[charId] = (state.memoriesByChar[charId] || []).map((m) => (
                    m.id === entry.id ? { ...m, laylaId: Number(first.id) } : m
                ));
                emit(); // eslint-disable-line no-use-before-define -- const hoisting-safe: only invoked post-init
            }
        } catch { /* internal store safely holds the record */ }
    };

    const persistSettingsNow = () => {
        saveSettingsLocal(state.settings);
        if (sdk?.db?.executeSql) {
            dbSet(sdk, 'settings', state.settings).catch(() => {});
        } else {
            ensureSdk().then((client) => {
                if (client?.db?.executeSql) dbSet(client, 'settings', state.settings).catch(() => {});
            }).catch(() => {});
        }
    };

    const flushDataDb = () => {
        if (dataDbTimer) {
            clearTimeout(dataDbTimer);
            dataDbTimer = null;
        }
        if (sdk?.db?.executeSql) {
            dbSet(sdk, 'data', buildDataSnapshot(state)).catch(() => {});
        }
    };

    const scheduleDataDbSave = () => {
        if (!dbHydrated) dataMutatedBeforeHydrate = true;
        if (!sdk?.db?.executeSql) return;
        if (dataDbTimer) clearTimeout(dataDbTimer);
        dataDbTimer = setTimeout(() => {
            dataDbTimer = null;
            dbSet(sdk, 'data', buildDataSnapshot(state)).catch(() => {});
        }, 250);
    };

    const notifyOnly = () => {
        const snap = { ...state };
        for (const fn of listeners) fn(snap);
    };

    const emit = () => {
        savePersisted(state);
        scheduleDataDbSave();
        notifyOnly();
    };

    const isMqttTargetSettings = (bs = {}) => {
        const rt = String(bs.routeType || '').toLowerCase();
        const host = String(bs.host || '').trim().toLowerCase();
        return rt === 'mqtt_wss' || host === 'mqtt-bridge' || host.startsWith('mqtt://');
    };

    const hasValidBridgeTarget = () => {
        const bs = state.settings.bridgeSettings || {};
        if (!normalizePairingCode(bs.pairingCode)) return false;
        return isMqttTargetSettings(bs) || Boolean(String(bs.host || '').trim());
    };

    const clearReconnectTimer = () => {
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
    };

    const scheduleBridgeReconnect = () => {
        if (manualDisconnect || state.settings.bridgeSettings?.autoConnect === false || !hasValidBridgeTarget()) return;
        if (bridgeWs && (bridgeWs.readyState === 0 || bridgeWs.readyState === 1)) return;
        if (bridgeMqtt && bridgeMqtt.isConnected()) return;
        if (reconnectTimer) return;
        const delay = Math.min(30_000, Math.round(3_000 * (1.6 ** Math.min(reconnectAttempt, 5))));
        reconnectAttempt += 1;
        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connectBridge({ silent: true });
        }, delay);
    };

    const ramReliefMs = 3 * 60 * 1000;
    let ramReliefTimer = null;
    const scheduleRamReliefCheck = () => {
        if (ramReliefTimer) clearTimeout(ramReliefTimer);
        if (!state.settings.ramReliefEnabled || !sdk?.utils?.unloadModel) return;
        ramReliefTimer = setTimeout(() => {
            ramReliefTimer = null;
            if (!state.settings.ramReliefEnabled || isMainTurnActive() || state.isStreaming || oobInflightCount > 0) {
                console.log('[RAM] Deferred unloadModel (active turn or OOB in flight)');
                return;
            }
            if (groupSpooling.size > 0) return;
            try {
                console.log('[RAM] Idle RAM relief: calling unloadModel()');
                sdk?.utils?.unloadModel?.();
            } catch { /* ignore */ }
        }, ramReliefMs);
        ramReliefTimer.unref?.();
    };

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onFlush = () => {
            saveSettingsLocal(state.settings);
            flushDataDb();
        };
        const tryImmediateReconnect = () => {
            if (manualDisconnect || state.settings.bridgeSettings?.autoConnect === false || !hasValidBridgeTarget()) return;
            if (!bridgeWs || bridgeWs.readyState > 1) {
                reconnectAttempt = 0;
                clearReconnectTimer();
                connectBridge({ silent: true });
            }
        };
        window.addEventListener('pagehide', onFlush);
        window.addEventListener('online', tryImmediateReconnect);
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') { onFlush(); scheduleRamReliefCheck(); }
                else if (document.visibilityState === 'visible') {
                    if (ramReliefTimer) { clearTimeout(ramReliefTimer); ramReliefTimer = null; }
                    tryImmediateReconnect();
                }
            });
        }
    }

    const addToast = (msg) => {
        state.toast = msg;
        emit();
        setTimeout(() => {
            if (state.toast === msg) {
                state.toast = '';
                emit();
            }
        }, 2800);
    };

    const logBridge = (text) => {
        const time = new Date().toLocaleTimeString([], { hour12: false });
        state.bridgeStatus = {
            ...state.bridgeStatus,
            logs: [...(state.bridgeStatus.logs || []).slice(-60), { time, text }],
        };
        emit();
    };

    const ensureThread = (characterId) => {
        let t = state.threads.find((x) => x.id === state.activeThreadId && x.characterId === characterId)
            || pickCanonicalThreadForCharacter(state.threads, characterId);
        if (!t) {
            const char = state.characters.find((c) => c.id === characterId);
            const nowTs = Date.now();
            t = {
                id: makeId('thr'),
                characterId,
                title: char?.name || 'Chat',
                anchoredStart: 0,
                summary: '',
                messages: char?.first_mes
                    ? [{
                        id: makeId('msg'),
                        role: 'assistant',
                        // ✨ MACRO SEED LAW: greeting expands {{char}}/{{user}} to real names.
                        content: expandCharacterMacros(char.first_mes, { charName: char.name, userName: state.settings.userName || 'Master' }),
                        timestamp: nowTs,
                        speakerName: char.name,
                        mood: char.mood || 'CALM',
                    }]
                    : [],
                createdAt: nowTs,
                updatedAt: nowTs,
            };
            state.threads = [t, ...state.threads];
        }
        state.activeThreadId = t.id;
        return t;
    };

    const callLlm = async (messages, {
        maxTokens = 512,
        temperature = 0.85,
        onDelta = null,
        isOob = false,
        signal = null,
        jsonSchema = null,
        stream: wantStream = true,
        firstTokenTimeoutMs = 120_000,
        stallTimeoutMs = 45_000,
    } = {}) => {
        const client = await ensureSdk();
        if (isOob && isMainTurnActive()) {
            throw new Error('OOB deferred: main chat turn holds mobile governor lock.');
        }
        if (client) {
            if (isOob && client.contextual?.sendOutOfBandMessage) {
                const promptText = messages.map((m) => String(m?.content || '')).filter(Boolean).join('\n\n');
                const oobOpts = {};
                if (signal) oobOpts.signal = signal;
                if (jsonSchema) oobOpts.jsonSchema = jsonSchema;
                const reply = await client.contextual.sendOutOfBandMessage(promptText, oobOpts);
                return typeof reply === 'string' ? reply : String(reply || '');
            }
            if (!isOob && wantStream === false && client.chat?.completions?.create) {
                const ctrl = new AbortController();
                let timedOut = false;
                const onOuterAbort = () => { try { ctrl.abort(); } catch { /* ignore */ } };
                if (signal) {
                    if (signal.aborted) ctrl.abort();
                    else signal.addEventListener('abort', onOuterAbort, { once: true });
                }
                const timer = setTimeout(() => {
                    timedOut = true;
                    try { ctrl.abort(); } catch { /* ignore */ }
                }, Math.max(5000, Number(firstTokenTimeoutMs) || 120_000));
                timer.unref?.();
                try {
                    const completion = await client.chat.completions.create({
                        messages,
                        signal: ctrl.signal,
                    });
                    if (timedOut) throw new Error('LLM request timed out — no response from model');
                    return String(completion?.choices?.[0]?.message?.content ?? '');
                } catch (err) {
                    if (timedOut) throw new Error('LLM request timed out — no response from model');
                    throw err;
                } finally {
                    clearTimeout(timer);
                    if (signal) signal.removeEventListener('abort', onOuterAbort);
                }
            }
            if (client.chat?.completions?.stream || client.chat?.completions?.create) {
                const ctrl = new AbortController();
                if (!signal) abortCtrl = ctrl;
                const onOuterAbort = () => { try { ctrl.abort(); } catch { /* ignore */ } };
                if (signal) {
                    if (signal.aborted) ctrl.abort();
                    else signal.addEventListener('abort', onOuterAbort, { once: true });
                }
                let timedOut = false;
                let gotAnyChunk = false;
                let watchdog = null;
                const clearWatchdog = () => {
                    if (watchdog) {
                        clearTimeout(watchdog);
                        watchdog = null;
                    }
                };
                const resetWatchdog = (ms) => {
                    clearWatchdog();
                    watchdog = setTimeout(() => {
                        timedOut = true;
                        try { ctrl.abort(); } catch { /* ignore */ }
                    }, Math.max(5000, Number(ms) || 45_000));
                    watchdog.unref?.();
                };
                resetWatchdog(firstTokenTimeoutMs);
                try {
                    if (typeof client.chat.completions.stream === 'function') {
                        const s = client.chat.completions.stream({
                            messages,
                            signal: ctrl.signal,
                        });
                        let full = '';
                        if (typeof s.on === 'function') {
                            s.on('content', (delta) => {
                                if (!gotAnyChunk) gotAnyChunk = true;
                                resetWatchdog(stallTimeoutMs);
                                if (delta) {
                                    full += delta;
                                    if (onDelta) onDelta(delta);
                                }
                            });
                            s.on('reasoning', () => {
                                if (!gotAnyChunk) gotAnyChunk = true;
                                resetWatchdog(stallTimeoutMs);
                            });
                        }
                        const finalText = typeof s.finalContent === 'function'
                            ? await s.finalContent()
                            : full;
                        if (timedOut) throw new Error('LLM stream timed out — no response from model');
                        return typeof finalText === 'string' && finalText ? finalText : full;
                    }
                    const stream = await client.chat.completions.create({
                        messages,
                        stream: true,
                        signal: ctrl.signal,
                    });
                    let full = '';
                    for await (const chunk of stream) {
                        if (ctrl.signal.aborted) break;
                        const tok = chunk?.choices?.[0]?.delta?.content || '';
                        const rTok = chunk?.choices?.[0]?.delta?.reasoning || chunk?.choices?.[0]?.delta?.reasoning_content || '';
                        if (tok || rTok) {
                            gotAnyChunk = true;
                            resetWatchdog(stallTimeoutMs);
                        }
                        if (tok) {
                            full += tok;
                            if (onDelta) onDelta(tok);
                        }
                    }
                    if (timedOut) throw new Error('LLM stream timed out — no response from model');
                    return full;
                } catch (err) {
                    if (timedOut) throw new Error('LLM stream timed out — no response from model');
                    throw err;
                } finally {
                    clearWatchdog();
                    if (signal) signal.removeEventListener('abort', onOuterAbort);
                    if (abortCtrl === ctrl) abortCtrl = null;
                }
            }
        }
        // Clean local preview reply when outside Layla WebView
        void maxTokens;
        void temperature;
        const last = messages[messages.length - 1]?.content || '';
        const preview = `*smiles warmly from the terminal glow* I heard you say: "${String(last).slice(0, 120)}". Load me inside Layla for live GPU/LLM inference!`;
        if (onDelta) onDelta(preview);
        return preview;
    };

    const stripOobReasoning = (raw = '') => {
        let out = String(raw || '')
            .replace(/<think\b[^>]*>[\s\S]*?<\/think\s*>/gi, '')
            .replace(/<thought\b[^>]*>[\s\S]*?<\/thought\s*>/gi, '')
            .replace(/<reasoning\b[^>]*>[\s\S]*?<\/reasoning\s*>/gi, '')
            .trim();
        const openMatch = out.match(/<(?:think|thought|reasoning)\b[^>]*>/i);
        if (openMatch && typeof openMatch.index === 'number') {
            const before = out.slice(0, openMatch.index).trim();
            out = before || '';
        }
        return out.trim();
    };

    // ─── GachaSwipe-parity OOB Side-Channel Choke Point ───────────────────────
    // Serialized FIFO queue, per-kind AbortController timeouts, constrained JSON
    // schemas, per-kind cooldowns, and mid-flight yield-to-main abort.
    const OOB_KIND_TIMEOUT_MS = {
        photoTags: 45000,
        sceneBuild: 60000,
        geofence: 45000,
        memoryExtract: 60000,
        fluxConvert: 25000,
        identity: 45000,
        meowCompile: 90000,
        oob: 45000,
    };
    const OOB_KIND_COOLDOWN_MS = {
        photoTags: 8000,
        sceneBuild: 90000,
        geofence: 480000, // 8 min — matches GachaSwipe locationReconcile
        memoryExtract: 30000,
        fluxConvert: 0,
        identity: 0,
        meowCompile: 0,
        oob: 0,
    };
    const OOB_PROTECTED_KINDS = new Set(['identity', 'meowCompile', 'fluxConvert']);
    let oobChain = Promise.resolve();
    const oobLastRunAt = new Map();
    const sceneCache = new Map();
    const sceneBuildInFlight = new Set();

    const loreTimersByThread = new Map();
    const lastCastPassByThread = new Map();

    const getHeartPageText = (charId) => {
        const list = Array.isArray(state.journalByChar[charId]) ? state.journalByChar[charId] : [];
        const entry = list.find((j) => /heart\s*page/i.test(String(j?.title || j?.id || '')));
        return entry ? String(entry.text || entry.content || '').trim() : '';
    };

    const getActiveSceneLore = (char, messages = []) => {
        const loreEntries = state.lorebookByChar[char?.id] || [];
        if (!Array.isArray(loreEntries) || loreEntries.length === 0) {
            return { activeNpcs: [], activeLocations: [] };
        }
        const matched = matchLorebookEntries(loreEntries, messages.slice(-4), {
            characters: state.characters,
            maxEntries: 6,
            maxChars: 1800,
            enableRecursion: false,
        });
        return {
            activeNpcs: matched.activeNpcs || [],
            activeLocations: matched.activeLocations || [],
        };
    };

    const clearSceneCacheForCharacter = (charId) => {
        const prefix = `${String(charId || '').toLowerCase()}:`;
        for (const key of sceneCache.keys()) {
            if (key.startsWith(prefix)) sceneCache.delete(key);
        }
    };

    const holdOobLaneForMainTurn = () => {
        mainLaneBusyUntil = Date.now() + MAIN_TURN_HOLD_EXPIRE_MS;
        if (inFlightYieldControllers.size > 0) {
            console.log(`[OOB] YIELD TO MASTER — aborting ${inFlightYieldControllers.size} in-flight OOB task(s)`);
            for (const ctrl of inFlightYieldControllers) {
                try { ctrl.abort(); } catch { /* ignore */ }
            }
            inFlightYieldControllers.clear();
        }
    };

    const releaseOobLaneForMainTurn = () => {
        mainLaneBusyUntil = 0;
    };

    const runOobWithRetry = (prompt, {
        kind = 'oob',
        scopeKey = '',
        maxTokens = 768,
        temperature = 0.4,
        maxRetries = 1,
        validate = null,
        jsonSchema = null,
        timeoutMs = null,
        cooldownMs = null,
    } = {}) => {
        const startedOverall = Date.now();
        const cdKey = scopeKey ? `${kind}:${scopeKey}` : kind;
        const effectiveCooldown = cooldownMs !== null ? Math.max(0, Number(cooldownMs)) : (OOB_KIND_COOLDOWN_MS[kind] ?? 30000);
        if (effectiveCooldown > 0 && (Date.now() - (oobLastRunAt.get(cdKey) || 0)) < effectiveCooldown) {
            return Promise.resolve({ ok: false, text: '', raw: '', error: 'cooldown', latencyMs: 0, attempts: [] });
        }
        if (!OOB_PROTECTED_KINDS.has(kind) && isMainTurnActive()) {
            return Promise.resolve({ ok: false, text: '', raw: '', error: 'yielded_to_main', latencyMs: 0, attempts: [] });
        }

        const effectiveTimeout = timeoutMs !== null ? Math.max(3000, Number(timeoutMs)) : (OOB_KIND_TIMEOUT_MS[kind] ?? 45000);

        const exec = async () => {
            if (!OOB_PROTECTED_KINDS.has(kind) && isMainTurnActive()) {
                return { ok: false, text: '', raw: '', error: 'yielded_to_main', latencyMs: Date.now() - startedOverall, attempts: [] };
            }
            oobLastRunAt.set(cdKey, Date.now());
            oobInflightCount += 1;
            state.oobActivity = { kind, active: true, startedAt: Date.now() };
            notifyOnly();
            const attempts = [];
            let curPrompt = String(prompt || '');
            let curMaxTokens = Math.max(256, Number(maxTokens) || 768);
            let lastError = 'empty_reply';
            let lastRaw = '';

            try {
                for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
                    if (!OOB_PROTECTED_KINDS.has(kind) && isMainTurnActive()) {
                        lastError = 'yielded_to_main';
                        break;
                    }
                    const t0 = Date.now();
                    const ctrl = new AbortController();
                    const isYieldable = !OOB_PROTECTED_KINDS.has(kind);
                    if (isYieldable) inFlightYieldControllers.add(ctrl);
                    let timedOut = false;
                    const timer = setTimeout(() => {
                        timedOut = true;
                        try { ctrl.abort(); } catch { /* ignore */ }
                    }, effectiveTimeout);
                    timer.unref?.();

                    try {
                        const raw = await callLlm([{ role: 'user', content: curPrompt }], {
                            maxTokens: curMaxTokens,
                            temperature,
                            isOob: true,
                            signal: ctrl.signal,
                            jsonSchema,
                        });
                        if (isYieldable && isMainTurnActive()) {
                            lastError = 'yielded_to_main';
                            attempts.push({ provider: 'layla', model: kind, lane: 'oob', ok: false, error: lastError, latencyMs: Date.now() - t0 });
                            break;
                        }
                        lastRaw = String(raw || '');
                        const cleaned = stripOobReasoning(lastRaw);
                        const valid = Boolean(cleaned) && (typeof validate !== 'function' || Boolean(validate(cleaned)));
                        const latencyMs = Date.now() - t0;
                        if (valid) {
                            attempts.push({ provider: 'layla', model: kind, lane: 'oob', ok: true, error: '', latencyMs });
                            console.log(`[OOB] ${kind} OK (${latencyMs}ms, attempt ${attempt + 1})`);
                            return { ok: true, text: cleaned, raw: lastRaw, error: '', latencyMs: Date.now() - startedOverall, attempts };
                        }
                        lastError = cleaned ? 'invalid_format' : 'empty_reply';
                        attempts.push({ provider: 'layla', model: kind, lane: 'oob', ok: false, error: lastError, latencyMs });
                        console.log(`[OOB] ${kind} retry (${lastError}, ${latencyMs}ms)`);
                    } catch (err) {
                        const yielded = isYieldable && isMainTurnActive();
                        lastError = yielded
                            ? 'yielded_to_main'
                            : (timedOut ? 'timeout' : (err?.name === 'AbortError' || err?.name === 'LaylaAbortError' ? 'aborted' : String(err?.message || err || 'oob_error')));
                        attempts.push({ provider: 'layla', model: kind, lane: 'oob', ok: false, error: lastError, latencyMs: Date.now() - t0 });
                        console.log(`[OOB] ${kind} error: ${lastError} (${Date.now() - t0}ms)`);
                        if (yielded || lastError === 'aborted') break;
                    } finally {
                        clearTimeout(timer);
                        if (isYieldable) inFlightYieldControllers.delete(ctrl);
                    }
                    curMaxTokens = Math.min(4096, Math.max(1024, curMaxTokens * 2));
                    curPrompt = `${String(prompt || '')}\n\n[RETRY: Keep internal reasoning brief and output ONLY the requested answer immediately.]`;
                }
                return { ok: false, text: '', raw: lastRaw, error: lastError, latencyMs: Date.now() - startedOverall, attempts };
            } finally {
                oobInflightCount = Math.max(0, oobInflightCount - 1);
                if (oobInflightCount === 0) {
                    state.oobActivity = null;
                    notifyOnly();
                }
            }
        };

        const p = oobChain.then(exec, exec);
        oobChain = p.then(() => {}, () => {});
        return p;
    };

    const ensureSceneInBackground = (char, place, recentExcerpt, budgets, scheduleHint = '') => {
        if (!char || !state.settings.slottedCartridges?.oob_glass || !state.settings.oobPhotoTags || isMainTurnActive()) return;
        const daypart = daypartBucket();
        const fp = sceneFingerprint({ charId: char.id, place, daypart });
        if (isSceneFresh(sceneCache.get(fp)) || sceneBuildInFlight.has(fp)) return;
        sceneBuildInFlight.add(fp);
        const ask = buildOobSceneBuildAsk({
            character: char,
            place,
            daypart,
            recentExcerpt,
            envBudget: budgets?.env || 4,
            deepBudget: budgets?.deep || 0,
            scheduleHint,
        });
        runOobWithRetry(ask.message, {
            kind: 'sceneBuild',
            scopeKey: char.id,
            jsonSchema: ask.jsonSchema,
            maxTokens: 512,
            temperature: 0.3,
            maxRetries: 0,
            validate: (t) => Boolean(parseOobSceneBuildResponse(t, { bannedTags: state.settings.imageSettings?.bannedTags })),
        }).then((res) => {
            if (!res.ok) return;
            const parsed = parseOobSceneBuildResponse(res.text, { bannedTags: state.settings.imageSettings?.bannedTags });
            if (!parsed) return;
            sceneCache.delete(fp);
            sceneCache.set(fp, { at: Date.now(), scene: parsed });
            if (sceneCache.size > 8) {
                const oldest = sceneCache.keys().next().value;
                sceneCache.delete(oldest);
            }
        }).catch(() => {}).finally(() => {
            sceneBuildInFlight.delete(fp);
        });
    };

    let perchanceManualStop = false;
    let perchanceSessionDecision = null; // null | 'allowed' | 'declined'

    const getPerchanceCfg = () => {
        const img = state.settings.imageSettings || {};
        return normalizePerchanceConfig({
            slug: img.perchanceSlug || 'gachaswipe-bridge',
            relayChannel: img.perchanceChannel || '',
            stylePreset: img.perchanceStylePreset || 'drawn_anime',
            resolution: img.perchanceResolution || '512x768',
            guidanceScale: img.perchanceGuidance || 7,
            negativePrompt: img.perchanceNegativePrompt || img.negativePrompt || '',
            artStyleSuffix: img.perchanceArtStyleSuffix || '',
            relayConsent: img.perchanceRelayConsent || 'ask',
            relayNeverAskAgain: Boolean(img.perchanceRelayNeverAsk),
        });
    };

    const getPerchanceAuth = () => resolveRelayAuthorization(getPerchanceCfg(), perchanceSessionDecision);

    // Hydrate auto-generated Perchance channel into settings so the UI never displays a blank channel.
    if (!state.settings.imageSettings?.perchanceChannel) {
        const hydratedCfg = getPerchanceCfg();
        if (hydratedCfg.relayChannel) {
            state.settings = mergeSettings(state.settings, {
                imageSettings: { ...(state.settings.imageSettings || {}), perchanceChannel: hydratedCfg.relayChannel },
            });
            saveSettingsLocal(state.settings);
        }
    }

    const syncPerchanceBridge = () => {
        const img = state.settings.imageSettings || {};
        const selectedModel = img.selectedModel || 'auto';
        const isPerchance = selectedModel === PERCHANCE_MODEL_ID || img.backend === 'perchance';
        const cfg = getPerchanceCfg();
        const auth = getPerchanceAuth();
        try {
            configurePerchanceBridge({
                config: cfg,
                selectedImageModel: isPerchance ? PERCHANCE_MODEL_ID : selectedModel,
                relayAuthorized: isPerchance && auth.authorized && !perchanceManualStop,
            });
            state.perchanceStatus = {
                ...getPerchanceBridgeStatus(),
                relayAuthorized: auth.authorized,
                consentRequired: isPerchance && auth.shouldPrompt,
                consentMode: auth.mode,
            };
        } catch {
            // ignore outside browser
        }
    };

    if (typeof window !== 'undefined') {
        try {
            subscribePerchanceBridgeStatus((st) => {
                const auth = getPerchanceAuth();
                const img = state.settings.imageSettings || {};
                const isPerchance = (img.selectedModel || 'auto') === PERCHANCE_MODEL_ID || img.backend === 'perchance';
                state.perchanceStatus = {
                    ...(st || {}),
                    relayAuthorized: auth.authorized,
                    consentRequired: isPerchance && auth.shouldPrompt,
                    consentMode: auth.mode,
                };
                const snap = { ...state };
                for (const fn of listeners) fn(snap);
            });
        } catch { /* ignore */ }
    }

    const generateImage = async (prompt, negativePrompt = '', opts = {}) => {
        const img = state.settings.imageSettings || {};
        const selectedModel = opts.modelId || img.selectedModel || 'auto';
        const isPerchance = selectedModel === PERCHANCE_MODEL_ID || img.backend === 'perchance';
        const effectiveNeg = dedupePromptCsv([negativePrompt, img.negativePrompt].filter(Boolean).join(', '));
        if (isPerchance) {
            perchanceManualStop = false;
            const auth = getPerchanceAuth();
            if (!auth.authorized) {
                throw new Error('Perchance relay awaiting consent. Open Settings > PERCHANCE_CLOUD_BRIDGE > Relay Consent to connect.');
            }
            const mergedNeg = dedupePromptCsv([img.perchanceNegativePrompt, negativePrompt, img.negativePrompt].filter(Boolean).join(', '));
            try {
                configurePerchanceBridge({
                    config: normalizePerchanceConfig({
                        ...getPerchanceCfg(),
                        negativePrompt: mergedNeg,
                    }),
                    selectedImageModel: PERCHANCE_MODEL_ID,
                    relayAuthorized: true,
                });
            } catch { /* ignore */ }
            const res = await generateImageViaPerchance(prompt, opts.onProgress || (() => {}), {
                signal: opts.signal,
            });
            return typeof res === 'string' ? res : (res?.dataUrl || res?.url || res?.image || '');
        }
        if (selectedModel === 'openai-api' || img.backend === 'openai') {
            const baseUrl = String(img.openaiImageBaseUrl || '').trim().replace(/\/+$/, '');
            if (!baseUrl) throw new Error('Set OpenAI Image API Base URL in Settings.');
            const payload = {
                model: img.openaiImageModel || 'gpt-image-1',
                prompt,
                size: img.openaiImageSize || '1024x1024',
                response_format: 'b64_json',
            };
            if (effectiveNeg) payload.negative_prompt = effectiveNeg;
            const resp = await fetch(`${baseUrl}/images/generations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: opts.signal,
            });
            if (!resp.ok) throw new Error(`OpenAI Image HTTP ${resp.status}`);
            const data = await resp.json();
            const item = data?.data?.[0];
            if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
            if (item?.url) return item.url;
            throw new Error('OpenAI Image API returned empty payload.');
        }

        const client = await ensureSdk();
        if (!client?.images?.generateImage) {
            throw new Error('Layla image engine unavailable in browser preview.');
        }
        const modelArg = (selectedModel && selectedModel !== 'auto' && selectedModel !== 'Default (Auto)')
            ? selectedModel
            : undefined;
        // Exact 5-arg Layla SDK 8.0.2+ signature:
        // (prompt, onProgress, img2img_base64?, modelId?, { negativePrompt?, referenceImages?, signal? })
        // NEVER pass negativePrompt into arg 3 (img2img_base64)!
        const useRef = Boolean(img.useReferencePortrait && opts.referenceImageUrl && String(opts.referenceImageUrl).startsWith('data:image/'));
        const res = await client.images.generateImage(
            prompt,
            opts.onProgress || (() => {}),
            undefined,
            modelArg,
            {
                ...(effectiveNeg ? { negativePrompt: effectiveNeg } : {}),
                ...(useRef ? { referenceImages: [opts.referenceImageUrl] } : {}),
                ...(opts.signal ? { signal: opts.signal } : {}),
            },
        );
        // Image-swap KV cache forensics: local diffusion swaps the LLM out of RAM and evicts its KV prefix cache!
        if (warmCacheByThread.size > 0) {
            warmCacheByThread.clear();
            console.log('[CacheProbe] Local Layla image swap — KV prefix cache evicted');
        }
        return typeof res === 'string' ? res : (res?.dataUrl || res?.url || res?.image || '');
    };

    const sendImageForMessage = async (thread, msgId, char, hint = '') => {
        const msgIdx = thread.messages.findIndex((m) => m.id === msgId);
        if (msgIdx < 0) return;
        thread.messages[msgIdx] = {
            ...thread.messages[msgIdx],
            photoStatus: 'generating',
            photoProgress: { directing: true, status: 'OOB DIRECTOR COMPOSING SCENE...', step: 0, totalSteps: 0, percent: 0, error: '' },
        };
        emit();

        const imgSettings = state.settings.imageSettings || {};
        const modelId = imgSettings.selectedModel || 'auto';
        const diag = computeMeowDiagnostic(char);
        const location = diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace;
        const oobTrace = [...(thread.messages[msgIdx].oobTrace || [])];
        let sceneTags = hint || 'warm candid portrait, natural lighting, expressive gaze';
        let parsedTags = null;
        let structuredTags = null;
        let fluxProse = '';
        const style = resolvePromptingStyle(imgSettings);
        const deepPrefs = getDeepPromptPrefsForModel(imgSettings.deepPromptPrefs, modelId);
        const budgets = resolveImageBudgets(deepPrefs);
        const wantFlux = isOobProsePromptingStyle(style);
        const selfieExpected = /\bselfie\b/i.test(`${hint} ${thread.messages.slice(-2).map((m) => m.content || '').join(' ')}`);
        const effectiveExplicitMode = state.settings.slottedCartridges?.late_night
            ? Math.max(0, Math.min(3, Math.floor(Number(state.settings.explicitMode) || 0)))
            : 0;
        const dynamicExplicit = state.settings.dynamicExplicit !== false;
        const recentMessages = thread.messages.slice(-6);
        const recentText = recentMessages.map((m) => String(m.content || '')).join('\n');
        const recentExcerpt = formatRecentDialogueForDirector(recentMessages, 6);
        const fp = sceneFingerprint({ charId: char.id, place: location, daypart: daypartBucket() });
        const cachedScene = sceneCache.get(fp);
        const establishedScene = isSceneFresh(cachedScene) ? cachedScene.scene : null;

        const activeScene = getActiveSceneLore(char, thread.messages);
        const activeNpcs = activeScene.activeNpcs || [];
        const activeLocationLore = (activeScene.activeLocations || [])[0] || null;
        const pinnedOrPresentNpcs = resolveActiveSceneNpcs(char, char.lorebook || [], state.characters || [], Date.now());
        const coStarCandidates = [];
        const seenCand = new Set();
        for (const p of pinnedOrPresentNpcs) {
            const k = p.name.toLowerCase();
            if (!seenCand.has(k)) {
                seenCand.add(k);
                coStarCandidates.push({ ...p, pinned: p.source === 'pinned' });
            }
        }
        for (const npc of activeNpcs) {
            const nName = String(npc?.name || '').trim();
            const k = nName.toLowerCase();
            if (nName && !seenCand.has(k) && coStarCandidates.length < 2) {
                seenCand.add(k);
                const linkedChar = npc?.npcProfile?.linkedCharacterId
                    ? state.characters.find((c) => c.id === npc.npcProfile.linkedCharacterId)
                    : null;
                coStarCandidates.push({
                    loreId: npc.id || '',
                    linkedCharacterId: linkedChar?.id || '',
                    name: nName,
                    coreAppearance: linkedChar?.coreAppearance || npc.coreAppearance || npc.npcProfile?.coreAppearance || '',
                    defaultOutfit: npc.defaultOutfit || npc.npcProfile?.defaultOutfit || '',
                    gender: linkedChar?.gender || '',
                    pinned: false,
                });
            }
        }

        if (state.settings.slottedCartridges?.oob_glass && state.settings.oobPhotoTags && !isMainTurnActive()) {
            const ask = buildOobPhotoTagsAsk({
                character: char,
                userName: state.settings.userName || 'Master',
                recentMessages,
                recentExcerpt,
                hint,
                location,
                wearing: diag.wearing,
                establishedScene,
                activeNpcs,
                coStarCandidates,
                activeLocationLore,
                selfieExpected,
                explicitMode: effectiveExplicitMode,
                dynamicExplicit,
                strictCensor: Boolean(state.settings.strictImageCensor),
                budgets,
                wantDeep: budgets.deep > 0,
                wantSkew: !deepPrefs.alloc,
                wantFlux,
                fluxTokenBudget: budgets.tier,
                style,
                nativeOob: true,
                customInstructions: imgSettings.customOobPromptInstructions,
            });
            const res = await runOobWithRetry(ask.message, {
                kind: 'photoTags',
                scopeKey: char.id,
                jsonSchema: ask.jsonSchema,
                maxTokens: wantFlux ? 2048 : 1024,
                temperature: 0.45,
                maxRetries: 1,
                cooldownMs: 0,
                validate: (t) => Boolean(parseOobPhotoTagsResponse(t)),
            });
            parsedTags = res.ok ? parseOobPhotoTagsResponse(res.text) : null;
            if (parsedTags) {
                if (parsedTags.outfit || parsedTags.pose || parsedTags.environment) {
                    structuredTags = {
                        outfit: parsedTags.outfit,
                        pose: parsedTags.pose,
                        environment: parsedTags.environment,
                    };
                    sceneTags = [parsedTags.outfit, parsedTags.pose, parsedTags.environment].filter(Boolean).join(', ');
                }
                if (parsedTags.fluxPrompt) fluxProse = parsedTags.fluxPrompt;
            }
            oobTrace.push({
                kind: 'photoTags',
                ok: Boolean(parsedTags),
                latencyMs: res.latencyMs,
                prompt: ask.message,
                reply: parsedTags ? res.text : res.raw,
                error: parsedTags ? '' : (res.error || 'invalid_format'),
                attempts: res.attempts,
                ...(wantFlux ? {
                    flux: { enabled: true, style, tokenBudget: budgets.tier, ask: ask.fluxAsk || '', reply: fluxProse || '' },
                } : {}),
            });
            if (!establishedScene) {
                ensureSceneInBackground(char, location, recentExcerpt, budgets, diag.expectedRoutine || '');
            }
        }

        // Resolve active co-star for 2-character image gen (OOB co_star > pinned scenePresence)
        let activeCoStar = null;
        if (parsedTags?.coStar) {
            const cName = String(parsedTags.coStar.name || '').trim().toLowerCase();
            const matchedCand = coStarCandidates.find((c) => c.name.toLowerCase() === cName) || null;
            if (parsedTags.coStar.present && matchedCand) {
                activeCoStar = {
                    ...matchedCand,
                    outfit: parsedTags.coStar.outfit || matchedCand.defaultOutfit || '',
                    pose: parsedTags.coStar.pose || '',
                    framing: parsedTags.coStar.framing || 'side by side',
                    present: true,
                };
                const cIdx = state.characters.findIndex((c) => c.id === char.id);
                if (cIdx >= 0 && !matchedCand.pinned) {
                    state.characters[cIdx] = {
                        ...state.characters[cIdx],
                        scenePresence: setNpcScenePresence(state.characters[cIdx], matchedCand, {
                            present: true,
                            source: 'oob',
                            wearing: activeCoStar.outfit,
                            nowMs: Date.now(),
                        }),
                    };
                }
            } else if (!parsedTags.coStar.present && pinnedOrPresentNpcs[0]?.source === 'oob') {
                const cIdx = state.characters.findIndex((c) => c.id === char.id);
                if (cIdx >= 0) {
                    state.characters[cIdx] = {
                        ...state.characters[cIdx],
                        scenePresence: setNpcScenePresence(state.characters[cIdx], pinnedOrPresentNpcs[0], {
                            present: false,
                        }),
                    };
                }
            }
        } else if (pinnedOrPresentNpcs[0]?.source === 'pinned') {
            activeCoStar = {
                ...pinnedOrPresentNpcs[0],
                outfit: pinnedOrPresentNpcs[0].wearing || pinnedOrPresentNpcs[0].defaultOutfit || '',
                pose: 'standing beside, smiling',
                framing: 'side by side',
                present: true,
            };
        }

        const assembled = assembleImagePrompt({
            character: char,
            structuredTags,
            sceneTags,
            deepTags: parsedTags?.deep || null,
            skew: parsedTags?.skew || null,
            establishedScene,
            activeNpcs,
            coStar: activeCoStar,
            multiCharBreakChunks: imgSettings.multiCharBreakChunks !== false,
            activeLocationLore,
            fluxProse,
            selfieExpected,
            wearing: diag.wearing,
            location,
            recentText,
            explicitMode: effectiveExplicitMode,
            dynamicExplicit,
            enableExplicitAnatomy: state.settings.enableExplicitAnatomy !== false,
            imageSettings: imgSettings,
            modelId,
            strictCensor: Boolean(state.settings.strictImageCensor),
        });

        // Optional Danbooru Tag Canonicalizer (experimental, default OFF; Layla CSV priority + built-in fallback)
        let finalPromptText = assembled.prompt;
        if (imgSettings.danbooruTagCanonicalizer && style !== 'flux') {
            try {
                const isHybrid = style === 'hybrid_perchance' && /\n\n/.test(finalPromptText);
                const [headPart, tailPart] = isHybrid ? finalPromptText.split(/\n\n/, 2) : ['', finalPromptText];
                const snapRes = await canonicalizePromptTagList({
                    tags: isHybrid ? tailPart : finalPromptText,
                    promptingStyle: style,
                    enabled: true,
                    laylaClient: sdk || null,
                    useLaylaTagDb: Boolean(imgSettings.useLaylaTagDb),
                    laylaDictionary: String(imgSettings.laylaTagDictionary || ''),
                    useUnderscores: Boolean(imgSettings.tagFormatUnderscores),
                });
                if (!snapRes.bypassed) {
                    finalPromptText = isHybrid ? `${headPart}\n\n${snapRes.text}` : snapRes.text;
                    if (snapRes.replacements.length > 0) {
                        oobTrace.push({
                            kind: 'tagSnap',
                            ok: true,
                            latencyMs: 0,
                            prompt: `Canonicalized ${snapRes.replacements.length} tag(s)`,
                            reply: snapRes.replacements.map((r) => `${r.from} -> ${r.to} [${r.source}]`).join('\n'),
                            error: '',
                            attempts: 1,
                        });
                    }
                }
            } catch { /* fail-closed */ }
        }

        let lastProgressEmit = 0;
        thread.messages[msgIdx] = {
            ...thread.messages[msgIdx],
            photoProgress: { directing: false, status: 'Dispatching to image engine...', step: 0, totalSteps: 0, percent: 0, error: '' },
        };
        notifyOnly();

        try {
            const dataUrl = await generateImage(finalPromptText, assembled.negativePrompt, {
                referenceImageUrl: char.avatarDataUrl,
                onProgress: (status, step, totalSteps) => {
                    const now = Date.now();
                    if (now - lastProgressEmit < 120 && step < totalSteps) return;
                    lastProgressEmit = now;
                    const sNum = Number(step) || 0;
                    const tNum = Number(totalSteps) || 0;
                    const pct = tNum > 0 ? Math.min(100, Math.round((sNum / tNum) * 100)) : 0;
                    thread.messages[msgIdx] = {
                        ...thread.messages[msgIdx],
                        photoStatus: 'generating',
                        photoProgress: {
                            directing: false,
                            status: String(status || 'Rendering...').slice(0, 100),
                            step: sNum,
                            totalSteps: tNum,
                            percent: pct,
                            error: '',
                        },
                    };
                    notifyOnly();
                },
            });
            const mediaId = await computeMediaIdFromDataUrl(dataUrl);
            if (mediaId) await saveMediaToStore(mediaId, dataUrl);
            thread.messages[msgIdx] = {
                ...thread.messages[msgIdx],
                photoStatus: 'done',
                photoProgress: { directing: false, status: '', step: 0, totalSteps: 0, percent: 100, error: '' },
                imageDataUrl: dataUrl,
                ...(mediaId ? { mediaId } : {}),
                generatedImagePrompt: assembled.prompt,
                oobTrace,
            };
        } catch (err) {
            thread.messages[msgIdx] = {
                ...thread.messages[msgIdx],
                photoStatus: 'error',
                photoProgress: { directing: false, status: '', step: 0, totalSteps: 0, percent: 0, error: String(err?.message || err) },
                generatedImagePrompt: assembled.prompt,
                oobTrace,
            };
            addToast(`Image gen: ${err.message}`);
        }
        thread.updatedAt = Date.now();
        emit();
        pushLiveSync({ threads: [thread] });
    };

    const runOobSideEffects = async (char, thread, assistantMsg) => {
        if (!state.settings.slottedCartridges?.oob_glass || isMainTurnActive()) return;
        const oobTrace = [...(assistantMsg.oobTrace || [])];
        if (state.settings.slottedCartridges?.meow && state.settings.meowGeofenceJudge) {
            const diag = computeMeowDiagnostic(char);
            const useDecision = state.settings.enableDecisionModels !== false && isDecisionAvailable();
            let decidedSame = false;
            if (useDecision && diag.scheduledPlace && diag.liveLocation?.place) {
                const dRes = await askDecision('locationReconcile', {
                    routineProse: diag.expectedRoutine || '',
                    schedPlace: diag.scheduledPlace,
                    ping: diag.liveLocation.place,
                    recentExcerpt: assistantMsg.content || '',
                    canonicalHint: diag.scheduledPlace,
                });
                if (dRes.ok && dRes.data?.verdict === 'same') {
                    decidedSame = true;
                    console.log(`[MEOW] Decision fast-path reconciled ${char.name} -> ${diag.scheduledPlace}`);
                }
            }
            if (!decidedSame) {
                const prompt = buildGeofenceJudgePrompt({
                    characterName: char.name,
                    scheduledPlace: diag.scheduledPlace,
                    currentLocation: diag.liveLocation?.place || '',
                    recentMessages: thread.messages.slice(-6),
                    currentText: assistantMsg.content,
                });
                const res = await runOobWithRetry(prompt, {
                    kind: 'geofence',
                    scopeKey: char.id,
                    jsonSchema: GEOFENCE_JSON_SCHEMA,
                    maxTokens: 512,
                    temperature: 0.1,
                    maxRetries: 1,
                    validate: (t) => /\{[\s\S]*\}/.test(t),
                });
                if (res.error !== 'cooldown' && res.error !== 'yielded_to_main') {
                    oobTrace.push({
                        kind: 'geofence',
                        ok: res.ok,
                        latencyMs: res.latencyMs,
                        prompt,
                        reply: res.ok ? res.text : res.raw,
                        error: res.ok ? '' : res.error,
                        attempts: res.attempts,
                    });
                }
                if (res.ok) {
                    const parsed = parseGeofenceJudgeResponse(res.text);
                    if (parsed.moved && parsed.place) {
                        const cIdx = state.characters.findIndex((c) => c.id === char.id);
                        if (cIdx >= 0) {
                            const prevPlace = state.characters[cIdx].liveLocation?.place || '';
                            state.characters[cIdx] = {
                                ...state.characters[cIdx],
                                liveLocation: { place: parsed.place, source: 'geofence', timestamp: Date.now() },
                                scenePresence: clearOobScenePresenceOnMove(state.characters[cIdx], parsed.place, prevPlace),
                            };
                            clearSceneCacheForCharacter(char.id);
                            console.log(`[MEOW] Geofence moved ${char.name} -> ${parsed.place}`);
                        }
                    }
                }
            }
        }
        if (state.settings.autoMemoryEnabled) {
            const assistantCount = thread.messages.filter((m) => m.role === 'assistant').length;
            const recentLogged = thread.messages.slice(-4).some((m) => Boolean(m.memoryLogged));
            if (!recentLogged && assistantCount > 0 && assistantCount % 5 === 0) {
                const prompt = buildFirstPersonMemoryPrompt({
                    characterName: char.name,
                    userName: state.settings.userName || 'User',
                    messages: thread.messages.slice(-8),
                    locationHint: char.liveLocation?.place || '',
                });
                const res = await runOobWithRetry(prompt, {
                    kind: 'memoryExtract',
                    maxTokens: 768,
                    temperature: 0.35,
                    maxRetries: 1,
                    validate: (t) => Boolean(parseFirstPersonMemoryResponse(t)),
                });
                const parsedMem = res.ok ? parseFirstPersonMemoryResponse(res.text) : null;
                oobTrace.push({
                    kind: 'memoryExtract',
                    ok: Boolean(parsedMem),
                    latencyMs: res.latencyMs,
                    prompt,
                    reply: res.ok ? res.text : res.raw,
                    error: parsedMem ? '' : (res.error || 'invalid_format'),
                    attempts: res.attempts,
                });
                if (parsedMem?.text && !parsedMem.skipped) {
                    const formattedText = formatCanonicalMemoryText({
                        charName: char.name,
                        userName: state.settings.userName || 'Master',
                        location: parsedMem.location || char.liveLocation?.place || 'Around',
                        text: parsedMem.text,
                    });
                    const entry = {
                        id: makeId('mem'),
                        text: formattedText,
                        fact: formattedText,
                        keywords: parsedMem.keywords || [],
                        timestamp: Date.now(),
                        createdAt: Date.now(),
                    };
                    const existing = state.memoriesByChar[char.id] || [];
                    state.memoriesByChar[char.id] = deduplicateMemories([
                        ...existing,
                        entry,
                    ]).kept;
                    assistantMsg.memoryLogged = formattedText;
                    addToast(`MEMORY LOGGED (${char.name})`);
                    writeMemoryToLaylaAsync(char.id, entry, thread.id).catch(() => {});
                    pushLiveSync({ memoryCharIds: [char.id] });
                }
            }
        }
        const soulGrowthGate = shouldEvaluateSoulGrowth(thread.messages, {
            explicitIntent: Boolean(assistantMsg.journalIntentHint),
        });
        if (state.settings.autoMemoryEnabled && soulGrowthGate.shouldRun) {
            const excerpt = thread.messages.slice(-10)
                .map((m) => `${m.role === 'user' ? (state.settings.userName || 'Master') : char.name}: ${String(m.content || '').slice(0, 280)}`)
                .join('\n');
            let skipSoulGrowth = false;
            if (!assistantMsg.journalIntentHint && state.settings.enableDecisionModels !== false && isDecisionAvailable()) {
                const sgGate = await askDecision('soulGrowthPregate', { recentExcerpt: excerpt });
                if (sgGate.ok && sgGate.data?.warrant === false) {
                    skipSoulGrowth = true;
                    console.log(`[SOUL] Decision pregate skipped soulGrowth (${char.name}, score=${sgGate.data.score})`);
                }
            }
            if (!skipSoulGrowth) {
            const existingJ = (state.journalByChar[char.id] || []).slice(0, 5).map((j) => j.text || j.content || '');
            const existingL = (state.lorebookByChar[char.id] || []).map((l) => l.name || '').filter(Boolean);
            const { systemPrompt: gSys, prompt: gUsr } = buildSoulGrowthPrompt({
                character: char,
                userName: state.settings.userName || 'Master',
                recentExcerpt: excerpt,
                heartPage: getHeartPageText(char.id),
                existingJournalTail: existingJ,
                existingLoreNames: existingL,
                bond: char.bond || null,
                intentHint: assistantMsg.journalIntentHint || '',
                locationHint: char.liveLocation?.place || '',
            });
            const sgRes = await runOobWithRetry(`${gSys}\n\n${gUsr}`, {
                kind: 'soulGrowth',
                scopeKey: char.id,
                maxTokens: 900,
                temperature: 0.35,
                maxRetries: 0,
                validate: (t) => Boolean(parseSoulGrowthResponse(t)),
            });
            const sg = sgRes.ok ? parseSoulGrowthResponse(sgRes.text) : null;
            if (sg) {
                if (!sg.shouldUpdate && sg.dimEcho) {
                    const prevEchoes = state.dimEchoesByChar[char.id] || [];
                    const merged = mergeDimEcho(prevEchoes, sg.dimEcho);
                    state.dimEchoesByChar[char.id] = merged.echoes;
                    if (merged.promoted) {
                        const jEntry = { id: makeId('jrnl'), title: new Date().toLocaleDateString(), text: merged.promoted.content, content: merged.promoted.content, tags: merged.promoted.tags, source: 'personal', createdAt: Date.now() };
                        state.journalByChar[char.id] = [jEntry, ...(state.journalByChar[char.id] || [])];
                        assistantMsg.soulUpdate = { charName: char.name, journalContent: jEntry.content, journalTags: jEntry.tags };
                        addToast(`JOURNAL ECHO GRADUATED (${char.name})`);
                    }
                } else if (sg.shouldUpdate) {
                    const su = { charName: char.name, at: Date.now() };
                    if (sg.journalEntry) {
                        const jEntry = { id: makeId('jrnl'), title: new Date().toLocaleDateString(), text: sg.journalEntry.content, content: sg.journalEntry.content, tags: sg.journalEntry.tags, source: 'personal', createdAt: Date.now() };
                        state.journalByChar[char.id] = [jEntry, ...(state.journalByChar[char.id] || [])];
                        su.journalContent = jEntry.content;
                        su.journalTags = jEntry.tags;
                        pushLiveSync({ journalCharIds: [char.id] });
                    }
                    if (sg.loreEntry) {
                        const existingLore = state.lorebookByChar[char.id] || [];
                        if (!existingLore.some((l) => String(l.name || '').toLowerCase() === sg.loreEntry.name.toLowerCase())) {
                            const norm = normalizeLoreEntry(sg.loreEntry);
                            if (norm) {
                                state.lorebookByChar[char.id] = [norm, ...existingLore];
                                su.loreName = norm.name;
                                pushLiveSync({ loreCharIds: [char.id] });
                            }
                        }
                    }
                    if (sg.growthNote || sg.bondUpdate) {
                        const cIdx = state.characters.findIndex((c) => c.id === char.id);
                        if (cIdx >= 0) {
                            const curC = state.characters[cIdx];
                            const nextTraits = sg.growthNote
                                ? Array.from(new Set([...(Array.isArray(curC.growthTraits) ? curC.growthTraits : []), sg.growthNote.trait])).slice(-6)
                                : curC.growthTraits;
                            const nextBond = sg.bondUpdate
                                ? { ...(curC.bond || {}), ...sg.bondUpdate }
                                : curC.bond;
                            state.characters[cIdx] = { ...curC, growthTraits: nextTraits, bond: nextBond, updatedAt: Date.now() };
                            if (sg.growthNote) su.growthTrait = sg.growthNote.trait;
                        }
                    }
                    assistantMsg.soulUpdate = su;
                    addToast(`SOUL UPDATED (${char.name})`);
                }
            }
            }
        }

        // Throttled Cast Sparks / NPC Rolling Profile / Location Auto-Capture (~every 12 turns)
        const totalAsst = thread.messages.filter((m) => m.role === 'assistant').length;
        const lastCastCount = lastCastPassByThread.get(thread.id) || 0;
        if (state.settings.autoMemoryEnabled && totalAsst >= 8 && (totalAsst - lastCastCount) >= 12) {
            lastCastPassByThread.set(thread.id, totalAsst);
            const loreList = state.lorebookByChar[char.id] || [];
            const excerpt = thread.messages.slice(-12)
                .map((m) => `${m.role === 'user' ? (state.settings.userName || 'Master') : char.name}: ${String(m.content || '').slice(0, 260)}`)
                .join('\n');
            let skipCast = false;
            if (state.settings.enableDecisionModels !== false && isDecisionAvailable()) {
                const castGate = await askDecision('castPregate', { recentExcerpt: excerpt });
                if (castGate.ok && castGate.data?.warrant === false) {
                    skipCast = true;
                    console.log(`[SOUL] Decision pregate skipped castExtract (${char.name}, score=${castGate.data.score})`);
                }
            }
            if (!skipCast) {
            const { systemPrompt: cSys, prompt: cUsr } = buildCastAndLocationPrompt({
                charName: char.name,
                userName: state.settings.userName || 'Master',
                recentExcerpt: excerpt,
                existingNpcNames: loreList.filter((l) => l.category === 'npc').map((l) => l.name),
                existingLocationNames: loreList.filter((l) => l.category === 'location').map((l) => l.name),
            });
            const cRes = await runOobWithRetry(`${cSys}\n\n${cUsr}`, {
                kind: 'castExtract',
                scopeKey: char.id,
                maxTokens: 768,
                temperature: 0.25,
                maxRetries: 0,
                validate: (t) => Boolean(parseCastAndLocationResponse(t)),
            });
            const castParsed = cRes.ok ? parseCastAndLocationResponse(cRes.text) : null;
            if (castParsed) {
                let nextLore = [...(state.lorebookByChar[char.id] || [])];
                let loreChanged = false;
                let sparks = [...(state.castSparksByChar[char.id] || [])];
                for (const npcCand of castParsed.npcs) {
                    const idx = nextLore.findIndex((l) => l.category === 'npc' && String(l.name || '').toLowerCase() === npcCand.name.toLowerCase());
                    if (idx >= 0) {
                        const updated = mergeRollingNpcProfile(nextLore[idx], npcCand);
                        if (updated) { nextLore[idx] = updated; loreChanged = true; }
                    } else {
                        const out = mergeCastSpark(sparks, npcCand);
                        sparks = out.sparks;
                        if (out.promoted) {
                            nextLore = [out.promoted, ...nextLore];
                            loreChanged = true;
                            addToast(`NEW NPC LORE: ${out.promoted.name}`);
                        }
                    }
                }
                for (const locCand of castParsed.locations) {
                    if (!nextLore.some((l) => l.category === 'location' && String(l.name || '').toLowerCase() === locCand.name.toLowerCase())) {
                        const norm = normalizeLoreEntry({
                            category: 'location',
                            name: locCand.name,
                            keys: [locCand.name.toLowerCase()],
                            content: `${locCand.visualAnchors}${locCand.atmosphere ? `. ${locCand.atmosphere}` : ''}`,
                            locationProfile: { indoor: locCand.indoor, visualAnchors: locCand.visualAnchors, atmosphere: locCand.atmosphere, linkedMeowPlace: locCand.name },
                        });
                        if (norm) { nextLore = [norm, ...nextLore]; loreChanged = true; }
                    }
                }
                state.castSparksByChar[char.id] = sparks;
                if (loreChanged) {
                    state.lorebookByChar[char.id] = nextLore;
                    pushLiveSync({ loreCharIds: [char.id] });
                }
            }
            }
        }

        // Cloud-only chunk compaction — on warm local Layla, let native llama.cpp context shift run undisturbed.
        if (state.settings.sessionCompactorEnabled !== false && !(isLocalInferenceTier() && warmCacheByThread.get(thread.id))) {
            const cmp = shouldCompactThread(thread.messages, {
                softFloor: 16,
                hardCeiling: isLocalInferenceTier() ? 36 : 50,
                anchoredStart: thread.anchoredStart || 0,
            });
            if (cmp.shouldCompact && cmp.compactEndIndex > (thread.anchoredStart || 0)) {
                const seg = thread.messages.slice(thread.anchoredStart || 0, cmp.compactEndIndex);
                const cmpPrompt = buildCompactionPrompt({
                    existingSummary: thread.summary || '',
                    messages: seg,
                    characterName: char.name,
                });
                const cmpRes = await runOobWithRetry(cmpPrompt, {
                    kind: 'oob',
                    scopeKey: `${char.id}:compact`,
                    maxTokens: 512,
                    temperature: 0.25,
                    maxRetries: 0,
                });
                if (cmpRes.ok) {
                    const summaryText = parseCompactionResponse(cmpRes.text);
                    if (summaryText) {
                        thread.summary = summaryText;
                        thread.anchoredStart = cmp.compactEndIndex;
                        warmCacheByThread.delete(thread.id);
                        sessionFrozenAnchors.delete(thread.id);
                        console.log(`[PayloadAudit] Compacted thread ${thread.id} up to msg #${cmp.compactEndIndex}`);
                    }
                }
            }
        }

        assistantMsg.oobTrace = oobTrace;
        emit();
    };

    saveMediaToStore = async (mediaId, dataUrl) => {
        if (!isValidMediaId(mediaId) || !dataUrl || !String(dataUrl).startsWith('data:image/')) return false;
        if (!mediaCache.has(mediaId)) {
            mediaCache.set(mediaId, dataUrl);
            const client = sdk || await ensureSdk();
            if (client?.db?.executeSql) {
                dbSet(client, `media:${mediaId}`, dataUrl).catch(() => {});
            }
        }
        return true;
    };

    const loadMediaFromStore = async (mediaId) => {
        if (!isValidMediaId(mediaId)) return '';
        if (mediaCache.has(mediaId)) return mediaCache.get(mediaId);
        const client = sdk || await ensureSdk();
        if (client?.db?.executeSql) {
            const row = await dbGet(client, `media:${mediaId}`);
            if (row?.value && typeof row.value === 'string' && row.value.startsWith('data:image/')) {
                mediaCache.set(mediaId, row.value);
                return row.value;
            }
        }
        return '';
    };

    // 2027-01-01 memories-drop fix: this scan is best-effort bookkeeping and
    // must NEVER block sync. One slow/hung host-store IPC here used to wedge
    // the SYNC_MANIFEST handler forever — the phone advertised 1395 memories
    // but never sent them (silently). Budgeted: callers return within ≤4s
    // regardless; the scan itself finishes idempotently in the background.
    const ensureAllLocalMediaIds = createBudgetedTask(
        async () => {
            const inspectMsgs = async (msgs) => {
                for (const m of Array.isArray(msgs) ? msgs : []) {
                    if (!m || typeof m !== 'object') continue;
                    if (m.imageDataUrl && String(m.imageDataUrl).startsWith('data:image/')) {
                        if (!isValidMediaId(m.mediaId)) {
                            const mid = await computeMediaIdFromDataUrl(m.imageDataUrl);
                            if (mid) m.mediaId = mid;
                        }
                        if (isValidMediaId(m.mediaId)) {
                            await saveMediaToStore(m.mediaId, m.imageDataUrl);
                        }
                    } else if (isValidMediaId(m.mediaId) && !mediaCache.has(m.mediaId)) {
                        const loaded = await loadMediaFromStore(m.mediaId);
                        if (loaded) m.imageDataUrl = loaded;
                    }
                }
            };
            for (const t of state.threads) await inspectMsgs(t.messages);
            for (const g of state.groups) await inspectMsgs(g.messages);
        },
        { budgetMs: 4000, cooldownMs: 30_000, label: 'Media-id scan', onLog: (t) => logBridge(t) },
    );

    const hydrateMessageImagesById = (mediaId, dataUrl) => {
        let updated = false;
        for (const t of state.threads) {
            for (const m of t.messages || []) {
                if (m && m.mediaId === mediaId && !m.imageDataUrl) {
                    m.imageDataUrl = dataUrl;
                    m.photoStatus = 'done';
                    updated = true;
                }
            }
        }
        for (const g of state.groups) {
            for (const m of g.messages || []) {
                if (m && m.mediaId === mediaId && !m.imageDataUrl) {
                    m.imageDataUrl = dataUrl;
                    m.photoStatus = 'done';
                    updated = true;
                }
            }
        }
        return updated;
    };

    const isAutoSyncActive = () => (
        Boolean(bridgeWs && bridgeWs.readyState === 1)
        && state.settings.bridgeSettings?.autoSync !== false
        && peerAutoSync !== false
    );

    const buildSyncSummary = (counts = {}) => {
        const parts = [];
        if (counts.threads) parts.push(`${counts.threads} thread(s)`);
        if (counts.groups) parts.push(`${counts.groups} group(s)`);
        if (counts.characters) parts.push(`${counts.characters} char(s)`);
        if (counts.memories) parts.push(`${counts.memories} mem doc(s)`);
        if (counts.lorebook) parts.push(`${counts.lorebook} lore doc(s)`);
        if (counts.journals) parts.push(`${counts.journals} journal(s)`);
        if (counts.soulFiles) parts.push(`${counts.soulFiles} soul file(s)`);
        if (counts.media) parts.push(`${counts.media} img(s)`);
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        return parts.length > 0 ? `${time} · ${parts.join(' · ')}` : `${time} · up to date`;
    };

    const isBridgeOpen = () => (
        Boolean(bridgeMqtt?.isConnected()) ||
        Boolean(bridgeWs && bridgeWs.readyState === 1)
    );

    const sendWireJson = (obj) => {
        if (bridgeMqtt?.isConnected()) {
            bridgeMqtt.sendJson(obj);
            return true;
        }
        if (!bridgeWs || bridgeWs.readyState !== 1) return false;
        try {
            bridgeWs.send(JSON.stringify(obj));
            return true;
        } catch {
            return false;
        }
    };

    const threadToWire = (t) => {
        const msgs = (Array.isArray(t?.messages) ? t.messages : []).map(normalizeMessageForSync).filter(Boolean);
        const fallbackTs = Number(t?.updatedAt) > 0 ? Math.round(Number(t.updatedAt)) : Date.now();
        const firstMsgTs = msgs.length > 0 ? Math.min(...msgs.map((m) => (Number(m.ts) > 0 ? m.ts : fallbackTs))) : fallbackTs;
        const createdAt = Number(t?.createdAt) > 0 ? Math.round(Number(t.createdAt)) : Math.min(fallbackTs, firstMsgTs);
        return {
            ...t,
            createdAt,
            updatedAt: Math.max(fallbackTs, createdAt),
            messages: msgs,
        };
    };

    const groupToWire = (g) => ({
        ...g,
        messages: (Array.isArray(g?.messages) ? g.messages : []).map(normalizeMessageForSync).filter(Boolean),
    });

    const sendChunkedSyncDelta = (payload = {}, msgType = BRIDGE_MSG.SYNC_DELTA) => {
        const chunks = chunkSyncDeltaPayload(payload);
        let ok = true;
        for (const chunk of chunks) {
            if (!sendWireJson({ type: msgType, ...chunk })) ok = false;
        }
        return ok;
    };

    const pumpMediaPullQueue = () => {
        if (mediaPullBusy || !bridgeWs || bridgeWs.readyState !== 1) return;
        const nextId = mediaPullQueue.shift();
        if (!nextId) return;
        mediaPullBusy = true;
        sendWireJson({ type: BRIDGE_MSG.SYNC_MEDIA_GET, mediaId: nextId });
        setTimeout(() => {
            if (mediaPullBusy) {
                mediaPullBusy = false;
                pumpMediaPullQueue();
            }
        }, 12_000);
    };

    const enqueueMediaPull = (mediaIds = []) => {
        for (const rawId of Array.isArray(mediaIds) ? mediaIds : []) {
            const id = String(rawId || '').trim();
            if (!isValidMediaId(id) || mediaCache.has(id) || mediaPullQueuedSet.has(id)) continue;
            mediaPullQueuedSet.add(id);
            mediaPullQueue.push(id);
        }
        pumpMediaPullQueue();
    };

    const collectMissingMediaFromRecords = (threads = [], groups = []) => {
        const missing = [];
        for (const rec of [...threads, ...groups]) {
            for (const m of Array.isArray(rec?.messages) ? rec.messages : []) {
                const mid = String(m?.mediaId || '').trim();
                if (isValidMediaId(mid) && !mediaCache.has(mid)) missing.push(mid);
            }
        }
        if (missing.length > 0) enqueueMediaPull(missing);
    };

    const buildLocalFullManifest = () => buildFullSyncManifest({
        deviceId,
        threads: state.threads,
        groups: state.groups,
        characters: state.characters,
        memoriesByChar: state.memoriesByChar,
        lorebookByChar: state.lorebookByChar,
        journalByChar: state.journalByChar,
        soulFilesByChar: state.soulFilesByChar,
        mediaIds: [...mediaCache.keys()],
    });

    const triggerFullSync = async ({ replyExpected = true, manual = false } = {}) => {
        if (!bridgeWs || bridgeWs.readyState !== 1) {
            if (manual) addToast('Connect to VS Code Den first.');
            return false;
        }
        if (!manual && !isAutoSyncActive()) return false;
        state.bridgeStatus = { ...state.bridgeStatus, syncing: true };
        notifyOnly();
        await ensureAllLocalMediaIds();
        const manifest = buildLocalFullManifest();
        sendWireJson({
            type: BRIDGE_MSG.SYNC_MANIFEST,
            manifest,
            replyExpected: Boolean(replyExpected),
            manual: Boolean(manual),
            ts: Date.now(),
        });
        logBridge(manual ? 'Manual full sync started...' : 'Auto-sync manifest sent to Den.');
        return true;
    };

    pushLiveSync = ({
        threads = [],
        groups = [],
        characters = [],
        memoryCharIds = [],
        loreCharIds = [],
        journalCharIds = [],
    } = {}) => {
        if (applyingRemoteSync || !isAutoSyncActive()) return;
        const payload = {};
        if (threads.length) payload.threads = threads.filter(Boolean).map(threadToWire);
        if (groups.length) payload.groups = groups.filter(Boolean).map(groupToWire);
        if (characters.length) payload.characters = characters.filter(Boolean);
        if (memoryCharIds.length) {
            payload.memories = {};
            for (const cid of memoryCharIds) payload.memories[cid] = slimMemoriesForSync(state.memoriesByChar[cid] || []);
        }
        if (loreCharIds.length) {
            payload.lorebook = {};
            for (const cid of loreCharIds) payload.lorebook[cid] = state.lorebookByChar[cid] || [];
        }
        if (journalCharIds.length) {
            payload.journals = {};
            for (const cid of journalCharIds) payload.journals[cid] = state.journalByChar[cid] || [];
        }
        if (Object.keys(payload).length > 0) {
            sendChunkedSyncDelta(payload, BRIDGE_MSG.SYNC_PUSH);
        }
    };

    const handleSyncMessage = async (msg) => {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === BRIDGE_MSG.SYNC_MANIFEST && msg.manifest) {
            await ensureAllLocalMediaIds();
            const localManifest = buildLocalFullManifest();
            const diff = diffFullSyncManifests(localManifest, msg.manifest);

            // Request missing structured records from Den
            if (
                diff.wantThreads.length ||
                diff.wantGroups.length ||
                diff.wantCharacters.length ||
                diff.wantMemories.length ||
                diff.wantLorebooks.length ||
                diff.wantJournals.length ||
                diff.wantSoulFiles.length
            ) {
                sendWireJson({
                    type: BRIDGE_MSG.SYNC_REQUEST,
                    threads: diff.wantThreads,
                    groups: diff.wantGroups,
                    characters: diff.wantCharacters,
                    memories: diff.wantMemories,
                    lorebook: diff.wantLorebooks,
                    journals: diff.wantJournals,
                    soulFiles: diff.wantSoulFiles,
                });
            }
            if (diff.wantMedia.length > 0) enqueueMediaPull(diff.wantMedia);

            // Do NOT proactively push SYNC_DELTA during SYNC_MANIFEST — each peer pulls what it
            // needs once via SYNC_REQUEST, preventing duplicate multi-MB transfers per sync.

            if (msg.replyExpected !== false) {
                sendWireJson({
                    type: BRIDGE_MSG.SYNC_MANIFEST,
                    manifest: localManifest,
                    replyExpected: false,
                    ts: Date.now(),
                });
            }

            const totalChanged = diff.wantThreads.length + diff.pushThreads.length
                + diff.wantGroups.length + diff.pushGroups.length
                + diff.wantCharacters.length + diff.pushCharacters.length
                + diff.wantMemories.length + diff.pushMemories.length
                + diff.wantLorebooks.length + diff.pushLorebooks.length
                + diff.wantJournals.length + diff.pushJournals.length
                + diff.wantSoulFiles.length
                + diff.wantMedia.length;
            if (totalChanged === 0) {
                state.bridgeStatus = {
                    ...state.bridgeStatus,
                    syncing: false,
                    lastSyncAt: Date.now(),
                    lastSyncSummary: buildSyncSummary({}),
                };
                emit();
            }
            return;
        }

        if (msg.type === BRIDGE_MSG.SYNC_REQUEST) {
            await ensureAllLocalMediaIds();
            const payload = {};
            if (Array.isArray(msg.threads) && msg.threads.length) {
                const tSet = new Set(msg.threads);
                const list = state.threads.filter((t) => tSet.has(t.id)).map(threadToWire);
                if (list.length) payload.threads = list;
            }
            if (Array.isArray(msg.groups) && msg.groups.length) {
                const gSet = new Set(msg.groups);
                const list = state.groups.filter((g) => gSet.has(g.id)).map(groupToWire);
                if (list.length) payload.groups = list;
            }
            if (Array.isArray(msg.characters) && msg.characters.length) {
                const cSet = new Set(msg.characters);
                const list = state.characters.filter((c) => cSet.has(c.id));
                if (list.length) payload.characters = list;
            }
            if (Array.isArray(msg.memories) && msg.memories.length) {
                payload.memories = Object.fromEntries(msg.memories.map((cid) => [cid, slimMemoriesForSync(state.memoriesByChar[cid] || [])]));
            }
            if (Array.isArray(msg.lorebook) && msg.lorebook.length) {
                payload.lorebook = Object.fromEntries(msg.lorebook.map((cid) => [cid, state.lorebookByChar[cid] || []]));
            }
            if (Array.isArray(msg.journals) && msg.journals.length) {
                payload.journals = Object.fromEntries(msg.journals.map((cid) => [cid, state.journalByChar[cid] || []]));
            }
            if (Object.keys(payload).length > 0) sendChunkedSyncDelta(payload, BRIDGE_MSG.SYNC_DELTA);
            return;
        }

        if (msg.type === BRIDGE_MSG.SYNC_DELTA || msg.type === BRIDGE_MSG.SYNC_PUSH) {
            const counts = { threads: 0, groups: 0, characters: 0, memories: 0, lorebook: 0, journals: 0, soulFiles: 0, media: 0 };
            const branchPushBacks = [];
            let changed = false;
            applyingRemoteSync = true;
            try {
                if (Array.isArray(msg.characters) && msg.characters.length) {
                    const cMap = new Map(state.characters.map((c) => [c.id, c]));
                    for (const rc of msg.characters) {
                        if (!rc?.id) continue;
                        const merged = mergeCharactersNonDestructive(cMap.get(rc.id), rc);
                        if (!merged) continue;
                        cMap.set(merged.id, merged);
                        counts.characters += 1;
                        changed = true;
                    }
                    state.characters = [...cMap.values()];
                }
                const touchedThreads = [];
                if (Array.isArray(msg.threads) && msg.threads.length) {
                    const tMap = new Map(state.threads.map((t) => [t.id, t]));
                    for (const rt of msg.threads) {
                        if (!rt?.id) continue;
                        const res = reconcileThreadWithBranchSplit(tMap.get(rt.id), rt, {
                            resolveMediaUrl: (mid) => mediaCache.get(mid) || '',
                        });
                        if (!res.thread) continue;
                        tMap.set(res.thread.id, res.thread);
                        touchedThreads.push(res.thread);
                        counts.threads += 1;
                        changed = true;
                        if (res.archivedBranch) {
                            const prevBranch = tMap.get(res.archivedBranch.id);
                            const savedBranch = prevBranch
                                ? mergeThreadsNonDestructive(prevBranch, res.archivedBranch, {
                                    resolveMediaUrl: (mid) => mediaCache.get(mid) || '',
                                })
                                : res.archivedBranch;
                            tMap.set(savedBranch.id, savedBranch);
                            touchedThreads.push(savedBranch);
                            counts.threads += 1;
                            logBridge(`Branch split: ${res.thread.id} -> ${savedBranch.id}`);
                            if (res.branched && res.winnerSide === 'local') {
                                branchPushBacks.push(res.thread, savedBranch);
                            }
                        }
                    }
                    state.threads = [...tMap.values()].sort(compareThreadPriority);
                }
                const touchedGroups = [];
                if (Array.isArray(msg.groups) && msg.groups.length) {
                    const gMap = new Map(state.groups.map((g) => [g.id, g]));
                    for (const rg of msg.groups) {
                        if (!rg?.id) continue;
                        const merged = mergeGroupsNonDestructive(gMap.get(rg.id), rg, {
                            resolveMediaUrl: (mid) => mediaCache.get(mid) || '',
                        });
                        if (!merged) continue;
                        gMap.set(merged.id, merged);
                        touchedGroups.push(merged);
                        counts.groups += 1;
                        changed = true;
                    }
                    state.groups = [...gMap.values()].sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
                }
                if (msg.memories && typeof msg.memories === 'object') {
                    const touchedMems = [];
                    for (const [cid, remoteMem] of Object.entries(msg.memories)) {
                        state.memoriesByChar[cid] = toGachaMemoriesList(mergeMemoriesNonDestructive(state.memoriesByChar[cid], remoteMem));
                        counts.memories += 1;
                        touchedMems.push(cid);
                        changed = true;
                    }
                    if (laylaLtmAvailable) {
                        for (const cid of touchedMems) {
                            syncCharacterMemoriesInternal(cid, { force: true, pushLocal: true }).catch(() => {});
                        }
                    }
                }
                if (msg.lorebook && typeof msg.lorebook === 'object') {
                    for (const [cid, remoteLore] of Object.entries(msg.lorebook)) {
                        state.lorebookByChar[cid] = mergeLorebooksNonDestructive(state.lorebookByChar[cid], remoteLore);
                        counts.lorebook += 1;
                        changed = true;
                    }
                }
                if (msg.journals && typeof msg.journals === 'object') {
                    for (const [cid, remoteJournal] of Object.entries(msg.journals)) {
                        state.journalByChar[cid] = toGachaJournalList(mergeJournalsNonDestructive(state.journalByChar[cid], remoteJournal));
                        counts.journals += 1;
                        changed = true;
                    }
                }
                if (msg.soulFiles && typeof msg.soulFiles === 'object') {
                    for (const [cid, remoteFiles] of Object.entries(msg.soulFiles)) {
                        state.soulFilesByChar[cid] = mergeSoulFilesNonDestructive(state.soulFilesByChar[cid], remoteFiles);
                        counts.soulFiles += 1;
                        changed = true;
                    }
                }
                if (!state.activeCharacterId && state.characters.length > 0) {
                    const mika = state.characters.find((c) => c.id === 'mika');
                    state.activeCharacterId = mika ? 'mika' : state.characters[0].id;
                }
                if (!state.activeThreadId && state.threads.length > 0) {
                    const preferred = pickCanonicalThreadForCharacter(state.threads, state.activeCharacterId) || state.threads[0];
                    state.activeThreadId = preferred?.id || '';
                } else if (!state.isStreaming && !isMainTurnActive() && touchedThreads.length > 0 && state.activeCharacterId) {
                    const canonical = pickCanonicalThreadForCharacter(state.threads, state.activeCharacterId);
                    if (canonical && canonical.id !== state.activeThreadId) {
                        state.activeThreadId = canonical.id;
                        changed = true;
                    }
                }
                if (touchedThreads.length || touchedGroups.length) {
                    collectMissingMediaFromRecords(touchedThreads, touchedGroups);
                }
            } finally {
                applyingRemoteSync = false;
            }
            if (branchPushBacks.length > 0) {
                pushLiveSync({ threads: branchPushBacks });
            }
            if (changed) {
                const summary = buildSyncSummary(counts);
                state.bridgeStatus = {
                    ...state.bridgeStatus,
                    syncing: mediaPullBusy,
                    lastSyncAt: Date.now(),
                    lastSyncSummary: summary,
                };
                logBridge(`Synced: ${summary}`);
                emit();
                if (msg.type === BRIDGE_MSG.SYNC_DELTA && syncToastPending) {
                    // ✨ ONE-SHOT LAW: exactly one 'SYNCED' confirmation per bridge connection.
                    syncToastPending = false;
                    addToast(`SYNCED WITH ${String(state.bridgeStatus.hostName || 'DEN').toUpperCase()}`);
                }
            }
            return;
        }

        if (msg.type === BRIDGE_MSG.SYNC_MEDIA_GET && msg.mediaId) {
            const mid = String(msg.mediaId);
            const dataUrl = await loadMediaFromStore(mid);
            const parsed = parseDataUrlToBase64(dataUrl);
            if (parsed) {
                sendWireJson({
                    type: BRIDGE_MSG.SYNC_MEDIA_DATA,
                    mediaId: mid,
                    mime: parsed.mime,
                    base64: parsed.base64,
                });
            }
            return;
        }

        if (msg.type === BRIDGE_MSG.SYNC_MEDIA_DATA && msg.mediaId && msg.base64) {
            const mid = String(msg.mediaId);
            const mime = String(msg.mime || 'image/png');
            const cleanB64 = String(msg.base64).replace(/^data:image\/[^;]+;base64,/i, '').replace(/\s+/g, '');
            const dataUrl = `data:${mime};base64,${cleanB64}`;
            await saveMediaToStore(mid, dataUrl);
            const hydrated = hydrateMessageImagesById(mid, dataUrl);
            mediaPullQueuedSet.delete(mid);
            mediaPullBusy = false;
            if (mediaPullQueue.length === 0) {
                state.bridgeStatus = { ...state.bridgeStatus, syncing: false, lastSyncAt: Date.now() };
            }
            if (hydrated || mediaPullQueue.length === 0) emit();
            if (mediaPullQueue.length > 0) pumpMediaPullQueue();
        }
    };

    const buildGachaSoulBundleV2 = () => {
        const records = state.characters.map((c) => buildCanonicalSoulCharacterRecord({
            character: c,
            memories: state.memoriesByChar[c.id] || [],
            journal: state.journalByChar[c.id] || [],
            lorebook: state.lorebookByChar[c.id] || [],
            soulFiles: state.soulFilesByChar[c.id] || [],
            appOrigin: 'gachachat',
        }));
        return buildSoulSyncBundleV2({
            characters: records,
            deviceId,
            appOrigin: 'gachachat',
            includeThreads: false,
        });
    };

    const mergeIncomingGachaSoulBundleV2 = (bundle) => {
        if (!bundle?.characters) return { mergedCount: 0, addedCount: 0 };
        let mergedCount = 0;
        let addedCount = 0;
        const byId = new Map(state.characters.map((c) => [c.id, c]));
        for (const remoteRec of Object.values(bundle.characters)) {
            if (!remoteRec?.identity) continue;
            const existing = state.characters.find((c) => (
                c.id === remoteRec.sourceId ||
                c.id === remoteRec.canonicalId ||
                c.name?.toLowerCase() === remoteRec.identity.name?.toLowerCase()
            ));
            const localRec = existing ? buildCanonicalSoulCharacterRecord({
                character: existing,
                memories: state.memoriesByChar[existing.id] || [],
                journal: state.journalByChar[existing.id] || [],
                lorebook: state.lorebookByChar[existing.id] || [],
                soulFiles: state.soulFilesByChar[existing.id] || [],
                appOrigin: 'gachachat',
            }) : null;
            const merged = mergeCanonicalSoulCharacter(localRec, remoteRec);
            const charId = existing?.id || remoteRec.sourceId || remoteRec.canonicalId;
            const nextChar = {
                ...(existing || {}),
                id: charId,
                name: merged.identity.name || existing?.name || 'Companion',
                subtitle: merged.identity.subtitle || existing?.subtitle || '',
                description: merged.identity.description || existing?.description || '',
                personality: merged.identity.personality || existing?.personality || '',
                scenario: merged.identity.scenario || existing?.scenario || '',
                first_mes: merged.identity.first_mes || existing?.first_mes || '',
                alternate_greetings: merged.identity.alternate_greetings || existing?.alternate_greetings || [],
                coreAppearance: merged.identity.coreAppearance || existing?.coreAppearance || '',
                defaultOutfits: merged.identity.defaultOutfits || existing?.defaultOutfits || [],
                meowRoutine: merged.identity.meowRoutine || existing?.meowRoutine || null,
                meowClosetOverride: merged.identity.meowClosetOverride || existing?.meowClosetOverride || '',
                liveLocation: merged.identity.liveLocation || existing?.liveLocation || null,
                avatarDataUrl: merged.identity.avatarDataUrl || existing?.avatarDataUrl || '',
                favorite: Boolean(merged.identity.favorite),
                mood: merged.identity.mood || existing?.mood || 'CALM',
                laylaCharacterId: merged.identity.laylaCharacterId || existing?.laylaCharacterId || '',
                laylaCardName: merged.identity.laylaCardName || existing?.laylaCardName || '',
                laylaLinkedAt: merged.identity.laylaLinkedAt || existing?.laylaLinkedAt || 0,
                laylaSyncIgnored: Boolean(merged.identity.laylaSyncIgnored),
                laylaSyncUnlinked: Boolean(merged.identity.laylaSyncUnlinked),
                updatedAt: merged.updatedAt,
            };
            byId.set(charId, nextChar);
            state.memoriesByChar[charId] = merged.memories;
            state.journalByChar[charId] = merged.journal;
            state.lorebookByChar[charId] = merged.lorebook;
            if (merged.soulFiles?.length) state.soulFilesByChar[charId] = merged.soulFiles;
            if (existing) mergedCount += 1;
            else addedCount += 1;
        }
        state.characters = [...byId.values()];
        if (laylaLtmAvailable) {
            for (const cid of byId.keys()) {
                syncCharacterMemoriesInternal(cid, { force: true, pushLocal: true }).catch(() => {});
            }
        }
        return { mergedCount, addedCount };
    };

    const triggerSoulBundleSync = ({ replyExpected = true } = {}) => {
        if (!isBridgeOpen()) return false;
        const bundle = buildGachaSoulBundleV2();
        const count = Object.keys(bundle.characters || {}).length;
        state.bridgeStatus = { ...state.bridgeStatus, syncing: true };
        emit();
        logBridge(`Sending ${count} soul(s) over live bridge...`);
        return sendWireJson({
            type: BRIDGE_MSG.SOUL_SYNC_BUNDLE,
            bundle,
            replyExpected,
            ts: Date.now(),
        });
    };

    const sendBridgeHello = () => {
        if (!isBridgeOpen()) return false;
        const bs = state.settings.bridgeSettings || {};
        return sendWireJson({
            type: BRIDGE_MSG.HELLO,
            deviceId,
            deviceName: 'GachaChat (Layla)',
            appOrigin: 'gachachat',
            appVersion: '1.6.4',
            scope: 'all',
            autoSync: bs.autoSync !== false,
            exposeLlm: bs.exposeLlm !== false,
            exposeGpu: bs.exposeGpu !== false,
            exposeTts: bs.exposeTts !== false,
            imageModels: state.laylaImageModels || [],
            llmEngines: state.laylaEngines || [],
            ttsVoices: state.laylaTtsVoices || [],
        });
    };

    const handleBridgeWireMessage = async (msg) => {
        if (!msg || typeof msg !== 'object') return;
        const bs = state.settings.bridgeSettings || {};
        if (msg.type === BRIDGE_MSG.PING) {
            sendWireJson({ type: BRIDGE_MSG.PONG, ts: Date.now() });
            return;
        }
        if (msg.type === BRIDGE_MSG.HOST_HELLO) {
            peerAutoSync = msg.autoSync !== false;
            const hostName = String(msg.hostName || 'VS Code Den');
            const hubKind = String(msg.hubKind || 'vscode-den');
            state.bridgeStatus = { ...state.bridgeStatus, peerAutoSync, hostName, hubKind };
            const cleanHost = String(bs.host || (isMqttTargetSettings(bs) ? 'mqtt-bridge' : '')).trim();
            const pairingCode = normalizePairingCode(bs.pairingCode);
            if (cleanHost && pairingCode) {
                const routeType = isMqttTargetSettings(bs) ? 'mqtt_wss' : classifyRouteType(cleanHost);
                const nextConns = upsertBridgeConnection(state.settings.bridgeConnections || [], {
                    name: hostName,
                    pairingCode,
                    routes: [{ type: routeType, host: cleanHost, port: Number(bs.port) || (routeType === 'mqtt_wss' ? 8084 : 8794) }],
                    lastConnectedAt: Date.now(),
                    preserveExistingName: true,
                });
                state.settings = { ...state.settings, bridgeConnections: nextConns };
                persistSettingsNow();
            }
            logBridge(`Linked with ${hostName}`);
            if (bs.autoSync !== false && peerAutoSync) {
                if (hubKind === 'gachaswipe-web' || isMqttTargetSettings(bs)) {
                    triggerSoulBundleSync({ replyExpected: true });
                } else {
                    triggerFullSync({ replyExpected: true, manual: false }).catch(() => {});
                }
            }
            notifyOnly();
        } else if (
            msg.type === BRIDGE_MSG.SYNC_MANIFEST ||
            msg.type === BRIDGE_MSG.SYNC_REQUEST ||
            msg.type === BRIDGE_MSG.SYNC_DELTA ||
            msg.type === BRIDGE_MSG.SYNC_PUSH ||
            msg.type === BRIDGE_MSG.SYNC_MEDIA_GET ||
            msg.type === BRIDGE_MSG.SYNC_MEDIA_DATA
        ) {
            handleSyncMessage(msg).catch((err) => logBridge(`Sync error: ${err.message}`));
        } else if (msg.type === BRIDGE_MSG.SOUL_SYNC_REQUEST) {
            triggerSoulBundleSync({ replyExpected: false });
        } else if (msg.type === BRIDGE_MSG.SOUL_SYNC_BUNDLE) {
            try {
                const { mergedCount, addedCount } = mergeIncomingGachaSoulBundleV2(msg.bundle);
                const summary = `${mergedCount} merged · ${addedCount} added`;
                state.bridgeStatus = { ...state.bridgeStatus, syncing: false, lastSyncAt: Date.now(), lastSyncSummary: summary };
                logBridge(`SoulSync merged: ${summary}`);
                sendWireJson({ type: BRIDGE_MSG.SOUL_SYNC_ACK, updatedCount: mergedCount, addedCount, ts: Date.now() });
                if (msg.replyExpected) {
                    const bundle = buildGachaSoulBundleV2();
                    sendWireJson({ type: BRIDGE_MSG.SOUL_SYNC_BUNDLE, bundle, replyExpected: false, ts: Date.now() });
                }
                if (syncToastPending) {
                    syncToastPending = false;
                    addToast(`Synced with ${state.bridgeStatus.hostName || 'Bridge Hub'}`);
                }
                emit();
            } catch (err) {
                state.bridgeStatus = { ...state.bridgeStatus, syncing: false };
                logBridge(`SoulSync error: ${err?.message || err}`);
                emit();
            }
        } else if (msg.type === BRIDGE_MSG.SOUL_SYNC_ACK) {
            const summary = `${Number(msg.updatedCount) || 0} merged · ${Number(msg.addedCount) || 0} added`;
            state.bridgeStatus = { ...state.bridgeStatus, syncing: false, lastSyncAt: Date.now(), lastSyncSummary: summary };
            logBridge(`Hub acknowledged sync (${summary}).`);
            notifyOnly();
        } else if (msg.type === BRIDGE_MSG.RPC_ABORT) {
            if (abortCtrl) abortCtrl.abort();
            sdk?.chat?.cancel?.().catch?.(() => {});
            state.isStreaming = false;
            state.streamingText = '';
            emit();
            logBridge(`Aborted request (${msg.requestId || '?'})`);
        } else if (msg.type === BRIDGE_MSG.RPC_IMAGE_GEN && bs.exposeGpu !== false) {
            const requestId = msg.requestId || msg.id || '';
            logBridge(`IMAGE_GEN RPC: ${String(msg.prompt || '').slice(0, 48)}...`);
            try {
                const dataUrl = await generateImage(msg.prompt, msg.negativePrompt || '', {
                    modelId: msg.modelId && msg.modelId !== 'auto' ? msg.modelId : undefined,
                    referenceImageUrl: Array.isArray(msg.referenceImages) ? msg.referenceImages[0] : undefined,
                    onProgress: (status, step, totalSteps) => {
                        sendWireJson({
                            type: BRIDGE_MSG.RPC_IMAGE_PROGRESS,
                            requestId,
                            status: String(status || 'Rendering...'),
                            step: Number(step) || 0,
                            totalSteps: Number(totalSteps) || 0,
                        });
                    },
                });
                sendWireJson({
                    type: BRIDGE_MSG.RPC_IMAGE_RESULT,
                    requestId,
                    ok: true,
                    image: dataUrl,
                    modelId: String(msg.modelId || ''),
                });
                logBridge(`IMAGE_GEN done (${requestId})`);
            } catch (err) {
                sendWireJson({
                    type: BRIDGE_MSG.RPC_IMAGE_RESULT,
                    requestId,
                    ok: false,
                    error: err.message,
                });
                logBridge(`IMAGE_GEN error: ${err.message}`);
            }
        } else if (msg.type === BRIDGE_MSG.RPC_OOB_ASK && bs.exposeLlm !== false) {
            const requestId = msg.requestId || msg.id || '';
            const requestedEngine = String(msg.engine || msg.model || '').trim();
            const prevEngine = state.settings?.selectedLlmEngine || 'Default (Auto)';
            let switchedEngine = false;
            logBridge(`OOB RPC (${requestId}${requestedEngine ? ` · ${requestedEngine}` : ''})`);
            try {
                const client = await ensureSdk();
                if (requestedEngine && requestedEngine !== 'Default (Auto)' && requestedEngine !== 'layla-default' && requestedEngine !== prevEngine) {
                    try {
                        if (client?.chat?.setInferenceEngine) {
                            const r = await client.chat.setInferenceEngine(requestedEngine);
                            if (r && r.success !== false) switchedEngine = true;
                            else logBridge(`OOB engine switch warning (${requestedEngine}): ${r?.error || 'failed'}`);
                        }
                    } catch (engErr) {
                        logBridge(`OOB engine switch error (${requestedEngine}): ${engErr.message}`);
                    }
                }
                let text = '';
                const timeoutMs = Math.max(10000, Math.min(180000, Number(msg.timeoutMs) || 60000));
                const rpcCtrl = new AbortController();
                const rpcTimer = setTimeout(() => { try { rpcCtrl.abort(); } catch { /* ignore */ } }, timeoutMs);
                try {
                    if (Array.isArray(msg.messages) && msg.messages.length > 0) {
                        text = await callLlm(msg.messages, {
                            stream: false,
                            signal: rpcCtrl.signal,
                        });
                    } else if (typeof client?.contextual?.sendOutOfBandMessage === 'function' && msg.message) {
                        text = await client.contextual.sendOutOfBandMessage(msg.message, {
                            imageBase64: msg.imageBase64 || undefined,
                            signal: rpcCtrl.signal,
                        });
                    } else {
                        text = await callLlm([{ role: 'user', content: String(msg.message || '') }], {
                            stream: false,
                            signal: rpcCtrl.signal,
                        });
                    }
                } finally {
                    clearTimeout(rpcTimer);
                }
                sendWireJson({
                    type: BRIDGE_MSG.RPC_OOB_RESULT,
                    requestId,
                    ok: true,
                    text: String(text || ''),
                    model: requestedEngine || prevEngine || 'layla-local',
                });
            } catch (err) {
                sendWireJson({ type: BRIDGE_MSG.RPC_OOB_RESULT, requestId, ok: false, error: err.message });
            } finally {
                if (switchedEngine && sdk?.chat?.setInferenceEngine) {
                    try { await sdk.chat.setInferenceEngine(prevEngine); } catch { /* ignore */ }
                }
            }
        } else if (msg.type === BRIDGE_MSG.RPC_TTS_GEN && bs.exposeTts !== false) {
            const requestId = msg.requestId || msg.id || '';
            logBridge(`TTS RPC (${requestId})`);
            try {
                const client = await ensureSdk();
                if (!client?.tts?.generateVoiceToFile) throw new Error('TTS unavailable on device');
                const gen = await client.tts.generateVoiceToFile(msg.voiceId || '', String(msg.text || ''));
                if (!gen?.success || !gen?.filename) throw new Error(gen?.error || 'TTS failed');
                let audioBase64 = '';
                if (client.utils?.readFile) {
                    const rf = await client.utils.readFile(gen.filename);
                    audioBase64 = rf?.content_base64 || rf?.data || '';
                }
                if (!audioBase64) throw new Error('Could not read generated TTS audio');
                sendWireJson({ type: BRIDGE_MSG.RPC_TTS_RESULT, requestId, ok: true, audioBase64, mime: 'audio/wav' });
            } catch (err) {
                sendWireJson({ type: BRIDGE_MSG.RPC_TTS_RESULT, requestId, ok: false, error: err.message });
            }
        } else if (msg.type === BRIDGE_MSG.RPC_CHAT_STREAM && bs.exposeLlm !== false) {
            const requestId = msg.requestId || msg.id || '';
            const requestedEngine = String(msg.engine || '').trim();
            const prevEngine = state.settings?.selectedLlmEngine || 'Default (Auto)';
            let switchedEngine = false;
            logBridge(`LLM RPC (${requestId}${requestedEngine ? ` · ${requestedEngine}` : ''})`);
            try {
                if (requestedEngine && requestedEngine !== 'Default (Auto)' && requestedEngine !== 'layla-default' && requestedEngine !== prevEngine) {
                    try {
                        const client = await ensureSdk();
                        if (client?.chat?.setInferenceEngine) {
                            const r = await client.chat.setInferenceEngine(requestedEngine);
                            if (r && r.success !== false) switchedEngine = true;
                            else logBridge(`Engine "${requestedEngine}" unavailable — using active engine.`);
                        }
                    } catch (engErr) {
                        logBridge(`Engine switch failed (${requestedEngine}): ${engErr.message}`);
                    }
                }
                const rawText = await callLlm(msg.messages || [], {
                    maxTokens: msg.sampler?.maxTokens || msg.maxTokens || 512,
                    temperature: msg.sampler?.temperature ?? msg.temperature ?? 0.85,
                    onDelta: (delta) => {
                        sendWireJson({ type: BRIDGE_MSG.RPC_CHAT_DELTA, requestId, delta });
                    },
                });
                sendWireJson({
                    type: BRIDGE_MSG.RPC_CHAT_DONE,
                    requestId,
                    rawText,
                    model: requestedEngine || prevEngine || 'layla-default',
                });
            } catch (err) {
                sendWireJson({
                    type: BRIDGE_MSG.RPC_CHAT_ERROR,
                    requestId,
                    error: err.message,
                });
            } finally {
                if (switchedEngine && sdk?.chat?.setInferenceEngine) {
                    try { await sdk.chat.setInferenceEngine(prevEngine); } catch { /* ignore */ }
                }
            }
        }
    };

    const hydrateBridgeCapabilitiesAndSendHello = async () => {
        const client = await ensureSdk();
        if (!client) return;
        let updated = false;
        if ((state.laylaImageModels || []).length === 0 && client.images?.getImageGenerationModels) {
            try {
                const models = await client.images.getImageGenerationModels();
                if (Array.isArray(models) && models.length > 0) {
                    state.laylaImageModels = models;
                    updated = true;
                }
            } catch { /* ignore */ }
        }
        if ((state.laylaEngines || []).length === 0 && client.chat?.getInferenceEngines) {
            try {
                const engines = await client.chat.getInferenceEngines();
                if (Array.isArray(engines) && engines.length > 0) {
                    state.laylaEngines = engines;
                    updated = true;
                }
            } catch { /* ignore */ }
        }
        if ((!state.laylaTtsVoices || state.laylaTtsVoices.length === 0) && client.tts?.getVoices) {
            try {
                const voices = await client.tts.getVoices();
                if (Array.isArray(voices) && voices.length > 0) {
                    state.laylaTtsVoices = voices;
                    updated = true;
                }
            } catch { /* ignore */ }
        }
        if (updated) {
            emit();
            if (isBridgeOpen()) {
                sendBridgeHello();
                logBridge(`Synced ${state.laylaImageModels.length} image model(s) & ${state.laylaEngines.length} LLM engine(s) to hub.`);
            }
        }
    };

    connectBridge = ({ silent = false } = {}) => {
        const bs = state.settings.bridgeSettings || {};
        if (!silent) {
            manualDisconnect = false;
            reconnectAttempt = 0;
            clearReconnectTimer();
        }
        const pairingCode = normalizePairingCode(bs.pairingCode);
        if (!pairingCode) {
            if (!silent) addToast('Enter a valid pairing code (DEN-XXXX-XXXX).');
            return;
        }
        const useMqtt = isMqttTargetSettings(bs);
        if (!useMqtt && (!bs.host || !String(bs.host).trim())) {
            if (!silent) addToast('Set Hub IP or scan QR in Settings > SYNC & BRIDGE');
            return;
        }
        if (silent && ((bridgeWs && (bridgeWs.readyState === 0 || bridgeWs.readyState === 1)) || bridgeMqtt?.isConnected())) {
            return;
        }
        if (bridgeWs) {
            try { bridgeWs.close(); } catch {}
            bridgeWs = null;
        }
        if (bridgeMqtt) {
            try { bridgeMqtt.disconnect(); } catch {}
            bridgeMqtt = null;
        }

        if (useMqtt) {
            const now = Date.now();
            if (!silent || now - lastSilentLogAt > 60_000) {
                lastSilentLogAt = now;
                logBridge(`${silent ? 'Auto-connecting' : 'Connecting'} to GachaSwipe.com encrypted relay (${pairingCode})...`);
            }
            const peer = createMqttBridgePeer({
                role: 'mobile',
                pairingCode,
                onOpen: () => {
                    reconnectAttempt = 0;
                    clearReconnectTimer();
                    syncToastPending = true;
                    sendBridgeHello();
                    state.bridgeStatus = { ...state.bridgeStatus, connected: true, hostName: 'GachaSwipe.com', hubKind: 'gachaswipe-web' };
                    logBridge('Authenticated handshake sent to GachaSwipe.com.');
                    hydrateBridgeCapabilitiesAndSendHello().catch(() => {});
                    if (!keepAliveTimer) {
                        keepAliveTimer = setInterval(() => {
                            if (bridgeMqtt?.isConnected()) sendWireJson({ type: BRIDGE_MSG.PING, ts: Date.now() });
                        }, 22000);
                    }
                    notifyOnly();
                },
                onMessage: (msg) => { handleBridgeWireMessage(msg).catch((err) => logBridge(`Bridge msg error: ${err.message}`)); },
                onClose: ({ manual }) => {
                    if (bridgeMqtt !== peer) return;
                    state.bridgeStatus = { ...state.bridgeStatus, connected: false, syncing: false };
                    if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
                    if (manual || !silent) logBridge('Disconnected from GachaSwipe.com.');
                    else notifyOnly();
                },
                onError: (err) => {
                    if (!silent) logBridge(`Relay error: ${err?.message || err}`);
                },
            });
            bridgeMqtt = peer;
            peer.connect();
            return;
        }

        const url = buildBridgeWsUrl(bs.host, bs.port || 8794, pairingCode);
        if (!url) {
            if (!silent) addToast('Invalid bridge host or port.');
            return;
        }
        const now = Date.now();
        if (!silent || now - lastSilentLogAt > 60_000) {
            lastSilentLogAt = now;
            logBridge(`${silent ? 'Auto-connecting' : 'Connecting'} to ${bs.host.trim()}:${Number(bs.port) || 8794}...`);
        }
        const autoSaveConnectedBridge = (hostNameOverride = '') => {
            const cleanHost = String(bs.host || '').trim();
            if (!cleanHost) return;
            const cleanPort = Number(bs.port) || 8794;
            const nextConns = upsertBridgeConnection(state.settings.bridgeConnections || [], {
                name: String(hostNameOverride || cleanHost).trim(),
                pairingCode,
                routes: [{ type: classifyRouteType(cleanHost), host: cleanHost, port: cleanPort }],
                lastConnectedAt: Date.now(),
                preserveExistingName: true,
            });
            state.settings = { ...state.settings, bridgeConnections: nextConns };
            persistSettingsNow();
        };
        try {
            const ws = new WebSocket(url);
            let wasOpen = false;
            bridgeWs = ws;
            ws.onopen = () => {
                wasOpen = true;
                reconnectAttempt = 0;
                clearReconnectTimer();
                syncToastPending = true;
                sendBridgeHello();
                state.bridgeStatus = { ...state.bridgeStatus, connected: true, hostName: 'VS Code Den', hubKind: 'vscode-den' };
                autoSaveConnectedBridge();
                logBridge('Authenticated handshake sent to VS Code Den.');
                hydrateBridgeCapabilitiesAndSendHello().catch(() => {});
                if (!keepAliveTimer) {
                    keepAliveTimer = setInterval(() => {
                        if (bridgeWs?.readyState === 1) {
                            bridgeWs.send(JSON.stringify({ type: BRIDGE_MSG.PING, ts: Date.now() }));
                        }
                    }, 25000);
                }
            };
            ws.onmessage = async (ev) => {
                let msg;
                try { msg = JSON.parse(String(ev.data || '')); } catch { return; }
                handleBridgeWireMessage(msg).catch((err) => logBridge(`Bridge msg error: ${err.message}`));
            };
            ws.onclose = () => {
                if (bridgeWs !== ws) return;
                bridgeWs = null;
                state.bridgeStatus = { ...state.bridgeStatus, connected: false, syncing: false };
                if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
                if (wasOpen || !silent) logBridge('Disconnected from Bridge Hub.');
                else notifyOnly();
                scheduleBridgeReconnect();
            };
            ws.onerror = () => {
                if (!silent) logBridge('WebSocket error — check IP, port & Wi-Fi.');
            };
        } catch (err) {
            if (!silent) logBridge(`Bridge error: ${err.message}`);
            scheduleBridgeReconnect();
        }
    };

    const computeGroupActivity = (groupId) => {
        const now = Date.now();
        const queue = groupQueues.get(groupId) || [];
        const typingMap = new Map();
        for (const item of queue) {
            if (item.startTypingTime <= now && now < item.sendTime) {
                const key = item.speakerId || item.speakerName;
                if (!typingMap.has(key)) {
                    typingMap.set(key, {
                        id: item.speakerId || item.speakerName,
                        name: item.speakerName,
                        color: item.participant?.soulColor || '#00FF41',
                    });
                }
            }
        }
        return {
            typing: [...typingMap.values()],
            queueCount: queue.length,
            spooling: groupSpooling.has(groupId),
            paused: Boolean(groupPausedById.get(groupId) || state.settings.groupChatPause),
        };
    };

    const syncGroupActivity = (groupId) => {
        state.groupActivityById = {
            ...(state.groupActivityById || {}),
            [groupId]: computeGroupActivity(groupId),
        };
        notifyOnly();
    };

    const abortGroupSpool = (groupId, { clearQueue = false } = {}) => {
        const ctrl = groupControllers.get(groupId);
        if (ctrl) {
            groupControllers.delete(groupId);
            try { ctrl.abort(); } catch { /* ignore */ }
        }
        groupSpooling.delete(groupId);
        if (clearQueue) groupQueues.delete(groupId);
        syncGroupActivity(groupId);
    };

    const stopGroupTickerIfIdle = () => {
        let anyActive = groupSpooling.size > 0;
        if (!anyActive) {
            for (const q of groupQueues.values()) {
                if (q.length > 0) { anyActive = true; break; }
            }
        }
        if (!anyActive && groupTicker) {
            clearInterval(groupTicker);
            groupTicker = null;
        }
    };

    const sendImageForGroupMessage = async (grp, msgId, speaker, hint = '') => {
        const msgIdx = grp.messages.findIndex((m) => m.id === msgId);
        if (msgIdx < 0 || !speaker) return;
        grp.messages[msgIdx] = {
            ...grp.messages[msgIdx],
            photoStatus: 'generating',
            photoProgress: { directing: true, status: 'OOB DIRECTOR COMPOSING SCENE...', step: 0, totalSteps: 0, percent: 0, error: '' },
        };
        emit();
        const imgSettings = state.settings.imageSettings || {};
        const modelId = imgSettings.selectedModel || 'auto';
        const diag = computeMeowDiagnostic(speaker);
        const location = diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace;
        let sceneTags = hint || 'warm candid portrait, natural lighting';
        let parsedTags = null;
        let structuredTags = null;
        let fluxProse = '';
        const style = resolvePromptingStyle(imgSettings);
        const deepPrefs = getDeepPromptPrefsForModel(imgSettings.deepPromptPrefs, modelId);
        const budgets = resolveImageBudgets(deepPrefs);
        const wantFlux = isOobProsePromptingStyle(style);
        const selfieExpected = /\bselfie\b/i.test(`${hint} ${grp.messages.slice(-2).map((m) => m.content || '').join(' ')}`);
        const effectiveExplicitMode = state.settings.slottedCartridges?.late_night
            ? Math.max(0, Math.min(3, Math.floor(Number(state.settings.explicitMode) || 0)))
            : 0;
        const dynamicExplicit = state.settings.dynamicExplicit !== false;
        const recentMessages = grp.messages.slice(-6);
        const recentText = recentMessages.map((m) => String(m.content || '')).join('\n');
        const recentExcerpt = formatRecentDialogueForDirector(recentMessages, 6);
        const grpOobTrace = [...(grp.messages[msgIdx].oobTrace || [])];
        const fp = sceneFingerprint({ charId: speaker.id, place: location, daypart: daypartBucket() });
        const cachedScene = sceneCache.get(fp);
        const establishedScene = isSceneFresh(cachedScene) ? cachedScene.scene : null;

        if (state.settings.slottedCartridges?.oob_glass && state.settings.oobPhotoTags && !isMainTurnActive()) {
            const ask = buildOobPhotoTagsAsk({
                character: speaker,
                userName: state.settings.userName || 'Master',
                recentMessages,
                recentExcerpt,
                hint,
                location,
                wearing: diag.wearing,
                establishedScene,
                selfieExpected,
                explicitMode: effectiveExplicitMode,
                dynamicExplicit,
                strictCensor: Boolean(state.settings.strictImageCensor),
                budgets,
                wantDeep: budgets.deep > 0,
                wantSkew: !deepPrefs.alloc,
                wantFlux,
                fluxTokenBudget: budgets.tier,
                style,
                customInstructions: imgSettings.customOobPromptInstructions,
            });
            const res = await runOobWithRetry(ask.message, {
                kind: 'photoTags',
                scopeKey: speaker.id,
                jsonSchema: ask.jsonSchema,
                maxTokens: wantFlux ? 2048 : 1024,
                temperature: 0.45,
                maxRetries: 1,
                cooldownMs: 0,
                validate: (t) => Boolean(parseOobPhotoTagsResponse(t)),
            });
            parsedTags = res.ok ? parseOobPhotoTagsResponse(res.text) : null;
            if (parsedTags) {
                if (parsedTags.outfit || parsedTags.pose || parsedTags.environment) {
                    structuredTags = {
                        outfit: parsedTags.outfit,
                        pose: parsedTags.pose,
                        environment: parsedTags.environment,
                    };
                    sceneTags = [parsedTags.outfit, parsedTags.pose, parsedTags.environment].filter(Boolean).join(', ');
                }
                if (parsedTags.fluxPrompt) fluxProse = parsedTags.fluxPrompt;
            }
            grpOobTrace.push({
                kind: 'photoTags',
                ok: Boolean(parsedTags),
                latencyMs: res.latencyMs,
                prompt: ask.message,
                reply: parsedTags ? res.text : res.raw,
                error: parsedTags ? '' : (res.error || 'invalid_format'),
                attempts: res.attempts,
                ...(wantFlux ? {
                    flux: { enabled: true, style, tokenBudget: budgets.tier, ask: ask.fluxAsk || '', reply: fluxProse || '' },
                } : {}),
            });
            if (!establishedScene) {
                ensureSceneInBackground(speaker, location, recentExcerpt, budgets, diag.expectedRoutine || '');
            }
        }
        const assembled = assembleImagePrompt({
            character: speaker,
            structuredTags,
            sceneTags,
            deepTags: parsedTags?.deep || null,
            skew: parsedTags?.skew || null,
            establishedScene,
            fluxProse,
            selfieExpected,
            wearing: diag.wearing,
            location,
            recentText,
            explicitMode: effectiveExplicitMode,
            dynamicExplicit,
            enableExplicitAnatomy: state.settings.enableExplicitAnatomy !== false,
            imageSettings: imgSettings,
            modelId,
            strictCensor: Boolean(state.settings.strictImageCensor),
        });
        try {
            const dataUrl = await generateImage(assembled.prompt, assembled.negativePrompt, {
                referenceImageUrl: speaker.avatarDataUrl,
                onProgress: (status, step, totalSteps) => {
                    const sNum = Number(step) || 0;
                    const tNum = Number(totalSteps) || 0;
                    grp.messages[msgIdx] = {
                        ...grp.messages[msgIdx],
                        photoStatus: 'generating',
                        photoProgress: {
                            directing: false,
                            status: String(status || 'Rendering...').slice(0, 100),
                            step: sNum,
                            totalSteps: tNum,
                            percent: tNum > 0 ? Math.min(100, Math.round((sNum / tNum) * 100)) : 0,
                            error: '',
                        },
                    };
                    notifyOnly();
                },
            });
            const mediaId = await computeMediaIdFromDataUrl(dataUrl);
            if (mediaId) await saveMediaToStore(mediaId, dataUrl);
            grp.messages[msgIdx] = {
                ...grp.messages[msgIdx],
                photoStatus: 'done',
                photoProgress: { directing: false, status: '', step: 0, totalSteps: 0, percent: 100, error: '' },
                imageDataUrl: dataUrl,
                ...(mediaId ? { mediaId } : {}),
                generatedImagePrompt: assembled.prompt,
                oobTrace: grpOobTrace,
            };
        } catch (err) {
            grp.messages[msgIdx] = {
                ...grp.messages[msgIdx],
                photoStatus: 'error',
                photoProgress: { directing: false, status: '', step: 0, totalSteps: 0, percent: 0, error: String(err?.message || err) },
                generatedImagePrompt: assembled.prompt,
                oobTrace: grpOobTrace,
            };
        }
        grp.updatedAt = Date.now();
        emit();
        pushLiveSync({ groups: [grp] });
    };

    const extractGroupMemoryViaOob = async (grp, msg, speaker, participants) => {
        if (isMainTurnActive() || !state.settings.slottedCartridges?.oob_glass) return;
        try {
            const otherNames = participants.filter((p) => p.id !== speaker.id).map((p) => p.name).filter(Boolean);
            const prompt = buildFirstPersonMemoryPrompt({
                characterName: speaker.name,
                userName: state.settings.userName || 'User',
                messages: grp.messages.slice(-10),
                otherNames,
            });
            const res = await runOobWithRetry(prompt, {
                kind: 'memoryExtract',
                maxTokens: 768,
                temperature: 0.35,
                maxRetries: 1,
                validate: (t) => Boolean(parseFirstPersonMemoryResponse(t)),
            });
            const parsedMem = res.ok ? parseFirstPersonMemoryResponse(res.text) : null;
            msg.oobTrace = [
                ...(Array.isArray(msg.oobTrace) ? msg.oobTrace : []),
                {
                    kind: 'memoryExtract',
                    ok: Boolean(parsedMem),
                    latencyMs: res.latencyMs,
                    prompt,
                    reply: res.ok ? res.text : res.raw,
                    error: parsedMem ? '' : (res.error || 'invalid_format'),
                    attempts: res.attempts,
                },
            ];
            if (!parsedMem || parsedMem.skipped || !parsedMem.text) return;
            const formattedText = formatCanonicalMemoryText({
                charName: speaker.name,
                otherNames,
                userName: state.settings.userName || 'Master',
                location: parsedMem.location || speaker.liveLocation?.place || 'Around',
                text: parsedMem.text,
            });
            for (const p of participants) {
                const entry = {
                    id: makeId('mem'),
                    text: formattedText,
                    fact: formattedText,
                    keywords: parsedMem.keywords || [],
                    timestamp: Date.now(),
                    createdAt: Date.now(),
                };
                const existing = state.memoriesByChar[p.id] || [];
                state.memoriesByChar[p.id] = deduplicateMemories([
                    ...existing,
                    entry,
                ]).kept;
                writeMemoryToLaylaAsync(p.id, entry, grp.id).catch(() => {});
            }
            pushLiveSync({ memoryCharIds: participants.map((p) => p.id) });
            msg.memoryLogged = formattedText;
            addToast(`GROUP MEMORY LOGGED (${speaker.name})`);
        } catch { /* silent best effort */ }
    };

    let runPooledGroupBatch = async () => {};

    const tickGroupQueues = () => {
        const now = Date.now();
        let mutated = false;
        const cadenceConfig = getGroupCadenceConfig(state.settings.groupChatFlow || 'dynamic', state.groupTelemetry);

        for (const [groupId, queue] of [...groupQueues.entries()]) {
            const ready = [];
            const remaining = [];
            for (const item of queue) {
                if (item.sendTime <= now) ready.push(item);
                else remaining.push(item);
            }
            if (remaining.length > 0) groupQueues.set(groupId, remaining);
            else groupQueues.delete(groupId);

            if (ready.length > 0) {
                const grp = state.groups.find((g) => g.id === groupId);
                if (grp) {
                    const participants = state.characters.filter((c) => (grp.participantIds || []).includes(c.id));
                    const consentMode = state.settings.imageSettings?.consentMode || 'ask';
                    for (const item of ready) {
                        const speaker = item.participant || participants.find((p) => p.id === item.speakerId) || participants[0];
                        const msg = {
                            id: item.id,
                            role: 'assistant',
                            speakerId: speaker?.id || item.speakerId || '',
                            speakerName: item.speakerName || speaker?.name || 'Member',
                            content: item.content,
                            ...(item.replyTo ? { replyTo: item.replyTo } : {}),
                            ...(Array.isArray(item.injectedMemories) && item.injectedMemories.length ? { injectedMemories: item.injectedMemories } : {}),
                            timestamp: now,
                        };
                        if (item.location && speaker && speaker.liveLocation?.source !== 'pinned') {
                            speaker.liveLocation = { place: String(item.location).trim().slice(0, 64), source: 'xml', timestamp: now };
                        }
                        const lastUserMsg = [...grp.messages].reverse().find((m) => m.role === 'user');
                        const lastUserId = lastUserMsg?.id || '';
                        const lastUser = (lastUserId && groupLastPhotoUserMsgId.get(grp.id) !== lastUserId) ? (lastUserMsg?.content || '') : '';
                        const wantsImg = consentMode !== 'off' && consentMode !== 'manual' && speaker && decideSendsPhoto({
                            userText: lastUser,
                            envelopeWantsPhoto: Boolean(item.wantsPhoto),
                            selfieAutonomy: state.settings.imageSettings?.selfieAutonomy !== false,
                            proactiveSelfies: false,
                        }).send;
                        if (lastUserId && wantsImg) {
                            groupLastPhotoUserMsgId.set(grp.id, lastUserId);
                        }
                        if (wantsImg) {
                            msg.photoStatus = consentMode === 'ask' ? 'pending' : 'generating';
                            msg.photoHint = item.hint || '';
                        }
                        grp.messages.push(msg);
                        grp.updatedAt = now;
                        mutated = true;

                        if (wantsImg && consentMode !== 'ask') {
                            sendImageForGroupMessage(grp, msg.id, speaker, item.hint || '').catch(() => {});
                        }
                        const totalCharMsgs = grp.messages.filter((m) => m.role === 'assistant').length;
                        const recentLogged = grp.messages.slice(-8).some((m) => Boolean(m.memoryLogged));
                        if (state.settings.autoMemoryEnabled && !recentLogged && speaker && totalCharMsgs > 0 && totalCharMsgs % 15 === 0) {
                            extractGroupMemoryViaOob(grp, msg, speaker, participants).catch(() => {});
                        }
                    }
                }
            }
            syncGroupActivity(groupId);
        }

        if (mutated) {
            emit();
            for (const gid of [...groupLastSpoolAt.keys()]) {
                const grp = state.groups.find((g) => g.id === gid);
                if (grp) pushLiveSync({ groups: [grp] });
            }
        }

        const candidates = new Set([...(activeViewingGroupId ? [activeViewingGroupId] : []), ...groupQueues.keys()]);
        for (const gid of candidates) {
            if (!gid || groupSpooling.has(gid)) continue;
            if (state.settings.groupChatPause || groupPausedById.get(gid)) continue;
            if (gid !== activeViewingGroupId && state.settings.backgroundSpooling === false) continue;
            if ((groupQueues.get(gid) || []).length > cadenceConfig.spoolThreshold) continue;
            if (now - (groupLastSpoolAt.get(gid) || 0) < cadenceConfig.spoolCooldownMs) continue;
            const grp = state.groups.find((g) => g.id === gid);
            if (!grp || grp.messages.length === 0) continue;
            runPooledGroupBatch(gid, { isAutoContinue: true }).catch(() => {});
        }
        stopGroupTickerIfIdle();
    };

    const ensureGroupTicker = () => {
        if (groupTicker) return;
        groupTicker = setInterval(() => {
            try { tickGroupQueues(); } catch { /* ignore */ }
        }, 350);
    };

    runPooledGroupBatch = async (groupId, { isUserInteraction = false, isAutoContinue = false, userText = '', chaosHint = '' } = {}) => {
        const grp = state.groups.find((g) => g.id === groupId);
        if (!grp) return;
        const participants = state.characters.filter((c) => (grp.participantIds || []).includes(c.id));
        if (participants.length === 0) return;

        if (groupSpooling.has(groupId)) {
            if (!isUserInteraction && !chaosHint) return;
            abortGroupSpool(groupId, { clearQueue: false });
            const now = Date.now();
            groupQueues.set(groupId, (groupQueues.get(groupId) || []).filter((item) => item.startTypingTime <= now));
        }

        groupSpooling.add(groupId);
        groupLastSpoolAt.set(groupId, Date.now());
        holdOobLaneForMainTurn();
        ensureGroupTicker();
        syncGroupActivity(groupId);

        const styleMode = state.settings.groupChatStyleMode || 'dynamic_rp';
        const cadenceConfig = getGroupCadenceConfig(state.settings.groupChatFlow || 'dynamic', state.groupTelemetry);
        const userName = state.settings.userName || 'Master';
        const consentMode = state.settings.imageSettings?.consentMode || 'ask';
        const photoProtocolMode = consentMode === 'off' ? 'off' : 'oob';
        const meowActive = Boolean(state.settings.slottedCartridges?.meow && state.settings.enableMeowEngine !== false);
        const grpDirOverrides = state.settings.enableSystemDirectives && state.settings.systemDirectives
            ? [state.settings.systemDirectives.global, state.settings.systemDirectives.group].map((s) => String(s || '').trim()).filter(Boolean)
            : [];

        const { systemPrompt, directives } = buildPooledGroupSystemPrompt({
            group: grp,
            participants,
            profileDetail: state.settings.groupProfileDetail || 'dynamic',
            styleMode,
            narrationPerson: state.settings.narrationPerson || '1st',
            userName,
            userBio: state.settings.userBio || '',
            banterCountOverride: cadenceConfig.banterCount,
            customGroupDirectives: grpDirOverrides,
            photoProtocolMode,
            meowActive,
        });

        const contextLimit = Math.max(8, Math.min(200, Number(state.settings.groupChatContextLimit) || 40));
        const activeGrpSlice = grp.messages.slice(-contextLimit);
        const activeGrpMemories = activeGrpSlice.flatMap((m) => [
            ...(Array.isArray(m.injectedMemories) ? m.injectedMemories : []),
            ...(m.memoryLogged ? [m.memoryLogged] : []),
        ]);
        const activeGrpContextText = activeGrpSlice.map((m) => String(m.content || '')).join('\n').slice(-12000);
        const activeGrpWindowStartTs = Number(activeGrpSlice[0]?.timestamp || 0);

        const recentAssistantMsgs = grp.messages.filter((m) => m.role === 'assistant').slice(-6);
        const excludeTexts = recentAssistantMsgs
            .flatMap((m) => (Array.isArray(m.injectedMemories) ? m.injectedMemories : []))
            .map((s) => String(s || '').replace(/^\[[^\]]+\]\s*/, '').trim())
            .filter(Boolean);
        const lastUserText = userText || ([...grp.messages].reverse().find((m) => m.role === 'user')?.content || '');
        const lastBotText = [...grp.messages].reverse().find((m) => m.role === 'assistant')?.content || '';
        const recallBudget = Math.max(0, Math.min(3, Number(state.settings.memoryRecallBudget ?? 1)));
        const groupCooldownKey = `grp:${groupId}`;
        const memRecall = state.settings.autoMemoryEnabled && recallBudget > 0
            ? recallGroupMemories({
                participants,
                recentTexts: [lastUserText, lastBotText].filter(Boolean).map((s) => String(s).slice(0, 400)),
                memoriesByChar: state.memoriesByChar,
                excludeTexts,
                cooldownKeys: memoryCooldown.getActiveKeys(groupCooldownKey),
                contextMemories: activeGrpMemories,
                activeContextText: activeGrpContextText,
                activeWindowStartTs: activeGrpWindowStartTs,
                maxTotal: recallBudget,
            })
            : { formatted: '', recalledList: [] };
        for (const rText of memRecall.recalledList || []) {
            memoryCooldown.recordInjection(groupCooldownKey, String(rText).replace(/^\[[^\]]+\]\s*/, '').trim());
        }
        const pendingAsHistory = isUserInteraction
            ? []
            : (groupQueues.get(groupId) || []).map((q) => ({ role: 'assistant', speakerName: q.speakerName, content: q.content }));
        const historyLines = [...grp.messages, ...pendingAsHistory].slice(-contextLimit).map((m) => (
            m.role === 'user'
                ? `[${userName}]: ${directives.cleanHistoryContent(m.content || '')}`
                : `[${m.speakerName || 'Member'}]: ${directives.cleanHistoryContent(m.content || '')}`
        ));
        const tailParts = [];
        if (isUserInteraction) tailParts.push(`[CRITICAL: ${userName} just spoke! FIRST <reply> answers ${userName}; the rest react and banter!]`);
        else if (isAutoContinue) tailParts.push('[SYSTEM: Keep banter lively and natural.]');
        if (chaosHint) tailParts.push(`[ROOM EVENT]: ${chaosHint}`);
        tailParts.push(directives.formatOverrideDirective);
        if (memRecall.formatted) tailParts.push(memRecall.formatted);
        tailParts.push('GENERATE NEXT REPLIES IN <reply>...</reply> XML FORMAT:');

        const ctrl = new AbortController();
        groupControllers.set(groupId, ctrl);
        const startTime = Date.now();
        let accumulated = '';
        let enqueuedCount = 0;
        const streamFilter = createProseStreamFilter({ rawStream: true });

        const enqueueReplies = (newItems, attachMem = false) => {
            if (!newItems.length) return;
            const now = Date.now();
            const existingQ = groupQueues.get(groupId) || [];
            const cumulative = existingQ.length > 0 ? Math.max(now, ...existingQ.map((q) => q.sendTime)) : now;
            const timed = calculateGroupTurnCadence(newItems, participants, {
                isUserInteraction: isUserInteraction && enqueuedCount === 0,
                flowMult: cadenceConfig.flowMult,
                cumulativeTime: cumulative,
                nowMs: now,
            });
            timed.forEach((tItem, i) => {
                existingQ.push({
                    ...tItem,
                    id: makeId('gmsg'),
                    ...(attachMem && i === 0 && memRecall.recalledList.length > 0 ? { injectedMemories: memRecall.recalledList } : {}),
                });
            });
            existingQ.sort((a, b) => a.sendTime - b.sendTime);
            groupQueues.set(groupId, existingQ);
            enqueuedCount += newItems.length;
            syncGroupActivity(groupId);
        };

        try {
            const raw = await callLlm(
                [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: `[RECENT CHAT LOG]\n${historyLines.join('\n')}\n\n${tailParts.join('\n\n')}` },
                ],
                {
                    maxTokens: 700,
                    temperature: 0.9,
                    signal: ctrl.signal,
                    onDelta: (tok) => {
                        if (ctrl.signal.aborted) return;
                        accumulated += streamFilter.push(tok);
                        const liveParsed = parseGroupBatchXml(accumulated, { styleMode, participants, allowFallback: false });
                        if (liveParsed.length > enqueuedCount) {
                            enqueueReplies(liveParsed.slice(enqueuedCount), enqueuedCount === 0);
                        }
                    },
                },
            );
            accumulated += streamFilter.flush();
            if (!ctrl.signal.aborted) {
                const finalText = accumulated || raw || '';
                const allParsed = parseGroupBatchXml(finalText, { styleMode, participants, allowFallback: true });
                if (allParsed.length > enqueuedCount) {
                    enqueueReplies(allParsed.slice(enqueuedCount), enqueuedCount === 0);
                }
                if (allParsed.length > 0) {
                    state.groupTelemetry = updateGroupTelemetry(state.groupTelemetry, {
                        durationMs: Date.now() - startTime,
                        charCount: finalText.length,
                        totalReplies: allParsed.length,
                    });
                }
            }
        } catch (err) {
            if (!ctrl.signal.aborted) addToast(`Group error: ${err.message}`);
        } finally {
            releaseOobLaneForMainTurn();
            if (groupControllers.get(groupId) === ctrl) groupControllers.delete(groupId);
            groupSpooling.delete(groupId);
            syncGroupActivity(groupId);
            stopGroupTickerIfIdle();
        }
    };

    const host = {
        platform: 'layla',
        capabilities: {
            hasBootSequence: true,
            hasBridgeIntercept: true,
            hasLaylaRuntime: true,
            hasBridgeClient: true,
            hasClineProfiles: false,
            hasFreeOobPool: false,
            hasMikaSoulMount: false,
            hasCompanionVoice: false,
            hasTheaterPanel: false,
            hasSoulPanel: false,
            hasBridgeServer: false,
            hasKvAudit: true,
        },
        subscribe(fn) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        async loadState() {
            const client = await ensureSdk();
            if (client?.db?.executeSql) {
                try {
                    const dbSettings = await withRetry(
                        () => dbGet(client, 'settings'),
                        { attempts: 4, onRetry: (d, t, w) => console.log(`[Boot] DB settings retry ${d}/${t} in ${w}ms`) },
                    );
                    if (dbSettings?.value && typeof dbSettings.value === 'object' && !settingsMutatedBeforeHydrate) {
                        state.settings = createDefaultSettings(dbSettings.value);
                        saveSettingsLocal(state.settings);
                    } else {
                        await dbSet(client, 'settings', state.settings);
                    }
                    const dbData = await dbGet(client, 'data');
                    if (dbData?.value && hasAnyData(dbData.value) && !dataMutatedBeforeHydrate) {
                        const d = dbData.value;
                        state.characters = Array.isArray(d.characters) ? d.characters : state.characters;
                        state.groups = Array.isArray(d.groups) ? d.groups : state.groups;
                        state.threads = Array.isArray(d.threads) ? d.threads : state.threads;
                        state.activeThreadId = d.activeThreadId || state.activeThreadId;
                        state.activeCharacterId = d.activeCharacterId || state.activeCharacterId;
                        state.memoriesByChar = d.memoriesByChar && typeof d.memoriesByChar === 'object' ? d.memoriesByChar : state.memoriesByChar;
                        state.lorebookByChar = d.lorebookByChar && typeof d.lorebookByChar === 'object' ? d.lorebookByChar : state.lorebookByChar;
                        state.journalByChar = d.journalByChar && typeof d.journalByChar === 'object' ? d.journalByChar : state.journalByChar;
                        state.soulFilesByChar = d.soulFilesByChar && typeof d.soulFilesByChar === 'object' ? d.soulFilesByChar : state.soulFilesByChar;
                        await ensureAllLocalMediaIds();
                        saveDataLocal(state);
                    } else if (hasAnyData(state)) {
                        await dbSet(client, 'data', buildDataSnapshot(state));
                    }
                } catch { /* ignore */ }
                dbHydrated = true;
                notifyOnly();
            } else {
                dbHydrated = true;
            }
            if (client) {
                initDecisionCapability(client);
                if (typeof client.chat?.getExecutionContext === 'function') {
                    try {
                        executionContextInfo = await client.chat.getExecutionContext();
                        console.log('[Boot] Execution context:', JSON.stringify(executionContextInfo));
                    } catch (ctxErr) {
                        console.log(`[Boot] getExecutionContext unavailable: ${ctxErr?.message || ctxErr}`);
                    }
                }
                try {
                    const engines = await client.chat?.getInferenceEngines?.();
                    if (Array.isArray(engines)) {
                        state.laylaEngines = engines;
                        console.log(`[Boot] Discovered ${engines.length} inference engine(s)`);
                    }
                    const savedEng = state.settings.selectedLlmEngine;
                    if (savedEng && savedEng !== 'Default (Auto)' && client.chat?.setInferenceEngine) {
                        const r = await client.chat.setInferenceEngine(savedEng);
                        if (!r?.success) {
                            console.log(`[Boot] Saved engine "${savedEng}" rejected — reverting to Default (Auto)`);
                            state.settings = mergeSettings(state.settings, { selectedLlmEngine: 'Default (Auto)' });
                            persistSettingsNow();
                        } else {
                            console.log(`[Boot] Selected inference engine: ${savedEng}`);
                        }
                    }
                } catch (engErr) {
                    console.log(`[Boot] Engine init warning: ${engErr?.message || engErr}`);
                }
                try {
                    const models = await client.images?.getImageGenerationModels?.();
                    if (Array.isArray(models)) {
                        state.laylaImageModels = models;
                        console.log(`[Boot] Discovered ${models.length} image model(s)`);
                    }
                } catch { /* ignore */ }
                probeDecisionModel().then((st) => {
                    state.decisionStatus = st;
                    notifyOnly();
                }).catch(() => {});
            }
            sendBridgeHello();
            syncPerchanceBridge();
            if (client) {
                probeLaylaLtm(client).then((online) => {
                    if (!online) return;
                    const idsToSync = [...new Set([
                        state.characters.some((c) => c.id === 'mika') ? 'mika' : '',
                        state.activeCharacterId,
                        ...state.characters.filter((c) => Boolean(resolveLaylaCharacterId(c))).map((c) => c.id),
                    ].filter(Boolean))].slice(0, 50);
                    (async () => {
                        for (const cid of idsToSync) {
                            await syncCharacterMemoriesInternal(cid, { force: true, pushLocal: true }).catch(() => {});
                        }
                    })();
                }).catch(() => {});
            }
            if (state.settings.bridgeSettings?.autoConnect !== false && !manualDisconnect && hasValidBridgeTarget()) {
                connectBridge({ silent: true });
            }
            return { ...state };
        },
        updateSettings(patch) {
            const prevAutoSync = state.settings.bridgeSettings?.autoSync !== false;
            if (!dbHydrated) settingsMutatedBeforeHydrate = true;
            if (patch?.selectedLlmEngine !== undefined && patch.selectedLlmEngine !== state.settings.selectedLlmEngine) {
                state.engineError = null;
                warmCacheByThread.clear();
                lastSystemPromptHashByThread.clear();
                console.log(`[LLM] Engine changed -> ${patch.selectedLlmEngine} (resetting warm cache & error state)`);
            }
            state.settings = mergeSettings(state.settings, patch);
            if (patch?.imageSettings) syncPerchanceBridge();
            persistSettingsNow();
            notifyOnly();
            const nextAutoSync = state.settings.bridgeSettings?.autoSync !== false;
            if (patch?.bridgeSettings?.autoSync !== undefined && bridgeWs?.readyState === 1) {
                sendBridgeHello();
                if (!prevAutoSync && nextAutoSync && peerAutoSync) {
                    triggerFullSync({ replyExpected: true, manual: false }).catch(() => {});
                }
            }
            if (patch?.bridgeSettings?.autoConnect === false) {
                clearReconnectTimer();
            } else if (
                (patch?.bridgeSettings?.autoConnect === true
                    || patch?.bridgeSettings?.host !== undefined
                    || patch?.bridgeSettings?.pairingCode !== undefined)
                && state.settings.bridgeSettings?.autoConnect !== false
                && hasValidBridgeTarget()
                && (!bridgeWs || bridgeWs.readyState > 1)
            ) {
                manualDisconnect = false;
                reconnectAttempt = 0;
                clearReconnectTimer();
                connectBridge({ silent: true });
            }
        },
        async refreshLaylaEngines() {
            const client = await ensureSdk();
            if (!client?.chat?.getInferenceEngines) {
                addToast('Saved LLM engines available inside Layla.');
                return;
            }
            try {
                const engines = await client.chat.getInferenceEngines();
                state.laylaEngines = Array.isArray(engines) ? engines : [];
                sendBridgeHello();
                emit();
                addToast(`Loaded ${state.laylaEngines.length} LLM engine(s)`);
            } catch (err) {
                addToast(`Engine fetch failed: ${err.message}`);
            }
        },
        async setLaylaInferenceEngine(engineName) {
            const next = engineName || 'Default (Auto)';
            const client = await ensureSdk();
            if (client?.chat?.setInferenceEngine) {
                try {
                    const r = await client.chat.setInferenceEngine(next === 'Default (Auto)' ? null : next);
                    if (next !== 'Default (Auto)' && r && r.success === false) {
                        addToast(`Engine "${next}" unavailable — reset to Default`);
                        state.settings = mergeSettings(state.settings, { selectedLlmEngine: 'Default (Auto)' });
                        persistSettingsNow();
                        notifyOnly();
                        return;
                    }
                } catch (err) {
                    addToast(`Engine switch failed: ${err.message}`);
                    return;
                }
            }
            if (!dbHydrated) settingsMutatedBeforeHydrate = true;
            state.settings = mergeSettings(state.settings, { selectedLlmEngine: next });
            persistSettingsNow();
            notifyOnly();
            addToast(`LLM engine: ${next}`);
        },
        async refreshLaylaImageModels() {
            const client = await ensureSdk();
            if (!client?.images?.getImageGenerationModels) {
                addToast('Local image models available inside Layla.');
                return;
            }
            try {
                const models = await client.images.getImageGenerationModels();
                state.laylaImageModels = Array.isArray(models) ? models : [];
                sendBridgeHello();
                emit();
                addToast(`Loaded ${state.laylaImageModels.length} image model(s)`);
            } catch (err) {
                addToast(`Image model fetch failed: ${err.message}`);
            }
        },
        async perchanceAction(action, payload = null) {
            const cfg = getPerchanceCfg();
            const copyText = async (txt, label) => {
                try {
                    if (navigator?.clipboard?.writeText) {
                        await navigator.clipboard.writeText(txt);
                        addToast(`Copied ${label}!`);
                        return;
                    }
                } catch { /* fallback */ }
                addToast(`${label}: ${String(txt).slice(0, 60)}`);
            };
            if (action === 'connect') {
                perchanceManualStop = false;
                syncPerchanceBridge();
                addToast(`Relay connecting on [${cfg.relayChannel}]...`);
            } else if (action === 'disconnect') {
                perchanceManualStop = true;
                stopRelayListener();
                syncPerchanceBridge();
                addToast('Perchance relay disconnected.');
            } else if (action === 'ping') {
                if (!getPerchanceAuth().authorized) {
                    addToast('Approve Relay Consent first to ping Perchance.');
                } else {
                    perchanceManualStop = false;
                    syncPerchanceBridge();
                    const ok = await pingPerchanceBridge(4000);
                    addToast(ok ? 'Perchance relay ONLINE!' : 'No response — open bridge tab in browser.');
                }
            } else if (action === 'testSfw') {
                perchanceManualStop = false;
                syncPerchanceBridge();
                addToast('Sending SFW test prompt to Perchance...');
                try {
                    const url = await generateImage('1girl, anime masterpiece, neon cyberpunk background, smiling', '', { modelId: PERCHANCE_MODEL_ID });
                    addToast(url ? 'Perchance SFW test rendered!' : 'Perchance returned empty image.');
                } catch (err) {
                    addToast(`Perchance test failed: ${err.message}`);
                }
            } else if (action === 'randomizeChannel') {
                const fresh = generateRandomRelayChannel();
                perchanceManualStop = false;
                state.settings = mergeSettings(state.settings, {
                    imageSettings: { ...state.settings.imageSettings, perchanceChannel: fresh },
                });
                persistSettingsNow();
                syncPerchanceBridge();
                const freshUrl = resolvePerchancePageUrl(cfg.slug, fresh);
                await copyText(freshUrl, `New Channel ${fresh} URL`);
            } else if (action === 'copyId') {
                await copyText(cfg.relayChannel, 'Channel ID');
            } else if (action === 'copyLink') {
                await copyText(resolvePerchancePageUrl(cfg.slug, cfg.relayChannel), 'Bridge URL');
            } else if (action === 'openBrowser' || action === 'copyUrl') {
                const url = resolvePerchancePageUrl(cfg.slug, cfg.relayChannel);
                await copyText(url, 'Bridge URL');
                try { window.open?.(url, '_blank', 'noopener,noreferrer'); } catch { /* ignore */ }
            } else if (action === 'openMonitor') {
                if (!getPerchanceAuth().authorized) {
                    addToast('Approve Relay Consent first.');
                } else {
                    setPerchanceMonitorVisible(true);
                }
            } else if (action === 'setRelayConsent') {
                const decision = payload?.decision === 'allowed' ? 'allowed' : 'declined';
                const neverAsk = Boolean(payload?.neverAsk);
                perchanceSessionDecision = decision;
                if (decision === 'allowed') perchanceManualStop = false;
                else perchanceManualStop = true;
                state.settings = mergeSettings(state.settings, {
                    imageSettings: {
                        ...state.settings.imageSettings,
                        perchanceRelayConsent: neverAsk ? decision : 'ask',
                        perchanceRelayNeverAsk: neverAsk,
                    },
                });
                persistSettingsNow();
                syncPerchanceBridge();
                addToast(decision === 'allowed' ? 'Perchance relay authorized!' : 'Perchance relay declined.');
            } else if (action === 'dismissNetworkGuide') {
                state.settings = mergeSettings(state.settings, {
                    imageSettings: {
                        ...state.settings.imageSettings,
                        perchanceDismissedNetworkGuide: Boolean(payload?.dismissed ?? true),
                    },
                });
                persistSettingsNow();
            } else if (action === 'copyLists') {
                await copyText(PERCHANCE_LISTS_TEMPLATE, 'Perchance Lists Template');
            } else if (action === 'copyHtml') {
                await copyText(PERCHANCE_HTML_TEMPLATE, 'Perchance HTML Template');
            }
            syncPerchanceBridge();
            emit();
        },
        async refreshLaylaTagDictionaries() {
            try {
                const client = await ensureSdk();
                const dicts = await listLaylaTagDictionaries(client);
                state.laylaTagDictionaries = dicts;
                emit();
                return dicts;
            } catch {
                state.laylaTagDictionaries = [];
                emit();
                return [];
            }
        },
        getLaylaClient() {
            return sdk || null;
        },
        setNpcInScene(charId, npcEntry, present = true, source = 'pinned') {
            const idx = state.characters.findIndex((c) => c.id === charId);
            if (idx < 0) return;
            const cur = state.characters[idx];
            const nextPresence = setNpcScenePresence(cur, npcEntry, { present, source, nowMs: Date.now() });
            state.characters[idx] = { ...cur, scenePresence: nextPresence, updatedAt: Date.now() };
            saveDataLocal(state);
            emit();
            addToast(present ? `${npcEntry?.name || 'NPC'} pinned IN SCENE (2-char photos)` : `${npcEntry?.name || 'NPC'} dismissed from scene`);
        },
        selectCharacter(charId) {
            state.activeCharacterId = charId;
            ensureThread(charId);
            emit();
            const ch = state.characters.find((c) => c.id === charId);
            if (laylaLtmAvailable && ch && resolveLaylaCharacterId(ch)) {
                syncCharacterMemoriesInternal(charId, { force: false, pushLocal: true }).catch(() => {});
            }
        },
        async createCharacter(overrides = {}) {
            const c = createBlankCharacter(overrides);
            state.characters = [c, ...state.characters];
            state.activeCharacterId = c.id;
            ensureThread(c.id);
            emit();
            addToast(`Created ${c.name}`);
            return c;
        },
        async importCharacterCard({ bytes, fileName }) {
            try {
                const { character, lorebook } = parseSillyTavernCardBytes(bytes, fileName);
                state.characters = [character, ...state.characters];
                if (lorebook.length) state.lorebookByChar[character.id] = lorebook;
                state.activeCharacterId = character.id;
                ensureThread(character.id);
                emit();
                addToast(`Imported ${character.name} (${lorebook.length} lore)`);
                return character;
            } catch (err) {
                addToast(`Import failed: ${err.message}`);
                return null;
            }
        },
        async listLaylaRoster() {
            const client = await ensureSdk();
            if (!client?.characters?.list) {
                throw new Error('Open GachaChat inside Layla to browse your character roster.');
            }
            const list = await client.characters.list(0, 9999);
            return (Array.isArray(list) ? list : []).map((raw) => {
                const d = raw?.data?.data || raw?.data || raw;
                return {
                    id: String(raw.id),
                    name: String(d?.name || 'Character'),
                    raw,
                };
            });
        },
        async getLaylaCharacterImage(characterId) {
            const client = await ensureSdk();
            if (!client?.characters?.getImage) return '';
            const img = await client.characters.getImage(characterId);
            return typeof img === 'string' ? img : (img?.dataUrl || img?.url || '');
        },
        async importLaylaCharacters(items = []) {
            let count = 0;
            const imported = [];
            for (const entry of Array.isArray(items) ? items : []) {
                const raw = entry?.raw || entry;
                const rawId = entry?.id ?? raw?.id;
                if (!rawId) continue;
                const id = `layla_${rawId}`;
                const d = raw?.data?.data || raw?.data || raw;
                const existingIdx = state.characters.findIndex((c) => c.id === id);
                const charObj = createBlankCharacter({
                    id,
                    laylaCharacterId: String(rawId),
                    name: d?.name || entry?.name || 'Character',
                    subtitle: d?.creator_notes ? String(d.creator_notes).slice(0, 80) : '',
                    description: d?.description || '',
                    personality: d?.personality || '',
                    scenario: d?.scenario || '',
                    first_mes: d?.first_mes || '',
                    alternate_greetings: Array.isArray(d?.alternate_greetings) ? d.alternate_greetings.map((g) => String(g || '').trim()).filter(Boolean) : [],
                    system_prompt: d?.system_prompt || '',
                    post_history_instructions: d?.post_history_instructions || '',
                    tags: Array.isArray(d?.tags) ? d.tags.map(String) : [],
                    avatarDataUrl: entry?.avatarDataUrl || '',
                });
                // IMMUTABLE UPDATE LAW: the UI's InboxView memos key off the characters array
                // identity — in-place push/index-write leaves the inbox list stale until reload.
                if (existingIdx >= 0) {
                    state.characters = state.characters.map((c, i) => (i === existingIdx ? { ...c, ...charObj } : c));
                } else {
                    state.characters = [...state.characters, charObj];
                }
                const bookEntries = Array.isArray(d?.character_book?.entries) ? d.character_book.entries : [];
                if (bookEntries.length > 0) {
                    state.lorebookByChar[id] = bookEntries.map((e, i) => ({
                        id: `lore_${rawId}_${i}`,
                        name: String(e.comment || e.name || (e.keys || [])[0] || `Lore ${i + 1}`),
                        keys: Array.isArray(e.keys) ? e.keys.map(String) : [],
                        content: String(e.content || ''),
                        enabled: e.enabled !== false,
                        constant: Boolean(e.constant),
                    }));
                }
                ensureThread(id);
                const latest = state.characters.find((c) => c.id === id) || charObj;
                imported.push(latest);
                count += 1;
            }
            emit();
            addToast(`Imported ${count} character(s) from Layla`);
            if (imported.length > 0) {
                (async () => {
                    for (const ch of imported) {
                        await syncCharacterMemoriesInternal(ch.id, { force: true, pushLocal: true }).catch(() => {});
                    }
                })();
            }
            return imported;
        },
        async importFromLaylaRoster() {
            const list = await host.listLaylaRoster();
            await host.importLaylaCharacters(list);
        },
        async checkLaylaCardSync(charId, { force = false } = {}) {
            if (!isInsideLaylaWebView()) return { status: 'unavailable' };
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return { status: 'unavailable' };
            if (char.laylaSyncIgnored || char.laylaSyncUnlinked) {
                return { status: 'ignored', characterId: charId, linkedId: '', nameMatches: [] };
            }
            const linkedId = resolveLaylaCharacterId(char);
            if (!force && linkedId && verifiedLaylaIds.has(linkedId)) {
                return { status: 'synced', characterId: charId, linkedId, nameMatches: [] };
            }
            try {
                const roster = await host.listLaylaRoster();
                const evalRes = evaluateLaylaDesync({ character: char, roster });
                if (evalRes.status === 'synced' && evalRes.linkedId) {
                    verifiedLaylaIds.add(evalRes.linkedId);
                }
                return { ...evalRes, characterId: charId };
            } catch {
                return { status: 'unavailable', characterId: charId };
            }
        },
        async syncCharacterWithLaylaCard(charId, laylaItem, options = {}, { onProgress = null } = {}) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return { ok: false, error: 'Character not found.' };
            const nextLaylaId = String(laylaItem?.id ?? '').trim();
            if (!nextLaylaId) return { ok: false, error: 'Invalid Layla card ID.' };

            const {
                syncMemories = true,
                syncLorebook = true,
                syncCardData = false,
                syncAvatar = false,
                syncChatHistory = false,
            } = options || {};

            onProgress?.({ phase: 'linking', label: 'BINDING LAYLA CARD ID...' });
            const prevLaylaId = resolveLaylaCharacterId(char);
            if (prevLaylaId && prevLaylaId !== nextLaylaId) {
                state.memoriesByChar[charId] = stripStaleLaylaMemoryIds(state.memoriesByChar[charId] || []);
                verifiedLaylaIds.delete(prevLaylaId);
            }

            let avatarUrl = String(laylaItem?.avatarDataUrl || '');
            if (syncAvatar && !avatarUrl) {
                try {
                    avatarUrl = await host.getLaylaCharacterImage(nextLaylaId);
                } catch { /* ignore missing portrait */ }
            }

            const fields = extractLaylaCardFields(laylaItem?.raw || laylaItem, avatarUrl);
            const { patch, filledFields } = applyNonDestructiveCardSync(char, fields, { syncCardData, syncAvatar });
            const now = Date.now();
            const updatedChar = {
                ...char,
                ...patch,
                laylaCharacterId: nextLaylaId,
                laylaCardName: fields.name || String(laylaItem?.name || char.name || '').trim(),
                laylaLinkedAt: now,
                laylaMemoriesHydratedAt: 0,
                laylaSyncIgnored: false,
                laylaSyncUnlinked: false,
                updatedAt: now,
            };
            state.characters = state.characters.map((c) => (c.id === charId ? updatedChar : c));
            verifiedLaylaIds.add(nextLaylaId);

            let loreAdded = 0;
            if (syncLorebook && fields.lorebook.length > 0) {
                const beforeLen = (state.lorebookByChar[charId] || []).length;
                const mergedLore = mergeLorebooksNonDestructive(state.lorebookByChar[charId] || [], fields.lorebook);
                state.lorebookByChar[charId] = mergedLore;
                loreAdded = Math.max(0, mergedLore.length - beforeLen);
            }

            let memResult = null;
            if (syncMemories) {
                memResult = await syncCharacterMemoriesInternal(charId, {
                    force: true,
                    fullScan: true,
                    pushLocal: true,
                    onProgress,
                });
            }

            let threadsImported = 0;
            const importedThreads = [];
            if (syncChatHistory) {
                onProgress?.({ phase: 'history', label: 'IMPORTING LAYLA CHAT HISTORY...' });
                try {
                    const client = await ensureSdk();
                    if (client?.chat?.getChatSessions && client?.chat?.getChatHistory) {
                        const existingSessionIds = new Set(
                            state.threads
                                .filter((t) => t.characterId === charId && t.laylaSessionId)
                                .map((t) => String(t.laylaSessionId)),
                        );
                        const sessRes = await client.chat.getChatSessions(nextLaylaId, 0, 20);
                        const sessions = Array.isArray(sessRes?.sessions) ? sessRes.sessions : [];
                        const newThreads = [];
                        for (const s of sessions) {
                            const sid = String(s?.session_id || '').trim();
                            if (!sid || existingSessionIds.has(sid)) continue;
                            const allMsgs = [];
                            let offset = 0;
                            const pageSize = 100;
                            for (let p = 0; p < 5; p += 1) {
                                const pageMsgs = await client.chat.getChatHistory(sid, offset, pageSize);
                                const list = Array.isArray(pageMsgs) ? pageMsgs : [];
                                if (list.length === 0) break;
                                allMsgs.push(...list);
                                if (list.length < pageSize) break;
                                offset += pageSize;
                            }
                            if (allMsgs.length === 0) continue;
                            const thr = convertLaylaSessionToThread({
                                characterId: charId,
                                characterName: updatedChar.name,
                                sessionId: sid,
                                messages: allMsgs,
                                nowMs: now,
                            });
                            newThreads.push(thr);
                            importedThreads.push(thr);
                        }
                        if (newThreads.length > 0) {
                            state.threads = [...state.threads, ...newThreads];
                            threadsImported = newThreads.length;
                        }
                    }
                } catch { /* keep non-fatal */ }
            }

            const finalChar = state.characters.find((c) => c.id === charId) || updatedChar;
            emit();
            onProgress?.({ phase: 'syncing_bridge', label: 'SYNCING LINK TO DEN...' });
            pushLiveSync({
                characters: [finalChar],
                ...(syncMemories ? { memoryCharIds: [charId] } : {}),
                ...(syncLorebook && loreAdded > 0 ? { loreCharIds: [charId] } : {}),
                ...(importedThreads.length > 0 ? { threads: importedThreads } : {}),
            });

            const parts = [`Linked ${finalChar.name} ↔ ${finalChar.laylaCardName}`];
            if (memResult?.ok) {
                parts.push(`+${memResult.addedFromLayla} mem (${memResult.matchedCount || 0} deduped)`);
            }
            if (loreAdded > 0) parts.push(`+${loreAdded} lore`);
            if (filledFields.length > 0) parts.push(`+${filledFields.length} field(s)`);
            if (threadsImported > 0) parts.push(`+${threadsImported} thread(s)`);
            addToast(parts.join(' · '));

            return {
                ok: true,
                laylaCharacterId: nextLaylaId,
                laylaCardName: finalChar.laylaCardName,
                memResult,
                loreAdded,
                filledFields,
                threadsImported,
            };
        },
        async autoSyncLaylaCard(charId, { onProgress = null } = {}) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return { ok: false, error: 'Character not found.' };
            const roster = await host.listLaylaRoster();
            const evalRes = evaluateLaylaDesync({ character: char, roster });

            if (evalRes.status === 'synced') {
                verifiedLaylaIds.add(evalRes.linkedId);
                const memResult = await syncCharacterMemoriesInternal(charId, {
                    force: true,
                    fullScan: true,
                    pushLocal: true,
                    onProgress,
                });
                return { ok: true, mode: 'already_synced', laylaCharacterId: evalRes.linkedId, memResult };
            }

            if (evalRes.nameMatches.length === 1) {
                const res = await host.syncCharacterWithLaylaCard(
                    charId,
                    evalRes.nameMatches[0],
                    { syncMemories: true, syncLorebook: false, syncCardData: false, syncAvatar: false, syncChatHistory: false },
                    { onProgress },
                );
                return { ...res, mode: 'relinked_by_name' };
            }

            if (evalRes.nameMatches.length > 1) {
                return { ok: false, mode: 'ambiguous', query: char.name, matchCount: evalRes.nameMatches.length };
            }

            // Zero matches in Layla roster — restore/create the card in Layla
            const client = await ensureSdk();
            if (!client?.characters?.update) {
                return { ok: false, error: 'Layla character restore API unavailable.' };
            }
            onProgress?.({ phase: 'restoring', label: `RESTORING ${char.name.toUpperCase()} IN LAYLA...` });
            const payload = buildLaylaCardPayloadFromCharacter(char);
            const updatedIdRes = await client.characters.update(payload);
            const realId = typeof updatedIdRes === 'object' ? String(updatedIdRes?.id || '') : String(updatedIdRes || payload.id);
            if (!realId) return { ok: false, error: 'Failed to obtain restored Layla card ID.' };

            verifiedLaylaIds.add(realId);
            const now = Date.now();
            const prevLaylaId = resolveLaylaCharacterId(char);
            if (prevLaylaId && prevLaylaId !== realId) {
                state.memoriesByChar[charId] = stripStaleLaylaMemoryIds(state.memoriesByChar[charId] || []);
            }
            const updatedChar = {
                ...char,
                laylaCharacterId: realId,
                laylaCardName: char.name,
                laylaLinkedAt: now,
                laylaMemoriesHydratedAt: 0,
                laylaSyncIgnored: false,
                laylaSyncUnlinked: false,
                updatedAt: now,
            };
            state.characters = state.characters.map((c) => (c.id === charId ? updatedChar : c));
            const memResult = await syncCharacterMemoriesInternal(charId, {
                force: true,
                fullScan: true,
                pushLocal: true,
                onProgress,
            });
            const finalChar = state.characters.find((c) => c.id === charId) || updatedChar;
            emit();
            pushLiveSync({ characters: [finalChar], memoryCharIds: [charId] });
            addToast(`Restored ${char.name}'s Layla card & synced memories!`);
            return { ok: true, mode: 'restored_card', laylaCharacterId: realId, memResult };
        },
        ignoreLaylaCardSync(charId) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return;
            const updatedChar = { ...char, laylaSyncIgnored: true, updatedAt: Date.now() };
            state.characters = state.characters.map((c) => (c.id === charId ? updatedChar : c));
            emit();
            pushLiveSync({ characters: [updatedChar] });
            addToast(`Layla sync ignored for ${char.name} (re-enable in SYS_CTRL).`);
        },
        unlinkLaylaCard(charId) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return;
            const prevLaylaId = resolveLaylaCharacterId(char);
            if (prevLaylaId) verifiedLaylaIds.delete(prevLaylaId);
            state.memoriesByChar[charId] = stripStaleLaylaMemoryIds(state.memoriesByChar[charId] || []);
            const updatedChar = {
                ...char,
                laylaCharacterId: '',
                laylaCardName: '',
                laylaLinkedAt: Date.now(),
                laylaMemoriesHydratedAt: 0,
                laylaSyncUnlinked: true,
                laylaSyncIgnored: true,
                updatedAt: Date.now(),
            };
            state.characters = state.characters.map((c) => (c.id === charId ? updatedChar : c));
            emit();
            pushLiveSync({ characters: [updatedChar] });
            addToast(`Unlinked ${char.name} from Layla card.`);
        },
        updateCharacter(charId, patch) {
            state.characters = state.characters.map((c) => (c.id === charId ? { ...c, ...patch, updatedAt: Date.now() } : c));
            const updated = state.characters.find((c) => c.id === charId);
            emit();
            if (updated) pushLiveSync({ characters: [updated] });
        },
        deleteCharacter(charId) {
            const target = state.characters.find((c) => c.id === charId);
            if (!target) return;
            // ✨ PROTECTED SOUL LAW: the Den-synced MIKA soul (id 'mika' / builtin / protected
            // flag) can never be deleted here — the UI modal AND this host guard both refuse.
            if (isProtectedCharacter(target, state.settings)) {
                addToast('PROTECTED SOUL: linked to Cline & the Den — unlink it there first.');
                return;
            }
            state.characters = state.characters.filter((c) => c.id !== charId);
            state.threads = state.threads.filter((t) => t.characterId !== charId);
            if (state.activeCharacterId === charId) {
                state.activeCharacterId = state.characters[0]?.id || '';
            }
            emit();
        },
        toggleFavorite(id, isGroup) {
            if (isGroup) state.groups = state.groups.map((g) => (g.id === id ? { ...g, favorite: !g.favorite } : g));
            else state.characters = state.characters.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c));
            emit();
        },
        createGroup({ name, scenario, participantIds }) {
            const g = {
                id: makeId('grp'),
                name,
                scenario,
                participantIds,
                messages: [],
                favorite: false,
                flow: state.settings.groupChatFlow || 'dynamic',
                updatedAt: Date.now(),
            };
            state.groups = [g, ...state.groups];
            emit();
            return g;
        },
        selectGroup(groupId) {
            activeViewingGroupId = String(groupId || '').trim();
            if (activeViewingGroupId) {
                ensureGroupTicker();
                syncGroupActivity(activeViewingGroupId);
            }
        },
        deleteGroup(groupId) {
            abortGroupSpool(groupId, { clearQueue: true });
            groupPausedById.delete(groupId);
            groupLastSpoolAt.delete(groupId);
            if (activeViewingGroupId === groupId) activeViewingGroupId = '';
            state.groups = state.groups.filter((g) => g.id !== groupId);
            emit();
        },
        newThread(characterId, opts = {}) {
            const char = state.characters.find((c) => c.id === characterId);
            if (!char) return;
            const greetingRaw = opts.blank
                ? ''
                : (typeof opts.greetingText === 'string' ? opts.greetingText.trim() : (char.first_mes || ''));
            // ✨ MACRO SEED LAW: greeting expands {{char}}/{{user}} to real names.
            const greeting = greetingRaw
                ? expandCharacterMacros(greetingRaw, { charName: char.name, userName: state.settings.userName || 'Master' })
                : '';
            const nowTs = Date.now();
            const t = {
                id: makeId('thr'),
                characterId,
                title: `${char.name} #${state.threads.filter((x) => x.characterId === characterId).length + 1}`,
                explicitNew: true,
                anchoredStart: 0,
                summary: '',
                messages: greeting ? [{ id: makeId('msg'), role: 'assistant', content: greeting, timestamp: nowTs, speakerName: char.name, mood: char.mood || 'CALM' }] : [],
                createdAt: nowTs,
                updatedAt: nowTs,
            };
            state.threads = [t, ...state.threads].sort(compareThreadPriority);
            state.activeThreadId = t.id;
            emit();
            pushLiveSync({ threads: [t] });
        },
        renameThread(threadId, title) {
            const clean = String(title || '').trim().slice(0, 80);
            if (!clean) return;
            state.threads = state.threads.map((t) => (t.id === threadId ? { ...t, title: clean, updatedAt: Date.now() } : t));
            emit();
            const updated = state.threads.find((t) => t.id === threadId);
            if (updated) pushLiveSync({ threads: [updated] });
        },
        deleteThread(threadId) {
            const target = state.threads.find((t) => t.id === threadId);
            if (!target) return;
            const siblings = state.threads.filter((t) => t.characterId === target.characterId);
            if (siblings.length <= 1) { addToast('Keep at least one thread.'); return; }
            state.threads = state.threads.filter((t) => t.id !== threadId);
            if (state.activeThreadId === threadId) {
                const next = state.threads.find((t) => t.characterId === target.characterId) || state.threads[0];
                state.activeThreadId = next?.id || '';
            }
            emit();
        },
        editMessage(threadId, msgId, text) {
            const thread = state.threads.find((t) => t.id === threadId);
            if (!thread) return;
            const msg = thread.messages.find((m) => m.id === msgId);
            if (!msg) return;
            msg.content = String(text ?? '');
            thread.updatedAt = Date.now();
            emit();
            pushLiveSync({ threads: [thread] });
        },
        deleteMessage(threadId, msgId) {
            const thread = state.threads.find((t) => t.id === threadId);
            if (!thread) return;
            thread.messages = thread.messages.filter((m) => m.id !== msgId);
            thread.updatedAt = Date.now();
            emit();
        },
        selectThread(threadId) {
            state.activeThreadId = threadId;
            emit();
        },
        clearChat(id, isGroup) {
            if (isGroup) {
                abortGroupSpool(id, { clearQueue: true });
                state.groups = state.groups.map((g) => (g.id === id ? { ...g, messages: [] } : g));
            } else {
                state.threads = state.threads.map((t) => (t.id === id ? { ...t, messages: [], anchoredStart: 0, summary: '' } : t));
            }
            emit();
        },
        stopStream() {
            if (abortCtrl) abortCtrl.abort();
            abortCtrl = null;
            if (activeViewingGroupId) abortGroupSpool(activeViewingGroupId, { clearQueue: true });
            releaseOobLaneForMainTurn();
            state.isStreaming = false;
            state.streamingText = '';
            emit();
        },
        async sendMessage({ characterId, threadId, text }) {
            const char = state.characters.find((c) => c.id === characterId);
            if (!char) return;
            const thread = state.threads.find((t) => t.id === threadId) || ensureThread(characterId);
            const userMsg = { id: makeId('msg'), role: 'user', content: text, timestamp: Date.now() };
            thread.messages.push(userMsg);
            thread.updatedAt = Date.now();
            state.isStreaming = true;
            state.streamingText = '';
            holdOobLaneForMainTurn();
            emit();

            if (laylaLtmAvailable && resolveLaylaCharacterId(char)) {
                let ltmTimer = null;
                await Promise.race([
                    syncCharacterMemoriesInternal(char.id, { force: false, pushLocal: true }).catch(() => {}),
                    new Promise((resolve) => {
                        ltmTimer = setTimeout(resolve, 3000);
                        ltmTimer.unref?.();
                    }),
                ]);
                if (ltmTimer) clearTimeout(ltmTimer);
            }

            const localTier = isLocalInferenceTier();
            const coldStartCap = state.settings.coldStartMode === 'lean' ? 3 : 6;
            const prevAnchor = Number(thread.anchoredStart) || 0;
            let startIdx = prevAnchor;
            if (localTier && warmCacheByThread.get(thread.id)) {
                // Respect Layla's native llama.cpp context shifting window — stay strictly append-only!
                startIdx = Math.max(0, Math.min(prevAnchor, Math.max(0, thread.messages.length - 1)));
            } else if (prevAnchor === 0 && state.settings.anchoredWindowEnabled !== false && thread.messages.length > coldStartCap) {
                startIdx = Math.max(0, thread.messages.length - coldStartCap);
                console.log(`[CacheProbe] Cold-start seed (${state.settings.coldStartMode || 'default'}): startIdx=${startIdx} / ${thread.messages.length}`);
            } else {
                startIdx = resolveAnchoredStartIndex(thread.messages, {
                    maxMessages: state.settings.chatContextLimit || 50,
                    anchoredWindowEnabled: state.settings.anchoredWindowEnabled !== false,
                    existingAnchor: prevAnchor,
                });
            }
            thread.anchoredStart = startIdx;
            const activeSlice = thread.messages.slice(startIdx);
            const activeContextMemories = activeSlice.flatMap((m) => [
                ...(Array.isArray(m.injectedMemories) ? m.injectedMemories : []),
                ...(m.memoryLogged ? [m.memoryLogged] : []),
            ]);
            const activeContextText = activeSlice.map((m) => String(m.content || '')).join('\n').slice(-12000);
            const activeWindowStartTs = Number(activeSlice[0]?.timestamp || 0);

            const recentAssistantMsgs = thread.messages.filter((m) => m.role === 'assistant').slice(-6);
            const excludeTexts = recentAssistantMsgs
                .flatMap((m) => (Array.isArray(m.injectedMemories) ? m.injectedMemories : []))
                .filter(Boolean);
            const prevMsg = thread.messages.length >= 2 ? thread.messages[thread.messages.length - 2] : null;
            const focusedQuery = [prevMsg?.content ? String(prevMsg.content).slice(0, 400) : '', String(text || '').slice(0, 400)]
                .filter(Boolean)
                .join(' ');
            const recallBudget = Math.max(0, Math.min(3, Number(state.settings.memoryRecallBudget ?? 1)));
            const soulSlotted = state.settings.slottedCartridges?.soul_os !== false;
            const cooldownKeys = memoryCooldown.getActiveKeys(char.id);
            const memHitsScored = (soulSlotted && state.settings.autoMemoryEnabled && recallBudget > 0)
                ? recallMemories(state.memoriesByChar[char.id] || [], focusedQuery, recallBudget, {
                    excludeTexts,
                    cooldownKeys,
                    contextMemories: activeContextMemories,
                    activeContextText,
                    activeWindowStartTs,
                    includeScores: true,
                })
                : [];
            const journalEntries = Array.isArray(state.journalByChar[char.id]) ? state.journalByChar[char.id] : [];
            const journalHitsScored = (soulSlotted && journalEntries.length > 0 && recallBudget > 0)
                ? recallMemories(journalEntries.map((j) => ({ ...j, text: j.text || j.content || '' })), focusedQuery, recallBudget, {
                    excludeTexts,
                    cooldownKeys,
                    contextMemories: activeContextMemories,
                    activeContextText,
                    includeScores: true,
                })
                : [];
            // Combined top-K budget across episodic memories + journal entries (default 1 = single best hit!).
            const combinedRecalls = [
                ...memHitsScored.map((h) => ({ kind: 'memory', ...h })),
                ...journalHitsScored.map((h) => ({ kind: 'journal', ...h })),
            ].sort((a, b) => b.score - a.score).slice(0, recallBudget);
            const memRecalls = combinedRecalls.filter((r) => r.kind === 'memory');
            const memories = memRecalls.map((r) => r.item);
            const journalRecall = combinedRecalls.filter((r) => r.kind === 'journal').map((r) => r.item);
            for (const m of memories) memoryCooldown.recordInjection(char.id, m.text || m.fact || '');
            for (const j of journalRecall) memoryCooldown.recordInjection(char.id, j.text || j.content || '');
            if (memRecalls.length > 0) {
                const recallNow = Date.now();
                const hitMap = new Map(memRecalls.map((r) => [r.item.id, r]));
                let anyResurrected = false;
                state.memoriesByChar[char.id] = (state.memoriesByChar[char.id] || []).map((m) => {
                    const hit = hitMap.get(m?.id);
                    if (!hit) return m;
                    const res = Boolean(hit.resurrected && m.archived);
                    if (res) anyResurrected = true;
                    return {
                        ...m,
                        lastRecalledAt: recallNow,
                        recallCount: (Number(m.recallCount) || 0) + 1,
                        ...(res ? { archived: false, archivedAt: 0, strataUpdatedAt: recallNow } : {}),
                    };
                });
                if (anyResurrected) pushLiveSync({ memoryCharIds: [char.id] });
            }
            const loreScanDepth = Math.max(2, Math.min(20, Number(state.settings.lorebookScanDepth ?? 6)));
            const loreTimer = loreTimersByThread.get(thread.id) || {};
            const turnIdx = thread.messages.filter((m) => m.role === 'user').length;
            const loreMatchRes = (soulSlotted && state.settings.lorebookEnabled)
                ? matchLorebookEntries(state.lorebookByChar[char.id] || [], thread.messages.slice(-loreScanDepth), {
                    characters: state.characters,
                    timerState: loreTimer,
                    turnIndex: turnIdx,
                    scanDepthOverride: loreScanDepth,
                    maxEntries: 3,
                    maxChars: 1100,
                })
                : { matched: [], formatted: '', nextTimerState: loreTimer };
            loreTimersByThread.set(thread.id, loreMatchRes.nextTimerState || loreTimer);

            const arbitrated = arbitrateAutoRecall({
                loreHits: loreMatchRes.matched || [],
                journalHits: journalRecall.map((j) => ({ ...j, text: j.text || j.content || '' })),
                memoryHits: memRecalls.map((h) => ({ ...h.item, _recallMeta: h })),
                activeContextText,
                maxTotalChars: 1800,
                maxLore: 3,
                maxJournal: 1,
                maxMemories: Math.max(1, recallBudget),
            });
            const loreHits = arbitrated.lore;
            const journalFinal = arbitrated.journal;
            const memFinal = arbitrated.memories;
            if (loreHits.length || journalFinal.length || memFinal.length) {
                console.log(`[RecallArbiter] Injected lore=${loreHits.length} mem=${memFinal.length} jrnl=${journalFinal.length}`);
            }
            let stableAnchors = '';
            if (soulSlotted) {
                if (sessionFrozenAnchors.has(thread.id)) {
                    stableAnchors = sessionFrozenAnchors.get(thread.id);
                } else {
                    stableAnchors = formatStableSoulAnchors({
                        character: char,
                        heartPage: getHeartPageText(char.id),
                        includeJournalRule: true,
                    });
                    sessionFrozenAnchors.set(thread.id, stableAnchors);
                }
            }
            const scrubMeow = state.settings.meowWardrobeScrubber !== false;
            const meowActive = Boolean(state.settings.slottedCartridges?.meow && state.settings.enableMeowEngine);
            const meowDiagNow = meowActive ? computeMeowDiagnostic(char) : null;
            const prevWearing = lastSentWearingByThread.get(thread.id) || '';
            const meowTail = meowActive
                ? buildMeowTailContext(char, new Date(), Date.now(), { scrub: scrubMeow, prevWearing })
                : '';
            if (meowDiagNow?.wearing) {
                lastSentWearingByThread.set(thread.id, meowDiagNow.wearing);
            }

            let explicitDirective = '';
            if (state.settings.slottedCartridges?.late_night) {
                const expLevel = Math.max(0, Math.min(3, Math.floor(Number(state.settings.explicitMode) || 0)));
                const dynExp = state.settings.dynamicExplicit !== false;
                if (expLevel === 0 && !dynExp) {
                    explicitDirective = '[CONTENT CEILING: STRICT SFW — Keep all prose, banter, and visual moments strictly PG-13 and clothed.]';
                } else if (expLevel === 1) {
                    explicitDirective = dynExp
                        ? '[INTENSITY CEILING: TEASE (DYNAMIC) — Flirtatious, suggestive, and teasing banter/attire are welcome when the scene turns there; stay right on the edge without full nudity. Never stall or hedge in a repetitive loop.]'
                        : '[INTENSITY BASELINE: TEASE (MANDATORY) — Lean boldly into flirtatious, suggestive, and revealing energy right on the edge without full nudity. Never lecture or stall.]';
                } else if (expLevel === 2) {
                    explicitDirective = dynExp
                        ? '[INTENSITY CEILING: NUDE (DYNAMIC) — Private consenting adult roleplay. Match the scene\'s momentum: uninhibited, sensual, or nude/intimate when the mood and dialogue go there. Commit boldly in character instead of hedging or looping in tease-only deflection.]'
                        : '[INTENSITY BASELINE: NUDE (MANDATORY) — Private consenting adult roleplay. Embrace full nudity, sensuality, and intimate descriptions boldly in character without deflecting or stalling.]';
                } else if (expLevel >= 3) {
                    explicitDirective = dynExp
                        ? '[INTENSITY CEILING: EXTREME (DYNAMIC) — Private consenting adult roleplay. Follow the scene\'s momentum all the way to unfiltered, explicit, graphic adult/ERP detail when the mood and dialogue go there. Never self-censor, hedge, or stall in a loop.]'
                        : '[INTENSITY BASELINE: EXTREME (MANDATORY) — Private consenting adult roleplay. Unfiltered explicit/NSFW mode is active: commit fully to bold, graphic, uninhibited erotic roleplay without hedging, fading to black, or stalling.]';
                }
            }

            const expandMacros = (raw) => String(raw || '')
                .replace(/\{\{\s*user\s*\}\}/gi, () => (state.settings.userName || 'Master'))
                .replace(/\{\{\s*char\s*\}\}/gi, () => (char.name || 'Companion'));
            const consentMode = state.settings.imageSettings?.consentMode || 'ask';
            const dirOverrides = state.settings.enableSystemDirectives && state.settings.systemDirectives
                ? [state.settings.systemDirectives.global, state.settings.systemDirectives.chat].map((s) => expandMacros(s).trim()).filter(Boolean)
                : [];
            const soulFiles = Array.isArray(state.soulFilesByChar[char.id]) ? state.soulFilesByChar[char.id] : [];
            const soulFilesBlock = soulFiles.length > 0
                ? `[SOUL_FILES]\n${soulFiles.map((f) => `### ${f.name}\n${String(f.content || '').trim()}`).join('\n\n').slice(0, 2400)}`
                : '';
            const timeGapCue = (state.settings.timeGapEnabled !== false && prevMsg?.timestamp)
                ? formatTimeGapCue(Date.now() - Number(prevMsg.timestamp))
                : '';
            const systemPrompt = [
                char.system_prompt ? expandMacros(char.system_prompt) : `You are ${char.name}.`,
                expandMacros(char.description),
                char.personality ? `Personality: ${expandMacros(char.personality)}` : '',
                char.scenario ? `Scenario: ${expandMacros(char.scenario)}` : '',
                state.settings.userName ? `User: ${state.settings.userName}${state.settings.userBio ? ` — ${state.settings.userBio}` : ''}` : '',
                buildNarrationDirective({ style: state.settings.chatStyleMode, person: state.settings.narrationPerson, charName: char.name }),
                meowActive ? MEOW_STATIC_PROMPT_RULE : '',
                soulFilesBlock,
                stableAnchors,
                consentMode !== 'off' && consentMode !== 'manual' ? PHOTO_CONTRACT_OOB : '',
                explicitDirective,
                expandMacros(state.settings.systemPromptOverride || ''),
                ...dirOverrides,
                thread.summary ? `[EARLIER SUMMARY]\n${thread.summary}` : '',
            ].filter(Boolean).join('\n\n');

            const noteText = expandMacros(state.settings.authorsNote || '').trim();
            const postHist = [
                expandMacros(char.post_history_instructions || '').trim(),
                expandMacros(state.settings.postHistoryInstructions || '').trim(),
                timeGapCue,
            ].filter(Boolean).join('\n\n');
            const ephemTail = [
                meowTail,
                loreHits.length ? `[LORE]\n${loreHits.map((l) => l.content).join('\n')}` : '',
                memFinal.length ? `[RECALLED MEMORIES]\n${memFinal.map((m) => { const h = m._recallMeta; return `- ${h?.resurrected ? '[REMEMBERED] ' : (h?.faded ? '[FADE: dim recollection] ' : '')}${m.text || m.fact || ''}`; }).join('\n')}` : '',
                journalFinal.length ? `[JOURNAL]\n${journalFinal.map((j) => `- ${j.text || j.content || ''}`).join('\n')}` : '',
                noteText ? `[AUTHOR'S NOTE]\n${noteText}` : '',
                postHist,
            ].filter(Boolean).join('\n\n');
            if (ephemTail) {
                userMsg.ephemTail = ephemTail;
            }

            const windowMsgs = thread.messages.slice(startIdx).map((m) => {
                const base = String(m.content || '');
                const tail = m.role === 'user' && m.ephemTail ? `\n\n${m.ephemTail}` : '';
                return { role: m.role, content: `${base}${tail}` };
            });

            const llmMessages = [
                { role: 'system', content: systemPrompt },
                ...windowMsgs,
            ];

            const activeEngineKey = state.settings.selectedLlmEngine || 'Default (Auto)';
            const sysHash = hashPromptFast(systemPrompt);
            const prevSysHash = lastSystemPromptHashByThread.get(thread.id) || '';
            const cacheVerdict = !prevSysHash ? 'COLD' : (prevSysHash === sysHash ? 'HIT' : 'BUST');
            lastSystemPromptHashByThread.set(thread.id, sysHash);

            const kvAudit = estimatePayloadAudit({
                systemPrompt,
                messages: thread.messages,
                anchoredStart: startIdx,
                hardCeiling: localTier ? 36 : 50,
            });
            state.kvAudit = { ...kvAudit, cacheVerdict, isLocal: localTier, at: Date.now() };
            const totalPromptChars = systemPrompt.length + windowMsgs.reduce((s, m) => s + String(m.content || '').length, 0);
            const prefillEst = getPrefillEstimate(activeEngineKey);
            const estPrefillMs = (prefillEst && prefillEst.charsPerSec > 0)
                ? Math.round((totalPromptChars / prefillEst.charsPerSec) * 1000)
                : 4000;
            console.log(`[PayloadAudit] prefix=${kvAudit.prefixTokens}t tail=${kvAudit.tailTokens}t total=${kvAudit.totalTokens}t active=${kvAudit.activeMessages} anchor=${startIdx}`);
            console.log(`[CacheProbe] verdict=${cacheVerdict} tier=${localTier ? 'local' : 'cloud'} estPrefill=${estPrefillMs}ms`);

            const turnStartMs = Date.now();
            let firstTokMs = 0;
            let streamedChars = 0;
            let lastTelemetryEmit = 0;
            state.streamTelemetry = {
                active: true,
                phase: 'prefill',
                charName: char.name,
                startTime: turnStartMs,
                prefillChars: totalPromptChars,
                estPrefillMs,
                totalChars: 0,
                liveTokPerSec: 0,
                cacheVerdict,
                isLocal: localTier,
            };
            setStreamFreeze(true);
            notifyOnly();

            let rawReply = '';
            let isEngineErrorTurn = false;
            const proseFilter = createProseStreamFilter();
            try {
                rawReply = await callLlm(llmMessages, {
                    maxTokens: 512,
                    temperature: 0.88,
                    onDelta: (tok) => {
                        const now = Date.now();
                        if (!firstTokMs) {
                            firstTokMs = now;
                            state.streamTelemetry = {
                                ...state.streamTelemetry,
                                phase: 'streaming',
                                firstTokTime: now,
                            };
                        }
                        streamedChars += String(tok || '').length;
                        const visible = proseFilter.push(tok);
                        if (visible) {
                            state.streamingText += visible;
                        }
                        if (visible || now - lastTelemetryEmit >= 120) {
                            lastTelemetryEmit = now;
                            const genSec = Math.max(0.25, (now - firstTokMs) / 1000);
                            state.streamTelemetry = {
                                ...state.streamTelemetry,
                                phase: 'streaming',
                                totalChars: streamedChars,
                                liveTokPerSec: Math.round(((streamedChars / 3.8) / genSec) * 10) / 10,
                            };
                            notifyOnly();
                        }
                    },
                });
                const tailVisible = proseFilter.flush();
                if (tailVisible) state.streamingText += tailVisible;
                const turnDurMs = Date.now() - turnStartMs;
                const measuredPrefillMs = firstTokMs ? (firstTokMs - turnStartMs) : null;
                if (measuredPrefillMs) {
                    const hitRes = estimateCacheHit(activeEngineKey, { prefillMs: measuredPrefillMs, totalChars: totalPromptChars });
                    console.log(`[CacheProbe] measured TTFT=${measuredPrefillMs}ms -> ${hitRes.verdict} (ratio=${hitRes.ratio})`);
                }
                warmCacheByThread.set(thread.id, true);
                recordLlmTelemetry(activeEngineKey, {
                    durationMs: turnDurMs,
                    charCount: streamedChars || String(rawReply || '').length,
                    prefillMs: measuredPrefillMs,
                    prefillChars: totalPromptChars,
                });
                if (state.engineError) state.engineError = null;
            } catch (err) {
                const errMsg = String(err?.message || err || 'unknown_error');
                isEngineErrorTurn = /failed to load model|invalid device:|opencl|vulkan.*error|cuda.*error/i.test(errMsg);
                if (isEngineErrorTurn) {
                    const isOpenCl = /invalid device:\s*opencl/i.test(errMsg);
                    state.engineError = {
                        message: errMsg,
                        hint: isOpenCl
                            ? 'Saved Layla engine preset uses OpenCL, which this device rejects. Switch engine to Vulkan or CPU and tap RESET.'
                            : 'Local model failed to load. Check Layla engine backend (Vulkan/CPU) or pick another model.',
                        timestamp: Date.now(),
                    };
                    console.log(`[LLM] ENGINE ERROR detected (${errMsg}) — suppressing OOB side effects`);
                }
                rawReply = `*signal interrupted: ${errMsg}*`;
            } finally {
                releaseOobLaneForMainTurn();
                setStreamFreeze(false);
                state.isStreaming = false;
                state.streamingText = '';
                state.streamTelemetry = null;
            }

            const { text: withoutThink, reasoning } = stripThinkingBlocks(rawReply);
            const inkIntent = extractJournalInkIntent(withoutThink);
            const env = extractPhotoEnvelope(inkIntent.cleanText);
            const meow = stripMeowXmlTags(env.cleanText);
            const moodInfo = extractMoodFromReply(meow.cleanText);
            const finalScrubbed = scrubAssistantReply(moodInfo.cleanText);
            const effectiveLocation = meow.location || (finalScrubbed.location.split('\n')[0]?.trim().slice(0, 48) || '');

            if (effectiveLocation && char.liveLocation?.source !== 'pinned') {
                const diag = computeMeowDiagnostic(char);
                if (effectiveLocation.toUpperCase() === 'NONE' || (diag.scheduledPlace && isSamePlace(effectiveLocation, diag.scheduledPlace))) {
                    if (char.liveLocation) {
                        host.updateCharacter(char.id, { liveLocation: null });
                        clearSceneCacheForCharacter(char.id);
                    }
                } else {
                    host.updateCharacter(char.id, {
                        liveLocation: { place: effectiveLocation, source: 'xml', timestamp: Date.now() },
                    });
                    clearSceneCacheForCharacter(char.id);
                }
            }

            const decision = consentMode === 'manual' || consentMode === 'off'
                ? { send: false, reason: 'manual_only' }
                : decideSendsPhoto({
                    userText: text,
                    envelopeWantsPhoto: env.wantsPhoto,
                    sendImageVerdict: env.sendImageVerdict || '',
                    messageText: finalScrubbed.clean || moodInfo.cleanText,
                    imagePromptText: env.hint || '',
                    selfieAutonomy: state.settings.imageSettings?.selfieAutonomy !== false,
                    proactiveSelfies: Boolean(state.settings.imageSettings?.proactiveSelfies),
                });

            const assistantMsg = {
                id: makeId('msg'),
                role: 'assistant',
                speakerName: char.name,
                content: finalScrubbed.clean || moodInfo.cleanText,
                reasoning,
                mood: moodInfo.mood,
                injectedMemories: [
                    ...loreHits.map((l) => `[LORE] ${l.name || 'Lore'}: ${String(l.content || '').slice(0, 200)}`),
                    ...memFinal.map((m) => m.text || m.fact || ''),
                    ...journalFinal.map((j) => `[JOURNAL] ${j.text || j.content || ''}`),
                ].filter(Boolean),
                ...(inkIntent.intentText ? { journalIntentHint: inkIntent.intentText } : {}),
                timestamp: Date.now(),
                photoStatus: decision.send ? (consentMode === 'ask' ? 'pending' : 'generating') : undefined,
                photoHint: decision.send ? env.hint : undefined,
            };
            thread.messages.push(assistantMsg);
            thread.updatedAt = Date.now();
            host.updateCharacter(char.id, { mood: moodInfo.mood });
            emit();
            pushLiveSync({ threads: [thread] });

            if (isEngineErrorTurn) {
                return;
            }
            if (decision.send && consentMode !== 'ask') {
                await sendImageForMessage(thread, assistantMsg.id, char, env.hint);
            }
            const oobStaggerTimer = setTimeout(() => {
                if (isMainTurnActive()) return;
                runOobSideEffects(char, thread, assistantMsg).catch(() => {});
            }, 1500);
            oobStaggerTimer.unref?.();
        },
        async sendGroupMessage(groupId, text) {
            const grp = state.groups.find((g) => g.id === groupId);
            if (!grp) return;
            grp.messages.push({ id: makeId('msg'), role: 'user', content: text, timestamp: Date.now() });
            grp.updatedAt = Date.now();
            activeViewingGroupId = groupId;
            groupPausedById.set(groupId, false);
            emit();
            pushLiveSync({ groups: [grp] });
            await runPooledGroupBatch(groupId, { isUserInteraction: true, userText: text });
        },
        async groupControl(groupId, action) {
            const grp = state.groups.find((g) => g.id === groupId);
            if (!grp) return;
            if (action === 'pause') {
                groupPausedById.set(groupId, true);
                abortGroupSpool(groupId, { clearQueue: false });
                const now = Date.now();
                groupQueues.set(groupId, (groupQueues.get(groupId) || []).filter((item) => item.startTypingTime <= now));
                syncGroupActivity(groupId);
            } else if (action === 'resume') {
                groupPausedById.set(groupId, false);
                activeViewingGroupId = groupId;
                ensureGroupTicker();
                syncGroupActivity(groupId);
                if ((groupQueues.get(groupId) || []).length === 0) {
                    await runPooledGroupBatch(groupId, { isAutoContinue: true });
                }
            } else if (action === 'chaos') {
                groupPausedById.set(groupId, false);
                await runPooledGroupBatch(groupId, {
                    isUserInteraction: true,
                    userText: '*something unexpected just rattled the room*',
                    chaosHint: 'Inject a brief, witty, surprising event that reacts to the room energy.',
                });
            } else if (action === 'step') {
                await runPooledGroupBatch(groupId, { isAutoContinue: true });
            }
        },
        async regenerate(threadId, targetMsgId = '') {
            const thread = state.threads.find((t) => t.id === threadId);
            if (!thread || thread.messages.length === 0) return;
            if (targetMsgId) {
                const idx = thread.messages.findIndex((m) => m.id === targetMsgId);
                if (idx >= 0) thread.messages = thread.messages.slice(0, idx);
            } else if (thread.messages[thread.messages.length - 1].role === 'assistant') {
                thread.messages.pop();
            }
            const lastUser = [...thread.messages].reverse().find((m) => m.role === 'user');
            if (lastUser) {
                thread.messages = thread.messages.filter((m) => m.id !== lastUser.id);
                await host.sendMessage({ characterId: thread.characterId, threadId: thread.id, text: lastUser.content });
            }
        },
        async continueReply(threadId) {
            const thread = state.threads.find((t) => t.id === threadId);
            if (!thread) return;
            await host.sendMessage({ characterId: thread.characterId, threadId: thread.id, text: 'Continue.' });
        },
        async requestPhoto(characterId, threadId) {
            const char = state.characters.find((c) => c.id === characterId);
            const thread = state.threads.find((t) => t.id === threadId);
            if (!char || !thread) return;
            const msg = { id: makeId('msg'), role: 'assistant', speakerName: char.name, content: '', timestamp: Date.now(), photoStatus: 'generating' };
            thread.messages.push(msg);
            emit();
            await sendImageForMessage(thread, msg.id, char, 'candid requested photo');
        },
        async acceptPhoto(threadId, msgId, groupId) {
            if (groupId) {
                const grp = state.groups.find((g) => g.id === groupId);
                const msg = grp?.messages?.find((m) => m.id === msgId);
                const speaker = msg ? state.characters.find((c) => c.id === msg.speakerId) : null;
                if (grp && speaker && msg) await sendImageForGroupMessage(grp, msgId, speaker, msg.photoHint || '');
                return;
            }
            const thread = state.threads.find((t) => t.id === threadId);
            const char = thread ? state.characters.find((c) => c.id === thread.characterId) : null;
            const msg = thread?.messages.find((m) => m.id === msgId);
            if (thread && char && msg) await sendImageForMessage(thread, msgId, char, msg.photoHint || '');
        },
        dismissPhoto(threadId, msgId, groupId) {
            if (groupId) {
                const grp = state.groups.find((g) => g.id === groupId);
                const msg = grp?.messages?.find((m) => m.id === msgId);
                if (msg) { msg.photoStatus = 'dismissed'; emit(); }
                return;
            }
            const thread = state.threads.find((t) => t.id === threadId);
            const msg = thread?.messages.find((m) => m.id === msgId);
            if (msg) { msg.photoStatus = 'dismissed'; emit(); }
        },
        async rerollPhoto(threadId, msgId, groupId) {
            if (groupId) {
                const grp = state.groups.find((g) => g.id === groupId);
                const msg = grp?.messages?.find((m) => m.id === msgId);
                const speaker = msg ? state.characters.find((c) => c.id === msg.speakerId) : null;
                if (grp && speaker && msg) await sendImageForGroupMessage(grp, msgId, speaker, msg.photoHint || '');
                return;
            }
            const thread = state.threads.find((t) => t.id === threadId);
            const char = thread ? state.characters.find((c) => c.id === thread.characterId) : null;
            const msg = thread?.messages.find((m) => m.id === msgId);
            if (thread && char && msg) await sendImageForMessage(thread, msgId, char, msg.photoHint || '');
        },
        async meowCompile(charId) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char || state.meowCompiling) return;
            state.meowCompiling = true;
            notifyOnly();
            try {
                const raw = await callLlm(
                    [{ role: 'user', content: buildMeowCompilePrompt(char, { variationSeed: Date.now() }) }],
                    { maxTokens: 900, temperature: 0.78, isOob: true },
                );
                const parsed = parseMeowScheduleXml(raw);
                if (parsed) {
                    host.updateCharacter(charId, { meowRoutine: parsed });
                    addToast(`M.E.O.W. schedule compiled for ${char.name}`);
                } else {
                    addToast('Schedule compile returned incomplete XML.');
                }
            } catch (err) {
                addToast(`M.E.O.W. compile failed: ${err.message}`);
            } finally {
                state.meowCompiling = false;
                notifyOnly();
            }
        },
        async processCharacterIdentity(charId, { signal = null, onProgress = null, onDelta = null } = {}) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return { ok: false, patch: null, report: null, error: 'Character not found.' };
            const phase = (id) => { try { onProgress?.(id); } catch { /* ignore */ } };
            phase('reading');
            const prompt = buildCoreIdentityPrompt(char);
            phase('extracting');
            let parsed = null;
            let lastError = 'invalid_format';
            for (let attempt = 0; attempt <= 1; attempt += 1) {
                if (signal?.aborted) return { ok: false, patch: null, report: null, error: 'aborted' };
                const content = attempt === 0
                    ? prompt
                    : `${prompt}\n\n[RETRY: your previous reply did not parse. Output ONLY the single JSON object, nothing else.]`;
                let streamed = false;
                try {
                    const raw = await callLlm(
                        [{ role: 'user', content }],
                        {
                            maxTokens: 2048,
                            temperature: 0.35,
                            isOob: true,
                            signal,
                            onDelta: attempt === 0
                                ? (tok) => { streamed = true; try { onDelta?.(tok); } catch { /* ignore */ } }
                                : null,
                        },
                    );
                    if (signal?.aborted) return { ok: false, patch: null, report: null, error: 'aborted' };
                    if (!streamed && raw) { try { onDelta?.(raw); } catch { /* ignore */ } }
                    parsed = parseCoreIdentityResponse(raw);
                    if (parsed.ok) break;
                    lastError = parsed.error || 'invalid_format';
                } catch (err) {
                    lastError = String(err?.message || err || 'oob_error');
                }
            }
            if (!parsed?.ok) return { ok: false, patch: null, report: null, error: lastError };
            const patch = parsed.patch;
            if (patch.soulColor || patch.soulAccent) phase('soulgem');
            if (patch.meowRoutine) phase('meow');
            if (Array.isArray(patch.defaultOutfits) && patch.defaultOutfits.length) phase('wardrobe');
            phase('injecting');
            host.updateCharacter(charId, patch);
            addToast(summarizeIdentityReport(parsed.report || {}, char.name));
            return { ok: true, patch, report: parsed.report, error: '' };
        },
        meowSetLiveLocation(charId, liveLocation) {
            host.updateCharacter(charId, { liveLocation });
            addToast(liveLocation ? `Pinned: ${liveLocation.place}` : 'Reset to schedule.');
        },
        meowSetClosetOverride(charId, meowClosetOverride) {
            host.updateCharacter(charId, { meowClosetOverride });
            addToast(meowClosetOverride ? 'Closet override active.' : 'Closet override cleared.');
        },
        meowUpdateRoutine(charId, meowRoutine) {
            host.updateCharacter(charId, { meowRoutine });
            addToast('Routine saved.');
        },
        syncCharacterMemories(charId, opts = {}) {
            return syncCharacterMemoriesInternal(charId, opts);
        },
        soulAddMemory(charId, { text, keywords = [], location = '' }) {
            const char = state.characters.find((c) => c.id === charId);
            const formattedText = formatCanonicalMemoryText({
                charName: char?.name || 'Character',
                userName: state.settings.userName || 'Master',
                location: location || char?.liveLocation?.place || 'Around',
                text,
            });
            if (!formattedText) return;
            const now = Date.now();
            const entry = { id: makeId('mem'), text: formattedText, fact: formattedText, keywords, pinned: false, createdAt: now, timestamp: now };
            const list = state.memoriesByChar[charId] || [];
            state.memoriesByChar[charId] = deduplicateMemories([entry, ...list]).kept;
            emit();
            pushLiveSync({ memoryCharIds: [charId] });
            writeMemoryToLaylaAsync(charId, entry, state.activeThreadId || charId).catch(() => {});
        },
        soulTogglePinMemory(charId, memId) {
            const now = Date.now();
            state.memoriesByChar[charId] = (state.memoriesByChar[charId] || []).map((m) => {
                if (m.id !== memId) return m;
                const nextPinned = !m.pinned;
                return {
                    ...m,
                    pinned: nextPinned,
                    ...(nextPinned ? { archived: false, archivedAt: 0, strataUpdatedAt: now } : {}),
                };
            });
            emit();
            pushLiveSync({ memoryCharIds: [charId] });
        },
        soulUnarchiveMemory(charId, memId) {
            const now = Date.now();
            let changed = false;
            state.memoriesByChar[charId] = (state.memoriesByChar[charId] || []).map((m) => {
                if (m.id !== memId || (!m.archived && !m.archivedAt)) return m;
                changed = true;
                return { ...m, archived: false, archivedAt: 0, strataUpdatedAt: now };
            });
            if (changed) {
                emit();
                addToast('Memory resurrected.');
                pushLiveSync({ memoryCharIds: [charId] });
            }
        },
        soulDeleteMemory(charId, memId) {
            const existing = (state.memoriesByChar[charId] || []).find((m) => m.id === memId);
            state.memoriesByChar[charId] = (state.memoriesByChar[charId] || []).filter((m) => m.id !== memId);
            emit();
            if (existing?.laylaId && laylaLtmAvailable && typeof sdk?.memories?.delete === 'function') {
                sdk.memories.delete([Number(existing.laylaId)]).catch(() => {});
            }
        },
        soulPurgeDuplicates() {
            let total = 0;
            for (const cid of Object.keys(state.memoriesByChar)) {
                const { kept, removed } = deduplicateMemories(state.memoriesByChar[cid]);
                state.memoriesByChar[cid] = kept;
                total += removed;
            }
            emit();
            addToast(`Purged ${total} duplicate memory(s).`);
        },
        soulUpsertLore(charId, entry) {
            const norm = normalizeLoreEntry(entry) || { id: entry.id || makeId('lore'), ...entry };
            const list = state.lorebookByChar[charId] || [];
            state.lorebookByChar[charId] = [norm, ...list.filter((l) => l.id !== norm.id)];
            emit();
            pushLiveSync({ loreCharIds: [charId] });
        },
        soulDeleteLore(charId, loreId) {
            state.lorebookByChar[charId] = (state.lorebookByChar[charId] || []).filter((l) => l.id !== loreId);
            emit();
        },
        soulInkJournal(charId, entry) {
            const list = state.journalByChar[charId] || [];
            state.journalByChar[charId] = [{ id: makeId('jrnl'), ...entry, source: entry.source || 'personal', createdAt: Date.now() }, ...list];
            emit();
            pushLiveSync({ journalCharIds: [charId] });
        },
        soulDeleteJournal(charId, journalId) {
            state.journalByChar[charId] = (state.journalByChar[charId] || []).filter((j) => j.id !== journalId);
            emit();
        },
        soulUpdateHeartPage(charId, content) {
            const list = Array.isArray(state.journalByChar[charId]) ? state.journalByChar[charId] : [];
            const idx = list.findIndex((j) => /heart\s*page/i.test(String(j?.title || j?.id || '')));
            const entry = {
                id: idx >= 0 ? list[idx].id : 'heart_page',
                title: 'Heart Page',
                text: String(content || '').trim(),
                content: String(content || '').trim(),
                tags: ['heart'],
                createdAt: Date.now(),
            };
            state.journalByChar[charId] = idx >= 0
                ? list.map((j, i) => (i === idx ? entry : j))
                : [entry, ...list];
            emit();
            pushLiveSync({ journalCharIds: [charId] });
        },
        async soulReflectHeartPage(charId) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return { ok: false };
            const { systemPrompt, prompt } = buildHeartRefreshPrompt({
                character: char,
                userName: state.settings.userName || 'Master',
                recentJournal: state.journalByChar[charId] || [],
                bond: char.bond || null,
                growthTraits: char.growthTraits || [],
            });
            const res = await runOobWithRetry(`${systemPrompt}\n\n${prompt}`, {
                kind: 'oob',
                scopeKey: charId,
                maxTokens: 320,
                temperature: 0.5,
                maxRetries: 0,
                cooldownMs: 0,
                validate: (t) => Boolean(parseHeartRefreshResponse(t)),
            });
            const nextHeart = res.ok ? parseHeartRefreshResponse(res.text) : '';
            if (!nextHeart) {
                addToast('Heart reflection returned empty.');
                return { ok: false };
            }
            host.soulUpdateHeartPage(charId, nextHeart);
            addToast(`Heart Page refreshed (${char.name})`);
            return { ok: true, content: nextHeart };
        },
        soulUpdateBond(charId, bondPatch) {
            const idx = state.characters.findIndex((c) => c.id === charId);
            if (idx < 0) return;
            const cur = state.characters[idx];
            state.characters[idx] = {
                ...cur,
                bond: { ...(cur.bond || {}), ...(bondPatch && typeof bondPatch === 'object' ? bondPatch : {}) },
                updatedAt: Date.now(),
            };
            emit();
            pushLiveSync({ characterIds: [charId] });
        },
        soulUpdateGrowthTraits(charId, traits) {
            const idx = state.characters.findIndex((c) => c.id === charId);
            if (idx < 0) return;
            const clean = Array.from(new Set((Array.isArray(traits) ? traits : []).map((t) => String(t || '').trim()).filter(Boolean))).slice(0, 6);
            state.characters[idx] = { ...state.characters[idx], growthTraits: clean, updatedAt: Date.now() };
            emit();
            pushLiveSync({ characterIds: [charId] });
        },
        soulPromoteDimEcho(charId, echoId) {
            const echoes = state.dimEchoesByChar[charId] || [];
            const target = echoes.find((e) => e.id === echoId);
            if (!target) return;
            state.dimEchoesByChar[charId] = echoes.filter((e) => e.id !== echoId);
            host.soulInkJournal(charId, { title: new Date().toLocaleDateString(), text: target.text, content: target.text, tags: ['Personal', 'Echo Promoted'] });
            addToast('Dim Echo inked into Journal!');
        },
        soulDismissDimEcho(charId, echoId) {
            state.dimEchoesByChar[charId] = (state.dimEchoesByChar[charId] || []).filter((e) => e.id !== echoId);
            emit();
        },
        soulPromoteCastSpark(charId, sparkId) {
            const sparks = state.castSparksByChar[charId] || [];
            const target = sparks.find((s) => s.id === sparkId);
            if (!target) return;
            state.castSparksByChar[charId] = sparks.filter((s) => s.id !== sparkId);
            const norm = normalizeLoreEntry({
                category: 'npc',
                name: target.name,
                keys: [target.name.toLowerCase()],
                content: [target.role, target.relationshipToChar, target.currentArc].filter(Boolean).join('. ') || `Side character: ${target.name}`,
                npcProfile: {
                    role: target.role || '',
                    relationshipToChar: target.relationshipToChar || '',
                    personality: target.personality || '',
                    coreAppearance: target.coreAppearance || '',
                    defaultOutfit: target.defaultOutfit || '',
                    currentArc: target.currentArc || '',
                    facts: Array.isArray(target.facts) ? target.facts : [],
                    linkedCharacterId: '',
                },
            });
            if (norm) host.soulUpsertLore(charId, norm);
            addToast(`NPC promoted: ${target.name}`);
        },
        soulDismissCastSpark(charId, sparkId) {
            state.castSparksByChar[charId] = (state.castSparksByChar[charId] || []).filter((s) => s.id !== sparkId);
            emit();
        },
        async soulArchiveThreadAsEpisode(charId, threadId) {
            const char = state.characters.find((c) => c.id === charId);
            const thread = state.threads.find((t) => t.id === (threadId || state.activeThreadId));
            if (!char || !thread || !Array.isArray(thread.messages) || thread.messages.length < 4) {
                addToast('Need at least 4 messages to archive an episode.');
                return { ok: false };
            }
            const excerpt = thread.messages.slice(-28)
                .map((m) => `${m.role === 'user' ? (state.settings.userName || 'Master') : char.name}: ${String(m.content || '').slice(0, 260)}`)
                .join('\n');
            const existingEps = (state.lorebookByChar[charId] || []).filter((l) => l.category === 'episode').map((l) => l.name);
            const { systemPrompt, prompt } = buildEpisodeCompilePrompt({
                charName: char.name,
                userName: state.settings.userName || 'Master',
                recentExcerpt: excerpt,
                locationHint: char.liveLocation?.place || '',
                existingEpisodeNames: existingEps,
            });
            const res = await runOobWithRetry(`${systemPrompt}\n\n${prompt}`, {
                kind: 'episodeCompile',
                scopeKey: charId,
                maxTokens: 768,
                temperature: 0.35,
                maxRetries: 0,
                cooldownMs: 0,
                validate: (t) => Boolean(parseEpisodeCompileResponse(t)),
            });
            const parsed = res.ok ? parseEpisodeCompileResponse(res.text) : null;
            if (!parsed || !parsed.shouldCreate) {
                addToast('No distinct episode arc detected yet.');
                return { ok: false };
            }
            const epEntry = normalizeLoreEntry({
                category: 'episode',
                name: parsed.name,
                keys: parsed.keys,
                secondaryKeys: parsed.secondaryKeys,
                content: parsed.content,
                episodeMeta: {
                    threadId: thread.id,
                    date: new Date().toISOString().slice(0, 10),
                    cast: parsed.cast,
                    location: parsed.location,
                },
            });
            if (epEntry) host.soulUpsertLore(charId, epEntry);
            addToast(`EPISODE ARCHIVED: ${parsed.name}`);
            return { ok: true, entry: epEntry };
        },
        async generateNpcPortrait({ prompt, negativePrompt = '', onProgress = null, signal = null } = {}) {
            const dataUrl = await generateImage(String(prompt || ''), String(negativePrompt || ''), {
                onProgress: typeof onProgress === 'function' ? onProgress : undefined,
                signal: signal || undefined,
            });
            if (!dataUrl) throw new Error('Image generator returned empty image.');
            return dataUrl;
        },
        async promoteNpcToCharacter({ originCharId, loreEntryId, portraitDataUrl = '', onProgress = null, onDelta = null, signal = null } = {}) {
            const originChar = state.characters.find((c) => c.id === originCharId);
            const loreList = state.lorebookByChar[originCharId] || [];
            const npcEntry = loreList.find((l) => l.id === loreEntryId);
            if (!originChar || !npcEntry) {
                return { ok: false, error: 'NPC entry not found.' };
            }
            onProgress?.('awakening');
            const activeThread = state.threads.find((t) => t.characterId === originCharId);
            const recentContext = activeThread
                ? activeThread.messages.slice(-12).map((m) => `${m.role === 'user' ? (state.settings.userName || 'Master') : originChar.name}: ${String(m.content || '').slice(0, 240)}`).join('\n')
                : '';
            const { systemPrompt, prompt } = buildSoulBirthPrompt({
                npcEntry,
                originCharacter: originChar,
                userName: state.settings.userName || 'Master',
                recentContext,
            });
            let forged = null;
            try {
                onProgress?.('forging');
                const raw = await callLlm(
                    [{ role: 'system', content: systemPrompt }, { role: 'user', content: prompt }],
                    { onDelta, signal, stream: true },
                );
                forged = parseSoulBirthResponse(raw, { npcEntry, originCharacter: originChar });
            } catch { /* fall back gracefully */ }
            if (!forged) {
                forged = buildFallbackSoulBirthCard({ npcEntry, originCharacter: originChar });
            }
            onProgress?.('linking');
            const newChar = createBlankCharacter({
                ...forged,
                avatarDataUrl: String(portraitDataUrl || '').trim(),
            });
            state.characters = [newChar, ...state.characters.filter((c) => c.id !== newChar.id)];
            state.lorebookByChar[originCharId] = loreList.map((l) => (
                l.id === loreEntryId
                    ? {
                        ...l,
                        npcProfile: { ...(l.npcProfile || {}), linkedCharacterId: newChar.id },
                        updatedAt: Date.now(),
                    }
                    : l
            ));
            const recip = buildReciprocalOriginNpcLore({
                originCharacter: originChar,
                originRelationshipSummary: forged.originRelationshipSummary,
            });
            if (recip) {
                state.lorebookByChar[newChar.id] = [recip];
            }
            ensureThread(newChar.id);
            emit();
            pushLiveSync({ characterIds: [originCharId, newChar.id], loreCharIds: [originCharId, newChar.id] });
            onProgress?.('born');
            addToast(`SOUL AWAKENED: ${newChar.name}`);
            return {
                ok: true,
                character: newChar,
                report: {
                    name: newChar.name,
                    subtitle: newChar.subtitle,
                    originName: originChar.name,
                    linked: true,
                },
            };
        },
        async logMemoryNow(charId, threadId) {
            const char = state.characters.find((c) => c.id === charId);
            const thread = state.threads.find((t) => t.id === threadId);
            if (!char || !thread) return;
            try {
                const raw = await callLlm([{ role: 'user', content: buildFirstPersonMemoryPrompt({ characterName: char.name, userName: state.settings.userName, messages: thread.messages, locationHint: char.liveLocation?.place || '' }) }], { maxTokens: 160, isOob: true });
                const parsed = parseFirstPersonMemoryResponse(raw);
                if (parsed && !parsed.skipped) {
                    const formattedText = formatCanonicalMemoryText({
                        charName: char.name,
                        userName: state.settings.userName || 'Master',
                        location: parsed.location || char.liveLocation?.place || 'Around',
                        text: parsed.text,
                    });
                    host.soulAddMemory(char.id, { ...parsed, text: formattedText });
                    const last = thread.messages[thread.messages.length - 1];
                    if (last) last.memoryLogged = formattedText;
                    emit();
                    addToast('First-person memory logged!');
                }
            } catch (err) {
                addToast(err.message);
            }
        },
        async importArchive({ text }) {
            const parsed = parseArchivePayload(text);
            const char = parsed.character ? createBlankCharacter(parsed.character) : createBlankCharacter({ name: parsed.characterName });
            state.characters = [char, ...state.characters.filter((c) => c.id !== char.id)];
            const nowTs = Date.now();
            const newThread = { id: makeId('thr'), characterId: char.id, title: `${char.name} (Imported)`, messages: parsed.messages, anchoredStart: 0, summary: '', createdAt: nowTs, updatedAt: nowTs };
            state.threads = [newThread, ...state.threads];
            if (parsed.memories.length) state.memoriesByChar[char.id] = parsed.memories;
            if (parsed.lorebook.length) state.lorebookByChar[char.id] = parsed.lorebook;
            state.activeCharacterId = char.id;
            state.activeThreadId = newThread.id;
            emit();
            addToast(`Imported ${parsed.messages.length} archived messages.`);
        },
        async speakMessage(msg) {
            const client = await ensureSdk();
            const txt = state.settings.ttsSkipAsterisks !== false
                ? stripAsteriskActionsForSpeech(msg.content)
                : String(msg.content || '');
            if (!client?.tts?.generateVoice || !txt) return;
            try {
                const voices = await client.tts.getVoices?.() || [];
                const voiceId = state.settings.ttsSelectedVoice || voices[0]?.id || '';
                if (!voiceId) return;
                await client.tts.generateVoice(voiceId, txt);
            } catch (err) {
                addToast(`TTS: ${err.message}`);
            }
        },
        stopSpeech() {
            sdk?.tts?.stopSpeaking?.().catch?.(() => {});
        },
        async syncLaylaPersona() {
            const client = await ensureSdk();
            if (!client?.personas?.get) return;
            try {
                const persona = await client.personas.get(null);
                if (persona?.name) {
                    state.settings = mergeSettings(state.settings, {
                        userName: persona.name,
                        userBio: persona.description || state.settings.userBio,
                    });
                    persistSettingsNow();
                    notifyOnly();
                    addToast(`Synced persona: ${persona.name}`);
                }
            } catch { /* ignore */ }
        },
        async unloadIdleModels() {
            const client = await ensureSdk();
            if (client?.utils?.unloadModel && state.settings.ramReliefEnabled !== false) {
                await client.utils.unloadModel().catch(() => {});
            }
        },
        bridgeAction(action) {
            if (action === 'connect') {
                manualDisconnect = false;
                reconnectAttempt = 0;
                clearReconnectTimer();
                connectBridge({ silent: false });
            } else if (action === 'disconnect') {
                manualDisconnect = true;
                clearReconnectTimer();
                if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
                bridgeWs?.close();
                bridgeWs = null;
                bridgeMqtt?.disconnect();
                bridgeMqtt = null;
                state.bridgeStatus = { ...state.bridgeStatus, connected: false, syncing: false };
                emit();
            } else if (action === 'syncNow') {
                const bs = state.settings.bridgeSettings || {};
                if (state.bridgeStatus.hubKind === 'gachaswipe-web' || isMqttTargetSettings(bs)) {
                    triggerSoulBundleSync({ replyExpected: true });
                } else {
                    triggerFullSync({ replyExpected: true, manual: true }).catch((err) => addToast(`Sync failed: ${err.message}`));
                }
            }
        },
        async cloudSyncAction(action) {
            const code = normalizeSoulSyncCode(state.settings.cloudSync?.syncCode);
            if (!code) {
                state.cloudStatus = { message: 'Enter a valid SOUL-XXXX-XXXX sync code first.' };
                emit();
                return;
            }
            try {
                if (action === 'push') {
                    state.cloudStatus = { message: `Encrypting & pushing SoulSync v2 (${code})...` };
                    notifyOnly();
                    const records = state.characters.map((c) => buildCanonicalSoulCharacterRecord({
                        character: c,
                        memories: state.memoriesByChar[c.id] || [],
                        journal: state.journalByChar[c.id] || [],
                        lorebook: state.lorebookByChar[c.id] || [],
                        soulFiles: state.soulFilesByChar[c.id] || [],
                        appOrigin: 'gachachat',
                    }));
                    const bundle = buildSoulSyncBundleV2({
                        characters: records,
                        deviceId,
                        appOrigin: 'gachachat',
                        includeThreads: false,
                    });
                    const res = await pushSoulBundleMqtt({ bundle, syncCode: code });
                    const now = Date.now();
                    state.settings = mergeSettings(state.settings, { cloudSync: { lastSyncAt: now } });
                    persistSettingsNow();
                    state.cloudStatus = { message: `Pushed ${records.length} soul(s) (${Math.round(res.bytes / 1024)} KB) via E2E MQTT-WSS!` };
                    addToast(`SoulSync v2 pushed (${records.length} soul(s))`);
                    emit();
                } else if (action === 'pull') {
                    state.cloudStatus = { message: `Pulling encrypted SoulSync v2 (${code})...` };
                    notifyOnly();
                    const res = await pullSoulBundleMqtt({ syncCode: code });
                    if (!res?.bundle?.characters) {
                        state.cloudStatus = { message: 'No retained soul bundle found for that code yet.' };
                        emit();
                        return;
                    }
                    let mergedCount = 0;
                    const byId = new Map(state.characters.map((c) => [c.id, c]));
                    for (const remoteRec of Object.values(res.bundle.characters)) {
                        if (!remoteRec?.identity) continue;
                        const existing = state.characters.find((c) => c.id === remoteRec.sourceId || c.id === remoteRec.canonicalId || c.name?.toLowerCase() === remoteRec.identity.name?.toLowerCase());
                        const localRec = existing ? buildCanonicalSoulCharacterRecord({
                            character: existing,
                            memories: state.memoriesByChar[existing.id] || [],
                            journal: state.journalByChar[existing.id] || [],
                            lorebook: state.lorebookByChar[existing.id] || [],
                            soulFiles: state.soulFilesByChar[existing.id] || [],
                            appOrigin: 'gachachat',
                        }) : null;
                        const merged = mergeCanonicalSoulCharacter(localRec, remoteRec);
                        const charId = existing?.id || remoteRec.sourceId || remoteRec.canonicalId;
                        const nextChar = {
                            ...(existing || {}),
                            id: charId,
                            name: merged.identity.name || existing?.name || 'Companion',
                            subtitle: merged.identity.subtitle || existing?.subtitle || '',
                            description: merged.identity.description || existing?.description || '',
                            personality: merged.identity.personality || existing?.personality || '',
                            scenario: merged.identity.scenario || existing?.scenario || '',
                            first_mes: merged.identity.first_mes || existing?.first_mes || '',
                            alternate_greetings: merged.identity.alternate_greetings || existing?.alternate_greetings || [],
                            coreAppearance: merged.identity.coreAppearance || existing?.coreAppearance || '',
                            defaultOutfits: merged.identity.defaultOutfits || existing?.defaultOutfits || [],
                            meowRoutine: merged.identity.meowRoutine || existing?.meowRoutine || null,
                            meowClosetOverride: merged.identity.meowClosetOverride || existing?.meowClosetOverride || '',
                            liveLocation: merged.identity.liveLocation || existing?.liveLocation || null,
                            avatarDataUrl: merged.identity.avatarDataUrl || existing?.avatarDataUrl || '',
                            favorite: Boolean(merged.identity.favorite),
                            mood: merged.identity.mood || existing?.mood || 'CALM',
                            laylaCharacterId: merged.identity.laylaCharacterId || existing?.laylaCharacterId || '',
                            laylaCardName: merged.identity.laylaCardName || existing?.laylaCardName || '',
                            laylaLinkedAt: merged.identity.laylaLinkedAt || existing?.laylaLinkedAt || 0,
                            laylaSyncIgnored: Boolean(merged.identity.laylaSyncIgnored),
                            laylaSyncUnlinked: Boolean(merged.identity.laylaSyncUnlinked),
                            updatedAt: merged.updatedAt,
                        };
                        byId.set(charId, nextChar);
                        state.memoriesByChar[charId] = merged.memories;
                        state.journalByChar[charId] = merged.journal;
                        state.lorebookByChar[charId] = merged.lorebook;
                        if (merged.soulFiles?.length) state.soulFilesByChar[charId] = merged.soulFiles;
                        mergedCount += 1;
                    }
                    state.characters = [...byId.values()];
                    state.settings = mergeSettings(state.settings, { cloudSync: { lastSyncAt: Date.now() } });
                    persistSettingsNow();
                    state.cloudStatus = { message: `Merged ${mergedCount} soul(s) via E2E MQTT-WSS (zero overwrite)!` };
                    addToast(`SoulSync v2 merged ${mergedCount} soul(s)!`);
                    emit();
                    if (laylaLtmAvailable) {
                        for (const cid of byId.keys()) {
                            syncCharacterMemoriesInternal(cid, { force: true, pushLocal: true }).catch(() => {});
                        }
                    }
                }
            } catch (err) {
                state.cloudStatus = { message: `Cloud sync error: ${err?.message || err}` };
                emit();
            }
        },
        upsertBridgeConn(rawOrObj) {
            const parsed = typeof rawOrObj === 'string' ? parseSmartPairingUri(rawOrObj) : rawOrObj;
            if (!parsed) return false;
            const next = upsertBridgeConnection(state.settings.bridgeConnections || [], parsed);
            const routeType = parsed.routes?.[0]?.type || parsed.routeType || (parsed.mqttChannel ? 'mqtt_wss' : '');
            state.settings = mergeSettings(state.settings, {
                bridgeConnections: next,
                bridgeSettings: {
                    ...(state.settings.bridgeSettings || {}),
                    host: parsed.host || parsed.routes?.[0]?.host || (routeType === 'mqtt_wss' ? 'mqtt-bridge' : state.settings.bridgeSettings?.host || ''),
                    port: parsed.port || parsed.routes?.[0]?.port || (routeType === 'mqtt_wss' ? 8084 : state.settings.bridgeSettings?.port || 8794),
                    pairingCode: parsed.pairingCode || state.settings.bridgeSettings?.pairingCode || '',
                    routeType,
                },
            });
            persistSettingsNow();
            notifyOnly();
            return true;
        },
        resetEngineError() {
            state.engineError = null;
            warmCacheByThread.clear();
            lastSystemPromptHashByThread.clear();
            console.log('[LLM] Cleared engineError state & reset warm cache markers');
            emit();
        },
        async scanLaylaDuplicateMemories(charIds = null) {
            const client = await ensureSdk();
            const targetIds = Array.isArray(charIds) && charIds.length > 0
                ? charIds
                : [...new Set(state.characters.map((c) => resolveLaylaCharacterId(c)).filter(Boolean))];
            const res = await scanDuplicateMemories(client, targetIds, normalizeMemoryCompareKey);
            console.log(`[RAM] LTM duplicate scan: scanned=${res.scanned} dupes=${res.duplicateCount}`);
            return res;
        },
        async purgeLaylaDuplicateMemories(ids = []) {
            const client = await ensureSdk();
            const res = await purgeDuplicateMemories(client, ids);
            console.log(`[RAM] LTM duplicate purge: deleted=${res.deleted}`);
            if (res.ok && res.deleted > 0) addToast(`Purged ${res.deleted} duplicate LTM memor${res.deleted === 1 ? 'y' : 'ies'}`);
            return res;
        },
    };

    return host;
}
