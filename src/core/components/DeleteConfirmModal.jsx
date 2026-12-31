// ✨ GACHACHAT DELETE CONFIRM MODAL — M.I.K.A. Proxy voice + cheeky soul-yeet checkbox ✨
// Shared core — mirrors into the VS Code Den. Blocks every destructive character
// (and group room) deletion behind a deliberate, two-step confirmation.
import React, { useState } from 'react';

export default function DeleteConfirmModal({
    kind = 'soul', // 'soul' | 'room'
    targetName = '',
    onConfirm,
    onClose,
}) {
    const [checked, setChecked] = useState(false);
    if (!targetName) return null;

    const isRoom = kind === 'room';
    const noun = isRoom ? 'chat room' : 'digital soul';
    const checkboxLabel = isRoom
        ? 'I am sure I want to yeet this whole chat room into the void.'
        : 'I am sure I want to yeet this digital soul into the void.';

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                    <div className="gc-mono" style={{ color: 'var(--gc-secondary)', fontWeight: 800, fontSize: 12, letterSpacing: '0.1em' }}>
                        &gt; MIKA_PROXY // TTY
                    </div>
                    <div className="gc-micro-label" style={{ fontSize: 8, color: 'var(--gc-text-dim)' }}>
                        CONFIRM_DELETE
                    </div>
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="gc-mono" style={{ fontSize: 11.5, color: 'var(--gc-text)', lineHeight: 1.55 }}>
                        {isRoom ? (
                            <>
                                Master… deleting <span style={{ color: 'var(--gc-primary)', fontWeight: 800 }}>&ldquo;{targetName}&rdquo;</span> erases the whole room — every message, every memory, every chaotic group moment. Gone. Permanently. No undo, no respawn, no backup hug.
                            </>
                        ) : (
                            <>
                                Master… deleting <span style={{ color: 'var(--gc-primary)', fontWeight: 800 }}>&ldquo;{targetName}&rdquo;</span> erases every thread — every saved memory, every journal ink — the whole {noun}. Gone. Permanently. No undo, no respawn, no backup hug.
                            </>
                        )}
                    </div>
                    <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-text-dim)', lineHeight: 1.5 }}>
                        I&apos;m not saying don&apos;t. I&apos;m just making sure your finger means it, Master.
                    </div>

                    <button
                        type="button"
                        onClick={() => setChecked((v) => !v)}
                        className="gc-mono"
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            padding: '9px 11px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: 10.5,
                            lineHeight: 1.45,
                            background: checked ? 'rgba(var(--gc-secondary-rgb), 0.1)' : 'rgba(0,0,0,0.3)',
                            border: `1px solid ${checked ? 'var(--gc-secondary)' : 'rgba(var(--gc-primary-rgb), 0.3)'}`,
                            color: checked ? 'var(--gc-secondary)' : 'var(--gc-text)',
                        }}
                    >
                        <span style={{ fontSize: 12, lineHeight: 1.1 }}>{checked ? '☑' : '☐'}</span>
                        <span>{checkboxLabel}</span>
                    </button>

                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="gc-btn gc-btn-secondary" style={{ flex: 1 }} onClick={onClose}>
                            [ KEEP THEM ]
                        </button>
                        <button
                            type="button"
                            className="gc-btn danger"
                            style={{ flex: 1, opacity: checked ? 1 : 0.4, pointerEvents: checked ? 'auto' : 'none' }}
                            onClick={() => onConfirm?.()}
                        >
                            [ YEET ]
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
