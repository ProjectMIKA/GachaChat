import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('src/main.jsx waits for DOMContentLoaded before mounting createRoot (Layla inline-script scar)', () => {
    const mainPath = path.resolve(__dirname, '..', 'src', 'main.jsx');
    const src = fs.readFileSync(mainPath, 'utf8');
    assert.match(src, /document\.readyState\s*===\s*['"]loading['"]/);
    assert.match(src, /addEventListener\(\s*['"]DOMContentLoaded['"]/);
    assert.match(src, /try\s*\{[\s\S]*createRoot\(/);
    assert.match(src, /BootErrorBoundary/);
});
