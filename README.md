<div align="center">

# 🎵 MUSICO
### High-Fidelity Music Streaming & Discovery Engine
**Full-Stack Node.js & HTML5 Audio Application**

[![Node.js](https://img.shields.io/badge/Node.js-v20%2B-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express-4.19-lightgrey.svg)](https://expressjs.com/)
[![REST API](https://img.shields.io/badge/API-RESTful-blue.svg)](#api-reference)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](Dockerfile)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

*A full-stack, cloud-connected audio streaming platform featuring live search across 100M+ real tracks, persistent playlist management, an interactive HTML5 audio engine, Up Next queue manipulation, and glassmorphic dark-mode UI.*

</div>

---

## 📌 Table of Contents
- [1. System Architecture](#1-system-architecture)
- [2. Key Features](#2-key-features)
- [3. Multi-Provider Audio Catalog](#3-multi-provider-audio-catalog)
- [4. API Reference](#4-api-reference)
- [5. Project Structure](#5-project-structure)
- [6. Getting Started](#6-getting-started)
- [7. Docker Deployment](#7-docker-deployment)
- [8. Automated Testing](#8-automated-testing)
- [9. Keyboard Shortcuts](#9-keyboard-shortcuts)
- [10. Author & License](#10-author--license)

---

## 1. System Architecture

```mermaid
flowchart TD
    subgraph CLIENT ["Client Tier (Browser / PWA)"]
        UI["Modern Glassmorphic SPA (HTML5/CSS3)"]
        Audio["Web Audio Engine (Source → Gain → Analyser → Output)"]
        Queue["Dynamic Up-Next Playback Queue"]
        State["Client State & LocalStorage Cache"]
    end

    subgraph SERVER ["Node.js / Express Backend (Port 5000)"]
        Router["Express Routing & Rate Limiting"]
        MusicCtrl["Music Discovery Controller"]
        PlayCtrl["Playlist & Favorites Controller"]
        DB["Persistent JSON / SQLite Store (db/database.js)"]
    end

    subgraph PROVIDERS ["Music Streaming & Data Providers"]
        iTunes["iTunes Public Music Catalog (100M+ Tracks)"]
        Spotify["Spotify Web API (Client Credentials OAuth)"]
        Fallback["Curated High-Bitrate Lo-Fi / Synth Stream"]
    end

    UI --> Router
    Audio --> State
    Router --> MusicCtrl
    Router --> PlayCtrl
    PlayCtrl --> DB
    MusicCtrl --> iTunes
    MusicCtrl --> Spotify
    MusicCtrl -. Offline Fallback .-> Fallback
```

---

## 2. Key Features

- 🎧 **Live Multi-Provider Streaming:** Stream high-quality audio previews, 600x600 HD album artwork, release years, and duration across global catalogs without needing paid API keys.
- ⚡ **Real-Time Debounced Search:** Sub-300ms live query resolution searching artists, track titles, and album collections.
- 📋 **Persistent Playlists & Favorites:** Create, customize, and delete playlists with persistent server-side storage and local storage synchronization.
- 📑 **Dynamic "Up Next" Queue Drawer:** Slide-in drawer supporting queue inspection, track skipping, and instant track removal.
- 🎚️ **Live Spectrum & Audio Controls:** A Web Audio analyser draws the spectrum of the playing track, and a gain node controls volume with short ramps to avoid clicks. Tracks from hosts that don't allow cross-origin analysis still play, with a simple animation instead. Includes seeking, repeat (one/all) and shuffle.
- ⌨️ **Keyboard Shortcuts:** Power-user keyboard controls for play/pause, navigation, seek, and muting.
- 🛡️ **Defensive Security & Rate Limiting:** In-memory sliding window rate limiting (120 req/min) and centralized HTTP error handling.
- 🐳 **Docker-Ready:** Zero-config containerization with multi-stage Alpine Dockerfile and Docker Compose.

---

## 3. Multi-Provider Audio Catalog

MUSICO operates in two intelligent tiers:
1. **Public Catalog Mode (Zero Setup):** Out of the box, MUSICO queries the iTunes and public music search APIs, granting instant access to 100M+ real commercial tracks with 30-second high-bitrate preview streams and HD artwork.
2. **Spotify Web API Mode (Optional):** Add `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in `.env` to enable official Spotify track and artist metadata enrichment via OAuth 2.0 Client Credentials flow.
3. **Offline Fallback Mode:** If network access is lost, MUSICO gracefully falls back to a curated local audio catalog.

---

## 4. API Reference

All endpoints return standardized JSON payloads: `{ success: true, data: [...] }`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service uptime and engine health status |
| `GET` | `/api/music/trending` | Fetch top trending tracks |
| `GET` | `/api/music/search?q=:query` | Search tracks across artists and albums |
| `GET` | `/api/music/genres/:genre` | Filter tracks by genre (`pop`, `lofi`, `rock`, etc.) |
| `POST` | `/api/music/history` | Record played track telemetry |
| `GET` | `/api/playlists` | Retrieve all custom and system playlists |
| `POST` | `/api/playlists` | Create a new custom playlist (`{ name, description }`) |
| `GET` | `/api/playlists/:id` | Get playlist details and tracks |
| `DELETE` | `/api/playlists/:id` | Delete custom playlist |
| `POST` | `/api/playlists/:id/tracks` | Append track to playlist (`{ track }`) |
| `DELETE` | `/api/playlists/:id/tracks/:trackId`| Remove track from playlist |
| `GET` | `/api/playlists/favorites` | Retrieve Liked Songs |
| `POST` | `/api/playlists/favorites` | Toggle favorite state of a track |

---

## 5. Project Structure

```
MUSICO/
├── client/                     # (Served directly from root)
│   ├── index.html              # Modern semantic SPA layout
│   ├── style.css               # Glassmorphic dark design system
│   ├── audio-engine.js         # Web Audio graph, event bus & spectrum canvas
│   └── script.js               # Player state & user interface
├── server/
│   ├── controllers/
│   │   ├── musicController.js  # Multi-provider audio search logic
│   │   └── playlistController.js # Playlist & favorites CRUD
│   ├── db/
│   │   └── database.js         # Persistent store with atomic writes
│   ├── middleware/
│   │   ├── errorHandler.js     # Standardized JSON error response
│   │   └── rateLimiter.js      # Token-bucket sliding rate limiter
│   ├── routes/
│   │   ├── musicRoutes.js      # Streaming & search routes
│   │   └── playlistRoutes.js   # Playlist CRUD routes
│   ├── services/
│   │   ├── musicService.js     # Public audio API integration
│   │   └── spotifyService.js   # Spotify OAuth 2.0 client
│   └── server.js               # Main Express application entrypoint
├── tests/
│   ├── api.test.js             # API tests
│   └── audio-engine.test.js    # Web Audio engine tests
├── .env.example                # Environment variables template
├── Dockerfile                  # Production container definition
├── docker-compose.yml          # Container orchestration
├── package.json                # Project dependencies and npm scripts
└── README.md                   # System documentation
```

---

## 6. Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (v9 or higher)

### 1. Installation
```bash
git clone https://github.com/anishkarak4-ux/MUSICO.git
cd MUSICO
npm install
```

### 2. Environment Setup (Optional)
```bash
cp .env.example .env
# Edit .env with Spotify credentials if desired
```

### 3. Run Application
```bash
# Production mode
npm start

# Development mode (with live reload)
npm run dev
```

Open your browser at **`http://localhost:5000`**.

---

## 7. Docker Deployment

Launch the complete application stack in an isolated container:

```bash
docker-compose up -d --build
```
Access at **`http://localhost:5000`**. Persistent playlist data is stored in the `./data` volume.

---

## 8. Automated Testing

Run the automated integration test suite:

```bash
npm test
```

Tests validate:
- ✅ Server health check and uptime telemetry
- ✅ Live audio catalog streaming and search
- ✅ Complete playlist CRUD lifecycle (Create $\to$ Add Track $\to$ Delete)
- ✅ Rate limiting and error response formatting

---

## 9. Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause current track |
| `→` | Seek forward 5 seconds |
| `←` | Seek backward 5 seconds |
| `Shift + →` | Skip to Next track |
| `Shift + ←` | Skip to Previous track |
| `M` | Toggle Mute / Unmute |
| `S` | Toggle Shuffle mode |

---

## 10. Author & License

- **Author:** Anish Karak ([@anishkarak4-ux](https://github.com/anishkarak4-ux))
- **License:** MIT License. See [LICENSE](LICENSE) for details.
