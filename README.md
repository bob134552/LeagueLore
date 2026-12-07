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
- **Champion spotlight video** from the official League of Legends YouTube channel (optional; needs an API key).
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
| YouTube API key in source | Key read from an env var at build time |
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
```

To show spotlight videos, copy `.env.example` to `.env.local` and set `VITE_YT_API_KEY`. The key ends up in the public JavaScript bundle, so restrict it in Google Cloud Console to HTTP referrers (`localhost:5173/*` and `bob134552.github.io/*`) and to the YouTube Data API only.

## Deployment

Pushing to `master` runs `.github/workflows/deploy.yml`, which runs the unit and Playwright tests, builds the site and publishes it to GitHub Pages.

One-time setup:

1. In **Settings → Pages**, set **Source** to **GitHub Actions**.
2. Optional: in **Settings → Secrets and variables → Actions**, add a `YT_API_KEY` secret for spotlight videos.

## Design

The original wireframe is in [docs/LeagueLoreWF.pdf](docs/LeagueLoreWF.pdf). The rebuild keeps the original palette (dark background, gold `#fbbf01`, navy `#061c25`) and the Teko display font.

## Credits

- Champion data, images and splash art: Riot Games, via Data Dragon.
- Champion spotlight videos: League of Legends official YouTube channel.

League Lore isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
