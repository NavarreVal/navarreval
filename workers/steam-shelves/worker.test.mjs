import assert from "node:assert/strict";
import { describe, test } from "node:test";
import worker, {
  steamArt,
  artForGame,
  resolveArtwork,
  STORE_ART_CONCURRENCY,
  STORE_ART_CACHE_SECONDS,
  STORE_ART_TIMEOUT_MS,
} from "./worker.js";

const ART = "https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/";
const ENV = {
  STEAM_WEB_API_KEY: "test-key",
  STEAM_ID: "76561198000000000",
};
const SITE_ORIGIN = "https://navarreval.com";
const WWW_ORIGIN = "https://www.navarreval.com";

function shelfRequest(path, init = {}) {
  const headers = new Headers(init.headers || {});
  if (!headers.has("Origin") && init.origin !== null) {
    headers.set("Origin", init.origin || SITE_ORIGIN);
  }
  return new Request("https://steam-shelves.example" + path, { ...init, headers });
}

const DRAGON = {
  appid: 1374490,
  name: "RuneScape: Dragonwilds",
  playtime_forever: 120,
  playtime_2weeks: 80,
};
const HALF_LIFE = { appid: 220, name: "Half-Life 2", playtime_forever: 600, playtime_2weeks: 5 };
const CRIMSON = { appid: 3321460, name: "Crimson Desert", playtime_forever: 90, playtime_2weeks: 40 };

const DRAGON_HEADER =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1374490/247639e2b2512f68a0f9b456145b1dd89020f5f4/header_alt_assets_5.jpg?t=1796724404";
const DRAGON_CAPSULE =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1374490/d370132572b4d4d88efc33f9def058912383bca4/capsule_231x87_alt_assets_5.jpg?t=1796724404";

function expectedArt(appid) {
  const base = ART + appid + "/";
  return {
    img: base + "header.jpg",
    img_fallbacks: [base + "capsule_231x87.jpg", base + "capsule_184x69.jpg"],
  };
}

function storePayload(appid, data, success = true) {
  return { [String(appid)]: { success, data: data || {} } };
}

function memoryCache() {
  const store = new Map();
  return {
    headers: [],
    async match(request) {
      const hit = store.get(request.url);
      return hit ? hit.clone() : undefined;
    },
    async put(request, response) {
      this.headers.push(response.headers.get("Cache-Control"));
      store.set(request.url, response.clone());
    },
  };
}

async function withFetch(handler, run) {
  const previousFetch = globalThis.fetch;
  const previousCaches = globalThis.caches;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const href = String(url);
    calls.push(href);
    return handler(href, init, calls);
  };
  try {
    return await run(calls);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousCaches === undefined) delete globalThis.caches;
    else globalThis.caches = previousCaches;
  }
}

async function shelf(query, handler) {
  return withFetch(handler, async (calls) => {
    const response = await worker.fetch(
      shelfRequest("/" + query),
      ENV
    );
    const body = await response.json();
    return { response, body, calls };
  });
}

