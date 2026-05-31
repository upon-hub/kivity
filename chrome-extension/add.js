/* Capture window: prefilled from the right-click selection, submits a quick-add. */

const el = (id) => document.getElementById(id);

function showToast(message, ok) {
  const toast = el('toast');
  toast.textContent = message;
  toast.className = `toast ${ok ? 'ok' : 'bad'}`;
}

async function init() {
  const params = new URLSearchParams(location.search);
  const selection = (params.get('text') || '').trim();
  // Use the first line of the selection as a sensible default title.
  const firstLine = selection.split('\n')[0].slice(0, 120);

  const setup = el('setup');
  const form = el('addForm');

  try {
    const data = await fetchAgenda(1); // cheap call just to validate token + load children
    setup.hidden = true;
    form.hidden = false;
    el('f-title').value = firstLine;
    el('f-date').value = todayLocalISO();
    if (selection && selection !== firstLine) el('f-notes').value = selection;

    const select = el('f-child');
    for (const c of data.children || []) {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      select.appendChild(opt);
    }
  } catch (err) {
    if (err.message === 'NO_TOKEN') {
      setup.hidden = false;
      form.hidden = true;
    } else {
      form.hidden = false;
      el('f-title').value = firstLine;
      el('f-date').value = todayLocalISO();
      showToast(err.message, false);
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
      notes: el('f-notes').value.trim() || undefined,
    });
    showToast('Added to Kivity ✓ — closing…', true);
    setTimeout(() => window.close(), 800);
  } catch (err) {
    showToast(err.message, false);
    submit.disabled = false;
  }
}

el('addForm').addEventListener('submit', onSubmit);
el('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());

init();
