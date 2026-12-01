# 0.3.7 testing and validation

Scope: Rules 2.2 step 6, Cultivator Discovery (Sutra 7 Job & Wage, optional Sutra 9, Class Assets, the 2.2 Asset list).

## Tests

`node --test`: **359 pass / 0 fail**. `discovery21.test.mjs` now runs against the shipped Job catalogs (`data/barang-21.json`, `sects-21.json`, `sect-gear-21.json`) and covers: Classes per pp.58–62 with their Capital / Land; Basic Job required below the Petit Bourgeoisie, Advanced Job with its ★ License from there up; Sutra 9 (✦✦, two Licenses, 46 Foundation); Board order (★ first, orthogonal neighbours, removing a tile drops what hung from it); Yantras against four Meridians with Gear free; XP costs for Stars, extra Licenses and another Advanced Job; On-the-Job Training on the created character; the `licenses22` flag; Class Assets on export; random rolls for every step. `sects21-catalog.test.mjs` checks the 36 Assets against `ASSETS_21` (codes, Star ranges, pages 95–102).

The Job & Wage step, the review and the Assets step were also rendered from the template outside Foundry and looked over.

## Not tested here

Nothing below has been run inside Foundry yet.

## Checklist for Foundry

1. Actors tab → **Cultivator Discovery**. The window title says Rules 2.2. Step 2: Comprador and Bureaucrat show "Capital …, ✦✦✦✦✦ to buy"; Landlord shows Capital ✦✦✦, Land ✦✦✦.
2. As a **Proletariat**, step 8: pick a Basic Job, then **Roll d66**. The line under it shows status, wage, Barang, On-the-Job Training and Yantra; hovering the Yantra shows its text. No Advanced Job list is shown.
3. Finish the draft and create the character. On the sheet: the Basic Job's Barang is ingested, its Yantra is under Technicks, the Job & Wage row is there with **Collect wage**, and the OJT Cultivation is one Star higher than what you assigned (not above ✦✦✦). Ingesting the Barang again does not add another Star.
4. As a **Petit Bourgeoisie**, step 8: no Basic Job; choose an Advanced Job. Only the ★ tile says Learn; the others say Locked. Learn it: its neighbours stay disabled (no XP) or say "Learn (10 XP)" if step 1 gave XP.
5. With starting XP: learn a neighbour, then remove the ★ tile. Both go.
6. Create that character: Capital ✦ is among the Assets, the Barang is ingested, the Job Cultivation is ✦ under Esoteric Cultivations, and the License Board shows the ★ tile green.
7. Tick **Sutra 9** as a Proletariat: the Advanced Job list appears, the Cultivation shows ✦✦, two Licenses are free. Create: Foundation is 46, both Barang are on the sheet (Advanced ingested, Basic carried), both Boards / rows show.
8. Step 5 (Assets): the list has House [6][3] and Land [6][6], and no Wallflower or Cargo Line Slot. A Landlord sees the note that Capital and Land are added for free.
9. **Roll all (spend no XP)** a few times: lower Classes get a Basic Job, upper Classes an Advanced Job with its ★ License, and step 8 has no red marks.
10. With starting XP, **Buy another Advanced Job with XP**: its Cultivation starts at ✦ for 0 XP; its ★ License costs 10 XP.
11. Compendium **2.1 Options → Classes**: the entries cite Rules 2.2 pp.58–62 and carry a Job line. Dropping a Class on a sheet posts the card with "Capital …, then … to buy".
12. An older character with Wallflower or Cargo Line Slot still opens and shows the Asset.
