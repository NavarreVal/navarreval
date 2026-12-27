# steam-shelves

Cloudflare Worker that feeds the Steam shelves on navarreval.com. The games page (`passion/video-games.html`) and the recently played line on the personal page both request it. This is a module worker: the deployed script is `worker.js`.

## Endpoints

`GET /` accepts:

- `shelf` — `recent` (default) or `most-played`
- `count` — an integer from 1 to 50 (default 20)

`recent` calls Steam `IPlayerService/GetRecentlyPlayedGames`. `most-played` calls `IPlayerService/GetOwnedGames` and returns the games with the highest `playtime_forever`.

Any other `shelf` returns HTTP 400 and `{ "error": "Unknown shelf" }`. Only `/` is served. `OPTIONS` is allowed for CORS. Any other path returns 404. Any other method returns 405. Those checks run before Steam or the store is called.

Successful responses are cached with `Cache-Control: public, max-age=1800`, including a Workers Cache API entry keyed only by the normalized `shelf` and `count`. Extra query parameters share that entry. CORS is applied per request after a cache hit. Upstream and worker failures use `Cache-Control: no-store` and are not stored.

Browser requests are allowed only from `https://navarreval.com` and `https://www.navarreval.com`.

## Artwork

Each game includes `appid`, `name`, `playtime_forever`, `playtime_2weeks`, `img`, `img_fallbacks`, `store`, and `community`.

`img` is the `header_image` from Steam's public store endpoint:

`https://store.steampowered.com/api/appdetails?appids=<appid>&filters=basic`

That URL is used only when it is HTTPS on a host the site already allows in `img-src`: `shared.cloudflare.steamstatic.com`, `shared.akamai.steamstatic.com`, or `shared.steamstatic.com`. Newer games keep header art under a hashed directory (`.../apps/<appid>/<hash>/header_....jpg`). The store link points at that file, so the shelf uses it as-is, including the query string.

`img_fallbacks` starts with `capsule_image` from the same response when that URL is on an allowed host. Then the unhashed capsules, and the unhashed header if it is not already `img`:

`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/<appid>/capsule_231x87.jpg`

`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/<appid>/capsule_184x69.jpg`

`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/<appid>/header.jpg`

The header is preferred over the capsule. If `header_image` is missing or not on an allowed host, `img` stays the unhashed `header.jpg`, and an allowed `capsule_image` is still listed first in `img_fallbacks`. If neither store URL can be used, or the lookup fails, times out, or is rate-limited, both fields stay on the unhashed header and the two unhashed capsules. The shelf response still succeeds. The store call does not send `STEAM_WEB_API_KEY`.

Lookups run four at a time. Successful results are stored together in one Workers Cache API entry for about a day (`Cache-Control: public, max-age=86400`), so a shelf spends two cache calls rather than one per game. Failures are not stored, and the next request can try them again. The Cache API keeps that entry in the data center that wrote it. The shelf response itself is still `Cache-Control: public, max-age=1800`.

The games page already uses `img` first and then `img_fallbacks`, so this does not require a change to that page.

Check the mapping with:

```sh
node --test workers/steam-shelves/worker.test.mjs
```

## Secrets

The Worker reads these bindings from the environment. Names only; do not commit values, and do not put them in `wrangler.toml`.

- `STEAM_WEB_API_KEY` — required. If it is missing, the Worker returns HTTP 500.
- `STEAM_ID` — optional. If it is unset, the Worker uses the profile id built into `worker.js`.

From this directory, Wrangler prompts for the value. `wrangler secret put` uploads a new Worker version and deploys it immediately:

```sh
npx wrangler secret put STEAM_WEB_API_KEY
npx wrangler secret put STEAM_ID
```

## Deploy

From this directory, with Wrangler authenticated to the account that owns the `steam-shelves` Worker.

Both Wrangler files keep the live compatibility date `2024-09-01` and set no compatibility flags.

Install the zone WAF rule before the custom hostname goes live. Append one Block custom rule. Do not replace existing rules:

```txt
(http.host eq "spotify-shelves.navarreval.com" or http.host eq "steam-shelves.navarreval.com") and (http.request.uri.path ne "/" or (http.request.method ne "GET" and http.request.method ne "OPTIONS"))
```

The first deploy uses the transitional config so `https://steam-shelves.navarreval.workers.dev` and preview URLs stay available while `https://steam-shelves.navarreval.com` comes up:

```sh
npx wrangler deploy --keep-vars --config wrangler.transitional.toml
```

`wrangler.transitional.toml` sets `workers_dev = true` and `preview_urls = true` on purpose. Adding the custom domain route without those flags would disable the workers.dev address on the next deploy.

After the custom domain responds and the site has switched to it, deploy the default config. That turns workers.dev and preview URLs off, and later default deploys keep them off:

```sh
npx wrangler deploy --keep-vars
```

Leave the account id out of both files. Wrangler uses the account you are logged in to. `--keep-vars` leaves dashboard variables in place. Secrets stay bound either way.

GitHub Actions runs `worker.test.mjs` on pull requests and on pushes to `main`. That workflow does not deploy this Worker. Cloudflare Pages publishes the static site; it does not publish this Worker. Deploy it by hand with the commands above.
