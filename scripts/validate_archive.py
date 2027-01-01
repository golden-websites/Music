#!/usr/bin/env python3
"""Validate Music Archive JSON and cross-collection references."""
import json, re, sys
from pathlib import Path
from urllib.parse import urlparse
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "archive.json"
COLLECTIONS = ("tracks","artists","languages","genres","moods","sources","trackSources","playlists")
URL_FIELDS = {"tracks":("spotifyUrl",),"artists":("spotifyUrl","websiteUrl"),"sources":("url",),"trackSources":("referenceUrl",),"playlists":("url",)}
def fail(message):
    print("FAIL:", message); raise SystemExit(1)
try:
    data = json.loads(DATA.read_text(encoding="utf-8"))
except Exception as exc:
    fail(f"invalid JSON: {exc}")
if data.get("schemaVersion") != "1.0.0": fail("schemaVersion must be 1.0.0")
ids = {}
for collection in COLLECTIONS:
    rows = data.get(collection)
    if not isinstance(rows,list): fail(f"{collection} must be an array")
    seen = set()
    for row in rows:
        if not isinstance(row,dict): fail(f"{collection} contains a non-object")
        rid = row.get("id")
        if not isinstance(rid,str) or not re.fullmatch(r"[a-z][a-z0-9_-]*",rid): fail(f"invalid id in {collection}: {rid!r}")
        if rid in seen: fail(f"duplicate id {rid} in {collection}")
        seen.add(rid)
    ids[collection] = seen
relations = [
    ("tracks","artistIds","artists"),("tracks","languageIds","languages"),
    ("tracks","genreIds","genres"),("tracks","moodIds","moods"),
    ("trackSources","trackId","tracks"),("trackSources","sourceId","sources"),
    ("playlists","trackIds","tracks")
]
for collection, field, target in relations:
    for row in data[collection]:
        values = row.get(field, [])
        if not isinstance(values,list): values = [values]
        if len(values) != len(set(values)): fail(f"duplicate {field} in {row['id']}")
        missing = set(values)-ids[target]
        if missing: fail(f"{row['id']} references missing {target}: {sorted(missing)}")
for collection, fields in URL_FIELDS.items():
    for row in data[collection]:
        for field in fields:
            value = row.get(field)
            if value is None: continue
            parsed = urlparse(value)
            if parsed.scheme not in ("https","http") or not parsed.netloc: fail(f"invalid URL in {collection}.{field}: {value!r}")
seen_refs = set()
for row in data["trackSources"]:
    key = (row["trackId"],row["sourceId"],row.get("referenceUrl"))
    if key in seen_refs: fail(f"duplicate track-source relationship: {key}")
    seen_refs.add(key)
print("PASS: archive JSON and cross-references are valid.")
print("Counts:", ", ".join(f"{name}={len(data[name])}" for name in COLLECTIONS))
