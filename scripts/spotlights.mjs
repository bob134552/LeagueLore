// Rebuilds src/spotlights.json: champion id -> YouTube video id of its Champion Spotlight.
// Reads the channel's uploads playlist (1 quota unit per 50 videos) instead of one search per champion.
// Usage: set YT_API_KEY in .env.local, then `npm run spotlights`.
import { writeFile } from 'node:fs/promises';
import { DD, matchSpotlights } from '../src/lib.js';

const LOL_CHANNEL = 'UC2t5bjwHdUX4vM2g8TRDq5g';
const UPLOADS = `UU${LOL_CHANNEL.slice(2)}`;
const OUT = new URL('../src/spotlights.json', import.meta.url);

const key = process.env.YT_API_KEY;
if (!key) {
    console.error('YT_API_KEY is not set. Add it to .env.local.');
    process.exit(1);
}

async function getJSON(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${await response.text()}`);
    return response.json();
}

const [patch] = await getJSON(`${DD}/api/versions.json`);
const champs = Object.values((await getJSON(`${DD}/cdn/${patch}/data/en_US/champion.json`)).data);

const videos = [];
let pageToken = '';
do {
    const params = new URLSearchParams({ part: 'snippet', playlistId: UPLOADS, maxResults: '50', key });
    if (pageToken) params.set('pageToken', pageToken);
    const page = await getJSON(`https://www.googleapis.com/youtube/v3/playlistItems?${params}`);
    for (const item of page.items) videos.push({ id: item.snippet.resourceId.videoId, title: item.snippet.title });
    pageToken = page.nextPageToken;
} while (pageToken);

const spotlights = matchSpotlights(videos, champs);
const sorted = Object.fromEntries(Object.entries(spotlights).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(OUT, `${JSON.stringify(sorted, null, 2)}\n`);

const missing = champs.filter((c) => !spotlights[c.id]).map((c) => c.name);
console.log(`Scanned ${videos.length} videos. ${Object.keys(sorted).length}/${champs.length} champions have a spotlight.`);
if (missing.length) console.log(`No spotlight: ${missing.join(', ')}`);
