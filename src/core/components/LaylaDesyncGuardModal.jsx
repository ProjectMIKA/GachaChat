// ✨ GACHACHAT LAYLA DESYNC GUARD MODAL — M.I.K.A. Proxy voice + Auto / Manual / Ignore ✨
// Shared core — mirrors into VS Code Den. Fires when a Layla card is missing or a local soul is unlinked.
import React, { useState } from 'react';
import { AlertTriangleIcon } from './Icons.jsx';

function formatProgress(info) {
    if (!info) return 'SYNCING WITH LAYLA...';
    if (info.label) return info.label;
    if (info.phase === 'pulling') return `PULLING MEMORIES (${info.count || 0})...`;
    if (info.phase === 'pushing') return `PUSHING MEMORIES (${info.done || 0}/${info.total || 0})...`;
    return 'SYNCING WITH LAYLA...';
}

export default function LaylaDesyncGuardModal({
    character,
    status = 'unlinked', // 'missing_card' | 'unlinked'
    nameMatches = [],
    host,
    onManualSync,
    onResolved,
    onIgnore,
    onClose,
}) {
    const [running, setRunning] = useState(false);
    const [progress, setProgress] = useState(null);
    const [error, setError] = useState('');

    if (!character) return null;

    const isMissing = status === 'missing_card';
    const matchCount = Array.isArray(nameMatches) ? nameMatches.length : 0;

    const handleAutoSync = async () => {
        if (running) return;
        setRunning(true);
        setError('');
        setProgress({ phase: 'checking', label: 'CHECKING LAYLA ROSTER...' });
        try {
            const res = await host.autoSyncLaylaCard?.(character.id, {
                onProgress: (info) => setProgress(info),
            });
            if (res?.mode === 'ambiguous') {
                setRunning(false);
                onManualSync?.(character, res.query || character.name);
                return;
            }
            if (res?.ok) {
                setRunning(false);
                onResolved?.(res);
                return;
            }
            setError(String(res?.error || 'Auto sync failed. Try Manual Sync instead.'));
        } catch (err) {
            setError(String(err?.message || err || 'Auto sync failed.'));
        } finally {
            setRunning(false);
        }
    };

    const handleIgnore = () => {
        if (running) return;
        host.ignoreLaylaCardSync?.(character.id);
        onIgnore?.(character);
    };

    return (
        <div className="gc-modal-backdrop" style={{ zIndex: 1240 }} onClick={() => { if (!running) onClose?.(); }}>
            <div
                className="gc-modal-card"
                style={{
                    maxWidth: 430,
                    borderColor: isMissing ? '#FF5577' : 'var(--gc-secondary)',
                    boxShadow: isMissing
                        ? '0 0 32px rgba(255, 85, 119, 0.34), 0 18px 48px rgba(0, 0, 0, 0.85)'
                        : '0 0 32px rgba(var(--gc-secondary-rgb), 0.32), 0 18px 48px rgba(0, 0, 0, 0.85)',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${isMissing ? 'rgba(255,85,119,0.35)' : 'rgba(var(--gc-secondary-rgb), 0.3)'}` }}>
                    <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, color: isMissing ? '#FF5577' : 'var(--gc-secondary)', fontWeight: 800, fontSize: 12, letterSpacing: '0.09em' }}>
                        <AlertTriangleIcon size={13} /> &gt; MIKA_PROXY // LAYLA_SYNC_GUARD
                    </div>
                    <div className="gc-micro-label" style={{ fontSize: 8, color: isMissing ? '#FF5577' : 'var(--gc-text-dim)' }}>
                        {isMissing ? 'DESYNC_DETECTED' : 'UNLINKED_SOUL'}
                    </div>
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="gc-mono" style={{ fontSize: 11.5, color: 'var(--gc-text)', lineHeight: 1.55 }}>
                        {isMissing ? (
                            <>
                                Master… I can&apos;t find <span style={{ color: '#FF5577', fontWeight: 800 }}>{character.name}</span>&apos;s linked card in your Layla roster anymore! Without a live card, continuous Layla memory sync can&apos;t keep their memories braided.
                            </>
                        ) : (
                            <>
                                Master… <span style={{ color: 'var(--gc-primary)', fontWeight: 800 }}>{character.name}</span> isn&apos;t linked to a Layla character card yet. Syncing her Layla ID merges your memories (zero duplicates!) and keeps them synced automatically.
                            </>
                        )}
                    </div>

                    <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-text-dim)', lineHeight: 1.48 }}>
                        {matchCount === 1
                            ? `I spotted a matching "${nameMatches[0].name}" card in your Layla roster — AUTO_SYNC will link & merge right away.`
                            : matchCount > 1
                                ? `I found ${matchCount} cards named "${character.name}" in Layla — AUTO_SYNC will open the picker so you choose the right one.`
                                : isMissing
                                    ? 'AUTO_SYNC will restore the card to Layla and backfill local memories, or pick a different card with MANUAL_SYNC.'
                                    : 'AUTO_SYNC will create a matching card in Layla, or pick an existing card with MANUAL_SYNC.'}
                    </div>

                    {running && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', fontWeight: 800 }}>
                                {formatProgress(progress)}
                            </div>
                            <div className="gc-progress-bar">
                                <div className="gc-progress-fill indeterminate" style={{ width: '48%' }} />
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="gc-mono" style={{ fontSize: 10, color: '#FF5577', padding: '6px 8px', border: '1px solid rgba(255,85,119,0.4)', borderRadius: 6 }}>
                            {error}
                        </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                        <button type="button" className="gc-btn" style={{ width: '100%' }} disabled={running} onClick={handleAutoSync}>
                            {running ? 'SYNCING...' : '> AUTO_SYNC'}
                        </button>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button
                                type="button"
                                className="gc-btn gc-btn-secondary"
                                style={{ flex: 1 }}
                                disabled={running}
                                onClick={() => onManualSync?.(character, '')}
                            >
                                &gt; MANUAL_SYNC
                            </button>
                            <button
                                type="button"
                                className="gc-btn gc-btn-ghost"
                                style={{ flex: 1 }}
                                disabled={running}
                                onClick={handleIgnore}
                            >
                                [ IGNORE ]
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
