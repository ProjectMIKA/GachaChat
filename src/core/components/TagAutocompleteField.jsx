// ✨ COMMA-TOKEN-AWARE LIVE DANBOORU TAG AUTOCOMPLETE FIELD ✨
// Layered priority: User's Layla CSV tags FIRST ([LAYLA] badge) -> Built-in curated
// Danbooru DB ([DB] badge). Automatically excludes tags already entered in the field
// so tags never double. Works in both <input> and <textarea> modes.
import React, { useEffect, useRef, useState } from 'react';
import { queryUnifiedTagSuggestions } from '../engines/laylaTagDb.js';

function getActiveTokenBounds(value, cursorPos) {
    const str = String(value ?? '');
    const pos = Math.max(0, Math.min(str.length, Number.isFinite(cursorPos) ? cursorPos : str.length));
    const start = str.lastIndexOf(',', pos - 1) + 1;
    const nextComma = str.indexOf(',', pos);
    const end = nextComma === -1 ? str.length : nextComma;
    const rawSegment = str.slice(start, end);
    const leadingWs = rawSegment.match(/^\s*/)?.[0]?.length || 0;
    const token = rawSegment.trim();
    return { start: start + leadingWs, end, token };
}

export default function TagAutocompleteField({
    value = '',
    onChange,
    multiline = false,
    rows = 2,
    placeholder = '',
    className = '',
    style = undefined,
    disabled = false,
    onKeyDown = undefined,
    onBlur = undefined,
    disableAutocomplete = false,
    laylaClient = null,
    useLaylaTagDb = false,
    laylaDictionary = '',
    useUnderscores = false,
    maxSuggestions = 8,
    appendCommaOnSelect = true,
}) {
    const elRef = useRef(null);
    const blurTimerRef = useRef(null);
    const [open, setOpen] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [activeIdx, setActiveIdx] = useState(0);
    const [tokenState, setTokenState] = useState({ start: 0, end: 0, token: '' });

    useEffect(() => () => {
        if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    }, []);

    useEffect(() => {
        if (disabled || disableAutocomplete) {
            setOpen(false);
            setSuggestions([]);
            return undefined;
        }
        const q = tokenState.token;
        if (!q || q.length < 2) {
            setSuggestions([]);
            setOpen(false);
            return undefined;
        }
        let cancelled = false;
        const timer = setTimeout(() => {
            queryUnifiedTagSuggestions({
                query: q,
                laylaClient,
                useLaylaTagDb,
                laylaDictionary,
                existingText: String(value ?? ''),
                limit: maxSuggestions,
                useUnderscores,
            }).then((hits) => {
                if (cancelled) return;
                setSuggestions(hits);
                setActiveIdx(0);
                setOpen(hits.length > 0);
            }).catch(() => {
                if (!cancelled) {
                    setSuggestions([]);
                    setOpen(false);
                }
            });
        }, 90);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [tokenState.token, value, disabled, disableAutocomplete, laylaClient, useLaylaTagDb, laylaDictionary, useUnderscores, maxSuggestions]);

    const updateTokenFromEvent = (target) => {
        if (!target || disableAutocomplete) return;
        const bounds = getActiveTokenBounds(target.value, target.selectionStart);
        setTokenState(bounds);
    };

    const insertSuggestion = (item) => {
        if (!item) return;
        const str = String(value ?? '');
        const { start, end } = getActiveTokenBounds(str, elRef.current?.selectionStart ?? str.length);
        const before = str.slice(0, start);
        const after = str.slice(end);
        const trimmedAfter = after.replace(/^\s*,?\s*/, '');
        const inserted = item.display || item.tag;
        const suffix = trimmedAfter.length > 0 ? ', ' : (appendCommaOnSelect ? ', ' : '');
        const nextVal = `${before}${inserted}${suffix}${trimmedAfter}`;
        onChange?.({ target: { value: nextVal } });
        setOpen(false);
        setSuggestions([]);
        setTokenState({ start: 0, end: 0, token: '' });
        requestAnimationFrame(() => {
            const el = elRef.current;
            if (!el) return;
            el.focus();
            const nextPos = before.length + inserted.length + suffix.length;
            try { el.setSelectionRange(nextPos, nextPos); } catch { /* ignore */ }
        });
    };

    const handleChange = (e) => {
        onChange?.(e);
        updateTokenFromEvent(e.target);
    };

    const handleKeyDownInternal = (e) => {
        if (open && suggestions.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => (i + 1) % suggestions.length);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
                return;
            }
            if (e.key === 'Tab' || e.key === 'Enter') {
                e.preventDefault();
                insertSuggestion(suggestions[activeIdx] || suggestions[0]);
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
                return;
            }
        }
        onKeyDown?.(e);
    };

    const handleBlurInternal = (e) => {
        blurTimerRef.current = setTimeout(() => setOpen(false), 160);
        onBlur?.(e);
    };

    const sharedProps = {
        ref: elRef,
        className: className || (multiline ? 'gc-textarea' : 'gc-input'),
        style,
        value,
        disabled,
        placeholder,
        onChange: handleChange,
        onClick: (e) => updateTokenFromEvent(e.target),
        onKeyUp: (e) => {
            if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
                updateTokenFromEvent(e.target);
            }
        },
        onKeyDown: handleKeyDownInternal,
        onBlur: handleBlurInternal,
        autoComplete: 'off',
        spellCheck: false,
    };

    return (
        <div style={{ position: 'relative', width: '100%' }}>
            {multiline ? (
                <textarea rows={rows} {...sharedProps} />
            ) : (
                <input type="text" {...sharedProps} />
            )}
            {open && suggestions.length > 0 && (
                <div
                    role="listbox"
                    style={{
                        position: 'absolute',
                        top: 'calc(100% + 4px)',
                        left: 0,
                        right: 0,
                        zIndex: 250,
                        background: 'rgba(8, 12, 16, 0.98)',
                        border: '1px solid rgba(0, 229, 255, 0.4)',
                        borderRadius: 6,
                        boxShadow: '0 10px 28px rgba(0,0,0,0.85)',
                        maxHeight: 220,
                        overflowY: 'auto',
                        padding: 4,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                    }}
                >
                    {suggestions.map((item, idx) => {
                        const isActive = idx === activeIdx;
                        const isLayla = item.source === 'layla';
                        return (
                            <button
                                key={`${item.source}:${item.norm}`}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    insertSuggestion(item);
                                }}
                                onMouseEnter={() => setActiveIdx(idx)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 8,
                                    width: '100%',
                                    padding: '5px 8px',
                                    borderRadius: 4,
                                    border: isActive ? '1px solid rgba(0, 255, 65, 0.45)' : '1px solid transparent',
                                    background: isActive ? 'rgba(0, 255, 65, 0.14)' : 'transparent',
                                    color: isActive ? '#00FF41' : '#e6f5ec',
                                    fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
                                    fontSize: 10.5,
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                }}
                            >
                                <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: isActive ? 700 : 500 }}>
                                        {item.display}
                                    </span>
                                    {item.alias && (
                                        <span style={{ fontSize: 9, opacity: 0.62, whiteSpace: 'nowrap' }}>
                                            ({item.alias})
                                        </span>
                                    )}
                                </span>
                                <span
                                    style={{
                                        fontSize: 8,
                                        fontWeight: 800,
                                        padding: '1px 5px',
                                        borderRadius: 3,
                                        flexShrink: 0,
                                        color: isLayla ? '#FFD700' : '#00E5FF',
                                        border: `1px solid ${isLayla ? 'rgba(255,215,0,0.45)' : 'rgba(0,229,255,0.35)'}`,
                                        background: isLayla ? 'rgba(255,215,0,0.12)' : 'rgba(0,229,255,0.08)',
                                    }}
                                >
                                    {isLayla ? 'LAYLA' : 'DB'}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
