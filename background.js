const api = globalThis.browser ?? globalThis.chrome;
const ARENA_VERSION = "1.0.0";

const RESTRICTED_PREFIXES = [
  "chrome://",
  "chrome-extension://",
  "edge://",
  "brave://",
  "about:",
  "safari-web-extension://",
  "https://chrome.google.com/webstore",
  "https://chromewebstore.google.com",
];

function isRestrictedUrl(url) {
  if (!url) return false;
  return RESTRICTED_PREFIXES.some((prefix) => url.startsWith(prefix));
}

async function flashErrorBadge(tabId) {
  try {
    await api.action.setBadgeBackgroundColor({ tabId, color: "#ef4444" });
    await api.action.setBadgeText({ tabId, text: "!" });
    setTimeout(() => {
      void api.action.setBadgeText({ tabId, text: "" }).catch(() => {});
    }, 2000);
  } catch {
    // Ignore badge errors on closed/restricted tabs.
  }
}

async function ensureArenaInjected(tabId) {
  const [{ result: currentVersion }] = await api.scripting.executeScript({
    target: { tabId },
    func: () => window.__destroyEverythingVersion ?? null,
  });

  if (currentVersion === ARENA_VERSION) return;

  await api.scripting.insertCSS({
    target: { tabId },
    files: ["content/arena.css"],
  });

  await api.scripting.executeScript({
    target: { tabId },
    files: [
      "content/audio.js",
      "content/fx.js",
      "content/bugs.js",
      "content/arena.js",
    ],
  });
}

async function startRound(tab) {
  if (!tab?.id || isRestrictedUrl(tab.url)) {
    console.warn("[Destroy Everything] Cannot run on this page.");
    if (tab?.id) await flashErrorBadge(tab.id);
    return;
  }

  try {
    await api.action.setBadgeText({ tabId: tab.id, text: "" });
  } catch {
    // Ignore badge clear error.
  }

  const dataUrl = await api.tabs.captureVisibleTab(tab.windowId, {
    format: "png",
  });

  await ensureArenaInjected(tab.id);

  await api.tabs.sendMessage(tab.id, {
    type: "DESTROY_EVERYTHING_START",
    payload: {
      imageDataUrl: dataUrl,
      durationMs: 45_000,
    },
  });
}

api.action.onClicked.addListener(async (tab) => {
  try {
    await startRound(tab);
  } catch (error) {
    console.error("[Destroy Everything] Failed to start round:", error);
    if (tab?.id) await flashErrorBadge(tab.id);
  }
});
