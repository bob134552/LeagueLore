# League Lore

Browse every League of Legends champion: lore, roles, stats, abilities, skins and tips, in 24 languages.

**Live site:** https://bob134552.github.io/LeagueLore/

![Responsive mockup](docs/responsive_mockup.jpg)

Originally built in 2020 as my Code Institute Milestone Project 2 (Interactive Frontend Development) with jQuery and Bootstrap 4. Rebuilt in 2026 with React and Vite.

## Features

- **Champion grid** with live search (by name or internal id, so `monkey` finds Wukong) and role filters.
- **Champion pages** with splash art, a skin switcher, lore, role, stat meters, passive and Q/W/E/R abilities, and ally and enemy tips.
- **Shareable links.** Each champion has its own URL, such as `#/champion/Aatrox`, and the browser back button works.
- **24 languages** from Riot's Data Dragon. Your choice is saved in `localStorage`.
- **Always current.** The site reads the latest patch from Data Dragon on load, so new champions appear without code changes.
- **Champion spotlight video** from the official League of Legends YouTube channel (video IDs are stored in `src/spotlights.json`, so no API key ships with the site).
- **Champion builds** per role: the most common items, boots, runes and summoner spells in EUW Master+ ranked games, refreshed daily from the Riot API. See [docs/champion-builds.md](docs/champion-builds.md).
- **Contact form** that sends ideas through EmailJS.

## What changed in the rebuild

| 2020 (v1) | 2026 (v2) |
|---|---|
| jQuery, Bootstrap 4, Font Awesome kit | React 19, Vite, plain CSS (no UI framework) |
| `innerHTML` string templates | React components; Riot markup is turned into plain text |
| Page reload to go back | Hash routing with shareable champion URLs |
| Pagination on small screens only | Responsive CSS grid with search and role filters |
| `http://` asset URLs | `https://` throughout |
| Vietnamese used `vn_VN` (broken) | `vi_VN` |
| YouTube API key in source, one search per page view | Video IDs built once into `src/spotlights.json`; no key in the site |
| No Riot disclaimer | Riot's required legal notice in the footer |

## Tech

- [React](https://react.dev/) and [Vite](https://vite.dev/)
- [Riot Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) for champion data and images
- [YouTube Data API v3](https://developers.google.com/youtube/v3) for spotlight videos
- [EmailJS](https://www.emailjs.com/) for the contact form
- GitHub Actions and GitHub Pages for deployment

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173/LeagueLore/
npm test         # unit tests for routing, search and text helpers
npm run e2e      # Playwright end-to-end tests (desktop and mobile Chrome)
npm run build    # production build in dist/
npm run spotlights  # refresh src/spotlights.json (needs YT_API_KEY in .env.local)
npm run builds      # refresh public/builds.json (needs Python and RIOT_API_KEY in .env.local)
```

Spotlight videos come from `src/spotlights.json`, which is committed. To refresh it (for example after a new champion), copy `.env.example` to `.env.local`, set `YT_API_KEY`, run `npm run spotlights` and commit the result. The key is only used by that script; restrict it in Google Cloud Console to the YouTube Data API. See [docs/youtube-spotlight.md](docs/youtube-spotlight.md).

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which runs the unit and Playwright tests, builds the site and publishes it to GitHub Pages.

One-time setup:

In **Settings → Pages**, set **Source** to **GitHub Actions**. For champion builds, add a `RIOT_API_KEY` secret (a Riot personal API key) and allow read and write in **Settings → Actions → General → Workflow permissions**; `.github/workflows/builds.yml` then refreshes `public/builds.json` daily.

## Design

The original wireframe is in [docs/LeagueLoreWF.pdf](docs/LeagueLoreWF.pdf). The rebuild keeps the original palette (dark background, gold `#fbbf01`, navy `#061c25`) and the Teko display font.

## Credits

- Champion data, images and splash art: Riot Games, via Data Dragon.
- Champion spotlight videos: League of Legends official YouTube channel.

League Lore isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
