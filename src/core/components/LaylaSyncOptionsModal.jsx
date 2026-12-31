// ✨ GACHACHAT LAYLA SYNC OPTIONS MODAL — Layered non-destructive sync config popup ✨
// Shared core — mirrors into VS Code Den. Never overwrites existing prose or duplicates memories.
import React, { useMemo, useState } from 'react';
import { CloseIcon, LinkIcon, LockIcon } from './Icons.jsx';
import {
    extractLaylaCardFields,
    getBlankFillableFields,
    resolveLaylaCharacterId,
} from '../engines/laylaMemorySync.js';

function formatSyncProgress(info) {
    if (!info) return 'SYNCING...';
    if (info.label) return info.label;
    if (info.phase === 'pulling') {
        return `PULLING LAYLA MEMORIES (${info.count || 0} fetched · p${info.page || 1})...`;
    }
    if (info.phase === 'pushing') {
        return `PUSHING MISSING LOCAL MEMORIES (${info.done || 0} / ${info.total || 0})...`;
    }
    return 'SYNCING...';
}

const FIELD_LABELS = {
    subtitle: 'subtitle',
    description: 'bio',
    personality: 'personality',
    scenario: 'scenario',
    first_mes: 'greeting',
    system_prompt: 'system prompt',
    post_history_instructions: 'post-history',
    tags: 'new tags',
    alternate_greetings: 'alt greetings',
};

