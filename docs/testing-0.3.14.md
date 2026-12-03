# 0.3.14 testing and validation

Scope: Rules 2.2 Food and Eating (p.256), the Meal Buff tables (pp.256–257), Cooking (p.258), skipped Basket food (pp.219, 246), Hygiene (p.260).

## Tests

`node --test`: **396 pass / 0 fail**.

- `survival22.test.mjs` (new): the 24 ingredients; Fed / Well-Fed; cooked meals; hours; a second meal (no extension, upgrade, one buff); expiry; Part HP and Marrow-Thick; every Check-level Meal Buff; Early Shift; Hauler's Back; Hungry; a ruined meal; Hygiene tiers with worn gear, the Zip-Hoodie and Fresh Palate; portions and spoiled food; item data; the catalogs. A stand-in run of Eat, Cook, a spent buff and a hygiene item.
- `items21-catalog.test.mjs`: the Market Goods count sets the new folder aside.

## Not tested here

Nothing below has been run inside Foundry yet. Handlebars templates were precompiled on the server. The compendiums were rebuilt on the test server.

## Checklist for Foundry

1. Open a 2.2 Cultivator: Overview has **Food & Hygiene** (Not fed, Hygiene Clean).
2. Press **Eat**. Tick nothing from the pack; on the spot pick Red or Black Mountain Rice, Bulalo, Celery & Okra and Fried Anchovies; Barrier on the Torso. Result: Well-Fed for 2 × (1 + PHYS) hours; every Part +3 HP; Torso and Head +4; Torso Barrier 2; +1 Morale (if below maximum); four buffs listed.
3. **Eat** again with Garlic Fried Rice and Sardines: you are asked to keep one; the hours do not change.
4. Roll a Mind + Stillness Check from the Cultivations: Clear Mind +1 shows on the card.
5. Advance world time past the meal's hours (GM): the meal ends by itself and the HP goes back. Or press **End meal**.
6. Drag four ingredients (one of each kind) from "2.2 Market Goods" → Food & Cooking onto the sheet and press **Cook**: a Cooked Meal item appears with its servings; eating it gives Well-Fed and all four buffs.
7. Cook with harsh conditions until it fails: a Ruined Meal appears; eating it sets "Ruined meal" (−1d) until a proper meal.
8. Tick **Hungry**: Physique Checks show −1; the Body panel's healing days double; two proper meals clear it.
9. Coconut Rice eaten: a Physique Check offers Full Belly (+1), three times.
10. Garlic Fried Rice eaten, then roll initiative: the formula is max(1d6 − 1, 1).
11. **Hygiene:** press **Got dirty** (Dirty, −3d). Change God's Mind shows "Hygiene: Dirty −3". Use a Lye-Soap Brick: Musty. Tick Covered: still Musty (the hoodie only helps from Dirty). **Wash & change**: Clean.
12. A generic Check on FAC starts with "Social Check" ticked; untick it and the Hygiene dice go.
13. Equip the Immanent White Robes: Clothing shows "(worn gear)".
14. Eat Spiced Vinegar, Kinilaw, Salted Duck Egg and Puto in a Well-Fed meal: each has a **Use** button and is marked used afterwards.
15. **Forage**: on a success, pick or roll an ingredient; it lands in the inventory.
16. Cultivator Discovery market: ingredients are for sale with their page; the three rules references are not.
17. Rules 2.0.3 world: the 2.0.3 sheet is unchanged.
