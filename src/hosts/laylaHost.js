// ✨ GACHACHAT LAYLA HOST ADAPTER — @layla-network/sdk ^8.0.2 + Browser Fallback ✨
// Also implements the LAN WebSocket Den Bridge Client (GPU + Local LLM RPC).
import LaylaSDK from '@layla-network/sdk';
import { createDefaultSettings, mergeSettings } from '../core/engines/cartridges.js';
import {
    buildGeofenceJudgePrompt,
    buildMeowCompilePrompt,
    buildMeowTailContext,
    computeMeowDiagnostic,
    isSamePlace,
    parseGeofenceJudgeResponse,
    parseMeowScheduleXml,
    stripMeowXmlTags,
} from '../core/engines/meowEngine.js';
import { extractMoodFromReply } from '../core/engines/moodEngine.js';
import {
    PHOTO_CONTRACT_OOB,
    assembleImagePrompt,
    buildOobPhotoTagsPrompt,
    createProseStreamFilter,
    decideSendsPhoto,
    extractPhotoEnvelope,
    resolvePromptingStyle,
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
    buildFirstPersonMemoryPrompt,
    parseFirstPersonMemoryResponse,
    resolveAnchoredStartIndex,
} from '../core/engines/compactorEngine.js';
import {
    createBlankCharacter,
    deduplicateMemories,
    matchLorebook,
    parseSillyTavernCardBytes,
    recallMemories,
} from '../core/engines/soulEngine.js';
import { buildNarrationDirective, stripAsteriskActionsForSpeech, stripThinkingBlocks } from '../core/engines/narrationEngine.js';
import { parseArchivePayload } from '../core/engines/archiveFormats.js';
import { BRIDGE_MSG, buildBridgeWsUrl, normalizePairingCode } from '../core/engines/bridgeProtocol.js';
import { normalizeSoulSyncCode } from '../core/engines/cloudSoulSync.js';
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
    startRelayListener,
    stopRelayListener,
    subscribePerchanceBridgeStatus,
} from '../core/engines/perchanceRelay.js';

const STORAGE_KEY = 'gachachat_state_v1';
const SETTINGS_STORAGE_KEY = 'gachachat_settings_v1';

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
    };
}

