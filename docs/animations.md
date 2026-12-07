# Animations

## Decisions

Proposed by the `find-animation-opportunities` skill (Emil Kowalski's approach: every motion needs a purpose and has to fit how often people see it). All values use the existing tokens in `src/tokens.css`: `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--dur-micro: 120ms`, `--dur-short: 220ms`, `--dur-long: 420ms`.

1. **Skin crossfade** (`Champion.jsx`, `.poster-fade`, `.poster-under`). Before, clicking a skin swapped the splash `src` and the art blanked and loaded in from the top. Now the previous splash stays as an `aria-hidden` layer underneath (`underSrc`) while the new one downloads, then the new one fades in over it (opacity, 420ms) and the old layer is removed on `transitionend`. The new image is keyed by its URL, so every skin gets its own fade.
2. **Poster entrance.** The first splash fades in the same way once loaded, and the champion name and title rise 8px into place (420ms, title 60ms later). Runs once per champion and language, because the page is keyed on both.
3. **Card press feedback.** `.card:active img` scales to 0.97 over 120ms.
4. **Contact status.** The sent/error message fades and rises 4px into place with `@starting-style` (220ms). The text sits in a `<span>` so it is a newly inserted element each time.
5. **Page crossfade** (`App.jsx`, `styles.css`). The `hashchange` handler wraps the route change in `document.startViewTransition(() => flushSync(update))`, so the browser crossfades the old and new page (220ms, `--ease-out`). The nav has `view-transition-name: site-nav`, so it is its own layer and does not fade with the page. Browsers without the View Transitions API, and visitors with reduced motion, get the instant switch. Language changes are not wrapped.

Reduced motion: `base.css` cuts every transition to 0.01ms. The splash fade is opacity only, so it opts out with the existing `keep-motion` class; the text rise and card scale still switch off.

## User feedback

- Approved all four suggestions and asked to look at a crossfade between pages.
- Approved the page crossfade plan: View Transitions API, opacity only, nav kept still, accepting that a first visit to a champion fades into "Loading…" before the poster entrance.
- Reported the splash being cut off at the sides between phone and laptop widths; the poster height is now capped at the art's ratio (`min(calc(96dvh - 64px), calc(100vw * 717 / 1215))`).

## Rejected alternatives

- **Staggered champion grid entrance.** The grid re-renders on every search keystroke and role filter, so it would replay constantly.
- **Animated stat meters, staggered ability list.** Content people read; motion distracts.
- **Animating nav/button hover further.** They already have a 220ms colour transition.
- **Page transition library (e.g. Motion `AnimatePresence`).** Adds a dependency for what the browser does natively.
- **Waiting for champion data before starting the page crossfade.** Avoids fading into "Loading…", but adds code and a delay after every click.

## What went wrong and how it was resolved

- **Shell quoting.** A first attempt to patch `Champion.jsx` through a shell one-liner lost the template literals (`${...}` was expanded by bash). It failed before writing anything; the edit was redone with the editor.
- **Mobile layering.** On narrow screens the splash is in normal flow, so a second `<img>` would have stacked below it. `.poster-under` is absolutely positioned over the top of the poster at that size.
- **Dev server port.** `npm run dev -- --strictPort` failed because a dev server was already running on 5173; the running one was used.
- **Splash cropped on tablets.** The poster was nearly a full screen tall and the splash used `object-fit: cover`, so at 768px only about half the art's width showed. Fixed by capping the poster height at the art's ratio; 98% shows now.
- **Checking the page crossfade in the browser pane.** Scripts run from the pane could not see the page's own `startViewTransition` call or its animations, so the crossfade looked like it never ran. Checked instead with a Playwright script against the dev server, which showed `::view-transition-old/new(root)` running for 220ms.

## Tests

`e2e/app.spec.js`: "skin switch crossfades" holds the next splash request back and checks that the previous splash stays underneath, that the new one only becomes visible once loaded, and that a single image remains afterwards. "page changes run as a view transition" counts `startViewTransition` calls on navigation and Back; "skip the view transition under reduced motion" checks it is not called. "splash is not cropped at the sides on tablet widths" checks at 768px. The card press and status motion are CSS-only and not tested.
