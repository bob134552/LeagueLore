import { useEffect, useMemo, useState } from 'react';
import { DD, ROLES, filterChamps, getJSON } from './lib.js';

export default function Home({ patch, lang }) {
  const [champs, setChamps] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');

  useEffect(() => {
    getJSON(`${DD}/cdn/${patch}/data/${lang}/champion.json`).then(
      (d) => setChamps(Object.values(d.data).sort((a, b) => a.name.localeCompare(b.name, lang.replace('_', '-')))),
      setError,
    );
  }, [patch, lang]);

  const shown = useMemo(() => (champs ? filterChamps(champs, query, role) : []), [champs, query, role]);

  return (
    <>
      <section className="banner">
        <div className="container">
          <h1>League Lore</h1>
          <p className="lead">Find out all about your favourite champions!</p>
          <label className="search">
            <span className="visually-hidden">Search champions</span>
            <input
              type="search"
              placeholder="Search champions"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </label>
        </div>
      </section>

      <section className="roster" aria-labelledby="roster-title">
        <div className="container">
          <div className="roster-head">
            <div>
              <h2 id="roster-title">Champions</h2>
              {champs && (
                <p>
                  {shown.length === champs.length ? champs.length : `${shown.length} of ${champs.length}`} champions
                </p>
              )}
            </div>
            <div className="roles" role="group" aria-label="Filter by role">
              {['', ...ROLES].map((r) => (
                <button
                  key={r || 'all'}
                  type="button"
                  className="chip"
                  aria-pressed={role === r}
                  onClick={() => setRole(r)}
                >
                  {r || 'All'}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="status">Could not load champions: {error.message}</p>}
          {!champs && !error && <p className="status">Loading champions…</p>}
          {champs && shown.length === 0 && <p className="status">No champions match "{query}".</p>}

          <ul className="grid">
            {shown.map((c) => (
              <li key={c.id}>
                <a href={`#/champion/${c.id}`} className="card">
                  <img
                    src={`${DD}/cdn/${patch}/img/champion/${c.image.full}`}
                    alt=""
                    width="120"
                    height="120"
                    loading="lazy"
                  />
                  <span>{c.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
