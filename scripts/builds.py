"""Count the most popular builds per champion and role from recent high-elo ranked games.

Reads RIOT_API_KEY from the environment or .env.local and writes public/builds.json.
Usage: python scripts/builds.py [--players 300] [--max-matches 4000]
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "public" / "builds.json"
DD = "https://ddragon.leagueoflegends.com"
PLATFORM = "https://euw1.api.riotgames.com"
REGION = "https://europe.api.riotgames.com"
QUEUE_ID = 420
ROLES = ("TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY")
SUMMONERS_RIFT = "11"
COMPLETED_ITEM_GOLD = 2000
# Riot sits behind Cloudflare, which rejects the default Python-urllib User-Agent (error code 1010).
USER_AGENT = "python-builds-script/1.0"


def classify_items(item_data):
    """Split Data Dragon items into completed items and finished boots."""
    completed, boots = set(), set()
    for item_id, item in item_data.items():
        if item.get("into") or not item["gold"].get("purchasable") or not item.get("maps", {}).get(SUMMONERS_RIFT):
            continue
        tags = item.get("tags", [])
        if "Boots" in tags:
            boots.add(item_id)
        elif "Consumable" not in tags and "Trinket" not in tags and item["gold"]["total"] >= COMPLETED_ITEM_GOLD:
            completed.add(item_id)
    return completed, boots


def _top(counter, wins, limit, shape):
    return [{**shape(key), "games": games, "wins": wins[key]} for key, games in counter.most_common(limit)]


def aggregate(participants, item_data, champion_ids, min_games=20):
    """Group match participants by champion and role and count what they built."""
    completed, boots = classify_items(item_data)
    stats = defaultdict(lambda: {
        "games": 0, "wins": 0,
        "items": Counter(), "item_wins": Counter(),
        "boots": Counter(), "boot_wins": Counter(),
        "runes": Counter(), "rune_wins": Counter(),
        "rune_rows": defaultdict(lambda: [Counter(), Counter(), Counter()]),
        "rune_pairs": defaultdict(Counter),
        "spells": Counter(), "spell_wins": Counter(),
    })
    for player in participants:
        champion = champion_ids.get(player["championId"])
        role = player.get("teamPosition")
        if not champion or role not in ROLES:
            continue
        entry = stats[(champion, role)]
        won = int(bool(player["win"]))
        entry["games"] += 1
        entry["wins"] += won

        inventory = {player.get(f"item{slot}", 0) for slot in range(6)}
        for item_id in inventory:
            if str(item_id) in completed:
                entry["items"][item_id] += 1
                entry["item_wins"][item_id] += won
        boot = next((item_id for item_id in inventory if str(item_id) in boots), None)
        if boot:
            entry["boots"][boot] += 1
            entry["boot_wins"][boot] += won

        primary, secondary = player["perks"]["styles"][:2]
        keystone, *minors = (selection["perk"] for selection in primary["selections"])
        runes = (primary["style"], keystone, secondary["style"])
        entry["runes"][runes] += 1
        entry["rune_wins"][runes] += won
        for row, perk in zip(entry["rune_rows"][runes], minors):
            row[perk] += 1
        pair = tuple(sorted(selection["perk"] for selection in secondary["selections"]))
        entry["rune_pairs"][runes][pair] += 1

        spells = tuple(sorted((player["summoner1Id"], player["summoner2Id"])))
        entry["spells"][spells] += 1
        entry["spell_wins"][spells] += won

    def by_id(item_id):
        return {"id": item_id}

    def rune_page(entry):
        # The most common keystone and secondary tree, filled in with the most common
        # pick per row among those games, so votes are not split across full pages.
        (runes, games), = entry["runes"].most_common(1)
        primary, keystone, secondary = runes
        return {
            "primary": primary,
            "keystone": keystone,
            "primaryRunes": [row.most_common(1)[0][0] for row in entry["rune_rows"][runes] if row],
            "secondary": secondary,
            "secondaryRunes": list(entry["rune_pairs"][runes].most_common(1)[0][0]),
            "games": games,
            "wins": entry["rune_wins"][runes],
        }

    def by_spells(spells):
        return {"ids": list(spells)}

    result = defaultdict(dict)
    for (champion, role), entry in stats.items():
        if entry["games"] < min_games:
            continue
        top_boots = _top(entry["boots"], entry["boot_wins"], 1, by_id)
        result[champion][role] = {
            "games": entry["games"],
            "wins": entry["wins"],
            "items": _top(entry["items"], entry["item_wins"], 6, by_id),
            "boots": top_boots[0] if top_boots else None,
            "runes": rune_page(entry),
            "spells": _top(entry["spells"], entry["spell_wins"], 1, by_spells)[0],
        }
    return dict(result)


class RiotClient:
    """Minimal Riot API client that stays inside the personal key's rate limits."""

    LIMITS = ((20, 1.0), (100, 120.0))

    def __init__(self, api_key):
        self.api_key = api_key
        self.sent = deque()

    def _wait_for_slot(self):
        while True:
            now = time.monotonic()
            while self.sent and now - self.sent[0] > max(window for _, window in self.LIMITS):
                self.sent.popleft()
            waits = []
            for count, window in self.LIMITS:
                recent = [stamp for stamp in self.sent if now - stamp < window]
                if len(recent) >= count:
                    waits.append(window - (now - recent[-count]))
            if not waits:
                self.sent.append(now)
                return
            time.sleep(max(waits) + 0.05)

    def get(self, url):
        for attempt in range(4):
            self._wait_for_slot()
            request = urllib.request.Request(url, headers={"X-Riot-Token": self.api_key, "User-Agent": USER_AGENT})
            try:
                with urllib.request.urlopen(request, timeout=30) as response:
                    return json.load(response)
            except urllib.error.HTTPError as error:
                if error.code == 429:
                    time.sleep(int(error.headers.get("Retry-After", "10")))
                elif error.code >= 500 and attempt < 3:
                    time.sleep(2 ** attempt)
                elif error.code == 404:
                    return None
                else:
                    raise
        raise RuntimeError(f"Gave up on {url}")


