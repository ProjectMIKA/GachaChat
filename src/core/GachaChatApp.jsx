// ✨ GACHACHAT ROOT APP — Shared byte-identically between Layla GachaChat & VS Code Den ✨
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createDefaultSettings, mergeSettings } from './engines/cartridges.js';
import { resolveThemeVars } from './engines/themes.js';
import { detectRuntimePlatform } from './engines/platformDetect.js';
import { GACHACHAT_VERSION, GC_TUTORIAL_VERSION } from './engines/changelog.js';
import { normalizeCapabilities } from './hostContract.js';
import BootSequence from './components/BootSequence.jsx';
import BridgeStandbyDeck from './components/BridgeStandbyDeck.jsx';
import InboxView from './components/InboxView.jsx';
import ChatCanvas from './components/ChatCanvas.jsx';
import SettingsTerminal from './components/SettingsTerminal.jsx';
import SoulGemView from './components/SoulGemView.jsx';
import MeowDiagnosticModal from './components/MeowDiagnosticModal.jsx';
import MoodSyncModal from './components/MoodSyncModal.jsx';
import ThreadsModal from './components/ThreadsModal.jsx';
import CharacterProfileModal from './components/CharacterProfileModal.jsx';
import GroupCreatorModal from './components/GroupCreatorModal.jsx';
import LaylaRosterModal from './components/LaylaRosterModal.jsx';
import LaylaDesyncGuardModal from './components/LaylaDesyncGuardModal.jsx';
import IdentityProcessModal from './components/IdentityProcessModal.jsx';
import OobTraceModal from './components/OobTraceModal.jsx';
import ArchiveModal from './components/ArchiveModal.jsx';
import GuideModal from './components/GuideModal.jsx';
import TerminalToast from './components/TerminalToast.jsx';
import { CloseIcon } from './components/Icons.jsx';

