'use strict';

const { copyFileSync, mkdirSync, rmSync } = require('node:fs');
const path = require('node:path');
const { createVSIX } = require('@vscode/vsce');

const buildRoot = path.join(__dirname, 'build');

async function build() {
    const packageExtensions = process.argv.includes('--vsix');
    for (const kind of ['dua', 'adhkar', 'ayah']) {
        const target = path.join(buildRoot, kind);
        rmSync(target, { recursive: true, force: true });
        mkdirSync(path.join(target, 'media'), { recursive: true });

        for (const file of ['package.json', 'README.md', 'icon.png']) {
            copyFileSync(path.join(__dirname, kind, file), path.join(target, file));
        }
        for (const file of ['extension.cjs', 'catalog.cjs', 'render.cjs', 'ayah-policy.cjs']) {
            copyFileSync(path.join(__dirname, 'shared', file), path.join(target, file));
        }
        copyFileSync(path.join(__dirname, 'shared', 'reminder.css'), path.join(target, 'media/reminder.css'));
        copyFileSync(path.join(__dirname, '..', 'content', `${kind}.tsv`), path.join(target, 'reminders.tsv'));
        copyFileSync(path.join(__dirname, '..', 'LICENSE'), path.join(target, 'LICENSE'));
        if (kind !== 'adhkar') {
            copyFileSync(path.join(__dirname, '..', 'content', 'TANZIL-NOTICE.txt'),
                path.join(target, 'TANZIL-NOTICE.txt'));
        }

        if (packageExtensions) {
            const { name, version } = require(path.join(target, 'package.json'));
            await createVSIX({
                cwd: target,
                packagePath: path.join(buildRoot, `${name}-${version}.vsix`),
                dependencies: false,
            });
        }
    }
}

build().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
