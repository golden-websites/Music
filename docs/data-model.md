# Music archive data model

The initial archive is stored as one versioned JSON document at `website/data/archive.json`. A single file is the simplest starting point for a static website: it is easy to fetch, inspect, back up, and compatible with a future Python application. It remains manageable for the first archive. If it later becomes large, generated split files can be added without changing record IDs.

## Collections

- `tracks`: canonical records. A track exists once regardless of how many sources mention it.
- `artists`: basic artist names and optional external references.
- `languages`, `genres`, and `moods`: reusable controlled labels.
- `sources`: channels, playlists, people, editors, and other places where music is discovered.
- `trackSources`: relationship records connecting tracks to sources. `referenceUrl` holds an exact Telegram post or another exact page when known.
- `playlists`: curated lists on a platform, including track IDs.

The top-level `schemaVersion` is fixed to `1.0.0` while this initial contract is in use. The schema version changes only when the contract changes.

## Languages

Languages describe the language of a track's lyrics only. `languageIds` may be an empty array for instrumental or otherwise unidentified tracks. "Instrumental" is not a language and is not stored in the `languages` collection.

## Stable IDs

Every record has a lowercase stable ID. IDs are references, not display names, so changing a title or label does not break relationships. The assistant should generate IDs and preserve them during edits. It should reject duplicate IDs and broken references.

## Optional playback and references

`spotifyUrl` may be `null`; Spotify is an optional playback or artist reference, not a track requirement. `trackSources` supports exact source references independently of Spotify. A track can have only a Telegram post, only Spotify, or several sources.

## Covers

`cover` is an optional relative image path or `null`. It does not store image bytes or imply a license. The example uses `null`; a future assistant can validate local image paths and dimensions.

## Validation

`shared/schema/archive.schema.json` is the JSON Schema for `website/data/archive.json`. Validation should:

1. Ensure JSON syntax is valid.
2. Validate against the JSON Schema.
3. Check that every artist ID, language ID, genre ID, mood ID, source ID, and playlist track ID exists in its matching collection.
4. Reject duplicate IDs and duplicate track-source relationships.
5. Warn when a track has no Spotify or Telegram reference instead of deleting or duplicating it.

JSON Schema is not enforcing the cross-collection referential-integrity checks or duplicate track-source relationships. Those checks are performed separately. The JSON Schema does enforce document structure, types, required fields, enum values, ID patterns, and unique values in array fields declared with `uniqueItems`.

## Future Music Assistant

Music Assistant will open the same archive JSON, maintain normalized collections through a graphical interface, and export a validated copy. It should never create duplicate tracks for repeated sources. It should expose missing-information views for no cover, no Spotify link, no Telegram reference, or incomplete labels, and back up the archive before replacing it.

This foundation does not include automatic GitHub commits or pushes. The first assistant export should produce a file for manual placement under `website/data/`.

## Licensing boundaries

The MIT LICENSE covers repository code, not music, artwork, or third-party branding. The archive should contain metadata and lawful links; it must not add copyrighted audio or full lyrics.
