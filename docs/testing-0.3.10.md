# 0.3.10 testing and validation

Scope: Rules 2.2 step 8, Gear (pp.312–343, Fuel p.201).

## Tests

`node --test`: **371 pass / 0 fail**.

- `items21-catalog.test.mjs`: pack labels; every market item cites a 2.2 page (201 or 320–341) and no note mentions a 2.1 page; counts (61 weapons, 26 armor, 21 consumables, 12 accessories, 11 ammunition, 60 goods); the six Fuels and their Temp Flame; the Chakra Pill's either / or; 36 Common Market Items covering every d66 number; the changed cards (Acupoint Needles, Venom Balaraw, Ritual Keris, Asura Stim, Genji Visor); the three 2.2 Armor Mod texts.
- `sects21-catalog.test.mjs`: all 31 Board Gear items priced at their tile's price with the 2.2 note; spot checks of Mods, grade, Soak, Morale and weight; the Dragonsteel Gauntlet, Helm and Plate as companions of the Greaves.
- `discovery21.test.mjs`: `bookPage21` reads a 2.2 source as printed; the missing-item wording; a Discovery character with the Dragonsteel License gets all four pieces.

## Not tested here

Nothing below has been run inside Foundry yet. The compendiums were rebuilt on the test server from the changed catalogs.

## Checklist for Foundry

1. Compendium sidebar: the packs read "2.2 Weapons", "2.2 Armor", "2.2 Consumables", "2.2 Accessories", "2.2 Ammunition", "2.2 Assets", "2.2 Market Goods", "2.2 Cultivator Discovery".
2. 2.2 Market Goods has a **Common Market Items** folder with 36 items; 2.2 Consumables has a **Fuel** folder with 6.
3. 2.2 Weapons: **Acupoint Needles** exists (200♄, 0.5 kg, FOCUS, RITUAL, CONCEALABLE); TMNI Venom Balaraw costs 120♄.
4. Drag **MAGI Cigarettes** (or any Fuel) to a character and press Use: Temp Flame goes up by 1 and one is consumed. With 3 Temp Flame already held, using another adds Scorch and asks for a Deviation Check.
5. Drag **ELIXIR Chakra Pill** and press Use: the dialog offers "Recover 1 burnt Flame" or "Gain 2 Temp Flame". Each does only its own thing.
6. A 2.1-style pill (ELIXIR Potion) still heals the chosen Part.
7. Open any consumable's item sheet: there is a **Gain Temp Flame** field beside Recover burnt Flame.
8. Armor piece with the BREAKAWAY, RETRIBUTIVE SCRIPT or MAGNETIC Mod: the Mod text is the 2.2 wording. Take damage that the Soak reduces on a RETRIBUTIVE SCRIPT piece: the damage card's reminder says once per Tick, melee, 1 Blast.
9. A Dracontine character: Take License on tile A3 (Interlocking Dragonsteel) with "Also buy" ticked. Four items arrive: Greaves, Gauntlet, Helm, Plate (Soak 2 each on their Parts); 2,000♄ is paid once.
10. 2.2 Job Gear: Asuri Kalikhadga shows GREAT and DOUBLEHAND, FEROCIOUS 2, 10 kg, 5,000♄; Ultramystic Revolt Suit covers Torso and Arms with Soak 1 and +1 Morale.
11. Cultivator Discovery, Supply step: the Page column shows 2.2 pages (320–341, 315–317 for Common Market Items, 201 for Fuel); Red Kalpa one-shot gear is still not offered.
12. Wukong License Board: tile C3 reads "Ruyi Jingu Bang".
13. Rules 2.0.3 world: item sheets and consumables behave as before (no Temp Flame field).
