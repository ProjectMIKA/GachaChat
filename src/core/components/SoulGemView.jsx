// ✨ GACHACHAT SOUL GEM CONSTELLATION — Full Pan/Zoom + Sub-Node Shards (Shared Core) ✨
// Hover any pillar, sub-node shard, or center gem -> faded echo phases into backdrop.
// Click -> slightly transparent frosted-glass card rises to foreground with resonance links.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildSoulGraph, SOUL_GEM_PALETTES } from '../engines/soulEngine.js';
import {
    BackIcon,
    CloseIcon,
    LinkIcon,
    PlusIcon,
    RefreshIcon,
    SoulGemIcon,
    StarIcon,
    TrashIcon,
    UploadIcon,
    ZoomInIcon,
    ZoomOutIcon,
} from './Icons.jsx';
import SoulBirthModal from './SoulBirthModal.jsx';
import TagAutocompleteField from './TagAutocompleteField.jsx';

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

        let resizeRaf = 0;
        const resize = () => {
            const w = canvas.clientWidth || window.innerWidth;
            const h = canvas.clientHeight || window.innerHeight;
            if (w === width && h === height) return;
            width = w;
            height = h;
            canvas.width = w;
            canvas.height = h;
        };
        const onWindowResize = () => {
            if (resizeRaf) cancelAnimationFrame(resizeRaf);
            resizeRaf = requestAnimationFrame(resize);
        };
        resize();
        window.addEventListener('resize', onWindowResize);

        const draw = (t) => {
            if (typeof document !== 'undefined' && document.hidden) {
                raf = requestAnimationFrame(draw);
                return;
            }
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
            if (resizeRaf) cancelAnimationFrame(resizeRaf);
            window.removeEventListener('resize', onWindowResize);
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
    dimEchoesByChar = {},
    castSparksByChar = {},
    activeThreadId = '',
    host,
    onSelectCharacter,
    onImportComplete,
    onClose,
}) {
    const character = useMemo(
        () => characters.find((c) => c.id === activeCharacterId) || characters[0] || null,
        [characters, activeCharacterId],
    );

    const [hoveredId, setHoveredId] = useState('');
    const [echoId, setEchoId] = useState('');
    const [openedId, setOpenedId] = useState('');
    const [switcherOpen, setSwitcherOpen] = useState(false);
    const [switcherQuery, setSwitcherQuery] = useState('');
    const [paletteOpen, setPaletteOpen] = useState(false);
    const switcherRef = useRef(null);
    const switcherInputRef = useRef(null);
    const paletteRef = useRef(null);
    const stageRef = useRef(null);
    const [stageSize, setStageSize] = useState(() => ({
        w: typeof window !== 'undefined' ? (window.innerWidth || 1000) : 1000,
        h: typeof window !== 'undefined' ? (window.innerHeight || 720) : 720,
    }));
    const [cam, setCam] = useState({ tx: 0, ty: 0, scale: 1 });
    const camRef = useRef(cam);
    const initializedCamRef = useRef(false);
    const [isDragging, setIsDragging] = useState(false);
    const pointersRef = useRef(new Map());
    const gestureRef = useRef({ mode: 'none' });
    const suppressClickRef = useRef(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        camRef.current = cam;
    }, [cam]);

    const fitScale = useMemo(
        () => Math.min(1.05, Math.max(0.52, Math.min(stageSize.w / 760, stageSize.h / 740))),
        [stageSize.w, stageSize.h],
    );

    useEffect(() => {
        const el = stageRef.current;
        if (!el) return undefined;
        const measure = () => {
            const w = el.clientWidth || window.innerWidth || 1000;
            const h = el.clientHeight || window.innerHeight || 720;
            setStageSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
        };
        measure();
        let ro = null;
        if (typeof globalThis.ResizeObserver !== 'undefined') {
            ro = new globalThis.ResizeObserver(measure);
            ro.observe(el);
        }
        window.addEventListener('resize', measure);
        return () => {
            if (ro) ro.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, []);

    useEffect(() => {
        if (!initializedCamRef.current && stageSize.w > 0 && stageSize.h > 0) {
            initializedCamRef.current = true;
            setCam({ tx: 0, ty: 0, scale: fitScale });
        }
    }, [stageSize.w, stageSize.h, fitScale]);

    const [memText, setMemText] = useState('');
    const [memKeys, setMemKeys] = useState('');
    const [loreKey, setLoreKey] = useState('');
    const [loreSecondaryKey, setLoreSecondaryKey] = useState('');
    const [loreName, setLoreName] = useState('');
    const [loreCategory, setLoreCategory] = useState('canon');
    const [loreBody, setLoreBody] = useState('');
    const [loreSticky, setLoreSticky] = useState('');
    const [loreCooldown, setLoreCooldown] = useState('');
    const [loreCoreAppearance, setLoreCoreAppearance] = useState('');
    const [loreDefaultOutfit, setLoreDefaultOutfit] = useState('');
    const [loreVisualAnchors, setLoreVisualAnchors] = useState('');
    const [loreIndoor, setLoreIndoor] = useState(false);
    const [loreTab, setLoreTab] = useState('all');
    const [sparksOpen, setSparksOpen] = useState(true);
    const [archivingEpisode, setArchivingEpisode] = useState(false);
    const [birthNpc, setBirthNpc] = useState(null);
    const [journalText, setJournalText] = useState('');
    const [journalFilter, setJournalFilter] = useState('');
    const [journalSourceFilter, setJournalSourceFilter] = useState('all');
    const [echoesOpen, setEchoesOpen] = useState(true);
    const [heartDraft, setHeartDraft] = useState('');
    const [reflectingHeart, setReflectingHeart] = useState(false);
    const [traitDraft, setTraitDraft] = useState('');
    const [bondDraft, setBondDraft] = useState({ dynamic: '', trustTone: '', nicknames: '', sharedRituals: '', currentBeat: '' });
    const [memFilter, setMemFilter] = useState('');
    const [archiveOpen, setArchiveOpen] = useState(false);

    const charDimEchoes = useMemo(() => (Array.isArray(dimEchoesByChar[character?.id]) ? dimEchoesByChar[character.id] : []), [dimEchoesByChar, character?.id]);
    const charCastSparks = useMemo(() => (Array.isArray(castSparksByChar[character?.id]) ? castSparksByChar[character.id] : []), [castSparksByChar, character?.id]);

    const graph = useMemo(() => buildSoulGraph({
        character,
        memories: memoriesByChar[character?.id] || [],
        lorebook: lorebookByChar[character?.id] || [],
        journal: journalByChar[character?.id] || [],
        soulFiles: soulFilesByChar[character?.id] || [],
        dimEchoes: charDimEchoes,
        castSparks: charCastSparks,
        allCharacters: characters,
    }), [character, memoriesByChar, lorebookByChar, journalByChar, soulFilesByChar, charDimEchoes, charCastSparks, characters]);

    useEffect(() => {
        const list = Array.isArray(journalByChar[character?.id]) ? journalByChar[character.id] : [];
        const heart = list.find((j) => /heart\s*page/i.test(String(j?.title || j?.id || '')));
        setHeartDraft(String(heart?.text || heart?.content || ''));
    }, [character?.id, journalByChar]);

    useEffect(() => {
        const b = character?.bond && typeof character.bond === 'object' ? character.bond : {};
        setBondDraft({
            dynamic: String(b.dynamic || ''),
            trustTone: String(b.trustTone || ''),
            nicknames: String(b.nicknames || ''),
            sharedRituals: String(b.sharedRituals || ''),
            currentBeat: String(b.currentBeat || ''),
        });
    }, [character?.id, character?.bond]);

    const nodeMap = useMemo(() => {
        const map = new Map();
        map.set('soul_gem', { ...graph.center, kind: 'center', label: graph.name, title: `${graph.name} Soul Gem`, content: graph.center.heartPage || character?.description || 'Core identity nexus.' });
        for (const p of graph.pillars || []) map.set(p.id, { ...p, kind: 'pillar', title: p.label, content: p.summary });
        for (const n of graph.nodes || []) map.set(n.id, n);
        return map;
    }, [graph, character]);

    const openedNode = openedId ? (nodeMap.get(openedId) || null) : null;

    // ✨ MEMORY STRATA (2026-12-31) ✨ — the memories drawer splits LIVE items from the
    // collapsed ARCHIVE section (entries the strata engine graduated out of live recall).
    // Platforms without archived entries (GachaChat phone) render byte-identically.
    const pillarItems = useMemo(() => {
        if (!openedNode || openedNode.kind !== 'pillar') return { isMemories: false, isLore: false, isJournal: false, live: [], archived: [] };
        const all = Array.isArray(openedNode.items) ? openedNode.items : [];
        if (openedNode.id === 'memories') {
            const q = memFilter.trim().toLowerCase();
            const filtered = !q ? all : all.filter((it) => (
                String(it.content || '').toLowerCase().includes(q)
                || String(it.title || '').toLowerCase().includes(q)
                || (Array.isArray(it.keywords) ? it.keywords.join(' ').toLowerCase().includes(q) : false)
            ));
            return {
                isMemories: true,
                isLore: false,
                isJournal: false,
                live: filtered.filter((it) => !it.archived),
                archived: filtered.filter((it) => it.archived),
            };
        }
        if (openedNode.id === 'lore') {
            const filtered = loreTab === 'all' ? all : all.filter((it) => (it.category || 'canon') === loreTab);
            return { isMemories: false, isLore: true, isJournal: false, live: filtered, archived: [] };
        }
        if (openedNode.id === 'journal') {
            const q = journalFilter.trim().toLowerCase();
            const filtered = all.filter((it) => {
                if (journalSourceFilter === 'personal') {
                    const src = String(it.source || '').toLowerCase();
                    if (src && src !== 'personal') return false;
                }
                if (!q) return true;
                return String(it.content || '').toLowerCase().includes(q)
                    || String(it.title || '').toLowerCase().includes(q)
                    || (Array.isArray(it.tags) ? it.tags.join(' ').toLowerCase().includes(q) : false);
            });
            return { isMemories: false, isLore: false, isJournal: true, live: filtered, archived: [] };
        }
        return { isMemories: false, isLore: false, isJournal: false, live: all, archived: [] };
    }, [openedNode, memFilter, loreTab, journalFilter, journalSourceFilter]);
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
                if (paletteOpen) setPaletteOpen(false);
                else if (switcherOpen) setSwitcherOpen(false);
                else if (openedId) setOpenedId('');
                else onClose?.();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [openedId, onClose, switcherOpen, paletteOpen]);

    // Sync official Layla LTM memories into local Soul Gem state when opening or switching character
    useEffect(() => {
        if (!character?.id) return;
        host?.syncCharacterMemories?.(character.id, { force: true, pushLocal: true })?.catch?.(() => {});
    }, [character?.id, host]);

    // Palette dropdown: outside-click close.
    useEffect(() => {
        if (!paletteOpen) return undefined;
        const onDocPointerDown = (e) => {
            if (paletteRef.current && !paletteRef.current.contains(e.target)) {
                setPaletteOpen(false);
            }
        };
        document.addEventListener('pointerdown', onDocPointerDown, true);
        return () => document.removeEventListener('pointerdown', onDocPointerDown, true);
    }, [paletteOpen]);

    // Character-switcher dropdown: outside-click close + autofocus the filter input.
    useEffect(() => {
        if (!switcherOpen) return undefined;
        const onDocPointerDown = (e) => {
            if (switcherRef.current && !switcherRef.current.contains(e.target)) {
                setSwitcherOpen(false);
            }
        };
        document.addEventListener('pointerdown', onDocPointerDown, true);
        const focusTimer = window.setTimeout(() => {
            try { switcherInputRef.current?.focus(); } catch { /* ignore */ }
        }, 30);
        return () => {
            document.removeEventListener('pointerdown', onDocPointerDown, true);
            window.clearTimeout(focusTimer);
        };
    }, [switcherOpen]);

    // Smooth camera focus when opening a pillar/shard
    const focusNode = useCallback((nodeId) => {
        if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
        }
        setEchoId(nodeId);
        setOpenedId(nodeId);
    }, []);

    const clampScale = (s) => Math.max(0.35, Math.min(3.2, s));

    // Non-passive wheel listener for smooth cursor-anchored desktop zoom
    useEffect(() => {
        const el = stageRef.current;
        if (!el) return undefined;
        const onWheelNative = (e) => {
            if (openedId) return;
            e.preventDefault();
            const rect = el.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const factor = e.deltaY > 0 ? 0.9 : 1.11;
            const cur = camRef.current;
            const nextScale = clampScale(cur.scale * factor);
            const worldX = (mx - cx - cur.tx) / cur.scale;
            const worldY = (my - cy - cur.ty) / cur.scale;
            setCam({
                tx: mx - cx - worldX * nextScale,
                ty: my - cy - worldY * nextScale,
                scale: nextScale,
            });
        };
        el.addEventListener('wheel', onWheelNative, { passive: false });
        return () => el.removeEventListener('wheel', onWheelNative);
    }, [openedId]);

    const enterPinchMode = useCallback(() => {
        const el = stageRef.current;
        if (!el) return;
        const pts = [...pointersRef.current.values()];
        if (pts.length < 2) return;
        const rect = el.getBoundingClientRect();
        const [p1, p2] = pts;
        const startDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const startMidX = ((p1.x + p2.x) / 2) - rect.left;
        const startMidY = ((p1.y + p2.y) / 2) - rect.top;
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const cur = camRef.current;
        gestureRef.current = {
            mode: 'pinch',
            startDist: Math.max(8, startDist),
            startScale: cur.scale,
            cx,
            cy,
            worldX: (startMidX - cx - cur.tx) / cur.scale,
            worldY: (startMidY - cy - cur.ty) / cur.scale,
        };
        suppressClickRef.current = true;
        setIsDragging(true);
    }, []);

    const onPointerDown = useCallback((e) => {
        if (openedId) return;
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointersRef.current.size === 1) {
            suppressClickRef.current = false;
            const cur = camRef.current;
            gestureRef.current = {
                mode: 'pan',
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                startTx: cur.tx,
                startTy: cur.ty,
                moved: false,
            };
        } else if (pointersRef.current.size >= 2) {
            enterPinchMode();
        }
    }, [openedId, enterPinchMode]);

    const onPointerMove = useCallback((e) => {
        if (!pointersRef.current.has(e.pointerId)) return;
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointersRef.current.size >= 2) {
            if (gestureRef.current.mode !== 'pinch') enterPinchMode();
            const g = gestureRef.current;
            const el = stageRef.current;
            if (!el || g.mode !== 'pinch') return;
            const [p1, p2] = [...pointersRef.current.values()];
            const rect = el.getBoundingClientRect();
            const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            const midX = ((p1.x + p2.x) / 2) - rect.left;
            const midY = ((p1.y + p2.y) / 2) - rect.top;
            const nextScale = clampScale(g.startScale * (dist / g.startDist));
            setCam({
                tx: midX - g.cx - g.worldX * nextScale,
                ty: midY - g.cy - g.worldY * nextScale,
                scale: nextScale,
            });
            return;
        }

        const g = gestureRef.current;
        if (g.mode === 'pan' && g.pointerId === e.pointerId) {
            const dx = e.clientX - g.startX;
            const dy = e.clientY - g.startY;
            if (!g.moved && Math.hypot(dx, dy) >= 6) {
                g.moved = true;
                suppressClickRef.current = true;
                setIsDragging(true);
                try { stageRef.current?.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
            }
            if (g.moved) {
                setCam((c) => ({ ...c, tx: g.startTx + dx, ty: g.startTy + dy }));
            }
        }
    }, [enterPinchMode]);

    const onPointerEnd = useCallback((e) => {
        if (pointersRef.current.has(e.pointerId)) {
            pointersRef.current.delete(e.pointerId);
        }
        try { stageRef.current?.releasePointerCapture?.(e.pointerId); } catch { /* ignore */ }
        if (pointersRef.current.size === 1) {
            const [[remId, remPt]] = [...pointersRef.current.entries()];
            const cur = camRef.current;
            gestureRef.current = {
                mode: 'pan',
                pointerId: remId,
                startX: remPt.x,
                startY: remPt.y,
                startTx: cur.tx,
                startTy: cur.ty,
                moved: true,
            };
        } else if (pointersRef.current.size === 0) {
            gestureRef.current = { mode: 'none' };
            setIsDragging(false);
        }
    }, []);

    const zoomBy = (factor) => setCam((c) => ({ ...c, scale: clampScale(c.scale * factor) }));
    const resetCam = () => setCam({ tx: 0, ty: 0, scale: fitScale });

    const handleImportCardFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const bytes = new Uint8Array(await file.arrayBuffer());
        const imported = await host.importCharacterCard?.({ bytes, fileName: file.name });
        e.target.value = '';
        if (imported) onImportComplete?.(imported);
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
        const secondaryKeys = loreSecondaryKey.split(',').map((s) => s.trim()).filter(Boolean);
        const entry = {
            category: loreCategory,
            name: loreName.trim() || keys[0] || 'Lore Entry',
            keys,
            secondaryKeys,
            content: loreBody.trim(),
            enabled: true,
            ...(loreSticky.trim() !== '' && Number.isFinite(Number(loreSticky)) ? { sticky: Math.max(0, Number(loreSticky)) } : {}),
            ...(loreCooldown.trim() !== '' && Number.isFinite(Number(loreCooldown)) ? { cooldown: Math.max(0, Number(loreCooldown)) } : {}),
            ...(loreCategory === 'npc' ? {
                npcProfile: {
                    coreAppearance: loreCoreAppearance.trim(),
                    defaultOutfit: loreDefaultOutfit.trim(),
                    facts: [],
                    linkedCharacterId: '',
                },
            } : {}),
            ...(loreCategory === 'location' ? {
                locationProfile: {
                    indoor: loreIndoor,
                    visualAnchors: loreVisualAnchors.trim(),
                    atmosphere: '',
                },
            } : {}),
        };
        await host.soulUpsertLore?.(character.id, entry);
        setLoreName('');
        setLoreKey('');
        setLoreSecondaryKey('');
        setLoreBody('');
        setLoreSticky('');
        setLoreCooldown('');
        setLoreCoreAppearance('');
        setLoreDefaultOutfit('');
        setLoreVisualAnchors('');
        setLoreIndoor(false);
    };

    const handleToggleLoreEnabled = (item) => {
        if (!character || !item) return;
        const rawList = lorebookByChar[character.id] || [];
        const full = rawList.find((l) => l.id === (item.rawId || item.id));
        if (!full) return;
        host.soulUpsertLore?.(character.id, { ...full, enabled: full.enabled === false });
    };

    const handleOpenBirthForLoreItem = (item) => {
        if (!character || !item) return;
        const rawList = lorebookByChar[character.id] || [];
        const full = rawList.find((l) => l.id === (item.rawId || item.id)) || item;
        setBirthNpc(full);
    };

    const handleArchiveEpisode = async () => {
        if (!character || !host?.soulArchiveThreadAsEpisode || archivingEpisode) return;
        setArchivingEpisode(true);
        try {
            await host.soulArchiveThreadAsEpisode(character.id, activeThreadId);
        } finally {
            setArchivingEpisode(false);
        }
    };

    const handleSaveHeart = async () => {
        if (!character) return;
        await host.soulUpdateHeartPage?.(character.id, heartDraft);
    };

    const handleReflectHeart = async () => {
        if (!character || !host?.soulReflectHeartPage || reflectingHeart) return;
        setReflectingHeart(true);
        try {
            const res = await host.soulReflectHeartPage(character.id);
            if (res?.ok && res.content) setHeartDraft(res.content);
        } finally {
            setReflectingHeart(false);
        }
    };

    const handleAddGrowthTrait = () => {
        if (!character || !traitDraft.trim()) return;
        const cur = Array.isArray(character.growthTraits) ? character.growthTraits : [];
        if (cur.length >= 6) return;
        const next = [...cur, traitDraft.trim().slice(0, 48)];
        host.soulUpdateGrowthTraits?.(character.id, next);
        setTraitDraft('');
    };

    const handleRemoveGrowthTrait = (trait) => {
        if (!character) return;
        const cur = Array.isArray(character.growthTraits) ? character.growthTraits : [];
        host.soulUpdateGrowthTraits?.(character.id, cur.filter((t) => t !== trait));
    };

    const handleSaveBond = () => {
        if (!character) return;
        host.soulUpdateBond?.(character.id, bondDraft);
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
                            {String(echoNode.content)}
                        </div>
                    )}
                </div>
            )}

            {/* Unified translucent HUD header bar */}
            <header className="sg-topbar">
                <div className="sg-hud-left">
                    {onClose && (
                        <button
                            type="button"
                            className="sg-back-btn"
                            onClick={onClose}
                            title="Back"
                            aria-label="Back"
                        >
                            <BackIcon size={15} />
                        </button>
                    )}
                    <div ref={switcherRef} className="sg-switcher">
                    {(() => {
                        const chars = Array.isArray(characters) ? characters : [];
                        const activeChar = chars.find((c) => c.id === character?.id) || chars[0] || character || null;
                        const q = switcherQuery.trim().toLowerCase();
                        const filteredChars = q
                            ? chars.filter((c) => String(c.name || c.id).toLowerCase().includes(q))
                            : chars;
                        return (
                            <>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap', minWidth: 0 }}>
                                    <button
                                        type="button"
                                        className={`sg-pill ${chars.length > 1 ? 'active' : ''}`}
                                        title={chars.length > 1 ? 'Switch character' : undefined}
                                        aria-expanded={chars.length > 1 ? switcherOpen : undefined}
                                        onClick={() => {
                                            if (chars.length <= 1) return;
                                            setPaletteOpen(false);
                                            setSwitcherOpen((open) => {
                                                if (!open) setSwitcherQuery('');
                                                return !open;
                                            });
                                        }}
                                    >
                                        <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: activeChar?.soulColor || graph.soulColor || 'var(--gc-primary)', boxShadow: `0 0 8px ${activeChar?.soulColor || graph.soulColor || 'var(--gc-primary)'}` }} />
                                        <span className="sg-pill-name">{activeChar?.name || graph.name}</span>
                                        {chars.length > 1 && <span aria-hidden="true">{switcherOpen ? '▴' : '▾'}</span>}
                                    </button>
                                    <button type="button" className="sg-pill sg-import-pill" title="Import Card" onClick={() => fileInputRef.current?.click()}>
                                        <UploadIcon size={11} /> <span className="sg-import-label">IMPORT CARD</span>
                                    </button>
                                </div>
                                <input ref={fileInputRef} type="file" accept=".png,.json" style={{ display: 'none' }} onChange={handleImportCardFile} />
                                {switcherOpen && chars.length > 1 && (
                                    <div className="sg-switcher-panel" role="listbox" aria-label="Soul Gem characters">
                                        <input
                                            ref={switcherInputRef}
                                            className="sg-switcher-input gc-mono"
                                            type="text"
                                            value={switcherQuery}
                                            placeholder="FILTER CHARACTERS…"
                                            onChange={(e) => setSwitcherQuery(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && filteredChars.length > 0) {
                                                    const pick = filteredChars[0];
                                                    setSwitcherOpen(false);
                                                    setSwitcherQuery('');
                                                    setOpenedId('');
                                                    onSelectCharacter?.(pick.id);
                                                }
                                            }}
                                        />
                                        <div className="sg-switcher-list">
                                            {filteredChars.map((c) => (
                                                <button
                                                    key={c.id}
                                                    type="button"
                                                    role="option"
                                                    aria-selected={c.id === character?.id}
                                                    className={`sg-switcher-row ${c.id === character?.id ? 'active' : ''}`}
                                                    onClick={() => {
                                                        setSwitcherOpen(false);
                                                        setSwitcherQuery('');
                                                        setOpenedId('');
                                                        onSelectCharacter?.(c.id);
                                                    }}
                                                >
                                                    <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: c.soulColor || 'var(--gc-primary)', boxShadow: `0 0 8px ${c.soulColor || 'var(--gc-primary)'}` }} />
                                                    <span className="sg-switcher-row-name">{c.name}</span>
                                                    {c.id === character?.id && <span aria-hidden="true">💎</span>}
                                                </button>
                                            ))}
                                            {filteredChars.length === 0 && (
                                                <div className="sg-switcher-empty">NO MATCHES</div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </>
                        );
                    })()}
                    </div>
                </div>

                <div className="sg-hud-right">
                    {(() => {
                        const memList = memoriesByChar[character?.id] || [];
                        const archivedMemCount = memList.filter((m) => m && m.archived).length;
                        const liveMemCount = Math.max(0, graph.counts.memories - archivedMemCount);
                        const memLabel = archivedMemCount > 0 ? `${liveMemCount}/${graph.counts.memories}` : `${graph.counts.memories}`;
                        return (
                            <>
                                <span className="gc-mono sg-stats-full">
                                    {memLabel} MEM · {graph.counts.journal} JRNL · {graph.counts.lore} LORE · {(graph.nodes || []).length} SHARDS
                                </span>
                                <span className="gc-mono sg-stats-compact">
                                    {memLabel}M · {graph.counts.journal}J · {graph.counts.lore}L
                                </span>
                            </>
                        );
                    })()}
                    <div className="sg-palette-inline">
                        {SOUL_GEM_PALETTES.map((pal) => (
                            <button
                                key={pal.id}
                                type="button"
                                title={pal.label}
                                aria-label={pal.label}
                                onClick={() => character && host.updateCharacter?.(character.id, { soulColor: pal.color, soulAccent: pal.accent })}
                                className={`sg-swatch ${character?.soulColor === pal.color ? 'active' : ''}`}
                                style={{
                                    background: pal.color,
                                    boxShadow: `0 0 8px ${pal.color}`,
                                }}
                            />
                        ))}
                    </div>
                    <div ref={paletteRef} className="sg-palette-dropdown">
                        <button
                            type="button"
                            className="sg-palette-trigger"
                            title="Soul Gem Color"
                            aria-label="Soul Gem Color"
                            aria-expanded={paletteOpen}
                            onClick={() => {
                                setSwitcherOpen(false);
                                setPaletteOpen((open) => !open);
                            }}
                        >
                            <span
                                className="sg-swatch-dot"
                                style={{
                                    background: graph.soulColor || 'var(--gc-primary)',
                                    boxShadow: `0 0 8px ${graph.soulColor || 'var(--gc-primary)'}`,
                                }}
                            />
                            <span aria-hidden="true" style={{ fontSize: 9 }}>{paletteOpen ? '▴' : '▾'}</span>
                        </button>
                        {paletteOpen && (
                            <div className="sg-palette-menu" role="menu" aria-label="Soul Gem palettes">
                                {SOUL_GEM_PALETTES.map((pal) => (
                                    <button
                                        key={pal.id}
                                        type="button"
                                        role="menuitemradio"
                                        aria-checked={character?.soulColor === pal.color}
                                        className={`sg-palette-row ${character?.soulColor === pal.color ? 'active' : ''}`}
                                        onClick={() => {
                                            if (character) host.updateCharacter?.(character.id, { soulColor: pal.color, soulAccent: pal.accent });
                                            setPaletteOpen(false);
                                        }}
                                    >
                                        <span
                                            className="sg-swatch-dot"
                                            style={{ background: pal.color, boxShadow: `0 0 8px ${pal.color}` }}
                                        />
                                        <span>{pal.label}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Interactive Pan/Pinch-Zoom Constellation SVG */}
            <div
                ref={stageRef}
                className="sg-stage"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
            >
                <svg className="sg-svg" viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}>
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

                    <g transform={`translate(${stageSize.w / 2 + cam.tx} ${stageSize.h / 2 + cam.ty}) scale(${cam.scale}) translate(${-CX} ${-CY})`}>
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
                            const isNpc = n.kind === 'lore' && n.category === 'npc';
                            const isLoc = n.kind === 'lore' && n.category === 'location';
                            const isEp = n.kind === 'lore' && n.category === 'episode';
                            const hasLinkHalo = isNpc && Boolean(n.linkedCharacterId);
                            const strokeCol = n.pinned ? graph.soulAccent : (n.recalled ? '#FFFFFF' : n.color);
                            return (
                                <g
                                    key={n.id}
                                    transform={`translate(${n.x}, ${n.y})`}
                                    role="button"
                                    tabIndex={0}
                                    style={{ cursor: 'pointer', opacity: n.enabled === false ? 0.48 : 1 }}
                                    onMouseEnter={() => { setHoveredId(n.id); setEchoId(n.id); }}
                                    onMouseLeave={() => setHoveredId('')}
                                    onClick={() => focusNode(n.id)}
                                >
                                    <circle r={isHot ? 18 : (n.recalled ? 15 : 11)} fill={n.color} fillOpacity={isHot ? 0.25 : (n.recalled ? 0.2 : 0.08)} />
                                    {hasLinkHalo && (
                                        <circle r="12.5" fill="none" stroke="#FFD54F" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.92" />
                                    )}
                                    {isNpc ? (
                                        <>
                                            <circle r="8" fill="#060E09" stroke={strokeCol} strokeWidth={isHot ? 2 : 1.3} />
                                            <circle r="4.2" fill="none" stroke={hasLinkHalo ? '#FFD54F' : strokeCol} strokeWidth="1.1" />
                                        </>
                                    ) : isLoc ? (
                                        <>
                                            <polygon points="0,-8.5 8.5,0 0,8.5 -8.5,0" fill="#060E09" stroke={strokeCol} strokeWidth={isHot ? 2 : 1.3} />
                                            <line x1="-5" y1="0" x2="5" y2="0" stroke={strokeCol} strokeWidth="0.9" opacity="0.7" />
                                            <line x1="0" y1="-5" x2="0" y2="5" stroke={strokeCol} strokeWidth="0.9" opacity="0.7" />
                                        </>
                                    ) : isEp ? (
                                        <polygon points="0,-8.5 7.4,-4.2 7.4,4.2 0,8.5 -7.4,4.2 -7.4,-4.2" fill="#060E09" stroke={strokeCol} strokeWidth={isHot ? 2 : 1.3} />
                                    ) : (
                                        <polygon
                                            points={n.pinned ? '0,-9 8,-3 5,8 -5,8 -8,-3' : '0,-7.5 7.5,0 0,7.5 -7.5,0'}
                                            fill="#060E09"
                                            stroke={strokeCol}
                                            strokeWidth={isHot ? 2 : 1.2}
                                        />
                                    )}
                                    <circle r={isHot ? 2.5 : 1.7} fill={hasLinkHalo ? '#FFD54F' : strokeCol} />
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
                                            {openedNode.archived && typeof host?.soulUnarchiveMemory === 'function' && (
                                                <button type="button" className="gc-btn" onClick={() => { host.soulUnarchiveMemory(character.id, openedNode.rawId); setOpenedId('memories'); }}>
                                                    ↺ RESURRECT
                                                </button>
                                            )}
                                            <button type="button" className="gc-btn" onClick={() => host.soulTogglePinMemory?.(character.id, openedNode.rawId)}>
                                                <StarIcon size={11} filled={openedNode.pinned} /> {openedNode.pinned ? 'UNPIN' : 'PIN'}
                                            </button>
                                            <button type="button" className="gc-btn gc-btn-danger" onClick={() => { host.soulDeleteMemory?.(character.id, openedNode.rawId); setOpenedId('memories'); }}>
                                                <TrashIcon size={11} /> DELETE
                                            </button>
                                        </div>
                                    )}
                                    {openedNode.kind === 'lore' && character && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                                            {openedNode.category === 'npc' && openedNode.npcProfile && (
                                                <div style={{ fontSize: 10.5, padding: 8, borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', display: 'grid', gap: 3 }}>
                                                    {openedNode.npcProfile.role && <div><strong>Role:</strong> {openedNode.npcProfile.role}</div>}
                                                    {openedNode.npcProfile.coreAppearance && <div><strong>Appearance Lock:</strong> {openedNode.npcProfile.coreAppearance}</div>}
                                                    {openedNode.npcProfile.defaultOutfit && <div><strong>Outfit:</strong> {openedNode.npcProfile.defaultOutfit}</div>}
                                                    {openedNode.npcProfile.currentArc && <div><strong>Current Arc:</strong> {openedNode.npcProfile.currentArc}</div>}
                                                    {Array.isArray(openedNode.npcProfile.facts) && openedNode.npcProfile.facts.length > 0 && (
                                                        <div><strong>Facts:</strong> {openedNode.npcProfile.facts.join(' · ')}</div>
                                                    )}
                                                </div>
                                            )}
                                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                                {openedNode.category === 'npc' && (
                                                    <>
                                                        {(() => {
                                                            const presentList = Array.isArray(character?.scenePresence?.presentNpcs) ? character.scenePresence.presentNpcs : [];
                                                            const npcNameLow = String(openedNode.label || openedNode.name || '').trim().toLowerCase();
                                                            const isInScene = presentList.some((p) => (p.loreId && p.loreId === openedNode.rawId) || (npcNameLow && String(p.name || '').toLowerCase() === npcNameLow));
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    className={`gc-btn ${isInScene ? '' : 'gc-btn-ghost'}`}
                                                                    style={isInScene ? { borderColor: '#00E5FF', color: '#00E5FF', background: 'rgba(0,229,255,0.14)' } : { borderColor: 'rgba(0,229,255,0.45)', color: '#00E5FF' }}
                                                                    onClick={() => {
                                                                        const rawList = lorebookByChar[character.id] || [];
                                                                        const full = rawList.find((l) => l.id === (openedNode.rawId || openedNode.id)) || {
                                                                            id: openedNode.rawId,
                                                                            name: openedNode.label,
                                                                            npcProfile: openedNode.npcProfile,
                                                                        };
                                                                        host.setNpcInScene?.(character.id, full, !isInScene, 'pinned');
                                                                    }}
                                                                >
                                                                    {isInScene ? '👥 IN SCENE (DISMISS)' : '👥 + IN SCENE'}
                                                                </button>
                                                            );
                                                        })()}
                                                        {openedNode.linkedCharacterId ? (
                                                        <button
                                                            type="button"
                                                            className="gc-btn"
                                                            style={{ borderColor: '#FFD54F', color: '#FFD54F' }}
                                                            onClick={() => { onSelectCharacter?.(openedNode.linkedCharacterId); setOpenedId(''); }}
                                                        >
                                                            <LinkIcon size={11} /> OPEN {String(openedNode.linkedCharacterName || 'LINKED SOUL').toUpperCase()}
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="gc-btn"
                                                            style={{ borderColor: '#FFD54F', color: '#FFD54F' }}
                                                            onClick={() => handleOpenBirthForLoreItem(openedNode)}
                                                        >
                                                            <SoulGemIcon size={11} color={graph.soulColor} accent="#FFD54F" /> AWAKEN SOUL
                                                        </button>
                                                        )}
                                                    </>
                                                )}
                                                <button type="button" className="gc-btn gc-btn-ghost" onClick={() => handleToggleLoreEnabled(openedNode)}>
                                                    {openedNode.enabled === false ? 'ENABLE' : 'DISABLE'}
                                                </button>
                                                <button type="button" className="gc-btn gc-btn-danger" onClick={() => { host.soulDeleteLore?.(character.id, openedNode.rawId); setOpenedId('lore'); }}>
                                                    <TrashIcon size={11} /> DELETE
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {openedNode.kind === 'journal' && character && typeof host?.soulDeleteJournal === 'function' && (
                                        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                                            <button type="button" className="gc-btn gc-btn-danger" onClick={() => { host.soulDeleteJournal(character.id, openedNode.rawId); setOpenedId('journal'); }}>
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

                            {/* Memory filter (memories pillar only) */}
                            {openedNode.kind === 'pillar' && pillarItems.isMemories && (
                                <input
                                    className="gc-input"
                                    placeholder="filter memories…"
                                    value={memFilter}
                                    onChange={(e) => setMemFilter(e.target.value)}
                                />
                            )}

                            {/* Identity: Growth Traits pill editor */}
                            {openedNode.kind === 'pillar' && openedNode.id === 'identity' && character && (
                                <div className="gc-card" style={{ borderColor: `${openedNode.color}55` }}>
                                    <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: openedNode.color, marginBottom: 6 }}>
                                        GROWTH TRAITS ({Array.isArray(character.growthTraits) ? character.growthTraits.length : 0}/6)
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                                        {(Array.isArray(character.growthTraits) ? character.growthTraits : []).map((tr) => (
                                            <span key={tr} className="gc-mono" style={{ fontSize: 10, padding: '3px 8px', borderRadius: 999, border: `1px solid ${openedNode.color}66`, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                                {tr}
                                                <button type="button" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: 11 }} onClick={() => handleRemoveGrowthTrait(tr)}>×</button>
                                            </span>
                                        ))}
                                    </div>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <input
                                            className="gc-input"
                                            placeholder="Add earned trait (max 6)..."
                                            value={traitDraft}
                                            onChange={(e) => setTraitDraft(e.target.value)}
                                            disabled={(character.growthTraits || []).length >= 6}
                                        />
                                        <button type="button" className="gc-btn" onClick={handleAddGrowthTrait} disabled={(character.growthTraits || []).length >= 6}>
                                            <PlusIcon size={12} /> ADD
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Heart: editable Heart Page + Reflect from Journal */}
                            {openedNode.kind === 'pillar' && openedNode.id === 'heart' && character && (
                                <div className="gc-card" style={{ borderColor: `${openedNode.color}55` }}>
                                    <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: openedNode.color, marginBottom: 6 }}>
                                        HEART PAGE (UID 000)
                                    </div>
                                    <textarea
                                        className="gc-textarea"
                                        rows={3}
                                        placeholder="Write her core emotional baseline — kept stably in Message #0..."
                                        value={heartDraft}
                                        onChange={(e) => setHeartDraft(e.target.value)}
                                    />
                                    <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                                        <button type="button" className="gc-btn" onClick={handleSaveHeart}>SAVE HEART PAGE</button>
                                        {typeof host?.soulReflectHeartPage === 'function' && (
                                            <button type="button" className="gc-btn gc-btn-ghost" onClick={handleReflectHeart} disabled={reflectingHeart}>
                                                <RefreshIcon size={11} /> {reflectingHeart ? 'REFLECTING...' : 'REFLECT FROM JOURNAL'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Journal: search + source filter + Dim Echoes tray */}
                            {openedNode.kind === 'pillar' && pillarItems.isJournal && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        <input
                                            className="gc-input"
                                            style={{ flex: 1, minWidth: 160 }}
                                            placeholder="search journal…"
                                            value={journalFilter}
                                            onChange={(e) => setJournalFilter(e.target.value)}
                                        />
                                        {['all', 'personal'].map((src) => (
                                            <button
                                                key={src}
                                                type="button"
                                                className={`gc-btn ${journalSourceFilter === src ? '' : 'gc-btn-ghost'}`}
                                                style={{ fontSize: 9.5 }}
                                                onClick={() => setJournalSourceFilter(src)}
                                            >
                                                {src.toUpperCase()}
                                            </button>
                                        ))}
                                    </div>
                                    {charDimEchoes.length > 0 && (
                                        <div className="gc-card" style={{ borderColor: `${graph.soulAccent}44` }}>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ width: '100%', justifyContent: 'space-between', fontSize: 10 }} onClick={() => setEchoesOpen((v) => !v)}>
                                                <span>DIM ECHOES ({charDimEchoes.length})</span>
                                                <span>{echoesOpen ? '▾' : '▸'}</span>
                                            </button>
                                            {echoesOpen && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                                                    {charDimEchoes.map((echo, idx) => {
                                                        const eid = echo.id || `echo_${idx}`;
                                                        return (
                                                            <div key={eid} style={{ fontSize: 10.5, padding: 6, borderRadius: 6, background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                                <div>{echo.text}</div>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, gap: 6 }}>
                                                                    <span style={{ fontSize: 9, opacity: 0.65 }}>hits: {echo.hits || 1}</span>
                                                                    <div style={{ display: 'flex', gap: 4 }}>
                                                                        <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 6px', fontSize: 9 }} onClick={() => host.soulPromoteDimEcho?.(character.id, eid)}>INK NOW</button>
                                                                        <button type="button" className="gc-btn gc-btn-danger" style={{ padding: '2px 6px', fontSize: 9 }} onClick={() => host.soulDismissDimEcho?.(character.id, eid)}>DISMISS</button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Lore: sub-category tabs + Archive Thread as Episode + Cast Sparks tray */}
                            {openedNode.kind === 'pillar' && pillarItems.isLore && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                            {['all', 'npc', 'location', 'episode', 'canon'].map((tab) => (
                                                <button
                                                    key={tab}
                                                    type="button"
                                                    className={`gc-btn ${loreTab === tab ? '' : 'gc-btn-ghost'}`}
                                                    style={{ fontSize: 9.5, padding: '3px 8px' }}
                                                    onClick={() => setLoreTab(tab)}
                                                >
                                                    {tab.toUpperCase()}
                                                </button>
                                            ))}
                                        </div>
                                        {typeof host?.soulArchiveThreadAsEpisode === 'function' && (
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ fontSize: 9.5 }} onClick={handleArchiveEpisode} disabled={archivingEpisode}>
                                                {archivingEpisode ? 'COMPILING...' : 'ARCHIVE EPISODE'}
                                            </button>
                                        )}
                                    </div>
                                    {charCastSparks.length > 0 && (
                                        <div className="gc-card" style={{ borderColor: '#FFD54F55' }}>
                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ width: '100%', justifyContent: 'space-between', fontSize: 10 }} onClick={() => setSparksOpen((v) => !v)}>
                                                <span>CAST SPARKS ({charCastSparks.length})</span>
                                                <span>{sparksOpen ? '▾' : '▸'}</span>
                                            </button>
                                            {sparksOpen && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                                                    {charCastSparks.map((sp) => (
                                                        <div key={sp.id || sp.name} style={{ fontSize: 10.5, padding: 6, borderRadius: 6, background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                            <div style={{ fontWeight: 700, color: '#FFD54F' }}>{sp.name} <span style={{ fontWeight: 400, opacity: 0.7 }}>({sp.hits || 1} sightings)</span></div>
                                                            {(sp.role || sp.currentArc) && <div style={{ opacity: 0.8 }}>{[sp.role, sp.currentArc].filter(Boolean).join(' · ')}</div>}
                                                            <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 6px', fontSize: 9 }} onClick={() => host.soulPromoteCastSpark?.(character.id, sp.id)}>PROMOTE TO NPC</button>
                                                                <button type="button" className="gc-btn gc-btn-danger" style={{ padding: '2px 6px', fontSize: 9 }} onClick={() => host.soulDismissCastSpark?.(character.id, sp.id)}>DISMISS</button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Bond: inline qualitative relationship card */}
                            {openedNode.kind === 'pillar' && openedNode.id === 'bond' && character && (
                                <div className="gc-card" style={{ borderColor: `${openedNode.color}55`, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: openedNode.color }}>
                                        QUALITATIVE BOND (NON-GAMIFIED)
                                    </div>
                                    {[
                                        ['dynamic', 'Dynamic (e.g., teasing confidante, sworn partner)'],
                                        ['trustTone', 'Trust tone (e.g., effortless warmth, guarded respect)'],
                                        ['nicknames', 'Shared nicknames'],
                                        ['sharedRituals', 'Shared rituals / habits'],
                                        ['currentBeat', 'Current story beat'],
                                    ].map(([field, placeholder]) => (
                                        <input
                                            key={field}
                                            className="gc-input"
                                            placeholder={placeholder}
                                            value={bondDraft[field]}
                                            onChange={(e) => setBondDraft((prev) => ({ ...prev, [field]: e.target.value }))}
                                        />
                                    ))}
                                    <button type="button" className="gc-btn" onClick={handleSaveBond}>SAVE BOND</button>
                                </div>
                            )}

                            {/* Pillar item list (LIVE stratum) */}
                            {openedNode.kind === 'pillar' && pillarItems.live.map((item) => {
                                const shardId = `shard_${openedNode.id}_${item.id}`;
                                const isNpcItem = openedNode.id === 'lore' && item.category === 'npc';
                                return (
                                    <div key={item.id} className="gc-card" style={{ borderColor: `${openedNode.color}44`, cursor: nodeMap.has(shardId) ? 'pointer' : 'default', opacity: item.enabled === false ? 0.55 : 1 }} onClick={() => nodeMap.has(shardId) && focusNode(shardId)}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                <span className="gc-mono" style={{ fontSize: 11, fontWeight: 700, color: openedNode.color }}>{item.title}</span>
                                                {openedNode.id === 'lore' && (
                                                    <span className="gc-mono" style={{ fontSize: 8.5, padding: '1px 5px', borderRadius: 4, border: `1px solid ${isNpcItem && item.linkedCharacterId ? '#FFD54F' : 'rgba(255,255,255,0.2)'}`, color: isNpcItem && item.linkedCharacterId ? '#FFD54F' : 'inherit' }}>
                                                        {String(item.category || 'canon').toUpperCase()}{item.linkedCharacterId ? ' · LINKED' : ''}
                                                    </span>
                                                )}
                                            </div>
                                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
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
                                                {openedNode.id === 'journal' && character && typeof host?.soulDeleteJournal === 'function' && (
                                                    <button type="button" className="gc-btn gc-btn-danger" style={{ padding: '2px 6px' }} onClick={() => host.soulDeleteJournal(character.id, item.rawId || item.id)}>
                                                        <TrashIcon size={11} />
                                                    </button>
                                                )}
                                                {openedNode.id === 'lore' && character && (
                                                    <>
                                                        {isNpcItem && (item.linkedCharacterId ? (
                                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 6px', fontSize: 9, color: '#FFD54F', borderColor: '#FFD54F66' }} onClick={() => { onSelectCharacter?.(item.linkedCharacterId); setOpenedId(''); }}>
                                                                <LinkIcon size={10} /> OPEN
                                                            </button>
                                                        ) : (
                                                            <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 6px', fontSize: 9, color: '#FFD54F', borderColor: '#FFD54F66' }} onClick={() => handleOpenBirthForLoreItem(item)}>
                                                                AWAKEN
                                                            </button>
                                                        ))}
                                                        <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 6px', fontSize: 9 }} onClick={() => handleToggleLoreEnabled(item)}>
                                                            {item.enabled === false ? 'ON' : 'OFF'}
                                                        </button>
                                                        <button type="button" className="gc-btn gc-btn-danger" style={{ padding: '2px 6px' }} onClick={() => host.soulDeleteLore?.(character.id, item.rawId || item.id)}>
                                                            <TrashIcon size={11} />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        <div className="gc-mono" style={{ fontSize: 10.5, color: 'var(--gc-text-dim)', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
                                            {String(item.content || '')}
                                        </div>
                                        {openedNode.id === 'lore' && (item.secondaryKeys?.length > 0 || item.sticky > 0 || item.cooldown > 0) && (
                                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                                                {(item.secondaryKeys || []).map((sk) => (
                                                    <span key={sk} className="gc-mono" style={{ fontSize: 8.5, padding: '1px 5px', borderRadius: 4, border: '1px solid rgba(255,213,79,0.35)', color: '#FFD54F' }}>AND:{sk}</span>
                                                ))}
                                                {item.sticky > 0 && <span className="gc-mono" style={{ fontSize: 8.5, opacity: 0.7 }}>sticky:{item.sticky}</span>}
                                                {item.cooldown > 0 && <span className="gc-mono" style={{ fontSize: 8.5, opacity: 0.7 }}>cd:{item.cooldown}</span>}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {/* ARCHIVE stratum — collapsed, one control, searchable via the filter above */}
                            {openedNode.kind === 'pillar' && pillarItems.isMemories && pillarItems.archived.length > 0 && (
                                <div className="gc-card" style={{ borderColor: `${openedNode.color}33` }}>
                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ width: '100%', justifyContent: 'space-between' }} onClick={() => setArchiveOpen((v) => !v)}>
                                        <span>ARCHIVE ({pillarItems.archived.length})</span>
                                        <span>{archiveOpen ? '▾' : '▸'}</span>
                                    </button>
                                    {archiveOpen && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                                            {pillarItems.archived.map((item) => (
                                                <div key={item.id} className="gc-card" style={{ borderColor: `${openedNode.color}22` }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                                        <span className="gc-mono" style={{ fontSize: 11, fontWeight: 700, color: openedNode.color, opacity: 0.75 }}>{item.title}</span>
                                                        <div style={{ display: 'flex', gap: 4 }}>
                                                            {character && typeof host?.soulUnarchiveMemory === 'function' && (
                                                                <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 6px', fontSize: 9 }} onClick={() => host.soulUnarchiveMemory(character.id, item.rawId || item.id)}>
                                                                    RESURRECT
                                                                </button>
                                                            )}
                                                            {character && (
                                                                <button type="button" className="gc-btn gc-btn-danger" style={{ padding: '2px 6px' }} onClick={() => host.soulDeleteMemory?.(character.id, item.rawId || item.id)}>
                                                                    <TrashIcon size={11} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="gc-mono" style={{ fontSize: 10.5, color: 'var(--gc-text-dim)', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
                                                        {String(item.content || '')}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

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
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <select className="gc-input" style={{ width: 120 }} value={loreCategory} onChange={(e) => setLoreCategory(e.target.value)}>
                                            <option value="canon">Canon</option>
                                            <option value="npc">NPC</option>
                                            <option value="location">Location</option>
                                            <option value="episode">Episode</option>
                                        </select>
                                        <input className="gc-input" style={{ flex: 1 }} placeholder="Title / Name" value={loreName} onChange={(e) => setLoreName(e.target.value)} />
                                    </div>
                                    <input className="gc-input" placeholder="Trigger keys (comma-separated)" value={loreKey} onChange={(e) => setLoreKey(e.target.value)} />
                                    <input className="gc-input" placeholder="Secondary AND keys (optional, comma-separated)" value={loreSecondaryKey} onChange={(e) => setLoreSecondaryKey(e.target.value)} />
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        <input className="gc-input" placeholder="Sticky turns (optional)" value={loreSticky} onChange={(e) => setLoreSticky(e.target.value)} />
                                        <input className="gc-input" placeholder="Cooldown turns (optional)" value={loreCooldown} onChange={(e) => setLoreCooldown(e.target.value)} />
                                    </div>
                                    {loreCategory === 'npc' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            <TagAutocompleteField placeholder="NPC Core Appearance lock (optional tags)" value={loreCoreAppearance} onChange={(e) => setLoreCoreAppearance(e.target.value)} />
                                            <TagAutocompleteField placeholder="NPC Default Outfit (optional)" value={loreDefaultOutfit} onChange={(e) => setLoreDefaultOutfit(e.target.value)} />
                                        </div>
                                    )}
                                    {loreCategory === 'location' && (
                                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                            <input className="gc-input" style={{ flex: 1 }} placeholder="Visual anchors for Set Dresser (optional)" value={loreVisualAnchors} onChange={(e) => setLoreVisualAnchors(e.target.value)} />
                                            <label className="gc-mono" style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                <input type="checkbox" checked={loreIndoor} onChange={(e) => setLoreIndoor(e.target.checked)} /> Indoor
                                            </label>
                                        </div>
                                    )}
                                    <textarea className="gc-textarea" rows={2} placeholder="Lore context injected when triggered..." value={loreBody} onChange={(e) => setLoreBody(e.target.value)} />
                                    <button type="button" className="gc-btn" onClick={handleAddLore}><PlusIcon size={12} /> ADD {loreCategory.toUpperCase()} LORE</button>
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

            <SoulBirthModal
                open={Boolean(birthNpc)}
                npcEntry={birthNpc}
                originCharacter={character}
                host={host}
                onClose={() => setBirthNpc(null)}
                onOpenCharacter={(cid) => onSelectCharacter?.(cid)}
            />
        </div>
    );
}