describe("steam shelves", { concurrency: false }, () => {

test("steamArt points img at header.jpg and lists capsule fallbacks", () => {
  assert.deepEqual(steamArt(CRIMSON.appid), expectedArt(CRIMSON.appid));
  assert.deepEqual(steamArt(HALF_LIFE.appid), expectedArt(HALF_LIFE.appid));
  assert.deepEqual(artForGame(CRIMSON.appid, null), expectedArt(CRIMSON.appid));
});

test("a hashed store header_image is the shelf image", async () => {
  const recent = await shelf("?shelf=recent", async (href) => {
    if (href.includes("GetRecentlyPlayedGames")) {
      return Response.json({ response: { games: [DRAGON, HALF_LIFE] } });
    }
    assert.equal(href.includes("key="), false);
    assert.match(href, /filters=basic/);
    if (href.includes("appids=1374490")) {
      return Response.json(storePayload(DRAGON.appid, {
        header_image: DRAGON_HEADER,
        capsule_image: DRAGON_CAPSULE,
      }));
    }
    if (href.includes("appids=220")) {
      return Response.json(storePayload(HALF_LIFE.appid, {
        header_image: expectedArt(HALF_LIFE.appid).img,
      }));
    }
    throw new Error("unexpected url " + href);
  });

  assert.equal(recent.response.status, 200);
  assert.equal(recent.response.headers.get("Access-Control-Allow-Origin"), SITE_ORIGIN);
  assert.equal(recent.response.headers.get("Cache-Control"), "public, max-age=1800");
  assert.equal(recent.body.shelf, "recent");
  assert.ok(recent.body.games.length > 0);
  assert.equal(recent.body.count, recent.body.games.length);
  assert.ok(recent.calls.some((href) => href.includes("GetRecentlyPlayedGames") && href.includes("key=test-key")));
  assert.equal(recent.calls.filter((href) => href.includes("appdetails")).some((href) => href.includes("key=")), false);

  const dragon = recent.body.games.find((game) => game.appid === DRAGON.appid);
  const half = recent.body.games.find((game) => game.appid === HALF_LIFE.appid);
  assert.ok(dragon);
  assert.ok(half);
  assert.equal(dragon.name, DRAGON.name);
  assert.equal(dragon.playtime_forever, DRAGON.playtime_forever);
  assert.equal(dragon.playtime_2weeks, DRAGON.playtime_2weeks);
  assert.equal(dragon.img, DRAGON_HEADER);
  assert.equal(dragon.img_fallbacks[0], DRAGON_CAPSULE);
  const unhashed = expectedArt(DRAGON.appid);
  assert.ok(dragon.img_fallbacks.includes(unhashed.img_fallbacks[0]));
  assert.ok(dragon.img_fallbacks.includes(unhashed.img_fallbacks[1]));
  assert.ok(dragon.img_fallbacks.includes(unhashed.img));
  assert.equal(dragon.store, "https://store.steampowered.com/app/" + DRAGON.appid + "/");
  assert.equal(dragon.community, "https://steamcommunity.com/app/" + DRAGON.appid);
  assert.deepEqual(
    { img: half.img, img_fallbacks: half.img_fallbacks },
    expectedArt(HALF_LIFE.appid)
  );

  const most = await shelf("?shelf=most-played", async (href) => {
    if (href.includes("GetOwnedGames")) {
      return Response.json({ response: { games: [CRIMSON, HALF_LIFE] } });
    }
    const id = new URL(href).searchParams.get("appids");
    return Response.json(storePayload(id, {
      header_image: "https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/" + id + "/header.jpg",
    }));
  });
  assert.equal(most.response.status, 200);
  assert.equal(most.response.headers.get("Cache-Control"), "public, max-age=1800");
  assert.ok(most.body.games.length > 0);
  assert.equal(most.body.count, most.body.games.length);
  assert.equal(most.body.games[0].appid, HALF_LIFE.appid);
  assert.equal(most.body.games[0].img, expectedArt(HALF_LIFE.appid).img);
  const later = most.body.games.find((game) => game.appid === CRIMSON.appid);
  assert.ok(later);
  assert.ok(most.body.games[0].playtime_forever >= later.playtime_forever);
});

test("store lookup failure keeps the unhashed artwork and the shelf", async () => {
  async function failed(store) {
    const result = await shelf("?shelf=recent&count=5", async (href, init) => {
      if (href.includes("GetRecentlyPlayedGames")) {
        return Response.json({ response: { games: [DRAGON] } });
      }
      return store(href, init);
    });
    assert.equal(result.response.status, 200);
    assert.equal(result.response.headers.get("Cache-Control"), "public, max-age=1800");
    assert.ok(result.body.games.length > 0);
    assert.equal(result.body.count, result.body.games.length);
    assert.deepEqual(
      { img: result.body.games[0].img, img_fallbacks: result.body.games[0].img_fallbacks },
      expectedArt(DRAGON.appid)
    );
    return result;
  }

  await failed(() => new Response("nope", { status: 429 }));
  await failed(() => {
    throw new Error("network down");
  });
  await failed(() => Response.json(storePayload(DRAGON.appid, {}, false)));
  await failed(() => Response.json(null));

  const originalTimeout = AbortSignal.timeout;
  let seenTimeoutMs = 0;
  let sawAbortedSignal = false;
  AbortSignal.timeout = (ms) => {
    seenTimeoutMs = ms;
    const controller = new AbortController();
    controller.abort();
    return controller.signal;
  };
  try {
    await failed((href, init) => {
      sawAbortedSignal = !!(init && init.signal && init.signal.aborted);
      const error = new Error("aborted");
      error.name = "AbortError";
      throw error;
    });
  } finally {
    AbortSignal.timeout = originalTimeout;
  }
  assert.equal(seenTimeoutMs, STORE_ART_TIMEOUT_MS);
  assert.equal(sawAbortedSignal, true);

  const cache = memoryCache();
  globalThis.caches = { default: cache };
  try {
    await failed(() => new Response("rate limit", { status: 429 }));
    await failed(() => new Response("rate limit", { status: 429 }));
  } finally {
    delete globalThis.caches;
  }
  assert.equal(cache.headers.includes("public, max-age=" + STORE_ART_CACHE_SECONDS), false);
});

test("image hosts outside the site allow list are not used", async () => {
  const evilHeader = "https://evil.example/header.jpg";
  const evilCapsule = "https://shared.akamai.steamstatic.com.evil.example/capsule.jpg";
  const httpHeader = "http://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1374490/header.jpg";
  const result = await shelf("?shelf=recent", async (href) => {
    if (href.includes("GetRecentlyPlayedGames")) {
      return Response.json({ response: { games: [DRAGON, HALF_LIFE] } });
    }
    if (href.includes("appids=1374490")) {
      return Response.json(storePayload(DRAGON.appid, {
        header_image: evilHeader,
        capsule_image: evilCapsule,
      }));
    }
    return Response.json(storePayload(HALF_LIFE.appid, {
      header_image: httpHeader,
      capsule_image: "https://shared.steamstatic.com/store_item_assets/steam/apps/220/capsule_231x87.jpg",
    }));
  });

  const body = JSON.stringify(result.body);
  assert.equal(body.includes("evil.example"), false);
  assert.equal(body.includes("http://"), false);
  const dragon = result.body.games.find((game) => game.appid === DRAGON.appid);
  assert.deepEqual(
    { img: dragon.img, img_fallbacks: dragon.img_fallbacks },
    expectedArt(DRAGON.appid)
  );
  const half = result.body.games.find((game) => game.appid === HALF_LIFE.appid);
  assert.equal(half.img, expectedArt(HALF_LIFE.appid).img);
  assert.equal(
    half.img_fallbacks[0],
    "https://shared.steamstatic.com/store_item_assets/steam/apps/220/capsule_231x87.jpg"
  );
  assert.ok(half.img_fallbacks.includes(expectedArt(HALF_LIFE.appid).img_fallbacks[0]));
  assert.ok(half.img_fallbacks.includes(expectedArt(HALF_LIFE.appid).img_fallbacks[1]));
});

test("a cached store image is not requested again", async () => {
  const cache = memoryCache();
  globalThis.caches = { default: cache };
  const previous = globalThis.fetch;
  let storeCalls = 0;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href.includes("appdetails")) {
      storeCalls += 1;
      return Response.json(storePayload(DRAGON.appid, {
        header_image: DRAGON_HEADER,
        capsule_image: DRAGON_CAPSULE,
      }));
    }
    return Response.json({ response: { games: [DRAGON] } });
  };
  try {
    const first = await worker.fetch(shelfRequest("/?shelf=recent"), ENV);
    const firstBody = await first.json();
    assert.equal(firstBody.games[0].img, DRAGON_HEADER);
    assert.equal(storeCalls, 1);
    assert.ok(cache.headers.includes("public, max-age=" + STORE_ART_CACHE_SECONDS));
    assert.ok(cache.headers.includes("public, max-age=1800"));

    const second = await worker.fetch(shelfRequest("/?shelf=recent"), ENV);
    const secondBody = await second.json();
    assert.equal(secondBody.games[0].img, DRAGON_HEADER);
    assert.equal(storeCalls, 1);
    assert.ok(secondBody.games.length > 0);

    const third = await worker.fetch(shelfRequest("/?shelf=recent&count=5"), ENV);
    const thirdBody = await third.json();
    assert.equal(thirdBody.games[0].img, DRAGON_HEADER);
    assert.equal(storeCalls, 1);
    assert.ok(thirdBody.games.length > 0);
  } finally {
    globalThis.fetch = previous;
    delete globalThis.caches;
  }
});

