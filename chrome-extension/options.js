/* Options: save the server URL + token, then verify by calling the agenda endpoint. */

const el = (id) => document.getElementById(id);

async function restore() {
  const config = await getConfig();
  el('baseUrl').value = config.baseUrl;
  el('token').value = config.token;
}

async function save() {
  const result = el('result');
  result.textContent = '';
  await setConfig({ baseUrl: el('baseUrl').value.trim(), token: el('token').value.trim() });
  try {
    const data = await fetchAgenda(7);
    const n = (data.activities || []).length;
    const kids = (data.children || []).length;
    result.className = 'toast ok';
    result.textContent = `Connected ✓  ${kids} child(ren), ${n} activity(ies) in the next 7 days.`;
  } catch (err) {
    result.className = 'toast bad';
    result.textContent =
      err.message === 'NO_TOKEN' ? 'Please paste a token.' : `Could not connect: ${err.message}`;
  }
}

el('save').addEventListener('click', save);
restore();
