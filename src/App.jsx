import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { DD, LANGUAGES, getJSON, parseRoute } from './lib.js';
import Home from './Home.jsx';
import Champion from './Champion.jsx';
import Contact from './Contact.jsx';
import logo from './assets/llogo.jpg';

const LANG_KEY = 'LEAGUE_LORE';

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || 'en_GB');
  const [patch, setPatch] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let last = parseRoute(location.hash);
    const onHash = () => {
      const next = parseRoute(location.hash);
      // Switching tabs on the same champion keeps the scroll position.
      const samePage = next.page === last.page && next.id === last.id;
      last = next;
      const update = () => {
        setRoute(next);
        if (!samePage) window.scrollTo(0, 0);
      };
      // Crossfade pages where the browser supports it; otherwise switch instantly.
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) update();
      else document.startViewTransition(() => flushSync(update));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    getJSON(`${DD}/api/versions.json`).then((v) => setPatch(v[0]), setError);
  }, []);

  useEffect(() => localStorage.setItem(LANG_KEY, lang), [lang]);

  let page;
  if (error) page = <p className="status">Could not reach Riot’s Data Dragon: {error.message}</p>;
  else if (!patch) page = <p className="status">Loading…</p>;
  else if (route.page === 'champion')
    page = <Champion key={`${route.id}-${lang}`} id={route.id} tab={route.tab} patch={patch} lang={lang} />;
  else if (route.page === 'contact') page = <Contact />;
  else page = <Home patch={patch} lang={lang} />;

  return (
    <>
      <header className="nav">
        <div className="container nav-inner">
          <a href="#/" className="brand">
            <img src={logo} alt="" width="36" height="36" />
            <span>League Lore</span>
          </a>
          <nav className="nav-links">
            <a href="#/" className="nav-home" aria-current={route.page === '' ? 'page' : undefined}>
              Champions
            </a>
            <a href="#/contact" aria-current={route.page === 'contact' ? 'page' : undefined}>
              Contact
            </a>
            <label>
              <span className="visually-hidden">Language</span>
              <select value={lang} onChange={(e) => setLang(e.target.value)}>
                {Object.entries(LANGUAGES).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </nav>
        </div>
      </header>
      <main>{page}</main>
      <footer>
        <div className="container footer-inner">
          <p className="footer-mark">League Lore</p>
          <nav className="footer-links" aria-label="Footer">
            <a href="#/">Champions</a>
            <a href="#/contact">Contact</a>
          </nav>
          <div className="footer-legal">
            {patch && <p>Data from Riot Data Dragon, patch {patch}.</p>}
            <p>
              League Lore isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or
              anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
              associated properties are trademarks or registered trademarks of Riot Games, Inc.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
