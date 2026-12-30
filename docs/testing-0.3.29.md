# 0.3.29 testing and validation

Scope: the new character and World Being sheet for Rules 2.2 and 2.1, and the Carry refusal fix.

## Tests

`node --test`: **596 pass / 0 fail** (`ink-view.test.mjs` is new). Templates precompile and the package check passes.

The sheet was also opened in a private copy that runs Foundry 14.369's own client code against a stand-in server: every tab, dark and light, wide and 520 px narrow, Rules 2.2 and 2.1, as GM and as a player who may only look, with a full character, an empty one and World Beings. No console errors, no control without a tooltip, no text under 4.5:1 contrast, no sideways scrolling. Editing keeps focus, scroll position and unfolded text. The 2.0.3 sheet is pixel-identical to 0.3.28. Nothing was tried on the live server.

## Checklist for Foundry

1. Open a character. The header shows the picture, name and Job line, in the Job's colour. If the old look shows, reload once with Ctrl+F5.
2. Go through the seven tabs. Everything you had is there: Barang, Job & Wage and License Boards under **Licenses**; Food and Fatigue under **Downtime**; Effects under **Notes**.
3. Change a number on Violence and press Tab: the page does not jump and you are in the next field.
4. Roll a Core and a Cultivation from Self, and Strike with a weapon.
5. Mark damage on a Part by clicking its boxes, toggle a Condition, set Morale.
6. Activate, Install and Release a Technick; cast a Magick. **Read it** unfolds the text and stays open.
7. Ingest another Job's Barang: the sheet changes colour.
8. Drag gear from a compendium onto the sheet, and an item from the sheet to another character.
9. Take a License on a Board and raise a Cultivation with XP.
10. Open a World Being.
11. Switch Foundry between dark and light (Configure Settings → Core → Color Scheme), and make the window narrow.
12. Log in as a player: your own character works, and one you may only look at can be read tab by tab but not changed.
13. In a 2.1 world the sheet has no Downtime tab, and Fatigue is under Conditions.