test("store lookups run with bounded concurrency", async () => {
  const games = [];
  for (let i = 0; i < 8; i++) {
    games.push({ appid: 1000 + i, name: "Game " + i, playtime_forever: 10 + i, playtime_2weeks: 0 });
  }
  let active = 0;
  let max = 0;
  await shelf("?shelf=recent&count=20", async (href) => {
    if (href.includes("GetRecentlyPlayedGames")) {
      return Response.json({ response: { games } });
    }
    active += 1;
    max = Math.max(max, active);
    await new Promise((resolve) => setTimeout(resolve, 20));
    active -= 1;
    const id = new URL(href).searchParams.get("appids");
    return Response.json(storePayload(id, {
      header_image: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" + id + "/hash/header.jpg",
    }));
  });
  assert.ok(max > 1);
  assert.ok(max <= STORE_ART_CONCURRENCY);
});

test("shelf status codes stay the same when artwork is not involved", async () => {
  const options = await worker.fetch(
    shelfRequest("/", { method: "OPTIONS" }),
    ENV
  );
  assert.equal(options.status, 200);
  assert.equal(options.headers.get("Access-Control-Allow-Origin"), SITE_ORIGIN);
  assert.equal(options.headers.get("Access-Control-Allow-Methods"), "GET, OPTIONS");

  const missing = await worker.fetch(shelfRequest("/"), {});
  assert.equal(missing.status, 500);

  const unknown = await worker.fetch(shelfRequest("/?shelf=nope"), ENV);
  assert.equal(unknown.status, 400);

  const posted = await worker.fetch(
    shelfRequest("/", { method: "POST" }),
    ENV
  );
  assert.equal(posted.status, 405);

  const upstream = await shelf("?shelf=recent", async () => new Response("no", { status: 503 }));
  assert.equal(upstream.response.status, 502);
  assert.equal(upstream.response.headers.get("Cache-Control"), "no-store");
  assert.equal(upstream.calls.length, 1);
  assert.match(upstream.calls[0], /GetRecentlyPlayedGames/);
});

