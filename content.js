(() => {
  const MAX_SCAN_WIDTH = 720;
  const FAST_INTERVAL_MS = 500;
  const SLOW_INTERVAL_MS = 1000;
  const IDLE_THRESHOLD_MS = 60000;
  const DEDUP_WINDOW_MS = 10000;
  const MIN_DISPLAY_DIMENSION = 160; // skip tiny feed/hover preview thumbnails
  const MAX_CONCURRENT_SCANS = 3; // bound CPU/memory regardless of how many <video> tags exist

  // One shared canvas reused sequentially across videos each tick, instead of
  // one canvas + one setInterval per video — pages like YouTube's home feed
  // can have dozens of autoplaying preview <video> elements, and giving each
  // its own canvas/timer is what caused the memory blowup.
  const sharedCanvas = document.createElement('canvas');
  const sharedCtx = sharedCanvas.getContext('2d', { willReadFrequently: true });

  const trackedVideos = new Map(); // video -> lightweight per-video state
  const intersecting = new WeakSet();

  let globalIntervalMs = FAST_INTERVAL_MS;
  let lastFoundAt = Date.now();
  let timerId = null;

  function isUrl(text) {
    try {
      const u = new URL(text);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function createState() {
    return {
      pendingValue: null,
      lastSentValue: null,
      lastSentAt: 0,
    };
  }

  function isEligible(video) {
    if (document.hidden) return false;
    if (!intersecting.has(video)) return false;
    if (video.paused || video.ended) return false;
    if (video.readyState < 2) return false;
    const rect = video.getBoundingClientRect();
    return rect.width >= MIN_DISPLAY_DIMENSION && rect.height >= MIN_DISPLAY_DIMENSION;
  }

  function pickCandidates() {
    const eligible = [];
    for (const video of trackedVideos.keys()) {
      if (!isEligible(video)) continue;
      const rect = video.getBoundingClientRect();
      eligible.push({ video, area: rect.width * rect.height });
    }
    eligible.sort((a, b) => b.area - a.area);
    return eligible.slice(0, MAX_CONCURRENT_SCANS).map((e) => e.video);
  }

  function scanVideo(video) {
    const state = trackedVideos.get(video);
    if (!state) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return;

    const scale = Math.min(1, MAX_SCAN_WIDTH / vw);
    const width = Math.max(1, Math.round(vw * scale));
    const height = Math.max(1, Math.round(vh * scale));

    if (sharedCanvas.width !== width || sharedCanvas.height !== height) {
      sharedCanvas.width = width;
      sharedCanvas.height = height;
    }

    sharedCtx.drawImage(video, 0, 0, width, height);

    let imageData;
    try {
      imageData = sharedCtx.getImageData(0, 0, width, height);
    } catch {
      return; // tainted canvas (cross-origin video without CORS) — nothing we can do
    }

    const result = jsQR(imageData.data, width, height);
    const decoded = result ? result.data : null;

    if (decoded) lastFoundAt = Date.now();
    handleDecodeResult(video, state, decoded);
  }

  function tick() {
    if (document.hidden) return;
    const candidates = pickCandidates();
    for (const video of candidates) scanVideo(video);

    const now = Date.now();
    const shouldBeSlow = now - lastFoundAt > IDLE_THRESHOLD_MS;
    const targetInterval = shouldBeSlow ? SLOW_INTERVAL_MS : FAST_INTERVAL_MS;
    if (targetInterval !== globalIntervalMs) {
      globalIntervalMs = targetInterval;
      restartTimer();
    }
  }

  function restartTimer() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(tick, globalIntervalMs);
  }

  function handleDecodeResult(video, state, decoded) {
    if (!decoded) {
      state.pendingValue = null;
      return;
    }

    // require 2 consecutive consistent ticks before treating as a real detection
    if (state.pendingValue !== decoded) {
      state.pendingValue = decoded;
      return;
    }

    const now = Date.now();
    if (decoded === state.lastSentValue && now - state.lastSentAt < DEDUP_WINDOW_MS) {
      return;
    }

    state.lastSentValue = decoded;
    state.lastSentAt = now;

    chrome.runtime.sendMessage({
      type: 'QR_DETECTED',
      url: decoded,
      isUrl: isUrl(decoded),
      timestamp: video.currentTime,
      pageUrl: location.href,
      pageTitle: document.title,
      videoSrc: video.currentSrc || video.src,
    });
  }

  const intersectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) intersecting.add(entry.target);
      else intersecting.delete(entry.target);
    }
  });

  function trackVideo(video) {
    if (trackedVideos.has(video)) return;
    trackedVideos.set(video, createState());
    intersectionObserver.observe(video);
  }

  function untrackVideo(video) {
    if (!trackedVideos.has(video)) return;
    intersectionObserver.unobserve(video);
    intersecting.delete(video);
    trackedVideos.delete(video);
  }

  function scanForVideos(root) {
    if (root.tagName === 'VIDEO') trackVideo(root);
    root.querySelectorAll && root.querySelectorAll('video').forEach(trackVideo);
  }

  scanForVideos(document);
  restartTimer();

  const mutationObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        scanForVideos(node);
      });
      mutation.removedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.tagName === 'VIDEO') untrackVideo(node);
        node.querySelectorAll && node.querySelectorAll('video').forEach(untrackVideo);
      });
    }
  });
  mutationObserver.observe(document.documentElement, { childList: true, subtree: true });

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SEEK_VIDEO') {
      const videos = [...trackedVideos.keys()];
      const video = videos.find((v) => !v.paused) || videos[0];
      if (video) video.currentTime = message.time;
    }
  });
})();
