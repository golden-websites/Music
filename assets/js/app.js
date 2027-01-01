(() => {
  "use strict";
  const PAGE = document.body.dataset.page || "home";
  const NAV = [
    ["home", "Home", "index.html"],
    ["languages", "Languages", "languages.html"],
    ["artists", "Artists", "artists.html"],
    ["moods", "Moods & Genres", "moods.html"],
    ["playlists", "Playlists", "playlists.html"],
    ["community", "Community", "community.html"],
    ["about", "About", "about.html"]
  ];
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[ch]);
  const byId = (items) => new Map(items.map(item => [item.id, item]));
  let archive;

  function renderHeader() {
    const links = NAV.map(([id, label, href]) =>
      `<a class="nav-link ${PAGE === id ? "active" : ""}" ${PAGE === id ? 'aria-current="page"' : ""} href="${href}">${label}</a>`
    ).join("");
    $("#site-header").innerHTML = `
      <header class="topbar">
        <div class="topbar-inner">
          <a class="brand" href="index.html" aria-label="Music Archive home">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            <span>music<span class="brand-dot">.</span></span>
          </a>
          <nav class="desktop-nav" aria-label="Main navigation">${links}</nav>
          <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav">Menu</button>
        </div>
        <nav id="mobile-nav" class="mobile-nav" aria-label="Mobile navigation" hidden>${links}</nav>
      </header>`;
    const toggle = $(".menu-toggle"), mobile = $("#mobile-nav");
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      mobile.hidden = expanded;
    });
  }

  function renderFooter() {
    const telegram = archive.sources.find(source => source.id === "source_hadi_telegram");
    $("#site-footer").innerHTML = `
      <footer class="footer">
        <div class="footer-main">
          <a class="brand footer-brand" href="index.html"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>music<span class="brand-dot">.</span></span></a>
          <p>A small, growing archive of music worth returning to.</p>
          ${telegram ? `<a class="footer-social" href="${escapeHTML(telegram.url)}" target="_blank" rel="noopener noreferrer">Telegram ↗</a>` : ""}
        </div>
        <div class="footer-bottom"><span>Personal music archive</span><span>Made to be explored slowly.</span></div>
      </footer>`;
  }

  function titleBlock(kicker, title, description = "") {
    return `<section class="page-intro"><p class="eyebrow">${kicker}</p><h1>${title}</h1>${description ? `<p class="intro-text">${description}</p>` : ""}</section>`;
  }

  function emptyState(title, message) {
    return `<div class="empty-state"><span class="empty-symbol" aria-hidden="true">✳</span><h2>${title}</h2><p>${message}</p></div>`;
  }

  function names(ids, records) {
    const map = byId(records);
    return (ids || []).map(id => map.get(id)?.name).filter(Boolean);
  }

  function spotifyEmbed(url) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname !== "open.spotify.com") return null;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const index = parts.findIndex(part => part === "track" || part === "playlist");
      if (index < 0 || !parts[index + 1]) return null;
      return `https://open.spotify.com/embed/${parts[index]}/${encodeURIComponent(parts[index + 1])}`;
    } catch { return null; }
  }

  function coverUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
    } catch { return null; }
  }

  function bindArtwork(scope = document) {
    scope.querySelectorAll(".track-artwork").forEach(image => {
      if (image.dataset.artworkBound === "true") return;
      image.dataset.artworkBound = "true";
      image.addEventListener("error", () => {
        if (image.dataset.artworkFailed === "true") return;
        image.dataset.artworkFailed = "true";
        image.removeAttribute("src");
        image.hidden = true;
        const placeholder = image.closest(".track-art")?.querySelector(".track-art-placeholder");
        if (placeholder) placeholder.hidden = false;
      }, {once:true});
    });
  }

  function trackCard(track) {
    const artists = names(track.artistIds, archive.artists);
    const artistNames = artists.join(", ") || "Artist details unavailable";
    const cover = coverUrl(track.cover);
    const coverAlt = `Cover artwork for ${track.title || "Untitled track"} by ${artistNames}`;
    const embed = track.spotifyUrl ? spotifyEmbed(track.spotifyUrl) : null;
    const refs = archive.trackSources.filter(ref => ref.trackId === track.id && ref.referenceUrl);
    const sourceMap = byId(archive.sources);
    const sourceLinks = refs.map(ref => {
      const source = sourceMap.get(ref.sourceId);
      if (!source) return "";
      const label = source.type === "telegram" ? "Telegram post ↗" : `${source.name} ↗`;
      return `<a class="text-action" href="${escapeHTML(ref.referenceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
    }).join("");
    return `<article class="track-card" data-track="${escapeHTML(track.id)}">
      <div class="track-art">
        ${cover ? `<img class="track-artwork" src="${escapeHTML(cover)}" alt="${escapeHTML(coverAlt)}" width="300" height="300" loading="lazy" decoding="async">` : ""}
        <span class="track-art-placeholder" aria-hidden="true"${cover ? " hidden" : ""}>${escapeHTML((track.title || "♪").slice(0,1).toUpperCase())}</span>
      </div>
      <div class="track-info">
        <h3>${escapeHTML(track.title)}</h3>
        <p class="track-artist">${escapeHTML(artistNames)}</p>
        <div class="track-actions">
          ${track.spotifyUrl ? `<a class="text-action" href="${escapeHTML(track.spotifyUrl)}" target="_blank" rel="noopener noreferrer">Open Spotify ↗</a>` : ""}
          ${sourceLinks}
          ${embed ? `<button class="text-action embed-trigger" type="button" data-embed="${escapeHTML(embed)}" aria-expanded="false">Play here +</button>` : ""}
        </div>
        <div class="embed-slot" hidden></div>
      </div>
    </article>`;
  }

  function bindEmbeds(scope = document) {
    scope.querySelectorAll(".embed-trigger").forEach(button => {
      button.addEventListener("click", () => {
        const slot = button.closest(".track-info").querySelector(".embed-slot");
        const open = button.getAttribute("aria-expanded") === "true";
        if (open) {
          slot.replaceChildren();
          slot.hidden = true;
          button.setAttribute("aria-expanded", "false");
          button.textContent = "Play here +";
          return;
        }
        // The external iframe is not created until the visitor explicitly asks for it.
        const frame = document.createElement("iframe");
        frame.src = button.dataset.embed;
        frame.title = "Spotify player";
        frame.loading = "lazy";
        frame.width = "100%";
        frame.height = "152";
        frame.allow = "encrypted-media; fullscreen; picture-in-picture";
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.style.border = "0";
        frame.style.borderRadius = "12px";
        slot.replaceChildren(frame);
        slot.hidden = false;
        button.setAttribute("aria-expanded", "true");
        button.textContent = "Close player −";
      });
    });
  }

  function renderTrackGrid(items, emptyTitle = "The archive is taking shape.") {
    if (!items.length) return emptyState(emptyTitle, "No matching tracks are filed here yet. The collection will grow as more music is reviewed.");
    return `<div class="track-grid">${items.map(trackCard).join("")}</div>`;
  }

  function searchBar() {
    return `<div class="search-wrap"><label class="sr-only" for="archive-search">Search tracks and artists</label><input id="archive-search" type="search" placeholder="Search tracks or artists…" autocomplete="off"><span aria-hidden="true">⌕</span></div><p id="search-count" class="search-count" aria-live="polite"></p>`;
  }

  function renderHome() {
    const featuredPlaylist = archive.playlists[0];
    const selected = featuredPlaylist ? featuredPlaylist.trackIds.map(id => byId(archive.tracks).get(id)).filter(Boolean).slice(0, 6) : [];
    return `
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">A personal music archive</p>
          <h1>Some songs<br>stay <em>with you.</em></h1>
          <p class="hero-description">A quiet place to collect, connect and rediscover the music worth coming back to.</p>
          <a class="button button-light" href="playlists.html">Explore playlists <span>↗</span></a>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
          <div class="vinyl"><div class="vinyl-label"></div></div>
          <span class="art-caption">SIDE A — TAKE YOUR TIME</span>
        </div>
        <span class="hero-index">VOL. 01 / AN OPEN ARCHIVE</span>
      </section>
      <section class="content-section">
        <div class="section-heading"><div><p class="eyebrow">A place to begin</p><h2>Selected tracks<span class="accent">.</span></h2></div><a class="subtle-link" href="artists.html">Browse artists ↗</a></div>
        ${searchBar()}
        <div id="home-tracks">${renderTrackGrid(selected)}</div>
      </section>
      <section class="feature-band">
        <div><p class="eyebrow">Find your way</p><h2>Music has<br><em>many doors.</em></h2></div>
        <div class="feature-links">
          <a href="languages.html"><span>01</span>Languages <b>↗</b></a>
          <a href="artists.html"><span>02</span>Artists <b>↗</b></a>
          <a href="moods.html"><span>03</span>Moods & Genres <b>↗</b></a>
          <a href="playlists.html"><span>04</span>Playlists <b>↗</b></a>
        </div>
      </section>`;
  }

  function renderArtists() {
    const artists = [...archive.artists].sort((a,b) => a.name.localeCompare(b.name));
    const cards = artists.map(artist => {
      const tracks = archive.tracks.filter(track => (track.artistIds || []).includes(artist.id));
      return `<article class="category-card"><div class="category-card-top"><span>ARTIST</span><span>${String(tracks.length).padStart(2,"0")}</span></div><h2>${escapeHTML(artist.name)}</h2><p>${tracks.length} ${tracks.length === 1 ? "track" : "tracks"} in the archive</p><button class="category-select" type="button" data-artist="${escapeHTML(artist.id)}">Explore ↗</button>${artist.spotifyUrl ? `<a class="artist-spotify" href="${escapeHTML(artist.spotifyUrl)}" target="_blank" rel="noopener noreferrer">Spotify artist page ↗</a>` : ""}</article>`;
    }).join("");
    return `${titleBlock("The voices behind it", "Artists.", "A growing index of the artists represented in this archive — no invented biographies, just music and source links.")}
      <section class="content-section compact-section">${cards ? `<div class="category-grid">${cards}</div><div id="category-results" class="category-results" aria-live="polite"></div>` : emptyState("No artists yet.", "Artists appear here as tracks are added.")}</section>`;
  }

  function renderLanguages() {
    const languages = archive.languages;
    const cards = languages.map(item => {
      const tracks = archive.tracks.filter(track => (track.languageIds || []).includes(item.id));
      return `<article class="category-card"><div class="category-card-top"><span>LANGUAGE</span><span>${String(tracks.length).padStart(2,"0")}</span></div><h2>${escapeHTML(item.name)}</h2><p>${tracks.length} tracks</p><button class="category-select" type="button" data-language="${escapeHTML(item.id)}">Explore ↗</button></article>`;
    }).join("");
    return `${titleBlock("Browse the archive", "Languages.", "Explore tracks by their confirmed lyric language. Instrumental and unclassified tracks are not assigned a language.")}
      <section class="content-section compact-section">${cards ? `<div class="category-grid">${cards}</div><div id="category-results" class="category-results" aria-live="polite"></div>` : emptyState("Language labels are still being curated.", "No language has been assigned yet. We won't guess from track titles.")}</section>`;
  }

  function renderMoods() {
    const all = [...archive.moods.map(x => ({...x, kind:"MOOD"})), ...archive.genres.map(x => ({...x, kind:"GENRE"}))];
    const cards = all.map(item => {
      const tracks = archive.tracks.filter(track => [...(track.moodIds || []), ...(track.genreIds || [])].includes(item.id));
      return `<article class="category-card"><div class="category-card-top"><span>${item.kind}</span><span>${String(tracks.length).padStart(2,"0")}</span></div><h2>${escapeHTML(item.name)}</h2><p>${tracks.length} tracks</p><button class="category-select" type="button" data-tag="${escapeHTML(item.id)}">Explore ↗</button></article>`;
    }).join("");
    return `${titleBlock("Follow a feeling", "Moods & genres.", "Explore by sound and atmosphere when the archive has enough reviewed labels to make those paths meaningful.")}
      <section class="content-section compact-section">${cards ? `<div class="category-grid">${cards}</div><div id="category-results" class="category-results" aria-live="polite"></div>` : emptyState("Labels will come later.", "Genres and moods are intentionally left unassigned until they are reviewed. Nothing is inferred from song titles.")}</section>`;
  }

  function renderPlaylists() {
    const cards = archive.playlists.map((playlist,index) => {
      const embed = spotifyEmbed(playlist.url);
      return `<article class="playlist-card"><div class="playlist-number">${String(index+1).padStart(2,"0")}</div><div><p class="eyebrow">CURATED SPOTIFY PLAYLIST</p><h2>${escapeHTML(playlist.name)}</h2><p>${playlist.trackIds.length} selected tracks</p><div class="playlist-actions"><a class="text-action" href="${escapeHTML(playlist.url)}" target="_blank" rel="noopener noreferrer">Open playlist ↗</a>${embed ? `<button class="text-action playlist-embed-trigger" type="button" data-embed="${escapeHTML(embed)}" aria-expanded="false">Play here +</button>` : ""}</div><div class="embed-slot playlist-embed-slot" hidden></div></div></article>`;
    }).join("");
    return `${titleBlock("Curated listening", "Playlists.", "A few collections, chosen rather than exhaustive.")}
      <section class="content-section compact-section">${cards ? `<div class="playlist-grid">${cards}</div>` : emptyState("The first collections are being curated.", "Playlists will appear here after review.")}</section>`;
  }

  function bindPlaylistEmbeds() {
    document.querySelectorAll(".playlist-embed-trigger").forEach(button => {
      button.addEventListener("click", () => {
        const slot = button.closest(".playlist-card").querySelector(".playlist-embed-slot");
        const open = button.getAttribute("aria-expanded") === "true";
        if (open) {
          slot.replaceChildren(); slot.hidden = true;
          button.setAttribute("aria-expanded","false"); button.textContent = "Play here +";
        } else {
          const frame = document.createElement("iframe");
          frame.src = button.dataset.embed; frame.title = "Spotify playlist player";
          frame.loading = "lazy"; frame.width = "100%"; frame.height = "352";
          frame.allow = "encrypted-media; fullscreen; picture-in-picture";
          frame.referrerPolicy = "strict-origin-when-cross-origin";
          frame.style.border = "0"; frame.style.borderRadius = "12px";
          slot.replaceChildren(frame); slot.hidden = false;
          button.setAttribute("aria-expanded","true"); button.textContent = "Close player −";
        }
      });
    });
  }

  function renderCommunity() {
    const source = archive.sources.find(item => item.id === "source_hadi_telegram");
    return `${titleBlock("Shared listening", "Community.", "Music travels through people, playlists and places.")}
      <section class="content-section compact-section"><div class="community-card">
        <div><p class="eyebrow">A place to connect</p><h2>Follow the trail.</h2><p>The channel is listed as a community destination. Track-specific Telegram links will appear only when an exact post URL is added to a track.</p></div>
        ${source ? `<a class="community-link" href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer"><span>${escapeHTML(source.name)}</span><b>↗</b></a>` : ""}
      </div></section>`;
  }

  function renderAbout() {
    return `${titleBlock("A little about this place", "Not everything.<br>Just what <em>matters.</em>", "A personal archive for music worth returning to.")}
      <section class="content-section compact-section about-copy">
        <p>This project brings together selected songs, playlists and the places they were discovered. It is intentionally small, curated and easy to explore.</p>
        <p>The archive is built from structured JSON data, so its collection can grow without rebuilding the site. Spotify and Telegram are references; the site remains readable even when external players are not loaded.</p>
        <p>No autoplay. No downloaded audio. No full lyrics. Just music metadata and links to the original sources.</p>
      </section>`;
  }

  function bindCategoryButtons() {
    document.querySelectorAll("[data-artist], [data-language], [data-tag]").forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.artist || button.dataset.language || button.dataset.tag;
        const tracks = archive.tracks.filter(track =>
          (track.artistIds || []).includes(id) ||
          (track.languageIds || []).includes(id) ||
          [...(track.genreIds || []), ...(track.moodIds || [])].includes(id)
        );
        const target = $("#category-results");
        target.innerHTML = renderTrackGrid(tracks, "No tracks in this category yet.");
        bindEmbeds(target);
        bindArtwork(target);
        target.scrollIntoView({behavior:"smooth", block:"start"});
      });
    });
  }

  function bindSearch() {
    const input = $("#archive-search");
    if (!input) return;
    const result = $("#home-tracks"), count = $("#search-count");
    const run = () => {
      const query = input.value.trim().toLocaleLowerCase();
      const filtered = archive.tracks.filter(track => {
        const artistText = names(track.artistIds, archive.artists).join(" ");
        return `${track.title} ${artistText}`.toLocaleLowerCase().includes(query);
      });
      result.innerHTML = renderTrackGrid(filtered, "No matching tracks.");
      bindEmbeds(result);
      bindArtwork(result);
      count.textContent = query ? `${filtered.length} matching tracks` : `${Math.min(6, archive.tracks.length)} selected tracks`;
    };
    input.addEventListener("input", run);
    run();
  }

  async function start() {
    renderHeader();
    try {
      const response = await fetch("data/archive.json", {cache:"no-cache"});
      if (!response.ok) throw new Error(`Archive request failed (${response.status})`);
      archive = await response.json();
      const renderers = {
        home: renderHome, languages: renderLanguages, artists: renderArtists,
        moods: renderMoods, playlists: renderPlaylists,
        community: renderCommunity, about: renderAbout
      };
      $("#app").innerHTML = (renderers[PAGE] || renderHome)();
      renderFooter();
      bindEmbeds();
      bindPlaylistEmbeds();
      bindCategoryButtons();
      bindSearch();
      bindArtwork();
    } catch (error) {
      $("#app").innerHTML = `<section class="error-state"><p class="eyebrow">A little pause</p><h1>The archive could not load.</h1><p>Check your connection and try again. The rest of the site is still here.</p><button class="button button-dark" type="button" onclick="location.reload()">Try again</button></section>`;
      $("#site-footer").innerHTML = "";
      console.error("Music Archive data loading failed:", error);
    }
  }
  start();
})();
