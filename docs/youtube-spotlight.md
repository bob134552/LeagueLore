# Champion spotlight videos

## Problem

The champion page called YouTube's `search.list` on every visit. A search costs 100 quota units and the default daily quota is 10,000, so the site could serve about 100 champion page views a day before the video silently disappeared. The API key also shipped in the public JavaScript bundle. Found by an Impeccable audit (P1).

## Decision

- `npm run spotlights` (`scripts/spotlights.mjs`) reads the League of Legends channel's uploads playlist with `playlistItems.list` (1 unit per 50 videos, roughly 60 units for the whole channel), matches titles to champions and writes `src/spotlights.json` (champion id to video id).
- `src/spotlights.json` is committed. The champion page imports it and embeds the video with no API call at runtime.
- Matching (`matchSpotlights` in `src/lib.js`): the part of the title before `|` must contain `Champion Spotlight` and start with the champion name, ending at a word boundary so `Vi` does not match `Viktor`. Curly apostrophes count as straight ones. This covers all three title styles on the channel: `Ahri: Champion Spotlight` (older uploads), `Kai’Sa Champion Spotlight` and `Quinn and Valor: Champion Spotlight`. The playlist lists newest uploads first, so a rework's spotlight wins over the original.
- Result: 160 of 173 champions. The other 13 (Alistar, Amumu, Annie, Dr. Mundo, Gragas, Janna, Kassadin, Malphite, Mordekaiser, Morgana, Nasus, Veigar, Zilean) have no Champion Spotlight upload on the channel.
- Lookup is by champion id, so the video shows in every language. The old search compared the localized name with English titles and hid the video outside English.
- The key now lives only in `.env.local` as `YT_API_KEY` and is read by the script. The deploy workflow needs no secrets.

## User feedback

- Chose to commit the JSON rather than generate it in CI.
- The first version matched only 48 champions. The user checked Ahri against the 2020 site, which showed `Ahri: Champion Spotlight`. The matcher missed the colon, curly apostrophes and "Quinn and Valor", and was widened to cover them.

## Rejected alternatives

- **Generate the JSON in CI on every deploy.** Stays current on its own, but keeps a repository secret and makes deploys fail when the YouTube API fails. Champions are added a few times a year, so a manual refresh is enough.
- **One `search.list` per champion at build time.** 173 champions x 100 units = 17,300 units, more than a day's quota.
- **Keep the runtime search with caching.** The cache only lasts one browser tab, and the key stays public.

## What went wrong and how it was resolved

- **Only 48 of 173 champions matched on the first run.** The matcher required `<name> Champion Spotlight`, but most older uploads are titled `<name>: Champion Spotlight`, some use a curly apostrophe (`Kai’Sa`), and Quinn's is `Quinn and Valor: Champion Spotlight`. Found by comparing Ahri with the 2020 site, which embedded `hlalkAUkwqE`. Fixed by matching the title before `|`, normalising apostrophes and requiring the name to end at a word boundary; test cases added for each style. Now 160 of 173.
- **The script was run from the wrong folder.** `npm run spotlights` in `Desktop/Projects` failed with `Missing script: "spotlights"`. It must run from the `LeagueLore` folder.
- **No key on the first run.** The script exited with `YT_API_KEY is not set`. Resolved by creating `.env.local` with `YT_API_KEY`. The 2020 key sits in `assets/js/champLore.js` (line 117, last present in commit `c1160cc`); it is public in git history and should be restricted or rotated.

## Known limits

A few older champions never got a spotlight on the channel; the section stays hidden for them. The script prints the champions it could not match.
