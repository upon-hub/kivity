/* Service worker: right-click capture. Select text on any page → "Add to Kivity". */

const MENU_ID = 'kivity-add';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Add to Kivity',
    contexts: ['selection', 'page'],
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== MENU_ID) return;
  const text = (info.selectionText || '').slice(0, 200);
  const url = chrome.runtime.getURL(`add.html?text=${encodeURIComponent(text)}`);
  chrome.windows.create({ url, type: 'popup', width: 420, height: 560 });
});
