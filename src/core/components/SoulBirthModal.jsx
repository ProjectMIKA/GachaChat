// ✨ SOUL BIRTH CEREMONY MODAL — Awaken an NPC Lore entry into a full Character Card ✨
// Shared across GachaChat, VS Code Den, and GachaSwipe.
// Flow: explain -> portrait (editable prompt + unlimited retakes) -> forging -> awakened.
import React, { useEffect, useRef, useState } from 'react';
import { buildNpcPortraitPrompt, SOUL_BIRTH_PHASES } from '../engines/soulBirthEngine.js';
import { CloseIcon, RefreshIcon, SoulGemIcon } from './Icons.jsx';
import TagAutocompleteField from './TagAutocompleteField.jsx';

export default function SoulBirthModal({
    open,
    npcEntry,
    originCharacter,
    host,
    onClose,
    onOpenCharacter,
}) {
    const [stage, setStage] = useState('explain'); // 'explain' | 'portrait' | 'forging' | 'awakened'
    const [prompt, setPrompt] = useState('');
    const [negativePrompt, setNegativePrompt] = useState('lowres, bad anatomy, bad hands, text, watermark, blurry');
    const [portraitUrl, setPortraitUrl] = useState('');
    const [generatingPortrait, setGeneratingPortrait] = useState(false);
    const [portraitStatus, setPortraitStatus] = useState('');
    const [portraitError, setPortraitError] = useState('');
    const [retakeCount, setRetakeCount] = useState(0);
    const [forgePhase, setForgePhase] = useState('awakening');
    const [forgeStream, setForgeStream] = useState('');
    const [forgeError, setForgeError] = useState('');
    const [bornCharacter, setBornCharacter] = useState(null);
    const abortRef = useRef(null);

    useEffect(() => {
        if (!open || !npcEntry) return;
        setStage('explain');
        setPrompt(buildNpcPortraitPrompt(npcEntry));
        setNegativePrompt('lowres, bad anatomy, bad hands, text, watermark, blurry');
        setPortraitUrl('');
        setGeneratingPortrait(false);
        setPortraitStatus('');
        setPortraitError('');
        setRetakeCount(0);
        setForgePhase('awakening');
        setForgeStream('');
        setForgeError('');
        setBornCharacter(null);
    }, [open, npcEntry]);

    useEffect(() => () => {
        if (abortRef.current) {
            try { abortRef.current.abort(); } catch { /* ignore */ }
            abortRef.current = null;
        }
    }, []);

    if (!open || !npcEntry) return null;

    const handleCancel = () => {
        if (abortRef.current) {
            try { abortRef.current.abort(); } catch { /* ignore */ }
            abortRef.current = null;
        }
        onClose?.();
    };

    const handleGeneratePortrait = async () => {
        if (!host?.generateNpcPortrait) {
            setPortraitError('Image generator is unavailable on this host.');
            return;
        }
        if (abortRef.current) {
            try { abortRef.current.abort(); } catch { /* ignore */ }
        }
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        setGeneratingPortrait(true);
        setPortraitError('');
        setPortraitStatus('Summoning portrait...');
        try {
            const dataUrl = await host.generateNpcPortrait({
                prompt,
                negativePrompt,
                signal: ctrl.signal,
                onProgress: (status, step, total) => {
                    const pct = total > 0 ? ` (${Math.round((step / total) * 100)}%)` : '';
                    setPortraitStatus(`${status || 'Rendering'}${pct}`);
                },
            });
            if (!ctrl.signal.aborted && dataUrl) {
                setPortraitUrl(dataUrl);
                setRetakeCount((c) => c + 1);
                setPortraitStatus('');
            }
        } catch (err) {
            if (!ctrl.signal.aborted) {
                setPortraitError(String(err?.message || err || 'Portrait generation failed.'));
                setPortraitStatus('');
            }
        } finally {
            if (abortRef.current === ctrl) abortRef.current = null;
            setGeneratingPortrait(false);
        }
    };

    const handleForgeSoul = async () => {
        if (!host?.promoteNpcToCharacter) {
            setForgeError('Soul Birth is unavailable on this host.');
            return;
        }
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        setStage('forging');
        setForgePhase('awakening');
        setForgeStream('');
        setForgeError('');
        try {
            const res = await host.promoteNpcToCharacter({
                originCharId: originCharacter?.id || '',
                loreEntryId: npcEntry.id,
                portraitDataUrl: portraitUrl,
                signal: ctrl.signal,
                onProgress: (phase) => setForgePhase(String(phase || 'forging')),
                onDelta: (chunk) => setForgeStream((prev) => (prev + String(chunk || '')).slice(-600)),
            });
            if (ctrl.signal.aborted) return;
            if (!res?.ok || !res.character) {
                setForgeError(res?.error || 'Could not forge soul card.');
                return;
            }
            setBornCharacter(res.character);
            setForgePhase('born');
            setStage('awakened');
        } catch (err) {
            if (!ctrl.signal.aborted) {
                setForgeError(String(err?.message || err || 'Soul forging failed.'));
            }
        } finally {
            if (abortRef.current === ctrl) abortRef.current = null;
        }
    };

    const currentPhaseIdx = Math.max(0, SOUL_BIRTH_PHASES.findIndex((p) => p.id === forgePhase));
    const accent = originCharacter?.soulAccent || '#FFD54F';
    const primary = originCharacter?.soulColor || '#00FF41';

    return (
        <div
            className="sg-birth-backdrop"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(2, 6, 12, 0.82)',
                backdropFilter: 'blur(12px)',
                padding: 16,
            }}
        >
            <div
                className="sg-birth-modal"
                style={{
                    width: '100%',
                    maxWidth: 560,
                    maxHeight: '90vh',
                    overflowY: 'auto',
                    borderRadius: 16,
                    border: `1px solid ${accent}66`,
                    background: 'linear-gradient(160deg, rgba(12, 18, 28, 0.96), rgba(6, 10, 18, 0.98))',
                    boxShadow: `0 0 42px ${primary}28, 0 0 18px ${accent}22`,
                    padding: 20,
                    color: '#e8f5e9',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ color: accent, display: 'inline-flex' }}><SoulGemIcon size={18} color={primary} accent={accent} /></span>
                        <div>
                            <div style={{ fontSize: 11, letterSpacing: '0.16em', color: accent, opacity: 0.9 }}>SOUL BIRTH CEREMONY</div>
                            <div style={{ fontSize: 17, fontWeight: 700 }}>{npcEntry.name}</div>
                        </div>
                    </div>
                    <button type="button" className="gc-btn gc-btn-ghost" onClick={handleCancel} aria-label="Close">
                        <CloseIcon size={16} />
                    </button>
                </div>

                {stage === 'explain' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ fontSize: 13.5, lineHeight: 1.55, opacity: 0.92 }}>
                            Awakening <strong>{npcEntry.name}</strong> branches this recurring NPC out of{' '}
                            <strong>{originCharacter?.name || 'your companion'}</strong>&apos;s Lore into their own full,
                            playable Character Card — while keeping both souls permanently linked.
                        </div>
                        <div style={{ display: 'grid', gap: 8, padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', fontSize: 12.5 }}>
                            <div><strong style={{ color: accent }}>1. Portrait Studio First</strong> — Generate their avatar from established appearance tags, tweak the prompt, and do unlimited <em>Retakes</em> until it feels right.</div>
                            <div><strong style={{ color: primary }}>2. LLM Soul Forging</strong> — Distills their rolling NPC profile, personality, and shared history into a complete Character Card.</div>
                            <div><strong style={{ color: '#7dd3fc' }}>3. Bidirectional Soul Link</strong> — Links both characters so canonical appearance, outfit, location, and story beat stay live inside 1-on-1 chats.</div>
                        </div>
                        {npcEntry.npcProfile?.coreAppearance && (
                            <div style={{ fontSize: 11.5, padding: 10, borderRadius: 8, background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                <span style={{ color: accent }}>APPEARANCE LOCK: </span>
                                {npcEntry.npcProfile.coreAppearance}
                            </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                            <button type="button" className="gc-btn gc-btn-ghost" onClick={handleCancel}>CANCEL</button>
                            <button
                                type="button"
                                className="gc-btn"
                                style={{ borderColor: accent, color: accent }}
                                onClick={() => setStage('portrait')}
                            >
                                BEGIN PORTRAIT STUDIO →
                            </button>
                        </div>
                    </div>
                )}

                {stage === 'portrait' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                            <div
                                style={{
                                    width: 150,
                                    height: 190,
                                    flexShrink: 0,
                                    borderRadius: 12,
                                    overflow: 'hidden',
                                    border: `1px solid ${portraitUrl ? accent : 'rgba(255,255,255,0.16)'}`,
                                    background: 'rgba(0,0,0,0.4)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    textAlign: 'center',
                                    padding: portraitUrl ? 0 : 10,
                                    fontSize: 11.5,
                                    color: 'rgba(255,255,255,0.65)',
                                }}
                            >
                                {portraitUrl ? (
                                    <img src={portraitUrl} alt={npcEntry.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <span>{generatingPortrait ? (portraitStatus || 'Rendering...') : 'No portrait yet.\nClick Generate below.'}</span>
                                )}
                            </div>
                            <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <label style={{ fontSize: 11, letterSpacing: '0.1em', color: accent }}>PORTRAIT PROMPT</label>
                                <TagAutocompleteField
                                    multiline
                                    rows={4}
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    disabled={generatingPortrait}
                                />
                                <label style={{ fontSize: 10.5, letterSpacing: '0.1em', opacity: 0.72 }}>NEGATIVE PROMPT</label>
                                <input
                                    className="gc-input"
                                    value={negativePrompt}
                                    onChange={(e) => setNegativePrompt(e.target.value)}
                                    disabled={generatingPortrait}
                                />
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                                    <button
                                        type="button"
                                        className="gc-btn"
                                        onClick={handleGeneratePortrait}
                                        disabled={generatingPortrait}
                                        style={{ borderColor: primary, color: primary }}
                                    >
                                        <RefreshIcon size={13} />{' '}
                                        {generatingPortrait ? 'RENDERING...' : (retakeCount > 0 ? `RETAKE (#${retakeCount + 1})` : 'GENERATE PORTRAIT')}
                                    </button>
                                    {portraitStatus && !portraitError && (
                                        <span style={{ fontSize: 11.5, opacity: 0.8 }}>{portraitStatus}</span>
                                    )}
                                </div>
                                {portraitError && (
                                    <div style={{ fontSize: 11.5, color: '#ff6b6b' }}>{portraitError}</div>
                                )}
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, flexWrap: 'wrap', gap: 8 }}>
                            <button type="button" className="gc-btn gc-btn-ghost" onClick={() => setStage('explain')} disabled={generatingPortrait}>
                                ← BACK
                            </button>
                            <div style={{ display: 'flex', gap: 8 }}>
                                <button type="button" className="gc-btn gc-btn-ghost" onClick={handleCancel}>CANCEL</button>
                                <button
                                    type="button"
                                    className="gc-btn"
                                    onClick={handleForgeSoul}
                                    disabled={generatingPortrait}
                                    style={{ borderColor: accent, color: accent }}
                                >
                                    {portraitUrl ? 'FORGE SOUL →' : 'SKIP PORTRAIT & FORGE →'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {stage === 'forging' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '10px 4px' }}>
                        <div style={{ textAlign: 'center', fontSize: 13, opacity: 0.9 }}>
                            Forging the living soul of <strong style={{ color: accent }}>{npcEntry.name}</strong>…
                        </div>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                            {SOUL_BIRTH_PHASES.map((p, idx) => {
                                const done = idx < currentPhaseIdx || forgePhase === 'born';
                                const active = idx === currentPhaseIdx && !done;
                                return (
                                    <span
                                        key={p.id}
                                        style={{
                                            fontSize: 10.5,
                                            padding: '4px 10px',
                                            borderRadius: 999,
                                            border: `1px solid ${done ? primary : (active ? accent : 'rgba(255,255,255,0.16)')}`,
                                            color: done ? primary : (active ? accent : 'rgba(255,255,255,0.45)'),
                                            background: active ? `${accent}18` : 'transparent',
                                        }}
                                    >
                                        {p.label}
                                    </span>
                                );
                            })}
                        </div>
                        {forgeStream && (
                            <pre
                                style={{
                                    maxHeight: 150,
                                    overflowY: 'auto',
                                    fontSize: 11,
                                    padding: 10,
                                    borderRadius: 8,
                                    background: 'rgba(0,0,0,0.42)',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word',
                                    margin: 0,
                                }}
                            >
                                {forgeStream}
                            </pre>
                        )}
                        {forgeError && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                                <div style={{ fontSize: 12, color: '#ff6b6b' }}>{forgeError}</div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <button type="button" className="gc-btn gc-btn-ghost" onClick={() => setStage('portrait')}>← BACK</button>
                                    <button type="button" className="gc-btn" onClick={handleForgeSoul}>RETRY</button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {stage === 'awakened' && bornCharacter && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center', padding: '6px 0' }}>
                        {bornCharacter.avatarDataUrl && (
                            <img
                                src={bornCharacter.avatarDataUrl}
                                alt={bornCharacter.name}
                                style={{
                                    width: 118,
                                    height: 118,
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    border: `2px solid ${accent}`,
                                    boxShadow: `0 0 24px ${accent}55`,
                                }}
                            />
                        )}
                        <div>
                            <div style={{ fontSize: 10.5, letterSpacing: '0.2em', color: accent }}>SOUL AWAKENED</div>
                            <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>{bornCharacter.name}</div>
                            {bornCharacter.subtitle && (
                                <div style={{ fontSize: 12.5, opacity: 0.78, marginTop: 2 }}>{bornCharacter.subtitle}</div>
                            )}
                        </div>
                        <div style={{ fontSize: 12, padding: '6px 12px', borderRadius: 999, border: `1px solid ${accent}66`, background: `${accent}14`, color: accent }}>
                            Linked to {originCharacter?.name || 'Origin'}
                        </div>
                        <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                            <button type="button" className="gc-btn gc-btn-ghost" onClick={handleCancel}>
                                RETURN TO LORE
                            </button>
                            <button
                                type="button"
                                className="gc-btn"
                                style={{ borderColor: primary, color: primary }}
                                onClick={() => {
                                    onOpenCharacter?.(bornCharacter.id);
                                    onClose?.();
                                }}
                            >
                                OPEN NEW SOUL GEM →
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
