import { useEffect, useState } from 'react';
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
    const onHash = () => {
      setRoute(parseRoute(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    getJSON(`${DD}/api/versions.json`).then((v) => setPatch(v[0]), setError);
  }, []);

  useEffect(() => localStorage.setItem(LANG_KEY, lang), [lang]);

  let page;
  if (error) page = <p className="status">Could not reach Riot's Data Dragon: {error.message}</p>;
  else if (!patch) page = <p className="status">Loading…</p>;
  else if (route.page === 'champion')
    page = <Champion key={`${route.id}-${lang}`} id={route.id} patch={patch} lang={lang} />;
  else if (route.page === 'contact') page = <Contact />;
  else page = <Home patch={patch} lang={lang} />;

  return (
    <>
      <header className="nav">
        <a href="#/" className="brand">
          <img src={logo} alt="" width="40" height="40" />
          <span>League Lore</span>
        </a>
        <nav>
          <a href="#/">Champions</a>
          <a href="#/contact">Contact</a>
          <label className="lang">
            <span className="sr-only">Language</span>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              {Object.entries(LANGUAGES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </nav>
      </header>
      <main>{page}</main>
      <footer>
        {patch && <p>Data from Riot Data Dragon, patch {patch}.</p>}
        <p>
          League Lore isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone
          officially involved in producing or managing Riot Games properties. Riot Games, and all associated
          properties are trademarks or registered trademarks of Riot Games, Inc.
        </p>
      </footer>
    </>
  );
}
