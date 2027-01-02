// ✨ GACHACHAT CHARACTER PROFILE, CLINE LINK & MULTI-GREETING EDITOR MODAL ✨
import React, { useEffect, useState } from 'react';
import { CloseIcon, LinkIcon, LocationPinIcon, LockIcon, PlusIcon, SoulGemIcon, TrashIcon } from './Icons.jsx';
import TagAutocompleteField from './TagAutocompleteField.jsx';
import { isProtectedCharacter } from '../engines/characterSafety.js';
import { resolveLaylaCharacterId } from '../engines/laylaMemorySync.js';

export default function CharacterProfileModal({
    character,
    settings = {},
    host,
    onOpenSoul,
    onOpenMeow,
    onOpenSyncCard,
    onProcessIdentity,
    onClose,
}) {
    const buildForm = (c) => ({
        name: c?.name || '',
        subtitle: c?.subtitle || '',
        description: c?.description || '',
        personality: c?.personality || '',
        scenario: c?.scenario || '',
        first_mes: c?.first_mes || '',
        alternate_greetings: Array.isArray(c?.alternate_greetings) ? [...c.alternate_greetings] : [],
        coreAppearance: c?.coreAppearance || '',
        meowClosetOverride: c?.meowClosetOverride || '',
        avatarDataUrl: c?.avatarDataUrl || '',
    });

    const [form, setForm] = useState(() => buildForm(character));

    useEffect(() => {
        if (character) setForm(buildForm(character));
    }, [character?.id, character?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!character) return null;

    const hasClineLink = Boolean(host?.capabilities?.hasMikaSoulMount);
    const isClineLinked = isProtectedCharacter(character, settings, { hasClineLink });
    const hasLaylaRuntime = Boolean(host?.capabilities?.hasLaylaRuntime);
    const linkedLaylaId = hasLaylaRuntime ? resolveLaylaCharacterId(character) : '';

    const handleAvatarFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setForm((f) => ({ ...f, avatarDataUrl: String(reader.result || '') }));
        reader.readAsDataURL(file);
    };

    const handleSave = async () => {
        await host.updateCharacter?.(character.id, {
            ...form,
            alternate_greetings: form.alternate_greetings.map((g) => String(g || '').trim()).filter(Boolean),
            updatedAt: Date.now(),
        });
        onClose?.();
    };

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                    <div className="gc-mono" style={{ color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13, letterSpacing: '0.1em' }}>
                        &gt; CHARACTER_PROFILE
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <button
                            type="button"
                            className="gc-circle-btn"
                            title="Process Core Appearance (one LLM call: image lock · Soul Gem · M.E.O.W. · wardrobe)"
                            aria-label="Process Core Appearance"
                            onClick={() => onProcessIdentity?.(character)}
                            style={{ borderColor: 'var(--gc-primary)', color: 'var(--gc-primary)' }}
                        >
                            <SoulGemIcon size={13} color="var(--gc-primary)" accent={character.soulAccent || 'var(--gc-secondary)'} />
                        </button>
                        <button type="button" className="gc-circle-btn close" onClick={onClose}><CloseIcon size={13} /></button>
                    </div>
                </div>

                <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {hasClineLink && (
                        <div className="gc-card" style={{ margin: 0, borderColor: isClineLinked ? 'var(--gc-secondary)' : 'rgba(var(--gc-primary-rgb), 0.28)', background: isClineLinked ? 'rgba(var(--gc-secondary-rgb), 0.08)' : 'rgba(0,0,0,0.28)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: isClineLinked ? 'var(--gc-secondary)' : 'var(--gc-primary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <LockIcon size={11} />
                                    {isClineLinked ? 'PRIMARY CLINE-LINKED SOUL (PROTECTED)' : 'CLINE & COMPANION LINK'}
                                </div>
                                {!isClineLinked && (
                                    <button
                                        type="button"
                                        className="gc-btn gc-btn-secondary"
                                        style={{ fontSize: 9.2, padding: '3px 8px' }}
                                        onClick={() => host.setClineLinkedCharacter?.(character.id)}
                                    >
                                        [ LINK AS PRIMARY ]
                                    </button>
                                )}
                            </div>
                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 4, lineHeight: 1.4 }}>
                                {isClineLinked
                                    ? 'Synced with MIKA Companion, Cline Mika & ~/Documents/MIKA_Soul. Protected from deletion.'
                                    : 'Link this character to make them the primary Den soul synced with MIKA Companion & Cline.'}
                            </div>
                        </div>
                    )}

                    {hasLaylaRuntime && (
                        <div className="gc-card" style={{ margin: 0, borderColor: linkedLaylaId ? 'var(--gc-primary)' : 'rgba(var(--gc-secondary-rgb), 0.35)', background: linkedLaylaId ? 'rgba(var(--gc-primary-rgb), 0.07)' : 'rgba(0,0,0,0.28)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                                <div className="gc-mono" style={{ fontSize: 10, fontWeight: 800, color: linkedLaylaId ? 'var(--gc-primary)' : 'var(--gc-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <LinkIcon size={11} />
                                    {linkedLaylaId
                                        ? `LAYLA LINKED: ${character.laylaCardName || linkedLaylaId.slice(0, 14)}`
                                        : (character.laylaSyncIgnored ? 'LAYLA SYNC IGNORED' : 'LAYLA CARD SYNC')}
                                </div>
                                <div style={{ display: 'flex', gap: 5 }}>
                                    <button
                                        type="button"
                                        className="gc-btn"
                                        style={{ fontSize: 9.2, padding: '3px 8px' }}
                                        onClick={() => {
                                            onClose?.();
                                            onOpenSyncCard?.(character);
                                        }}
                                    >
                                        {linkedLaylaId ? '[ CHANGE CARD ]' : '[ SYNC CARD ]'}
                                    </button>
                                    {linkedLaylaId && (
                                        <button
                                            type="button"
                                            className="gc-btn gc-btn-ghost"
                                            style={{ fontSize: 9.2, padding: '3px 8px' }}
                                            onClick={() => host.unlinkLaylaCard?.(character.id)}
                                        >
                                            [ UNLINK ]
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 4, lineHeight: 1.4 }}>
                                {linkedLaylaId
                                    ? 'Continuously braided with Layla LTM (non-destructive 2-way sync). Switch cards anytime without losing threads.'
                                    : 'Link this soul to a Layla character card to merge memories (zero duplicates) and keep them synced.'}
                            </div>
                        </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <label className="gc-avatar-ring" style={{ width: 64, height: 64, cursor: 'pointer' }} title="Change portrait">
                            {form.avatarDataUrl ? <img src={form.avatarDataUrl} alt={form.name} /> : (form.name || '?')[0].toUpperCase()}
                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarFile} />
                        </label>
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <input className="gc-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Character name" />
                            <input className="gc-input" value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} placeholder="Tagline / subtitle" />
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={() => { onClose?.(); onOpenSoul?.(character.id); }}>
                            <SoulGemIcon size={13} color={character.soulColor || 'var(--gc-primary)'} /> SOUL GEM
                        </button>
                        <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={() => { onClose?.(); onOpenMeow?.(character); }}>
                            <LocationPinIcon size={12} /> M.E.O.W.
                        </button>
                    </div>

                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>CORE APPEARANCE TAGS (IMAGE LOCK)</div>
                        <TagAutocompleteField
                            multiline
                            rows={2}
                            value={form.coreAppearance}
                            onChange={(e) => setForm((f) => ({ ...f, coreAppearance: e.target.value }))}
                            placeholder="hair color, eye color, species traits, build..."
                        />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>M.E.O.W. CLOSET OVERRIDE</div>
                        <TagAutocompleteField
                            value={form.meowClosetOverride}
                            onChange={(e) => setForm((f) => ({ ...f, meowClosetOverride: e.target.value }))}
                            placeholder="Optional pinned outfit tags..."
                        />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>DESCRIPTION / BIO</div>
                        <textarea className="gc-textarea" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>PERSONALITY</div>
                        <textarea className="gc-textarea" rows={2} value={form.personality} onChange={(e) => setForm((f) => ({ ...f, personality: e.target.value }))} />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>SCENARIO</div>
                        <textarea className="gc-textarea" rows={2} value={form.scenario} onChange={(e) => setForm((f) => ({ ...f, scenario: e.target.value }))} />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>FIRST MESSAGE / GREETING #1</div>
                        <textarea className="gc-textarea" rows={2} value={form.first_mes} onChange={(e) => setForm((f) => ({ ...f, first_mes: e.target.value }))} />
                    </div>

                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <span className="gc-micro-label">ALTERNATE GREETINGS ({form.alternate_greetings.length})</span>
                            <button
                                type="button"
                                className="gc-btn gc-btn-ghost"
                                style={{ fontSize: 9, padding: '2px 7px' }}
                                onClick={() => setForm((f) => ({ ...f, alternate_greetings: [...f.alternate_greetings, ''] }))}
                            >
                                <PlusIcon size={10} /> ADD
                            </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {form.alternate_greetings.map((alt, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: 5, alignItems: 'flex-start' }}>
                                    <textarea
                                        className="gc-textarea"
                                        rows={2}
                                        placeholder={`Alternate greeting #${idx + 2}...`}
                                        value={alt}
                                        onChange={(e) => setForm((f) => {
                                            const next = [...f.alternate_greetings];
                                            next[idx] = e.target.value;
                                            return { ...f, alternate_greetings: next };
                                        })}
                                    />
                                    <button
                                        type="button"
                                        className="gc-btn gc-btn-danger"
                                        style={{ padding: '5px 6px' }}
                                        title="Remove greeting"
                                        onClick={() => setForm((f) => ({
                                            ...f,
                                            alternate_greetings: f.alternate_greetings.filter((_, i) => i !== idx),
                                        }))}
                                    >
                                        <TrashIcon size={11} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(var(--gc-primary-rgb), 0.2)', display: 'flex', gap: 8 }}>
                    <button type="button" className="gc-btn" style={{ flex: 1 }} onClick={handleSave}>&gt; SAVE_PROFILE</button>
                    <button type="button" className="gc-btn gc-btn-ghost" onClick={onClose}>CANCEL</button>
                </div>
            </div>
        </div>
    );
}
