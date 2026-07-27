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

- **A / D** or **← / →** — move the killer penguin left / right
- **Mouse** — aim (penguin faces and points the weapon at the cursor)
- **Click** — fire the active weapon (auto-pump between shots on the pump gun)
- **Hold** — keep firing on cooldown (guns only)
- **1** — pump shotgun (wide splatter, 9 pellets)
- **2** — Magnum .45 (tight single hit, stronger knockback)
- **3** — knife (drag to slice; cut pieces free so they fall)
- **4** — Uzi (rapid fire, light spray)
- **5** — grenade (throw from the penguin; big blast on impact)
- **6** — dynamite (place up to 4 packages; 3s fuse; big fire blast)
- **Esc** — close the arena (page underneath is untouched)
- Timer hits zero → score screen → **Close arena**

## Notes

- v1 freezes the **visible viewport** via `captureVisibleTab`, then shreds that bitmap. The real DOM is not modified.
- Restricted pages (`chrome://`, Web Store, etc.) cannot be captured.
- Sounds are synthesized in-page (Web Audio); browsers may require a click before audio unlocks — firing does that.
