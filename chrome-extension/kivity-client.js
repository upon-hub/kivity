/**
 * Shared Kivity API client for the extension (popup, options, capture window).
 * Auth is a single 'ext' access token kept in chrome.storage.sync — the same token
 * model as the calendar feed. No cookies, no login flow.
 */

const DEFAULT_BASE_URL = 'https://kivity.app';

/** Read { baseUrl, token } from storage, applying the default base URL. */
async function getConfig() {
  const stored = await chrome.storage.sync.get(['baseUrl', 'token']);
  return {
    baseUrl: (stored.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, ''),
    token: stored.token || '',
  };
}

async function setConfig(config) {
  await chrome.storage.sync.set({
    baseUrl: (config.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, ''),
    token: config.token || '',
  });
}

/** GET the agenda (children + upcoming activities). Throws on HTTP error. */
async function fetchAgenda(days = 14) {
  const { baseUrl, token } = await getConfig();
  if (!token) throw new Error('NO_TOKEN');
  const url = `${baseUrl}/api/calendar/agenda?token=${encodeURIComponent(token)}&days=${days}`;
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.error || `Request failed (${res.status})`);
  }
  return res.json();
}

/** POST a new activity. `activity` = { title, date, startTime?, endTime?, childId?, location?, notes?, shared? } */
async function quickAdd(activity) {
  const { baseUrl, token } = await getConfig();
  if (!token) throw new Error('NO_TOKEN');
  const res = await fetch(`${baseUrl}/api/calendar/quick-add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kivity-Token': token },
    body: JSON.stringify(activity),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.error || `Request failed (${res.status})`);
  }
  return res.json();
}

/** Local 'YYYY-MM-DD' for today (device timezone). */
function todayLocalISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

/** Friendly date label, e.g. "Mon 2 Jun". */
function formatDateLabel(iso) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
