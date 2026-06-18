const HISTORY_KEY = 'vidqr_history';

const emptyState = document.getElementById('empty-state');
const latestCard = document.getElementById('latest-card');
const latestUrl = document.getElementById('latest-url');
const latestPageTitle = document.getElementById('latest-page-title');
const latestTimestamp = document.getElementById('latest-timestamp');
const openLinkBtn = document.getElementById('open-link-btn');
const jumpBtn = document.getElementById('jump-btn');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');

function formatTimestamp(seconds) {
  if (seconds == null) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function timeAgo(isoString) {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function domainOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function isYouTubeWatch(pageUrl) {
  try {
    const u = new URL(pageUrl);
    return /(^|\.)youtube\.com$/.test(u.hostname) && u.pathname === '/watch';
  } catch {
    return false;
  }
}

async function getHistory() {
  const result = await chrome.storage.local.get(HISTORY_KEY);
  return result[HISTORY_KEY] || [];
}

async function setHistory(history) {
  await chrome.storage.local.set({ [HISTORY_KEY]: history });
}

function renderLatest(item) {
  if (!item) {
    latestCard.hidden = true;
    return;
  }
  latestCard.hidden = false;
  latestUrl.textContent = item.isUrl ? item.url : `"${item.url}" (Text)`;
  latestUrl.href = item.isUrl ? item.url : '#';
  latestPageTitle.textContent = item.pageTitle || '';
  latestTimestamp.textContent = item.videoTimestamp != null
    ? `Found at ${formatTimestamp(item.videoTimestamp)}`
    : '';

  openLinkBtn.disabled = !item.isUrl;
  openLinkBtn.onclick = () => {
    if (item.isUrl) chrome.tabs.create({ url: item.url });
  };

  if (isYouTubeWatch(item.pageUrl)) {
    jumpBtn.hidden = false;
    jumpBtn.textContent = `Jump to ${formatTimestamp(item.videoTimestamp)}`;
    jumpBtn.onclick = async () => {
      const tabs = await chrome.tabs.query({ url: item.pageUrl });
      const tab = tabs[0];
      if (tab) {
        chrome.tabs.sendMessage(tab.id, { type: 'SEEK_VIDEO', time: item.videoTimestamp });
        chrome.tabs.update(tab.id, { active: true });
      }
    };
  } else {
    jumpBtn.hidden = true;
  }
}

function renderHistoryItem(item) {
  const li = document.createElement('li');
  li.className = 'history-item';

  const favicon = document.createElement('img');
  favicon.className = 'history-favicon';
  favicon.src = item.isUrl
    ? `https://www.google.com/s2/favicons?domain=${domainOf(item.url)}&sz=32`
    : 'icons/icon16.png';
  favicon.alt = '';

  const domain = document.createElement('span');
  domain.className = 'history-domain';
  domain.textContent = item.isUrl ? domainOf(item.url) : `"${item.url}" (Text)`;

  const time = document.createElement('span');
  time.className = 'history-time-ago';
  time.textContent = timeAgo(item.detectedAt);

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'history-delete';
  deleteBtn.textContent = '×';
  deleteBtn.title = 'Remove';
  deleteBtn.onclick = async (e) => {
    e.stopPropagation();
    const history = await getHistory();
    await setHistory(history.filter((h) => h.id !== item.id));
    render();
  };

  li.append(favicon, domain, time, deleteBtn);
  li.onclick = () => {
    if (item.isUrl) chrome.tabs.create({ url: item.url });
  };

  return li;
}

async function render() {
  const history = await getHistory();

  if (history.length === 0) {
    emptyState.hidden = false;
    latestCard.hidden = true;
    historyList.innerHTML = '';
    return;
  }

  emptyState.hidden = true;
  renderLatest(history[0]);

  historyList.innerHTML = '';
  history.slice(1, 10).forEach((item) => {
    historyList.appendChild(renderHistoryItem(item));
  });
}

clearHistoryBtn.addEventListener('click', async () => {
  await setHistory([]);
  render();
});

chrome.runtime.sendMessage({ type: 'POPUP_OPENED' });
render();
