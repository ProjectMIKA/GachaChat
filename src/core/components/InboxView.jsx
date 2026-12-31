// ✨ GACHACHAT > MESSAGES INBOX — Exact GachaSwipe fidelity (zero gamification) ✨
import React, { useMemo, useRef, useState } from 'react';
import {
    GearIcon,
    GroupIcon,
    ImageIcon,
    InfoIcon,
    LockIcon,
    PlusIcon,
    StarIcon,
    TheaterIcon,
    TrashIcon,
    UploadIcon,
} from './Icons.jsx';
import { expandCharacterMacros, isProtectedCharacter } from '../engines/characterSafety.js';
import DeleteConfirmModal from './DeleteConfirmModal.jsx';

function formatShortTime(ts) {
    if (!ts) return '';
    try {
        return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch {
        return '';
    }
}

export default function InboxView({
    characters = [],
    groups = [],
    threads = [],
    activeId = '',
    activeIsGroup = false,
    settings = {},
    host,
    onSelectChat,
    onOpenSettings,
    onOpenProfile,
    onOpenGroupCreator,
    onOpenLaylaRoster,
    onOpenLightbox,
    onImportComplete,
    onToast,
}) {
    const [tab, setTab] = useState('characters');
    const [filterFav, setFilterFav] = useState(false);
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'soul' | 'room', id, name }
    const fileRef = useRef(null);

    const lastMsgByChar = useMemo(() => {
        const map = {};
        for (const t of threads) {
            const cid = t.characterId;
            if (!cid) continue;
            const prev = map[cid];
            if (!prev || (t.updatedAt || 0) > (prev.updatedAt || 0)) {
                const msgs = Array.isArray(t.messages) ? t.messages : [];
                map[cid] = {
                    updatedAt: t.updatedAt || 0,
                    last: msgs[msgs.length - 1] || null,
                };
            }
        }
        return map;
    }, [threads]);

    const galleryPhotos = useMemo(() => {
        const out = [];
        for (const t of threads) {
            const char = characters.find((c) => c.id === t.characterId);
            for (const m of Array.isArray(t.messages) ? t.messages : []) {
                if (m.imageDataUrl) {
                    out.push({
                        id: m.id,
                        url: m.imageDataUrl,
                        charName: m.speakerName || char?.name || 'Photo',
                        prompt: m.generatedImagePrompt || '',
                        ts: m.timestamp || 0,
                    });
                }
            }
        }
        for (const g of groups) {
            for (const m of Array.isArray(g.messages) ? g.messages : []) {
                if (m.imageDataUrl) {
                    out.push({
                        id: m.id,
                        url: m.imageDataUrl,
                        charName: m.speakerName || g.name || 'Group',
                        prompt: m.generatedImagePrompt || '',
                        ts: m.timestamp || 0,
                    });
                }
            }
        }
        return out.sort((a, b) => b.ts - a.ts);
    }, [threads, groups, characters]);

    const favCount = useMemo(
        () => characters.filter((c) => c.favorite).length + groups.filter((g) => g.favorite).length,
        [characters, groups],
    );

    const visibleChars = useMemo(
        () => characters.filter((c) => (!filterFav ? true : Boolean(c.favorite))),
        [characters, filterFav],
    );

    const visibleGroups = useMemo(
        () => groups.filter((g) => (!filterFav ? true : Boolean(g.favorite))),
        [groups, filterFav],
    );

    const handleCardFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const bytes = new Uint8Array(await file.arrayBuffer());
        const imported = await host.importCharacterCard?.({ bytes, fileName: file.name });
        e.target.value = '';
        setShowAddMenu(false);
        if (imported) onImportComplete?.(imported);
    };

    const handleQuickCreate = async () => {
        setShowAddMenu(false);
        const created = await host.createCharacter?.({
            name: 'New Companion',
            subtitle: 'Custom character',
            first_mes: '*waves softly* Hey there! Ready to hang out?',
        });
        if (created?.id) onOpenProfile?.(created);
    };

    return (
        <div className="gc-pane-inbox">
            {/* Header matching GachaSwipe > MESSAGES + > INBOX_CTRL */}
            <div className="gc-inbox-header">
                <h1 className="gc-inbox-title">&gt; MESSAGES</h1>
                <div className="gc-inbox-ctrl-wrap">
                    <span className="gc-micro-label">&gt; INBOX_CTRL</span>
                    <div className="gc-inbox-ctrl" style={{ position: 'relative' }}>
                        <button type="button" className="gc-hud-pill" onClick={() => setShowAddMenu((v) => !v)} title="Import or create character">
                            <PlusIcon size={11} /> IMPORT
                        </button>
                        {tab === 'groups' && (
                            <button
                                type="button"
                                className="gc-hud-pill"
                                onClick={() => {
                                    if (characters.length < 2) {
                                        onToast?.('Import a 2nd character first to start a group chat.');
                                        return;
                                    }
                                    onOpenGroupCreator?.();
                                }}
                                title={characters.length < 2 ? 'Need 2+ characters to create a group' : 'Create group chat'}
                                style={characters.length < 2 ? { opacity: 0.45 } : undefined}
                            >
                                <GroupIcon size={11} /> GROUP
                            </button>
                        )}
                        {host.capabilities?.hasTheaterPanel && (
                            <button type="button" className="gc-hud-pill" onClick={() => host.openTheater?.()} title="Open Full Theater">
                                <TheaterIcon size={12} />
                            </button>
                        )}
                        <button type="button" className="gc-hud-pill" onClick={onOpenSettings} title="Settings">
                            <GearIcon size={12} />
                        </button>

                        {showAddMenu && (
                            <div className="gc-dropdown-menu" style={{ top: 'calc(100% + 6px)', right: 0 }}>
                                <button type="button" className="gc-dropdown-item" onClick={() => fileRef.current?.click()}>
                                    <UploadIcon size={12} /> SillyTavern PNG / JSON
                                </button>
                                <button type="button" className="gc-dropdown-item" onClick={handleQuickCreate}>
                                    <PlusIcon size={12} /> Create Blank Character
                                </button>
                                {host.capabilities?.hasLaylaRuntime && (
                                    <button type="button" className="gc-dropdown-item" onClick={() => { setShowAddMenu(false); onOpenLaylaRoster?.(); }}>
                                        <GroupIcon size={12} /> Import from Layla Roster
                                    </button>
                                )}
                            </div>
                        )}
                        <input ref={fileRef} type="file" accept=".png,.json" style={{ display: 'none' }} onChange={handleCardFile} />
                    </div>
                </div>
            </div>

            {/* Tabs: Characters | Groups | Gallery (NO Pending, NO Blocked) */}
            <div className="gc-inbox-tabs">
                <button type="button" className={`gc-tab-pill ${tab === 'characters' ? 'active' : ''}`} onClick={() => setTab('characters')}>
                    Characters
                </button>
                <button type="button" className={`gc-tab-pill ${tab === 'groups' ? 'active' : ''}`} onClick={() => setTab('groups')}>
                    Groups
                </button>
                <button type="button" className={`gc-tab-pill ${tab === 'gallery' ? 'active' : ''}`} onClick={() => setTab('gallery')}>
                    Gallery
                </button>
            </div>

            {tab !== 'gallery' && (
                <div className="gc-filter-strip">
                    <button type="button" className={`gc-filter-btn ${!filterFav ? 'active' : ''}`} onClick={() => setFilterFav(false)}>
                        All Characters
                    </button>
                    <button type="button" className={`gc-filter-btn fav ${filterFav ? 'active' : ''}`} onClick={() => setFilterFav(true)}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <StarIcon size={10} filled /> Favorites [{favCount}]
                        </span>
                    </button>
                </div>
            )}

            {/* List content */}
            <div className="gc-scroll" style={{ flex: 1, minHeight: 0 }}>
                {tab === 'characters' && (
                    visibleChars.length === 0 ? (
                        <div style={{ padding: 22, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                            <div className="gc-mono" style={{ fontSize: 12, color: 'var(--gc-text-dim)' }}>
                                {filterFav ? 'No favorites pinned yet.' : 'No characters loaded yet.'}
                            </div>
                            {!filterFav && (
                                <>
                                    <button type="button" className="gc-btn" onClick={() => fileRef.current?.click()}>
                                        <UploadIcon size={12} /> IMPORT SILLYTAVERN CARD
                                    </button>
                                    <button type="button" className="gc-btn gc-btn-secondary" onClick={handleQuickCreate}>
                                        <PlusIcon size={12} /> CREATE CHARACTER
                                    </button>
                                    {host.capabilities?.hasLaylaRuntime && (
                                        <button type="button" className="gc-btn gc-btn-ghost" onClick={() => onOpenLaylaRoster?.()}>
                                            IMPORT FROM LAYLA ROSTER
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    ) : visibleChars.map((c) => {
                        const info = lastMsgByChar[c.id];
                        const last = info?.last;
                        const previewRaw = last?.content || c.first_mes || c.subtitle || 'Tap to start chatting...';
                        const preview = last?.imageDataUrl
                            ? 'Sent a photo'
                            : expandCharacterMacros(previewRaw, { charName: c.name, userName: settings?.userName || 'Master' });
                        const isActive = !activeIsGroup && activeId === c.id;
                        const hasClineLink = Boolean(host?.capabilities?.hasMikaSoulMount);
                        const isProtected = isProtectedCharacter(c, settings, { hasClineLink });
                        return (
                            <div
                                key={c.id}
                                className={`gc-roster-row ${c.favorite ? 'favorite' : ''} ${isActive ? 'active' : ''}`}
                                onClick={() => onSelectChat?.(c.id, false)}
                            >
                                <div className="gc-avatar-ring" style={{ '--ring-color': c.soulColor || 'var(--gc-primary)' }}>
                                    {c.avatarDataUrl ? <img src={c.avatarDataUrl} alt={c.name} /> : (c.name || '?')[0].toUpperCase()}
                                    {c.unread && <span className="gc-unread-dot" />}
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                                        <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--gc-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                            {c.name}
                                            {isProtected && (
                                                <span className="gc-mono" style={{ fontSize: 8, fontWeight: 800, padding: '1px 5px', borderRadius: 4, border: '1px solid var(--gc-secondary)', color: 'var(--gc-secondary)', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                                                    <LockIcon size={8} /> CLINE
                                                </span>
                                            )}
                                        </span>
                                        <span className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', flexShrink: 0 }}>
                                            {formatShortTime(info?.updatedAt || c.updatedAt)}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: 'var(--gc-text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                                        {last?.imageDataUrl && <ImageIcon size={11} />}
                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{String(preview).replace(/\s+/g, ' ').slice(0, 64)}</span>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                                    <span className="gc-micro-label" style={{ fontSize: 7.5 }}>&gt; CHAT_CTRL</span>
                                    <div className="gc-row-ctrl">
                                        <button type="button" className="gc-row-icon-btn" title="Profile" onClick={() => onOpenProfile?.(c)}>
                                            <InfoIcon size={12} />
                                        </button>
                                        <button type="button" className={`gc-row-icon-btn ${c.favorite ? 'fav-on' : ''}`} title="Favorite" onClick={() => host.toggleFavorite?.(c.id, false)}>
                                            <StarIcon size={12} filled={c.favorite} />
                                        </button>
                                        {!isProtected && (
                                            <button type="button" className="gc-row-icon-btn danger" title="Delete" onClick={() => setDeleteTarget({ kind: 'soul', id: c.id, name: c.name || 'Unnamed' })}>
                                                <TrashIcon size={12} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}

                {tab === 'groups' && (
                    visibleGroups.length === 0 ? (
                        <div style={{ padding: 22, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                            <div className="gc-mono" style={{ fontSize: 12, color: 'var(--gc-text-dim)' }}>
                                No group chats yet.
                            </div>
                            <button type="button" className="gc-btn" disabled={characters.length < 2} onClick={onOpenGroupCreator}>
                                <GroupIcon size={12} /> CREATE GROUP CHAT
                            </button>
                        </div>
                    ) : visibleGroups.map((g) => {
                        const msgs = Array.isArray(g.messages) ? g.messages : [];
                        const last = msgs[msgs.length - 1];
                        const isActive = activeIsGroup && activeId === g.id;
                        return (
                            <div
                                key={g.id}
                                className={`gc-roster-row ${g.favorite ? 'favorite' : ''} ${isActive ? 'active' : ''}`}
                                onClick={() => onSelectChat?.(g.id, true)}
                            >
                                <div className="gc-avatar-ring" style={{ '--ring-color': 'var(--gc-accent)' }}>
                                    <GroupIcon size={20} />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                                        <span style={{ fontWeight: 700, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span>
                                        <span className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>{(g.participantIds || []).length}P</span>
                                    </div>
                                    <div style={{ fontSize: 11.5, color: 'var(--gc-text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                                        {last ? `${last.speakerName ? `${last.speakerName}: ` : ''}${String(last.content || '').slice(0, 56)}` : (g.scenario || 'Group lounge ready')}
                                    </div>
                                </div>
                                <div className="gc-row-ctrl" onClick={(e) => e.stopPropagation()}>
                                    <button type="button" className={`gc-row-icon-btn ${g.favorite ? 'fav-on' : ''}`} onClick={() => host.toggleFavorite?.(g.id, true)}>
                                        <StarIcon size={12} filled={g.favorite} />
                                    </button>
                                    <button type="button" className="gc-row-icon-btn danger" onClick={() => setDeleteTarget({ kind: 'room', id: g.id, name: g.name || 'Group Chat' })}>
                                        <TrashIcon size={12} />
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}

                {tab === 'gallery' && (
                    galleryPhotos.length === 0 ? (
                        <div className="gc-mono" style={{ padding: 24, textAlign: 'center', fontSize: 12, color: 'var(--gc-text-dim)' }}>
                            No photos generated yet.
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 8, padding: 12 }}>
                            {galleryPhotos.map((p) => (
                                <div
                                    key={p.id}
                                    onClick={() => onOpenLightbox?.(p.url, p.prompt)}
                                    style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(var(--gc-primary-rgb), 0.35)', cursor: 'zoom-in', position: 'relative', aspectRatio: '3 / 4', background: '#070B08' }}
                                >
                                    <img src={p.url} alt={p.charName} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                    <div className="gc-mono" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, fontSize: 9, padding: '4px 6px', background: 'linear-gradient(transparent, rgba(0,0,0,0.85))', color: '#fff' }}>
                                        {p.charName}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                )}
            </div>

            {deleteTarget && (
                <DeleteConfirmModal
                    kind={deleteTarget.kind}
                    targetName={deleteTarget.name}
                    onConfirm={() => {
                        if (deleteTarget.kind === 'room') host.deleteGroup?.(deleteTarget.id);
                        else host.deleteCharacter?.(deleteTarget.id);
                        setDeleteTarget(null);
                    }}
                    onClose={() => setDeleteTarget(null)}
                />
            )}
        </div>
    );
}
