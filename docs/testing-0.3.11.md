# 0.3.11 testing and validation

Scope: Rules 2.2 step 9, the Bestiary (pp.370–396) and the World Being importer.

## Tests

`node --test`: **375 pass / 0 fail**.

- `bestiary21.test.mjs` (rewritten): pack labels; 67 World Beings with 2.2 pages; Flame = 1 + Sidhi on every one; Folk Part HP needs no bonus; 127 Licenses, 124 of them the Job Yantra cards with the card's Meridian; Sidhi gates on Licenses, armor and weapons; Soak on the printed Parts; the nine reference Items and their pages.
- `import21.test.mjs`: a made-up block in the 2.2 layout covering every new form (License with Meridian, cost, Cast and gate; "either" costs; [0+], [0], [3+], [3/5]; "(Gear · 0 Meridians)"; a name with a ligature; Torso/Limbs; a wrapped Core rating; "2 + Sidhi pierce"; a damage figure with a bracketed note; a gated weapon with no pool; a bare Asset; a Trait with a colon; matching against catalog items). The 2.1 block tests still pass.

## Not tested here

Nothing below has been run inside Foundry yet. The compendiums were rebuilt on the test server.

## Checklist for Foundry

1. Compendium sidebar: "2.2 World Beings" and "2.2 World Beings · Bestiary". No pack is labelled 2.1 any more.
2. Bestiary: 67 entries. Drag **Aristocrat (Sidhi 3)** to the scene and open it: Flame 4, Part HP 11, Morale 10; Licenses Phoenix First Impression, Almony Across the Heavens and Unraveling Silks Method, each with its full card and a "Stat block" line at the end.
3. **Aristocrat (Sidhi 0)** has only the first two Licenses.
4. **Soldier (Sidhi 0)**: Soak 2 on Torso and Head. **Soldier (Sidhi 3)**: also Soak 2 on Arms and Legs and 4 on the Torso (San Tou Liu Bi over the plate).
5. **Healer (Sidhi 0)** carries the Heavenly Silk Vest; **Healer (Sidhi 3)** the Immanent White Robes instead.
6. **War Sorcerer (Sidhi 3)**: has the Eskatonian Trismegistus, and the Magicks Fulm, Scathe, Scour and Carve cast from the sheet (Cast Time and DEMAND shown as on a Cultivator).
7. **Wizard Demon**: Calamity and Mahakali are made from the stat-block text (they are on no License Board); Calamity burns 6.
8. A beast with its own Parts (**Glasswing**, **Divine Dragon**): the notes list the printed Parts and which sheet Part each was placed on.
9. Put a Bestiary World Being in an encounter: READY rolls with Speed 4 (the printed Speed is in the notes where it differs).
10. Create & import → World Being stat blocks: read 2.2 p.374 from the PDF (columns ticked) or paste a block. The preview shows three versions; the notes name which Licenses were matched.
11. "2.2 World Beings" pack: four folders (Templates, Running World Beings, Random Encounters, Discovery Tables), nine entries.
12. Rules 2.0.3 world: the 2.0.3 World Being importer and packs are unchanged.
