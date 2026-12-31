import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const files = {
  personal: readFileSync(new URL("../personal/index.html", import.meta.url), "utf8"),
  music: readFileSync(new URL("../passion/music.html", import.meta.url), "utf8"),
  games: readFileSync(new URL("../passion/video-games.html", import.meta.url), "utf8"),
  headers: readFileSync(new URL("../_headers", import.meta.url), "utf8"),
  legal: readFileSync(new URL("../legal/index.html", import.meta.url), "utf8"),
  privacy: readFileSync(new URL("../hermes-jessica/privacy.html", import.meta.url), "utf8"),
};
const steamDefault = readFileSync(new URL("../workers/steam-shelves/wrangler.toml", import.meta.url), "utf8");
const steamTransitional = readFileSync(new URL("../workers/steam-shelves/wrangler.transitional.toml", import.meta.url), "utf8");
const steamReadme = readFileSync(new URL("../workers/steam-shelves/README.md", import.meta.url), "utf8");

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

  test("Hermes Jessica privacy page is public and names the existing contact", () => {
    assert.match(files.privacy, /<title>Privacy Policy, Hermes Jessica<\/title>/);
    assert.match(files.privacy, /<link rel="canonical" href="https:\/\/navarreval.com\/hermes-jessica\/privacy">/);
    assert.equal(files.privacy.includes("noindex"), false);
    assert.match(files.privacy, /Hermes Jessica's use and transfer of information received from Google APIs adheres to the <a href="https:\/\/developers.google.com\/terms\/api-services-user-data-policy">Google API Services User Data Policy<\/a>, including the Limited Use requirements\./);
    assert.match(files.privacy, /href="https:\/\/myaccount.google.com\/permissions"/);
    assert.match(files.privacy, /mailto:info@NavarreVal.com/);
    assert.match(files.privacy, /xAI/);
    assert.match(files.privacy, /Slack/);
    assert.match(files.privacy, /Gmail/);
    assert.match(files.privacy, /Drive/);
    assert.equal(files.privacy.includes("fonts.googleapis.com"), false);
    assert.equal(files.privacy.includes("googletagmanager"), false);
  });

  test("default Steam deploy config stays on the live compatibility date and custom domain only", () => {
    assert.match(steamDefault, /compatibility_date = "2024-09-01"/);
    assert.equal(steamDefault.includes("compatibility_flags"), false);
    assert.match(steamDefault, /workers_dev = false/);
    assert.match(steamDefault, /preview_urls = false/);
    assert.match(steamTransitional, /compatibility_date = "2024-09-01"/);
    assert.equal(steamTransitional.includes("compatibility_flags"), false);
    assert.match(steamTransitional, /workers_dev = true/);
    assert.match(steamTransitional, /preview_urls = true/);
    assert.match(
      steamReadme,
      /\(http\.host eq "spotify-shelves\.navarreval\.com" or http\.host eq "steam-shelves\.navarreval\.com"\) and \(http\.request\.uri\.path ne "\/" or \(http\.request\.method ne "GET" and http\.request\.method ne "OPTIONS"\)\)/
    );
  });
});
