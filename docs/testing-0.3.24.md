# 0.3.24 testing and validation

Scope: the Intercessor chapter tables as Rollable Tables, the Instant Basic World Being Template as Actors, and the Esoteric Cultivation name bug.

## Tests

`node --test`: **426 pass / 0 fail** (`tables22.test.mjs` new: the 14 tables, their dice and ranges; the two Template Actors against the printed figures; raising an Esoteric Cultivation keeps every name). Templates precompile with Handlebars. Packs `tables-21`, `bestiary-21` and `worldbeings-21` rebuilt and read back through the Foundry server's own reader.

## Checklist for Foundry

1. Compendium sidebar: **2.2 Intercessor Tables** is there, with the folders *The Akashic World Fabricator* (6 tables) and *Random Encounters* (8 tables).
2. Open **Locale (d66)** and roll: the roll reads `1d6*10+1d6` and lands on one of the 36 results (11–66). Roll **Dominant Contradiction (2d6)** and **Reward (d6)** as well.
3. Import a table into the world and roll it from the Rollable Tables tab.
4. **2.2 World Beings · Bestiary → Templates**: drag *Instant Basic World Being (Sidhi 0)* into the world. Parts HP 7, Flame 1, Morale 4, Move 2; a Check with any Core and Cultivation rolls 4d. The Sidhi 1 one shows HP 9, Flame 2, Morale 6, Move 3 and rolls 6d.
5. Drag a Basic Job's Barang and Yantra onto the Template: it takes them like any character.
6. **2.2 World Beings** (Items) shows only *Gambits* and *Running Larger Fights*.
7. On a character with two named Esoteric Cultivations and enough XP, press the XP button on one: its rating goes up, XP goes down, and **both names stay**.
