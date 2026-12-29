// ✨ GACHACHAT SOUL GEM CONSTELLATION — Full Pan/Zoom + Sub-Node Shards (Shared Core) ✨
// Hover any pillar, sub-node shard, or center gem -> faded echo phases into backdrop.
// Click -> slightly transparent frosted-glass card rises to foreground with resonance links.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildSoulGraph, SOUL_GEM_PALETTES } from '../engines/soulEngine.js';
import {
    CloseIcon,
    PlusIcon,
    RefreshIcon,
    StarIcon,
    TrashIcon,
    UploadIcon,
    ZoomInIcon,
    ZoomOutIcon,
} from './Icons.jsx';

const CX = 500;
const CY = 360;

const MOOD_PULSE_SECONDS = {
    CALM: '4.6s',
    WARM: '3.6s',
    COZY: '4.0s',
    PLAYFUL: '2.9s',
    MISCHIEVOUS: '2.5s',
    CURIOUS: '3.2s',
    FLUSTERED: '2.2s',
    HEATED: '1.5s',
    TENSE: '1.8s',
    SOFT: '4.2s',
    TIRED: '5.4s',
    FOCUSED: '3.0s',
};

function curvePath(x1, y1, x2, y2, bend = 0.14) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const cx = mx - dy * bend;
    const cy = my + dx * bend;
    return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

function StardustCanvas({ soulColor, soulAccent }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const reduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        let raf = 0;
        let width = 0;
        let height = 0;
        const motes = Array.from({ length: 42 }, (_, i) => ({
            x: Math.random(),
            y: Math.random(),
            r: 0.8 + Math.random() * 2.0,
            speed: 0.00018 + Math.random() * 0.00038,
            drift: (Math.random() - 0.5) * 0.00014,
            phase: i * 0.8,
            accent: i % 3 === 0,
        }));

        const resize = () => {
            width = canvas.clientWidth || window.innerWidth;
            height = canvas.clientHeight || window.innerHeight;
            canvas.width = width;
            canvas.height = height;
        };
        resize();
        window.addEventListener('resize', resize);

        const draw = (t) => {
            ctx.clearRect(0, 0, width, height);
            for (const m of motes) {
                if (!reduced) {
                    m.y -= m.speed;
                    m.x += m.drift + Math.sin(t * 0.0007 + m.phase) * 0.00008;
                    if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
                    if (m.x < -0.02) m.x = 1.02;
                    if (m.x > 1.02) m.x = -0.02;
                }
                const pulse = 0.32 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.0018 + m.phase));
                ctx.beginPath();
                ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
                ctx.fillStyle = m.accent ? soulAccent : soulColor;
                ctx.globalAlpha = pulse * 0.5;
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            if (!reduced) raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);

        return () => {
            if (raf) cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
        };
    }, [soulColor, soulAccent]);

    return <canvas ref={canvasRef} className="sg-stardust-canvas" aria-hidden="true" />;
}

