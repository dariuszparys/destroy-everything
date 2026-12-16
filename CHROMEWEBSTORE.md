# Chrome Web Store Listing — Destroy Everything

> Last Updated: 2026-12-16

## Store Listing

**Extension Name** [REQUIRED]
Destroy Everything

**Short Description** [REQUIRED]
Turn any webpage into a destructible arcade arena. Blast it apart with 6 weapons or defend the page from swarms of page-eating bugs.

**Detailed Description** [REQUIRED]
Turn any webpage into an interactive arcade shooter without altering the real site underneath.

FEATURES
• Two Game Modes — Shred the page in Chaos Mode (45-second arcade run or Endless Mode), or protect the site from hungry swarms in Bug Defense.
• 6 Distinct Weapons — Switch on the fly between Pump Shotgun, Magnum .45, Katana, Uzi, Frag Grenade, and Dynamite.
• Realistic Shatter & Debris — Organic jagged holes, radiating glass cracks, scorched craters, tumbling webpage shards, and a hidden cyber-chassis layer underneath.
• Smart Bug Swarms — Battle Chomp Beetles, Dash Scarabs, Armored Stags, and Brood Queens that chew through the page; defeat Queens to trigger a Repair Pulse that restores eaten areas.
• Dynamic Penguin Fighter — Your armed penguin follows your aim automatically or moves freely with keyboard controls and hops into the air.
• Spatial Arcade Audio — Stereo sound effects that react to where you shoot, with one-click mute.
• Combos, Ranks & Snapshots — Chain hits for SSS style ranks, beat your local high scores, and export your shredded page as a PNG image.

HOW TO USE
1. Open any normal website and click the Destroy Everything icon in your toolbar.
2. Choose Chaos Mode (1) or Bug Defense (2).
3. Aim and click or hold to fire, drag with the Katana to slice sections loose, and switch weapons with keys 1–6 or the mouse wheel.
4. Move with A/D, W/S, or Arrow keys (or let the penguin follow your cursor), and press Space to hop.
5. Press Esc anytime to close the arena — the real webpage underneath remains untouched.

PRIVACY
Destroy Everything does not collect, track, or transmit any personal data or browsing history. When you start a round, a temporary visual snapshot of the current tab stays strictly in memory on your device and disappears when you close the arena. Only your local high scores and sound/mode preferences are saved on your device.

PERMISSIONS
• "Read and change data on sites you visit" (active tab on click only) — Needed to capture a temporary visual image of the active tab and display the game overlay when you click the toolbar icon. Nothing runs automatically in the background.
• Local storage — Saves your personal high scores, mute setting, and Endless Mode preference on your device.

SUPPORT
Found a bug or have a feature idea? Open an issue at https://github.com/dariuszparys/destroy-everything/issues or contact [YOUR-CONTACT-EMAIL].

Version 1.0.0 — Initial Chrome Web Store release featuring Chaos Mode, Bug Defense Mode, 6 weapons, organic shatter physics, spatial audio, combo ranks, and PNG snapshot export.

**Category** [REQUIRED]
Fun

**Single Purpose** [REQUIRED]
Turns the active webpage into an interactive arcade shooting overlay without modifying the underlying site.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-1-menu.png` |
| Screenshot 2 [RECOMMENDED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-2-chaos.png` |
| Screenshot 3 [RECOMMENDED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-3-defense.png` |
| Small Promo Tile [RECOMMENDED] | 440×280 PNG | ✅ Ready | `store-assets/promo-small-440x280.png` |
| Marquee Promo Tile | 1400×560 | ⬜ Not created | |

### Screenshot Notes
- `store-assets/screenshot-1-menu.png`: Mode Launcher overlay over a clean demo page showing Chaos Mode (with Endless toggle) and Bug Defense Mode cards.
- `store-assets/screenshot-2-chaos.png`: Chaos Mode mid-action showing jagged craters, spiderweb glass cracks, Katana cutout exposing the cyber-chassis grid, flying shards, combo HUD, and hovering penguin.
- `store-assets/screenshot-3-defense.png`: Bug Defense Mode showing animated beetles devouring the page, `WAVE 1`, `BUGS` counter, `INTEGRITY` meter, and armed penguin.
- `store-assets/promo-small-440x280.png`: Compact 440×280 store promo tile highlighting the Chaos Mode shatter visuals and title.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `activeTab` | permissions | Captures a temporary in-memory visual snapshot of the current tab only when the user clicks the toolbar icon, allowing the game overlay to render destructible effects without modifying the real webpage. |
| `scripting` | permissions | Injects the game overlay stylesheet and scripts into the active tab only after the user clicks the extension icon. |
| `storage` | permissions | Stores the user's local high scores, best wave/shred records, sound mute setting, and Endless Mode toggle on their device. |

*No `host_permissions` are requested.*

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

**Does the extension use remote code?** No

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://github.com/dariuszparys/destroy-everything/blob/main/PRIVACY.md

> Note: Ensure the GitHub repository is public (or publish `PRIVACY.md` via GitHub Pages) so Chrome Web Store reviewers can access the URL without authentication.

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
Dariusz Parys

**Contact Email** [REQUIRED]
[YOUR-CONTACT-EMAIL — replace with a monitored email before submitting]

**Support URL / Email** [RECOMMENDED]
https://github.com/dariuszparys/destroy-everything/issues

**Homepage URL** [RECOMMENDED]
https://github.com/dariuszparys/destroy-everything

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-12-16 | Initial Chrome Web Store release (Chaos Mode, Bug Defense Mode, 6 weapons, organic fractures, spatial audio, combo ranks, PNG snapshot export) | Draft |

## Review Notes

### Known Issues / Limitations
- Restricted browser pages (`chrome://`, `chrome-extension://`, `edge://`, `brave://`, `about:`, and Chrome Web Store pages) cannot be captured by design; clicking the icon on those pages shows a brief `!` badge and logs a warning instead of failing silently.
- All JavaScript and image assets are bundled directly in the extension package; no remote code or external network requests are made.
