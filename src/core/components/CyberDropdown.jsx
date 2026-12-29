// ✨ GACHACHAT CYBER DROPDOWN — Reusable obsidian neon select menu ✨
import React, { useEffect, useRef, useState } from 'react';

export default function CyberDropdown({ value, options = [], onChange, placeholder = 'Select...', disabled = false }) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onDoc = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', onDoc);
        return () => document.removeEventListener('mousedown', onDoc);
    }, [open]);

    const current = options.find((o) => o.value === value);

    return (
        <div ref={wrapRef} style={{ position: 'relative', width: '100%' }}>
            <button
                type="button"
                className="gc-input"
                disabled={disabled}
                onClick={() => setOpen((v) => !v)}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: disabled ? 'not-allowed' : 'pointer', textAlign: 'left' }}
            >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {current ? current.label : placeholder}
                </span>
                <span style={{ marginLeft: 8, color: 'var(--gc-primary)', fontSize: 10 }}>▾</span>
            </button>
            {open && (
                <div className="gc-dropdown-menu" style={{ left: 0, right: 0, maxHeight: 220, overflowY: 'auto' }}>
                    {options.map((opt) => (
                        <button
                            key={String(opt.value)}
                            type="button"
                            className="gc-dropdown-item"
                            style={opt.value === value ? { borderColor: 'var(--gc-primary)', color: 'var(--gc-primary)', background: 'rgba(var(--gc-primary-rgb), 0.14)' } : undefined}
                            onClick={() => {
                                onChange(opt.value);
                                setOpen(false);
                            }}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
