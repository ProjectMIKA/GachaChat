#!/usr/bin/env node
'use strict';
/**
 * Ensures React hooks used inside src/ are explicitly imported from 'react'.
 */
const fs = require('fs');
const path = require('path');

const HOOKS = [
    'useState', 'useEffect', 'useRef', 'useMemo', 'useCallback',
    'useReducer', 'useContext', 'useLayoutEffect', 'useId', 'useTransition',
];

function walk(dir, out = []) {
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(jsx?|tsx?)$/.test(entry.name)) out.push(full);
    }
    return out;
}

const srcRoot = path.resolve(__dirname, '..', 'src');
let failed = false;

for (const file of walk(srcRoot)) {
    const text = fs.readFileSync(file, 'utf8');
    const reactImportMatch = text.match(/import\s+(?:React\s*,\s*)?\{([^}]+)\}\s+from\s+['"]react['"]/);
    const imported = new Set(
        reactImportMatch
            ? reactImportMatch[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)
            : [],
    );
    for (const hook of HOOKS) {
        const callRe = new RegExp(`\\b${hook}\\s*\\(`);
        if (!callRe.test(text)) continue;
        // Skip React.useXxx
        const withoutNs = text.replace(new RegExp(`React\\.${hook}\\s*\\(`, 'g'), '');
        if (!callRe.test(withoutNs)) continue;
        if (!imported.has(hook)) {
            console.error(`Missing React import '${hook}' in ${path.relative(srcRoot, file)}`);
            failed = true;
        }
    }
}

if (failed) process.exit(1);
console.log('Hook imports check passed.');
