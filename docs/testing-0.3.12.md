# 0.3.12 testing and validation

Scope: the revised Rules 2.2 rulebook (December 2026 printing): Ticks pp.24–25, Kill The Buddha pp.230–233, Gambits p.243, Yantra cards pp.110–195, gear pp.317 and 327, Bestiary pp.372–396.

## Tests

`node --test`: **382 pass / 0 fail**.

- `revised22.test.mjs` (new): aim dice, damage per Net Strike, where a hit lands, Block against a shot from outside reach, Recovery with and without a Roll, the cost of a Flash, Control and Feint, Profile ranges, Demon God Brew.
- `swords21.test.mjs`: first READY is 1d6; Act with a Roll, Act without a Roll and Dash on the tracker; Flash free, then 1, then 2 Flame; no Flash on a Gambit.
- `ktb22.test.mjs`, `roll21.test.mjs`: the attack dialog's aimed Part, the Block question, "Land the hit".
- `basic-jobs22.test.mjs`: every Basic Job Yantra has a Meridian. `bestiary21.test.mjs`: the new Gambit text.

## Not tested here

Nothing below has been run inside Foundry yet. Using Demon God Brew from the sheet and the "Slept 8 hours" button have no automated test. The compendiums were rebuilt on the test server.

## Checklist for Foundry

1. Start an encounter with two Cultivators and roll READY: each gets 1d6 (no Speed added).
2. On your READY the tracker offers **Act (Roll)**, **Act (no Roll)** and **Dash**. With Speed 4 at Tick 5: Act (Roll) → READY 9; Act (no Roll) or Dash → READY 8.
3. **Flash** while in Recovery: the first is free. Flash again: it burns 1 Flame; a third burns 2. The sheet's Flame panel shows the count and the next cost.
4. Press **Slept 8 hours** on the sheet: the next Flash is free again.
5. Attack with Kill The Buddha: the dialog has "Part aimed at" (Torso by default). Pick Head: the pool drops by 3. Tick "You Control that Part": +2 instead.
6. Win by 3 Net Strikes with a damage 4 weapon: the card offers **Land the hit** for 6 on the Part aimed at. There are no Follow-Up choices.
7. Let the Defender win: their hit goes to a Random Part.
8. Shoot someone from 10 m and have them choose Block: a question asks whether they have a way to Block it. Dodge asks nothing.
9. Find an Opening → Control: choose a Limb (−1d) or the Head (−3d); the defender rolls MOT + Thews And Sinews. Feint: tick "Feint with FAC".
10. A World Being on a Gambit: the Flash and Flurry buttons refuse.
11. Compendium "2.2 Goods": **Demon God Brew** is there and the Vending-Machine Luck Talisman is not. Put a Brew on a Cultivator who has Flashed twice and use it: the Flash count returns to 0.
12. "2.2 Weapons": Bow 50 m, Crossbow 30 m, Longgun 100 m.
13. "2.2 Job Yantras" → Basic Jobs: each Yantra names a Meridian and slots into it on the sheet.
14. "2.2 World Beings" → Gambits entry reads "[9. 13. 17. 21. 25. 29...]".
15. Rules 2.0.3 world: initiative, attacks and Flash are unchanged.
