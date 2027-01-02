// ✨ GACHACHAT M.E.O.W._DIAGNOSTIC MODAL — Pixel-faithful to GachaSwipe (NO P.A.W.S.) ✨
import React, { useEffect, useMemo, useState } from 'react';
import {
    computeMeowDiagnostic,
    MEOW_PERIOD_LABELS,
    MEOW_PERIODS,
    normalizeMeowRoutine,
} from '../engines/meowEngine.js';
import { CalendarIcon, CloseIcon, RefreshIcon, ShirtIcon } from './Icons.jsx';

export default function MeowDiagnosticModal({ character, lorebook = [], meowCompiling = false, host, onClose }) {
    const [tab, setTab] = useState('diagnostic');
    const [pinInput, setPinInput] = useState('');
    const [closetInput, setClosetInput] = useState(character?.meowClosetOverride || '');
    const [dayEdit, setDayEdit] = useState('weekday');
    const [isCompiling, setIsCompiling] = useState(false);

    const diag = useMemo(() => computeMeowDiagnostic(character), [character]);
    const [draftRoutine, setDraftRoutine] = useState(() => normalizeMeowRoutine(character?.meowRoutine));
    const busy = Boolean(isCompiling || meowCompiling);

    useEffect(() => {
        setDraftRoutine(normalizeMeowRoutine(character?.meowRoutine));
    }, [character?.id, character?.meowRoutine?.compiledAt]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        setClosetInput(character?.meowClosetOverride || '');
    }, [character?.id, character?.meowClosetOverride]);

    if (!character) return null;

    const handleRecalibrate = async () => {
        if (busy) return;
        setIsCompiling(true);
        try {
            await host.meowCompile?.(character.id);
        } finally {
            setIsCompiling(false);
        }
    };

    const handleSaveRoutine = async () => {
        const occ = String(draftRoutine.occupation || draftRoutine.occupational_status || '').trim();
        const synced = {
            ...draftRoutine,
            occupation: occ,
            occupational_status: occ,
            outfits: {
                work: draftRoutine.outfits?.work || draftRoutine.wardrobe?.work || '',
                casual: draftRoutine.outfits?.casual || draftRoutine.wardrobe?.tops || '',
                sleep: draftRoutine.outfits?.sleep || draftRoutine.wardrobe?.sleepwear || '',
            },
            wardrobe: {
                ...(draftRoutine.wardrobe || {}),
                tops: draftRoutine.wardrobe?.tops || draftRoutine.outfits?.casual || '',
                work: draftRoutine.outfits?.work || draftRoutine.wardrobe?.work || '',
                sleepwear: draftRoutine.outfits?.sleep || draftRoutine.wardrobe?.sleepwear || '',
            },
            compiledAt: Date.now(),
        };
        await host.meowUpdateRoutine?.(character.id, synced);
        setTab('diagnostic');
    };

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card gc-meow-card" onClick={(e) => e.stopPropagation()}>
                {/* Header matching GachaSwipe M.E.O.W._DIAGNOSTIC */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 12px', borderBottom: '1px solid rgba(var(--gc-meow-rgb), 0.28)' }}>
                    <div className="gc-mono" style={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.1em', color: 'var(--gc-meow)', textShadow: '0 0 12px rgba(var(--gc-meow-rgb), 0.45)' }}>
                        &gt; M.E.O.W._DIAGNOSTIC
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button type="button" className="gc-circle-btn" title="Recalibrate Schedule" onClick={handleRecalibrate} disabled={busy}>
                            <span style={{ display: 'inline-flex', animation: busy ? 'gcSpin 1s linear infinite' : 'none' }}>
                                <RefreshIcon size={14} />
                            </span>
                        </button>
                        <button type="button" className="gc-circle-btn close" title="Close" onClick={onClose}>
                            <CloseIcon size={14} />
                        </button>
                    </div>
                </div>

                {/* Dark-glass neon 2-tab pill bar (NO flat white buttons, NO P.A.W.S.) */}
                <div style={{ display: 'flex', gap: 8, padding: '12px 16px 6px' }}>
                    <button
                        type="button"
                        onClick={() => setTab('diagnostic')}
                        className="gc-mono"
                        style={{
                            flex: 1,
                            padding: '8px 10px',
                            borderRadius: 6,
                            fontSize: 10.5,
                            fontWeight: 800,
                            letterSpacing: '0.1em',
                            cursor: 'pointer',
                            border: tab === 'diagnostic' ? '1px solid var(--gc-meow)' : '1px dashed rgba(var(--gc-meow-rgb), 0.35)',
                            background: tab === 'diagnostic' ? 'rgba(var(--gc-meow-rgb), 0.14)' : 'rgba(var(--gc-meow-rgb), 0.03)',
                            color: tab === 'diagnostic' ? 'var(--gc-meow)' : 'rgba(255,255,255,0.52)',
                            boxShadow: tab === 'diagnostic' ? '0 0 14px rgba(var(--gc-meow-rgb), 0.25)' : 'none',
                        }}
                    >
                        M.E.O.W.
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('editor')}
                        className="gc-mono"
                        style={{
                            flex: 1,
                            padding: '8px 10px',
                            borderRadius: 6,
                            fontSize: 10.5,
                            fontWeight: 800,
                            letterSpacing: '0.1em',
                            cursor: 'pointer',
                            border: tab === 'editor' ? '1px solid var(--gc-meow)' : '1px dashed rgba(255, 255, 255, 0.22)',
                            background: tab === 'editor' ? 'rgba(var(--gc-meow-rgb), 0.14)' : 'rgba(255, 255, 255, 0.02)',
                            color: tab === 'editor' ? 'var(--gc-meow)' : 'rgba(255,255,255,0.52)',
                        }}
                    >
                        SCHEDULE &amp; CLOSET
                    </button>
                </div>

                <div className="gc-scroll" style={{ padding: '10px 16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {busy && (
                        <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-meow)', padding: '7px 10px', borderRadius: 7, border: '1px solid rgba(var(--gc-meow-rgb), 0.5)', background: 'rgba(var(--gc-meow-rgb), 0.1)', textAlign: 'center', letterSpacing: '0.08em' }}>
                            RECALIBRATING M.E.O.W. ROUTINE FROM PROFILE...
                        </div>
                    )}
                    {tab === 'diagnostic' ? (
                        <>
                            <div className="gc-mono" style={{ fontSize: 11, color: 'rgba(235, 245, 238, 0.72)', lineHeight: 1.5 }}>
                                The Matrix Environment &amp; Occupational Workflow engine is actively syncing{' '}
                                <span style={{ color: 'var(--gc-meow)', fontWeight: 700 }}>{character.name}</span>&apos;s life to your local device clock.
                            </div>

                            {/* > OCCUPATIONAL_STATUS */}
                            <div style={{ background: 'rgba(0, 255, 65, 0.04)', border: '1px solid rgba(var(--gc-meow-rgb), 0.34)', borderRadius: 10, padding: '12px 14px' }}>
                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--gc-meow)', marginBottom: 6 }}>
                                    &gt; OCCUPATIONAL_STATUS
                                </div>
                                <div className="gc-mono" style={{ fontSize: 12, color: '#ECFDF0', lineHeight: 1.55 }}>
                                    {diag.occupation}
                                </div>
                            </div>

                            {/* Unified > ACTIVE_ROUTINE + > LIVE_LOCATION_PING */}
                            <div style={{ background: 'rgba(0, 255, 65, 0.04)', border: '1px solid rgba(var(--gc-meow-rgb), 0.34)', borderRadius: 10, padding: '12px 14px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <span className="gc-mono" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--gc-meow)' }}>
                                        {diag.deviationDetected ? '> EXPECTED_ROUTINE' : '> ACTIVE_ROUTINE'}
                                    </span>
                                    <span style={{ color: 'var(--gc-meow)', opacity: 0.85 }}><CalendarIcon size={13} /></span>
                                </div>

                                <div style={{
                                    borderLeft: '2.5px solid var(--gc-meow)',
                                    paddingLeft: 12,
                                    marginBottom: 12,
                                    fontFamily: 'var(--gc-font-mono)',
                                    fontStyle: 'italic',
                                    fontSize: 12,
                                    color: diag.deviationDetected ? 'rgba(220,235,224,0.45)' : '#ECFDF0',
                                    textDecoration: diag.deviationDetected ? 'line-through' : 'none',
                                    lineHeight: 1.55,
                                }}>
                                    &ldquo;{diag.expectedRoutine}&rdquo;
                                </div>

                                {diag.deviationDetected && (
                                    <div className="gc-mono" style={{
                                        fontSize: 9.5,
                                        fontWeight: 800,
                                        letterSpacing: '0.12em',
                                        color: '#FFB000',
                                        border: '1px solid rgba(255,176,0,0.55)',
                                        background: 'rgba(255,176,0,0.12)',
                                        borderRadius: 6,
                                        padding: '4px 10px',
                                        textAlign: 'center',
                                        marginBottom: 10,
                                        animation: 'gcDeviationPulse 2s infinite',
                                    }}>
                                        DEVIATION DETECTED // {diag.livePingSource}
                                    </div>
                                )}

                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--gc-meow)', marginBottom: 4 }}>
                                    &gt; LIVE_LOCATION_PING
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                    <div className="gc-mono" style={{ fontSize: 11, fontStyle: 'italic', color: diag.deviationDetected ? '#FFD54F' : 'rgba(210, 225, 215, 0.56)' }}>
                                        {diag.livePingText}
                                    </div>
                                    {diag.deviationDetected && (
                                        <button
                                            type="button"
                                            className="gc-btn"
                                            style={{ fontSize: 9, padding: '3px 7px' }}
                                            onClick={() => host.meowSetLiveLocation?.(character.id, null)}
                                        >
                                            RESET
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* > CURRENT_ATTIRE */}
                            <div style={{ background: 'rgba(0, 255, 65, 0.04)', border: '1px solid rgba(var(--gc-meow-rgb), 0.34)', borderRadius: 10, padding: '12px 14px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <span className="gc-mono" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--gc-meow)' }}>
                                        &gt; CURRENT_ATTIRE
                                    </span>
                                    <span style={{ color: 'var(--gc-meow)', opacity: 0.85 }}><ShirtIcon size={13} /></span>
                                </div>
                                <div style={{ borderLeft: '2.5px solid var(--gc-meow)', paddingLeft: 12 }}>
                                    <div className="gc-mono" style={{ fontSize: 12, fontStyle: 'italic', color: '#ECFDF0', lineHeight: 1.5, marginBottom: 6 }}>
                                        Wearing: [ {diag.wearing} ]
                                    </div>
                                    <div className="gc-mono" style={{ fontSize: 11, fontStyle: 'italic', color: 'rgba(210,225,215,0.68)' }}>
                                        Undergarments: <span style={{ color: '#FF0055', fontWeight: 700 }}>{diag.undergarmentsText}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', display: 'flex', justifyContent: 'space-between' }}>
                                <span>// {diag.dayType} · {diag.periodLabel}</span>
                                <span>{isCompiling ? 'RECALIBRATING...' : diag.activity.toUpperCase()}</span>
                            </div>

                            {(() => {
                                const npcList = (Array.isArray(lorebook) && lorebook.length > 0 ? lorebook : (Array.isArray(character?.lorebook) ? character.lorebook : []))
                                    .filter((l) => l && l.category === 'npc');
                                const presentList = Array.isArray(character?.scenePresence?.presentNpcs) ? character.scenePresence.presentNpcs : [];
                                if (npcList.length === 0 && presentList.length === 0) return null;
                                return (
                                    <div style={{ background: 'rgba(0, 229, 255, 0.05)', border: '1px solid rgba(0, 229, 255, 0.34)', borderRadius: 10, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 7 }}>
                                        <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', color: '#00E5FF' }}>
                                            &gt; IN_SCENE_CO-STARS (2-CHAR PHOTO)
                                        </div>
                                        <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', lineHeight: 1.4 }}>
                                            Pin a recurring NPC into the current 1-on-1 scene for 2-character photos (keeps 1-on-1 chat separate from Group Chats).
                                        </div>
                                        {npcList.map((npc) => {
                                            const low = String(npc.name || '').trim().toLowerCase();
                                            const activeEntry = presentList.find((p) => (p.loreId && p.loreId === npc.id) || (low && String(p.name || '').toLowerCase() === low));
                                            const inScene = Boolean(activeEntry);
                                            return (
                                                <div key={npc.id || npc.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '5px 8px', borderRadius: 6, background: 'rgba(0,0,0,0.28)', border: `1px solid ${inScene ? 'rgba(0,229,255,0.5)' : 'rgba(255,255,255,0.08)'}` }}>
                                                    <div className="gc-mono" style={{ minWidth: 0, overflow: 'hidden' }}>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: inScene ? '#00E5FF' : '#ECFDF0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                            {npc.name}{activeEntry?.source === 'oob' ? ' [AUTO]' : (activeEntry?.source === 'pinned' ? ' [PINNED]' : '')}
                                                        </div>
                                                        {npc.npcProfile?.role && <div style={{ fontSize: 9, opacity: 0.65 }}>{npc.npcProfile.role}</div>}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className={`gc-btn ${inScene ? '' : 'gc-btn-ghost'}`}
                                                        style={{ fontSize: 9, padding: '3px 8px', flexShrink: 0, borderColor: 'rgba(0,229,255,0.5)', color: '#00E5FF' }}
                                                        onClick={() => host.setNpcInScene?.(character.id, npc, !inScene, 'pinned')}
                                                    >
                                                        {inScene ? 'DISMISS' : '+ IN SCENE'}
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}
                        </>
                    ) : (
                        <>
                            {/* Pin Live Location */}
                            <div className="gc-card" style={{ borderColor: 'rgba(var(--gc-meow-rgb), 0.3)' }}>
                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-meow)', marginBottom: 6 }}>
                                    &gt; PIN_LIVE_LOCATION
                                </div>
                                <div style={{ display: 'flex', gap: 6 }}>
                                    <input className="gc-input" placeholder="e.g. Rooftop Arcade, Rainy Cafe..." value={pinInput} onChange={(e) => setPinInput(e.target.value)} />
                                    <button type="button" className="gc-btn" onClick={() => { if (pinInput.trim()) { host.meowSetLiveLocation?.(character.id, { place: pinInput.trim(), source: 'pinned', timestamp: Date.now() }); setPinInput(''); setTab('diagnostic'); } }}>PIN</button>
                                </div>
                            </div>

                            {/* Closet Override */}
                            <div className="gc-card" style={{ borderColor: 'rgba(var(--gc-meow-rgb), 0.3)' }}>
                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-meow)', marginBottom: 6 }}>
                                    &gt; CLOSET_OVERRIDE
                                </div>
                                <div style={{ display: 'flex', gap: 6 }}>
                                    <input className="gc-input" placeholder="Override current outfit tags..." value={closetInput} onChange={(e) => setClosetInput(e.target.value)} />
                                    <button type="button" className="gc-btn" onClick={() => { host.meowSetClosetOverride?.(character.id, closetInput.trim()); setTab('diagnostic'); }}>SET</button>
                                    <button type="button" className="gc-btn gc-btn-ghost" onClick={() => { setClosetInput(''); host.meowSetClosetOverride?.(character.id, ''); }}>CLR</button>
                                </div>
                            </div>

                            {/* Occupation & 6-Block Schedule Editor */}
                            <div className="gc-card" style={{ borderColor: 'rgba(var(--gc-meow-rgb), 0.3)' }}>
                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-meow)', marginBottom: 6 }}>
                                    &gt; OCCUPATION
                                </div>
                                <textarea
                                    className="gc-textarea"
                                    rows={2}
                                    value={draftRoutine.occupation}
                                    onChange={(e) => setDraftRoutine((r) => ({ ...r, occupation: e.target.value }))}
                                />
                                <div style={{ display: 'flex', gap: 6, margin: '10px 0 8px' }}>
                                    <button type="button" className={`gc-tab-pill ${dayEdit === 'weekday' ? 'active' : ''}`} onClick={() => setDayEdit('weekday')}>WEEKDAY</button>
                                    <button type="button" className={`gc-tab-pill ${dayEdit === 'weekend' ? 'active' : ''}`} onClick={() => setDayEdit('weekend')}>WEEKEND</button>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {MEOW_PERIODS.map((p) => (
                                        <div key={p}>
                                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginBottom: 3 }}>
                                                {MEOW_PERIOD_LABELS[p]}
                                            </div>
                                            <input
                                                className="gc-input"
                                                placeholder="Activity..."
                                                value={draftRoutine[dayEdit]?.[p] || ''}
                                                onChange={(e) => setDraftRoutine((r) => ({
                                                    ...r,
                                                    [dayEdit]: { ...r[dayEdit], [p]: e.target.value },
                                                }))}
                                            />
                                            <input
                                                className="gc-input"
                                                style={{ marginTop: 3, fontSize: 10, opacity: 0.85 }}
                                                placeholder="Canonical place (optional, e.g. Cafe, Bedroom)..."
                                                value={draftRoutine.places?.[dayEdit]?.[p] || ''}
                                                onChange={(e) => setDraftRoutine((r) => ({
                                                    ...r,
                                                    places: {
                                                        ...(r.places || {}),
                                                        [dayEdit]: { ...(r.places?.[dayEdit] || {}), [p]: e.target.value },
                                                    },
                                                }))}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: 'var(--gc-meow)', margin: '12px 0 6px' }}>
                                    &gt; OUTFITS (WORK / CASUAL / SLEEP)
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                    {['work', 'casual', 'sleep'].map((slot) => (
                                        <input
                                            key={slot}
                                            className="gc-input"
                                            placeholder={`${slot.toUpperCase()} outfit tags...`}
                                            value={draftRoutine.outfits?.[slot] || ''}
                                            onChange={(e) => setDraftRoutine((r) => ({
                                                ...r,
                                                outfits: { ...(r.outfits || {}), [slot]: e.target.value },
                                                wardrobe: {
                                                    ...(r.wardrobe || {}),
                                                    ...(slot === 'work' ? { work: e.target.value } : {}),
                                                    ...(slot === 'casual' ? { tops: e.target.value } : {}),
                                                    ...(slot === 'sleep' ? { sleepwear: e.target.value } : {}),
                                                },
                                            }))}
                                        />
                                    ))}
                                </div>
                                <button type="button" className="gc-btn" style={{ width: '100%', marginTop: 12 }} onClick={handleSaveRoutine}>
                                    &gt; SAVE_ROUTINE_MATRIX
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
