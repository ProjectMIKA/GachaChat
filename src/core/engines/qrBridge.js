// ✨ GACHACHAT QR BRIDGE ENGINE — Pure-JS QR generation & decoding (zero native deps) ✨
import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';

/**
 * Generate a 2D boolean module matrix for a QR code string.
 * Fail-closed: returns null on empty input.
 */
export function generateQrMatrix(text = '', errorCorrection = 'M') {
    const payload = String(text || '').trim();
    if (!payload) return null;
    const qr = qrcode(0, errorCorrection);
    qr.addData(payload);
    qr.make();
    const size = qr.getModuleCount();
    const modules = [];
    for (let r = 0; r < size; r += 1) {
        const row = [];
        for (let c = 0; c < size; c += 1) {
            row.push(Boolean(qr.isDark(r, c)));
        }
        modules.push(row);
    }
    return { size, modules };
}

/**
 * Decode a QR string from a Canvas ImageData object using jsQR.
 */
export function decodeQrFromImageData(imageData) {
    if (!imageData || !imageData.data || !imageData.width || !imageData.height) return '';
    try {
        const result = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
        });
        return result && typeof result.data === 'string' ? result.data.trim() : '';
    } catch {
        return '';
    }
}
