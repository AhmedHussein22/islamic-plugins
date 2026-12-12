'use strict';

const assert = require('node:assert/strict');
const vscode = require('vscode');

async function run() {
    const cases = [
        ['dua', 'islamicDua', 'الدعاء'],
        ['adhkar', 'islamicAdhkar', 'الأذكار'],
        ['ayah-wa-waqfa', 'ayahWaWaqfa', 'آية ووقفة'],
    ];
    for (const [kind, section, title] of cases) {
        const id = `ahmedhussein22.${kind === 'ayah-wa-waqfa' ? kind : `islamic-${kind}`}`;
        const extension = vscode.extensions.getExtension(id);
        assert.ok(extension, `Extension found: ${id}`);
        const config = vscode.workspace.getConfiguration(section);
        assert.equal(config.get('intervalMinutes'), 60);
        await config.update('intervalMinutes', 0, vscode.ConfigurationTarget.Global);
        await extension.activate();
        await vscode.commands.executeCommand(`${section}.showNow`);
        let tab = vscode.window.tabGroups.activeTabGroup.activeTab;
        assert.equal(tab?.label, title);
        assert.ok(tab?.input instanceof vscode.TabInputWebview);
        await vscode.window.tabGroups.close(tab);
        await vscode.commands.executeCommand(`${section}.showNow`);
        tab = vscode.window.tabGroups.activeTabGroup.activeTab;
        assert.equal(tab?.label, title);
        await vscode.window.tabGroups.close(tab);
        console.log(`PASS ${id}: activated, settings applied, and command opened and reopened the webview`);
    }
}

module.exports = { run };
