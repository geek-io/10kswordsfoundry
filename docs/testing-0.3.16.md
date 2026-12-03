# 0.3.16 testing and validation

Scope: three Rules 2.2 decisions (Juggled, Encumbered, Sidhi Realm limit). Scorch is unchanged.

## Tests

`node --test`: **396 pass / 0 fail**. Templates precompile with Handlebars.

## Checklist for Foundry

This list also covers 0.3.12 to 0.3.15, which have not been tried in Foundry yet.

### 0.3.16
1. 2.2 Cultivator, Combat tab: tick **Juggled**. The note cites 2.2 p.236. Press KILL THE BUDDHA: the dialog opens (no "Juggled" refusal) and has no "Target is Juggled (+2)" box.
2. Conditions list: there is no **Encumbered** box. Put gear over the Carry Limit: a Check shows "Over Carry Limit −2".
3. Technicks panel: no "Esoteric Techniques: n / 8" line. The Sidhi Realm select shows the Realm names only.
4. Burn Flame past 0 to get Scorch, then recover Flame: Scorch is paid off first, as before.

### 0.3.15 (page references)
5. Hover Beast Shrine: "(2.2 p.30)". Attachments hint: 2.2 p.298. Morale hint: 1 + Heart + Stillness.
6. Change God's Mind: tick "shaky" → +4 on the card (2.2 p.309).

### 0.3.14 (Food and Hygiene)
7. Eat a Full Meal (rice, Bulalo, Celery & Okra, Fried Anchovies): Well-Fed, +3 HP every Part, four buffs. Eat again: keep one buff, hours unchanged.
8. Got dirty → Change God's Mind shows −3; a Lye-Soap Brick → Musty; Wash & change → Clean.
9. Advance world time past the meal: it ends and the HP goes back.

### 0.3.13 (Shrine of the Black Bodhisattva)
10. "2.2 World Beings · Bestiary" has the Shrine folder (nine World Beings); "2.2 Market Goods" has its 24 treasures. Drag one World Being to a scene and open it.

### 0.3.12 (revised printing)
11. Combat tracker: first READY is 1d6. Act with a Roll → next READY = Tick + Speed; a Dash → + 3.
12. Flash: the first is free, the second burns 1 Flame; "Slept 8 hours" resets the count.
13. KILL THE BUDDHA: choose the Part (Head −3d); a win deals weapon damage +1 per Net Strike after the first; a winning Defender hits a random Part.
