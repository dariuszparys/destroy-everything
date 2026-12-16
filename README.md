# Destroy Everything

Freeze any webpage into a destructible arcade arena! Blast it into jagged flying shards over a parallax cyber-chassis, or defend the page from swarms of page-eating bugs.

## Install (unpacked)

1. Open `chrome://extensions` in Chrome or Brave and enable **Developer mode**.
2. Click **Load unpacked** and select this repository folder.
3. Open any normal website (not `chrome://` or Chrome Web Store pages) and click the **Destroy Everything** toolbar icon.

## Game Modes

- **Chaos Mode (`1`)** — Shred the frozen webpage with 6 weapons in a 45-second arcade run (or toggle **Endless Mode**). Earn Style Ranks (`D` → `SSS`) and beat your local high score.
- **Bug Defense (`2`)** — Waves of **Chomp Beetles**, **Dash Scarabs**, **Armored Stags**, and **Brood Queens** crawl across the screen and devour your webpage! Exterminate them before Page Integrity hits `0%`. Slaying a Brood Queen triggers a **Repair Pulse** that restores eaten webpage pixels.

## Controls & Arsenal

- **Mouse** — aim (the killer penguin automatically waddles along with your cursor, or override with keyboard!)
- **W / A / S / D** or **Arrow Keys** — move left / right and jet-hover up / down
- **Space** — arcade hop
- **N** or **Enter** — immediately start the next Bug Defense wave during wave-clear countdown (or click **Next Wave Now**)
- **Click / Hold** — fire or drag to slash
- **1–6** or **Mouse Wheel** or **Click Dock** — switch weapons:
  - **1 — Pump Shotgun:** wide jagged blasts, 9 pellets, brass/red hull ejection
  - **2 — Magnum .45:** heavy armor-piercing slug (`3` dmg vs Armored Stags & Queens), massive spiderweb fractures
  - **3 — Katana:** drag to carve loose whole tumbling webpage slabs in Chaos Mode, or surgically slice bugs with zero collateral page damage in Bug Defense
  - **4 — Uzi:** rapid-fire stream with brass casing fountain
  - **5 — Frag Grenade:** arc throw from the penguin with shockwave & scorched crater
  - **6 — Dynamite:** plant up to 4 bundles with sizzling spark fuses and glowing craters
- **M** — toggle spatial Web Audio sound effects
- **R** — quick replay on round end
- **Save Snapshot** — export your shredded/defended masterpiece as a PNG on the end screen
- **Esc** — close the arena anytime (the real webpage underneath is untouched)

## Notes

- Freezes the visible viewport via `captureVisibleTab`; the live DOM underneath is never altered.
- Local high scores and mute/endless preferences are stored via `chrome.storage.local`.
