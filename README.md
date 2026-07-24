# Destroy Everything

Personal Chrome arcade toy: freeze the current viewport, then blast it into flying chunks with a pump gun for ~45 seconds.

## Install (unpacked)

1. Use **Chrome Canary** or **Brave** (Chromium).
2. Optional but recommended for the platform experiment this toy targets: enable  
   `chrome://flags/#canvas-draw-element` (or `brave://flags/#canvas-draw-element`) → **Enabled** → relaunch.
3. Open `chrome://extensions` → enable **Developer mode**.
4. **Load unpacked** → select this repo folder.
5. Open any normal website (not `chrome://` pages) → click the extension icon.

## Play

- **Click** — pump-gun blast (auto-pump between shots)
- **Hold** — keep firing on cooldown
- **Esc** — close the arena (page underneath is untouched)
- Timer hits zero → score screen → **Close arena**

## Notes

- v1 freezes the **visible viewport** via `captureVisibleTab`, then shreds that bitmap. The real DOM is not modified.
- Restricted pages (`chrome://`, Web Store, etc.) cannot be captured.
- Sounds are synthesized in-page (Web Audio); browsers may require a click before audio unlocks — firing does that.
