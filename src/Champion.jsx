import { useEffect, useState } from 'react';
import { DD, getJSON, plainText } from './lib.js';

const STATS = [
  ['attack', 'Attack'],
  ['defense', 'Defense'],
  ['magic', 'Magic'],
  ['difficulty', 'Difficulty'],
];
const KEYS = ['Q', 'W', 'E', 'R'];
const YT_KEY = import.meta.env.VITE_YT_API_KEY;
const LOL_CHANNEL = 'UC2t5bjwHdUX4vM2g8TRDq5g';

export default function Champion({ id, patch, lang }) {
  const [champ, setChamp] = useState(null);
  const [error, setError] = useState(null);
  const [skin, setSkin] = useState(0);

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
  const current = champ.skins[skin];

  return (
    <article className="container champion">
      <a href="#/" className="back">← All champions</a>

      <figure className="splash">
        <img
          src={`${DD}/cdn/img/champion/splash/${id}_${current.num}.jpg`}
          alt={`${champ.name} splash art`}
          width="1215"
          height="717"
          fetchPriority="high"
        />
        <figcaption>
          <h1>{champ.name}</h1>
          <p className="title">{champ.title}</p>
        </figcaption>
      </figure>

      {champ.skins.length > 1 && (
        <div className="skins" role="group" aria-label="Skins">
          {champ.skins.map((s, i) => (
            <button key={s.num} type="button" aria-pressed={skin === i} onClick={() => setSkin(i)}>
              {s.num === 0 ? champ.name : s.name}
            </button>
          ))}
        </div>
      )}

      <div className="columns">
        <section>
          <h2>Lore</h2>
          <p>{champ.lore}</p>
        </section>

        <aside>
          <h2>Role</h2>
          <p>{champ.tags.join(', ')}</p>
          <h2>Stats</h2>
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
        </aside>
      </div>

      <section>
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
      </section>

      {(champ.allytips.length > 0 || champ.enemytips.length > 0) && (
        <div className="columns tips">
          {champ.allytips.length > 0 && (
            <section>
              <h2>Playing as {champ.name}</h2>
              <ul>{champ.allytips.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}
          {champ.enemytips.length > 0 && (
            <section>
              <h2>Playing against {champ.name}</h2>
              <ul>{champ.enemytips.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}
        </div>
      )}

      {YT_KEY && <Spotlight name={champ.name} />}
    </article>
  );
}

function Spotlight({ name }) {
  const [video, setVideo] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams({
      part: 'snippet',
      maxResults: '1',
      channelId: LOL_CHANNEL,
      q: `${name} champion spotlight`,
      key: YT_KEY,
    });
    getJSON(`https://www.googleapis.com/youtube/v3/search?${params}`).then(
      (d) => {
        const item = d.items?.[0];
        // Only show it if YouTube returned this champion's video, not a near match.
        if (item?.snippet.title.includes(name)) setVideo(item.id.videoId);
      },
      () => {}, // Quota or key errors just hide the video.
    );
  }, [name]);

  if (!video) return null;
  return (
    <section>
      <h2>{name} Champion Spotlight</h2>
      <div className="video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video}`}
          title={`${name} Champion Spotlight`}
          allow="encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    </section>
  );
}
