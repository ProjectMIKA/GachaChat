// ✨ GACHACHAT LAYLA ROSTER MODAL — 4-across vertical grid (import OR single-pick card sync) ✨
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CloseIcon, GroupIcon, LinkIcon } from './Icons.jsx';
import { resolveLaylaCharacterId } from '../engines/laylaMemorySync.js';
import LaylaSyncOptionsModal from './LaylaSyncOptionsModal.jsx';

export default function LaylaRosterModal({
    mode = 'import', // 'import' | 'sync'
    existingIds = [],
    targetCharacter = null,
    characters = [],
    initialQuery = '',
    host,
    onImportComplete,
    onSyncComplete,
    onClose,
}) {
    const isSyncMode = mode === 'sync' && Boolean(targetCharacter);
    const [roster, setRoster] = useState([]);
    const [portraits, setPortraits] = useState({});
    const [selectedIds, setSelectedIds] = useState([]);
    const [pickedSyncItem, setPickedSyncItem] = useState(null);
    const [query, setQuery] = useState(initialQuery || '');
    const [loadingList, setLoadingList] = useState(true);
    const [loadedPortraits, setLoadedPortraits] = useState(0);
    const [importing, setImporting] = useState(false);
    const [error, setError] = useState('');
    const cancelRef = useRef(false);

    const existingSet = useMemo(() => new Set(existingIds), [existingIds]);
    const currentLinkedId = useMemo(
        () => (isSyncMode ? resolveLaylaCharacterId(targetCharacter) : ''),
        [isSyncMode, targetCharacter],
    );
    const ownerByLaylaId = useMemo(() => {
        const map = new Map();
        for (const c of Array.isArray(characters) ? characters : []) {
            if (!c || (targetCharacter && c.id === targetCharacter.id)) continue;
            const lid = resolveLaylaCharacterId(c);
            if (lid && !map.has(lid)) map.set(lid, c.name || c.id);
        }
        return map;
    }, [characters, targetCharacter]);

    useEffect(() => {
        cancelRef.current = false;
        let active = true;

        async function run() {
            setLoadingList(true);
            setError('');
            try {
                const list = await host.listLaylaRoster?.();
                if (!active || cancelRef.current) return;
                const items = Array.isArray(list) ? list : [];
                setRoster(items);
                setLoadingList(false);

                // Strict sequential portrait loading — keeps Layla WebView bridge snappy with zero flooding
                let count = 0;
                for (const item of items) {
                    if (!active || cancelRef.current) break;
                    try {
                        const img = await host.getLaylaCharacterImage?.(item.id);
                        if (!active || cancelRef.current) break;
                        if (img) {
                            setPortraits((prev) => ({ ...prev, [item.id]: img }));
                        }
                    } catch {
                        // Missing portrait — keep monogram placeholder
                    }
                    count += 1;
                    setLoadedPortraits(count);
                }
            } catch (err) {
                if (!active || cancelRef.current) return;
                setError(String(err?.message || err || 'Could not load Layla roster.'));
                setLoadingList(false);
            }
        }

        run();
        return () => {
            active = false;
            cancelRef.current = true;
        };
    }, [host]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return roster;
        return roster.filter((item) => String(item.name || '').toLowerCase().includes(q));
    }, [roster, query]);

    const toggleSelect = (item) => {
        if (isSyncMode) {
            setPickedSyncItem(item);
            return;
        }
        setSelectedIds((prev) => (prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]));
    };

    const handleSelectAllVisible = () => {
        const eligible = filtered.filter((item) => !existingSet.has(`layla_${item.id}`)).map((item) => item.id);
        setSelectedIds(eligible);
    };

    const handleImport = async () => {
        if (selectedIds.length === 0 || importing) return;
        setImporting(true);
        try {
            const chosen = roster
                .filter((item) => selectedIds.includes(item.id))
                .map((item) => ({ ...item, avatarDataUrl: portraits[item.id] || '' }));
            const imported = await host.importLaylaCharacters?.(chosen);
            onClose?.();
            if (Array.isArray(imported) && imported.length) onImportComplete?.(imported);
        } finally {
            setImporting(false);
        }
    };

    return (
        <>
            <div className="gc-modal-backdrop" onClick={onClose}>
                <div className="gc-modal-card" style={{ maxWidth: 540, maxHeight: '90vh' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                        <div style={{ minWidth: 0 }}>
                            <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13, letterSpacing: '0.08em' }}>
                                {isSyncMode ? <LinkIcon size={14} /> : <GroupIcon size={14} />}
                                {isSyncMode ? '> SYNC_LAYLA_CARD' : '> LAYLA_ROSTER_IMPORT'}
                            </div>
                            {isSyncMode && (
                                <div className="gc-mono" style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 2 }}>
                                    TARGET: {targetCharacter.name} — tap any card to choose sync options
                                </div>
                            )}
                        </div>
                        <button type="button" className="gc-circle-btn close" onClick={onClose} title="Close">
                            <CloseIcon size={13} />
                        </button>
                    </div>

                    <div style={{ padding: '10px 14px 6px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <input
                            className="gc-input"
                            placeholder="search_layla_characters..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                        <div className="gc-mono" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 9.5, color: 'var(--gc-text-dim)' }}>
                            <span>
                                {loadingList
                                    ? 'Loading roster...'
                                    : `PORTRAITS: ${loadedPortraits} / ${roster.length}${loadedPortraits < roster.length ? ' (loading...)' : ''}`}
                            </span>
                            {!isSyncMode && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 7px', fontSize: 9 }} onClick={handleSelectAllVisible} disabled={filtered.length === 0}>
                                        SELECT ALL
                                    </button>
                                    <button type="button" className="gc-btn gc-btn-ghost" style={{ padding: '2px 7px', fontSize: 9 }} onClick={() => setSelectedIds([])} disabled={selectedIds.length === 0}>
                                        CLEAR
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="gc-scroll" style={{ flex: 1, minHeight: 160, padding: '6px 14px 12px' }}>
                        {loadingList ? (
                            <div className="gc-mono" style={{ padding: 28, textAlign: 'center', color: 'var(--gc-primary)', fontSize: 11 }}>
                                &gt; FETCHING_LAYLA_ROSTER...
                            </div>
                        ) : error ? (
                            <div className="gc-mono" style={{ padding: 24, textAlign: 'center', color: '#FF5577', fontSize: 11 }}>
                                {error}
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="gc-mono" style={{ padding: 24, textAlign: 'center', color: 'var(--gc-text-dim)', fontSize: 11 }}>
                                {roster.length === 0
                                    ? 'No Layla characters found (open inside Layla to browse your roster).'
                                    : 'No characters match your filter.'}
                            </div>
                        ) : (
                            <div className="gc-roster-grid">
                                {filtered.map((item) => {
                                    const img = portraits[item.id];
                                    const itemIdStr = String(item.id);
                                    const isLinkedHere = isSyncMode && currentLinkedId === itemIdStr;
                                    const otherOwner = isSyncMode ? (ownerByLaylaId.get(itemIdStr) || '') : '';
                                    const isAdded = !isSyncMode && existingSet.has(`layla_${item.id}`);
                                    const isSelected = !isSyncMode && selectedIds.includes(item.id);
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            className={`gc-roster-card ${isSelected || isLinkedHere ? 'selected' : ''} ${isAdded || otherOwner ? 'added' : ''}`}
                                            onClick={() => toggleSelect(item)}
                                            title={otherOwner ? `${item.name} (also linked to ${otherOwner})` : item.name}
                                        >
                                            <div className="gc-roster-card-img">
                                                {img ? (
                                                    <img src={img} alt={item.name} loading="lazy" />
                                                ) : (
                                                    <span className="gc-roster-card-mono">
                                                        {(item.name || '?')[0].toUpperCase()}
                                                    </span>
                                                )}
                                                {isLinkedHere && <span className="gc-roster-badge linked">LINKED</span>}
                                                {!isLinkedHere && otherOwner && <span className="gc-roster-badge in-use">IN USE</span>}
                                                {isAdded && <span className="gc-roster-badge">ADDED</span>}
                                                {(isSelected || isLinkedHere) && <span className="gc-roster-check">✓</span>}
                                            </div>
                                            <div className="gc-roster-card-name">{item.name}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(var(--gc-primary-rgb), 0.2)', display: 'flex', gap: 8 }}>
                        {!isSyncMode && (
                            <button
                                type="button"
                                className="gc-btn"
                                style={{ flex: 1 }}
                                disabled={selectedIds.length === 0 || importing}
                                onClick={handleImport}
                            >
                                {importing ? 'IMPORTING...' : `> IMPORT_SELECTED (${selectedIds.length})`}
                            </button>
                        )}
                        <button type="button" className="gc-btn gc-btn-ghost" style={isSyncMode ? { flex: 1 } : undefined} onClick={onClose}>
                            {isSyncMode ? 'CLOSE' : 'CANCEL'}
                        </button>
                    </div>
                </div>
            </div>

            {isSyncMode && pickedSyncItem && (
                <LaylaSyncOptionsModal
                    targetCharacter={targetCharacter}
                    laylaItem={pickedSyncItem}
                    portraitUrl={portraits[pickedSyncItem.id] || ''}
                    otherOwnerName={ownerByLaylaId.get(String(pickedSyncItem.id)) || ''}
                    host={host}
                    onSyncComplete={onSyncComplete}
                    onBack={() => setPickedSyncItem(null)}
                    onClose={() => {
                        setPickedSyncItem(null);
                        onClose?.();
                    }}
                />
            )}
        </>
    );
}