def most_played_patch(game_versions):
    """Return the major.minor patch with the most matches, or None.

    Right after a patch ships most recent matches are still on the old one, so
    this keeps the previous patch until the new one has more games."""
    patches = Counter(".".join(version.split(".")[:2]) for version in game_versions)
    return patches.most_common(1)[0][0] if patches else None


def get_json(url):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def read_api_key():
    key = os.environ.get("RIOT_API_KEY")
    env_file = ROOT / ".env.local"
    if not key and env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            name, _, value = line.partition("=")
            if name.strip() == "RIOT_API_KEY":
                key = value.strip().strip("\"'")
    if not key:
        sys.exit("RIOT_API_KEY is not set. Add it to .env.local or the environment.")
    return key


def high_elo_puuids(client, limit):
    entries = []
    for tier in ("challengerleagues", "grandmasterleagues", "masterleagues"):
        league = client.get(f"{PLATFORM}/lol/league/v4/{tier}/by-queue/RANKED_SOLO_5x5")
        entries += sorted(league["entries"], key=lambda entry: entry["leaguePoints"], reverse=True)
        if len(entries) >= limit:
            break
    return [entry["puuid"] for entry in entries if entry.get("puuid")][:limit]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--players", type=int, default=300)
    parser.add_argument("--matches-per-player", type=int, default=20)
    parser.add_argument("--max-matches", type=int, default=4000)
    parser.add_argument("--min-games", type=int, default=20)
    args = parser.parse_args()

    client = RiotClient(read_api_key())
    version = get_json(f"{DD}/api/versions.json")[0]
    item_data = get_json(f"{DD}/cdn/{version}/data/en_US/item.json")["data"]
    champions = get_json(f"{DD}/cdn/{version}/data/en_US/champion.json")["data"].values()
    champion_ids = {int(champion["key"]): champion["id"] for champion in champions}

    two_weeks_ago = int(time.time()) - 14 * 24 * 3600
    match_ids = []
    seen = set()
    for puuid in high_elo_puuids(client, args.players):
        ids = client.get(
            f"{REGION}/lol/match/v5/matches/by-puuid/{puuid}/ids"
            f"?queue={QUEUE_ID}&type=ranked&startTime={two_weeks_ago}&count={args.matches_per_player}"
        ) or []
        for match_id in ids:
            if match_id not in seen:
                seen.add(match_id)
                match_ids.append(match_id)
        if len(match_ids) >= args.max_matches:
            break

    matches = []
    for number, match_id in enumerate(match_ids[: args.max_matches], 1):
        match = client.get(f"{REGION}/lol/match/v5/matches/{match_id}")
        if match:
            matches.append(match["info"])
        if number % 100 == 0:
            print(f"{number}/{min(len(match_ids), args.max_matches)} matches read", flush=True)

    patch = most_played_patch(info["gameVersion"] for info in matches)
    on_patch = [info for info in matches if info["gameVersion"].startswith(f"{patch}.")]
    used = len(on_patch)
    participants = [participant for info in on_patch for participant in info["participants"]]
    builds = aggregate(participants, item_data, champion_ids, min_games=args.min_games)
    if not builds:
        # Keep the last good file rather than publish an empty one.
        sys.exit(f"Only {used} matches on patch {patch}: no champion reached {args.min_games} games. builds.json not changed.")
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(json.dumps({
        "patch": patch,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "region": "EUW",
        "queue": "Ranked Solo/Duo, Master+",
        "games": used,
        "champions": dict(sorted(builds.items())),
    }, indent=1) + "\n", encoding="utf-8")
    roles = sum(len(by_role) for by_role in builds.values())
    print(f"Used {used} matches on patch {patch}. {len(builds)}/{len(champion_ids)} champions, {roles} roles.")


if __name__ == "__main__":
    main()
