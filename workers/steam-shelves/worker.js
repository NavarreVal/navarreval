const STEAM_ART = "https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/";
const STORE_DETAILS = "https://store.steampowered.com/api/appdetails";
const ART_CACHE_URL = "https://steam-shelves.internal/store-art-v1";
const SHELF_CACHE_ORIGIN = "https://steam-shelves.internal/shelf-v1";
const SHELF_CACHE_SECONDS = 1800;
const ALLOWED_ORIGINS = new Set([
  "https://navarreval.com",
  "https://www.navarreval.com"
]);
const ALLOWED_SHELVES = ["recent", "most-played"];

const STEAM_IMAGE_HOSTS = new Set([
  "shared.cloudflare.steamstatic.com",
  "shared.akamai.steamstatic.com",
  "shared.steamstatic.com"
]);

export const STORE_ART_CONCURRENCY = 4;
export const STORE_ART_TIMEOUT_MS = 2500;
export const STORE_ART_CACHE_SECONDS = 86400;

export function steamArt(appid) {
  const base = STEAM_ART + appid + "/";
  return {
    img: base + "header.jpg",
    img_fallbacks: [
      base + "capsule_231x87.jpg",
      base + "capsule_184x69.jpg"
    ]
  };
}

// HTTPS URLs on the hosts already listed in the site img-src. Anything else
// is dropped so a store response cannot point the shelf at a new host.
export function acceptedSteamImage(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  let url;
  try {
    url = new URL(trimmed);
  } catch (e) {
    return "";
  }
  if (url.protocol !== "https:") return "";
  if (url.username || url.password) return "";
  if (url.port) return "";
  if (!STEAM_IMAGE_HOSTS.has(url.hostname)) return "";
  return url.href;
}

// header_image is the large art the shelves show. capsule_image is only a
// fallback. With no usable store URL, the result is the unhashed header and
// capsules steamArt already built.
export function artForGame(appid, storeData) {
  const base = steamArt(appid);
  const header = acceptedSteamImage(storeData && storeData.header_image);
  const capsule = acceptedSteamImage(storeData && storeData.capsule_image);
  if (!header && !capsule) return base;
  const img = header || base.img;
  const img_fallbacks = [];
  function push(url) {
    if (url && url !== img && img_fallbacks.indexOf(url) === -1) img_fallbacks.push(url);
  }
  push(capsule);
  base.img_fallbacks.forEach(push);
  if (header) push(base.img);
  return { img: img, img_fallbacks: img_fallbacks };
}

function appIdKey(value) {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return String(value);
  if (typeof value === "string" && /^[1-9]\d*$/.test(value)) return value;
  return "";
}

function artCacheRequest() {
  return new Request(ART_CACHE_URL);
}

function artworkCache() {
  try {
    if (typeof caches !== "undefined" && caches && caches.default) return caches.default;
  } catch (e) {
    return null;
  }
  return null;
}

function allowedOrigin(request) {
  const origin = request.headers.get("Origin") || "";
  return ALLOWED_ORIGINS.has(origin) ? origin : "";
}

export function corsHeaders(request) {
  const headers = {
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
  const origin = allowedOrigin(request);
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function withCors(response, request) {
  const headers = new Headers(response.headers);
  headers.delete("Access-Control-Allow-Origin");
  const cors = corsHeaders(request);
  for (const name of Object.keys(cors)) headers.set(name, cors[name]);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers
  });
}

function shelfCount(url) {
  return Math.min(Math.max(parseInt(url.searchParams.get("count") || "20", 10) || 20, 1), 50);
}

function shelfName(url) {
  return url.searchParams.get("shelf") || "recent";
}

// Extra query parameters are dropped so they cannot mint a fresh cache entry.
export function shelfCacheRequest(shelf, count) {
  return new Request(SHELF_CACHE_ORIGIN + "?shelf=" + encodeURIComponent(shelf) + "&count=" + count);
}

function cacheableShelfResponse(response) {
  const headers = new Headers(response.headers);
  headers.delete("Access-Control-Allow-Origin");
  headers.delete("Access-Control-Allow-Methods");
  headers.delete("Access-Control-Allow-Headers");
  headers.delete("Vary");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers
  });
}

async function readShelfCache(cache, shelf, count) {
  if (!cache) return null;
  try {
    const hit = await cache.match(shelfCacheRequest(shelf, count));
    return hit || null;
  } catch (e) {
    return null;
  }
}

async function writeShelfCache(cache, shelf, count, response, ctx) {
  if (!cache || !response || response.status !== 200) return;
  let write;
  try {
    write = Promise.resolve(cache.put(shelfCacheRequest(shelf, count), cacheableShelfResponse(response.clone()))).catch(function () {});
  } catch (e) {
    return;
  }
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(write);
  else await write;
}

async function readArtworkCache(cache) {
  if (!cache) return {};
  try {
    const hit = await cache.match(artCacheRequest());
    if (!hit) return {};
    const body = await hit.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return {};
    return body;
  } catch (e) {
    return {};
  }
}

async function writeArtworkCache(cache, body, ctx) {
  if (!cache) return;
  let write;
  try {
    write = Promise.resolve(cache.put(artCacheRequest(), new Response(JSON.stringify(body), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=" + STORE_ART_CACHE_SECONDS
      }
    }))).catch(function () {});
  } catch (e) {
    return;
  }
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(write);
  else await write;
}

function storeDetailsUrl(appid) {
  return STORE_DETAILS + "?appids=" + encodeURIComponent(appid) + "&filters=basic";
}

