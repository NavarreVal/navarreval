import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const files = {
  personal: readFileSync(new URL("../personal/index.html", import.meta.url), "utf8"),
  music: readFileSync(new URL("../passion/music.html", import.meta.url), "utf8"),
  games: readFileSync(new URL("../passion/video-games.html", import.meta.url), "utf8"),
  headers: readFileSync(new URL("../_headers", import.meta.url), "utf8"),
  legal: readFileSync(new URL("../legal/index.html", import.meta.url), "utf8"),
};

describe("shelf endpoints", () => {
  test("pages and CSP call the custom shelf domains", () => {
    assert.match(files.personal, /https:\/\/steam-shelves\.navarreval\.com\?shelf=recent&count=12/);
    assert.match(files.personal, /https:\/\/spotify-shelves\.navarreval\.com\?shelf=recent&count=6/);
    assert.match(files.music, /const WORKER = "https:\/\/spotify-shelves\.navarreval\.com"/);
    assert.match(files.games, /const WORKER = "https:\/\/steam-shelves\.navarreval\.com"/);
    assert.match(
      files.headers,
      /connect-src 'self' https:\/\/spotify-shelves\.navarreval\.com https:\/\/steam-shelves\.navarreval\.com/
    );
  });

  test("public pages no longer call the workers.dev shelf addresses", () => {
    for (const [name, body] of Object.entries(files)) {
      assert.equal(body.includes("spotify-shelves.navarreval.workers.dev"), false, name);
      assert.equal(body.includes("steam-shelves.navarreval.workers.dev"), false, name);
    }
  });

  test("legal page still has Privacy and Copyright", () => {
    assert.match(files.legal, /<a href="#privacy">Privacy<\/a>/);
    assert.match(files.legal, /<a href="#copyright">Copyright<\/a>/);
    assert.match(files.legal, /<section id="privacy">/);
    assert.match(files.legal, /<section id="copyright">/);
  });
});
