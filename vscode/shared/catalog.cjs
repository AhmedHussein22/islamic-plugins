'use strict';

function parseCatalog(tsv) {
    const entries = [];
    const ids = new Set();

    for (const line of tsv.split(/\r?\n/u)) {
        if (!line.trim() || line.startsWith('#')) continue;
        const fields = line.split('\t');
        if (fields.length !== 5 || fields.some(field => !field.trim())) {
            throw new Error('Invalid reminder catalog row.');
        }
        const [id, text, hint, source, sourceUrl] = fields;
        if (ids.has(id) || new URL(sourceUrl).protocol !== 'https:') {
            throw new Error(`Invalid reminder catalog entry: ${id}`);
        }
        ids.add(id);
        entries.push({ id, text, hint, source, sourceUrl });
    }

    if (entries.length < 2) throw new Error('A reminder catalog needs at least two entries.');
    return entries;
}

function nextReminder(entries, lastId, random = Math.random) {
    const candidates = entries.filter(entry => entry.id !== lastId);
    return candidates[Math.floor(random() * candidates.length)];
}

module.exports = { parseCatalog, nextReminder };
