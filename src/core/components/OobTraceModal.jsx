// ✨ GACHACHAT OOB GLASS CHANNEL TRACE MODAL ✨
import React, { useState } from 'react';
import { OOB_TRACE_KIND_LABELS } from '../engines/imageDirector.js';
import { CloseIcon, OobSignalIcon } from './Icons.jsx';

export default function OobTraceModal({ trace = [], title = 'OOB_GLASS_CHANNEL', onClose }) {
    const [expanded, setExpanded] = useState(null);

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card" onClick={(e) => e.stopPropagation()} style={{ borderColor: '#00FFA3' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(0,255,163,0.28)' }}>
                    <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#00FFA3', fontWeight: 800, fontSize: 12, letterSpacing: '0.1em' }}>
                        <OobSignalIcon size={14} /> &gt; {title}
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={onClose}><CloseIcon size={13} /></button>
                </div>
                <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(!trace || trace.length === 0) ? (
                        <div className="gc-mono" style={{ fontSize: 11, color: 'var(--gc-text-dim)' }}>No OOB calls recorded for this message.</div>
                    ) : trace.map((entry, idx) => {
                        const askText = entry.prompt || entry.askHead || '';
                        const replyText = entry.reply || entry.replyHead || '';
                        const attempts = Array.isArray(entry.attempts) ? entry.attempts : [];
                        return (
                            <div key={idx} className="gc-card" style={{ marginBottom: 0, cursor: 'pointer', borderColor: entry.ok === false ? 'rgba(255,51,85,0.45)' : 'rgba(0,255,163,0.32)' }} onClick={() => setExpanded(expanded === idx ? null : idx)}>
                                <div className="gc-mono" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 10.5, fontWeight: 800 }}>
                                    <span style={{ color: entry.ok === false ? '#FF5577' : '#00FFA3' }}>
                                        {OOB_TRACE_KIND_LABELS[entry.kind] || String(entry.kind || 'OOB').toUpperCase()}
                                    </span>
                                    <span style={{ color: 'var(--gc-text-dim)', fontSize: 9.5, textAlign: 'right' }}>
                                        {entry.ok === false ? 'FAIL' : 'OK'} {entry.latencyMs ? `· ${entry.latencyMs}ms` : ''} {entry.model ? `· ${entry.model}` : ''}
                                    </span>
                                </div>
                                {expanded === idx && (
                                    <div className="gc-mono" style={{ marginTop: 8, fontSize: 10, color: 'var(--gc-text)', whiteSpace: 'pre-wrap', lineHeight: 1.45, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        {attempts.length > 0 && (
                                            <div>
                                                <div style={{ color: 'var(--gc-secondary)', fontWeight: 700, marginBottom: 3 }}>[ WATERFALL ATTEMPTS ({attempts.length}) ]</div>
                                                {attempts.map((a, aIdx) => (
                                                    <div key={aIdx} style={{ display: 'flex', justifyContent: 'space-between', gap: 6, fontSize: 9.5, color: a.ok ? '#00FFA3' : '#FF8A9B' }}>
                                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                            #{aIdx + 1} {a.provider ? `${a.provider}:` : ''}{a.model || a.lane || 'unknown'}
                                                        </span>
                                                        <span style={{ flexShrink: 0 }}>
                                                            {a.ok ? 'OK' : (a.error || 'FAIL')}{a.latencyMs ? ` · ${a.latencyMs}ms` : ''}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {askText && (
                                            <div>
                                                <div style={{ color: 'var(--gc-primary)', fontWeight: 700, marginBottom: 2 }}>[ ASK ]</div>
                                                {askText}
                                            </div>
                                        )}
                                        {(replyText || entry.error) && (
                                            <div>
                                                <div style={{ color: entry.ok === false ? '#FF5577' : '#00FFA3', fontWeight: 700, marginBottom: 2 }}>
                                                    {entry.ok === false ? '[ ERROR ]' : '[ REPLY ]'}
                                                </div>
                                                {entry.ok === false ? `${entry.error || 'failed'}${replyText ? `\n${replyText}` : ''}` : replyText}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
