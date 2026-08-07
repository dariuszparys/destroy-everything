# Safari port — feasibility findings

Researched 2026-08-07. No code changed; this is a scouting report for a possible port.

**Verdict: feasible, and the work is packaging rather than rewriting.** This extension is
already a plain MV3 WebExtension, which is the format Safari has consumed natively since
Safari 14. Every browser API the toy touches is supported.

## API compatibility

| API | Used at | Safari |
| --- | --- | --- |
| `action.onClicked` | `background.js:44` | supported |
| `scripting.executeScript` / `insertCSS` | `background.js:2`, `:9`, `:14` | supported |
| `tabs.captureVisibleTab` | `background.js:26` | supported since Safari 14 — active tab only, which is all v1 needs |
| `runtime.getURL` | `content/arena.js:21`, `:22` | supported |
| `runtime.onMessage` | `content/arena.js:1937` | supported |
| `web_accessible_resources` (penguin PNGs) | `manifest.json` | supported |
| `background.service_worker` | `manifest.json` | supported from Safari 16.4; earlier Safari had a bug where the worker failed on script import. Safari also still accepts a `scripts` array in MV3 as a fallback |

### The Chromium flag is not a dependency

The README recommends enabling `chrome://flags/#canvas-draw-element`, which has no Safari
equivalent. A grep of `content/arena.js` finds no use of `drawElement` — the arena renders
purely from the captured bitmap. So nothing about the port is blocked on that flag, and the
Safari build should look identical to the Chromium one.

## Packaging

Safari extensions must ship inside a native app bundle. Apple provides a converter:

```
xcrun safari-web-extension-converter .
```

This generates an Xcode project that wraps this folder as-is. Requires Xcode installed.
Build and run it, then enable the extension in Safari → Settings → Extensions.

The converter can target macOS, iOS, or both. See "iOS" below for why macOS-only is the
right call here.

## Three changes the port needs

1. **Namespace shim.** Safari accepts the `chrome.*` namespace, but the portable form is
   `const api = globalThis.browser ?? globalThis.chrome` at the top of `background.js` and
   `content/arena.js`, with call sites switched to `api.*`. Cheap insurance that also keeps
   the Chromium build working from the same source — no fork needed.

2. **Restricted-URL guard.** `background.js:21` only knows the Chromium and Edge internal
   schemes (`chrome://`, `chrome-extension://`, `edge://`, `about:`). Safari's equivalents
   are `safari-web-extension://` and the Safari start page. Without them the round fails
   with an opaque capture error instead of the intended `console.warn`.

3. **`activeTab` may not be enough for capture.** Chromium grants `captureVisibleTab` under
   `activeTab`; Firefox only started allowing that in 126. Safari's behaviour here is the
   least-documented part of this report and should be treated as **unverified** — test it
   first. If capture comes back empty or throws, the fix is adding
   `"host_permissions": ["<all_urls>"]` to the manifest. Expect a per-site permission
   prompt on first use either way, which is a Safari UX difference from Chromium's
   click-to-activate model.

## Signing — the real friction

This is the part that makes a Safari build meaningfully more annoying than the current
unpacked Chromium workflow:

- **Unsigned, for testing:** Safari → Settings → Advanced → *Show features for web
  developers*, then Develop → *Allow Unsigned Extensions*. This resets every time Safari
  quits, so it is poor for daily use.
- **Locally signed:** sign the wrapper app in Xcode with a free Apple ID. Survives restarts
  and is the sane option for personal use.
- **Distribution:** requires the Apple Developer Program ($99/yr) and App Store review.
  Given this is a toy that shreds a screenshot of whatever page you are on, review is a
  plausible source of friction. Plan on this staying local.

## iOS

Technically reachable from the same converter output, but the game is mouse-aim plus
keyboard weapon-switching (`content/arena.js` reads `A`/`D`, arrows, `1`–`6`, and cursor
position). It would need a rewritten touch control scheme to be playable at all. Out of
scope for a port.

## Open questions to settle during an actual port

- Does `activeTab` alone satisfy `captureVisibleTab` on current Safari? (item 3 above)
- Does the captured bitmap line up with the viewport on macOS Safari? There are reports of
  cropping on iOS 16/17 caused by the collapsible address bar; the macOS chrome is fixed,
  so this most likely does not apply, but the arena assumes capture dimensions match the
  viewport and should be checked on a Retina display for devicePixelRatio scaling.

## Sources

- [Safari Web Extensions](https://developer.apple.com/documentation/safariservices/safari-web-extensions) — Apple
- [Packaging a web extension for Safari](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari) — Apple
- [Running your Safari web extension](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension) — Apple
- [tabs.captureVisibleTab](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs/captureVisibleTab) — MDN
