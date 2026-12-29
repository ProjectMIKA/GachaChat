// ✨ GACHACHAT CHAT_CTRL ARCHIVE MODAL — Lossless ARCHIVE & LAYLA text export/import ✨
import React, { useRef } from 'react';
import { buildArchivePayload, buildLaylaPlainTextExport } from '../engines/archiveFormats.js';
import { CloseIcon, UploadIcon } from './Icons.jsx';

export default function ArchiveModal({ character, thread, messages = [], memories = [], lorebook = [], userName = 'Master', host, onClose }) {
    const fileRef = useRef(null);

    const download = (name, text, mime) => {
        const blob = new Blob([text], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const handleImport = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const text = await file.text();
        await host.importArchive?.({ text, fileName: file.name });
        e.target.value = '';
        onClose?.();
    };

    const safeName = String(character?.name || 'chat').replace(/[^a-z0-9_-]/gi, '_');

    return (
        <div className="gc-modal-backdrop" onClick={onClose}>
            <div className="gc-modal-card" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.25)' }}>
                    <div className="gc-mono" style={{ color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13 }}>
                        &gt; CHAT_CTRL // ARCHIVES
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={onClose}><CloseIcon size={13} /></button>
                </div>
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="gc-mono" style={{ fontSize: 11, color: 'var(--gc-text-dim)', lineHeight: 1.5 }}>
                        Export this conversation as a lossless GachaChat ARCHIVE (including photos, memories &amp; lore) or plain-text LAYLA history.
                    </div>
                    <button type="button" className="gc-btn" onClick={() => {
                        const payload = buildArchivePayload({ character, thread, messages, memories, lorebook });
                        download(`${safeName}_archive.json`, JSON.stringify(payload, null, 2), 'application/json');
                    }}>
                        &gt; EXPORT_ARCHIVE (LOSSLESS JSON)
                    </button>
                    <button type="button" className="gc-btn gc-btn-secondary" onClick={() => {
                        const txt = buildLaylaPlainTextExport({ characterName: character?.name, userName, messages });
                        download(`${safeName}_layla.txt`, txt, 'text/plain');
                    }}>
                        &gt; EXPORT_LAYLA (PLAIN TEXT)
                    </button>
                    <button type="button" className="gc-btn gc-btn-ghost" onClick={() => fileRef.current?.click()}>
                        <UploadIcon size={12} /> IMPORT_ARCHIVE JSON
                    </button>
                    <input ref={fileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
                </div>
            </div>
        </div>
    );
}
