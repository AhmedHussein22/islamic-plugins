'use strict';

function escapeHtml(str) {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return str.replace(/[&<>"']/gu, char => entities[char]);
}

function reminderHtml(reminder, title, stylesheet, cspSource, quranAttribution, repeatUrl) {
    const { text, hint, source, sourceUrl } = reminder;
    const attribution = quranAttribution && reminder.id.startsWith('quran-')
        ? '<p class="attribution">نص الآية من <a href="https://tanzil.net/">مشروع تنزيل</a></p>'
        : '';
    const recall = repeatUrl
        ? `<p class="actions"><a class="recall" href="${escapeHtml(repeatUrl)}">رجّعلي الآية دي بكرة</a></p>`
        : '';

    return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${escapeHtml(cspSource)};">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="${escapeHtml(stylesheet)}">
</head>
<body>
  <main>
    <article aria-label="${escapeHtml(title)}">
      <p class="reminder">${escapeHtml(text)}</p>
      <p class="hint">${escapeHtml(hint)}</p>
      <p class="source"><a href="${escapeHtml(sourceUrl)}">${escapeHtml(source)}</a></p>
      ${attribution}
      ${recall}
    </article>
  </main>
</body>
</html>`;
}

module.exports = { reminderHtml };
