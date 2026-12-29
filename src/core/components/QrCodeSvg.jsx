// ✨ GACHACHAT CRISP SVG QR CODE — High-contrast quiet zone for instant mobile scanning ✨
import React, { useMemo } from 'react';
import { generateQrMatrix } from '../engines/qrBridge.js';

export default function QrCodeSvg({ value = '', size = 184, quietZone = 3 }) {
    const matrix = useMemo(() => generateQrMatrix(value, 'M'), [value]);

    const paths = useMemo(() => {
        if (!matrix) return '';
        let d = '';
        for (let r = 0; r < matrix.size; r += 1) {
            const row = matrix.modules[r];
            for (let c = 0; c < matrix.size; c += 1) {
                if (row[c]) {
                    d += `M${c + quietZone},${r + quietZone}h1v1h-1z`;
                }
            }
        }
        return d;
    }, [matrix, quietZone]);

    if (!matrix) return null;
    const total = matrix.size + quietZone * 2;

    return (
        <div
            style={{
                display: 'inline-flex',
                padding: 8,
                borderRadius: 10,
                background: '#FFFFFF',
                border: '2px solid var(--gc-primary)',
                boxShadow: '0 0 22px rgba(var(--gc-primary-rgb), 0.3)',
            }}
        >
            <svg
                width={size}
                height={size}
                viewBox={`0 0 ${total} ${total}`}
                shapeRendering="crispEdges"
                role="img"
                aria-label="VS Code Den Bridge Pairing QR Code"
                style={{ display: 'block', width: size, height: size }}
            >
                <rect width={total} height={total} fill="#FFFFFF" />
                <path d={paths} fill="#050806" />
            </svg>
        </div>
    );
}
