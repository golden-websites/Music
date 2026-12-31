const statusElement = document.querySelector("#archive-status");
const trackList = document.querySelector("#track-list");
const playlistList = document.querySelector("#playlist-list");

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function lookupNames(ids, records) {
  const namesById = new Map(records.map(({ id, name }) => [id, name]));
  return ids.map((id) => namesById.get(id)).filter(Boolean);
}

function addLink(container, href, label) {
  if (!href) return;
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;
  container.append(link);
}

function renderTrack(track, archive, index) {
  const card = makeElement("article", "track-card");
  const art = makeElement("div", "track-art");
  art.dataset.tone = String((index % 4) + 1);

  if (track.cover) {
    const image = document.createElement("img");
    image.src = track.cover;
    image.alt = `Cover artwork for ${track.title}`;
    image.loading = "lazy";
    image.decoding = "async";
    art.append(image);
  } else {
    art.append(makeElement("span", "track-art-letter", track.title.trim().charAt(0).toUpperCase() || "♪"));
    art.setAttribute("aria-hidden", "true");
  }

  const content = makeElement("div", "track-copy");
  content.append(makeElement("span", "track-sample-label", `Example track · ${String(index + 1).padStart(2, "0")}`));
  content.append(makeElement("h3", "", track.title));

  const artistNames = lookupNames(track.artistIds, archive.artists);
  content.append(makeElement("p", "track-artist", artistNames.join(", ") || "Artist not listed"));

  const tagNames = [
    ...lookupNames(track.languageIds, archive.languages),
    ...lookupNames(track.genreIds, archive.genres),
    ...lookupNames(track.moodIds, archive.moods),
  ];
  if (tagNames.length) {
    const tags = makeElement("div", "track-tags");
    tagNames.forEach((name) => tags.append(makeElement("span", "track-tag", name)));
    content.append(tags);
  }

  const links = makeElement("div", "track-links");
  addLink(links, track.spotifyUrl, "Spotify ↗");
  archive.trackSources
    .filter((reference) => reference.trackId === track.id && reference.referenceUrl)
    .forEach((reference) => {
      if (reference.referenceUrl === track.spotifyUrl) return;
      const source = archive.sources.find(({ id }) => id === reference.sourceId);
      if (!source) return;
      const label = source.type === "telegram" ? "Telegram post ↗" : `${source.name} ↗`;
      addLink(links, reference.referenceUrl, label);
    });
  if (links.childElementCount) content.append(links);

  card.append(art, content);
  return card;
}

function renderPlaylist(playlist, index) {
  const card = makeElement("article", "playlist-card");
  const platform = playlist.platform.replaceAll("-", " ");
  const top = makeElement("div", "playlist-top");
  top.append(makeElement("span", "", "EXAMPLE PLAYLIST"));
  top.append(makeElement("span", "playlist-index", String(index + 1).padStart(2, "0")));
  card.append(top);
  card.append(makeElement("h3", "", playlist.name));

  const details = [platform, `${playlist.trackIds.length} example ${playlist.trackIds.length === 1 ? "track" : "tracks"}`];
  if (playlist.owner) details.push(`by ${playlist.owner}`);
  card.append(makeElement("p", "playlist-meta", details.join(" · ")));

  const link = document.createElement("a");
  link.className = "playlist-link";
  link.href = playlist.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = `Open ${platform} link ↗`;
  card.append(link);
  return card;
}

async function loadArchive() {
  try {
    const response = await fetch("./data/archive.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Archive request failed (${response.status})`);
    const archive = await response.json();

    trackList.replaceChildren(...archive.tracks.map((track, index) => renderTrack(track, archive, index)));
    playlistList.replaceChildren(...archive.playlists.map(renderPlaylist));
    statusElement.textContent =
      `${archive.tracks.length} fictional track examples · ${archive.playlists.length} fictional playlist examples`;
  } catch (error) {
    statusElement.classList.add("is-error");
    statusElement.textContent = "The sample archive could not be loaded. The page is still available to browse.";
    console.error("Unable to load the music archive JSON.", error);
  }
}

loadArchive();
