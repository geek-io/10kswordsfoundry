# 0.3.32 testing and validation

Scope: the rebuilt Compendium Browser ("The Black Market") for Rules 2.2 and 2.1.

## Tests

`node --test`: **612 pass / 0 fail**. Templates precompile and the package check passes. Tried in a private copy with Foundry 14.369's client code and all of the system's compendium data (736 entries in 2.2): shelves, search, every filter, order, arrow keys, double-click, the data a drag carries, Add to a character with its sheet open and closed, Copy to Items, Bring into the world, Roll; as GM and as player; dark and light; wide and narrow; 2.2 and 2.1. Rules 2.0.3 still opens its own browser. Not tried: dropping onto the canvas, reading real compendium databases over the network, or anything on the live server.

## Checklist for Foundry

1. Open the browser from the Compendium sidebar. Go through the shelves; click a few entries on each.
2. Search for a word from a rules text, such as "bleeding". Clear it with the button.
3. Filter Technicks by a Job colour and by Stars; choose a kind of weapon and order by price.
4. On a character's sheet press **Find** beside Technicks. Add one with **Add to**; check it is on the sheet once.
5. Tick "can have it now": only what the character can reach is left. Untick it and read what a dearer entry says is missing.
6. Drag an entry onto a sheet, and a World Being onto the map.
7. As the GM: bring a World Being into the world and roll on a table.
8. As a player: no World Beings and no Tables.
9. Dark and light mode, a narrow window, and a 2.1 world.
