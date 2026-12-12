'use strict';

const { mkdtempSync, rmSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runTests } = require('@vscode/test-electron');

async function main() {
    const root = path.join(__dirname, '..');
    const isolation = mkdtempSync(path.join(os.tmpdir(), 'islamic-vscode-test-'));
    try {
        const userData = path.join(isolation, 'user-data');
        const args = ['--user-data-dir', userData, '--extensions-dir', path.join(isolation, 'extensions'),
            '--skip-welcome', '--skip-release-notes', '--disable-gpu', '--disable-telemetry'];
        if (process.env.VSCODE_TEST_NO_SANDBOX === '1') args.push('--no-sandbox');
        await runTests({
            version: 'stable',
            vscodeExecutablePath: process.env.VSCODE_EXECUTABLE,
            extensionDevelopmentPath: ['dua', 'adhkar', 'ayah'].map(kind => path.join(root, 'build', kind)),
            extensionTestsPath: path.join(__dirname, 'extension-host.cjs'),
            launchArgs: args,
        });
    } finally {
        rmSync(isolation, { recursive: true, force: true });
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
