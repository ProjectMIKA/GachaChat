// ✨ GACHACHAT GROUP CREATOR MODAL — Multi-character room builder ✨
import React, { useState } from 'react';
import { CloseIcon, GroupIcon } from './Icons.jsx';

export default function GroupCreatorModal({ characters = [], onCreate, onClose }) {
    const [name, setName] = useState('');
    const [scenario, setScenario] = useState('');
    const [selectedIds, setSelectedIds] = useState(() => characters.slice(0, 2).map((c) => c.id));

    const toggle = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleCreate = () => {
        if (selectedIds.length < 2) return;
        const chosenNames = characters.filter((c) => selectedIds.includes(c.id)).map((c) => c.name);
        onCreate?.({
            name: name.trim() || chosenNames.slice(0, 3).join(' & '),
            scenario: scenario.trim(),
            participantIds: selectedIds,
        });
        onClose?.();
    };

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                    <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13 }}>
                        <GroupIcon size={14} /> &gt; CREATE_GROUP_CHAT
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={onClose}><CloseIcon size={13} /></button>
                </div>
                <div className="gc-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>GROUP NAME</div>
                        <input className="gc-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Late-Night Lounge..." />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>ROOM SCENARIO</div>
                        <textarea className="gc-textarea" rows={2} value={scenario} onChange={(e) => setScenario(e.target.value)} placeholder="Hanging out together..." />
                    </div>
                    <div>
                        <div className="gc-micro-label" style={{ marginBottom: 6 }}>SELECT PARTICIPANTS ({selectedIds.length} SELECTED, MIN 2)</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {characters.map((c) => {
                                const on = selectedIds.includes(c.id);
                                return (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => toggle(c.id)}
                                        className="gc-dropdown-item"
                                        style={on ? { borderColor: 'var(--gc-primary)', background: 'rgba(var(--gc-primary-rgb), 0.16)', color: 'var(--gc-primary)' } : undefined}
                                    >
                                        <span style={{ width: 22, height: 22, borderRadius: '50%', overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--gc-primary)', flexShrink: 0 }}>
                                            {c.avatarDataUrl ? <img src={c.avatarDataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (c.name || '?')[0]}
                                        </span>
                                        <span style={{ flex: 1 }}>{c.name}</span>
                                        <span>{on ? '[ON]' : '[ ]'}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
                <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(var(--gc-primary-rgb), 0.2)', display: 'flex', gap: 8 }}>
                    <button type="button" className="gc-btn" style={{ flex: 1 }} disabled={selectedIds.length < 2} onClick={handleCreate}>
                        &gt; LAUNCH_GROUP
                    </button>
                    <button type="button" className="gc-btn gc-btn-ghost" onClick={onClose}>CANCEL</button>
                </div>
            </div>
        </div>
    );
}
