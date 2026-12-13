'use strict';

function localDay(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

function repeatTomorrow(id, now = new Date()) {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return { id, day: localDay(tomorrow) };
}

function selectAyah(entries, state, automatic, now = new Date(), random = Math.random) {
    const { recent = [], repeat } = state;
    const due = Boolean(automatic && repeat && repeat.day <= localDay(now));
    const queued = due ? entries.find(entry => entry.id === repeat.id) : undefined;
    const available = entries.filter(entry => entry.id !== repeat?.id);
    const fresh = available.filter(entry => !recent.includes(entry.id));
    const pool = fresh.length ? fresh : available.length ? available : entries;
    const entry = queued ?? pool[Math.floor(random() * pool.length)];

    return {
        entry,
        state: {
            recent: [...recent.filter(id => id !== entry.id), entry.id].slice(-10),
            repeat: due ? undefined : repeat,
        },
    };
}

module.exports = { repeatTomorrow, selectAyah };
