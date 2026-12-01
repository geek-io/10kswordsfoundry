# 0.3.13 testing and validation

Scope: Shrine of the Black Bodhisattva 2.2 (adventure): nine World Beings and 24 treasures added to the compendiums. No rules code changed.

## Tests

`node --test`: **385 pass / 0 fail**.

- `shrine22.test.mjs` (new): the nine World Beings, their folder, printed Part HP / Flame / Sidhi, Soak, weapons, matched and made-up Licenses; the 24 treasures, their folder, prices, Use settings, the Monkstaff and the Capital Armor Set; none of them is on the Discovery market.
- `bestiary21.test.mjs`, `items21-catalog.test.mjs`: the rulebook counts (67 World Beings, 60 Market Goods) are checked with the adventure entries set aside.

## Not tested here

Nothing below has been run inside Foundry yet. The compendiums were rebuilt on the test server.

## Checklist for Foundry

1. "2.2 World Beings · Bestiary" has two folders: Bestiary (67) and Shrine of the Black Bodhisattva (9).
2. Drag **Fray Xozanji** to a scene: Flame 4, Morale 10, Part HP 10; Magicks Scathe, Scour and Fulm cast from the sheet; the notes carry his Disposition, Attachments and the Rite.
3. **Capital Knight**: Soak 3 on the Torso and 2 elsewhere; Foldblade and Rectangle Shield readied; Coin Toss and Gild Slash listed.
4. **Twinlord Giant Demon**: Part HP 14; the Ultra Greatknife deals 9 cut.
5. **Armor Ghost**: Soak 3 on every Part.
6. **Wandering Dead**: Part HP 7; put one on a Gambit of 3, 7, 11, 15 (the list is in its notes).
7. "2.2 Market Goods" has a folder Shrine of the Black Bodhisattva with 24 entries.
8. Give **The Panacea** to a wounded Cultivator with burnt Flame and press Use: every Part is healed and the Flame comes back.
9. **Prime-Mend Bandage** asks for a Part and heals 1; **Adarna Potion** heals 2.
10. **Metorangya Monkstaff** on a sheet: a Bludgeon with HOLY, RITUAL and THUNDERING.
11. Cultivator Discovery market: none of the adventure's items are offered.
