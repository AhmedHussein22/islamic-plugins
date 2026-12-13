'use strict';

const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCatalog, nextReminder } = require('../shared/catalog.cjs');
const { reminderHtml } = require('../shared/render.cjs');

function catalog(kind) {
    return parseCatalog(readFileSync(path.join(__dirname, '../../content', `${kind}.tsv`), 'utf8'));
}

test('parses the shared Quran and Sunnah catalogs without altering Arabic text', () => {
    const dua = catalog('dua');
    const adhkar = catalog('adhkar');
    assert.ok(dua.length >= 106);
    assert.ok(adhkar.length >= 35);
    assert.ok(dua.some(entry => entry.id === 'quran-7:23' && entry.text.startsWith('رَبَّنَا ظَلَمْنَآ')));
    assert.ok(adhkar.some(entry => entry.id === 'muslim-2694' && entry.sourceUrl === 'https://sunnah.com/muslim:2694'));
});

test('rejects broken rows, duplicate IDs, and unsafe source URLs', () => {
    const row = 'id\tنص\tالسياق\tالمصدر\thttps://example.com/';
    assert.throws(() => parseCatalog(row + '\n' + row), /Invalid reminder catalog entry/u);
    assert.throws(() => parseCatalog(row + '\nmalformed'), /Invalid reminder catalog row/u);
    assert.throws(() => parseCatalog(row.replace('https:', 'javascript:')), /Invalid reminder catalog entry/u);
});

test('does not immediately repeat the last entry and accepts an old catalog ID', () => {
    const entries = catalog('adhkar');
    assert.equal(nextReminder(entries, entries[0].id, () => 0).id, entries[1].id);
    assert.equal(nextReminder(entries, 'entry-from-an-older-catalog', () => 0).id, entries[0].id);
    assert.equal(nextReminder(entries, entries[0].id, () => 0.999).id, entries.at(-1).id);
});

test('the RTL webview places the hint and linked source below the text', () => {
    const entry = catalog('dua').find(item => item.id === 'quran-7:23');
    const html = reminderHtml(entry, 'الدعاء', 'https://example.com/style.css', 'https://example.com', true);
    assert.ok(html.includes('lang="ar" dir="rtl"'));
    assert.ok(html.indexOf(entry.text) < html.indexOf(entry.hint));
    assert.ok(html.indexOf(entry.hint) < html.indexOf(entry.source));
    assert.ok(html.includes(`href="${entry.sourceUrl}"`));
    assert.ok(html.includes('https://tanzil.net/'));
});

test('the renderer escapes text, hints and source metadata', () => {
    const html = reminderHtml({
        id: 'sample', text: '<script>bad</script>', hint: 'A & B',
        source: '"Source"', sourceUrl: 'https://example.com/?a=1&b=2',
    }, 'Title', 'style.css', 'https://example.com', false);
    assert.match(html, /&lt;script&gt;bad&lt;\/script&gt;/u);
    assert.match(html, /A &amp; B/u);
    assert.match(html, /&quot;Source&quot;/u);
    assert.match(html, /a=1&amp;b=2/u);
    assert.doesNotMatch(html, /<script>/u);
});
