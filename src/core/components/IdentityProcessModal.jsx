// ✨ GACHACHAT SOUL IDENTITY PROCESSOR — EXPLAINER POPUP + TERMINAL PROGRESS OVERLAY ✨
// Modeled on GachaSwipe's conversion terminal — themed with GachaChat/Den theme vars.
// Flow: explain (consent + auto-toggle) → running (progress bar + live stream) → done | error.
import React, { useEffect, useRef, useState } from 'react';
import { CloseIcon, RefreshIcon, SoulGemIcon } from './Icons.jsx';
import { IDENTITY_PROCESS_PHASES, summarizeIdentityReport } from '../engines/identityEngine.js';

function splitStream(raw = '') {
    let thinking = '';
    let clean = String(raw || '');
    clean = clean.replace(
        /<(?:think|thought|reasoning)\b[^>]*>([\s\S]*?)<\/(?:think|thought|reasoning)\s*>/gi,
        (_m, t) => { thinking += `${t}\n`; return ''; },
    );
    const open = clean.match(/<(?:think|thought|reasoning)\b[^>]*>([\s\S]*)$/i);
    if (open && typeof open.index === 'number') {
        thinking += open[1];
        clean = clean.slice(0, open.index);
    }
    return { thinking: thinking.trim(), clean: clean.trim() };
}

function phaseIndex(id) {
    const idx = IDENTITY_PROCESS_PHASES.findIndex((p) => p.id === id);
    return idx < 0 ? 0 : idx;
}

