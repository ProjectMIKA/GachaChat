// ✨ GACHACHAT LAYLA HOST ADAPTER — @layla-network/sdk ^8.0.2 + Browser Fallback ✨
// Also implements the LAN WebSocket Den Bridge Client (GPU + Local LLM RPC).
import LaylaSDK from '@layla-network/sdk';
import { createDefaultSettings, mergeSettings } from '../core/engines/cartridges.js';
import {
    buildGeofenceJudgePrompt,
    buildMeowCompilePrompt,
    buildMeowTailContext,
    computeMeowDiagnostic,
    parseGeofenceJudgeResponse,
    parseMeowScheduleXml,
    stripMeowXmlTags,
} from '../core/engines/meowEngine.js';
import { extractMoodFromReply } from '../core/engines/moodEngine.js';
import {
    assembleImagePrompt,
    buildOobPhotoTagsPrompt,
    decideSendsPhoto,
    extractPhotoEnvelope,
    resolvePromptingStyle,
} from '../core/engines/imageDirector.js';
import { buildGroupParticipantSystemPrompt, pickNextGroupSpeakers } from '../core/engines/groupChatEngine.js';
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
import { BRIDGE_MSG, normalizePairingCode } from '../core/engines/bridgeProtocol.js';
import { normalizeSoulSyncCode } from '../core/engines/cloudSoulSync.js';

const STORAGE_KEY = 'gachachat_state_v1';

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

function loadPersisted() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function savePersisted(snapshot) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            characters: snapshot.characters,
            groups: snapshot.groups,
            threads: snapshot.threads,
            activeThreadId: snapshot.activeThreadId,
            activeCharacterId: snapshot.activeCharacterId,
            memoriesByChar: snapshot.memoriesByChar,
            lorebookByChar: snapshot.lorebookByChar,
            journalByChar: snapshot.journalByChar,
            settings: snapshot.settings,
        }));
    } catch {
        // Quota exceeded or disabled storage
    }
}

