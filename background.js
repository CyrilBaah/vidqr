const HISTORY_KEY = 'vidqr_history';
const MAX_HISTORY = 50;

let unseenCount = 0;

async function getHistory() {
  const result = await chrome.storage.local.get(HISTORY_KEY);
  return result[HISTORY_KEY] || [];
}

async function addToHistory(item) {
  const history = await getHistory();
  history.unshift(item);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  await chrome.storage.local.set({ [HISTORY_KEY]: history });
}

function updateBadge() {
  chrome.action.setBadgeText({ text: unseenCount > 0 ? String(unseenCount) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#d93025' });
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'QR_DETECTED') {
    addToHistory({
      id: crypto.randomUUID(),
      url: message.url,
      isUrl: message.isUrl,
      pageUrl: message.pageUrl,
      pageTitle: message.pageTitle,
      videoTimestamp: message.timestamp,
      detectedAt: new Date().toISOString(),
    });
    unseenCount += 1;
    updateBadge();
  } else if (message.type === 'POPUP_OPENED') {
    unseenCount = 0;
    updateBadge();
  }
});
