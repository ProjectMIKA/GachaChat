#!/usr/bin/env node
/**
 * ✨ GachaChat ↔ VS Code Den Shared-Core Sync Gate ✨
 * Mirrors GachaSwipe's sync-web-core.cjs SHA-256 contract.
 *
 *   node scripts/sync-den-core.cjs --check   # exit 1 on drift
 *   node scripts/sync-den-core.cjs --apply   # copy GachaChat/src/core -> MIKA-Engine/vscode-extension/webview/den/core
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SOURCE_REL = 'src/core';
const DEFAULT_TARGET_SUBPATH = path.join('MIKA-Engine', 'vscode-extension', 'webview', 'den', 'core');

function toPosix(p) {
    return p.split(path.sep).join('/');
}

function walkFiles(baseDir, relDir = '', out = []) {
    const abs = relDir ? path.join(baseDir, relDir) : baseDir;
    if (!fs.existsSync(abs)) return out;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
        const rel = toPosix(relDir ? path.join(relDir, entry.name) : entry.name);
        if (entry.isDirectory()) walkFiles(baseDir, rel, out);
        else if (entry.isFile()) out.push(rel);
    }
    return out;
}

function sha256File(absPath) {
    return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function planSync(sourceDir, targetDir) {
    const sourceFiles = walkFiles(sourceDir).sort();
    const toCopy = [];
    const inSync = [];
    for (const rel of sourceFiles) {
        const srcAbs = path.join(sourceDir, rel);
        const tgtAbs = path.join(targetDir, rel);
        if (!fs.existsSync(tgtAbs) || sha256File(srcAbs) !== sha256File(tgtAbs)) {
            toCopy.push(rel);
        } else {
            inSync.push(rel);
        }
    }
    const sourceSet = new Set(sourceFiles);
    const targetExtras = walkFiles(targetDir).filter((rel) => !sourceSet.has(rel)).sort();
    return { sourceFiles, toCopy, inSync, targetExtras };
}

function applySync(sourceDir, targetDir, plan) {
    const copied = [];
    for (const rel of plan.toCopy) {
        const srcAbs = path.join(sourceDir, rel);
        const tgtAbs = path.join(targetDir, rel);
        fs.mkdirSync(path.dirname(tgtAbs), { recursive: true });
        fs.copyFileSync(srcAbs, tgtAbs);
        copied.push(rel);
    }
    return copied;
}

function parseArg(flag) {
    const idx = process.argv.indexOf(flag);
    return idx >= 0 && process.argv[idx + 1] ? path.resolve(process.argv[idx + 1]) : null;
}

function main() {
    const repoRoot = path.resolve(__dirname, '..');
    const sourceDir = parseArg('--source') || path.join(repoRoot, SOURCE_REL);
    const targetDir = parseArg('--target') || path.resolve(repoRoot, '..', DEFAULT_TARGET_SUBPATH);
    const isApply = process.argv.includes('--apply');

    if (!fs.existsSync(sourceDir)) {
        console.error(`Source core directory missing: ${sourceDir}`);
        process.exit(1);
    }

    const plan = planSync(sourceDir, targetDir);
    if (isApply) {
        const copied = applySync(sourceDir, targetDir, plan);
        console.log(`SYNC APPLY: copied ${copied.length} file(s), ${plan.inSync.length} already in sync.`);
        for (const rel of copied) console.log(`  + ${rel}`);
        if (plan.targetExtras.length) {
            console.log(`INFO: ${plan.targetExtras.length} extra file(s) left untouched in target.`);
        }
        return;
    }

    if (plan.toCopy.length > 0) {
        console.error(`SYNC DRIFT: ${plan.toCopy.length} file(s) out of sync between GachaChat and VS Code Den.`);
        for (const rel of plan.toCopy) console.error(`  ! ${rel}`);
        process.exit(1);
    }
    console.log(`SYNC OK: all ${plan.inSync.length} shared-core file(s) match byte-for-byte.`);
}

main();
