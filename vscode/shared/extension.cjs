'use strict';

const fs = require('node:fs/promises');
const vscode = require('vscode');
const { parseCatalog, nextReminder } = require('./catalog.cjs');
const { reminderHtml } = require('./render.cjs');
const manifest = require('./package.json');

async function activate(context) {
    const { title, settingsSection, showCommand, quranAttribution, repeatCommand } = manifest.reminders;
    const ayahPolicy = repeatCommand ? require('./ayah-policy.cjs') : undefined;
    const catalog = parseCatalog(await fs.readFile(context.asAbsolutePath('reminders.tsv'), 'utf8'));
    const media = vscode.Uri.joinPath(context.extensionUri, 'media');
    let lastId = context.globalState.get('lastReminderId');
    let ayahState = context.globalState.get('ayahState', {});
    let displayedId;
    let panel;
    let timer;
    let activeNotification;
    let notificationTimeout;
    let disposed = false;

    const dispose = () => {
        disposed = true;
        clearInterval(timer);
        clearTimeout(notificationTimeout);
        activeNotification = undefined;
        panel?.dispose();
    };
    context.subscriptions.push(new vscode.Disposable(dispose));

    function pickReminder(automatic) {
        if (ayahPolicy) {
            const selection = ayahPolicy.selectAyah(catalog, ayahState, automatic);
            ayahState = selection.state;
            void context.globalState.update('ayahState', ayahState).then(undefined, error => {
                console.error(`[${manifest.name}] Could not save ayah history.`, error);
            });
            return selection.entry;
        }
        const reminder = nextReminder(catalog, lastId);
        lastId = reminder.id;
        void context.globalState.update('lastReminderId', lastId).then(undefined, error => {
            console.error(`[${manifest.name}] Could not save the last reminder ID.`, error);
        });
        return reminder;
    }

    function showCard(reminder) {
        displayedId = reminder.id;
        if (!panel) {
            panel = vscode.window.createWebviewPanel(settingsSection, title, vscode.ViewColumn.Active, {
                enableScripts: false,
                enableCommandUris: repeatCommand ? [repeatCommand] : false,
                localResourceRoots: [media],
            });
            panel.onDidDispose(() => {
                panel = undefined;
                displayedId = undefined;
            });
        }
        const stylesheet = panel.webview.asWebviewUri(vscode.Uri.joinPath(media, 'reminder.css'));
        const repeatUrl = repeatCommand
            ? `command:${repeatCommand}?${encodeURIComponent(JSON.stringify([reminder.id]))}`
            : undefined;
        panel.webview.html = reminderHtml(reminder, title, stylesheet.toString(),
            panel.webview.cspSource, quranAttribution, repeatUrl);
        panel.reveal();
    }

    async function scheduleRepeat(id) {
        if (disposed || !ayahPolicy) return;
        const previous = ayahState;
        const pending = { ...ayahState, repeat: ayahPolicy.repeatTomorrow(id) };
        ayahState = pending;
        try {
            await context.globalState.update('ayahState', pending);
            void vscode.window.showInformationMessage('هترجعلك الآية مع أول تذكير مستحق من بكرة.');
        } catch (error) {
            if (ayahState === pending) ayahState = previous;
            console.error(`[${manifest.name}] Could not save the repeat request.`, error);
            void vscode.window.showErrorMessage('ما قدرناش نحفظ تذكير الآية. جرّب تاني.');
        }
    }

    async function showScheduledReminder() {
        if (!vscode.window.state.focused || activeNotification || disposed) return;
        const reminder = pickReminder(true);
        const action = 'اقرأ النص والمرجع';
        const repeat = 'رجّعلي الآية دي بكرة';
        const notification = {};
        activeNotification = notification;
        notificationTimeout = setTimeout(() => {
            if (activeNotification === notification) {
                activeNotification = undefined;
                notificationTimeout = undefined;
            }
        }, 5 * 60_000);
        try {
            const picked = await vscode.window.showInformationMessage(
                `${reminder.text}\n${reminder.hint}\n${reminder.source}`,
                ...(repeatCommand ? [action, repeat] : [action]));
            if (picked === action && !disposed) showCard(reminder);
            if (picked === repeat && repeatCommand) await scheduleRepeat(reminder.id);
        } finally {
            if (activeNotification === notification) {
                clearTimeout(notificationTimeout);
                notificationTimeout = undefined;
                activeNotification = undefined;
            }
        }
    }

    function schedule() {
        clearInterval(timer);
        const minutes = vscode.workspace.getConfiguration(settingsSection).get('intervalMinutes', 60);
        const intervals = manifest.contributes.configuration.properties[`${settingsSection}.intervalMinutes`].enum;
        if (minutes > 0 && intervals.includes(minutes)) {
            timer = setInterval(() => {
                void showScheduledReminder().catch(error => {
                    console.error(`[${manifest.name}] Could not show a reminder.`, error);
                });
            }, minutes * 60_000);
        }
    }

    context.subscriptions.push(
        vscode.commands.registerCommand(showCommand, () => showCard(pickReminder(false))),
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration(`${settingsSection}.intervalMinutes`)) schedule();
        }),
    );
    if (repeatCommand) {
        context.subscriptions.push(vscode.commands.registerCommand(repeatCommand, id => {
            if (typeof id === 'string' && id === displayedId) return scheduleRepeat(id);
        }));
    }
    schedule();
}

module.exports = { activate };
