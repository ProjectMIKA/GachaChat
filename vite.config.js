import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Single self-contained dist/index.html for Layla WebView mini-app loading.
export default defineConfig({
    plugins: [react(), viteSingleFile()],
    base: './',
    define: {
        __APP_VERSION__: JSON.stringify(pkg.version || '1.0.0'),
    },
});
