// ✨ GACHACHAT SOUL GEM CONSTELLATION — Per-character Madoka Soul Gem sanctuary ✨
// Hover node -> faded background echo; click node -> frosted-glass card rises to foreground.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildSoulGraph, SOUL_GEM_PALETTES } from '../engines/soulEngine.js';
import { CloseIcon, PlusIcon, SoulGemIcon, StarIcon, TrashIcon, UploadIcon } from './Icons.jsx';

export default function SoulGemView({
    characters = [],
    activeCharacterId = '',
    memoriesByChar = {},
    lorebookByChar = {},
    journalByChar = {},
    soulFilesByChar = {},
    host,
    onSelectCharacter,
    onClose,
}) {
    const character = useMemo(
        () => characters.find((c) => c.id === activeCharacterId) || characters[0] || null,
        [characters, activeCharacterId],
    );

    const [hoveredPillarId, setHoveredPillarId] = useState('');
    const [selectedPillarId, setSelectedPillarId] = useState('');
    const [memText, setMemText] = useState('');
    const [memKeys, setMemKeys] = useState('');
    const [loreKey, setLoreKey] = useState('');
    const [loreBody, setLoreBody] = useState('');
    const [journalText, setJournalText] = useState('');
    const fileInputRef = useRef(null);

    const graph = useMemo(() => buildSoulGraph({
        character,
        memories: memoriesByChar[character?.id] || [],
        lorebook: lorebookByChar[character?.id] || [],
        journal: journalByChar[character?.id] || [],
        soulFiles: soulFilesByChar[character?.id] || [],
    }), [character, memoriesByChar, lorebookByChar, journalByChar, soulFilesByChar]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') {
                if (selectedPillarId) setSelectedPillarId('');
                else onClose?.();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selectedPillarId, onClose]);

    const activePillar = graph.pillars.find((p) => p.id === selectedPillarId) || null;
    const hoveredPillar = graph.pillars.find((p) => p.id === hoveredPillarId) || null;

    const handleImportCardFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const bytes = new Uint8Array(await file.arrayBuffer());
        await host.importCharacterCard?.({ bytes, fileName: file.name });
        e.target.value = '';
    };

    const handleAddMemory = async () => {
        if (!character || !memText.trim()) return;
        const keywords = memKeys.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
        await host.soulAddMemory?.(character.id, { text: memText.trim(), keywords });
        setMemText('');
        setMemKeys('');
    };

    const handleAddLore = async () => {
        if (!character || !loreBody.trim()) return;
        const keys = loreKey.split(',').map((s) => s.trim()).filter(Boolean);
        await host.soulUpsertLore?.(character.id, {
            name: keys[0] || 'Lore Entry',
            keys,
            content: loreBody.trim(),
            enabled: true,
        });
        setLoreKey('');
        setLoreBody('');
    };

    const handleAddJournal = async () => {
        if (!character || !journalText.trim()) return;
        await host.soulInkJournal?.(character.id, {
            title: new Date().toLocaleDateString(),
            text: journalText.trim(),
        });
        setJournalText('');
    };

    return (
        <div
            className="sg-shell"
            style={{
                '--sg-color': graph.soulColor,
                '--sg-accent': graph.soulAccent,
            }}
        >
            {/* Top floating sanctuary bar */}
            <div className="sg-topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {characters.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            className={`sg-pill ${c.id === character?.id ? 'active' : ''}`}
                            onClick={() => onSelectCharacter?.(c.id)}
                        >
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: c.soulColor || 'var(--gc-primary)', boxShadow: `0 0 8px ${c.soulColor || 'var(--gc-primary)'}` }} />
                            {c.name}
                        </button>
                    ))}
                    <button type="button" className="sg-pill" onClick={() => fileInputRef.current?.click()}>
                        <UploadIcon size={11} /> IMPORT CARD
                    </button>
                    <input ref={fileInputRef} type="file" accept=".png,.json" style={{ display: 'none' }} onChange={handleImportCardFile} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                        {graph.counts.memories} MEM · {graph.counts.journal} JRNL · {graph.counts.lore} LORE
                    </span>
                    <div style={{ display: 'flex', gap: 5 }}>
                        {SOUL_GEM_PALETTES.map((pal) => (
                            <button
                                key={pal.id}
                                type="button"
                                title={pal.label}
                                onClick={() => character && host.updateCharacter?.(character.id, { soulColor: pal.color, soulAccent: pal.accent })}
                                style={{
                                    width: 13,
                                    height: 13,
                                    borderRadius: '50%',
                                    border: character?.soulColor === pal.color ? '2px solid #fff' : '1px solid rgba(255,255,255,0.25)',
                                    background: pal.color,
                                    boxShadow: `0 0 8px ${pal.color}`,
                                    cursor: 'pointer',
                                    padding: 0,
                                }}
                            />
                        ))}
                    </div>
                    {onClose && (
                        <button type="button" className="sg-pill" onClick={onClose}>
                            <CloseIcon size={12} /> CLOSE
                        </button>
                    )}
                </div>
            </div>

            {/* Hover background echo */}
            {hoveredPillar && !selectedPillarId && (
                <div className="sg-echo-bg">
                    <div style={{ maxWidth: 680 }}>
                        <div style={{ fontSize: 42, fontWeight: 800, letterSpacing: '0.26em', color: hoveredPillar.color, marginBottom: 14 }}>
                            {hoveredPillar.label}
                        </div>
                        <div style={{ fontSize: 14, color: '#fff', lineHeight: 1.7 }}>
                            {hoveredPillar.items.slice(0, 4).map((it) => it.content || it.title).join('  ·  ')}
                        </div>
                    </div>
                </div>
            )}

            {/* Constellation field */}
            <div className="sg-constellation">
                <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} viewBox="0 0 100 100" preserveAspectRatio="none">
                    {graph.pillars.map((p) => {
                        const rad = (p.angle * Math.PI) / 180;
                        const x = 50 + Math.cos(rad) * 32;
                        const y = 52 + Math.sin(rad) * 30;
                        return (
                            <line
                                key={p.id}
                                x1="50"
                                y1="52"
                                x2={x}
                                y2={y}
                                stroke={p.color}
                                strokeOpacity={hoveredPillarId === p.id ? '0.8' : '0.32'}
                                strokeWidth={hoveredPillarId === p.id ? '0.6' : '0.3'}
                            />
                        );
                    })}
                    <circle cx="50" cy="52" r="21" fill="none" stroke={graph.soulColor} strokeOpacity="0.16" strokeWidth="0.25" strokeDasharray="1.5 1.5" />
                    <circle cx="50" cy="52" r="32" fill="none" stroke={graph.soulAccent} strokeOpacity="0.12" strokeWidth="0.2" />
                </svg>

                {/* Central pulsating Soul Gem */}
                <div className="sg-core-gem">
                    <SoulGemIcon size={92} color={graph.soulColor} accent={graph.soulAccent} />
                    <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.18em', color: graph.soulColor, marginTop: 6 }}>
                        {graph.name.toUpperCase()}
                    </div>
                    <div style={{ fontSize: 9.5, letterSpacing: '0.14em', color: 'var(--gc-text-dim)' }}>
                        {graph.mood} SOUL GEM
                    </div>
                </div>

                {/* 6 Orbital Pillars */}
                {graph.pillars.map((p) => {
                    const rad = (p.angle * Math.PI) / 180;
                    const left = `${50 + Math.cos(rad) * 32}%`;
                    const top = `${52 + Math.sin(rad) * 30}%`;
                    return (
                        <button
                            key={p.id}
                            type="button"
                            className="sg-node"
                            style={{ left, top, '--node-color': p.color }}
                            onMouseEnter={() => setHoveredPillarId(p.id)}
                            onMouseLeave={() => setHoveredPillarId('')}
                            onClick={() => setSelectedPillarId(p.id)}
                        >
                            <div className="sg-node-orb">{p.items.length}</div>
                            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', color: p.color }}>
                                {p.label}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div style={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', fontSize: 9.5, letterSpacing: '0.16em', color: 'var(--gc-text-dim)', pointerEvents: 'none', zIndex: 12 }}>
                HOVER TO ECHO · CLICK TO RISE · ESC TO CLOSE
            </div>

            {/* Frosted-glass raised detail view */}
            {activePillar && (
                <div className="sg-detail-overlay" onClick={() => setSelectedPillarId('')}>
                    <div className="sg-detail-card" style={{ '--sg-color': activePillar.color }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                            <div>
                                <div style={{ fontSize: 10, color: activePillar.color, fontWeight: 800, letterSpacing: '0.16em' }}>
                                    &gt; SOUL_PILLAR // {activePillar.label}
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--gc-text-dim)', marginTop: 2 }}>{activePillar.summary}</div>
                            </div>
                            <button type="button" className="gc-circle-btn close" onClick={() => setSelectedPillarId('')}>
                                <CloseIcon size={13} />
                            </button>
                        </div>

                        <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {activePillar.items.length === 0 ? (
                                <div style={{ fontSize: 11, color: 'var(--gc-text-dim)' }}>No entries yet.</div>
                            ) : activePillar.items.map((item) => (
                                <div key={item.id} className="gc-card" style={{ marginBottom: 0, borderColor: 'rgba(255,255,255,0.12)', background: 'rgba(4, 7, 5, 0.7)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                                        <span style={{ fontSize: 11, fontWeight: 800, color: activePillar.color }}>{item.title}</span>
                                        {activePillar.id === 'memories' && character && (
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                <button type="button" className={`gc-row-icon-btn ${item.pinned ? 'fav-on' : ''}`} onClick={() => host.soulTogglePinMemory?.(character.id, item.id)}>
                                                    <StarIcon size={11} filled={item.pinned} />
                                                </button>
                                                <button type="button" className="gc-row-icon-btn danger" onClick={() => host.soulDeleteMemory?.(character.id, item.id)}>
                                                    <TrashIcon size={11} />
                                                </button>
                                            </div>
                                        )}
                                        {activePillar.id === 'lore' && character && (
                                            <button type="button" className="gc-row-icon-btn danger" onClick={() => host.soulDeleteLore?.(character.id, item.id)}>
                                                <TrashIcon size={11} />
                                            </button>
                                        )}
                                    </div>
                                    <div style={{ fontSize: 11.5, color: 'var(--gc-text)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{item.content}</div>
                                </div>
                            ))}

                            {/* Inline creation forms */}
                            {activePillar.id === 'memories' && character && (
                                <div className="gc-card" style={{ marginBottom: 0, borderStyle: 'dashed', borderColor: activePillar.color }}>
                                    <div style={{ fontSize: 10, fontWeight: 800, color: activePillar.color, marginBottom: 6 }}>+ ADD MEMORY</div>
                                    <textarea className="gc-textarea" rows={2} placeholder="First-person memory, fact, or inside joke..." value={memText} onChange={(e) => setMemText(e.target.value)} style={{ marginBottom: 6 }} />
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <input className="gc-input" placeholder="Keywords (comma-sep)" value={memKeys} onChange={(e) => setMemKeys(e.target.value)} />
                                        <button type="button" className="gc-btn" onClick={handleAddMemory}><PlusIcon size={12} /> SAVE</button>
                                    </div>
                                </div>
                            )}

                            {activePillar.id === 'lore' && character && (
                                <div className="gc-card" style={{ marginBottom: 0, borderStyle: 'dashed', borderColor: activePillar.color }}>
                                    <div style={{ fontSize: 10, fontWeight: 800, color: activePillar.color, marginBottom: 6 }}>+ ADD LORE ENTRY</div>
                                    <input className="gc-input" placeholder="Trigger keys (comma-sep)" value={loreKey} onChange={(e) => setLoreKey(e.target.value)} style={{ marginBottom: 6 }} />
                                    <textarea className="gc-textarea" rows={2} placeholder="World/character lore injected when keys match..." value={loreBody} onChange={(e) => setLoreBody(e.target.value)} style={{ marginBottom: 6 }} />
                                    <button type="button" className="gc-btn" onClick={handleAddLore}><PlusIcon size={12} /> SAVE LORE</button>
                                </div>
                            )}

                            {activePillar.id === 'journal' && character && (
                                <div className="gc-card" style={{ marginBottom: 0, borderStyle: 'dashed', borderColor: activePillar.color }}>
                                    <div style={{ fontSize: 10, fontWeight: 800, color: activePillar.color, marginBottom: 6 }}>+ INK JOURNAL ENTRY</div>
                                    <textarea className="gc-textarea" rows={2} placeholder="Record a moment in this soul's journal..." value={journalText} onChange={(e) => setJournalText(e.target.value)} style={{ marginBottom: 6 }} />
                                    <button type="button" className="gc-btn" onClick={handleAddJournal}><PlusIcon size={12} /> INK</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
