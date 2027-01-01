# Music Archive

A lightweight static personal music archive built with HTML, CSS, JavaScript and JSON. It has no backend, online database, login system or paid hosting dependency.

## Pages
- `index.html` — Home
- `languages.html` — Languages
- `artists.html` — Artists
- `moods.html` — Moods & Genres
- `playlists.html` — Playlists
- `community.html` — Community
- `about.html` — About

## Run locally
Run `python3 -m http.server 8000` from the repository root, then open `http://localhost:8000/`. A local HTTP server is required for JSON fetch; opening `index.html` directly with `file://` is not supported.

## Add content
Edit `data/archive.json`:
- Add a track once with a stable unique `id`, title and `artistIds`.
- Add artists once to `artists`; connect them using `artistIds`.
- Add language, genre and mood labels only when reviewed; leave the relevant arrays empty rather than guessing.
- Add playlists with their Spotify playlist URL and ordered `trackIds`.
- Add source records to `sources`; connect exact post references through `trackSources`. A Telegram channel URL is not a track-specific post URL.
- Spotify links are optional. A track can exist without Telegram references.
- Never publish private inbox collections or unreviewed tracks. The current public data includes only the two curated playlist candidates selected for the initial archive; the private Liked Songs and Temp inbox are excluded.

Spotify embeds are created only after the visitor clicks the player button. Direct Spotify links remain available. No autoplay, downloaded audio or full lyrics are used.

## Validate
Run `python3 scripts/validate_archive.py`. The validator checks JSON syntax, required collections, duplicate IDs, broken references and supported URL schemes using only Python's standard library.

## GitHub Pages
Publish from the repository root. All asset and data paths are relative and work under the project prefix `/Music/`. No Actions workflow is required for root publishing.

## Content notes
The Spotify export is a snapshot, not blanket permission to publish every saved track. Liked Songs and Temp are private/internal pools. Telegram channel link: `https://t.me/hadi_mostafayi2009`; verify the destination before treating it as an official public channel.

The repository MIT license covers code only, not music, cover art, lyrics or third-party branding.
