'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('reconfigures the timer, skips unfocused windows, and opens the notified entry', async () => {
    const manifest = require('../adhkar/package.json');
    const module = { exports: {} };
    const savedIds = [];
    const timers = new Map();
    const notifications = [];
    const subscriptions = [];
    const windowState = { focused: false };
    const panel = {
        webview: { asWebviewUri: uri => uri, cspSource: 'https://example.com' },
        onDidDispose() {},
        reveal() {},
        dispose() {},
    };
    let interval = 60;
    let onChange;
    let runCommand;
    let respond;
    const vscode = {
        Disposable: class { constructor(dispose) { this.dispose = dispose; } },
        Uri: { joinPath: (...parts) => parts.join('/') },
        ViewColumn: { Active: -1 },
        commands: {
            registerCommand(id, handler) {
                assert.equal(id, manifest.reminders.showCommand);
                runCommand = handler;
            },
        },
        workspace: {
            getConfiguration: () => ({ get: () => interval }),
            onDidChangeConfiguration: handler => { onChange = handler; },
        },
        window: {
            state: windowState,
            createWebviewPanel: () => panel,
            showInformationMessage(message, action) {
                notifications.push({ message, action });
                return new Promise(resolve => { respond = resolve; });
            },
        },
    };

    vm.runInNewContext(readFileSync(path.join(__dirname, '../shared/extension.cjs'), 'utf8'), {
        module,
        require(name) {
            if (name === 'vscode') return vscode;
            if (name === './package.json') return manifest;
            if (name.startsWith('./')) return require(path.join(__dirname, '../shared', name));
            return require(name);
        },
        setInterval(callback, delay) {
            const key = Symbol();
            timers.set(key, { callback, delay });
            return key;
        },
        clearInterval: id => timers.delete(id),
        console,
    });

    await module.exports.activate({
        asAbsolutePath: () => path.join(__dirname, '../../content/adhkar.tsv'),
        extensionUri: 'file:///extension',
        globalState: {
            get: () => 'muslim-2694',
            update: async (key, id) => { savedIds.push(id); },
        },
        subscriptions,
    });

    let timer = [...timers.values()][0];
    assert.equal(timer.delay, 3_600_000);
    timer.callback();
    assert.equal(notifications.length, 0);

    interval = 30;
    onChange({ affectsConfiguration: key => key === 'islamicAdhkar.intervalMinutes' });
    assert.equal(timers.size, 1);
    timer = [...timers.values()][0];
    assert.equal(timer.delay, 1_800_000);
    windowState.focused = true;
    timer.callback();
    timer.callback();
    assert.equal(notifications.length, 1);
    assert.notEqual(savedIds[0], 'muslim-2694');

    respond(notifications[0].action);
    await new Promise(setImmediate);
    const [text, hint, source] = notifications[0].message.split('\n');
    const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    assert.ok(panel.webview.html.includes(escape(text)));
    assert.ok(panel.webview.html.includes(escape(hint)));
    assert.ok(panel.webview.html.includes(escape(source)));
    runCommand();
    assert.notEqual(savedIds[1], savedIds[0]);

    interval = 0;
    onChange({ affectsConfiguration: () => true });
    assert.equal(timers.size, 0);
    subscriptions[0].dispose();
});
