/* Popup: shows the upcoming agenda and a quick-add form. */

const el = (id) => document.getElementById(id);

function renderAgenda(data) {
  const list = el('agendaList');
  list.innerHTML = '';
  const activities = data.activities || [];
  if (activities.length === 0) {
    list.innerHTML = '<div class="empty">Nothing scheduled in the next two weeks.</div>';
    return;
  }
  // Group by date.
  const groups = new Map();
  for (const a of activities) {
    if (!groups.has(a.date)) groups.set(a.date, []);
    groups.get(a.date).push(a);
  }
  for (const [date, items] of groups) {
    const group = document.createElement('div');
    group.className = 'daygroup';
    const hdr = document.createElement('div');
    hdr.className = 'dayhdr';
    hdr.textContent = formatDateLabel(date);
    group.appendChild(hdr);

    for (const a of items) {
      const row = document.createElement('div');
      row.className = 'activity';

      const dot = document.createElement('span');
      dot.className = 'dot';
      if (a.colorCode) dot.style.background = a.colorCode;
      row.appendChild(dot);

      const time = document.createElement('span');
      time.className = 'time';
      time.textContent = a.startTime ? `${a.startTime}${a.endTime ? '–' + a.endTime : ''}` : 'all day';
      row.appendChild(time);

      const body = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'title';
      title.textContent = a.title;
      body.appendChild(title);
      const metaBits = [];
      if (a.childName) metaBits.push(a.childName);
      if (a.location) metaBits.push(a.location);
      if (metaBits.length) {
        const meta = document.createElement('div');
        meta.className = 'meta';
        meta.textContent = metaBits.join(' · ');
        body.appendChild(meta);
      }
      row.appendChild(body);
      group.appendChild(row);
    }
    list.appendChild(group);
  }
}

function populateChildren(children) {
  const select = el('f-child');
  // Keep the first "(none)" option, drop the rest.
  select.length = 1;
  for (const c of children || []) {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    select.appendChild(opt);
  }
}

function showToast(message, ok) {
  const toast = el('toast');
  toast.textContent = message;
  toast.className = `toast ${ok ? 'ok' : 'bad'}`;
}

async function load() {
  const setup = el('setup');
  const agenda = el('agenda');
  const form = el('addForm');
  try {
    const data = await fetchAgenda(14);
    setup.hidden = true;
    agenda.hidden = false;
    form.hidden = false;
    el('f-date').value = todayLocalISO();
    populateChildren(data.children);
    renderAgenda(data);
  } catch (err) {
    if (err.message === 'NO_TOKEN') {
      setup.hidden = false;
      agenda.hidden = true;
      form.hidden = true;
    } else {
      agenda.hidden = false;
      form.hidden = true;
      el('agendaList').innerHTML = `<div class="error">${err.message}</div>`;
    }
  }
}

async function onSubmit(e) {
  e.preventDefault();
  const submit = el('submit');
  submit.disabled = true;
  showToast('', true);
  try {
    await quickAdd({
      title: el('f-title').value.trim(),
      date: el('f-date').value,
      startTime: el('f-start').value || undefined,
      endTime: el('f-end').value || undefined,
      childId: el('f-child').value || undefined,
      location: el('f-location').value.trim() || undefined,
    });
    showToast('Added to Kivity ✓', true);
    el('f-title').value = '';
    el('f-location').value = '';
    await load();
  } catch (err) {
    showToast(err.message, false);
  } finally {
    submit.disabled = false;
  }
}

el('addForm').addEventListener('submit', onSubmit);
el('refresh').addEventListener('click', load);
el('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
el('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());

load();
