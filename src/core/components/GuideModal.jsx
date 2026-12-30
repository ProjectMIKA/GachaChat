// ✨ GACHACHAT & DEN GETTING STARTED / TUTORIAL + CHANGELOG MODAL ✨
// Styled after GachaSwipe's M.I.K.A. Proxy cyber-terminal onboarding deck.
import React, { useEffect, useState } from 'react';
import { GACHACHAT_VERSION, GACHACHAT_WHATS_NEW, GC_GUIDE_STEPS } from '../engines/changelog.js';
import { CloseIcon } from './Icons.jsx';

export default function GuideModal({
    initialTab = 'guide',
    appTitle = 'GACHACHAT',
    version = GACHACHAT_VERSION,
    onClose,
}) {
    const [mode, setMode] = useState(initialTab === 'changelog' ? 'changelog' : 'guide');
    const [stepIdx, setStepIdx] = useState(0);
    const [typedText, setTypedText] = useState('');
    const [typingDone, setTypingDone] = useState(false);

    const step = GC_GUIDE_STEPS[stepIdx] || GC_GUIDE_STEPS[0];
    const progressPct = Math.round(((stepIdx + 1) / GC_GUIDE_STEPS.length) * 100);

    useEffect(() => {
        if (mode !== 'guide') return undefined;
        const full = step.body || '';
        let pos = 0;
        setTypedText('');
        setTypingDone(false);
        const timer = setInterval(() => {
            pos = Math.min(full.length, pos + 14);
            setTypedText(full.slice(0, pos));
            if (pos >= full.length) {
                setTypingDone(true);
                clearInterval(timer);
            }
        }, 16);
        return () => clearInterval(timer);
    }, [stepIdx, mode, step.body]);

    const skipTyping = () => {
        if (!typingDone) {
            setTypedText(step.body || '');
            setTypingDone(true);
        }
    };

    return (
        <div className="gc-modal-backdrop" onClick={onClose} style={{ zIndex: 10050 }}>
            <div
                className="gc-modal-card"
                onClick={(e) => e.stopPropagation()}
                style={{
                    maxWidth: 540,
                    borderColor: mode === 'guide' ? step.color : 'var(--gc-primary)',
                    boxShadow: `0 0 36px ${mode === 'guide' ? `${step.color}38` : 'rgba(var(--gc-primary-rgb),0.28)'}`,
                }}
            >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                        <div className="gc-mono" style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: '0.1em', color: mode === 'guide' ? step.color : 'var(--gc-primary)' }}>
                            🐾 M.I.K.A. PROXY // {appTitle} v{version}
                        </div>
                        <div className="gc-mono" style={{ fontSize: 9, color: 'var(--gc-text-dim)', marginTop: 2 }}>
                            {mode === 'guide' ? `> ${step.subtitle}` : '> TRANSMISSION_LOG // WHATS_NEW'}
                        </div>
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={onClose} title="Close">
                        <CloseIcon size={13} />
                    </button>
                </div>

                {/* Mode Switch Tabs */}
                <div style={{ display: 'flex', gap: 6, padding: '10px 16px 6px' }}>
                    <button
                        type="button"
                        className={`gc-tab-pill ${mode === 'guide' ? 'active' : ''}`}
                        onClick={() => setMode('guide')}
                    >
                        &gt; GETTING_STARTED
                    </button>
                    <button
                        type="button"
                        className={`gc-tab-pill ${mode === 'changelog' ? 'active' : ''}`}
                        onClick={() => setMode('changelog')}
                    >
                        &gt; WHATS_NEW [v{version}]
                    </button>
                </div>

                {mode === 'guide' ? (
                    <>
                        <div className="gc-scroll" style={{ padding: '10px 18px 16px', maxHeight: '56vh' }} onClick={skipTyping}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                                <span style={{ fontSize: 22, filter: `drop-shadow(0 0 8px ${step.color})` }}>{step.icon}</span>
                                <span className="gc-mono" style={{ fontSize: 13.5, fontWeight: 900, color: step.color, letterSpacing: '0.07em' }}>
                                    &gt; {step.title}
                                </span>
                            </div>
                            <div
                                className="gc-mono"
                                style={{
                                    fontSize: 11.5,
                                    lineHeight: 1.65,
                                    color: 'var(--gc-text)',
                                    whiteSpace: 'pre-wrap',
                                    minHeight: 130,
                                    padding: '10px 12px',
                                    borderRadius: 8,
                                    background: 'rgba(0,0,0,0.35)',
                                    border: `1px solid ${step.color}38`,
                                }}
                            >
                                {typedText}
                                {!typingDone && <span style={{ color: step.color }}>▌</span>}
                            </div>

                            {/* Quick-Jump Step Tiles */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 6, marginTop: 12 }}>
                                {GC_GUIDE_STEPS.map((s, idx) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setStepIdx(idx); }}
                                        className="gc-mono"
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            padding: '7px 8px',
                                            borderRadius: 6,
                                            cursor: 'pointer',
                                            fontSize: 9,
                                            fontWeight: 800,
                                            textAlign: 'left',
                                            border: `1px solid ${idx === stepIdx ? s.color : `${s.color}40`}`,
                                            borderLeft: `3px solid ${s.color}`,
                                            background: idx === stepIdx ? `${s.color}20` : 'rgba(0,0,0,0.35)',
                                            color: s.color,
                                        }}
                                    >
                                        <span>{s.icon}</span>
                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div style={{ height: 3, background: 'rgba(255,255,255,0.06)' }}>
                            <div style={{ height: '100%', width: `${progressPct}%`, background: step.color, transition: 'width 0.3s ease', boxShadow: `0 0 8px ${step.color}` }} />
                        </div>

                        {/* Navigation */}
                        <div style={{ display: 'flex', gap: 8, padding: '12px 16px', background: 'rgba(0,0,0,0.3)' }}>
                            {stepIdx > 0 && (
                                <button type="button" className="gc-btn gc-btn-ghost" style={{ flex: 1 }} onClick={() => setStepIdx((i) => Math.max(0, i - 1))}>
                                    &lt; BACK
                                </button>
                            )}
                            <button
                                type="button"
                                className="gc-btn"
                                style={{ flex: 2, borderColor: step.color, color: step.color }}
                                onClick={() => {
                                    if (!typingDone) {
                                        skipTyping();
                                        return;
                                    }
                                    if (stepIdx < GC_GUIDE_STEPS.length - 1) setStepIdx((i) => i + 1);
                                    else onClose?.();
                                }}
                            >
                                {!typingDone ? 'SKIP TYPING' : (stepIdx < GC_GUIDE_STEPS.length - 1 ? 'NEXT >' : 'GOT IT — ENTER DECK')}
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="gc-scroll" style={{ padding: '10px 16px 16px', maxHeight: '60vh', display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {GACHACHAT_WHATS_NEW.map((entry) => (
                                <div
                                    key={entry.version}
                                    className="gc-card"
                                    style={{ borderColor: `${entry.color}55`, background: 'rgba(0,0,0,0.35)' }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                                        <span className="gc-mono" style={{ fontSize: 11.5, fontWeight: 900, color: entry.color }}>
                                            {entry.icon} v{entry.version} // {entry.title}
                                        </span>
                                        <span className="gc-mono" style={{ fontSize: 9, color: 'var(--gc-text-dim)' }}>{entry.date}</span>
                                    </div>
                                    <div className="gc-mono" style={{ fontSize: 10.8, lineHeight: 1.58, color: 'var(--gc-text)', whiteSpace: 'pre-wrap' }}>
                                        {entry.body}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div style={{ display: 'flex', gap: 8, padding: '12px 16px', background: 'rgba(0,0,0,0.3)' }}>
                            <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={onClose}>
                                &gt; ACKNOWLEDGE_UPDATE
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
