import unittest

from builds import aggregate, classify_items, most_played_patch

ITEM_DATA = {
    "1001": {"gold": {"total": 300, "purchasable": True}, "into": ["3006"], "tags": ["Boots"], "maps": {"11": True}},
    "3006": {"gold": {"total": 1100, "purchasable": True}, "tags": ["Boots"], "maps": {"11": True}},
    "3020": {"gold": {"total": 1100, "purchasable": True}, "tags": ["Boots"], "maps": {"11": True}},
    "1058": {"gold": {"total": 1200, "purchasable": True}, "into": ["3089"], "tags": ["SpellDamage"], "maps": {"11": True}},
    "3089": {"gold": {"total": 3600, "purchasable": True}, "tags": ["SpellDamage"], "maps": {"11": True}},
    "6655": {"gold": {"total": 2900, "purchasable": True}, "tags": ["SpellDamage"], "maps": {"11": True}},
    "3157": {"gold": {"total": 3250, "purchasable": True}, "tags": ["SpellDamage"], "maps": {"11": True}},
    "2003": {"gold": {"total": 50, "purchasable": True}, "tags": ["Consumable"], "maps": {"11": True}},
    "3340": {"gold": {"total": 0, "purchasable": True}, "tags": ["Trinket"], "maps": {"11": True}},
    "3040": {"gold": {"total": 3000, "purchasable": False}, "tags": ["Mana"], "maps": {"11": True}},
    "4005": {"gold": {"total": 2800, "purchasable": True}, "tags": ["Health"], "maps": {"11": False}},
}
CHAMPION_IDS = {103: "Ahri", 86: "Garen"}


def participant(
    champion_id,
    position,
    items,
    win=True,
    spells=(4, 14),
    keystone=8112,
    secondary=8300,
    minors=(8126, 8138, 8135),
    secondary_runes=(8345, 8347),
):
    slots = {f"item{slot}": item_id for slot, item_id in enumerate(list(items) + [0] * (7 - len(items)))}
    return {
        "championId": champion_id,
        "teamPosition": position,
        "win": win,
        "summoner1Id": spells[0],
        "summoner2Id": spells[1],
        "perks": {
            "styles": [
                {"style": 8100, "selections": [{"perk": perk} for perk in (keystone, *minors)]},
                {"style": secondary, "selections": [{"perk": perk} for perk in secondary_runes]},
            ]
        },
        **slots,
    }


class ClassifyItemsTest(unittest.TestCase):
    def test_completed_items_exclude_components_boots_consumables_and_other_maps(self):
        completed, boots = classify_items(ITEM_DATA)
        self.assertEqual(completed, {"3089", "6655", "3157"})
        self.assertEqual(boots, {"3006", "3020"})


class AggregateTest(unittest.TestCase):
    def setUp(self):
        self.ahri_mid = [participant(103, "MIDDLE", [3089, 6655, 3020, 2003, 3340, 1058], win=True) for _ in range(15)]
        self.ahri_mid += [participant(103, "MIDDLE", [3157, 6655, 3006], win=False, spells=(14, 4)) for _ in range(10)]

    def test_counts_games_wins_and_rates_per_champion_and_role(self):
        result = aggregate(self.ahri_mid, ITEM_DATA, CHAMPION_IDS, min_games=20)
        mid = result["Ahri"]["MIDDLE"]
        self.assertEqual((mid["games"], mid["wins"]), (25, 15))
        self.assertEqual(mid["items"][0], {"id": 6655, "games": 25, "wins": 15})
        self.assertEqual([item["id"] for item in mid["items"]], [6655, 3089, 3157])
        self.assertEqual(mid["boots"], {"id": 3020, "games": 15, "wins": 15})

    def test_spell_pairs_ignore_slot_order(self):
        mid = aggregate(self.ahri_mid, ITEM_DATA, CHAMPION_IDS, min_games=20)["Ahri"]["MIDDLE"]
        self.assertEqual(mid["spells"], {"ids": [4, 14], "games": 25, "wins": 15})

    def test_runes_take_the_most_common_keystone_and_secondary_tree(self):
        extra = [participant(103, "MIDDLE", [3089], keystone=8229, secondary=8200) for _ in range(5)]
        mid = aggregate(self.ahri_mid + extra, ITEM_DATA, CHAMPION_IDS, min_games=20)["Ahri"]["MIDDLE"]
        self.assertEqual(
            mid["runes"],
            {
                "primary": 8100,
                "keystone": 8112,
                "primaryRunes": [8126, 8138, 8135],
                "secondary": 8300,
                "secondaryRunes": [8345, 8347],
                "games": 25,
                "wins": 15,
            },
        )

    def test_rune_rows_count_only_games_with_the_top_keystone_and_tree(self):
        other_minors = [participant(103, "MIDDLE", [3089], minors=(8139, 8136, 8105)) for _ in range(8)]
        other_tree = [
            participant(103, "MIDDLE", [3089], keystone=8229, secondary=8200, minors=(8139, 8136, 8105))
            for _ in range(20)
        ]
        swapped = [participant(103, "MIDDLE", [3089], secondary_runes=(8347, 8345)) for _ in range(5)]
        players = self.ahri_mid + other_minors + other_tree + swapped
        runes = aggregate(players, ITEM_DATA, CHAMPION_IDS, min_games=20)["Ahri"]["MIDDLE"]["runes"]
        self.assertEqual(runes["keystone"], 8112)
        self.assertEqual(runes["primaryRunes"], [8126, 8138, 8135])
        self.assertEqual(runes["secondaryRunes"], [8345, 8347])

    def test_roles_below_the_minimum_and_unknown_positions_are_dropped(self):
        garen_top = [participant(86, "TOP", [3089]) for _ in range(5)]
        no_role = [participant(103, "", [3089]) for _ in range(30)]
        result = aggregate(self.ahri_mid + garen_top + no_role, ITEM_DATA, CHAMPION_IDS, min_games=20)
        self.assertEqual(list(result), ["Ahri"])
        self.assertEqual(list(result["Ahri"]), ["MIDDLE"])

    def test_keeps_at_most_six_items(self):
        many = {str(4000 + n): {"gold": {"total": 3000, "purchasable": True}, "tags": [], "maps": {"11": True}} for n in range(10)}
        players = [participant(103, "MIDDLE", [4000 + n, 4001 + n % 9, 4009]) for n in range(30)]
        mid = aggregate(players, {**ITEM_DATA, **many}, CHAMPION_IDS, min_games=20)["Ahri"]["MIDDLE"]
        self.assertEqual(len(mid["items"]), 6)


class MostPlayedPatchTest(unittest.TestCase):
    def test_keeps_previous_patch_until_new_one_has_more_games(self):
        versions = ["16.24.640.1", "16.23.636.7", "16.23.636.7", "16.24.640.1", "16.23.630.2"]
        self.assertEqual(most_played_patch(versions), "16.23")

    def test_switches_once_new_patch_leads(self):
        versions = ["16.24.640.1", "16.24.640.1", "16.23.636.7"]
        self.assertEqual(most_played_patch(versions), "16.24")

    def test_no_matches(self):
        self.assertIsNone(most_played_patch([]))


if __name__ == "__main__":
    unittest.main()
