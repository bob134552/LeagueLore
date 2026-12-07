import { useEffect, useState } from 'react';
import { DD, getJSON, plainText, realSkins } from './lib.js';
import spotlights from './spotlights.json';

const STATS = [
  ['attack', 'Attack'],
  ['defense', 'Defense'],
  ['magic', 'Magic'],
  ['difficulty', 'Difficulty'],
];
const KEYS = ['Q', 'W', 'E', 'R'];

export default function Champion({ id, patch, lang }) {
  const [champ, setChamp] = useState(null);
  const [error, setError] = useState(null);
  const [skin, setSkin] = useState(0);
  // The previous splash stays underneath until the new one has faded in.
  const [underSrc, setUnderSrc] = useState(null);

  useEffect(() => {
    getJSON(`${DD}/cdn/${patch}/data/${lang}/champion/${encodeURIComponent(id)}.json`).then(
      (d) => setChamp(d.data[id]),
      setError,
    );
  }, [id, patch, lang]);

  useEffect(() => {
    if (champ) document.title = `${champ.name} - League Lore`;
    return () => {
      document.title = 'League Lore';
    };
  }, [champ]);

  if (error) return <p className="status">Champion "{id}" not found. <a href="#/">Back to champions</a></p>;
  if (!champ) return <p className="status">Loading…</p>;

  const abilities = [
    { key: 'Passive', name: champ.passive.name, text: champ.passive.description, img: `passive/${champ.passive.image.full}` },
    ...champ.spells.map((s, i) => ({ key: KEYS[i], name: s.name, text: s.description, img: `spell/${s.image.full}` })),
  ];
  const skins = realSkins(champ.skins);
  const current = skins[skin];
  const splashSrc = `${DD}/cdn/img/champion/splash/${id}_${current.num}.jpg`;
  const showLoaded = (e) => e.currentTarget.classList.add('is-loaded');

  return (
    <article className="champion">
      <header className="poster">
        {underSrc && underSrc !== splashSrc && (
          <img className="poster-art poster-under" src={underSrc} alt="" width="1215" height="717" />
        )}
        <img
          key={splashSrc}
          className="poster-art poster-fade keep-motion"
          src={splashSrc}
          alt={`${champ.name} splash art`}
          width="1215"
          height="717"
          fetchPriority="high"
          onLoad={showLoaded}
          onError={showLoaded}
          onTransitionEnd={() => setUnderSrc(splashSrc)}
        />
        <div className="container">
          <a href="#/" className="back">All champions</a>
          <h1>{champ.name}</h1>
          <p className="lead">{champ.title}</p>
        </div>
      </header>

      {skins.length > 1 && (
        <div className="skins-band">
          <div className="container">
            <div className="skins" role="group" aria-label="Skins">
              {skins.map((s, i) => (
                <button key={s.num} type="button" className="chip" aria-pressed={skin === i} onClick={() => setSkin(i)}>
                  {s.num === 0 ? champ.name : s.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <section className="section">
        <div className="container lore">
          <div className="lore-text">
            <h2>Lore</h2>
            <p>{champ.lore}</p>
          </div>
          <aside className="facts">
            <div>
              <h3>Role</h3>
              <p>{champ.tags.join(', ')}</p>
            </div>
            <div>
              <h3>Stats</h3>
              <dl className="stats">
                {STATS.map(([k, label]) => (
                  <div key={k} className={`stat stat-${k}`}>
                    <dt>{label}</dt>
                    <dd>
                      <meter min="0" max="10" value={champ.info[k]} />
                      <span>{champ.info[k]}/10</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container abilities-wrap">
          <h2>Abilities</h2>
          <ul className="abilities">
            {abilities.map((a) => (
              <li key={a.key}>
                <img src={`${DD}/cdn/${patch}/img/${a.img}`} alt="" width="64" height="64" />
                <div>
                  <h3>
                    <span className="key">{a.key}</span> {a.name}
                  </h3>
                  <p>{plainText(a.text)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {(champ.allytips.length > 0 || champ.enemytips.length > 0) && (
        <section className="section">
          <div className="container tips">
            {champ.allytips.length > 0 && (
              <div>
                <h2>Playing as {champ.name}</h2>
                <ul>{champ.allytips.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}
            {champ.enemytips.length > 0 && (
              <div>
                <h2>Playing against {champ.name}</h2>
                <ul>{champ.enemytips.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}
          </div>
        </section>
      )}

      {spotlights[id] && <Spotlight name={champ.name} video={spotlights[id]} />}
    </article>
  );
}

function Spotlight({ name, video }) {
  return (
    <section className="section">
      <div className="container">
        <h2>{name} Champion Spotlight</h2>
        <div className="video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video}`}
            title={`${name} Champion Spotlight`}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}