export default function LaylaSyncOptionsModal({
    targetCharacter,
    laylaItem,
    portraitUrl = '',
    otherOwnerName = '',
    host,
    onSyncComplete,
    onBack,
    onClose,
}) {
    const fields = useMemo(
        () => extractLaylaCardFields(laylaItem?.raw || laylaItem, portraitUrl),
        [laylaItem, portraitUrl],
    );
    const loreCount = fields.lorebook.length;
    const blankFields = useMemo(
        () => getBlankFillableFields(targetCharacter, fields),
        [targetCharacter, fields],
    );
    const prevLaylaId = resolveLaylaCharacterId(targetCharacter);
    const nextLaylaId = String(laylaItem?.id ?? '').trim();
    const isSwitchingCard = Boolean(prevLaylaId && prevLaylaId !== nextLaylaId);

    const [syncMemories, setSyncMemories] = useState(true);
    const [syncLorebook, setSyncLorebook] = useState(loreCount > 0);
    const [syncCardData, setSyncCardData] = useState(false);
    const [syncAvatar, setSyncAvatar] = useState(false);
    const [syncChatHistory, setSyncChatHistory] = useState(false);
    const [running, setRunning] = useState(false);
    const [progressInfo, setProgressInfo] = useState(null);
    const [error, setError] = useState('');

    if (!targetCharacter || !laylaItem) return null;

    const handleSyncNow = async () => {
        if (running) return;
        setRunning(true);
        setError('');
        setProgressInfo({ phase: 'linking', label: 'PREPARING SYNC...' });
        try {
            const res = await host.syncCharacterWithLaylaCard?.(
                targetCharacter.id,
                { ...laylaItem, avatarDataUrl: portraitUrl || laylaItem.avatarDataUrl || '' },
                {
                    syncMemories,
                    syncLorebook: syncLorebook && loreCount > 0,
                    syncCardData,
                    syncAvatar,
                    syncChatHistory,
                },
                { onProgress: (info) => setProgressInfo(info) },
            );
            if (res?.ok) {
                onSyncComplete?.(res);
                onClose?.();
            } else {
                setError(String(res?.error || 'Could not sync with Layla card.'));
            }
        } catch (err) {
            setError(String(err?.message || err || 'Sync failed.'));
        } finally {
            setRunning(false);
        }
    };

    return (
        <div
            className="gc-modal-backdrop"
            style={{ zIndex: 1250 }}
            onClick={() => { if (!running) onBack?.(); }}
        >
            <div
                className="gc-modal-card"
                style={{ maxWidth: 460, maxHeight: '90vh' }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                    <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gc-primary)', fontWeight: 800, fontSize: 12.5, letterSpacing: '0.08em' }}>
                        <LinkIcon size={14} /> &gt; SYNC_LAYLA_CARD // OPTIONS
                    </div>
                    <button
                        type="button"
                        className="gc-circle-btn close"
                        onClick={() => { if (!running) onBack?.(); }}
                        disabled={running}
                        title="Back"
                    >
                        <CloseIcon size={13} />
                    </button>
                </div>

                <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
                    <div className="gc-sync-pair-bar">
                        <div className="gc-sync-pair-node">
                            <div className="gc-avatar-ring" style={{ width: 38, height: 38, '--ring-color': targetCharacter.soulColor || 'var(--gc-primary)' }}>
                                {targetCharacter.avatarDataUrl
                                    ? <img src={targetCharacter.avatarDataUrl} alt={targetCharacter.name} />
                                    : (targetCharacter.name || '?')[0].toUpperCase()}
                            </div>
                            <div style={{ minWidth: 0 }}>
                                <div className="gc-micro-label" style={{ fontSize: 7.5 }}>LOCAL SOUL</div>
                                <div className="gc-mono" style={{ fontSize: 11, fontWeight: 800, color: 'var(--gc-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {targetCharacter.name}
                                </div>
                            </div>
                        </div>

                        <div className="gc-mono" style={{ color: 'var(--gc-primary)', fontWeight: 900, fontSize: 14, flexShrink: 0 }}>
                            ⇄
                        </div>

                        <div className="gc-sync-pair-node" style={{ justifyContent: 'flex-end', textAlign: 'right' }}>
                            <div style={{ minWidth: 0 }}>
                                <div className="gc-micro-label" style={{ fontSize: 7.5, color: 'var(--gc-secondary)' }}>LAYLA CARD</div>
                                <div className="gc-mono" style={{ fontSize: 11, fontWeight: 800, color: 'var(--gc-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {fields.name || laylaItem.name}
                                </div>
                            </div>
                            <div className="gc-avatar-ring" style={{ width: 38, height: 38, '--ring-color': 'var(--gc-secondary)' }}>
                                {portraitUrl
                                    ? <img src={portraitUrl} alt={fields.name || laylaItem.name} />
                                    : (fields.name || laylaItem.name || '?')[0].toUpperCase()}
                            </div>
                        </div>
                    </div>

                    {isSwitchingCard && (
                        <div className="gc-mono" style={{ padding: '7px 10px', borderRadius: 7, fontSize: 9.5, lineHeight: 1.45, color: '#FFB000', border: '1px solid rgba(255, 176, 0, 0.45)', background: 'rgba(255, 176, 0, 0.08)' }}>
                            SWITCHING LINK: Your local memories stay safe and will re-bind cleanly to this Layla card ID.
                        </div>
                    )}

                    {otherOwnerName && (
                        <div className="gc-mono" style={{ padding: '7px 10px', borderRadius: 7, fontSize: 9.5, lineHeight: 1.45, color: 'var(--gc-secondary)', border: '1px solid rgba(var(--gc-secondary-rgb), 0.45)', background: 'rgba(var(--gc-secondary-rgb), 0.08)' }}>
                            NOTE: &ldquo;{otherOwnerName}&rdquo; also points to this Layla card. Linking here is allowed — both will share its Layla memory pool.
                        </div>
                    )}

                    <div className="gc-sync-option-row checked" style={{ cursor: 'default' }}>
                        <LockIcon size={13} />
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--gc-primary)' }}>
                                LAYLA ID LINK (ALWAYS ON)
                            </div>
                            <div style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2, lineHeight: 1.4 }}>
                                Keeps your local character ID intact (threads, groups &amp; Den link safe) and binds continuous 2-way Layla memory sync.
                            </div>
                        </div>
                    </div>

                    <button type="button" className={`gc-sync-option-row ${syncMemories ? 'checked' : ''}`} disabled={running} onClick={() => setSyncMemories((v) => !v)}>
                        <span style={{ fontSize: 12, lineHeight: 1.1 }}>{syncMemories ? '☑' : '☐'}</span>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800 }}>Memories — 2-Way Merge (Zero Duplicates)</div>
                            <div style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2, lineHeight: 1.4 }}>
                                Pulls ALL Layla memory pages (up to 20,000), merges via semantic dedupe, and pushes only missing local memories up.
                            </div>
                        </div>
                    </button>

                    <button
                        type="button"
                        className={`gc-sync-option-row ${syncLorebook && loreCount > 0 ? 'checked' : ''}`}
                        disabled={running || loreCount === 0}
                        onClick={() => setSyncLorebook((v) => !v)}
                    >
                        <span style={{ fontSize: 12, lineHeight: 1.1 }}>{syncLorebook && loreCount > 0 ? '☑' : '☐'}</span>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800 }}>
                                Lorebook Entries — Additive Merge ({loreCount})
                            </div>
                            <div style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2, lineHeight: 1.4 }}>
                                {loreCount > 0
                                    ? 'Adds missing entries from the Layla card book without deleting or editing existing lore.'
                                    : 'No lorebook entries found on this Layla card.'}
                            </div>
                        </div>
                    </button>

                    <button type="button" className={`gc-sync-option-row ${syncCardData ? 'checked' : ''}`} disabled={running} onClick={() => setSyncCardData((v) => !v)}>
                        <span style={{ fontSize: 12, lineHeight: 1.1 }}>{syncCardData ? '☑' : '☐'}</span>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800 }}>Card Data — Fill Blank Fields Only</div>
                            <div style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2, lineHeight: 1.4 }}>
                                {blankFields.length > 0
                                    ? `Strictly non-destructive. Can fill: ${blankFields.map((f) => FIELD_LABELS[f] || f).join(', ')}. Never overwrites existing text.`
                                    : 'Strictly non-destructive. All local text fields are already populated (no overwrites).'}
                            </div>
                        </div>
                    </button>

                    <button type="button" className={`gc-sync-option-row ${syncAvatar ? 'checked' : ''}`} disabled={running} onClick={() => setSyncAvatar((v) => !v)}>
                        <span style={{ fontSize: 12, lineHeight: 1.1 }}>{syncAvatar ? '☑' : '☐'}</span>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800 }}>Portrait / Avatar</div>
                            <div style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2, lineHeight: 1.4 }}>
                                Replace the local character&apos;s portrait with this Layla card&apos;s image.
                            </div>
                        </div>
                    </button>

                    <button type="button" className={`gc-sync-option-row ${syncChatHistory ? 'checked' : ''}`} disabled={running} onClick={() => setSyncChatHistory((v) => !v)}>
                        <span style={{ fontSize: 12, lineHeight: 1.1 }}>{syncChatHistory ? '☑' : '☐'}</span>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800 }}>Layla Chat History (Separate Thread)</div>
                            <div style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2, lineHeight: 1.4 }}>
                                Imports Layla chat session(s) as new standalone threads — never touches existing Den/GachaChat threads or duplicates on re-sync.
                            </div>
                        </div>
                    </button>

                    {running && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 4 }}>
                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-primary)', fontWeight: 800 }}>
                                {formatSyncProgress(progressInfo)}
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
                </div>

                <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(var(--gc-primary-rgb), 0.2)', display: 'flex', gap: 8 }}>
                    <button type="button" className="gc-btn" style={{ flex: 1 }} disabled={running} onClick={handleSyncNow}>
                        {running ? 'SYNCING...' : '> SYNC_NOW'}
                    </button>
                    <button type="button" className="gc-btn gc-btn-ghost" disabled={running} onClick={onBack}>
                        BACK
                    </button>
                </div>
            </div>
        </div>
    );
}
