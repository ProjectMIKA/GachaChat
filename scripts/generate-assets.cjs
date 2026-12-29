#!/usr/bin/env node
'use strict';
/**
 * Procedural Terminal-Green neon PNG asset generator for GachaChat (zero deps).
 * Generates icon.png (256x256) and bg.png (512x912).
 */
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        t[n] = c >>> 0;
    }
    return t;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;
    const stride = width * 4;
    const raw = Buffer.alloc((stride + 1) * height);
    for (let y = 0; y < height; y++) {
        raw[y * (stride + 1)] = 0;
        rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
    }
    const idat = zlib.deflateSync(raw, { level: 9 });
    return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }
function hash2(x, y) {
    let h = (x * 73856093) ^ (y * 19349663);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function buildIcon() {
    const W = 256, H = 256;
    const px = Buffer.alloc(W * H * 4);
    const cx = W / 2, cy = H / 2 - 4;
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            let r = 5, g = 8, b = 6;
            const dx = (x - cx) / 115;
            const dy = (y - cy) / 115;
            const d = Math.sqrt(dx * dx + dy * dy);
            const halo = Math.max(0, 1 - d);
            g += 68 * halo * halo * halo;
            b += 20 * halo * halo * halo;
            r += 10 * halo * halo;

            // Outer rounded bezel
            const bx = Math.abs(x - W / 2);
            const by = Math.abs(y - H / 2);
            const corner = Math.hypot(Math.max(bx - 88, 0), Math.max(by - 88, 0));
            if (corner > 24 && corner < 29 && bx <= 117 && by <= 117) {
                r = 0; g = 255; b = 65;
            }

            // Faceted Soul Gem diamond in center
            const gx = Math.abs(x - cx) / 44;
            const gy = Math.abs(y - cy) / 62;
            const gemDist = gx + gy;
            if (gemDist <= 1.0) {
                const edge = gemDist > 0.87;
                const innerFacet = Math.abs(gx - gy * 0.45) < 0.08 && gemDist < 0.85;
                const spec = (x < cx - 4 && y < cy - 8 && gemDist < 0.52);
                if (edge) {
                    r = 160; g = 255; b = 180;
                } else if (spec) {
                    r = 225; g = 255; b = 230;
                } else if (innerFacet) {
                    r = 70; g = 255; b = 110;
                } else {
                    const depth = 1 - gemDist * 0.65;
                    r = 8 * depth; g = 225 * depth; b = 78 * depth;
                }
            }

            // Chat wave arc under gem
            const ry = y - (cy + 82);
            const rx = Math.abs(x - cx);
            if (ry >= -3 && ry <= 3 && rx <= 48 - Math.abs(ry) * 2) {
                r = 0; g = 255; b = 65;
            }

            if (y % 4 === 0) { r *= 0.86; g *= 0.86; b *= 0.86; }
            if (hash2(x, y) > 0.996) { r = 120; g = 255; b = 160; }

            px[i] = clamp255(r);
            px[i + 1] = clamp255(g);
            px[i + 2] = clamp255(b);
            px[i + 3] = 255;
        }
    }
    return encodePNG(W, H, px);
}

function buildBg() {
    const W = 512, H = 912;
    const px = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            const nx = (x - W / 2) / (W * 0.55);
            const ny = (y - H * 0.42) / (H * 0.48);
            const dist = Math.sqrt(nx * nx + ny * ny);
            const bloom = Math.max(0, 1 - dist);
            let r = 4 + 8 * bloom * bloom;
            let g = 7 + 34 * bloom * bloom;
            let b = 5 + 14 * bloom * bloom;

            // Subtle terminal grid
            if (x % 32 === 0 || y % 32 === 0) {
                g += 10 * Math.max(0.15, bloom);
                r += 2 * Math.max(0.15, bloom);
            }
            if (y % 3 === 0) { r *= 0.88; g *= 0.88; b *= 0.88; }
            if (hash2(x, y) > 0.9975) {
                const s = 0.5 + 0.5 * bloom;
                r += 80 * s; g += 220 * s; b += 110 * s;
            }
            px[i] = clamp255(r);
            px[i + 1] = clamp255(g);
            px[i + 2] = clamp255(b);
            px[i + 3] = 255;
        }
    }
    return encodePNG(W, H, px);
}

const outDir = path.resolve(__dirname, '..');
fs.writeFileSync(path.join(outDir, 'icon.png'), buildIcon());
fs.writeFileSync(path.join(outDir, 'bg.png'), buildBg());
console.log('Generated icon.png (256x256) and bg.png (512x912).');
