export const DD = 'https://ddragon.leagueoflegends.com';

export const LANGUAGES = {
  en_GB: 'English (UK)',
  en_US: 'English (US)',
  ar_AE: 'Arabic',
  zh_CN: 'Chinese (China)',
  zh_MY: 'Chinese (Malaysia)',
  zh_TW: 'Chinese (Taiwan)',
  cs_CZ: 'Czech',
  fr_FR: 'French',
  de_DE: 'German',
  el_GR: 'Greek',
  hu_HU: 'Hungarian',
  id_ID: 'Indonesian',
  it_IT: 'Italian',
  ja_JP: 'Japanese',
  ko_KR: 'Korean',
  pl_PL: 'Polish',
  pt_BR: 'Portuguese (Brazil)',
  ro_RO: 'Romanian',
  ru_RU: 'Russian',
  es_ES: 'Spanish (Spain)',
  es_MX: 'Spanish (Mexico)',
  th_TH: 'Thai',
  tr_TR: 'Turkish',
  vi_VN: 'Vietnamese',
};

export const ROLES = ['Assassin', 'Fighter', 'Mage', 'Marksman', 'Support', 'Tank'];

// "#/champion/Aatrox/builds" -> { page: 'champion', id: 'Aatrox', tab: 'builds' }
export function parseRoute(hash) {
  const [, page = '', id = '', tab = ''] = hash.replace(/^#/, '').split('/');
  return { page, id: decodeURIComponent(id), tab };
}

export function filterChamps(champs, query, role) {
  const q = query.trim().toLowerCase();
  return champs.filter(
    (c) =>
      (!role || c.tags.includes(role)) &&
      (c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)),
  );
}

// Chromas are recolours listed with a parentSkin (which can be 0) and have no splash art of their own.
export const realSkins = (skins) => skins.filter((s) => !('parentSkin' in s));

// videos: newest first, as the channel's uploads playlist lists them, so a rework's spotlight wins.
export function matchSpotlights(videos, champs) {
  // Titles vary: "Ahri: Champion Spotlight", "Kai’Sa Champion Spotlight", "Quinn and Valor: Champion Spotlight".
  const clean = (text) => text.toLowerCase().replace(/’/g, "'");
  const spotlights = videos
    .map((v) => ({ id: v.id, title: clean(v.title.split('|')[0]) }))
    .filter((v) => v.title.includes('champion spotlight'));
  const map = {};
  for (const { id, name } of champs) {
    const prefix = clean(name);
    // The name must end at a word boundary, so "Vi" does not match "Viktor".
    const video = spotlights.find((v) => v.title.startsWith(prefix) && !/[a-z0-9]/.test(v.title[prefix.length] ?? ''));
    if (video) map[id] = video.id;
  }
  return map;
}

// Riot descriptions hold markup like <br> and <magicDamage>; render them as plain text.
export const plainText = (html = '') =>
  html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').trim();

const cache = new Map();
export function getJSON(url) {
  if (!cache.has(url)) {
    cache.set(
      url,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
          return r.json();
        })
        .catch((e) => {
          cache.delete(url);
          throw e;
        }),
    );
  }
  return cache.get(url);
}