export default function GachaChatApp({ host, layoutMode = 'auto' }) {
    const caps = useMemo(() => normalizeCapabilities(host?.capabilities), [host]);
    const [state, setState] = useState(() => ({
        loaded: false,
        characters: [],
        groups: [],
        threads: [],
        activeThreadId: '',
        activeCharacterId: '',
        memoriesByChar: {},
        lorebookByChar: {},
        journalByChar: {},
        soulFilesByChar: {},
        settings: createDefaultSettings(),
        profiles: [],
        activeProfileId: '',
        providers: [],
        modelsCache: {},
        laylaEngines: [],
        laylaImageModels: [],
        perchanceStatus: {},
        kvAudit: null,
        freePool: null,
        bridgeStatus: {},
        cloudStatus: {},
        groupActivityById: {},
        groupTelemetry: null,
        isStreaming: false,
        streamingText: '',
        toast: '',
    }));

    const [bootDone, setBootDone] = useState(() => !caps.hasBootSequence);
    const [screen, setScreen] = useState(() => (layoutMode === 'theater' ? 'chat' : 'inbox'));
    const [activeGroupId, setActiveGroupId] = useState('');
    const [meowChar, setMeowChar] = useState(null);
    const [moodModalValue, setMoodModalValue] = useState('');
    const [showThreadsModal, setShowThreadsModal] = useState(false);
    const [profileChar, setProfileChar] = useState(null);
    const [soulCharId, setSoulCharId] = useState('');
    const [showGroupCreator, setShowGroupCreator] = useState(false);
    const [showLaylaRoster, setShowLaylaRoster] = useState(false);
    const [syncCardModal, setSyncCardModal] = useState(null); // { characterId, initialQuery }
    const [desyncGuard, setDesyncGuard] = useState(null); // { characterId, status, linkedId, nameMatches, pendingMessage, clearComposer }
    const [identityQueue, setIdentityQueue] = useState([]);
    const [identityTotal, setIdentityTotal] = useState(0);
    const [showArchive, setShowArchive] = useState(false);
    const [guideModal, setGuideModal] = useState(null); // null | 'guide' | 'changelog'
    const [oobTrace, setOobTrace] = useState(null);
    const [lightbox, setLightbox] = useState(null);
    const [popup, setPopup] = useState(null);
    const [localToast, setLocalToast] = useState('');
    const [isWide, setIsWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 880);
    const [isDraggingSplit, setIsDraggingSplit] = useState(false);
    const [paneWidthDraft, setPaneWidthDraft] = useState(null);
    const guideAutoCheckedRef = useRef(false);

    const runtimePlatform = useMemo(() => detectRuntimePlatform({
        isVsCode: host?.platform === 'vscode-den',
        isLaylaWebView: Boolean(caps.hasLaylaRuntime && typeof window !== 'undefined' && window.ReactNativeWebView),
    }), [host?.platform, caps.hasLaylaRuntime]);

    const inboxPaneWidth = Math.max(
        220,
        Math.min(540, Number(paneWidthDraft ?? state.settings.inboxPaneWidth) || 340),
    );

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onResize = () => setIsWide(window.innerWidth >= 880);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const currentAppVersion = host?.platform === 'vscode-den' ? '0.44.3' : GACHACHAT_VERSION;

    // Auto-show M.I.K.A. Proxy Getting Started on first boot, or What's New once per version update
    useEffect(() => {
        if (!state.loaded || !bootDone || guideAutoCheckedRef.current) return;
        guideAutoCheckedRef.current = true;
        const seenVer = Number(state.settings.seenTutorialVersion) || 0;
        const dismissedVer = String(state.settings.dismissedUpdateVersion || '').trim();
        if (!state.settings.hasSeenTutorial) {
            setGuideModal('guide');
        } else if (seenVer < GC_TUTORIAL_VERSION || dismissedVer !== currentAppVersion) {
            setGuideModal('changelog');
        }
    }, [state.loaded, bootDone, state.settings.hasSeenTutorial, state.settings.seenTutorialVersion, state.settings.dismissedUpdateVersion, currentAppVersion]);

    // Drag-to-resize splitter for 2-pane desktop/theater Inbox pane
    useEffect(() => {
        if (!isDraggingSplit || typeof window === 'undefined') return undefined;
        const onMove = (e) => {
            const clientX = e.touches ? e.touches[0]?.clientX : e.clientX;
            if (typeof clientX !== 'number') return;
            const next = Math.max(220, Math.min(540, Math.round(clientX)));
            setPaneWidthDraft(next);
        };
        const onUp = () => {
            setIsDraggingSplit(false);
            setPaneWidthDraft((cur) => {
                if (typeof cur === 'number') {
                    host.updateSettings?.({ inboxPaneWidth: cur });
                }
                return null;
            });
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        window.addEventListener('touchmove', onMove);
        window.addEventListener('touchend', onUp);
        return () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            window.removeEventListener('touchmove', onMove);
            window.removeEventListener('touchend', onUp);
        };
    }, [isDraggingSplit, host]);

    useEffect(() => {
        if (!host) return undefined;
        let alive = true;
        const apply = (next) => {
            if (!alive || !next) return;
            setState((prev) => ({
                ...prev,
                ...next,
                loaded: true,
                settings: mergeSettings(prev.settings, next.settings || {}),
            }));
        };
        const unsub = host.subscribe?.(apply);
        Promise.resolve(host.loadState?.()).then(apply).catch(() => {});
        return () => {
            alive = false;
            if (typeof unsub === 'function') unsub();
        };
    }, [host]);

    const showToast = (msg) => {
        setLocalToast(msg);
        setTimeout(() => setLocalToast((cur) => (cur === msg ? '' : cur)), 2800);
    };

    const { themeId, vars } = useMemo(() => resolveThemeVars(state.settings), [state.settings]);

    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.documentElement.setAttribute('data-gc-theme', themeId);
        }
    }, [themeId]);

    const activeGroup = useMemo(
        () => state.groups.find((g) => g.id === activeGroupId) || null,
        [state.groups, activeGroupId],
    );
    const activeCharacter = useMemo(
        () => state.characters.find((c) => c.id === state.activeCharacterId) || state.characters[0] || null,
        [state.characters, state.activeCharacterId],
    );
    const activeThread = useMemo(() => {
        if (state.activeThreadId) {
            const byId = state.threads.find((t) => t.id === state.activeThreadId);
            if (byId) return byId;
        }
        return state.threads.find((t) => t.characterId === activeCharacter?.id) || null;
    }, [state.threads, state.activeThreadId, activeCharacter]);

    const activeParticipants = useMemo(() => {
        if (!activeGroup) return [];
        const ids = new Set(activeGroup.participantIds || []);
        return state.characters.filter((c) => ids.has(c.id));
    }, [activeGroup, state.characters]);

    const activeMessages = activeGroup
        ? (Array.isArray(activeGroup.messages) ? activeGroup.messages : [])
        : (Array.isArray(activeThread?.messages) ? activeThread.messages : []);

    const layoutPref = state.settings.layoutPreference || 'auto';
    const wantsSplit = layoutPref === 'split'
        ? true
        : (layoutPref === 'compact' ? false : (isWide || runtimePlatform.isLaylaPc) && state.settings.theaterSplitView !== false);
    const useSplit = wantsSplit && screen !== 'settings' && screen !== 'soul' && screen !== 'bridge';

    const enqueueIdentityProcess = (chars) => {
        const list = (Array.isArray(chars) ? chars : [chars]).filter((c) => c && c.id);
        if (!list.length) return;
        const ids = [...new Set(list.map((c) => c.id))];
        setIdentityQueue(ids);
        setIdentityTotal(ids.length);
    };

    const handleImportComplete = (imported) => {
        if (state.settings.identityProcessAutoOffer === false) return;
        enqueueIdentityProcess(imported);
    };

    const identityChar = useMemo(
        () => (identityQueue.length ? (state.characters.find((c) => c.id === identityQueue[0]) || null) : null),
        [identityQueue, state.characters],
    );

    const handleSelectChat = (id, isGroup) => {
        if (isGroup) {
            setActiveGroupId(id);
            host.selectGroup?.(id);
            setScreen('chat');
        } else {
            setActiveGroupId('');
            host.selectGroup?.('');
            host.selectCharacter?.(id);
            setScreen('chat');
        }
    };

    const handleOpenSoul = (charId) => {
        const targetId = charId || activeCharacter?.id || '';
        if (caps.hasSoulPanel && host.openSoulGem) {
            host.openSoulGem(targetId);
            return;
        }
        setSoulCharId(targetId);
        setScreen('soul');
    };

    // Auto-check Layla card link when opening a 1-on-1 character chat inside Layla
    useEffect(() => {
        if (!state.loaded || !bootDone || !caps.hasLaylaRuntime) return undefined;
        if (activeGroup || !activeCharacter) return undefined;
        if (screen !== 'chat' && !useSplit) return undefined;
        if (activeCharacter.laylaSyncIgnored || activeCharacter.laylaSyncUnlinked) return undefined;
        const targetId = activeCharacter.id;
        let alive = true;
        Promise.resolve(host.checkLaylaCardSync?.(targetId))
            .then((res) => {
                if (!alive || !res) return;
                if (res.status === 'missing_card' || res.status === 'unlinked') {
                    setDesyncGuard((cur) => (cur?.characterId === targetId ? cur : {
                        characterId: targetId,
                        status: res.status,
                        linkedId: res.linkedId || '',
                        nameMatches: Array.isArray(res.nameMatches) ? res.nameMatches : [],
                        pendingMessage: null,
                        clearComposer: null,
                    }));
                }
            })
            .catch(() => {});
        return () => { alive = false; };
    }, [state.loaded, bootDone, caps.hasLaylaRuntime, activeGroup, activeCharacter, screen, useSplit, host]);

    const handleBeforeSendMessage = async (char, text, clearComposer) => {
        if (!caps.hasLaylaRuntime || !char || char.laylaSyncIgnored || char.laylaSyncUnlinked) return true;
        try {
            const res = await host.checkLaylaCardSync?.(char.id);
            if (res && (res.status === 'missing_card' || res.status === 'unlinked')) {
                setDesyncGuard({
                    characterId: char.id,
                    status: res.status,
                    linkedId: res.linkedId || '',
                    nameMatches: Array.isArray(res.nameMatches) ? res.nameMatches : [],
                    pendingMessage: { characterId: char.id, threadId: activeThread?.id, text },
                    clearComposer: typeof clearComposer === 'function' ? clearComposer : null,
                });
                return false;
            }
        } catch { /* non-blocking if Layla roster probe fails */ }
        return true;
    };

    const handleOpenSyncCard = (char, initialQuery = '') => {
        if (!char?.id) return;
        setSyncCardModal({ characterId: char.id, initialQuery: String(initialQuery || '') });
    };

    const flushPendingGuardMessage = (guard) => {
        if (guard?.pendingMessage) {
            try { guard.clearComposer?.(); } catch { /* ignore */ }
            host.sendMessage?.(guard.pendingMessage);
        }
    };

    const syncTargetChar = useMemo(
        () => (syncCardModal?.characterId ? (state.characters.find((c) => c.id === syncCardModal.characterId) || null) : null),
        [syncCardModal, state.characters],
    );
    const desyncTargetChar = useMemo(
        () => (desyncGuard?.characterId ? (state.characters.find((c) => c.id === desyncGuard.characterId) || null) : null),
        [desyncGuard, state.characters],
    );

    const visualVars = useMemo(() => ({
        ...vars,
        ...(state.settings.dialogueTextColor ? { '--gc-dialogue-color': state.settings.dialogueTextColor } : {}),
        ...(state.settings.roleplayTextColor ? { '--gc-action-color': state.settings.roleplayTextColor } : {}),
    }), [vars, state.settings.dialogueTextColor, state.settings.roleplayTextColor]);

    const appClassNames = [
        'gc-app',
        `gc-font-${state.settings.fontSize || 'md'}`,
        state.settings.scanlines !== false ? 'gc-scanlines' : '',
        state.settings.chatGlowEnabled === false ? 'gc-no-glow' : '',
        state.settings.compactChatLayout ? 'gc-compact' : '',
        useSplit ? 'gc-split' : '',
    ].filter(Boolean).join(' ');

    if (!bootDone) {
        return (
            <div className={`gc-app gc-font-${state.settings.fontSize || 'md'} ${state.settings.scanlines !== false ? 'gc-scanlines' : ''}`} data-gc-theme={themeId} style={vars}>
                <BootSequence
                    audioEnabled={state.settings.bootAudioEnabled !== false}
                    bridgeIntercept={Boolean(state.settings.bootBridgeIntercept)}
                    onContinueChat={() => {
                        setBootDone(true);
                        if (state.settings.startupScreen === 'last_chat' && activeCharacter) {
                            setScreen('chat');
                        } else {
                            setScreen('inbox');
                        }
                    }}
                    onLaunchBridge={() => {
                        setBootDone(true);
                        setScreen('bridge');
                        host.bridgeAction?.('connect');
                    }}
                />
            </div>
        );
    }

    return (
        <div
            className={appClassNames}
            data-gc-theme={themeId}
            data-platform={host?.platform || 'layla'}
            style={visualVars}
        >
            {screen === 'bridge' && (
                <BridgeStandbyDeck
                    bridgeStatus={state.bridgeStatus}
                    settings={state.settings}
                    host={host}
                    onOpenChat={() => setScreen('inbox')}
                />
            )}

            {screen === 'settings' && (
                <SettingsTerminal
                    settings={state.settings}
                    profiles={state.profiles}
                    activeProfileId={state.activeProfileId}
                    providers={state.providers}
                    modelsCache={state.modelsCache}
                    laylaEngines={state.laylaEngines}
                    laylaImageModels={state.laylaImageModels}
                    perchanceStatus={state.perchanceStatus}
                    kvAudit={state.kvAudit}
                    freePool={state.freePool}
                    bridgeStatus={state.bridgeStatus}
                    cloudStatus={state.cloudStatus}
                    groupTelemetry={state.groupTelemetry}
                    host={host}
                    runtimePlatform={runtimePlatform}
                    onBack={() => setScreen(activeCharacter || activeGroup ? 'chat' : 'inbox')}
                    onOpenBridgeDeck={caps.hasBridgeClient ? () => setScreen('bridge') : null}
                    onOpenGuide={(tab) => setGuideModal(tab || 'guide')}
                    onToast={showToast}
                />
            )}

            {screen === 'soul' && (
                <SoulGemView
                    characters={state.characters}
                    activeCharacterId={soulCharId || activeCharacter?.id}
                    memoriesByChar={state.memoriesByChar}
                    lorebookByChar={state.lorebookByChar}
                    journalByChar={state.journalByChar}
                    soulFilesByChar={state.soulFilesByChar}
                    dimEchoesByChar={state.dimEchoesByChar || {}}
                    castSparksByChar={state.castSparksByChar || {}}
                    activeThreadId={state.activeThreadId || ''}
                    host={host}
                    onSelectCharacter={(id) => setSoulCharId(id)}
                    onImportComplete={handleImportComplete}
                    onClose={() => setScreen(activeCharacter || activeGroup ? 'chat' : 'inbox')}
                />
            )}

            {(screen === 'inbox' || useSplit) && screen !== 'settings' && screen !== 'soul' && screen !== 'bridge' && (
                <>
                    <div
                        className="gc-pane-inbox"
                        style={useSplit ? { width: inboxPaneWidth, flexShrink: 0 } : undefined}
                    >
                        <InboxView
                            characters={state.characters}
                            groups={state.groups}
                            threads={state.threads}
                            activeId={activeGroup ? activeGroup.id : activeCharacter?.id}
                            activeIsGroup={Boolean(activeGroup)}
                            settings={state.settings}
                            host={host}
                            onSelectChat={handleSelectChat}
                            onOpenSettings={() => setScreen('settings')}
                            onOpenProfile={(c) => setProfileChar(c)}
                            onOpenGroupCreator={() => setShowGroupCreator(true)}
                            onOpenLaylaRoster={() => setShowLaylaRoster(true)}
                            onOpenLightbox={(url, prompt) => setLightbox({ url, prompt })}
                            onImportComplete={handleImportComplete}
                            onToast={showToast}
                        />
                    </div>
                    {useSplit && (
                        <div
                            className={`gc-pane-splitter ${isDraggingSplit ? 'dragging' : ''}`}
                            role="separator"
                            aria-orientation="vertical"
                            aria-label="Resize messages pane"
                            title="Drag to resize Messages pane (double-click to reset)"
                            onMouseDown={(e) => { e.preventDefault(); setIsDraggingSplit(true); }}
                            onTouchStart={() => setIsDraggingSplit(true)}
                            onDoubleClick={() => {
                                setPaneWidthDraft(null);
                                host.updateSettings?.({ inboxPaneWidth: 340 });
                                showToast('Messages pane reset to 340px');
                            }}
                        />
                    )}
                </>
            )}

            {(screen === 'chat' || useSplit) && screen !== 'settings' && screen !== 'soul' && screen !== 'bridge' && (
                <div className="gc-pane-main">
                    {(activeCharacter || activeGroup) ? (
                        <ChatCanvas
                            character={activeGroup ? null : activeCharacter}
                            group={activeGroup}
                            participants={activeParticipants}
                            thread={activeThread}
                            threads={state.threads}
                            messages={activeMessages}
                            isStreaming={state.isStreaming}
                            streamingText={state.streamingText}
                            streamTelemetry={state.streamTelemetry || null}
                            engineError={state.engineError || null}
                            oobActivity={state.oobActivity || null}
                            groupActivity={activeGroup ? (state.groupActivityById?.[activeGroup.id] || null) : null}
                            settings={state.settings}
                            kvAudit={state.kvAudit}
                            host={host}
                            onBack={useSplit ? null : () => setScreen('inbox')}
                            onOpenMeow={(c) => setMeowChar(c)}
                            onOpenSoul={handleOpenSoul}
                            onOpenMood={(m) => setMoodModalValue(m || activeCharacter?.mood || 'CALM')}
                            onOpenThreads={() => setShowThreadsModal(true)}
                            onOpenProfile={(c) => setProfileChar(c)}
                            onOpenArchive={() => setShowArchive(true)}
                            onOpenSyncCard={(c) => handleOpenSyncCard(c)}
                            onBeforeSendMessage={handleBeforeSendMessage}
                            onOpenOobTrace={(trace) => setOobTrace(trace)}
                            onOpenLightbox={(url, prompt) => setLightbox({ url, prompt })}
                            onShowPopup={(title, body) => setPopup({ title, body })}
                            onOpenSettings={() => setScreen('settings')}
                            onToast={showToast}
                        />
                    ) : (
                        <div className="gc-mono" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gc-text-dim)', fontSize: 12 }}>
                            Select or import a character to begin chatting.
                        </div>
                    )}
                </div>
            )}

            {meowChar && (
                <MeowDiagnosticModal
                    character={state.characters.find((c) => c.id === meowChar.id) || meowChar}
                    lorebook={state.lorebookByChar?.[meowChar.id] || []}
                    meowCompiling={Boolean(state.meowCompiling)}
                    host={host}
                    onClose={() => setMeowChar(null)}
                />
            )}

            {moodModalValue && activeCharacter && (
                <MoodSyncModal
                    character={activeCharacter}
                    activeMood={moodModalValue}
                    host={host}
                    onClose={() => setMoodModalValue('')}
                />
            )}

            {showThreadsModal && activeCharacter && (
                <ThreadsModal
                    character={activeCharacter}
                    threads={state.threads}
                    activeThreadId={activeThread?.id || ''}
                    settings={state.settings}
                    host={host}
                    onClose={() => setShowThreadsModal(false)}
                />
            )}

            {profileChar && (
                <CharacterProfileModal
                    character={state.characters.find((c) => c.id === profileChar.id) || profileChar}
                    settings={state.settings}
                    host={host}
                    onOpenSoul={handleOpenSoul}
                    onOpenMeow={(c) => setMeowChar(c)}
                    onOpenSyncCard={(c) => handleOpenSyncCard(c)}
                    onProcessIdentity={(c) => {
                        setProfileChar(null);
                        enqueueIdentityProcess(c);
                    }}
                    onClose={() => setProfileChar(null)}
                />
            )}

            {identityChar && (
                <IdentityProcessModal
                    key={identityChar.id}
                    character={identityChar}
                    queueInfo={{ index: identityTotal - identityQueue.length + 1, total: identityTotal }}
                    autoEnabled={state.settings.identityProcessAutoOffer !== false}
                    host={host}
                    onAutoToggle={(v) => host.updateSettings?.({ identityProcessAutoOffer: v })}
                    onFinished={() => setIdentityQueue((q) => q.slice(1))}
                    onCancel={() => {
                        setIdentityQueue([]);
                        setIdentityTotal(0);
                    }}
                />
            )}

            {showGroupCreator && (
                <GroupCreatorModal
                    characters={state.characters}
                    onCreate={(payload) => {
                        const created = host.createGroup?.(payload);
                        Promise.resolve(created).then((grp) => {
                            if (grp?.id) {
                                setActiveGroupId(grp.id);
                                host.selectGroup?.(grp.id);
                                setScreen('chat');
                            }
                        }).catch(() => {});
                    }}
                    onClose={() => setShowGroupCreator(false)}
                />
            )}

            {showLaylaRoster && (
                <LaylaRosterModal
                    mode="import"
                    existingIds={state.characters.map((c) => c.id)}
                    host={host}
                    onImportComplete={handleImportComplete}
                    onClose={() => setShowLaylaRoster(false)}
                />
            )}

            {syncTargetChar && (
                <LaylaRosterModal
                    mode="sync"
                    targetCharacter={syncTargetChar}
                    characters={state.characters}
                    initialQuery={syncCardModal?.initialQuery || ''}
                    host={host}
                    onSyncComplete={() => {
                        setDesyncGuard((cur) => (cur?.characterId === syncTargetChar.id ? null : cur));
                    }}
                    onClose={() => setSyncCardModal(null)}
                />
            )}

            {desyncTargetChar && desyncGuard && (
                <LaylaDesyncGuardModal
                    character={desyncTargetChar}
                    status={desyncGuard.status}
                    nameMatches={desyncGuard.nameMatches}
                    host={host}
                    onManualSync={(char, query = '') => {
                        setDesyncGuard(null);
                        handleOpenSyncCard(char, query);
                    }}
                    onResolved={() => {
                        const prev = desyncGuard;
                        setDesyncGuard(null);
                        flushPendingGuardMessage(prev);
                    }}
                    onIgnore={() => {
                        const prev = desyncGuard;
                        setDesyncGuard(null);
                        flushPendingGuardMessage(prev);
                    }}
                    onClose={() => setDesyncGuard(null)}
                />
            )}

            {showArchive && (
                <ArchiveModal
                    character={activeCharacter}
                    thread={activeThread}
                    messages={activeMessages}
                    memories={state.memoriesByChar[activeCharacter?.id] || []}
                    lorebook={state.lorebookByChar[activeCharacter?.id] || []}
                    userName={state.settings.userName || 'Master'}
                    host={host}
                    onClose={() => setShowArchive(false)}
                />
            )}

            {oobTrace && <OobTraceModal trace={oobTrace} onClose={() => setOobTrace(null)} />}

            {popup && (
                <div className="gc-modal-backdrop" onClick={() => setPopup(null)}>
                    <div className="gc-modal-card" onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                            <span className="gc-mono" style={{ fontSize: 12, fontWeight: 800, color: 'var(--gc-primary)' }}>&gt; {popup.title}</span>
                            <button type="button" className="gc-circle-btn close" onClick={() => setPopup(null)}><CloseIcon size={13} /></button>
                        </div>
                        <div className="gc-scroll gc-mono" style={{ padding: 14, fontSize: 11, color: 'var(--gc-text)', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                            {popup.body}
                        </div>
                    </div>
                </div>
            )}

            {lightbox && (
                <div className="gc-modal-backdrop" onClick={() => setLightbox(null)}>
                    <div style={{ position: 'relative', maxWidth: '92vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <img src={lightbox.url} alt="Expanded" style={{ maxWidth: '92vw', maxHeight: lightbox.prompt ? '76vh' : '84vh', borderRadius: 12, border: '2px solid var(--gc-primary)', display: 'block' }} />
                        {lightbox.prompt && (
                            <div className="gc-mono" style={{ maxWidth: '90vw', maxHeight: '12vh', overflowY: 'auto', fontSize: 10, padding: '6px 10px', borderRadius: 8, background: 'rgba(5,8,6,0.9)', border: '1px solid rgba(var(--gc-primary-rgb),0.3)', color: 'var(--gc-text-dim)', lineHeight: 1.4 }}>
                                {lightbox.prompt}
                            </div>
                        )}
                        <button type="button" className="gc-circle-btn close" style={{ position: 'absolute', top: 10, right: 10 }} onClick={() => setLightbox(null)}>
                            <CloseIcon size={14} />
                        </button>
                    </div>
                </div>
            )}

            {guideModal && (
                <GuideModal
                    initialTab={guideModal}
                    appTitle={host?.platform === 'vscode-den' ? "MIKA'S DEN" : (runtimePlatform.isLaylaPc ? 'GACHACHAT PC' : 'GACHACHAT')}
                    version={currentAppVersion}
                    onClose={() => {
                        setGuideModal(null);
                        host.updateSettings?.({
                            hasSeenTutorial: true,
                            seenTutorialVersion: GC_TUTORIAL_VERSION,
                            dismissedUpdateVersion: currentAppVersion,
                        });
                    }}
                />
            )}

            <TerminalToast message={localToast || state.toast} />
        </div>
    );
}
