'use strict';

const fs = require('node:fs/promises');
const vscode = require('vscode');
const { parseCatalog, nextReminder } = require('./catalog.cjs');
const { reminderHtml } = require('./render.cjs');
const manifest = require('./package.json');

async function activate(context) {
    const { title, settingsSection, showCommand, quranAttribution } = manifest.reminders;
    const catalog = parseCatalog(await fs.readFile(context.asAbsolutePath('reminders.tsv'), 'utf8'));
    const media = vscode.Uri.joinPath(context.extensionUri, 'media');
    let lastId = context.globalState.get('lastReminderId');
    let panel;
    let timer;
    let notificationOpen = false;
    let disposed = false;

    const dispose = () => {
        disposed = true;
        clearInterval(timer);
        panel?.dispose();
    };
    context.subscriptions.push(new vscode.Disposable(dispose));

    function pickReminder() {
        const reminder = nextReminder(catalog, lastId);
        lastId = reminder.id;
        void context.globalState.update('lastReminderId', lastId).then(undefined, error => {
            console.error(`[${manifest.name}] Could not save the last reminder ID.`, error);
        });
        return reminder;
    }

    function showCard(reminder) {
        if (!panel) {
            panel = vscode.window.createWebviewPanel(settingsSection, title, vscode.ViewColumn.Active, {
                enableScripts: false,
                localResourceRoots: [media],
            });
            panel.onDidDispose(() => { panel = undefined; });
        }
        const stylesheet = panel.webview.asWebviewUri(vscode.Uri.joinPath(media, 'reminder.css'));
        panel.webview.html = reminderHtml(reminder, title, stylesheet.toString(),
            panel.webview.cspSource, quranAttribution);
        panel.reveal();
    }

    async function showScheduledReminder() {
        if (!vscode.window.state.focused || notificationOpen || disposed) return;
        const reminder = pickReminder();
        const action = 'اقرأ النص والمرجع';
        notificationOpen = true;
        try {
            const picked = await vscode.window.showInformationMessage(
                `${reminder.text}\n${reminder.hint}\n${reminder.source}`, action);
            if (picked === action && !disposed) showCard(reminder);
        } finally {
            notificationOpen = false;
        }
    }

    function schedule() {
        clearInterval(timer);
        const minutes = vscode.workspace.getConfiguration(settingsSection).get('intervalMinutes', 60);
        if ([30, 60, 120].includes(minutes)) {
            timer = setInterval(() => {
                void showScheduledReminder().catch(error => {
                    console.error(`[${manifest.name}] Could not show a reminder.`, error);
                });
            }, minutes * 60_000);
        }
    }

    context.subscriptions.push(
        vscode.commands.registerCommand(showCommand, () => showCard(pickReminder())),
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration(`${settingsSection}.intervalMinutes`)) schedule();
        }),
    );
    schedule();
}

module.exports = { activate };