test("only the root path and GET or OPTIONS are served before Steam is called", async () => {
  await withFetch(async (href) => {
    throw new Error("upstream should not run for " + href);
  }, async (calls) => {
    const missingPath = await worker.fetch(shelfRequest("/shelves"), ENV);
    assert.equal(missingPath.status, 404);
    const nested = await worker.fetch(shelfRequest("/extra?shelf=recent"), ENV);
    assert.equal(nested.status, 404);
    const posted = await worker.fetch(shelfRequest("/?shelf=recent", { method: "POST" }), ENV);
    assert.equal(posted.status, 405);
    const headed = await worker.fetch(shelfRequest("/", { method: "HEAD" }), ENV);
    assert.equal(headed.status, 405);
    const optionsOffRoot = await worker.fetch(shelfRequest("/nope", { method: "OPTIONS" }), ENV);
    assert.equal(optionsOffRoot.status, 404);
    assert.equal(calls.length, 0);
  });
});

test("CORS is limited to the site origins and is applied after a cache hit", async () => {
  const cache = memoryCache();
  globalThis.caches = { default: cache };
  const previous = globalThis.fetch;
  let steamCalls = 0;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href.includes("GetRecentlyPlayedGames")) {
      steamCalls += 1;
      return Response.json({ response: { games: [DRAGON] } });
    }
    return Response.json(storePayload(DRAGON.appid, {
      header_image: DRAGON_HEADER,
      capsule_image: DRAGON_CAPSULE,
    }));
  };
  try {
    const apex = await worker.fetch(shelfRequest("/?shelf=recent&count=4"), ENV);
    assert.equal(apex.status, 200);
    assert.equal(apex.headers.get("Access-Control-Allow-Origin"), SITE_ORIGIN);
    assert.equal(apex.headers.get("Vary"), "Origin");
    const apexBody = await apex.json();
    assert.ok(apexBody.games.length > 0);

    const www = await worker.fetch(shelfRequest("/?shelf=recent&count=4&utm=1", { origin: WWW_ORIGIN }), ENV);
    assert.equal(www.status, 200);
    assert.equal(www.headers.get("Access-Control-Allow-Origin"), WWW_ORIGIN);
    const wwwBody = await www.json();
    assert.ok(wwwBody.games.length > 0);
    assert.equal(steamCalls, 1);

    const denied = await worker.fetch(shelfRequest("/?shelf=recent&count=4", { origin: "https://evil.example" }), ENV);
    assert.equal(denied.status, 200);
    assert.equal(denied.headers.get("Access-Control-Allow-Origin"), null);
    assert.equal(steamCalls, 1);

    const stored = [...cache.headers];
    assert.ok(stored.includes("public, max-age=1800"));
  } finally {
    globalThis.fetch = previous;
    delete globalThis.caches;
  }
});

test("errors and unknown shelves are not stored in the shelf cache", async () => {
  const cache = memoryCache();
  globalThis.caches = { default: cache };
  try {
    const unknown = await worker.fetch(shelfRequest("/?shelf=nope"), ENV);
    assert.equal(unknown.status, 400);
    const missing = await worker.fetch(shelfRequest("/"), {});
    assert.equal(missing.status, 500);
    await withFetch(async () => new Response("no", { status: 503 }), async () => {
      const upstream = await worker.fetch(shelfRequest("/?shelf=recent"), ENV);
      assert.equal(upstream.status, 502);
    });
    assert.equal(cache.headers.length, 0);
  } finally {
    delete globalThis.caches;
  }
});

test("resolveArtwork falls back per game when the cache cannot be read", async () => {
  globalThis.caches = {
    default: {
      async match() {
        throw new Error("cache unavailable");
      },
      async put() {
        throw new Error("cache unavailable");
      },
    },
  };
  const previous = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("store down");
  };
  try {
    const artwork = await resolveArtwork([DRAGON.appid]);
    assert.deepEqual(artwork.get(String(DRAGON.appid)), expectedArt(DRAGON.appid));
  } finally {
    globalThis.fetch = previous;
    delete globalThis.caches;
  }
});

});
