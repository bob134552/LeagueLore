# Champion builds

## What it does

Each champion page has two tabs, **Overview** (the existing lore, abilities, tips and spotlight) and **Builds** (`#/champion/<id>/builds`). The Builds tab shows, per role, the most common completed items, boots, full rune page, and summoner spell pair in recent EUW Master+ ranked solo/duo games, each with pick rate and win rate. Hovering, focusing or tapping an item or rune shows its description (and an item's cost).

## Decisions

- **Data source: Riot Match-V5, counted offline.** Riot has no "popular builds" endpoint, and Data Dragon's `recommended` field is empty. `scripts/builds.py` reads the EUW Challenger, Grandmaster and Master ladders (league-v4), takes the recent ranked solo/duo matches of those players (match-v5), keeps games on the current patch, and counts what each champion built per `teamPosition`.
- **Static JSON.** The script writes `public/builds.json`. The site fetches it only when the Builds tab opens, so the main bundle does not grow, and the Riot key never reaches the browser.
- **Python, standard library only.** User preference; no new npm or pip dependencies.
- **What counts as an item.** Completed items only: purchasable on Summoner's Rift, no further upgrade (`into` empty), at least 2,000 gold, and not boots, consumables or trinkets. Boots are counted separately. Each item counts once per game.
- **Minimum sample.** Roles with fewer than 20 games are dropped, so one-off picks do not show as a "build".
- **Rate limits.** A throttle keeps to the personal key limits (20 per second, 100 per 2 minutes) and honours `Retry-After` on 429. The default run (300 players, up to 4,000 matches) takes about 90 minutes.
- **Refresh.** `.github/workflows/builds.yml` runs daily at 04:00 UTC (and on demand), commits `public/builds.json` when it changed, then starts the deploy workflow, because a push made with `GITHUB_TOKEN` does not trigger other workflows. `npm run builds` does the same locally.
- **Tabs are links.** The URL drives the tab, like the rest of the hash routing, so a build page can be shared and Back works. Switching tabs on the same champion keeps the scroll position; other route changes still scroll to the top.
- **Full rune page.** The script picks the most common primary tree, keystone and secondary tree, then fills in the most common rune per primary row and the most common secondary pair among only those games. Counting exact full pages would split the votes across small variations and give low pick rates. The pick and win rate shown are for the keystone and tree combination. Stat shards are left out: Data Dragon has no localized names for them.
- **In-game rune layout.** Both trees are drawn from Data Dragon's `runesReforged.json`: every rune in each row, the picked ones lit with an accent ring and the rest dimmed and greyed. The secondary tree has no keystone row, as in game. Rune names are in the image `alt` text (picked ones end with "(picked)") and in the tooltip, since the grid shows icons only. The primary tree is found from the keystone, so no extra field is needed for it.
- **Older files still render.** `builds.json` from before the full rune page has only `keystone` and `secondary`; the grid then lights just the keystone until the next refresh.
- **Tooltips.** A `Tipped` element is focusable (`tabIndex=0`) and linked to its tooltip with `aria-describedby`; CSS shows it on `:hover` and `:focus`, so it works with a mouse, the keyboard and a tap. Descriptions go through the existing `plainText` helper, so Riot's markup is rendered as text, never as HTML.
- **Default role.** The role with the most games is selected first; chips switch roles.

## User feedback

- Chose a tab on the champion page over a separate page or a plain section.
- Asked for the rune page next to the item build, with stats on hover for items, then for runes too. A first version listed only the picked runes; the user wanted the full tree like the in-game page, including the runes not picked.
- Asked whether a Riot key is needed and which type. Since the site is a small portfolio project, a **Personal API key** was chosen; it does not expire, so the scheduled refresh can use it.

## Rejected alternatives

- **Scraping op.gg, u.gg or similar.** Against their terms, and fragile.
- **Data Dragon `recommended` item sets.** Empty for current champions.
- **Calling the Riot API from the browser.** Would expose the key in the public bundle and hit rate limits on every visit.
- **Exact full rune pages.** See above: too fragmented at this sample size.
- **Listing only the picked runes.** Built first; replaced by the in-game grid at the user's request.
- **Native `title` tooltips.** No styling, no keyboard or touch support.
- **Build order and skill order.** Needs the match timeline endpoint, one extra request per match; left out for now.
- **A separate Builds page with its own champion picker.** The champion page already has the context.

## What went wrong and how it was resolved

- **File encoding on Windows.** Python's `read_text()` defaults to cp1252 on Windows and failed to read `styles.css` (`UnicodeDecodeError ... byte 0x90`). Edits were redone with `encoding="utf-8"`, the edited files were checked to still be valid UTF-8, and `builds.py` reads and writes with an explicit encoding.
- **Role chips right-aligned.** The new chip group reused the `.roles` class from the home page, which is right-aligned. Scoped with `.builds-head .roles { justify-content: flex-start; }`.
- **First real run failed with `HTTP Error 403: Forbidden`.** Two causes. The response body was `error code: 1010`, which is Cloudflare rejecting Python's default `Python-urllib` User-Agent; every request now sends a generic `User-Agent`. And the key in `.env.local` was wrapped in quotes, which the script sent as part of the key; the script now strips surrounding quotes. A test run (`--players 20 --max-matches 200`) then read 200 patch 16.23 matches and kept 21 champion/role pairs over the 20-game minimum.
- **Tab switch jumped to the top.** Every hash change scrolled to the top, which is wrong for a tab switch. The hash handler now compares page and champion with the previous route.
- **First scheduled refresh published an empty file.** It ran on 9 December 2026, just after patch 16.24 shipped. It read 2,617 matches from the last 14 days, but only 32 were on 16.24, because the script kept only the newest Data Dragon patch. No champion reached 20 games, and the run still succeeded, so the live `builds.json` was replaced with 0 champions. Fix: the script now aggregates the patch with the most matches in the sample (`most_played_patch`), so it keeps the previous patch until the new one has more games. If no champion reaches the minimum, it exits with an error and leaves `builds.json` alone, which makes the workflow fail visibly. The 16.23 sample was restored from git. The workflow also runs `python -u`, because buffered output left the Actions log empty for the whole hour.

## Setup

1. Register a personal key at developer.riotgames.com (Register Product, Personal).
2. Add it to `.env.local` as `RIOT_API_KEY` for local runs, and as the `RIOT_API_KEY` repository secret.
3. In Settings, Actions, General, Workflow permissions, allow read and write, so the workflow can commit `public/builds.json`.
4. Run the workflow once by hand (Actions, Refresh champion builds, Run workflow). Until it has run, the Builds tab says builds are not available yet.

## Tests

- `scripts/test_builds.py`: item classification, counting per champion and role, spell pairs ignoring slot order, rune choice, minimum-games cut-off, six-item cap, picking the most-played patch, full rune page built from the top keystone and tree.
- `src/lib.test.js`: `parseRoute` with the `builds` segment.
- `e2e/app.spec.js`: tab opens with its own URL and `aria-current`, most-played role selected, role chips switch builds, item/rune/spell names render, Back returns to Overview, both rune trees with the picks lit and no keystone row in the secondary tree, keystone-only fallback for older data, tooltips on hover and focus, empty state for a champion without data, message when the file is missing. `builds.json` is stubbed so tests never depend on real data.
