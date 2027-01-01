# Music Archive data model

The public archive is stored in `data/archive.json`, a versioned JSON document consumed by the static website. Keeping the data separate from the UI makes routine content updates possible without editing HTML or JavaScript.

## Collections

- `tracks`: one canonical record per song, independent of where it was discovered.
- `artists`: reusable artist records with optional Spotify and website references.
- `languages`, `genres`, `moods`: reviewed labels. Empty arrays are valid; never infer these values from a title.
- `sources`: channels, playlists and other places where music is discovered.
- `trackSources`: optional exact references from a track to a source, such as a specific Telegram post.
- `playlists`: curated collections with their own platform URL and ordered `trackIds`.

## Stable IDs and references

Every record has a stable lowercase ID. Spotify IDs are case-sensitive, so archive IDs are generated as lowercase hashes while the original Spotify URL is preserved. Never change an existing ID merely because a display name changes.

Each track appears once even when it belongs to multiple playlists. A track's Spotify URL is independent of `trackSources`; missing Telegram references are valid. A channel URL is not a track-specific Telegram post URL.

## Languages and categories

`languageIds` describes the language of lyrics only. Instrumental or unidentified tracks can have an empty `languageIds` array. Genres and moods are also left empty until reviewed; do not classify music by guessing from titles or artist names.

## Spotify and Telegram

Spotify links are ordinary external links and may also be used to create an official Spotify Embed after the visitor explicitly clicks the player button. No iframe is created on initial page load, and no autoplay is used. Track embeds use the compact player; playlist embeds use the full player. Direct links remain available as fallback.

Telegram channel links belong in the Community/footer area. Only exact public post URLs should be attached to individual tracks through `trackSources`.

## Validation

Run `python3 scripts/validate_archive.py` from the repository root. It checks JSON syntax, required top-level collections, stable ID patterns, duplicate IDs, cross-collection references, duplicate track-source references and URL shape. The repository also includes `shared/schema/archive.schema.json` as the structural JSON Schema contract. Cross-collection references require the additional validator because JSON Schema does not enforce those relationships by itself.

## Content policy

The Spotify export is a snapshot, not blanket approval to publish every saved item. The initial public archive includes only the selected `Mixed • Current Favorites` and `Dark Pop • Night Drive` playlists. Liked Songs remains a private discovery pool; Temp is internal-only; other collections remain outside the initial public release until reviewed. No audio files or full lyrics are copied or hosted.

The MIT license applies to repository code only, not music, artwork, lyrics or third-party branding.
