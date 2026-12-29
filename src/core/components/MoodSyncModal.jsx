// ✨ GACHACHAT NEURAL MOOD SYNC MODAL — Stylized like GachaSwipe's Sync popup ✨
// Strictly display-only (MOOD_AFFECTS_PROMPT = false). Zero prompt interference.
import React from 'react';
import { getMoodMeta, MOOD_KEYS } from '../engines/moodEngine.js';
import { CloseIcon } from './Icons.jsx';

export default function MoodSyncModal({
    character = null,
    activeMood = 'CALM',
    host,
    onClose,
}) {
    const meta = getMoodMeta(activeMood);
    const pct = Number(meta.intensity) || 50;

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div
                className="gc-modal-card"
                style={{
                    maxWidth: 380,
                    borderColor: meta.color,
                    boxShadow: `0 0 38px ${meta.color}44, inset 0 0 22px ${meta.color}12`,
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${meta.color}44` }}>
                    <div className="gc-mono" style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '0.1em', color: meta.color, textShadow: `0 0 12px ${meta.color}77` }}>
                        &gt; NEURAL_MOOD_SYNC // {String(character?.name || 'CHAR').toUpperCase()}
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={onClose}><CloseIcon size={13} /></button>
                </div>

                <div className="gc-scroll" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
                    {/* Pulsing Sync-style radial mood orb */}
                    <div
                        style={{
                            width: 112,
                            height: 112,
                            borderRadius: '50%',
                            border: `2px solid ${meta.color}`,
                            background: `radial-gradient(circle at 38% 35%, ${meta.color}55 0%, ${meta.color}18 55%, rgba(4,12,8,0.9) 100%)`,
                            boxShadow: `0 0 28px ${meta.color}55, inset 0 0 18px ${meta.color}33`,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 2,
                        }}
                    >
                        <div className="gc-mono" style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', color: '#FFFFFF', textShadow: `0 0 10px ${meta.color}` }}>
                            {meta.label}
                        </div>
                        <div className="gc-mono" style={{ fontSize: 10, color: meta.color, opacity: 0.9 }}>
                            {pct}%
                        </div>
                    </div>

                    <div style={{ width: '100%' }}>
                        <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', border: `1px solid ${meta.color}33` }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: `linear-gradient(90deg, ${meta.color}99, ${meta.color})`, boxShadow: `0 0 12px ${meta.color}` }} />
                        </div>
                        <div className="gc-mono" style={{ fontSize: 11, color: 'rgba(235,245,238,0.88)', textAlign: 'center', marginTop: 10, lineHeight: 1.45 }}>
                            {meta.desc || 'Passive display mood reflecting the vibe of the moment.'}
                        </div>
                    </div>

                    <div className="gc-mono" style={{ fontSize: 9, letterSpacing: '0.1em', padding: '4px 10px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.16)', color: 'var(--gc-text-dim)' }}>
                        DISPLAY ONLY · ZERO PROMPT INTERFERENCE
                    </div>

                    <div style={{ width: '100%' }}>
                        <div className="gc-micro-label" style={{ marginBottom: 6 }}>&gt; SET_MOOD_OVERRIDE</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                            {MOOD_KEYS.map((k) => {
                                const m = getMoodMeta(k);
                                const active = k === meta.label;
                                return (
                                    <button
                                        key={k}
                                        type="button"
                                        className="gc-mono"
                                        onClick={() => {
                                            if (character) host.updateCharacter?.(character.id, { mood: k });
                                            onClose?.();
                                        }}
                                        style={{
                                            cursor: 'pointer',
                                            padding: '6px 4px',
                                            borderRadius: 6,
                                            fontSize: 9.2,
                                            fontWeight: 800,
                                            letterSpacing: '0.06em',
                                            color: active ? '#040D08' : m.color,
                                            border: `1px solid ${m.color}${active ? '' : '55'}`,
                                            background: active ? m.color : `${m.color}12`,
                                            boxShadow: active ? `0 0 12px ${m.color}77` : 'none',
                                        }}
                                    >
                                        {m.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