function hasAnyData(doc) {
    if (!doc || typeof doc !== 'object') return false;
    return (Array.isArray(doc.characters) && doc.characters.length > 0)
        || (Array.isArray(doc.groups) && doc.groups.length > 0)
        || (Array.isArray(doc.threads) && doc.threads.length > 0)
        || (doc.memoriesByChar && Object.keys(doc.memoriesByChar).length > 0)
        || (doc.lorebookByChar && Object.keys(doc.lorebookByChar).length > 0)
        || (doc.journalByChar && Object.keys(doc.journalByChar).length > 0);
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
    try {
        if (typeof localStorage === 'undefined') return false;
        // Intentionally excludes settings & keeps media separate from gachachat_settings_v1
        // so QuotaExceededError from base64 portraits/images can never drop settings.
        localStorage.setItem(STORAGE_KEY, JSON.stringify(buildDataSnapshot(snapshot)));
        return true;
    } catch {
        return false;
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
    let keepAliveTimer = null;
    let abortCtrl = null;
    let mainTurnActive = false;
    let dbReady = null;
    let dbHydrated = false;
    let settingsMutatedBeforeHydrate = false;
    let dataMutatedBeforeHydrate = false;
    let dataDbTimer = null;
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
        soulFilesByChar: {},
        settings: createDefaultSettings(saved.settings || {}),
        bridgeStatus: { connected: false, logs: [] },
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
        toast: '',
    };

    // Pooled Discord-style group chat runtime state
    const groupQueues = new Map();
    const groupSpooling = new Set();
    const groupLastSpoolAt = new Map();
    const groupPausedById = new Map();
    const groupControllers = new Map();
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

    const dbGet = async (client, key) => {
        if (!(await ensureDbTable(client))) return null;
        try {
            const res = await client.db.executeSql(
                'SELECT value, updated_at FROM gc_kv WHERE key = ?',
                [key],
            );
            const row = res?.rows?.[0];
            if (!row || typeof row.value !== 'string') return null;
            return { value: JSON.parse(row.value), updatedAt: Number(row.updated_at) || 0 };
        } catch {
            return null;
        }
    };

    const dbSet = async (client, key, obj) => {
        if (!(await ensureDbTable(client))) return false;
        try {
            await client.db.executeSql(
                'INSERT OR REPLACE INTO gc_kv (key, value, updated_at) VALUES (?, ?, ?)',
                [key, JSON.stringify(obj), Date.now()],
            );
            return true;
        } catch {
            return false;
        }
    };

    const ensureSdk = async () => {
        if (!sdk) sdk = await loadLaylaSdk();
        return sdk;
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

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onFlush = () => {
            saveSettingsLocal(state.settings);
            flushDataDb();
        };
        window.addEventListener('pagehide', onFlush);
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') onFlush();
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
            || state.threads.find((x) => x.characterId === characterId);
        if (!t) {
            const char = state.characters.find((c) => c.id === characterId);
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
                        content: char.first_mes,
                        timestamp: Date.now(),
                        speakerName: char.name,
                        mood: char.mood || 'CALM',
                    }]
                    : [],
                updatedAt: Date.now(),
            };
            state.threads = [t, ...state.threads];
        }
        state.activeThreadId = t.id;
        return t;
    };

    const callLlm = async (messages, { maxTokens = 512, temperature = 0.85, onDelta = null, isOob = false, signal = null } = {}) => {
        const client = await ensureSdk();
        if (isOob && mainTurnActive) {
            throw new Error('OOB deferred: main chat turn holds mobile governor lock.');
        }
        if (client) {
            if (isOob && client.contextual?.sendOutOfBandMessage) {
                const promptText = messages.map((m) => String(m?.content || '')).filter(Boolean).join('\n\n');
                const reply = await client.contextual.sendOutOfBandMessage(promptText);
                return typeof reply === 'string' ? reply : String(reply || '');
            }
            if (client.chat?.completions?.create) {
                const ctrl = signal ? null : new AbortController();
                if (ctrl) abortCtrl = ctrl;
                const activeSignal = signal || ctrl.signal;
                const stream = await client.chat.completions.create({
                    messages,
                    stream: true,
                    max_tokens: maxTokens,
                    temperature,
                }, { signal: activeSignal });
                let full = '';
                for await (const chunk of stream) {
                    if (activeSignal.aborted) break;
                    const tok = chunk?.choices?.[0]?.delta?.content || '';
                    if (tok) {
                        full += tok;
                        if (onDelta) onDelta(tok);
                    }
                }
                return full;
            }
        }
        // Clean local preview reply when outside Layla WebView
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

    const runOobWithRetry = async (prompt, {
        kind = 'oob',
        maxTokens = 768,
        temperature = 0.4,
        maxRetries = 1,
        validate = null,
    } = {}) => {
        const startedOverall = Date.now();
        const attempts = [];
        let curPrompt = String(prompt || '');
        let curMaxTokens = Math.max(256, Number(maxTokens) || 768);
        let lastError = 'empty_reply';
        let lastRaw = '';

        for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
            if (mainTurnActive) {
                lastError = 'deferred_to_main_turn';
                break;
            }
            const t0 = Date.now();
            try {
                const raw = await callLlm([{ role: 'user', content: curPrompt }], {
                    maxTokens: curMaxTokens,
                    temperature,
                    isOob: true,
                });
                lastRaw = String(raw || '');
                const cleaned = stripOobReasoning(lastRaw);
                const valid = Boolean(cleaned) && (typeof validate !== 'function' || Boolean(validate(cleaned)));
                const latencyMs = Date.now() - t0;
                if (valid) {
                    attempts.push({ provider: 'layla', model: kind, lane: 'oob', ok: true, error: '', latencyMs });
                    return { ok: true, text: cleaned, raw: lastRaw, error: '', latencyMs: Date.now() - startedOverall, attempts };
                }
                lastError = cleaned ? 'invalid_format' : 'empty_reply';
                attempts.push({ provider: 'layla', model: kind, lane: 'oob', ok: false, error: lastError, latencyMs });
            } catch (err) {
                lastError = String(err?.message || err || 'oob_error');
                attempts.push({ provider: 'layla', model: kind, lane: 'oob', ok: false, error: lastError, latencyMs: Date.now() - t0 });
            }
            curMaxTokens = Math.min(4096, Math.max(1024, curMaxTokens * 2));
            curPrompt = `${String(prompt || '')}\n\n[RETRY: Keep internal reasoning brief and output ONLY the requested answer immediately.]`;
        }
        return { ok: false, text: '', raw: lastRaw, error: lastError, latencyMs: Date.now() - startedOverall, attempts };
    };

    const getPerchanceCfg = () => {
        const img = state.settings.imageSettings || {};
        return normalizePerchanceConfig({
            slug: img.perchanceSlug || 'gachaswipe-bridge',
            relayChannel: img.perchanceChannel || '',
            stylePreset: img.perchanceStylePreset || 'drawn_anime',
            resolution: img.perchanceResolution || '512x768',
            guidanceScale: img.perchanceGuidance || 7,
            negativePrompt: img.negativePrompt || '',
            artStyleSuffix: img.perchanceArtStyleSuffix || '',
            relayConsent: 'allowed',
            relayNeverAskAgain: true,
        });
    };

    const syncPerchanceBridge = () => {
        const img = state.settings.imageSettings || {};
        const selectedModel = img.selectedModel || 'auto';
        const isPerchance = selectedModel === PERCHANCE_MODEL_ID || img.backend === 'perchance';
        const cfg = getPerchanceCfg();
        try {
            configurePerchanceBridge({
                config: cfg,
                selectedImageModel: isPerchance ? PERCHANCE_MODEL_ID : selectedModel,
                relayAuthorized: isPerchance,
            });
            state.perchanceStatus = getPerchanceBridgeStatus();
        } catch {
            // ignore outside browser
        }
    };

    if (typeof window !== 'undefined') {
        try {
            subscribePerchanceBridgeStatus((st) => {
                state.perchanceStatus = st || {};
                const snap = { ...state };
                for (const fn of listeners) fn(snap);
            });
        } catch { /* ignore */ }
    }

    const generateImage = async (prompt, _negativePrompt = '', opts = {}) => {
        const img = state.settings.imageSettings || {};
        const selectedModel = opts.modelId || img.selectedModel || 'auto';
        const isPerchance = selectedModel === PERCHANCE_MODEL_ID || img.backend === 'perchance';
        if (isPerchance) {
            syncPerchanceBridge();
            const res = await generateImageViaPerchance(prompt, opts.onProgress || (() => {}), {
                signal: opts.signal,
            });
            return typeof res === 'string' ? res : (res?.dataUrl || res?.url || res?.image || '');
        }
        if (selectedModel === 'openai-api' || img.backend === 'openai') {
            const baseUrl = String(img.openaiImageBaseUrl || '').trim().replace(/\/+$/, '');
            if (!baseUrl) throw new Error('Set OpenAI Image API Base URL in Settings.');
            const resp = await fetch(`${baseUrl}/images/generations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: img.openaiImageModel || 'gpt-image-1',
                    prompt,
                    size: img.openaiImageSize || '1024x1024',
                    response_format: 'b64_json',
                }),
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
        // Exact 5-arg Layla SDK 8.0.2 signature:
        // (prompt, onProgress, img2img_base64?, modelId?, { referenceImages?, signal? })
        // NEVER pass negativePrompt into arg 3 (img2img_base64)!
        const useRef = Boolean(img.useReferencePortrait && opts.referenceImageUrl && String(opts.referenceImageUrl).startsWith('data:image/'));
        const res = await client.images.generateImage(
            prompt,
            opts.onProgress || (() => {}),
            undefined,
            modelArg,
            {
                ...(useRef ? { referenceImages: [opts.referenceImageUrl] } : {}),
                ...(opts.signal ? { signal: opts.signal } : {}),
            },
        );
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
        const diag = computeMeowDiagnostic(char);
        const oobTrace = [...(thread.messages[msgIdx].oobTrace || [])];
        let sceneTags = hint || 'warm candid portrait, natural lighting, expressive gaze';
        const style = resolvePromptingStyle(imgSettings);
        const effectiveExplicitMode = state.settings.slottedCartridges?.late_night
            ? Math.max(0, Math.min(3, Math.floor(Number(state.settings.explicitMode) || 0)))
            : 0;
        const dynamicExplicit = state.settings.dynamicExplicit !== false;
        const recentText = thread.messages.slice(-6).map((m) => String(m.content || '')).join('\n');

        if (state.settings.slottedCartridges?.oob_glass && state.settings.oobPhotoTags && !mainTurnActive) {
            const dirPrompt = buildOobPhotoTagsPrompt({
                character: char,
                recentMessages: thread.messages.slice(-6),
                hint,
                location: diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace,
                wearing: diag.wearing,
                explicitMode: effectiveExplicitMode,
                dynamicExplicit,
                strictCensor: Boolean(state.settings.strictImageCensor),
                style,
                customInstructions: imgSettings.customOobPromptInstructions,
            });
            const res = await runOobWithRetry(dirPrompt, { kind: 'photoTags', maxTokens: 768, temperature: 0.7, maxRetries: 1 });
            if (res.ok && res.text) sceneTags = res.text;
            oobTrace.push({
                kind: 'photoTags',
                ok: res.ok,
                latencyMs: res.latencyMs,
                prompt: dirPrompt,
                reply: res.ok ? sceneTags : res.raw,
                error: res.ok ? '' : res.error,
                attempts: res.attempts,
            });
        }

        const assembled = assembleImagePrompt({
            character: char,
            sceneTags,
            wearing: diag.wearing,
            location: diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace,
            recentText,
            explicitMode: effectiveExplicitMode,
            dynamicExplicit,
            enableExplicitAnatomy: state.settings.enableExplicitAnatomy !== false,
            imageSettings: imgSettings,
            modelId: imgSettings.selectedModel || 'auto',
            strictCensor: Boolean(state.settings.strictImageCensor),
        });

        let lastProgressEmit = 0;
        thread.messages[msgIdx] = {
            ...thread.messages[msgIdx],
            photoProgress: { directing: false, status: 'Dispatching to image engine...', step: 0, totalSteps: 0, percent: 0, error: '' },
        };
        notifyOnly();

        try {
            const dataUrl = await generateImage(assembled.prompt, assembled.negativePrompt, {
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
            thread.messages[msgIdx] = {
                ...thread.messages[msgIdx],
                photoStatus: 'done',
                photoProgress: { directing: false, status: '', step: 0, totalSteps: 0, percent: 100, error: '' },
                imageDataUrl: dataUrl,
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
    };

    const runOobSideEffects = async (char, thread, assistantMsg) => {
        if (!state.settings.slottedCartridges?.oob_glass || mainTurnActive) return;
        const oobTrace = [...(assistantMsg.oobTrace || [])];
        if (state.settings.slottedCartridges?.meow && state.settings.meowGeofenceJudge) {
            const diag = computeMeowDiagnostic(char);
            const prompt = buildGeofenceJudgePrompt({
                characterName: char.name,
                scheduledPlace: diag.scheduledPlace,
                currentLocation: diag.liveLocation?.place || '',
                recentMessages: thread.messages.slice(-6),
                currentText: assistantMsg.content,
            });
            const res = await runOobWithRetry(prompt, {
                kind: 'geofence',
                maxTokens: 512,
                temperature: 0.1,
                maxRetries: 1,
                validate: (t) => /\{[\s\S]*\}/.test(t),
            });
            oobTrace.push({
                kind: 'geofence',
                ok: res.ok,
                latencyMs: res.latencyMs,
                prompt,
                reply: res.ok ? res.text : res.raw,
                error: res.ok ? '' : res.error,
                attempts: res.attempts,
            });
            if (res.ok) {
                const parsed = parseGeofenceJudgeResponse(res.text);
                if (parsed.moved && parsed.place) {
                    const cIdx = state.characters.findIndex((c) => c.id === char.id);
                    if (cIdx >= 0) {
                        state.characters[cIdx] = {
                            ...state.characters[cIdx],
                            liveLocation: { place: parsed.place, source: 'geofence', timestamp: Date.now() },
                        };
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
                    const existing = state.memoriesByChar[char.id] || [];
                    state.memoriesByChar[char.id] = deduplicateMemories([
                        ...existing,
                        {
                            id: makeId('mem'),
                            text: parsedMem.text,
                            keywords: parsedMem.keywords || [],
                            timestamp: Date.now(),
                        },
                    ]).kept;
                    assistantMsg.memoryLogged = `( ${char.name} )\n»${parsedMem.text}«`;
                    addToast(`MEMORY LOGGED (${char.name})`);
                }
            }
        }
        assistantMsg.oobTrace = oobTrace;
        emit();
    };

    const sendBridgeHello = () => {
        if (!bridgeWs || bridgeWs.readyState !== 1) return false;
        bridgeWs.send(JSON.stringify({
            type: BRIDGE_MSG.HELLO,
            deviceId: `gachachat_${state.activeCharacterId || 'phone'}`,
            deviceName: 'GachaChat (Layla)',
            appVersion: '1.4.5',
            scope: 'all',
            imageModels: state.laylaImageModels || [],
            llmEngines: state.laylaEngines || [],
        }));
        return true;
    };

    const connectBridge = () => {
        const bs = state.settings.bridgeSettings || {};
        if (!bs.host) {
            addToast('Set laptop LAN or Tailscale IP in Settings > SYNC & BRIDGE');
            return;
        }
        const pairingCode = normalizePairingCode(bs.pairingCode);
        if (!pairingCode) {
            addToast('Enter a valid pairing code (DEN-XXXX-XXXX).');
            return;
        }
        const url = buildBridgeWsUrl(bs.host, bs.port || 8794, pairingCode);
        if (!url) {
            addToast('Invalid bridge host or port.');
            return;
        }
        if (bridgeWs) {
            try { bridgeWs.close(); } catch {}
            bridgeWs = null;
        }
        logBridge(`Connecting to ${bs.host.trim()}:${Number(bs.port) || 8794}...`);
        try {
            const ws = new WebSocket(url);
            bridgeWs = ws;
            ws.onopen = () => {
                sendBridgeHello();
                state.bridgeStatus = { ...state.bridgeStatus, connected: true };
                logBridge('Authenticated handshake sent to VS Code Den.');
                if ((state.laylaImageModels || []).length === 0 || (state.laylaEngines || []).length === 0) {
                    (async () => {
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
                        if (updated) {
                            emit();
                            if (bridgeWs === ws && ws.readyState === 1) {
                                sendBridgeHello();
                                logBridge(`Synced ${state.laylaImageModels.length} image model(s) & ${state.laylaEngines.length} LLM engine(s) to Den.`);
                            }
                        }
                    })();
                }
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
                if (msg.type === BRIDGE_MSG.HOST_HELLO) {
                    logBridge(`Linked with ${msg.hostName || 'VS Code Den'}`);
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
                                if (ws.readyState === 1) {
                                    ws.send(JSON.stringify({
                                        type: BRIDGE_MSG.RPC_IMAGE_PROGRESS,
                                        requestId,
                                        status: String(status || 'Rendering...'),
                                        step: Number(step) || 0,
                                        totalSteps: Number(totalSteps) || 0,
                                    }));
                                }
                            },
                        });
                        ws.send(JSON.stringify({
                            type: BRIDGE_MSG.RPC_IMAGE_RESULT,
                            requestId,
                            ok: true,
                            image: dataUrl,
                            modelId: String(msg.modelId || ''),
                        }));
                        logBridge(`IMAGE_GEN done (${requestId})`);
                    } catch (err) {
                        ws.send(JSON.stringify({
                            type: BRIDGE_MSG.RPC_IMAGE_RESULT,
                            requestId,
                            ok: false,
                            error: err.message,
                        }));
                        logBridge(`IMAGE_GEN error: ${err.message}`);
                    }
                } else if (msg.type === BRIDGE_MSG.RPC_CHAT_STREAM && bs.exposeLlm !== false) {
                    const requestId = msg.requestId || msg.id || '';
                    const requestedEngine = String(msg.engine || '').trim();
                    logBridge(`LLM RPC (${requestId}${requestedEngine ? ` · ${requestedEngine}` : ''})`);
                    try {
                        if (requestedEngine && requestedEngine !== 'Default (Auto)' && requestedEngine !== 'layla-default') {
                            try {
                                const client = await ensureSdk();
                                if (client?.chat?.setInferenceEngine) {
                                    const r = await client.chat.setInferenceEngine(requestedEngine);
                                    if (r && r.success === false) {
                                        logBridge(`Engine "${requestedEngine}" unavailable — using active engine.`);
                                    }
                                }
                            } catch (engErr) {
                                logBridge(`Engine switch failed (${requestedEngine}): ${engErr.message}`);
                            }
                        }
                        const rawText = await callLlm(msg.messages || [], {
                            maxTokens: msg.sampler?.maxTokens || msg.maxTokens || 512,
                            temperature: msg.sampler?.temperature ?? msg.temperature ?? 0.85,
                            onDelta: (delta) => {
                                if (ws.readyState === 1) {
                                    ws.send(JSON.stringify({ type: BRIDGE_MSG.RPC_CHAT_DELTA, requestId, delta }));
                                }
                            },
                        });
                        ws.send(JSON.stringify({
                            type: BRIDGE_MSG.RPC_CHAT_DONE,
                            requestId,
                            rawText,
                            model: requestedEngine || state.settings.selectedLlmEngine || 'layla-default',
                        }));
                    } catch (err) {
                        ws.send(JSON.stringify({
                            type: BRIDGE_MSG.RPC_CHAT_ERROR,
                            requestId,
                            error: err.message,
                        }));
                    }
                }
            };
            ws.onclose = () => {
                state.bridgeStatus = { ...state.bridgeStatus, connected: false };
                if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
                logBridge('Disconnected from VS Code Den.');
            };
            ws.onerror = () => {
                logBridge('WebSocket error — check IP, port & Wi-Fi.');
            };
        } catch (err) {
            logBridge(`Bridge error: ${err.message}`);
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
        const diag = computeMeowDiagnostic(speaker);
        let sceneTags = hint || 'warm candid portrait, natural lighting';
        const style = resolvePromptingStyle(imgSettings);
        const effectiveExplicitMode = state.settings.slottedCartridges?.late_night
            ? Math.max(0, Math.min(3, Math.floor(Number(state.settings.explicitMode) || 0)))
            : 0;
        const dynamicExplicit = state.settings.dynamicExplicit !== false;
        const recentText = grp.messages.slice(-6).map((m) => String(m.content || '')).join('\n');
        const grpOobTrace = [...(grp.messages[msgIdx].oobTrace || [])];
        if (state.settings.slottedCartridges?.oob_glass && state.settings.oobPhotoTags && !mainTurnActive) {
            const dirPrompt = buildOobPhotoTagsPrompt({
                character: speaker,
                recentMessages: grp.messages.slice(-6),
                hint,
                location: diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace,
                wearing: diag.wearing,
                explicitMode: effectiveExplicitMode,
                dynamicExplicit,
                strictCensor: Boolean(state.settings.strictImageCensor),
                style,
                customInstructions: imgSettings.customOobPromptInstructions,
            });
            const res = await runOobWithRetry(dirPrompt, { kind: 'photoTags', maxTokens: 768, temperature: 0.7, maxRetries: 1 });
            if (res.ok && res.text) sceneTags = res.text;
            grpOobTrace.push({
                kind: 'photoTags',
                ok: res.ok,
                latencyMs: res.latencyMs,
                prompt: dirPrompt,
                reply: res.ok ? sceneTags : res.raw,
                error: res.ok ? '' : res.error,
                attempts: res.attempts,
            });
        }
        const assembled = assembleImagePrompt({
            character: speaker,
            sceneTags,
            wearing: diag.wearing,
            location: diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace,
            recentText,
            explicitMode: effectiveExplicitMode,
            dynamicExplicit,
            enableExplicitAnatomy: state.settings.enableExplicitAnatomy !== false,
            imageSettings: imgSettings,
            modelId: imgSettings.selectedModel || 'auto',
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
            grp.messages[msgIdx] = {
                ...grp.messages[msgIdx],
                photoStatus: 'done',
                photoProgress: { directing: false, status: '', step: 0, totalSteps: 0, percent: 100, error: '' },
                imageDataUrl: dataUrl,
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
    };

    const extractGroupMemoryViaOob = async (grp, msg, speaker, participants) => {
        if (mainTurnActive || !state.settings.slottedCartridges?.oob_glass) return;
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
            for (const p of participants) {
                const existing = state.memoriesByChar[p.id] || [];
                state.memoriesByChar[p.id] = deduplicateMemories([
                    ...existing,
                    { id: makeId('mem'), text: parsedMem.text, keywords: parsedMem.keywords || [], timestamp: Date.now() },
                ]).kept;
            }
            msg.memoryLogged = `( ${speaker.name} )\n»${parsedMem.text}«`;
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
                        const lastUser = [...grp.messages].reverse().find((m) => m.role === 'user')?.content || '';
                        const wantsImg = consentMode !== 'off' && consentMode !== 'manual' && speaker && decideSendsPhoto({
                            userText: lastUser,
                            envelopeWantsPhoto: Boolean(item.wantsPhoto),
                            selfieAutonomy: state.settings.imageSettings?.selfieAutonomy !== false,
                            proactiveSelfies: false,
                        }).send;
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

        if (mutated) emit();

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
        const recallBudget = Math.max(0, Math.min(6, Number(state.settings.memoryRecallBudget ?? 3)));
        const memRecall = state.settings.autoMemoryEnabled && recallBudget > 0
            ? recallGroupMemories({
                participants,
                recentTexts: [lastUserText, lastBotText].filter(Boolean).map((s) => String(s).slice(0, 400)),
                memoriesByChar: state.memoriesByChar,
                excludeTexts,
                contextMemories: activeGrpMemories,
                activeContextText: activeGrpContextText,
                activeWindowStartTs: activeGrpWindowStartTs,
                maxTotal: Math.min(3, recallBudget),
            })
            : { formatted: '', recalledList: [] };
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
            hasKvAudit: false,
        },
        subscribe(fn) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        async loadState() {
            const client = await ensureSdk();
            if (client?.db?.executeSql) {
                try {
                    const dbSettings = await dbGet(client, 'settings');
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
                try {
                    const engines = await client.chat?.getInferenceEngines?.();
                    if (Array.isArray(engines)) state.laylaEngines = engines;
                    const savedEng = state.settings.selectedLlmEngine;
                    if (savedEng && savedEng !== 'Default (Auto)' && client.chat?.setInferenceEngine) {
                        const r = await client.chat.setInferenceEngine(savedEng);
                        if (!r?.success) {
                            state.settings = mergeSettings(state.settings, { selectedLlmEngine: 'Default (Auto)' });
                            persistSettingsNow();
                        }
                    }
                } catch { /* ignore */ }
                try {
                    const models = await client.images?.getImageGenerationModels?.();
                    if (Array.isArray(models)) state.laylaImageModels = models;
                } catch { /* ignore */ }
            }
            sendBridgeHello();
            syncPerchanceBridge();
            return { ...state };
        },
        updateSettings(patch) {
            if (!dbHydrated) settingsMutatedBeforeHydrate = true;
            state.settings = mergeSettings(state.settings, patch);
            if (patch?.imageSettings) syncPerchanceBridge();
            persistSettingsNow();
            notifyOnly();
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
        async perchanceAction(action) {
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
                syncPerchanceBridge();
                startRelayListener(cfg.relayChannel, { force: true });
                addToast(`Relay connecting on [${cfg.relayChannel}]...`);
            } else if (action === 'disconnect') {
                stopRelayListener();
                addToast('Perchance relay disconnected.');
            } else if (action === 'ping') {
                syncPerchanceBridge();
                const ok = await pingPerchanceBridge(4000);
                addToast(ok ? 'Perchance relay ONLINE!' : 'No response — open bridge tab in browser.');
            } else if (action === 'randomizeChannel') {
                const fresh = generateRandomRelayChannel();
                state.settings = mergeSettings(state.settings, {
                    imageSettings: { ...state.settings.imageSettings, perchanceChannel: fresh },
                });
                syncPerchanceBridge();
                emit();
                addToast(`New relay channel: ${fresh}`);
            } else if (action === 'copyUrl') {
                const url = resolvePerchancePageUrl(cfg.slug, cfg.relayChannel);
                await copyText(url, 'Bridge URL');
                try { window.open?.(url, '_blank', 'noopener,noreferrer'); } catch { /* ignore */ }
            } else if (action === 'copyLists') {
                await copyText(PERCHANCE_LISTS_TEMPLATE, 'Perchance Lists Template');
            } else if (action === 'copyHtml') {
                await copyText(PERCHANCE_HTML_TEMPLATE, 'Perchance HTML Template');
            }
            state.perchanceStatus = getPerchanceBridgeStatus();
            emit();
        },
        selectCharacter(charId) {
            state.activeCharacterId = charId;
            ensureThread(charId);
            emit();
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
            for (const entry of Array.isArray(items) ? items : []) {
                const raw = entry?.raw || entry;
                const rawId = entry?.id ?? raw?.id;
                if (!rawId) continue;
                const id = `layla_${rawId}`;
                const d = raw?.data?.data || raw?.data || raw;
                const existingIdx = state.characters.findIndex((c) => c.id === id);
                const charObj = createBlankCharacter({
                    id,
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
                if (existingIdx >= 0) {
                    state.characters[existingIdx] = { ...state.characters[existingIdx], ...charObj };
                } else {
                    state.characters.push(charObj);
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
                count += 1;
            }
            emit();
            addToast(`Imported ${count} character(s) from Layla`);
        },
        async importFromLaylaRoster() {
            const list = await host.listLaylaRoster();
            await host.importLaylaCharacters(list);
        },
        updateCharacter(charId, patch) {
            state.characters = state.characters.map((c) => (c.id === charId ? { ...c, ...patch, updatedAt: Date.now() } : c));
            emit();
        },
        deleteCharacter(charId) {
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
            const greeting = opts.blank
                ? ''
                : (typeof opts.greetingText === 'string' ? opts.greetingText.trim() : (char.first_mes || ''));
            const t = {
                id: makeId('thr'),
                characterId,
                title: `${char.name} #${state.threads.filter((x) => x.characterId === characterId).length + 1}`,
                anchoredStart: 0,
                summary: '',
                messages: greeting ? [{ id: makeId('msg'), role: 'assistant', content: greeting, timestamp: Date.now(), speakerName: char.name, mood: char.mood || 'CALM' }] : [],
                updatedAt: Date.now(),
            };
            state.threads = [t, ...state.threads];
            state.activeThreadId = t.id;
            emit();
        },
        renameThread(threadId, title) {
            const clean = String(title || '').trim().slice(0, 80);
            if (!clean) return;
            state.threads = state.threads.map((t) => (t.id === threadId ? { ...t, title: clean, updatedAt: Date.now() } : t));
            emit();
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
            if (activeViewingGroupId) abortGroupSpool(activeViewingGroupId, { clearQueue: true });
            sdk?.chat?.cancel?.().catch?.(() => {});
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
            mainTurnActive = true;
            emit();

            const startIdx = resolveAnchoredStartIndex(thread.messages, {
                maxMessages: state.settings.chatContextLimit || 50,
                anchoredWindowEnabled: state.settings.anchoredWindowEnabled !== false,
                existingAnchor: thread.anchoredStart || 0,
            });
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
            const recallBudget = Math.max(0, Math.min(6, Number(state.settings.memoryRecallBudget ?? 3)));
            const memories = (state.settings.autoMemoryEnabled && recallBudget > 0)
                ? recallMemories(state.memoriesByChar[char.id] || [], focusedQuery, Math.min(3, recallBudget), {
                    excludeTexts,
                    contextMemories: activeContextMemories,
                    activeContextText,
                    activeWindowStartTs,
                })
                : [];
            const loreHits = state.settings.lorebookEnabled
                ? matchLorebook(state.lorebookByChar[char.id] || [], thread.messages.slice(-6).map((m) => m.content).join('\n'))
                : [];
            const meowTail = (state.settings.slottedCartridges?.meow && state.settings.enableMeowEngine)
                ? buildMeowTailContext(char)
                : '';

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

            const consentMode = state.settings.imageSettings?.consentMode || 'ask';
            const dirOverrides = state.settings.enableSystemDirectives && state.settings.systemDirectives
                ? [state.settings.systemDirectives.global, state.settings.systemDirectives.chat].map((s) => String(s || '').trim()).filter(Boolean)
                : [];
            const systemPrompt = [
                `You are ${char.name}.`,
                char.description,
                char.personality ? `Personality: ${char.personality}` : '',
                char.scenario ? `Scenario: ${char.scenario}` : '',
                state.settings.userName ? `User: ${state.settings.userName}${state.settings.userBio ? ` — ${state.settings.userBio}` : ''}` : '',
                buildNarrationDirective({ style: state.settings.chatStyleMode, person: state.settings.narrationPerson, charName: char.name }),
                loreHits.length ? `[LORE]\n${loreHits.map((l) => l.content).join('\n')}` : '',
                memories.length ? `[RECALLED MEMORIES]\n${memories.map((m) => `- ${m.text}`).join('\n')}` : '',
                meowTail,
                consentMode !== 'off' && consentMode !== 'manual' ? PHOTO_CONTRACT_OOB : '',
                explicitDirective,
                state.settings.systemPromptOverride || '',
                ...dirOverrides,
                state.settings.postHistoryInstructions || '',
            ].filter(Boolean).join('\n\n');

            const windowMsgs = thread.messages.slice(startIdx).map((m) => ({ role: m.role, content: m.content }));
            const noteText = String(state.settings.authorsNote || '').trim();
            if (noteText) {
                const depth = Math.max(0, Math.min(windowMsgs.length, Number(state.settings.authorsNoteDepth ?? 2)));
                const insertAt = Math.max(0, windowMsgs.length - depth);
                windowMsgs.splice(insertAt, 0, { role: 'system', content: `[AUTHOR'S NOTE]\n${noteText}` });
            }

            const llmMessages = [
                { role: 'system', content: systemPrompt },
                ...(thread.summary ? [{ role: 'system', content: `[EARLIER SUMMARY]\n${thread.summary}` }] : []),
                ...windowMsgs,
            ];

            let rawReply = '';
            const proseFilter = createProseStreamFilter();
            try {
                rawReply = await callLlm(llmMessages, {
                    maxTokens: 512,
                    temperature: 0.88,
                    onDelta: (tok) => {
                        const visible = proseFilter.push(tok);
                        if (visible) {
                            state.streamingText += visible;
                            emit();
                        }
                    },
                });
                const tailVisible = proseFilter.flush();
                if (tailVisible) state.streamingText += tailVisible;
            } catch (err) {
                rawReply = `*signal interrupted: ${err.message}*`;
            } finally {
                mainTurnActive = false;
                state.isStreaming = false;
                state.streamingText = '';
            }

            const { text: withoutThink, reasoning } = stripThinkingBlocks(rawReply);
            const env = extractPhotoEnvelope(withoutThink);
            const meow = stripMeowXmlTags(env.cleanText);
            const moodInfo = extractMoodFromReply(meow.cleanText);
            const finalScrubbed = scrubAssistantReply(moodInfo.cleanText);
            const effectiveLocation = meow.location || (finalScrubbed.location.split('\n')[0]?.trim().slice(0, 48) || '');

            if (effectiveLocation && char.liveLocation?.source !== 'pinned') {
                const diag = computeMeowDiagnostic(char);
                if (effectiveLocation.toUpperCase() === 'NONE' || (diag.scheduledPlace && isSamePlace(effectiveLocation, diag.scheduledPlace))) {
                    if (char.liveLocation) host.updateCharacter(char.id, { liveLocation: null });
                } else {
                    host.updateCharacter(char.id, {
                        liveLocation: { place: effectiveLocation, source: 'xml', timestamp: Date.now() },
                    });
                }
            }

            const decision = consentMode === 'manual' || consentMode === 'off'
                ? { send: false, reason: 'manual_only' }
                : decideSendsPhoto({
                    userText: text,
                    envelopeWantsPhoto: env.wantsPhoto,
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
                injectedMemories: memories.map((m) => m.text),
                timestamp: Date.now(),
                photoStatus: decision.send ? (consentMode === 'ask' ? 'pending' : 'generating') : undefined,
                photoHint: decision.send ? env.hint : undefined,
            };
            thread.messages.push(assistantMsg);
            thread.updatedAt = Date.now();
            host.updateCharacter(char.id, { mood: moodInfo.mood });
            emit();

            if (decision.send && consentMode !== 'ask') {
                await sendImageForMessage(thread, assistantMsg.id, char, env.hint);
            }
            runOobSideEffects(char, thread, assistantMsg).catch(() => {});
        },
        async sendGroupMessage(groupId, text) {
            const grp = state.groups.find((g) => g.id === groupId);
            if (!grp) return;
            grp.messages.push({ id: makeId('msg'), role: 'user', content: text, timestamp: Date.now() });
            grp.updatedAt = Date.now();
            activeViewingGroupId = groupId;
            groupPausedById.set(groupId, false);
            emit();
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
        soulAddMemory(charId, { text, keywords = [] }) {
            const list = state.memoriesByChar[charId] || [];
            state.memoriesByChar[charId] = [{ id: makeId('mem'), text, keywords, pinned: false, createdAt: Date.now() }, ...list];
            emit();
        },
        soulTogglePinMemory(charId, memId) {
            state.memoriesByChar[charId] = (state.memoriesByChar[charId] || []).map((m) => (m.id === memId ? { ...m, pinned: !m.pinned } : m));
            emit();
        },
        soulDeleteMemory(charId, memId) {
            state.memoriesByChar[charId] = (state.memoriesByChar[charId] || []).filter((m) => m.id !== memId);
            emit();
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
            const list = state.lorebookByChar[charId] || [];
            state.lorebookByChar[charId] = [{ id: entry.id || makeId('lore'), ...entry }, ...list.filter((l) => l.id !== entry.id)];
            emit();
        },
        soulDeleteLore(charId, loreId) {
            state.lorebookByChar[charId] = (state.lorebookByChar[charId] || []).filter((l) => l.id !== loreId);
            emit();
        },
        soulInkJournal(charId, entry) {
            const list = state.journalByChar[charId] || [];
            state.journalByChar[charId] = [{ id: makeId('jrnl'), ...entry, createdAt: Date.now() }, ...list];
            emit();
        },
        async logMemoryNow(charId, threadId) {
            const char = state.characters.find((c) => c.id === charId);
            const thread = state.threads.find((t) => t.id === threadId);
            if (!char || !thread) return;
            try {
                const raw = await callLlm([{ role: 'user', content: buildFirstPersonMemoryPrompt({ characterName: char.name, userName: state.settings.userName, messages: thread.messages }) }], { maxTokens: 160, isOob: true });
                const parsed = parseFirstPersonMemoryResponse(raw);
                if (parsed) {
                    host.soulAddMemory(char.id, parsed);
                    const last = thread.messages[thread.messages.length - 1];
                    if (last) last.memoryLogged = parsed.text;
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
            state.threads = [{ id: makeId('thr'), characterId: char.id, title: `${char.name} (Imported)`, messages: parsed.messages, anchoredStart: 0, summary: '', updatedAt: Date.now() }, ...state.threads];
            if (parsed.memories.length) state.memoriesByChar[char.id] = parsed.memories;
            if (parsed.lorebook.length) state.lorebookByChar[char.id] = parsed.lorebook;
            state.activeCharacterId = char.id;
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
                    emit();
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
            if (action === 'connect') connectBridge();
            else if (action === 'disconnect') {
                bridgeWs?.close();
                bridgeWs = null;
                state.bridgeStatus = { ...state.bridgeStatus, connected: false };
                emit();
            }
        },
        async cloudSyncAction(action) {
            const code = normalizeSoulSyncCode(state.settings.cloudSync?.syncCode);
            if (!code) {
                state.cloudStatus = { message: 'Enter a valid SOUL-XXXX-XXXX sync code first.' };
                emit();
                return;
            }
            state.cloudStatus = { message: `Cloud ${action.toUpperCase()} ready (${code}) — configure Google Drive or MQTT relay.` };
            emit();
        },
    };

    return host;
}
