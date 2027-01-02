// ✨ GACHACHAT ACTIVE CHAT CANVAS — Exact GachaSwipe 2-row frosted HUD + MOOD + Soul Gem ✨
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getMoodMeta } from '../engines/moodEngine.js';
import { expandCharacterMacros } from '../engines/characterSafety.js';
import { resolveLaylaCharacterId } from '../engines/laylaMemorySync.js';
import { computeMeowDiagnostic, resolveActiveSceneNpcs } from '../engines/meowEngine.js';
import {
    BackIcon,
    CopyIcon,
    EditIcon,
    HamburgerIcon,
    ImageIcon,
    LinkIcon,
    LocationPinIcon,
    MemoryIcon,
    OobSignalIcon,
    ProfileUserIcon,
    RefreshIcon,
    SendIcon,
    SoulGemIcon,
    SpeakerIcon,
    StopIcon,
    ThoughtIcon,
    ThreadsIcon,
    TrashIcon,
} from './Icons.jsx';

function formatTime(ts) {
    if (!ts) return '';
    try {
        return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch {
        return '';
    }
}

function sanitizeDisplayText(text) {
    return String(text || '')
        .replace(/<System[._\s-]Event\b[^>]*>[\s\S]*?<\/System[._\s-]Event\s*>/gi, '')
        .replace(/<System[._\s-]Event\b[^>]*>[\s\S]*$/gi, '')
        .replace(/<\/?System[._\s-]Event[^>]*>/gi, '')
        .replace(/<\/?[a-zA-Z][a-zA-Z0-9_.:-]*(?:\s+[^>]*)?\/?>/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function parseLeadingReplyQuote(msg) {
    if (msg?.replyTo && typeof msg.replyTo === 'object' && msg.replyTo.target) {
        return { quote: msg.replyTo, body: sanitizeDisplayText(msg.content) };
    }
    const raw = sanitizeDisplayText(msg?.content);
    const m = /^\s*\[Replying\s+to\s+([^:\]]+?)\s*:\s*["“]?([\s\S]*?)["”]?\s*\]\s*/i.exec(raw);
    if (!m) return { quote: null, body: raw };
    return {
        quote: { target: String(m[1] || '').trim(), quote: String(m[2] || '').replace(/\s+/g, ' ').trim().slice(0, 140) },
        body: raw.slice(m[0].length).trim(),
    };
}

function formatTypingLabel(typingList = []) {
    const names = typingList.map((t) => String(t?.name || '').split(/\s+/)[0]).filter(Boolean);
    if (names.length === 0) return '';
    if (names.length === 1) return `${names[0]} is typing...`;
    if (names.length === 2) return `${names[0]} and ${names[1]} are typing...`;
    return `${names[0]}, ${names[1]}, and ${names.length - 2} other${names.length - 2 > 1 ? 's' : ''} are typing...`;
}

function renderFormattedText(text) {
    const parts = sanitizeDisplayText(text).split(/(\*[^*\n]+\*)/g);
    return parts.map((seg, i) => {
        if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
            return <span key={i} className="gc-rp-italic">{seg}</span>;
        }
        return <span key={i} className="gc-dialogue-text">{seg}</span>;
    });
}

function formatSoulUpdateBody(su) {
    if (!su) return '';
    if (typeof su === 'string') return su;
    const sections = [];
    const who = su.charName || 'Character';
    if (su.journalContent) {
        const uidPart = su.journalUid ? ` [UID ${su.journalUid}]` : '';
        const lines = [`JOURNAL INKED${uidPart} (${who})`, su.journalContent];
        if (su.journalReason) lines.push(`Reason: ${su.journalReason}`);
        if (su.journalTags) lines.push(`Tags: ${su.journalTags}`);
        sections.push(lines.join('\n'));
    }
    if (su.loreName) {
        const lines = [`LOREBOOK ADDED: ${su.loreName}`];
        if (Array.isArray(su.loreKeys) && su.loreKeys.length > 0) lines.push(`Keys: ${su.loreKeys.join(', ')}`);
        if (su.loreContent) lines.push(su.loreContent);
        sections.push(lines.join('\n'));
    }
    if (su.growthTrait) {
        const lines = [`CHARACTER GROWTH: ${su.growthTrait}`];
        if (su.growthRationale) lines.push(`Evidence: ${su.growthRationale}`);
        sections.push(lines.join('\n'));
    }
    return sections.join('\n\n') || `Soul updated for ${who}.`;
}

export default function ChatCanvas({
    character = null,
    group = null,
    participants = [],
    thread = null,
    threads = [],
    messages = [],
    isStreaming = false,
    streamingText = '',
    streamTelemetry = null,
    engineError = null,
    oobActivity = null,
    groupActivity = null,
    settings = {},
    kvAudit = null,
    host,
    onBack,
    onOpenMeow,
    onOpenSoul,
    onOpenMood,
    onOpenThreads,
    onOpenProfile,
    onOpenArchive,
    onOpenSyncCard,
    onBeforeSendMessage,
    onOpenOobTrace,
    onOpenLightbox,
    onShowPopup,
    onOpenSettings,
    onToast,
}) {
    const isGroup = Boolean(group);
    const [input, setInput] = useState('');
    const [sysMenuOpen, setSysMenuOpen] = useState(false);
    const [groupSoulOpen, setGroupSoulOpen] = useState(false);
    const [groupLocOpen, setGroupLocOpen] = useState(false);
    const [expandedThoughts, setExpandedThoughts] = useState({});
    const [openMenuMsgId, setOpenMenuMsgId] = useState('');
    const [editingMsgId, setEditingMsgId] = useState('');
    const [editDraft, setEditDraft] = useState('');
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [showScrollBottom, setShowScrollBottom] = useState(false);
    const [nowTick, setNowTick] = useState(Date.now());
    const feedRef = useRef(null);
    const scrollBudgetTimerRef = useRef(null);

    useEffect(() => () => {
        if (scrollBudgetTimerRef.current) clearTimeout(scrollBudgetTimerRef.current);
        if (typeof document !== 'undefined') document.body?.classList?.remove('gc-scroll-budget');
    }, []);

    useEffect(() => {
        if (!streamTelemetry?.active && !oobActivity?.active) return undefined;
        const t = setInterval(() => setNowTick(Date.now()), 500);
        return () => clearInterval(t);
    }, [streamTelemetry?.active, oobActivity?.active]);

    const displayName = isGroup ? group.name : (character?.name || 'Select Chat');
    const subLabel = isGroup
        ? `${participants.length} participants`
        : (thread?.title && thread.title !== displayName ? thread.title : (character?.subtitle || 'Active chat'));

    const matrixLinkText = useMemo(() => {
        const nameUpper = String(displayName || 'LINK').split(/\s+/)[0].toUpperCase().slice(0, 12);
        const totalTok = kvAudit?.totalTokens ? `${(kvAudit.totalTokens / 1000).toFixed(1)}K` : '';
        if (streamTelemetry?.active) {
            if (streamTelemetry.phase === 'prefill') {
                const elapsed = Math.max(0, nowTick - (streamTelemetry.startTime || nowTick));
                const est = Math.max(800, streamTelemetry.estPrefillMs || 4000);
                const pct = Math.min(99, Math.round((elapsed / est) * 100));
                return `MATRIX // LINK: ${nameUpper} • PREFILL ${pct}%${totalTok ? ` • ${totalTok}` : ''}`;
            }
            const tps = Number(streamTelemetry.liveTokPerSec || 0);
            return `MATRIX // LINK: ${nameUpper} • ${tps > 0 ? `${tps.toFixed(1)} T/S` : 'STREAMING'}${totalTok ? ` • ${totalTok}` : ''}`;
        }
        if (oobActivity?.active) {
            const label = String(oobActivity.label || oobActivity.kind || 'OOB').toUpperCase();
            return `MATRIX // OOB: ${label}${totalTok ? ` • ${totalTok}` : ''}`;
        }
        if (totalTok) {
            return `MATRIX // LINK: ${nameUpper} • ${totalTok}`;
        }
        return '';
    }, [displayName, kvAudit, streamTelemetry, oobActivity, nowTick]);

    const cacheVerdictRaw = String(streamTelemetry?.cacheVerdict || kvAudit?.cacheVerdict || '').toUpperCase();
    const cacheBadge = cacheVerdictRaw === 'HIT'
        ? { label: 'CACHE', cls: 'hit' }
        : ((cacheVerdictRaw === 'BUST' || cacheVerdictRaw === 'COLD')
            ? { label: 'RECACHING', cls: 'cold' }
            : null);

    const charThreadCount = useMemo(
        () => (character ? threads.filter((t) => t.characterId === character.id).length : 0),
        [threads, character],
    );

    const copyText = async (txt) => {
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(String(txt || ''));
                onToast?.('Copied message!');
                return;
            }
        } catch { /* fallback */ }
        onToast?.('Clipboard unavailable.');
    };

    const slotted = settings.slottedCartridges || {};
    const showMeow = Boolean(slotted.meow && settings.enableMeowEngine !== false);
    const showMood = Boolean(slotted.soul_os !== false && settings.moodBadgeEnabled !== false);
    const showSoulGem = Boolean(slotted.soul_os !== false);

    const activeMoodLabel = useMemo(() => {
        const lastMoodMsg = [...messages].reverse().find((m) => m?.mood);
        const overrideTs = Number(character?.moodUpdatedAt) || 0;
        const msgTs = Number(lastMoodMsg?.timestamp) || 0;
        if (character?.mood && overrideTs > msgTs) return character.mood;
        if (lastMoodMsg?.mood) return lastMoodMsg.mood;
        return character?.mood || 'CALM';
    }, [messages, character]);
    const moodMeta = getMoodMeta(activeMoodLabel);

    const backdropUrl = isGroup
        ? (participants[0]?.avatarDataUrl || '')
        : (character?.avatarDataUrl || '');

    useEffect(() => {
        if (feedRef.current) {
            feedRef.current.scrollTop = feedRef.current.scrollHeight;
        }
    }, [messages.length, streamingText]);

    const mentionSuggestions = useMemo(() => {
        if (!isGroup) return [];
        const match = input.match(/@([a-zA-Z0-9_]*)$/);
        if (!match) return [];
        const q = match[1].toLowerCase();
        return participants.filter((p) => !q || String(p.name || '').toLowerCase().includes(q));
    }, [isGroup, input, participants]);

    const handleSend = async (overrideText = null) => {
        const text = String(overrideText ?? input).trim();
        if (!text || isStreaming) return;
        if (!isGroup && character && host?.capabilities?.hasLaylaRuntime && typeof onBeforeSendMessage === 'function') {
            const proceed = await onBeforeSendMessage(character, text, () => setInput(''));
            if (proceed === false) return;
        }
        setInput('');
        if (isGroup) {
            await host.sendGroupMessage?.(group.id, text);
        } else if (character) {
            await host.sendMessage?.({ characterId: character.id, threadId: thread?.id, text });
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleToggleTts = () => {
        if (isSpeaking) {
            host.stopSpeech?.();
            setIsSpeaking(false);
            return;
        }
        const lastBot = [...messages].reverse().find((m) => m.role === 'assistant' && m.content);
        if (lastBot) {
            setIsSpeaking(true);
            Promise.resolve(host.speakMessage?.(lastBot)).finally(() => setIsSpeaking(false));
        }
    };

    const isGroupPaused = Boolean(groupActivity?.paused || settings.groupChatPause);
    const activeTypingList = Array.isArray(groupActivity?.typing) ? groupActivity.typing : [];
    const typingLabel = formatTypingLabel(activeTypingList);
    const groupQueueCount = Number(groupActivity?.queueCount || 0);
    const groupIsSpooling = Boolean(groupActivity?.spooling);

    const participantByName = useMemo(() => {
        const map = new Map();
        for (const p of participants) {
            if (p?.name) map.set(p.name.toLowerCase(), p);
        }
        return map;
    }, [participants]);

    return (
        <div className="gc-chat-wrap">
            {backdropUrl && (
                <div
                    className="gc-chat-backdrop"
                    style={{
                        backgroundImage: `url(${backdropUrl})`,
                        opacity: settings.cinematicChatBg === false ? 0.1 : (Number(settings.backdropOpacity) || 0.28),
                    }}
                />
            )}
            <div className="gc-chat-vignette" />

            {/* Exact GachaSwipe 2-row interlocking frosted glass header */}
            <div className="gc-chat-hud">
                <div className="gc-hud-left">
                    {onBack && (
                        <button type="button" className="gc-row-icon-btn" onClick={onBack} title="Back to Messages" style={{ borderColor: 'transparent', color: 'var(--gc-primary)' }}>
                            <BackIcon size={18} />
                        </button>
                    )}
                    <div
                        className="gc-avatar-ring"
                        style={{ width: 38, height: 38, '--ring-color': character?.soulColor || 'var(--gc-primary)', cursor: 'pointer' }}
                        onClick={() => !isGroup && character && onOpenProfile?.(character)}
                    >
                        {backdropUrl ? <img src={backdropUrl} alt={displayName} /> : (displayName || '?')[0].toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--gc-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {displayName}
                        </div>
                        <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', opacity: 0.78, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {subLabel}
                        </div>
                    </div>
                </div>

                <div className="gc-hud-right">
                    {/* Top pill row: LIVE/PAUSED (group) + LOCATION ▾ + SYS_CTRL ▾ */}
                    <div className="gc-hud-row-top" style={{ position: 'relative' }}>
                        {isGroup && (
                            <button
                                type="button"
                                className={`gc-hud-pill ${isGroupPaused ? 'paused' : 'live'}`}
                                title={isGroupPaused ? 'Resume group banter' : 'Pause group banter'}
                                onClick={() => host.groupControl?.(group.id, isGroupPaused ? 'resume' : 'pause')}
                            >
                                {isGroupPaused ? '⏸ PAUSED' : '▶ LIVE'}
                            </button>
                        )}
                        {showMeow && (
                            <button
                                type="button"
                                className="gc-hud-pill meow"
                                onClick={() => {
                                    if (isGroup) setGroupLocOpen((v) => !v);
                                    else onOpenMeow?.(character);
                                }}
                            >
                                <LocationPinIcon size={10} /> {isGroup ? 'LOCATIONS ▾' : 'LOCATION ▾'}
                            </button>
                        )}
                        {!isGroup && character && (() => {
                            const activeNpcsNow = resolveActiveSceneNpcs(character, character.lorebook || [], [], Date.now());
                            const coStar = activeNpcsNow[0];
                            if (!coStar) return null;
                            return (
                                <button
                                    type="button"
                                    className="gc-hud-pill"
                                    title={`${coStar.name} is in-scene for 2-character photos (tap to manage / dismiss)`}
                                    style={{ borderColor: 'rgba(0,229,255,0.55)', color: '#00E5FF', background: 'rgba(0,229,255,0.12)' }}
                                    onClick={() => onOpenMeow?.(character)}
                                >
                                    👥 +{coStar.name}
                                </button>
                            );
                        })()}
                        <button type="button" className="gc-hud-pill" onClick={() => setSysMenuOpen((v) => !v)}>
                            SYS_CTRL ▾
                        </button>

                        {groupLocOpen && isGroup && (
                            <div className="gc-dropdown-menu" style={{ right: 70 }}>
                                <div className="gc-micro-label" style={{ padding: '2px 4px' }}>&gt; GROUP_LOCATIONS</div>
                                {participants.map((p) => {
                                    const d = computeMeowDiagnostic(p);
                                    return (
                                        <button key={p.id} type="button" className="gc-dropdown-item" onClick={() => { setGroupLocOpen(false); onOpenMeow?.(p); }}>
                                            <LocationPinIcon size={11} />
                                            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {p.name}: {d.deviationDetected ? d.liveLocation?.place : (d.scheduledPlace || 'On schedule')}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {sysMenuOpen && (
                            <div className="gc-dropdown-menu">
                                <div className="gc-micro-label" style={{ padding: '2px 4px' }}>&gt; SYS_CTRL</div>
                                {!isGroup && (
                                    <>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); host.regenerate?.(thread?.id); }}>Regenerate Reply</button>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); host.continueReply?.(thread?.id); }}>Continue Reply</button>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); host.requestPhoto?.(character?.id, thread?.id); }}>
                                            <ImageIcon size={11} /> Request Photo
                                        </button>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); onOpenThreads?.(); }}>
                                            <ThreadsIcon size={11} /> Threads &amp; Branches ({charThreadCount})
                                        </button>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); onOpenArchive?.(); }}>ChatCtrl Archives</button>
                                        {host?.capabilities?.hasLaylaRuntime && (
                                            <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); onOpenSyncCard?.(character); }}>
                                                <LinkIcon size={11} /> Sync Layla Card{resolveLaylaCharacterId(character) ? ' · Linked' : ''}
                                            </button>
                                        )}
                                    </>
                                )}
                                {isGroup && (
                                    <>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); host.groupControl?.(group.id, isGroupPaused ? 'resume' : 'pause'); }}>
                                            {isGroupPaused ? '▶ Resume Group Banter' : '⏸ Pause Group Banter'}
                                        </button>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); host.groupControl?.(group.id, 'chaos'); }}>Incite Chaos Event</button>
                                        <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); host.groupControl?.(group.id, 'step'); }}>Trigger Next Batch</button>
                                    </>
                                )}
                                <button type="button" className="gc-dropdown-item" onClick={() => { setSysMenuOpen(false); onOpenSettings?.(); }}>Open Settings</button>
                                <button type="button" className="gc-dropdown-item danger" onClick={() => { setSysMenuOpen(false); host.clearChat?.(isGroup ? group.id : thread?.id, isGroup); }}>Clear Messages</button>
                            </div>
                        )}
                    </div>

                    {/* Bottom HUD row: MOOD pill + Soul Gem button + Profile button */}
                    <div className="gc-hud-row-bottom" style={{ position: 'relative' }}>
                        {showMood && (
                            <button
                                type="button"
                                className="gc-hud-pill mood"
                                style={{ '--mood-color': moodMeta.color }}
                                title="Open Neural Mood Sync (display only)"
                                onClick={() => onOpenMood?.(activeMoodLabel)}
                            >
                                MOOD: {moodMeta.label}
                            </button>
                        )}

                        {showSoulGem && (
                            <button
                                type="button"
                                className="gc-hud-gem-btn"
                                style={{ '--gem-color': character?.soulColor || 'var(--gc-primary)' }}
                                title="Open Soul Gem Constellation"
                                onClick={() => {
                                    if (isGroup) setGroupSoulOpen((v) => !v);
                                    else onOpenSoul?.(character?.id);
                                }}
                            >
                                <SoulGemIcon size={14} color={character?.soulColor || 'var(--gc-primary)'} accent={character?.soulAccent || 'var(--gc-secondary)'} />
                            </button>
                        )}
                        {groupSoulOpen && isGroup && (
                            <div className="gc-dropdown-menu" style={{ right: 20, minWidth: 160 }}>
                                <div className="gc-micro-label" style={{ padding: '2px 4px' }}>&gt; SOUL_GEM</div>
                                {participants.map((p) => (
                                    <button key={p.id} type="button" className="gc-dropdown-item" onClick={() => { setGroupSoulOpen(false); onOpenSoul?.(p.id); }}>
                                        <SoulGemIcon size={12} color={p.soulColor || 'var(--gc-primary)'} /> {p.name}
                                    </button>
                                ))}
                            </div>
                        )}

                        <button
                            type="button"
                            className="gc-hud-pill"
                            title="Character Profile"
                            onClick={() => {
                                const target = isGroup ? participants[0] : character;
                                if (target) onOpenProfile?.(target);
                            }}
                        >
                            <ProfileUserIcon size={12} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Message Feed */}
            <div
                ref={feedRef}
                className="gc-messages gc-scroll"
                onScroll={(e) => {
                    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
                    setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 80);
                    if (typeof document !== 'undefined' && document.body?.classList) {
                        document.body.classList.add('gc-scroll-budget');
                        if (scrollBudgetTimerRef.current) clearTimeout(scrollBudgetTimerRef.current);
                        scrollBudgetTimerRef.current = setTimeout(() => {
                            scrollBudgetTimerRef.current = null;
                            document.body?.classList?.remove('gc-scroll-budget');
                        }, 250);
                    }
                }}
            >
                {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    const isThoughtOpen = Boolean(expandedThoughts[msg.id]);
                    const speakerParticipant = (!isUser && isGroup && msg.speakerName)
                        ? participantByName.get(String(msg.speakerName).toLowerCase())
                        : null;
                    const replyParts = (!isUser && isGroup) ? parseLeadingReplyQuote(msg) : { quote: null, body: msg.content };
                    // ✨ MACRO DISPLAY LAW: {{char}}/{{user}} always render as real names —
                    // covers legacy threads whose stored greeting still carries raw macros.
                    const macroCtx = {
                        charName: (isUser ? (character?.name || group?.name || '') : (msg.speakerName || character?.name || group?.name || '')) || 'Companion',
                        userName: settings?.userName || 'Master',
                    };
                    const displayBody = isUser
                        ? expandCharacterMacros(msg.content, macroCtx)
                        : expandCharacterMacros(replyParts.body, macroCtx);
                    return (
                        <div key={msg.id} className={`gc-msg-row ${isUser ? 'user' : 'assistant'}`}>
                            {!isUser && isGroup && msg.speakerName && (
                                <div className="gc-mono" style={{ fontSize: 9.5, fontWeight: 800, color: speakerParticipant?.soulColor || 'var(--gc-primary)', marginBottom: 3 }}>
                                    {msg.speakerName}
                                </div>
                            )}

                            {!isUser && isGroup && replyParts.quote && (
                                <div className="gc-reply-quote gc-mono">
                                    <span className="gc-reply-quote-author">↳ {replyParts.quote.target}</span>
                                    {replyParts.quote.quote && <span className="gc-reply-quote-text">“{replyParts.quote.quote}”</span>}
                                </div>
                            )}

                            {displayBody && (
                                <div className={`gc-msg-bubble-wrap ${isUser ? 'user' : 'assistant'}`}>
                                    {editingMsgId === msg.id ? (
                                        <div className={`gc-bubble ${isUser ? 'user' : 'assistant'}`} style={{ width: '100%', maxWidth: 420 }}>
                                            <textarea
                                                className="gc-textarea"
                                                rows={4}
                                                value={editDraft}
                                                onChange={(e) => setEditDraft(e.target.value)}
                                                autoFocus
                                            />
                                            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                                                <button
                                                    type="button"
                                                    className="gc-btn"
                                                    onClick={() => {
                                                        host.editMessage?.(thread?.id, msg.id, editDraft);
                                                        setEditingMsgId('');
                                                        setEditDraft('');
                                                    }}
                                                >
                                                    SAVE
                                                </button>
                                                <button type="button" className="gc-btn gc-btn-ghost" onClick={() => setEditingMsgId('')}>
                                                    CANCEL
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className={`gc-bubble ${isUser ? 'user' : 'assistant'}`}>
                                            {!isUser && <span className="gc-bubble-lead">&gt;</span>}
                                            {renderFormattedText(displayBody)}
                                        </div>
                                    )}

                                    {!isGroup && editingMsgId !== msg.id && (
                                        <div className="gc-msg-menu-anchor">
                                            <button
                                                type="button"
                                                className={`gc-msg-menu-btn ${openMenuMsgId === msg.id ? 'open' : ''}`}
                                                title="Message controls"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setOpenMenuMsgId((cur) => (cur === msg.id ? '' : msg.id));
                                                }}
                                            >
                                                <HamburgerIcon size={12} />
                                            </button>
                                            {openMenuMsgId === msg.id && (
                                                <div className={`gc-msg-popover ${isUser ? 'left' : 'right'}`} onClick={(e) => e.stopPropagation()}>
                                                    <button type="button" className="gc-dropdown-item" onClick={() => { setOpenMenuMsgId(''); setEditingMsgId(msg.id); setEditDraft(msg.content || ''); }}>
                                                        <EditIcon size={11} /> Edit
                                                    </button>
                                                    {!isUser && (
                                                        <button type="button" className="gc-dropdown-item" onClick={() => { setOpenMenuMsgId(''); host.regenerate?.(thread?.id, msg.id); }}>
                                                            <RefreshIcon size={11} /> Regenerate
                                                        </button>
                                                    )}
                                                    {!isUser && messages[messages.length - 1]?.id === msg.id && (
                                                        <button type="button" className="gc-dropdown-item" onClick={() => { setOpenMenuMsgId(''); host.continueReply?.(thread?.id); }}>
                                                            → Continue
                                                        </button>
                                                    )}
                                                    <button type="button" className="gc-dropdown-item" onClick={() => { setOpenMenuMsgId(''); copyText(msg.content); }}>
                                                        <CopyIcon size={11} /> Copy
                                                    </button>
                                                    {!isUser && slotted.purr !== false && (
                                                        <button type="button" className="gc-dropdown-item" onClick={() => { setOpenMenuMsgId(''); host.speakMessage?.(msg); }}>
                                                            <SpeakerIcon size={11} /> Speak
                                                        </button>
                                                    )}
                                                    <button type="button" className="gc-dropdown-item danger" onClick={() => { setOpenMenuMsgId(''); host.deleteMessage?.(thread?.id, msg.id); }}>
                                                        <TrashIcon size={11} /> Delete
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Deferred photo consent card */}
                            {(msg.photoStatus === 'pending' && !msg.photoProgress?.directing) && (
                                <div className="gc-card" style={{ marginTop: 6, marginBottom: 0, maxWidth: 300, borderColor: 'var(--gc-secondary)' }}>
                                    <div className="gc-mono" style={{ fontSize: 10.5, color: 'var(--gc-secondary)', fontWeight: 800, marginBottom: 6 }}>
                                        {msg.speakerName || character?.name || 'Character'} wants to send an image...
                                    </div>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <button type="button" className="gc-btn" onClick={() => host.acceptPhoto?.(thread?.id, msg.id, isGroup ? group.id : undefined)}>ACCEPT</button>
                                        <button type="button" className="gc-btn gc-btn-ghost" onClick={() => host.dismissPhoto?.(thread?.id, msg.id, isGroup ? group.id : undefined)}>SKIP</button>
                                    </div>
                                </div>
                            )}

                            {(msg.photoStatus === 'generating' || msg.photoProgress?.directing) && (() => {
                                const pp = msg.photoProgress || {};
                                const pct = Math.max(0, Math.min(100, Number(pp.percent) || 0));
                                const step = Number(pp.step) || 0;
                                const totalSteps = Number(pp.totalSteps) || 0;
                                const statusText = pp.directing
                                    ? 'OOB DIRECTOR COMPOSING SCENE...'
                                    : (pp.status || 'SYNTHESIZING IMAGE...');
                                return (
                                    <div className="gc-photo-progress-card">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                            <span className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {statusText}
                                            </span>
                                            <span className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-secondary)', flexShrink: 0 }}>
                                                {totalSteps > 0 ? `STEP ${step}/${totalSteps} · ${pct}%` : (pct > 0 ? `${pct}%` : '...')}
                                            </span>
                                        </div>
                                        <div className="gc-progress-bar">
                                            <div
                                                className={`gc-progress-fill ${pct === 0 ? 'indeterminate' : ''}`}
                                                style={{ width: pct > 0 ? `${pct}%` : '40%' }}
                                            />
                                        </div>
                                    </div>
                                );
                            })()}

                            {msg.photoStatus === 'error' && (
                                <div className="gc-card" style={{ marginTop: 6, marginBottom: 0, maxWidth: 300, borderColor: 'rgba(255,85,119,0.5)' }}>
                                    <div className="gc-mono" style={{ fontSize: 10, color: '#FF7799', marginBottom: 6 }}>
                                        IMAGE ERROR: {msg.photoProgress?.error || 'Generation failed'}
                                    </div>
                                    <button type="button" className="gc-btn" onClick={() => host.rerollPhoto?.(thread?.id, msg.id, isGroup ? group.id : undefined)}>
                                        <RefreshIcon size={11} /> RETRY
                                    </button>
                                </div>
                            )}

                            {msg.imageDataUrl && (
                                <div className="gc-photo-frame">
                                    <img src={msg.imageDataUrl} alt="Generated scene" onClick={() => onOpenLightbox?.(msg.imageDataUrl, msg.generatedImagePrompt)} />
                                    <button type="button" className="gc-photo-reroll" title="Regenerate Photo" onClick={() => host.rerollPhoto?.(thread?.id, msg.id, isGroup ? group.id : undefined)}>
                                        <RefreshIcon size={13} />
                                    </button>
                                </div>
                            )}

                            {/* Persistent GachaSwipe Chips (NO POSE chip!) */}
                            {!isUser && (
                                <div className="gc-chips">
                                    {msg.generatedImagePrompt && (
                                        <button type="button" className="gc-chip" onClick={() => onShowPopup?.('IMAGE_PROMPT // FINAL', msg.generatedImagePrompt)}>
                                            <ImageIcon size={10} /> IMAGE
                                        </button>
                                    )}
                                    {Array.isArray(msg.oobTrace) && msg.oobTrace.length > 0 && (
                                        <button type="button" className="gc-chip oob" onClick={() => onOpenOobTrace?.(msg.oobTrace)}>
                                            <OobSignalIcon size={10} /> OOB
                                        </button>
                                    )}
                                    {Array.isArray(msg.injectedMemories) && msg.injectedMemories.length > 0 && (
                                        <button type="button" className="gc-chip mem-recalled" onClick={() => onShowPopup?.('MEMORY RECALLED', msg.injectedMemories.map((m) => `• ${m}`).join('\n\n'))}>
                                            <MemoryIcon size={10} /> MEMORY RECALLED
                                        </button>
                                    )}
                                    {msg.memoryLogged && (
                                        <button type="button" className="gc-chip mem-logged" onClick={() => onShowPopup?.('MEMORY LOGGED', msg.memoryLogged)}>
                                            <MemoryIcon size={10} /> MEMORY LOGGED
                                        </button>
                                    )}
                                    {msg.soulUpdate && (
                                        <button type="button" className="gc-chip soul" onClick={() => onShowPopup?.('SOUL // GROWTH & LEDGER UPDATE', formatSoulUpdateBody(msg.soulUpdate))}>
                                            <SoulGemIcon size={10} color="#39FF14" accent="#FFD54F" /> SOUL
                                        </button>
                                    )}
                                    {settings.showThoughtChips !== false && msg.reasoning && (
                                        <button type="button" className="gc-chip thought" onClick={() => setExpandedThoughts((p) => ({ ...p, [msg.id]: !p[msg.id] }))}>
                                            <ThoughtIcon size={10} /> {isThoughtOpen ? 'HIDE THOUGHT' : 'THOUGHT'}
                                        </button>
                                    )}
                                </div>
                            )}

                            {isThoughtOpen && msg.reasoning && (
                                <div className="gc-card gc-mono" style={{ marginTop: 4, marginBottom: 0, fontSize: 10, color: '#FFE599', borderColor: 'rgba(255,213,79,0.4)', whiteSpace: 'pre-wrap' }}>
                                    {msg.reasoning}
                                </div>
                            )}

                            <div className="gc-msg-ts">[{formatTime(msg.timestamp)}]</div>
                        </div>
                    );
                })}

                {isStreaming && !isGroup && (
                    <div className="gc-msg-row assistant">
                        <div className="gc-bubble assistant">
                            <span className="gc-bubble-lead">&gt;</span>
                            {streamingText ? renderFormattedText(expandCharacterMacros(streamingText, { charName: character?.name || group?.name || 'Companion', userName: settings?.userName || 'Master' })) : <span style={{ color: 'var(--gc-text-dim)' }}>...</span>}
                        </div>
                    </div>
                )}
            </div>

            {/* Floating Scroll-to-Bottom Pill */}
            {showScrollBottom && (
                <button
                    type="button"
                    className="gc-scroll-bottom-btn"
                    title="Jump to latest"
                    aria-label="Scroll to bottom"
                    onClick={() => {
                        if (feedRef.current) {
                            feedRef.current.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
                        }
                    }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <polyline points="19 12 12 19 5 12" />
                    </svg>
                </button>
            )}

            {/* Bottom Floating Rounded-Top Glass Composer */}
            <div className="gc-composer-area">
                {matrixLinkText && (
                    <div className={`gc-matrix-link gc-mono ${streamTelemetry?.active ? 'active' : ''} ${oobActivity?.active ? 'oob' : ''}`}>
                        <span className="gc-matrix-link-main">
                            <span className="gc-matrix-dot" aria-hidden="true" />
                            <span>[ {matrixLinkText} ]</span>
                        </span>
                        {cacheBadge && (
                            <span className={`gc-matrix-link-badge ${cacheBadge.cls}`}>{cacheBadge.label}</span>
                        )}
                    </div>
                )}
                {isGroup && (activeTypingList.length > 0 || groupIsSpooling || groupQueueCount > 0) && (
                    <div className="gc-typing-bar gc-mono">
                        <div className="gc-typing-left">
                            {(activeTypingList.length > 0 || groupIsSpooling) && (
                                <span className="gc-typing-dots" aria-hidden="true">
                                    <span /><span /><span />
                                </span>
                            )}
                            <span>{typingLabel || (groupIsSpooling ? 'composing banter...' : `${groupQueueCount} queued`)}</span>
                        </div>
                        <span className="gc-typing-meta">
                            {groupIsSpooling ? 'SPOOLING' : (isGroupPaused ? 'PAUSED' : (groupQueueCount > 0 ? `Q:${groupQueueCount}` : ''))}
                        </span>
                    </div>
                )}
                {mentionSuggestions.length > 0 && (
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', paddingBottom: 6 }}>
                        {mentionSuggestions.map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                className="gc-btn"
                                style={{ padding: '3px 8px', fontSize: 10 }}
                                onClick={() => setInput((prev) => prev.replace(/@[a-zA-Z0-9_]*$/, `@${p.name} `))}
                            >
                                @{p.name}
                            </button>
                        ))}
                    </div>
                )}

                {settings.quickRepliesEnabled && Array.isArray(settings.quickReplies) && settings.quickReplies.length > 0 && (
                    <div className="gc-quick-replies">
                        {settings.quickReplies.map((qr, i) => (
                            <button key={i} type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 10, padding: '4px 9px', borderRadius: 999 }} onClick={() => handleSend(qr)}>
                                {qr}
                            </button>
                        ))}
                    </div>
                )}

                {engineError && (
                    <div className="gc-engine-error-banner gc-mono">
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 800, color: '#FF6B8A' }}>[LLM ENGINE ERROR]</div>
                            <div style={{ fontSize: 9.5, opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {engineError.hint || engineError.message}
                            </div>
                        </div>
                        <button
                            type="button"
                            className="gc-btn gc-btn-danger"
                            style={{ fontSize: 9.5, padding: '4px 8px', flexShrink: 0 }}
                            onClick={() => {
                                host.resetEngineError?.();
                                onOpenSettings?.();
                            }}
                        >
                            RESET ENGINE
                        </button>
                    </div>
                )}

                <div className="gc-composer">
                    {slotted.purr !== false && (
                        <button type="button" className={`gc-composer-icon ${isSpeaking ? 'active' : ''}`} title="Speak last reply" onClick={handleToggleTts}>
                            <SpeakerIcon size={15} muted={!isSpeaking} />
                        </button>
                    )}
                    <textarea
                        rows={1}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={isGroup ? 'transmit_message... (@mention)' : 'transmit_message...'}
                    />
                    {isStreaming ? (
                        <button type="button" className="gc-composer-icon active" title="Stop" onClick={() => host.stopStream?.()}>
                            <StopIcon size={13} />
                        </button>
                    ) : (
                        <button type="button" className="gc-composer-icon" title="Send" onClick={() => handleSend()} disabled={!input.trim()}>
                            <SendIcon size={14} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
