# Cosmic Flipper – Galactic Mission

An original, offline-first, retro-futuristic HTML5 Canvas 2D & Web Audio API arcade pinball game inspired by classic space pinball. Built with zero frameworks, zero external assets, and zero build tools.

## 1. Direct Offline Launch (Standalone `file://` Mode)
1. Open `CosmicFlipper/index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).
2. Play immediately with full physics, synthesized music/SFX, missions, ranks, achievements, and local high scores.
3. PWA-only features (Service Worker caching and install prompt) are gracefully disabled under `file://` without affecting gameplay.

## 2. Localhost / HTTPS PWA Deployment
To test or deploy as an installable offline Progressive Web App:
```bash
cd CosmicFlipper
python3 -m http.server 8080
```
Open `http://localhost:8080/` in your browser (or host the `CosmicFlipper/` folder on any static HTTPS web server). Once the Service Worker finishes precaching, the status badge updates to **Offline Ready**.

## 3. Installation
- **Android (Chrome / Edge):** Tap the **Install App** button in the main menu or side panel (or browser menu → *Install app*).
- **iOS / iPadOS (Safari):** Tap **Install App** for guided steps, or tap **Share → Add to Home Screen**.
- **Desktop (Chrome / Edge):** Click **Install App** in the menu/command deck or the address-bar install icon.

## 4. Controls
### Desktop
| Key | Action |
| --- | --- |
| `Z` / `←` | Left Flipper |
| `/` / `→` | Right Flipper |
| `Space` (Hold & Release) | Charge & Launch Ball |
| `X` / `C` | Nudge Left / Right (excessive nudging causes TILT) |
| `P` / `Esc` | Pause / Resume |
| `M` | Mute / Unmute Audio |
| `F` | Toggle Fullscreen |

### Mobile & Tablet
- Large **LEFT** and **RIGHT** flipper buttons with simultaneous multitouch support.
- Hold & release **LAUNCH** button, plus **NUDGE** buttons.
- Optional **Playfield Touch Zones** toggle in **Settings**.

## 5. Known Limitations
- **Web Audio Autoplay Policy:** Audio unlocks on the first tap, click, or keypress as required by modern browsers.
- **`file://` Mode:** Service Workers and PWA installation require `https://` or `localhost`; direct `file://` launch runs in standalone offline mode.
- **iOS Vibration & Fullscreen:** iOS Safari does not support `navigator.vibrate()` or the standard Fullscreen API; installing via *Add to Home Screen* provides standalone fullscreen presentation.
- **Storage Quotas:** High scores, settings, achievements, and resumable state use `localStorage` with an in-memory fallback if storage is blocked (e.g., strict private browsing).
