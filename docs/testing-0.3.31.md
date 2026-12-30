# 0.3.31 testing and validation

Scope: Item sheets, chat cards and dialogs in the new look (Rules 2.2 and 2.1), and the corrected texts of 2.2 weapons.

## Tests

`node --test`: **605 pass / 0 fail**. Templates precompile and the package check passes. Tried in a private copy with Foundry 14.369's client code: twelve kinds of Item in dark and light, 2.2 and 2.1, on a character and view-only; typing, ticking, choosing, renaming, editing the text and adding an effect all saved, and focus and scroll stayed put. The Check, KILL THE BUDDHA, Find an Opening, XP, Craft and Apply damage dialogs, and the cards the rolls made. Not tried: the other dialogs one by one, or anything on the live server.

## Checklist for Foundry

1. Open a weapon, a Technick, a Magick, armor and a consumable from your sheet and from a compendium: figures and text under **Read**, values under **Details**.
2. Change a value, a Mod and the name; edit the text with the pencil. Close and open the Item: all kept.
3. Click the picture to choose another.
4. Roll a Check, Strike, Block or Dodge from the card, apply damage, cast a Magick: cards readable, buttons work.
5. Open Start Week, Craft, Cook, Change God's Mind and Take License: every field and both buttons are in view.
6. Look at a longgun in the 2.2 Weapons compendium: its text says 100 m.
7. Dark and light mode; as a player; in a 2.1 world.
