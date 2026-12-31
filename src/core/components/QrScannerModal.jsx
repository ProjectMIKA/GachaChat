// ✨ GACHACHAT QR SCANNER MODAL — Camera scan, Photo upload & Paste link fallbacks ✨
import React, { useEffect, useRef, useState } from 'react';
import { parsePairingUri } from '../engines/bridgeProtocol.js';
import { decodeQrFromImageData } from '../engines/qrBridge.js';
import { CameraIcon, CloseIcon, QrIcon } from './Icons.jsx';

export default function QrScannerModal({ onPaired, onClose }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const fileInputRef = useRef(null);
    const [camActive, setCamActive] = useState(false);
    const [camError, setCamError] = useState('');
    const [status, setStatus] = useState('Point camera at the QR code in VS Code Den or GachaSwipe.com.');
    const [pasteInput, setPasteInput] = useState('');

    const stopCamera = () => {
        if (streamRef.current) {
            for (const track of streamRef.current.getTracks()) {
                try { track.stop(); } catch { /* ignore */ }
            }
            streamRef.current = null;
        }
        setCamActive(false);
    };

    const handleRawDecoded = (rawText) => {
        const parsed = parsePairingUri(rawText);
        if (!parsed) {
            setStatus('QR found, but it is not a valid GachaChat / Den pairing code.');
            return false;
        }
        stopCamera();
        onPaired?.(parsed);
        return true;
    };

    useEffect(() => {
        let alive = true;
        let timer = null;

        async function start() {
            if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
                if (alive) setCamError('Live camera unavailable in this WebView — use Snap Photo or Paste Link below.');
                return;
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: 'environment' } },
                    audio: false,
                });
                if (!alive) {
                    stream.getTracks().forEach((t) => t.stop());
                    return;
                }
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play().catch(() => {});
                }
                setCamActive(true);

                const detector = (typeof window !== 'undefined' && 'BarcodeDetector' in window)
                    ? new window.BarcodeDetector({ formats: ['qr_code'] })
                    : null;

                timer = setInterval(async () => {
                    const video = videoRef.current;
                    const canvas = canvasRef.current;
                    if (!alive || !video || !canvas || video.readyState < 2) return;
                    const w = Math.min(640, video.videoWidth || 0);
                    const h = Math.min(640, video.videoHeight || 0);
                    if (!w || !h) return;
                    if (detector) {
                        try {
                            const hits = await detector.detect(video);
                            if (hits && hits[0]?.rawValue) {
                                handleRawDecoded(hits[0].rawValue);
                                return;
                            }
                        } catch { /* fall back to jsQR */ }
                    }
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d', { willReadFrequently: true });
                    if (!ctx) return;
                    ctx.drawImage(video, 0, 0, w, h);
                    const decoded = decodeQrFromImageData(ctx.getImageData(0, 0, w, h));
                    if (decoded) handleRawDecoded(decoded);
                }, 220);
            } catch (err) {
                if (alive) {
                    setCamError('Camera permission denied or unavailable — use Snap Photo or Paste Link below.');
                }
            }
        }

        start();
        return () => {
            alive = false;
            if (timer) clearInterval(timer);
            stopCamera();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handlePhotoFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setStatus('Scanning photo...');
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            try {
                const maxSide = 1024;
                const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                const w = Math.max(1, Math.round(img.width * scale));
                const h = Math.max(1, Math.round(img.height * scale));
                const canvas = canvasRef.current || document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, w, h);
                const decoded = decodeQrFromImageData(ctx.getImageData(0, 0, w, h));
                if (!decoded) {
                    setStatus('No QR code detected in that image. Try moving closer or brighter lighting.');
                } else {
                    handleRawDecoded(decoded);
                }
            } finally {
                URL.revokeObjectURL(url);
            }
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            setStatus('Could not read that image.');
        };
        img.src = url;
        e.target.value = '';
    };

    const handleApplyPaste = () => {
        if (!pasteInput.trim()) return;
        if (!handleRawDecoded(pasteInput.trim())) {
            setStatus('Invalid link. Paste a gachachat://pair?... link or ws://...?token=DEN-... URL.');
        }
    };

    return (
        <div className="gc-modal-backdrop" onClick={() => { stopCamera(); onClose?.(); }}>
            <div className="gc-modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(var(--gc-primary-rgb), 0.28)' }}>
                    <div className="gc-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gc-primary)', fontWeight: 800, fontSize: 13 }}>
                        <QrIcon size={14} /> &gt; SCAN_BRIDGE_QR
                    </div>
                    <button type="button" className="gc-circle-btn close" onClick={() => { stopCamera(); onClose?.(); }}>
                        <CloseIcon size={13} />
                    </button>
                </div>

                <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '1 / 1',
                        maxHeight: 260,
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid rgba(var(--gc-primary-rgb), 0.45)',
                        background: '#050806',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        <video ref={videoRef} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: camActive ? 'block' : 'none' }} />
                        {camActive && (
                            <div style={{
                                position: 'absolute',
                                width: '64%',
                                height: '64%',
                                border: '2px solid var(--gc-primary)',
                                borderRadius: 12,
                                boxShadow: '0 0 0 999px rgba(0,0,0,0.35), inset 0 0 18px rgba(var(--gc-primary-rgb), 0.35)',
                                pointerEvents: 'none',
                            }} />
                        )}
                        {!camActive && (
                            <div className="gc-mono" style={{ padding: 18, textAlign: 'center', fontSize: 10.5, color: 'var(--gc-text-dim)', lineHeight: 1.5 }}>
                                {camError || 'Starting camera...'}
                            </div>
                        )}
                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                    </div>

                    <div className="gc-mono" style={{ fontSize: 10, color: 'var(--gc-primary)', textAlign: 'center', minHeight: 14 }}>
                        {status}
                    </div>

                    <button type="button" className="gc-btn" style={{ width: '100%', padding: '10px 12px' }} onClick={() => fileInputRef.current?.click()}>
                        <CameraIcon size={13} /> SNAP / UPLOAD QR PHOTO
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        style={{ display: 'none' }}
                        onChange={handlePhotoFile}
                    />

                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 10 }}>
                        <div className="gc-micro-label" style={{ marginBottom: 4 }}>OR PASTE PAIRING LINK</div>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <input
                                className="gc-input"
                                placeholder="gachachat://pair?host=..."
                                value={pasteInput}
                                onChange={(e) => setPasteInput(e.target.value)}
                            />
                            <button type="button" className="gc-btn gc-btn-secondary" onClick={handleApplyPaste}>
                                APPLY
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