export function createLaylaHost() {
    let sdk = null;
    let bridgeWs = null;
    let keepAliveTimer = null;
    let abortCtrl = null;
    let mainTurnActive = false;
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
        cloudStatus: { message: '' },
        isStreaming: false,
        streamingText: '',
        toast: '',
    };

    const emit = () => {
        savePersisted(state);
        const snap = { ...state };
        for (const fn of listeners) fn(snap);
    };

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

    const ensureSdk = async () => {
        if (!sdk) sdk = await loadLaylaSdk();
        return sdk;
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

    const callLlm = async (messages, { maxTokens = 512, temperature = 0.85, onDelta = null, isOob = false } = {}) => {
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
                abortCtrl = new AbortController();
                const stream = await client.chat.completions.create({
                    messages,
                    stream: true,
                    max_tokens: maxTokens,
                    temperature,
                }, { signal: abortCtrl.signal });
                let full = '';
                for await (const chunk of stream) {
                    if (abortCtrl.signal.aborted) break;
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

    const generateImage = async (prompt, negativePrompt = '', opts = {}) => {
        const client = await ensureSdk();
        if (!client?.images?.generateImage) {
            throw new Error('Layla image engine unavailable in browser preview.');
        }
        // Exact 5-arg Layla SDK 8.0.2 signature
        const res = await client.images.generateImage(
            prompt,
            opts.onProgress || (() => {}),
            negativePrompt,
            opts.modelId || (state.settings.imageSettings?.selectedModel !== 'auto' ? state.settings.imageSettings?.selectedModel : undefined),
            {
                useReferenceImage: Boolean(state.settings.imageSettings?.useReferencePortrait),
                referenceImageUrl: opts.referenceImageUrl || undefined,
            },
        );
        return typeof res === 'string' ? res : (res?.dataUrl || res?.url || res?.image || '');
    };

    const sendImageForMessage = async (thread, msgId, char, hint = '') => {
        const msgIdx = thread.messages.findIndex((m) => m.id === msgId);
        if (msgIdx < 0) return;
        thread.messages[msgIdx] = { ...thread.messages[msgIdx], photoStatus: 'generating' };
        emit();

        const imgSettings = state.settings.imageSettings || {};
        const diag = computeMeowDiagnostic(char);
        const oobTrace = [...(thread.messages[msgIdx].oobTrace || [])];
        let sceneTags = hint || 'warm candid portrait, natural lighting, expressive gaze';
        const style = resolvePromptingStyle(imgSettings);

        if (state.settings.slottedCartridges?.oob_glass && state.settings.oobPhotoTags && !mainTurnActive) {
            const t0 = Date.now();
            try {
                const dirPrompt = buildOobPhotoTagsPrompt({
                    character: char,
                    recentMessages: thread.messages.slice(-6),
                    hint,
                    location: diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace,
                    wearing: diag.wearing,
                    explicitMode: state.settings.explicitMode || 0,
                    style,
                    customInstructions: imgSettings.customOobPromptInstructions,
                });
                const reply = await callLlm([{ role: 'user', content: dirPrompt }], { maxTokens: 180, temperature: 0.7, isOob: true });
                if (reply.trim()) sceneTags = reply.trim();
                oobTrace.push({ kind: 'photo_tags', ok: true, latencyMs: Date.now() - t0, prompt: dirPrompt, reply: sceneTags });
            } catch (err) {
                oobTrace.push({ kind: 'photo_tags', ok: false, latencyMs: Date.now() - t0, error: err.message });
            }
        }

        const assembled = assembleImagePrompt({
            character: char,
            sceneTags,
            wearing: diag.wearing,
            location: diag.deviationDetected ? diag.liveLocation?.place : diag.scheduledPlace,
            imageSettings: imgSettings,
            strictCensor: Boolean(state.settings.strictImageCensor),
        });

        try {
            const dataUrl = await generateImage(assembled.prompt, assembled.negativePrompt, {
                referenceImageUrl: char.avatarDataUrl,
            });
            thread.messages[msgIdx] = {
                ...thread.messages[msgIdx],
                photoStatus: 'done',
                imageDataUrl: dataUrl,
                generatedImagePrompt: assembled.prompt,
                oobTrace,
            };
        } catch (err) {
            thread.messages[msgIdx] = {
                ...thread.messages[msgIdx],
                photoStatus: 'error',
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
            const t0 = Date.now();
            try {
                const prompt = buildGeofenceJudgePrompt({
                    characterName: char.name,
                    scheduledPlace: diag.scheduledPlace,
                    currentText: assistantMsg.content,
                });
                const raw = await callLlm([{ role: 'user', content: prompt }], { maxTokens: 80, temperature: 0.1, isOob: true });
                const parsed = parseGeofenceJudgeResponse(raw);
                oobTrace.push({ kind: 'geofence', ok: true, latencyMs: Date.now() - t0, prompt, reply: raw });
                if (parsed.moved && parsed.place) {
                    const cIdx = state.characters.findIndex((c) => c.id === char.id);
                    if (cIdx >= 0) {
                        state.characters[cIdx] = {
                            ...state.characters[cIdx],
                            liveLocation: { place: parsed.place, source: 'geofence', timestamp: Date.now() },
                        };
                    }
                }
            } catch (err) {
                oobTrace.push({ kind: 'geofence', ok: false, latencyMs: Date.now() - t0, error: err.message });
            }
        }
        assistantMsg.oobTrace = oobTrace;
        emit();
    };

    const connectBridge = () => {
        const bs = state.settings.bridgeSettings || {};
        if (!bs.host) {
            addToast('Set laptop LAN IP in Settings > SYNC & BRIDGE');
            return;
        }
        if (bridgeWs) {
            try { bridgeWs.close(); } catch {}
            bridgeWs = null;
        }
        const url = `ws://${bs.host.trim()}:${Number(bs.port) || 8794}`;
        logBridge(`Connecting to ${url}...`);
        try {
            const ws = new WebSocket(url);
            bridgeWs = ws;
            ws.onopen = () => {
                ws.send(JSON.stringify({
                    type: BRIDGE_MSG.HELLO,
                    device: 'GachaChat-Layla',
                    pairingCode: normalizePairingCode(bs.pairingCode) || bs.pairingCode || '',
                    capabilities: {
                        imageGen: bs.exposeGpu !== false,
                        llm: bs.exposeLlm !== false,
                    },
                }));
                state.bridgeStatus = { ...state.bridgeStatus, connected: true };
                logBridge('Handshake sent to VS Code Den.');
                if (bs.keepAwake !== false && !keepAliveTimer) {
                    keepAliveTimer = setInterval(() => {
                        if (bridgeWs?.readyState === 1) {
                            bridgeWs.send(JSON.stringify({ type: BRIDGE_MSG.PING, ts: Date.now() }));
                        }
                    }, 22000);
                }
            };
            ws.onmessage = async (ev) => {
                let msg;
                try { msg = JSON.parse(String(ev.data || '')); } catch { return; }
                if (msg.type === BRIDGE_MSG.HOST_HELLO) {
                    logBridge(`Linked with ${msg.hostName || 'VS Code Den'}`);
                } else if (msg.type === BRIDGE_MSG.RPC_IMAGE_GEN && bs.exposeGpu !== false) {
                    logBridge(`IMAGE_GEN RPC: ${String(msg.prompt || '').slice(0, 48)}...`);
                    try {
                        const dataUrl = await generateImage(msg.prompt, msg.negativePrompt || '', msg.opts || {});
                        ws.send(JSON.stringify({ type: BRIDGE_MSG.RPC_IMAGE_RESULT, id: msg.id, ok: true, dataUrl }));
                        logBridge(`IMAGE_GEN done (${msg.id})`);
                    } catch (err) {
                        ws.send(JSON.stringify({ type: BRIDGE_MSG.RPC_IMAGE_RESULT, id: msg.id, ok: false, error: err.message }));
                        logBridge(`IMAGE_GEN error: ${err.message}`);
                    }
                } else if (msg.type === BRIDGE_MSG.RPC_CHAT_STREAM && bs.exposeLlm !== false) {
                    logBridge(`LLM RPC (${msg.id})`);
                    try {
                        const text = await callLlm(msg.messages || [], {
                            maxTokens: msg.maxTokens || 512,
                            temperature: msg.temperature ?? 0.85,
                            onDelta: (delta) => ws.send(JSON.stringify({ type: BRIDGE_MSG.RPC_CHAT_DELTA, id: msg.id, delta })),
                        });
                        ws.send(JSON.stringify({ type: BRIDGE_MSG.RPC_CHAT_DONE, id: msg.id, text }));
                    } catch (err) {
                        ws.send(JSON.stringify({ type: BRIDGE_MSG.RPC_CHAT_ERROR, id: msg.id, error: err.message }));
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
            await ensureSdk();
            return { ...state };
        },
        updateSettings(patch) {
            state.settings = mergeSettings(state.settings, patch);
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
        async importFromLaylaRoster() {
            const client = await ensureSdk();
            if (!client?.characters?.list) {
                addToast('Layla roster available only inside Layla app.');
                return;
            }
            const list = await client.characters.list();
            let count = 0;
            for (const raw of Array.isArray(list) ? list : []) {
                const id = `layla_${raw.id}`;
                if (state.characters.some((c) => c.id === id)) continue;
                const d = raw?.data?.data || raw?.data || raw;
                let avatarDataUrl = '';
                try {
                    const img = await client.characters.getImage(raw.id);
                    avatarDataUrl = typeof img === 'string' ? img : (img?.dataUrl || img?.url || '');
                } catch { /* optional avatar */ }
                state.characters.push(createBlankCharacter({
                    id,
                    name: d?.name || 'Character',
                    subtitle: d?.creator_notes ? String(d.creator_notes).slice(0, 80) : '',
                    description: d?.description || '',
                    personality: d?.personality || '',
                    scenario: d?.scenario || '',
                    first_mes: d?.first_mes || '',
                    system_prompt: d?.system_prompt || '',
                    post_history_instructions: d?.post_history_instructions || '',
                    tags: Array.isArray(d?.tags) ? d.tags.map(String) : [],
                    avatarDataUrl,
                }));
                const bookEntries = Array.isArray(d?.character_book?.entries) ? d.character_book.entries : [];
                if (bookEntries.length > 0) {
                    state.lorebookByChar[id] = bookEntries.map((e, i) => ({
                        id: `lore_${raw.id}_${i}`,
                        name: String(e.comment || e.name || (e.keys || [])[0] || `Lore ${i + 1}`),
                        keys: Array.isArray(e.keys) ? e.keys.map(String) : [],
                        content: String(e.content || ''),
                        enabled: e.enabled !== false,
                        constant: Boolean(e.constant),
                    }));
                }
                count += 1;
            }
            emit();
            addToast(`Imported ${count} character(s) from Layla`);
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
        deleteGroup(groupId) {
            state.groups = state.groups.filter((g) => g.id !== groupId);
            emit();
        },
        newThread(characterId) {
            const char = state.characters.find((c) => c.id === characterId);
            if (!char) return;
            const t = {
                id: makeId('thr'),
                characterId,
                title: `${char.name} #${state.threads.filter((x) => x.characterId === characterId).length + 1}`,
                anchoredStart: 0,
                summary: '',
                messages: char.first_mes ? [{ id: makeId('msg'), role: 'assistant', content: char.first_mes, timestamp: Date.now(), speakerName: char.name, mood: char.mood || 'CALM' }] : [],
                updatedAt: Date.now(),
            };
            state.threads = [t, ...state.threads];
            state.activeThreadId = t.id;
            emit();
        },
        selectThread(threadId) {
            state.activeThreadId = threadId;
            emit();
        },
        clearChat(id, isGroup) {
            if (isGroup) state.groups = state.groups.map((g) => (g.id === id ? { ...g, messages: [] } : g));
            else state.threads = state.threads.map((t) => (t.id === id ? { ...t, messages: [], anchoredStart: 0, summary: '' } : t));
            emit();
        },
        stopStream() {
            if (abortCtrl) abortCtrl.abort();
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

            const memories = state.settings.autoMemoryEnabled
                ? recallMemories(state.memoriesByChar[char.id] || [], text, state.settings.memoryRecallBudget || 6)
                : [];
            const loreHits = state.settings.lorebookEnabled
                ? matchLorebook(state.lorebookByChar[char.id] || [], thread.messages.slice(-6).map((m) => m.content).join('\n'))
                : [];
            const meowTail = (state.settings.slottedCartridges?.meow && state.settings.enableMeowEngine)
                ? buildMeowTailContext(char)
                : '';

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
                state.settings.systemPromptOverride || '',
                state.settings.postHistoryInstructions || '',
            ].filter(Boolean).join('\n\n');

            const startIdx = resolveAnchoredStartIndex(thread.messages, {
                maxMessages: state.settings.chatContextLimit || 50,
                anchoredWindowEnabled: state.settings.anchoredWindowEnabled !== false,
                existingAnchor: thread.anchoredStart || 0,
            });
            thread.anchoredStart = startIdx;

            const llmMessages = [
                { role: 'system', content: systemPrompt },
                ...(thread.summary ? [{ role: 'system', content: `[EARLIER SUMMARY]\n${thread.summary}` }] : []),
                ...thread.messages.slice(startIdx).map((m) => ({ role: m.role, content: m.content })),
            ];

            let rawReply = '';
            try {
                rawReply = await callLlm(llmMessages, {
                    maxTokens: 512,
                    temperature: 0.88,
                    onDelta: (tok) => {
                        state.streamingText += tok;
                        emit();
                    },
                });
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

            if (meow.location) {
                host.updateCharacter(char.id, {
                    liveLocation: { place: meow.location, source: 'xml', timestamp: Date.now() },
                });
            }

            const decision = decideSendsPhoto({
                userText: text,
                envelopeWantsPhoto: env.wantsPhoto,
                selfieAutonomy: state.settings.imageSettings?.selfieAutonomy !== false,
                proactiveSelfies: Boolean(state.settings.imageSettings?.proactiveSelfies),
            });

            const assistantMsg = {
                id: makeId('msg'),
                role: 'assistant',
                speakerName: char.name,
                content: moodInfo.cleanText,
                reasoning,
                mood: moodInfo.mood,
                injectedMemories: memories.map((m) => m.text),
                timestamp: Date.now(),
                photoStatus: decision.send ? (state.settings.imageSettings?.consentMode === 'ask' ? 'pending' : 'generating') : undefined,
                photoHint: decision.send ? env.hint : undefined,
            };
            thread.messages.push(assistantMsg);
            thread.updatedAt = Date.now();
            host.updateCharacter(char.id, { mood: moodInfo.mood });
            emit();

            if (decision.send && state.settings.imageSettings?.consentMode !== 'ask') {
                await sendImageForMessage(thread, assistantMsg.id, char, env.hint);
            }
            runOobSideEffects(char, thread, assistantMsg).catch(() => {});
        },
        async sendGroupMessage(groupId, text) {
            const grp = state.groups.find((g) => g.id === groupId);
            if (!grp) return;
            grp.messages.push({ id: makeId('msg'), role: 'user', content: text, timestamp: Date.now() });
            grp.updatedAt = Date.now();
            emit();

            const participants = state.characters.filter((c) => (grp.participantIds || []).includes(c.id));
            const speakers = pickNextGroupSpeakers({ group: grp, userText: text, participants, maxSpeakers: 2 });
            for (const speaker of speakers) {
                state.isStreaming = true;
                state.streamingText = '';
                emit();
                const sys = buildGroupParticipantSystemPrompt({
                    group: grp,
                    speaker,
                    participants,
                    profileDetail: state.settings.groupProfileDetail,
                    userName: state.settings.userName,
                    userBio: state.settings.userBio,
                    narrationDirective: buildNarrationDirective({ style: state.settings.groupChatStyleMode, person: state.settings.narrationPerson, charName: speaker.name }),
                });
                const history = grp.messages.slice(-(state.settings.groupChatContextLimit || 40)).map((m) => ({
                    role: m.role,
                    content: m.role === 'assistant' ? `${m.speakerName || 'Member'}: ${m.content}` : m.content,
                }));
                let reply = '';
                try {
                    reply = await callLlm([{ role: 'system', content: sys }, ...history], { maxTokens: 320 });
                } catch (err) {
                    reply = `*static: ${err.message}*`;
                }
                const { text: clean, reasoning } = stripThinkingBlocks(reply);
                const moodInfo = extractMoodFromReply(clean);
                grp.messages.push({
                    id: makeId('msg'),
                    role: 'assistant',
                    speakerId: speaker.id,
                    speakerName: speaker.name,
                    content: moodInfo.cleanText,
                    reasoning,
                    mood: moodInfo.mood,
                    timestamp: Date.now(),
                });
                state.isStreaming = false;
                state.streamingText = '';
                emit();
            }
        },
        async groupControl(groupId, action) {
            const grp = state.groups.find((g) => g.id === groupId);
            if (!grp) return;
            if (action === 'chaos') {
                await host.sendGroupMessage(groupId, '*something unexpected just rattled the room*');
            } else if (action === 'step') {
                await host.sendGroupMessage(groupId, '...');
            }
        },
        async regenerate(threadId) {
            const thread = state.threads.find((t) => t.id === threadId);
            if (!thread || thread.messages.length === 0) return;
            if (thread.messages[thread.messages.length - 1].role === 'assistant') thread.messages.pop();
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
        async acceptPhoto(threadId, msgId) {
            const thread = state.threads.find((t) => t.id === threadId);
            const char = thread ? state.characters.find((c) => c.id === thread.characterId) : null;
            const msg = thread?.messages.find((m) => m.id === msgId);
            if (thread && char && msg) await sendImageForMessage(thread, msgId, char, msg.photoHint || '');
        },
        dismissPhoto(threadId, msgId) {
            const thread = state.threads.find((t) => t.id === threadId);
            const msg = thread?.messages.find((m) => m.id === msgId);
            if (msg) { msg.photoStatus = 'dismissed'; emit(); }
        },
        async rerollPhoto(threadId, msgId) {
            const thread = state.threads.find((t) => t.id === threadId);
            const char = thread ? state.characters.find((c) => c.id === thread.characterId) : null;
            const msg = thread?.messages.find((m) => m.id === msgId);
            if (thread && char && msg) await sendImageForMessage(thread, msgId, char, msg.photoHint || '');
        },
        async meowCompile(charId) {
            const char = state.characters.find((c) => c.id === charId);
            if (!char) return;
            try {
                const raw = await callLlm([{ role: 'user', content: buildMeowCompilePrompt(char) }], { maxTokens: 900, temperature: 0.7, isOob: true });
                const parsed = parseMeowScheduleXml(raw);
                if (parsed) {
                    host.updateCharacter(charId, { meowRoutine: parsed });
                    addToast(`M.E.O.W. schedule compiled for ${char.name}`);
                } else {
                    addToast('Schedule compile returned incomplete XML.');
                }
            } catch (err) {
                addToast(err.message);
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
