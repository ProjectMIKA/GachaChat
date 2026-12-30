// ✨ GACHACHAT ROOT APP — Shared byte-identically between Layla GachaChat & VS Code Den ✨
import React, { useEffect, useMemo, useState } from 'react';
import { createDefaultSettings, mergeSettings } from './engines/cartridges.js';
import { resolveThemeVars } from './engines/themes.js';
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
import OobTraceModal from './components/OobTraceModal.jsx';
import ArchiveModal from './components/ArchiveModal.jsx';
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
    const [showArchive, setShowArchive] = useState(false);
    const [oobTrace, setOobTrace] = useState(null);
    const [lightbox, setLightbox] = useState(null);
    const [popup, setPopup] = useState(null);
    const [localToast, setLocalToast] = useState('');
    const [isWide, setIsWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 880);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onResize = () => setIsWide(window.innerWidth >= 880);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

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

    const useSplit = isWide && state.settings.theaterSplitView !== false && screen !== 'settings' && screen !== 'soul' && screen !== 'bridge';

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
                    onBack={() => setScreen(activeCharacter || activeGroup ? 'chat' : 'inbox')}
                    onOpenBridgeDeck={caps.hasBridgeClient ? () => setScreen('bridge') : null}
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
                    host={host}
                    onSelectCharacter={(id) => setSoulCharId(id)}
                    onClose={() => setScreen(activeCharacter || activeGroup ? 'chat' : 'inbox')}
                />
            )}

            {(screen === 'inbox' || useSplit) && screen !== 'settings' && screen !== 'soul' && screen !== 'bridge' && (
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
                />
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
                    onClose={() => setProfileChar(null)}
                />
            )}

            {showGroupCreator && (
                <GroupCreatorModal
                    characters={state.characters}
                    onCreate={(payload) => host.createGroup?.(payload)}
                    onClose={() => setShowGroupCreator(false)}
                />
            )}

            {showLaylaRoster && (
                <LaylaRosterModal
                    existingIds={state.characters.map((c) => c.id)}
                    host={host}
                    onClose={() => setShowLaylaRoster(false)}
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
                    <div style={{ position: 'relative', maxWidth: '92vw', maxHeight: '90vh' }} onClick={(e) => e.stopPropagation()}>
                        <img src={lightbox.url} alt="Expanded" style={{ maxWidth: '92vw', maxHeight: '84vh', borderRadius: 12, border: '2px solid var(--gc-primary)', display: 'block' }} />
                        <button type="button" className="gc-circle-btn close" style={{ position: 'absolute', top: 10, right: 10 }} onClick={() => setLightbox(null)}>
                            <CloseIcon size={14} />
                        </button>
                    </div>
                </div>
            )}

            <TerminalToast message={localToast || state.toast} />
        </div>
    );
}
