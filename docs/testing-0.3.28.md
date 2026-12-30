# 0.3.28 testing and validation

Scope: Rules 2.1 as a world setting beside 2.2; each rulebook with its own rules, sheet, Cultivator Discovery and compendiums.

## Tests

`node --test`: **588 pass / 0 fail**. That includes 0.2.50's own rules, roll, tracker, Discovery, importer and catalog tests, run against the restored 2.1 files (`tests/book21/`), and `ruleset.test.mjs` (the setting, the switch, the compendium lists, the shared data model). Templates precompile. Nothing was clicked through in Foundry.

## Checklist for Foundry

1. An existing 2.2 world opens as before: Rules version reads "2.2 — current rulebook (default)", the sheet badge says 2.2 and only "2.2" compendiums are listed.
2. In a test world choose "2.1 — the rulebook before it" and reload. Only "2.1" compendiums are listed, and the sheet badge says 2.1. There is no Downtime tab, Meridian list or License Board.
3. A character with PHYS 3 and Sidhi 1 has 11 HP per Part (9 under 2.2).
4. KILL THE BUDDHA with a Sword at a target: Block or Dodge, then Spend Strikes offers Hit 1, Body 2, Called 3, Head 4. Changing the weapon changes the Core.
5. Ticks tracker: the first READY is d6 + Speed; Act, Dash, Hold, Anticipate; Flash costs 2 Flame.
6. Install a Technick from 2.1 Sects and release it: it stays on the sheet. Cast a Magick: Charges build up to its Potency.
7. Cultivator Discovery has the Truths and a Sect step. Finish a character and have the GM create it.
8. Drag a World Being from the 2.1 Bestiary onto a scene and open it.
9. Switch back to 2.2 and reload: the same characters open with their Meridians, License Boards and meals as they were. Press the button beside Flame for the 2.2 maximum.
10. The Rules version list has no 2.0.3 in a new world, and has it once the 2.0.3 module is turned on.
