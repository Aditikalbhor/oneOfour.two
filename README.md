# Pune Retro FM Tuner

A retro tabletop FM radio web player featuring **95.0 BIG FM** and **104.2 MIRCHI LOVE** for Pune, built with vanilla HTML5, CSS3, and JavaScript[cite: 1, 3, 4].

## Features

* **Station Presets & Dial Needle:** Switch between **95.0 BIG FM** (`95.0 FM • PUNE`) and **104.2 MIRCHI LOVE** (`104.2 FM • PUNE`) with a moving red tuning needle, LED status indicator (`STANDBY`, `TUNING...`, `BUFFERING`, `ON AIR`, `STREAM OFFLINE`), and volume slider[cite: 1, 3, 4].
* **Audio Visualizer:** Uses the Web Audio API (`AudioContext` and `AnalyserNode`) to draw frequency bars on an HTML5 `<canvas>` element[cite: 1, 3].
* **Single-Tab Playback Guard:** Uses `BroadcastChannel` to detect duplicate tabs, prevent simultaneous playback, and let you take over playback in the active tab[cite: 3].
* **Security & Deployment Headers:** Configured with `Content-Security-Policy` (`media-src` and `connect-src`), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` in `vercel.json` for hosting on Vercel[cite: 2].

## Project Structure

* `index.html` — Radio chassis markup, frequency dial, canvas visualizer, and `<audio>` element[cite: 1].
* `css/style.css` — Retro wood-and-metal styling, glowing dial, speaker grille, and responsive layout[cite: 4].
* `js/script.js` — Station configuration, audio playback controls, `AnalyserNode` visualizer loop, and `BroadcastChannel` tab sync[cite: 3].
* `vercel.json` — HTTP security and `Content-Security-Policy` headers for external audio streams[cite: 2].

## Running Locally

Serve the project folder over HTTP (for example, using VS Code Live Server or any static server) and open `index.html` in your browser[cite: 1].
