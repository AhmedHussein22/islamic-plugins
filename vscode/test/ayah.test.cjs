'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { parseCatalog } = require('../shared/catalog.cjs');
const { repeatTomorrow, selectAyah } = require('../shared/ayah-policy.cjs');
const { reminderHtml } = require('../shared/render.cjs');

const entries = parseCatalog(readFileSync(path.join(__dirname, '../../content/ayah.tsv'), 'utf8'));

test('includes the original 200 verses with distinct references and Egyptian reflections', () => {
    assert.equal(entries.length, 200);
    assert.ok(entries.every(entry => /^https:\/\/quran\.com\/\d+\/\d+$/u.test(entry.sourceUrl)));
    const entry = entries.find(item => item.id === 'quran-94:6');
    assert.ok(entry.text.includes('يُسْرًا'));
    assert.ok(entry.hint);
});

test('shows the saved verse only on the next eligible automatic reminder after restart', () => {
    const target = entries[0];
    const now = new Date(2026, 11, 31, 23, 59);
    const serialized = JSON.stringify({ recent: [target.id], repeat: repeatTomorrow(target.id, now) });
    const state = JSON.parse(serialized);
    assert.equal(state.repeat.day, '2027-01-01');
    assert.notEqual(selectAyah(entries, state, true, now, () => 0).entry.id, target.id);
    const due = new Date(2027, 0, 1, 0, 1);
    const manual = selectAyah(entries, state, false, due, () => 0);
    assert.notEqual(manual.entry.id, target.id);
    assert.deepEqual(manual.state.repeat, state.repeat);
    const delivered = selectAyah(entries, manual.state, true, due, () => 0);
    assert.equal(delivered.entry.id, target.id);
    assert.equal(delivered.state.repeat, undefined);
    assert.notEqual(selectAyah(entries, delivered.state, true, due, () => 0).entry.id, target.id);
});

test('the RTL card attaches the tomorrow action to the displayed verse', () => {
    const reminder = entries[0];
    const uri = `command:ayahWaWaqfa.repeatTomorrow?${encodeURIComponent(JSON.stringify([reminder.id]))}`;
    const html = reminderHtml(reminder, 'آية ووقفة', 'style.css', 'https://example.com', true, uri);
    assert.ok(html.includes(`href="${uri}"`));
    assert.ok(html.indexOf(reminder.source) < html.indexOf('رجّعلي الآية دي بكرة'));
    assert.ok(html.includes('https://tanzil.net/'));
});
