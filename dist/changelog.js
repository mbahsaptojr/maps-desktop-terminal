'use strict';

(() => {
  const { version, updatedAt, complete, entries } = window.MAPS_CHANGELOG;
  const labels = {
    en: { version: 'Version', updated: 'Last updated', title: 'Changelog', incomplete: 'Some changes are unavailable.' },
    id: { version: 'Versi', updated: 'Terakhir diperbarui', title: 'Riwayat perubahan', incomplete: 'Sebagian riwayat perubahan tidak tersedia.' },
  };

  function dateLabel(timestamp, language) {
    return new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-GB', {
      timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).format(new Date(timestamp)) + ' WIB';
  }

  function summary(language) {
    const text = labels[language] || labels.en;
    return {
      version: `${text.version} ${version}`,
      updated: `${text.updated} ${dateLabel(updatedAt, language)}`,
      timestamp: updatedAt,
      title: text.title,
    };
  }

  window.MAPSChangelog = { summary };

  const page = document.querySelector('.changelog-page');
  if (!page) return;

  let preferences;
  try { preferences = JSON.parse(localStorage.getItem('maps-studio-v1')); } catch {}
  const language = preferences?.language === 'id' ? 'id' : 'en';
  const text = labels[language];
  document.documentElement.lang = language;
  document.body.dataset.theme = preferences?.theme === 'light' ? 'light' : 'dark';
  document.title = `${text.title} · MAPS Desktop`;
  page.querySelector('h1').textContent = text.title;
  const release = summary(language);
  page.querySelector('.changelog-version').textContent = release.version;
  const stamp = page.querySelector('.changelog-updated');
  stamp.dateTime = updatedAt;
  stamp.textContent = release.updated;
  const notice = page.querySelector('.changelog-notice');
  notice.textContent = text.incomplete;
  notice.hidden = complete;

  const rows = document.createDocumentFragment();
  for (const [sha, timestamp, subject] of entries) {
    const row = document.createElement('li');
    const title = document.createElement('span');
    title.textContent = subject;
    const time = document.createElement('time');
    time.dateTime = timestamp;
    time.textContent = dateLabel(timestamp, language);
    const commit = document.createElement('a');
    commit.href = `https://github.com/ynantr/maps-desktop/commit/${sha}`;
    commit.textContent = sha.slice(0, 7);
    row.append(title, time, commit);
    rows.append(row);
  }
  page.querySelector('.changelog-entries').append(rows);
})();
