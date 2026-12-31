// ✨ GACHACHAT THREAD CONTROL DECK + MULTI-GREETING PICKER ✨
import React, { useMemo, useState } from 'react';
import { CloseIcon, EditIcon, PlusIcon, TrashIcon } from './Icons.jsx';
import { expandCharacterMacros } from '../engines/characterSafety.js';

function formatWhen(ts) {
    if (!ts) return '';
    try {
        return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch {
        return '';
    }
}

export default function ThreadsModal({
    character = null,
    threads = [],
    activeThreadId = '',
    settings = {},
    host,
    onClose,
}) {
    const [mode, setMode] = useState('list'); // 'list' | 'greetings'
    const [renamingId, setRenamingId] = useState('');
    const [renameDraft, setRenameDraft] = useState('');

    const charThreads = useMemo(
        () => threads
            .filter((t) => t.characterId === character?.id)
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
        [threads, character?.id],
    );

    const greetings = useMemo(() => {
        if (!character) return [];
        const titles = Array.isArray(character.greetingTitles) ? character.greetingTitles : [];
        // ✨ MACRO DISPLAY LAW: greetings preview with real names (seed-side expansion in host is idempotent)
        const macroCtx = { charName: character.name || 'Companion', userName: settings?.userName || 'Master' };
        const list = [];
        if (character.first_mes && String(character.first_mes).trim()) {
            list.push({
                index: 0,
                title: titles[0] || 'Default Greeting',
                text: expandCharacterMacros(String(character.first_mes).trim(), macroCtx),
            });
        }
        const alts = Array.isArray(character.alternate_greetings) ? character.alternate_greetings : [];
        alts.forEach((g, i) => {
            const txtRaw = typeof g === 'string' ? g.trim() : String(g?.text || '').trim();
            if (!txtRaw) return;
            const txt = expandCharacterMacros(txtRaw, macroCtx);
            list.push({
                index: list.length,
                title: (typeof g === 'object' && g?.title) || titles[i + 1] || `Alternate Greeting #${i + 1}`,
                text: txt,
            });
        });
        return list;
    }, [character, settings?.userName]);

    if (!character) return null;

    const handleNewThreadClick = () => {
        if (greetings.length > 1) {
            setMode('greetings');
            return;
        }
        host.newThread?.(character.id, greetings[0] ? { greetingText: greetings[0].text, greetingIndex: 0 } : {});
        onClose?.();
    };

    const handlePickGreeting = (g) => {
        host.newThread?.(character.id, g
            ? { greetingText: g.text, greetingIndex: g.index }
            : { blank: true, greetingText: '' });
        onClose?.();
    };

    const commitRename = (tid) => {
        if (renameDraft.trim()) host.renameThread?.(tid, renameDraft.trim());
        setRenamingId('');
        setRenameDraft('');
    };

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                    <div className="gc-mono" style={{ color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13, letterSpacing: '0.1em' }}>
                        {mode === 'greetings' ? '> SELECT_OPENING_GREETING' : `> THREAD_CONTROL_DECK // ${character.name.toUpperCase()}`}
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={onClose}><CloseIcon size={13} /></button>
                </div>

                {mode === 'list' ? (
                    <>
                        <div style={{ padding: '10px 14px 4px', display: 'flex', gap: 8, alignItems: 'center' }}>
                            <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={handleNewThreadClick}>
                                <PlusIcon size={12} /> NEW THREAD{greetings.length > 1 ? ` (${greetings.length} GREETINGS)` : ''}
                            </button>
                        </div>

                        <div className="gc-scroll" style={{ padding: '8px 14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {charThreads.length === 0 && (
                                <div className="gc-mono" style={{ fontSize: 11, color: 'var(--gc-text-dim)', textAlign: 'center', padding: 18 }}>
                                    No threads yet — start one above.
                                </div>
                            )}
                            {charThreads.map((t) => {
                                const isActive = t.id === activeThreadId;
                                const isEditing = renamingId === t.id;
                                return (
                                    <div
                                        key={t.id}
                                        className="gc-card"
                                        style={{
                                            margin: 0,
                                            cursor: isEditing ? 'default' : 'pointer',
                                            borderColor: isActive ? 'var(--gc-primary)' : 'rgba(var(--gc-primary-rgb), 0.2)',
                                            background: isActive ? 'rgba(var(--gc-primary-rgb), 0.1)' : 'rgba(0,0,0,0.28)',
                                        }}
                                        onClick={() => {
                                            if (isEditing) return;
                                            host.selectThread?.(t.id);
                                            onClose?.();
                                        }}
                                    >
                                        {isEditing ? (
                                            <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    className="gc-input"
                                                    value={renameDraft}
                                                    onChange={(e) => setRenameDraft(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') commitRename(t.id);
                                                        if (e.key === 'Escape') setRenamingId('');
                                                    }}
                                                    autoFocus
                                                />
                                                <button type="button" className="gc-btn" onClick={() => commitRename(t.id)}>SAVE</button>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                    <div className="gc-mono" style={{ fontSize: 11.5, fontWeight: 800, color: isActive ? 'var(--gc-primary)' : 'var(--gc-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {isActive ? '● ' : ''}{t.title || 'Den Session'}
                                                    </div>
                                                    <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2 }}>
                                                        {(t.messages?.length ?? t.messageCount ?? 0)} msgs{t.updatedAt ? ` · ${formatWhen(t.updatedAt)}` : ''}
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        className="gc-btn gc-btn-ghost"
                                                        style={{ padding: '4px 6px' }}
                                                        title="Rename Thread"
                                                        onClick={() => { setRenamingId(t.id); setRenameDraft(t.title || ''); }}
                                                    >
                                                        <EditIcon size={11} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="gc-btn gc-btn-danger"
                                                        style={{ padding: '4px 6px' }}
                                                        title="Delete Thread"
                                                        disabled={charThreads.length <= 1}
                                                        onClick={() => host.deleteThread?.(t.id)}
                                                    >
                                                        <TrashIcon size={11} />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </>
                ) : (
                    <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-text-dim)' }}>
                            Choose how this new thread with <span style={{ color: 'var(--gc-primary)', fontWeight: 700 }}>{character.name}</span> should open:
                        </div>
                        {greetings.map((g) => (
                            <button
                                key={g.index}
                                type="button"
                                className="gc-card"
                                style={{ textAlign: 'left', cursor: 'pointer', margin: 0, borderColor: 'rgba(var(--gc-primary-rgb), 0.32)' }}
                                onClick={() => handlePickGreeting(g)}
                            >
                                <div className="gc-mono" style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--gc-primary)', marginBottom: 4 }}>
                                    #{g.index + 1} · {g.title}
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--gc-text)', opacity: 0.85, lineHeight: 1.45, maxHeight: 74, overflow: 'hidden' }}>
                                    {g.text.slice(0, 220)}{g.text.length > 220 ? '…' : ''}
                                </div>
                            </button>
                        ))}
                        <button type="button" className="gc-btn gc-btn-ghost" style={{ width: '100%' }} onClick={() => handlePickGreeting(null)}>
                            BLANK / OPEN START (NO GREETING)
                        </button>
                        <button type="button" className="gc-btn gc-btn-ghost" style={{ width: '100%' }} onClick={() => setMode('list')}>
                            ← BACK TO THREADS
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