export default function IdentityProcessModal({
    character,
    queueInfo = null,
    autoEnabled = true,
    host,
    onAutoToggle,
    onFinished,
    onCancel,
}) {
    const [phase, setPhase] = useState('explain'); // explain | running | done | error
    const [statusId, setStatusId] = useState('reading');
    const [streamRaw, setStreamRaw] = useState('');
    const [report, setReport] = useState(null);
    const [error, setError] = useState('');
    const abortRef = useRef(null);
    const aliveRef = useRef(true);
    const doneTimerRef = useRef(null);

    useEffect(() => () => {
        aliveRef.current = false;
        if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
        try { abortRef.current?.abort?.(); } catch { /* ignore */ }
    }, []);

    if (!character) return null;

    const advancePhase = (id) => {
        if (!aliveRef.current) return;
        setStatusId((cur) => (phaseIndex(id) >= phaseIndex(cur) ? id : cur));
    };

    const runProcess = async () => {
        if (phase === 'running') return;
        setPhase('running');
        setStatusId('reading');
        setStreamRaw('');
        setReport(null);
        setError('');
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        let res = null;
        try {
            res = await host?.processCharacterIdentity?.(character.id, {
                signal: ctrl.signal,
                onProgress: (id) => advancePhase(id),
                onDelta: (delta) => {
                    if (!aliveRef.current || ctrl.signal.aborted) return;
                    setStreamRaw((cur) => cur + String(delta || ''));
                    advancePhase('extracting');
                },
            });
        } catch (err) {
            res = { ok: false, error: String(err?.message || err || 'process_failed') };
        }
        if (!aliveRef.current || ctrl.signal.aborted) return;
        if (res?.ok) {
            advancePhase('injecting');
            setReport(res.report || null);
            setPhase('done');
            doneTimerRef.current = setTimeout(() => {
                if (aliveRef.current) onFinished?.(res);
            }, 900);
        } else {
            setError(String(res?.error || 'Identity extraction failed.'));
            setPhase('error');
        }
    };

    const handleCancelRunning = () => {
        try { abortRef.current?.abort?.(); } catch { /* ignore */ }
        try { host?.cancelCharacterIdentity?.(character.id); } catch { /* ignore */ }
        if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
        onCancel?.();
    };

    const statusLabel = (phase === 'done'
        ? 'INJECTION COMPLETE'
        : (IDENTITY_PROCESS_PHASES.find((p) => p.id === statusId)?.label || 'PROCESSING'))
        + (queueInfo && queueInfo.total > 1 ? ` · ${queueInfo.index}/${queueInfo.total}` : '');

    // ── EXPLAINER POPUP (consent + auto-toggle) ──────────────────────────────
    if (phase === 'explain') {
        return (
            <div className="gc-modal-backdrop" onClick={onCancel}>
                <div className="gc-modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                        <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13, letterSpacing: '0.1em' }}>
                            <SoulGemIcon size={14} color="var(--gc-primary)" /> &gt; PROCESS_SOUL_IDENTITY
                        </div>
                        <button type="button" className="gc-circle-btn close" onClick={onCancel} title="Cancel">
                            <CloseIcon size={13} />
                        </button>
                    </div>
                    <div className="gc-scroll gc-mono" style={{ padding: 14, fontSize: 10.5, color: 'var(--gc-text)', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ color: 'var(--gc-primary)', fontWeight: 800, fontSize: 11 }}>
                            {character.name.toUpperCase()}
                            {queueInfo && queueInfo.total > 1 ? ` · ${queueInfo.index} OF ${queueInfo.total}` : ''}
                        </div>
                        <div>
                            ONE LLM CALL reads this character&apos;s card (name, bio, personality, scenario, tags) and extracts ONLY their identity data:
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, color: 'var(--gc-text-dim)' }}>
                            <span>&gt; CORE APPEARANCE TAGS — image lock (species, hair, eyes, build)</span>
                            <span>&gt; SOUL GEM — palette + baseline mood</span>
                            <span>&gt; M.E.O.W. — 6-block living schedule compiled</span>
                            <span>&gt; WARDROBE — work / casual / sleep outfit seeds</span>
                        </div>
                        <div style={{ color: 'var(--gc-text-dim)' }}>
                            It never rewrites bio, personality, greetings or chat history — extraction only. Garbage in = nothing changes.
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '7px 9px', borderRadius: 7, border: '1px dashed rgba(var(--gc-primary-rgb), 0.4)', background: 'rgba(var(--gc-primary-rgb), 0.05)' }}>
                            <input
                                type="checkbox"
                                checked={Boolean(autoEnabled)}
                                onChange={(e) => onAutoToggle?.(e.target.checked)}
                                style={{ accentColor: 'var(--gc-primary)' }}
                            />
                            <span style={{ fontSize: 9.5, letterSpacing: '0.06em' }}>
                                PROCESS AUTOMATICALLY FOR EVERY IMPORT
                            </span>
                        </label>
                    </div>
                    <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(var(--gc-primary-rgb), 0.2)', display: 'flex', gap: 8 }}>
                        <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={runProcess}>
                            &gt; PROCESS_IDENTITY
                        </button>
                        <button type="button" className="gc-btn gc-btn-ghost" onClick={onCancel}>CANCEL</button>
                    </div>
                </div>
            </div>
        );
    }

    // ── TERMINAL OVERLAY (running / done / error) ─────────────────────────────
    const pIdx = phase === 'done' ? IDENTITY_PROCESS_PHASES.length - 1 : phaseIndex(statusId);
    const pct = Math.max(8, Math.round(((pIdx + 1) / IDENTITY_PROCESS_PHASES.length) * 100));
    const { thinking, clean } = splitStream(streamRaw);
    const accentColor = phase === 'error' ? '#FF5577' : 'var(--gc-primary)';
    const accentRgb = phase === 'error' ? '255, 85, 119' : 'var(--gc-primary-rgb)';

    return (
        <div
            style={{
                position: 'fixed', inset: 0, zIndex: 10050, isolation: 'isolate',
                background: 'rgba(3, 6, 4, 0.94)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                padding: 20, fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
            }}
        >
            <style>{'@keyframes gcIdPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }'}</style>
            <div
                style={{
                    width: '100%', maxWidth: 430, height: '68vh', maxHeight: 560, minHeight: 340,
                    background: '#050906', border: `1px solid ${accentColor}`, borderRadius: 16,
                    display: 'flex', flexDirection: 'column', overflow: 'hidden',
                    boxShadow: `0 0 32px rgba(${accentRgb}, 0.28), inset 0 0 14px rgba(${accentRgb}, 0.08)`,
                }}
            >
                <div style={{ padding: '13px 16px', background: `rgba(${accentRgb}, 0.1)`, borderBottom: `1px solid rgba(${accentRgb}, 0.3)`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ color: accentColor, fontWeight: 800, fontSize: 12.5, letterSpacing: '0.1em' }}>
                        &gt; PROCESSING_SOUL_MATRIX
                    </div>
                    <span style={{ display: 'inline-flex', animation: phase === 'running' ? 'gcSpin 1s linear infinite' : 'none', color: accentColor }}>
                        <RefreshIcon size={14} />
                    </span>
                </div>

                <div style={{ padding: '9px 16px', background: 'rgba(0,0,0,0.45)', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div style={{ color: accentColor, fontSize: 10.5, fontWeight: 800, letterSpacing: '0.08em', animation: phase === 'running' ? 'gcIdPulse 1.5s ease-in-out infinite' : 'none' }}>
                        [{statusLabel}]
                    </div>
                    <div className="gc-progress-bar">
                        <div
                            className={`gc-progress-fill ${phase === 'running' && pct <= 16 ? 'indeterminate' : ''}`}
                            style={{ width: `${pct}%`, background: accentColor, boxShadow: `0 0 10px ${accentColor}` }}
                        />
                    </div>
                </div>

                <div className="gc-scroll" style={{ flex: 1, padding: '14px 16px', overflowY: 'auto', fontSize: 11, lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    <div style={{ color: 'var(--gc-text-dim)', fontSize: 10, marginBottom: 8 }}>
                        TARGET: {character.name}
                    </div>
                    {thinking && (
                        <div style={{ color: 'var(--gc-secondary)', fontStyle: 'italic', opacity: 0.82, marginBottom: 10 }}>
                            {'[ NEURAL REASONING ]\n'}{thinking}
                        </div>
                    )}
                    <div style={{ color: phase === 'error' ? '#FF5577' : 'var(--gc-primary)', textShadow: '0 0 4px rgba(var(--gc-primary-rgb), 0.25)' }}>
                        {phase === 'error'
                            ? `[ IDENTITY EXTRACTION FAILED ]\n${error}`
                            : phase === 'done'
                                ? `[ INJECTION COMPLETE ]\n${summarizeIdentityReport(report || {}, character.name)}`
                                : (clean || (phase === 'running' ? 'Waiting for neural matrix...' : ''))}
                    </div>
                </div>

                <div style={{ padding: '10px 14px', borderTop: `1px solid rgba(${accentRgb}, 0.22)`, display: 'flex', gap: 8 }}>
                    {phase === 'running' && (
                        <button type="button" className="gc-btn gc-btn-ghost" style={{ flex: 1 }} onClick={handleCancelRunning}>
                            CANCEL
                        </button>
                    )}
                    {phase === 'error' && (
                        <>
                            <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={runProcess}>
                                &gt; RETRY
                            </button>
                            <button type="button" className="gc-btn gc-btn-ghost" onClick={() => onFinished?.({ ok: false })}>
                                SKIP
                            </button>
                        </>
                    )}
                    {phase === 'done' && (
                        <div style={{ flex: 1, textAlign: 'center', color: 'var(--gc-primary)', fontSize: 10, letterSpacing: '0.08em', padding: '6px 0' }}>
                            UPDATING SOUL GEM...
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
