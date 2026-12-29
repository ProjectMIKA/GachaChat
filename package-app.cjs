const fs = require('fs');
const archiver = require('archiver');
const path = require('path');

const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
const version = pkg.version || '1.0.0';
const zipName = `GachaChat_v${version}.zip`;
const buildsDir = path.join(__dirname, 'builds');

// Layla WebView does not execute `<script type="module" crossorigin>` reliably;
// rewrite built HTML to deferred classic script (proven GachaSwipe/SOUL.SYS scar).
const htmlPath = path.join(__dirname, 'dist', 'index.html');
if (fs.existsSync(htmlPath)) {
    let html = fs.readFileSync(htmlPath, 'utf8');
    html = html.replace(/<script\s+type="module"\s+crossorigin[^>]*>/g, '<script defer>');
    html = html.replace(/<script\s+type="module"[^>]*>/g, '<script defer>');
    fs.writeFileSync(htmlPath, html);
}

function createZip(filename) {
    return new Promise((resolve, reject) => {
        const targetPath = path.join(buildsDir, filename);
        const outputStream = fs.createWriteStream(targetPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        outputStream.on('close', () => {
            console.log(`[${filename}] ${archive.pointer()} total bytes`);
            resolve();
        });
        archive.on('error', reject);

        archive.pipe(outputStream);
        archive.directory('dist/', false);
        archive.file('app.json', { name: 'app.json' });
        if (fs.existsSync('icon.png')) archive.file('icon.png', { name: 'icon.png' });
        if (fs.existsSync('bg.png')) archive.file('bg.png', { name: 'bg.png' });
        archive.finalize();
    });
}

async function main() {
    if (!fs.existsSync(buildsDir)) fs.mkdirSync(buildsDir, { recursive: true });
    console.log(`Building GachaChat v${version} artifact...`);
    await createZip(zipName);
    console.log(`\nArtifact ready: builds/${zipName}`);
}

main().catch((err) => {
    console.error('Packaging failed:', err);
    process.exit(1);
});
