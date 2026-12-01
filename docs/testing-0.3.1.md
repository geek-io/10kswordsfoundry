# 0.3.1 testing and validation

Scope: Rules 2.2, step 2 (Kill The Buddha, Strikes engine). Rules 2.0.3 and the Openings engine are untouched; the shared Part and Morale data gained a `barrier` number that 2.0.3 does not read.

## Book check

Read from the 2.2 PDF: pp.229–238 (maneuvers, Kill The Buddha, Flurry, damage types, Off Balance, Firefight, Barrier, Parts, Killing, Stunned), p.241 (worked example), p.243 (Gambits), p.205 (Samadhi).

## Tests

`node --test`: **344 pass / 0 fail**.

- `roll21.test.mjs`: Follow-Up costs and limits, including the book's example (4 Net Strikes = Hit, Break to the Head, one Split); the Spend Strikes window applying Hit, Press, Split and Break; Split to an adjacent foe; a ranged weapon without AUTO; a refused plan changing nothing; Barrier after Soak and before HP; the killing note.
- `ktb22.test.mjs` (new): verdict text; Flurry 2 continuations and the 3-Hit Finisher; Off-Balanced −2 and no counter-damage; ranged defense outside reach; Stunned defender halved; Flow at 4 Net Strikes; maneuver Starter; Stun Check not stacking; Samadhi after an Incapacitation Check.
- `swords21.test.mjs`: Flurry cap and Recovery + 1 per continuation; the Stun push (book example: READY 20 → 23).
- `rules21.test.mjs`, `alpha21.test.mjs`: Winded −1; Samadhi keeps external penalties.

## Not verified here (pending in Foundry)

- The Spend Strikes window on a live card (the running count, the Split rows).
- The Flurry button on a maneuver card, and the tracker's Flurry count after it.
- The Stun push and Off-Balanced being set on a live Combat tracker.
- The Barrier fields on the sheet and their layout.