async function fetchStoreImages(appid) {
  try {
    const response = await fetch(storeDetailsUrl(appid), {
      headers: {
        Accept: "application/json",
        "User-Agent": "navarreval-steam-shelves"
      },
      signal: AbortSignal.timeout(STORE_ART_TIMEOUT_MS)
    });
    if (!response.ok) return null;
    const body = await response.json();
    if (!body || typeof body !== "object") return null;
    const entry = body[appid];
    if (!entry || entry.success !== true || !entry.data || typeof entry.data !== "object" || Array.isArray(entry.data)) return null;
    return {
      header: acceptedSteamImage(entry.data.header_image),
      capsule: acceptedSteamImage(entry.data.capsule_image)
    };
  } catch (e) {
    return null;
  }
}

async function mapPool(items, limit, fn) {
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await fn(items[index]);
    }
  }
  const workers = [];
  const count = Math.min(limit, items.length);
  for (let i = 0; i < count; i++) workers.push(run());
  await Promise.all(workers);
}

// One Cache API entry for every app already resolved. A shelf then costs two
// cache calls rather than one per game. Failures are left out of the entry
// so the next request can try them again. The shelf still renders if this throws.
export async function resolveArtwork(appids, ctx) {
  const ids = [];
  for (const raw of appids) {
    const id = appIdKey(raw);
    if (id && ids.indexOf(id) === -1) ids.push(id);
  }
  const resolved = new Map();
  try {
    const cache = artworkCache();
    const stored = await readArtworkCache(cache);
    const missing = [];
    for (const id of ids) {
      if (Object.prototype.hasOwnProperty.call(stored, id)) {
        const entry = stored[id];
        const data = entry && typeof entry === "object" ? entry : {};
        resolved.set(id, artForGame(id, {
          header_image: data.header,
          capsule_image: data.capsule
        }));
      } else {
        missing.push(id);
      }
    }
    const fresh = {};
    await mapPool(missing, STORE_ART_CONCURRENCY, async function (id) {
      try {
        const found = await fetchStoreImages(id);
        if (!found) {
          resolved.set(id, steamArt(id));
          return;
        }
        fresh[id] = { header: found.header, capsule: found.capsule };
        resolved.set(id, artForGame(id, {
          header_image: found.header,
          capsule_image: found.capsule
        }));
      } catch (e) {
        resolved.set(id, steamArt(id));
      }
    });
    if (Object.keys(fresh).length) {
      const next = {};
      for (const key of Object.keys(stored)) {
        const entry = stored[key];
        if (entry && typeof entry === "object" && !Array.isArray(entry)) next[key] = entry;
      }
      for (const key of Object.keys(fresh)) next[key] = fresh[key];
      await writeArtworkCache(cache, next, ctx);
    }
  } catch (e) {
    // Artwork lookup must not fail the shelf.
  }
  for (const id of ids) {
    if (!resolved.has(id)) resolved.set(id, steamArt(id));
  }
  return resolved;
}

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request);
    const url = new URL(request.url);
    if (url.pathname !== "/") {
      return new Response("Not found", { status: 404, headers: cors });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405, headers: cors });
    }

    const shelf = shelfName(url);
    const count = shelfCount(url);
    if (!ALLOWED_SHELVES.includes(shelf)) {
      return new Response(JSON.stringify({ error: "Unknown shelf" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }

    const cache = artworkCache();
    const cached = await readShelfCache(cache, shelf, count);
    if (cached) return withCors(cached, request);

    const key = env.STEAM_WEB_API_KEY;
    const steamid = env.STEAM_ID || "76561198008495949";
    if (!key) {
      return new Response(JSON.stringify({ error: "Worker misconfigured" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }

    try {
      let games = [];
      if (shelf === "recent") {
        const api =
          "https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/" +
          `?key=${encodeURIComponent(key)}&steamid=${encodeURIComponent(steamid)}&count=${count}`;
        const upstream = await fetch(api);
        if (!upstream.ok) {
          return new Response(JSON.stringify({ error: "Steam upstream error", status: upstream.status }), {
            status: 502,
            headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
          });
        }
        const data = await upstream.json();
        games = (data.response && data.response.games) || [];
      } else {
        const api =
          "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/" +
          `?key=${encodeURIComponent(key)}&steamid=${encodeURIComponent(steamid)}` +
          "&include_appinfo=1&include_played_free_games=1";
        const upstream = await fetch(api);
        if (!upstream.ok) {
          return new Response(JSON.stringify({ error: "Steam upstream error", status: upstream.status }), {
            status: 502,
            headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
          });
        }
        const data = await upstream.json();
        const all = (data.response && data.response.games) || [];
        games = all
          .slice()
          .sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0))
          .slice(0, count);
      }

      const artwork = await resolveArtwork(games.map((g) => g.appid), ctx);
      const out = games.map((g) => {
        const art = artwork.get(String(g.appid)) || steamArt(g.appid);
        return {
          appid: g.appid,
          name: g.name || `App ${g.appid}`,
          playtime_forever: g.playtime_forever || 0,
          playtime_2weeks: g.playtime_2weeks || 0,
          img: art.img,
          img_fallbacks: art.img_fallbacks,
          store: "https://store.steampowered.com/app/" + g.appid + "/",
          community: "https://steamcommunity.com/app/" + g.appid
        };
      });

      const response = new Response(JSON.stringify({ shelf, count: out.length, games: out }), {
        headers: {
          ...cors,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=" + SHELF_CACHE_SECONDS
        }
      });
      await writeShelfCache(cache, shelf, count, response, ctx);
      return response;
    } catch (e) {
      return new Response(JSON.stringify({ error: "Worker failure" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }
  }
};
