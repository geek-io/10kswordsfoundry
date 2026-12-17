# 0.3.26 testing and validation

Scope: weapons rolled with Physique or Motorics (Swords, 2.2 p.326) and weapons with an Affinity (p.329): which Core is rolled and which Core the damage uses.

## Tests

`node --test`: **431 pass / 0 fail** (`weapon-core22.test.mjs` new: a Sword's damage follows the Core rolled; the Core offered first is the higher one; an Affinity adds its Core; Block, the attack dialog, Onslaught and the sheet all pass the Core on). Templates precompile. The dialogs themselves can only be seen in Foundry.

## Checklist for Foundry

Use a character with Motorics higher than Physique and a Sword equipped.

1. **Combat tab:** the Sword's damage reads "PHYS x / MOT y". A Dagger or Bludgeon reads as before.
2. **KILL THE BUDDHA** with the Sword: the Core opens on Motorics. Change the weapon in the dialog to a Bow, then to Empty Hand, then back: Core and Cultivation follow each time. Set Core to Physique by hand and roll: the card's damage is the Physique figure. Roll again with Motorics: the Motorics figure.
3. **Block** an attack with the Sword: a small dialog asks Physique or Motorics, Motorics first. Win the Block: the damage dealt back is the figure shown for the Core picked. With Physique and Motorics equal, no dialog appears.
4. **Dodge** is unchanged (Motorics + Thews And Sinews, no dialog).
5. **Find an Opening → Onslaught** with the Sword rolls the Motorics pool and the card label ends in "MOT".
6. A character with Physique higher than Motorics sees Physique first everywhere.
7. A REFINED weapon with the RAZOR Affinity on a Physique Profile (an Axe): the same choice appears, and Motorics gives Motorics damage.
