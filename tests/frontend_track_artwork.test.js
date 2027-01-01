"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const appSource = fs.readFileSync(path.join(root, "assets/js/app.js"), "utf8");

class FakeElement {
  constructor() {
    this.dataset = {};
    this.listeners = new Map();
    this.hidden = false;
    this.innerHTML = "";
  }

  addEventListener(type, listener, options = {}) {
    const listeners = this.listeners.get(type) || [];
    listeners.push({listener, once: options.once === true});
    this.listeners.set(type, listeners);
  }

  dispatch(type) {
    const listeners = this.listeners.get(type) || [];
    this.listeners.set(type, []);
    listeners.forEach(({listener}) => listener());
  }

  removeAttribute(name) {
    if (name === "src") delete this.src;
  }

  closest() {
    return this.trackArt;
  }

  querySelector(selector) {
    if (selector === ".track-art-placeholder") return this.trackArtPlaceholder;
    return null;
  }

  querySelectorAll() {
    return [];
  }
}

const elements = new Map();
const artworks = [];
const app = new FakeElement();

Object.defineProperty(app, "innerHTML", {
  get() { return this._innerHTML || ""; },
  set(value) {
    this._innerHTML = value;
    artworks.length = 0;
    const imagePattern = /<img class="track-artwork" src="([^"]*)" alt="([^"]*)"[^>]*>/g;
    let match;
    while ((match = imagePattern.exec(value))) {
      const image = new FakeElement();
      image.src = match[1];
      image.alt = match[2];
      image.trackArt = new FakeElement();
      image.trackArtPlaceholder = new FakeElement();
      image.trackArtPlaceholder.hidden = true;
      image.trackArt.querySelector = selector =>
        selector === ".track-art-placeholder" ? image.trackArtPlaceholder : null;
      artworks.push(image);
    }
  }
});

for (const id of ["site-header", "site-footer", "app", "mobile-nav"]) {
  elements.set(id, id === "app" ? app : new FakeElement());
}

const toggle = new FakeElement();
const document = {
  body: {dataset: {page: "home"}},
  querySelector(selector) {
    if (selector === ".menu-toggle") return toggle;
    if (selector.startsWith("#")) return elements.get(selector.slice(1)) || null;
    return null;
  },
  querySelectorAll(selector) {
    return selector === ".track-artwork" ? artworks : [];
  }
};

const archive = {
  artists: [
    {id: "artist_one", name: "Artist One"},
    {id: "artist_two", name: "Artist Two"}
  ],
  tracks: [
    {
      id: "with_cover",
      title: "Covered Track",
      artistIds: ["artist_one", "artist_two"],
      cover: "https://example.com/cover.jpg"
    },
    {
      id: "without_cover",
      title: "Uncovered Track",
      artistIds: ["artist_one"]
    },
    {
      id: "invalid_cover",
      title: "Invalid Cover",
      artistIds: ["artist_two"],
      cover: "javascript:alert(1)"
    }
  ],
  sources: [],
  trackSources: [],
  playlists: [{
    id: "playlist_one",
    name: "Test Playlist",
    trackIds: ["with_cover", "without_cover", "invalid_cover"]
  }]
};

const context = {
  URL,
  console,
  document,
  fetch: async () => ({ok: true, json: async () => archive})
};

vm.runInNewContext(appSource, context);

setTimeout(() => {
  assert.match(app.innerHTML, /<img class="track-artwork" src="https:\/\/example\.com\/cover\.jpg"/);
  assert.match(app.innerHTML, /alt="Cover artwork for Covered Track by Artist One, Artist Two"/);
  assert.match(app.innerHTML, /width="300" height="300" loading="lazy" decoding="async"/);
  assert.equal(app.innerHTML.includes("javascript:alert"), false);
  assert.equal(artworks.length, 1);

  const coveredCard = app.innerHTML.match(/<article class="track-card" data-track="with_cover">[\s\S]*?<\/article>/)[0];
  const uncoveredCard = app.innerHTML.match(/<article class="track-card" data-track="without_cover">[\s\S]*?<\/article>/)[0];
  const invalidCard = app.innerHTML.match(/<article class="track-card" data-track="invalid_cover">[\s\S]*?<\/article>/)[0];
  assert.match(coveredCard, /track-artwork/);
  assert.match(uncoveredCard, /track-art-placeholder" aria-hidden="true">U<\/span>/);
  assert.doesNotMatch(uncoveredCard, /track-artwork/);
  assert.match(invalidCard, /track-art-placeholder" aria-hidden="true">I<\/span>/);
  assert.doesNotMatch(invalidCard, /track-artwork/);

  const image = artworks[0];
  const placeholder = image.trackArtPlaceholder;
  assert.equal(image.dataset.artworkBound, "true");
  assert.equal(placeholder.hidden, true);

  image.dispatch("error");
  assert.equal(image.hidden, true);
  assert.equal(image.src, undefined);
  assert.equal(placeholder.hidden, false);

  image.dispatch("error");
  assert.equal(image.hidden, true);
  assert.equal(placeholder.hidden, false);
  console.log("PASS: track artwork rendering and fallback behavior");
}, 20);
