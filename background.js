async function ensureArenaInjected(tabId) {
  const [{ result: ready }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => Boolean(window.__destroyEverythingReady),
  });

  if (ready) return;

  await chrome.scripting.insertCSS({
    target: { tabId },
    files: ["content/arena.css"],
  });

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["content/arena.js"],
  });
}

async function startRound(tab) {
  if (!tab?.id || tab.url?.startsWith("chrome://") || tab.url?.startsWith("chrome-extension://") || tab.url?.startsWith("edge://") || tab.url?.startsWith("about:")) {
    console.warn("[Destroy Everything] Cannot run on this page.");
    return;
  }

  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
    format: "png",
  });

  await ensureArenaInjected(tab.id);

  await chrome.tabs.sendMessage(tab.id, {
    type: "DESTROY_EVERYTHING_START",
    payload: {
      imageDataUrl: dataUrl,
      durationMs: 45_000,
    },
  });
}

chrome.action.onClicked.addListener((tab) => {
  startRound(tab).catch((error) => {
    console.error("[Destroy Everything] Failed to start round:", error);
  });
});
