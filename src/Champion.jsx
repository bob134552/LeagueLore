import { useEffect, useId, useState } from 'react';
import { DD, getJSON, plainText, realSkins } from './lib.js';
import spotlights from './spotlights.json';

const STATS = [
  ['attack', 'Attack'],
  ['defense', 'Defense'],
  ['magic', 'Magic'],
  ['difficulty', 'Difficulty'],
];
const KEYS = ['Q', 'W', 'E', 'R'];
const ROLE_LABELS = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'Bot', UTILITY: 'Support' };
const percent = (part, whole) => `${Math.round((part / whole) * 100)}%`;

export default function Champion({ id, patch, lang, tab }) {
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

      <nav className="container tabs" aria-label="Champion sections">
        <a href={`#/champion/${id}`} aria-current={tab !== 'builds' ? 'page' : undefined}>Overview</a>
        <a href={`#/champion/${id}/builds`} aria-current={tab === 'builds' ? 'page' : undefined}>Builds</a>
      </nav>

      {tab === 'builds' ? (
        <Builds id={id} name={champ.name} patch={patch} lang={lang} />
      ) : (
        <>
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
        </>
      )}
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

const runeIcon = (path) => `${DD}/cdn/img/${path}`;

// One rune tree laid out like the in-game page: every rune in each row, with the picked ones lit.
function RuneTree({ tree, rows, picked }) {
  return (
    <div className="rune-tree">
      <p className="rune-tree-name">
        <img src={runeIcon(tree.icon)} alt="" width="24" height="24" />
        {tree.name}
      </p>
      {rows.map((slot) => (
        <ul key={slot.runes[0].id} className={slot === tree.slots[0] ? 'rune-row keystones' : 'rune-row'}>
          {slot.runes.map((rune) => {
            const isPicked = picked.has(rune.id);
            const tip = (
              <>
                <strong>{rune.name}</strong>
                {'\n'}
                {plainText(rune.shortDesc)}
              </>
            );
            return (
              <Tipped key={rune.id} tip={tip} className={isPicked ? 'is-picked' : undefined}>
                <img src={runeIcon(rune.icon)} alt={isPicked ? `${rune.name} (picked)` : rune.name} width="44" height="44" />
              </Tipped>
            );
          })}
        </ul>
      ))}
    </div>
  );
}

// A focusable element that shows `tip` on hover, keyboard focus or tap.
function Tipped({ as: Tag = 'li', tip, className = '', children }) {
  const tipId = useId();
  if (!tip) return <Tag className={className}>{children}</Tag>;
  return (
    <Tag className={`${className} has-tip`.trim()} tabIndex={0} aria-describedby={tipId}>
      {children}
      <span role="tooltip" id={tipId} className="tip">
        {tip}
      </span>
    </Tag>
  );
}

function Builds({ id, name, patch, lang }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [role, setRole] = useState(null);

  useEffect(() => {
    Promise.all([
      getJSON(`${import.meta.env.BASE_URL}builds.json`),
      getJSON(`${DD}/cdn/${patch}/data/${lang}/item.json`),
      getJSON(`${DD}/cdn/${patch}/data/${lang}/runesReforged.json`),
      getJSON(`${DD}/cdn/${patch}/data/${lang}/summoner.json`),
    ]).then(([builds, items, runeTrees, spells]) => {
      const spellsByKey = Object.fromEntries(Object.values(spells.data).map((s) => [s.key, s]));
      setData({ builds, items: items.data, trees: runeTrees, spells: spellsByKey });
    }, setError);
  }, [patch, lang]);

  if (error) return <p className="status">Builds are not available yet.</p>;
  if (!data) return <p className="status">Loading builds…</p>;

  const byRole = data.builds.champions[id];
  if (!byRole) {
    return <p className="status">Not enough Master+ games for {name} on patch {data.builds.patch} yet.</p>;
  }
  const roles = Object.keys(ROLE_LABELS).filter((r) => byRole[r]);
  const mostPlayed = roles.reduce((a, b) => (byRole[b].games > byRole[a].games ? b : a));
  const shown = role && byRole[role] ? role : mostPlayed;
  const build = byRole[shown];
  const itemName = (itemId) => data.items[itemId]?.name ?? `Item ${itemId}`;
  const itemIcon = (itemId) => `${DD}/cdn/${patch}/img/item/${itemId}.png`;
  const itemTip = (itemId) => {
    const item = data.items[itemId];
    return item && `${item.gold.total} gold\n\n${plainText(item.description)}`;
  };
  const { runes } = build;
  // Files from before the full rune page was stored have only the keystone and secondary tree.
  const picked = new Set([runes.keystone, ...(runes.primaryRunes ?? []), ...(runes.secondaryRunes ?? [])]);
  const primaryTree = data.trees.find((tree) => tree.slots[0].runes.some((rune) => rune.id === runes.keystone));
  const secondaryTree = data.trees.find((tree) => tree.id === runes.secondary);
  const rates = (pick) => `${percent(pick.games, build.games)} pick · ${percent(pick.wins, pick.games)} win`;

  return (
    <section className="section">
      <div className="container builds">
        <div className="builds-head">
          <h2>Builds</h2>
          <p className="builds-meta">
            {build.games} games · {percent(build.wins, build.games)} win rate · Patch {data.builds.patch},{' '}
            {data.builds.region} {data.builds.queue}
          </p>
          <div className="roles" role="group" aria-label="Roles">
            {roles.map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={r === shown} onClick={() => setRole(r)}>
                {ROLE_LABELS[r]}
              </button>
            ))}
          </div>
        </div>

        <div className="builds-main">
          <h3>Core items</h3>
          <ul className="build-items">
            {build.items.map((item) => (
              <Tipped key={item.id} tip={itemTip(item.id)}>
                <img src={itemIcon(item.id)} alt="" width="48" height="48" />
                <div>
                  <p className="build-name">{itemName(item.id)}</p>
                  <p className="build-rate">{rates(item)}</p>
                </div>
              </Tipped>
            ))}
          </ul>
        </div>

        <div className="build-runes">
          <h3>Runes</h3>
          <p className="build-rate">{rates(runes)}</p>
          <div className="rune-trees">
            {primaryTree && <RuneTree tree={primaryTree} rows={primaryTree.slots} picked={picked} />}
            {secondaryTree && <RuneTree tree={secondaryTree} rows={secondaryTree.slots.slice(1)} picked={picked} />}
          </div>
        </div>

        <aside className="facts">
          {build.boots && (
            <div>
              <h3>Boots</h3>
              <Tipped as="p" className="pick" tip={itemTip(build.boots.id)}>
                <img src={itemIcon(build.boots.id)} alt="" width="32" height="32" />
                {itemName(build.boots.id)}
              </Tipped>
              <p className="build-rate">{rates(build.boots)}</p>
            </div>
          )}
          <div>
            <h3>Summoner spells</h3>
            {build.spells.ids.map((spellId) => (
              <p key={spellId} className="pick">
                <img src={`${DD}/cdn/${patch}/img/spell/${data.spells[spellId]?.image.full}`} alt="" width="32" height="32" />
                {data.spells[spellId]?.name}
              </p>
            ))}
            <p className="build-rate">{rates(build.spells)}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