function SoulGemCore({ x, y, soulColor, soulAccent, name, mood, selected, onClick, onMouseEnter, onMouseLeave }) {
    const pulseDur = MOOD_PULSE_SECONDS[String(mood || 'CALM').toUpperCase()] || '4.2s';
    return (
        <g
            transform={`translate(${x}, ${y})`}
            className={`sg-core-group ${selected ? 'sg-node-selected' : ''}`}
            style={{ '--sg-pulse-dur': pulseDur }}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            role="button"
            tabIndex={0}
            aria-label={`${name} Soul Gem`}
        >
            <circle className="sg-core-aura" cx="0" cy="0" r="92" fill="url(#gc-sg-aura-grad)" />
            <g className="sg-rune-ring-outer">
                <circle cx="0" cy="0" r="80" fill="none" stroke={soulAccent} strokeOpacity="0.34" strokeWidth="1" strokeDasharray="6 10 2 10" />
                <circle cx="0" cy="-80" r="2.6" fill={soulAccent} />
                <circle cx="0" cy="80" r="2.6" fill={soulColor} />
                <circle cx="80" cy="0" r="2" fill={soulAccent} />
                <circle cx="-80" cy="0" r="2" fill={soulColor} />
            </g>
            <g className="sg-rune-ring-inner">
                <circle cx="0" cy="0" r="65" fill="none" stroke={soulColor} strokeOpacity="0.4" strokeWidth="1" strokeDasharray="20 8" />
                <polygon points="0,-65 6,-57 -6,-57" fill={soulAccent} fillOpacity="0.72" />
                <polygon points="0,65 6,57 -6,57" fill={soulAccent} fillOpacity="0.72" />
            </g>

            {/* Golden pedestal */}
            <path d="M -22 24 C -18 46 -7 54 0 66 C 7 54 18 46 22 24 Z" fill="url(#gc-sg-gold-grad)" stroke="#FFF2B8" strokeWidth="0.9" strokeOpacity="0.75" />
            <path d="M -10 52 L 0 69 L 10 52 L 0 56 Z" fill="#17140D" stroke={soulAccent} strokeWidth="0.9" />

            {/* Faceted crystal gem */}
            <g className="sg-gem-crystal">
                <path
                    d="M 0 -46 C 24 -44 35 -20 33 6 C 31 28 16 42 0 47 C -16 42 -31 28 -33 6 C -35 -20 -24 -44 0 -46 Z"
                    fill="url(#gc-sg-gem-fill)"
                    stroke={soulColor}
                    strokeWidth="1.6"
                />
                <g clipPath="url(#gc-sg-gem-clip)">
                    <polygon points="0,-46 -28,-12 0,-6" fill="#FFFFFF" fillOpacity="0.24" />
                    <polygon points="0,-46 28,-12 0,-6" fill={soulAccent} fillOpacity="0.18" />
                    <polygon points="-28,-12 0,-6 -24,24" fill="#000000" fillOpacity="0.18" />
                    <polygon points="28,-12 0,-6 24,24" fill="#FFFFFF" fillOpacity="0.12" />
                    <polygon points="0,-6 -24,24 0,47" fill="#000000" fillOpacity="0.28" />
                    <polygon points="0,-6 24,24 0,47" fill={soulColor} fillOpacity="0.22" />
                    <ellipse className="sg-gem-heart" cx="0" cy="-2" rx="14" ry="20" fill="#FFFFFF" fillOpacity="0.34" />
                    <path d="M -16 -30 Q -6 -16 -14 8" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
                </g>
            </g>

            {/* Golden crown */}
            <path
                d="M -29 -12 C -37 -20 -31 -40 -14 -45 L -9 -58 L 0 -47 L 9 -58 L 14 -45 C 31 -40 37 -20 29 -12 C 25 -26 16 -38 0 -40 C -16 -38 -25 -26 -29 -12 Z"
                fill="url(#gc-sg-gold-grad)"
                stroke="#FFF5CC"
                strokeWidth="0.9"
                strokeOpacity="0.82"
            />
            <circle cx="0" cy="-47" r="3.4" fill="#FFFFFF" stroke={soulAccent} strokeWidth="1" />
            <circle cx="-30" cy="-12" r="2.6" fill={soulAccent} />
            <circle cx="30" cy="-12" r="2.6" fill={soulAccent} />

            <text y="99" textAnchor="middle" className="sg-core-label" fill={soulAccent}>
                {String(name || 'SOUL').toUpperCase()}
            </text>
            <text y="114" textAnchor="middle" className="sg-core-sub">
                {String(mood || 'CALM').toUpperCase()} SOUL GEM
            </text>
        </g>
    );
}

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

    const [hoveredId, setHoveredId] = useState('');
    const [echoId, setEchoId] = useState('');
    const [openedId, setOpenedId] = useState('');
    const [cam, setCam] = useState({ tx: 0, ty: 0, scale: 1 });
    const [isDragging, setIsDragging] = useState(false);
    const dragRef = useRef({ active: false, startX: 0, startY: 0, tx: 0, ty: 0 });
    const fileInputRef = useRef(null);

    const [memText, setMemText] = useState('');
    const [memKeys, setMemKeys] = useState('');
    const [loreKey, setLoreKey] = useState('');
    const [loreBody, setLoreBody] = useState('');
    const [journalText, setJournalText] = useState('');

    const graph = useMemo(() => buildSoulGraph({
        character,
        memories: memoriesByChar[character?.id] || [],
        lorebook: lorebookByChar[character?.id] || [],
        journal: journalByChar[character?.id] || [],
        soulFiles: soulFilesByChar[character?.id] || [],
    }), [character, memoriesByChar, lorebookByChar, journalByChar, soulFilesByChar]);

    const nodeMap = useMemo(() => {
        const map = new Map();
        map.set('soul_gem', { ...graph.center, kind: 'center', label: graph.name, title: `${graph.name} Soul Gem`, content: graph.center.heartPage || character?.description || 'Core identity nexus.' });
        for (const p of graph.pillars || []) map.set(p.id, { ...p, kind: 'pillar', title: p.label, content: p.summary });
        for (const n of graph.nodes || []) map.set(n.id, n);
        return map;
    }, [graph, character]);

    const openedNode = openedId ? (nodeMap.get(openedId) || null) : null;
    const echoNode = echoId ? (nodeMap.get(echoId) || null) : null;
    const showBgEcho = Boolean(hoveredId && !openedId && echoNode);

    const connectedEdges = useMemo(() => {
        const activeId = hoveredId || openedId;
        const set = new Set();
        if (!activeId) return set;
        const node = nodeMap.get(activeId);
        for (const e of graph.edges || []) {
            if (e.from === activeId || e.to === activeId) set.add(e.id);
            if (node?.pillarId && e.from === 'soul_gem' && e.to === node.pillarId) set.add(e.id);
        }
        return set;
    }, [graph.edges, hoveredId, openedId, nodeMap]);

    const resonancePeers = useMemo(() => {
        if (!openedId || openedId === 'soul_gem') return [];
        const peers = [];
        for (const e of graph.edges || []) {
            if (e.kind !== 'resonance') continue;
            if (e.from === openedId && nodeMap.has(e.to)) peers.push({ node: nodeMap.get(e.to), keyword: e.keyword });
            else if (e.to === openedId && nodeMap.has(e.from)) peers.push({ node: nodeMap.get(e.from), keyword: e.keyword });
        }
        return peers;
    }, [graph.edges, openedId, nodeMap]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') {
                if (openedId) setOpenedId('');
                else onClose?.();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [openedId, onClose]);

    // Smooth camera focus when opening a pillar/shard
    const focusNode = useCallback((nodeId) => {
        setEchoId(nodeId);
        setOpenedId(nodeId);
    }, []);

    const onWheel = useCallback((e) => {
        if (openedId) return;
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.9 : 1.11;
        setCam((c) => ({ ...c, scale: Math.max(0.5, Math.min(2.6, c.scale * factor)) }));
    }, [openedId]);

    const onPointerDown = useCallback((e) => {
        if (openedId || e.target.closest('[role="button"]')) return;
        dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, tx: cam.tx, ty: cam.ty };
        setIsDragging(true);
    }, [openedId, cam.tx, cam.ty]);

    const onPointerMove = useCallback((e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        setCam((c) => ({ ...c, tx: dragRef.current.tx + dx, ty: dragRef.current.ty + dy }));
    }, []);

    const onPointerUp = useCallback(() => {
        dragRef.current.active = false;
        setIsDragging(false);
    }, []);

    const zoomBy = (factor) => setCam((c) => ({ ...c, scale: Math.max(0.5, Math.min(2.6, c.scale * factor)) }));
    const resetCam = () => setCam({ tx: 0, ty: 0, scale: 1 });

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

    const activePillarId = openedNode?.kind === 'pillar' ? openedNode.id : (openedNode?.pillarId || '');

    return (
        <div
            className="sg-shell"
            style={{
                '--sg-color': graph.soulColor,
                '--sg-accent': graph.soulAccent,
                background: 'radial-gradient(ellipse at 50% 48%, rgba(16, 30, 22, 0.96) 0%, #050806 68%, #020302 100%)',
            }}
        >
            <StardustCanvas soulColor={graph.soulColor} soulAccent={graph.soulAccent} />

            {/* Background hover echo */}
            {showBgEcho && (
                <div className="sg-bg-echo" aria-hidden="true">
                    <div className="gc-mono" style={{ fontSize: 11, letterSpacing: '0.18em', color: echoNode.color || graph.soulColor, opacity: 0.72 }}>
                        {echoNode.kind === 'center' ? 'SOUL NEXUS' : String(echoNode.kind || echoNode.label).toUpperCase()}
                    </div>
                    <div className="gc-mono" style={{ fontSize: 'clamp(22px, 4vw, 44px)', fontWeight: 900, color: '#ffffff', opacity: 0.14, textAlign: 'center', maxWidth: '80vw', lineHeight: 1.15 }}>
                        {echoNode.title || echoNode.label}
                    </div>
                    {echoNode.content && (
                        <div className="gc-mono" style={{ fontSize: 12, color: '#d8f5e0', opacity: 0.18, maxWidth: 680, textAlign: 'center', lineHeight: 1.6, marginTop: 12, whiteSpace: 'pre-wrap' }}>
                            {String(echoNode.content).slice(0, 420)}
                        </div>
                    )}
                </div>
            )}

            {/* Top floating sanctuary bar */}
            <div className="sg-topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {characters.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            className={`sg-pill ${c.id === character?.id ? 'active' : ''}`}
                            onClick={() => {
                                setOpenedId('');
                                onSelectCharacter?.(c.id);
                            }}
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
                        {graph.counts.memories} MEM · {graph.counts.journal} JRNL · {graph.counts.lore} LORE · {(graph.nodes || []).length} SHARDS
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
                        <button type="button" className="gc-circle-btn close" onClick={onClose} title="Close Soul Gem">
                            <CloseIcon size={13} />
                        </button>
                    )}
                </div>
            </div>

            {/* Interactive Pan/Zoom Constellation SVG */}
            <div
                className="sg-stage"
                onWheel={onWheel}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
            >
                <svg className="sg-svg" viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid meet">
                    <defs>
                        <radialGradient id="gc-sg-aura-grad" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor={graph.soulColor} stopOpacity="0.46" />
                            <stop offset="52%" stopColor={graph.soulColor} stopOpacity="0.14" />
                            <stop offset="100%" stopColor={graph.soulColor} stopOpacity="0" />
                        </radialGradient>
                        <linearGradient id="gc-sg-gem-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                            <stop offset="28%" stopColor={graph.soulColor} stopOpacity="0.95" />
                            <stop offset="100%" stopColor={graph.soulAccent} stopOpacity="0.65" />
                        </linearGradient>
                        <linearGradient id="gc-sg-gold-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#FFF4C2" />
                            <stop offset="50%" stopColor="#E6B84C" />
                            <stop offset="100%" stopColor="#9C6E1F" />
                        </linearGradient>
                        <clipPath id="gc-sg-gem-clip">
                            <path d="M 0 -46 C 24 -44 35 -20 33 6 C 31 28 16 42 0 47 C -16 42 -31 28 -33 6 C -35 -20 -24 -44 0 -46 Z" />
                        </clipPath>
                    </defs>

                    <g style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.scale})`, transformOrigin: '500px 360px', transition: isDragging ? 'none' : 'transform 0.22s ease-out' }}>
                        {/* Faint orbital rings */}
                        <circle cx={CX} cy={CY} r="195" fill="none" stroke={graph.soulColor} strokeOpacity="0.12" strokeDasharray="4 10" />
                        <circle cx={CX} cy={CY} r="300" fill="none" stroke={graph.soulAccent} strokeOpacity="0.09" strokeDasharray="2 12" />

                        {/* Edges: pillar filaments, shard filaments, and keyword resonance arcs */}
                        {(graph.edges || []).map((e) => {
                            const a = nodeMap.get(e.from);
                            const b = nodeMap.get(e.to);
                            if (!a || !b) return null;
                            const hot = connectedEdges.has(e.id);
                            if (e.kind === 'resonance') {
                                return (
                                    <path
                                        key={e.id}
                                        d={curvePath(a.x, a.y, b.x, b.y, 0.2)}
                                        fill="none"
                                        stroke={graph.soulAccent}
                                        strokeWidth={hot ? 1.8 : 0.85}
                                        strokeOpacity={hot ? 0.78 : 0.16}
                                        strokeDasharray="4 6"
                                    />
                                );
                            }
                            if (e.kind === 'shard') {
                                return (
                                    <path
                                        key={e.id}
                                        d={curvePath(a.x, a.y, b.x, b.y, 0.1)}
                                        fill="none"
                                        stroke={b.color || graph.soulColor}
                                        strokeWidth={hot ? 1.8 : 0.9}
                                        strokeOpacity={hot ? 0.85 : 0.28}
                                    />
                                );
                            }
                            return (
                                <path
                                    key={e.id}
                                    d={curvePath(a.x, a.y, b.x, b.y, 0.08)}
                                    fill="none"
                                    stroke={b.color || graph.soulColor}
                                    strokeWidth={hot ? 2.4 : 1.3}
                                    strokeOpacity={hot ? 0.9 : 0.36}
                                />
                            );
                        })}

                        {/* Orbiting sub-module shards (journal, memories, lore, soul files, identity fields) */}
                        {(graph.nodes || []).map((n) => {
                            const isHot = hoveredId === n.id || openedId === n.id;
                            return (
                                <g
                                    key={n.id}
                                    transform={`translate(${n.x}, ${n.y})`}
                                    role="button"
                                    tabIndex={0}
                                    style={{ cursor: 'pointer' }}
                                    onMouseEnter={() => { setHoveredId(n.id); setEchoId(n.id); }}
                                    onMouseLeave={() => setHoveredId('')}
                                    onClick={() => focusNode(n.id)}
                                >
                                    <circle r={isHot ? 18 : 11} fill={n.color} fillOpacity={isHot ? 0.25 : 0.08} />
                                    <polygon
                                        points={n.pinned ? '0,-9 8,-3 5,8 -5,8 -8,-3' : '0,-7.5 7.5,0 0,7.5 -7.5,0'}
                                        fill="#060E09"
                                        stroke={n.pinned ? graph.soulAccent : n.color}
                                        strokeWidth={isHot ? 2 : 1.2}
                                    />
                                    <circle r={isHot ? 2.6 : 1.8} fill={n.pinned ? graph.soulAccent : n.color} />
                                    <text
                                        y="17"
                                        textAnchor="middle"
                                        fill={isHot ? '#FFFFFF' : 'rgba(225,245,230,0.72)'}
                                        style={{ fontSize: isHot ? 9.5 : 8.2, fontFamily: 'var(--gc-font-mono)', pointerEvents: 'none' }}
                                    >
                                        {n.label}
                                    </text>
                                </g>
                            );
                        })}

                        {/* 6 Primary Pillar Nodes */}
                        {(graph.pillars || []).map((p) => {
                            const isHot = hoveredId === p.id || activePillarId === p.id;
                            return (
                                <g
                                    key={p.id}
                                    transform={`translate(${p.x}, ${p.y})`}
                                    role="button"
                                    tabIndex={0}
                                    style={{ cursor: 'pointer' }}
                                    onMouseEnter={() => { setHoveredId(p.id); setEchoId(p.id); }}
                                    onMouseLeave={() => setHoveredId('')}
                                    onClick={() => focusNode(p.id)}
                                >
                                    <circle r={isHot ? 31 : 25} fill={p.color} fillOpacity={isHot ? 0.22 : 0.08} stroke={p.color} strokeWidth={isHot ? 2.2 : 1.4} />
                                    <polygon points="0,-16 16,0 0,16 -16,0" fill="#07100B" stroke={p.color} strokeWidth="1.2" />
                                    <text y="4" textAnchor="middle" fill={p.color} style={{ fontSize: 11, fontWeight: 800, fontFamily: 'var(--gc-font-mono)', pointerEvents: 'none' }}>
                                        {p.count}
                                    </text>
                                    <text y="40" textAnchor="middle" fill={isHot ? '#FFFFFF' : p.color} style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.12em', fontFamily: 'var(--gc-font-mono)', pointerEvents: 'none' }}>
                                        {p.label}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Central Ornate Soul Gem */}
                        <SoulGemCore
                            x={CX}
                            y={CY}
                            soulColor={graph.soulColor}
                            soulAccent={graph.soulAccent}
                            name={graph.name}
                            mood={graph.mood}
                            selected={openedId === 'soul_gem'}
                            onMouseEnter={() => { setHoveredId('soul_gem'); setEchoId('soul_gem'); }}
                            onMouseLeave={() => setHoveredId('')}
                            onClick={() => focusNode('soul_gem')}
                        />
                    </g>
                </svg>
            </div>

            {/* Camera Zoom HUD */}
            <div className="sg-zoom-hud">
                <button type="button" className="gc-circle-btn" title="Zoom In" onClick={() => zoomBy(1.2)}><ZoomInIcon size={13} /></button>
                <span className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', minWidth: 36, textAlign: 'center' }}>
                    {Math.round(cam.scale * 100)}%
                </span>
                <button type="button" className="gc-circle-btn" title="Zoom Out" onClick={() => zoomBy(0.84)}><ZoomOutIcon size={13} /></button>
                <button type="button" className="gc-circle-btn" title="Reset Camera" onClick={resetCam}><RefreshIcon size={12} /></button>
            </div>

            <div className="sg-hint gc-mono">
                SCROLL / + − TO ZOOM · DRAG TO PAN · HOVER TO ECHO · CLICK TO RISE · ESC TO CLOSE
            </div>

            {/* Raised frosted-glass drawer for center / pillar / individual sub-node shard */}
            {openedNode && (
                <div className="sg-modal-backdrop" onClick={() => setOpenedId('')}>
                    <div
                        className="sg-raised-window"
                        style={{ '--node-color': openedNode.color || graph.soulColor }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
                            <div>
                                <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', letterSpacing: '0.12em' }}>
                                    {openedNode.kind === 'center' ? 'SOUL NEXUS' : String(openedNode.kind || 'NODE').toUpperCase()}
                                    {openedNode.pillarId && ` // ${openedNode.pillarId.toUpperCase()}`}
                                </div>
                                <div className="gc-mono" style={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.08em', color: openedNode.color || graph.soulColor }}>
                                    &gt; {openedNode.title || openedNode.label}
                                </div>
                            </div>
                            <button type="button" className="gc-circle-btn close" onClick={() => setOpenedId('')}>
                                <CloseIcon size={13} />
                            </button>
                        </div>

                        <div className="gc-scroll" style={{ maxHeight: '56vh', display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {/* Individual Shard Detail */}
                            {openedNode.kind !== 'pillar' && openedNode.kind !== 'center' && (
                                <div className="gc-card" style={{ borderColor: `${openedNode.color || graph.soulColor}66` }}>
                                    <div className="gc-mono" style={{ fontSize: 11.5, color: 'var(--gc-text)', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                                        {openedNode.content || '(Empty entry)'}
                                    </div>
                                    {openedNode.keywords?.length > 0 && (
                                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
                                            {openedNode.keywords.map((kw) => (
                                                <span key={kw} className="gc-mono" style={{ fontSize: 9, padding: '2px 6px', borderRadius: 99, border: '1px solid rgba(var(--gc-primary-rgb),0.35)', color: 'var(--gc-primary)' }}>
                                                    #{kw}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    {openedNode.kind === 'memory' && character && (
                                        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                                            <button type="button" className="gc-btn" onClick={() => host.soulTogglePinMemory?.(character.id, openedNode.rawId)}>
                                                <StarIcon size={11} filled={openedNode.pinned} /> {openedNode.pinned ? 'UNPIN' : 'PIN'}
                                            </button>
                                            <button type="button" className="gc-btn gc-btn-danger" onClick={() => { host.soulDeleteMemory?.(character.id, openedNode.rawId); setOpenedId('memories'); }}>
                                                <TrashIcon size={11} /> DELETE
                                            </button>
                                        </div>
                                    )}
                                    {openedNode.kind === 'lore' && character && (
                                        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                                            <button type="button" className="gc-btn gc-btn-danger" onClick={() => { host.soulDeleteLore?.(character.id, openedNode.rawId); setOpenedId('lore'); }}>
                                                <TrashIcon size={11} /> DELETE
                                            </button>
                                        </div>
                                    )}
                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ marginTop: 10 }} onClick={() => setOpenedId(openedNode.pillarId || '')}>
                                        ← BACK TO {String(openedNode.pillarId || 'PILLAR').toUpperCase()}
                                    </button>
                                </div>
                            )}

                            {/* Resonance links */}
                            {resonancePeers.length > 0 && (
                                <div className="gc-card" style={{ borderColor: 'rgba(255,213,79,0.4)' }}>
                                    <div className="gc-mono" style={{ fontSize: 9.5, fontWeight: 800, color: graph.soulAccent, marginBottom: 6 }}>
                                        &gt; RESONANCE_LINKS
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {resonancePeers.map(({ node, keyword }) => (
                                            <button key={node.id} type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.5 }} onClick={() => focusNode(node.id)}>
                                                {node.label} <span style={{ opacity: 0.6 }}>({keyword})</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Center Soul Gem summary */}
                            {openedNode.kind === 'center' && (
                                <div className="gc-card">
                                    <div className="gc-mono" style={{ fontSize: 11.5, lineHeight: 1.55, color: 'var(--gc-text)', whiteSpace: 'pre-wrap' }}>
                                        {graph.center.heartPage || character?.description || `${graph.name}'s Soul Gem anchors Identity, Heart, Journal, Memories, Lore, and Bond.`}
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 10 }}>
                                        {(graph.pillars || []).map((p) => (
                                            <button key={p.id} type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.5, color: p.color, borderColor: `${p.color}55` }} onClick={() => focusNode(p.id)}>
                                                {p.label} ({p.count})
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Pillar item list */}
                            {openedNode.kind === 'pillar' && (openedNode.items || []).map((item) => {
                                const shardId = `shard_${openedNode.id}_${item.id}`;
                                return (
                                    <div key={item.id} className="gc-card" style={{ borderColor: `${openedNode.color}44`, cursor: nodeMap.has(shardId) ? 'pointer' : 'default' }} onClick={() => nodeMap.has(shardId) && focusNode(shardId)}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                            <span className="gc-mono" style={{ fontSize: 11, fontWeight: 700, color: openedNode.color }}>{item.title}</span>
                                            <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                                                {openedNode.id === 'memories' && character && (
                                                    <>
                                                        <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 6px' }} onClick={() => host.soulTogglePinMemory?.(character.id, item.rawId || item.id)}>
                                                            <StarIcon size={11} filled={item.pinned} />
                                                        </button>
                                                        <button type="button" className="gc-btn gc-btn-danger" style={{ padding: '2px 6px' }} onClick={() => host.soulDeleteMemory?.(character.id, item.rawId || item.id)}>
                                                            <TrashIcon size={11} />
                                                        </button>
                                                    </>
                                                )}
                                                {openedNode.id === 'lore' && character && (
                                                    <button type="button" className="gc-btn gc-btn-danger" style={{ padding: '2px 6px' }} onClick={() => host.soulDeleteLore?.(character.id, item.rawId || item.id)}>
                                                        <TrashIcon size={11} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <div className="gc-mono" style={{ fontSize: 10.5, color: 'var(--gc-text-dim)', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
                                            {String(item.content || '').slice(0, 260)}{String(item.content || '').length > 260 ? '…' : ''}
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Add controls for memories / lore / journal */}
                            {activePillarId === 'memories' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                                    <textarea className="gc-textarea" rows={2} placeholder="Write a first-person memory..." value={memText} onChange={(e) => setMemText(e.target.value)} />
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <input className="gc-input" placeholder="keywords (comma-separated)" value={memKeys} onChange={(e) => setMemKeys(e.target.value)} />
                                        <button type="button" className="gc-btn" onClick={handleAddMemory}><PlusIcon size={12} /> ADD</button>
                                    </div>
                                </div>
                            )}
                            {activePillarId === 'lore' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                                    <input className="gc-input" placeholder="Trigger keys (comma-separated)" value={loreKey} onChange={(e) => setLoreKey(e.target.value)} />
                                    <textarea className="gc-textarea" rows={2} placeholder="Lore context injected when triggered..." value={loreBody} onChange={(e) => setLoreBody(e.target.value)} />
                                    <button type="button" className="gc-btn" onClick={handleAddLore}><PlusIcon size={12} /> ADD LORE</button>
                                </div>
                            )}
                            {activePillarId === 'journal' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                                    <textarea className="gc-textarea" rows={2} placeholder="Ink a new journal moment..." value={journalText} onChange={(e) => setJournalText(e.target.value)} />
                                    <button type="button" className="gc-btn" onClick={handleAddJournal}><PlusIcon size={12} /> INK JOURNAL</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
