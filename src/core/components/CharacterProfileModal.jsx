// ✨ GACHACHAT CHARACTER PROFILE & APPEARANCE EDITOR MODAL ✨
import React, { useState } from 'react';
import { CloseIcon, LocationPinIcon, SoulGemIcon } from './Icons.jsx';

export default function CharacterProfileModal({
    character,
    host,
    onOpenSoul,
    onOpenMeow,
    onClose,
}) {
    const [form, setForm] = useState(() => ({
        name: character?.name || '',
        subtitle: character?.subtitle || '',
        description: character?.description || '',
        personality: character?.personality || '',
        scenario: character?.scenario || '',
        first_mes: character?.first_mes || '',
        coreAppearance: character?.coreAppearance || '',
        meowClosetOverride: character?.meowClosetOverride || '',
        avatarDataUrl: character?.avatarDataUrl || '',
    }));

    if (!character) return null;

    const handleAvatarFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setForm((f) => ({ ...f, avatarDataUrl: String(reader.result || '') }));
        reader.readAsDataURL(file);
    };

    const handleSave = async () => {
        await host.updateCharacter?.(character.id, { ...form, updatedAt: Date.now() });
        onClose?.();
    };

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                    <div className="gc-mono" style={{ color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13, letterSpacing: '0.1em' }}>
                        &gt; CHARACTER_PROFILE
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={onClose}><CloseIcon size={13} /></button>
                </div>

                <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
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
                        <textarea className="gc-textarea" rows={2} value={form.coreAppearance} onChange={(e) => setForm((f) => ({ ...f, coreAppearance: e.target.value }))} placeholder="hair color, eye color, species traits, build..." />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>M.E.O.W. CLOSET OVERRIDE</div>
                        <input className="gc-input" value={form.meowClosetOverride} onChange={(e) => setForm((f) => ({ ...f, meowClosetOverride: e.target.value }))} placeholder="Optional pinned outfit tags..." />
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
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>FIRST MESSAGE / GREETING</div>
                        <textarea className="gc-textarea" rows={2} value={form.first_mes} onChange={(e) => setForm((f) => ({ ...f, first_mes: e.target.value }))} />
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
