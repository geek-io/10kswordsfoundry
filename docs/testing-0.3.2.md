# 0.3.2 testing and validation

Scope: Rules 2.2, step 3 (Meridians, Temp Flame, Timing Key) and three table notes. Rules 2.0.3 is untouched; the 2.0.3 `system.meridians` number is not used by the 2.2 sheet.

## Book check

Read from the 2.2 PDF: p.106 (Licenses and Yantras), p.107 (Job Statuses, Soul Surgery), p.115 (License Board, Samadhi, Timing Key), pp.198–199 (Sidhi Progression costs, Flame, Temp Flame), p.201 (Fuel), pp.202–203 (Meridians, Self-Flame).

## Tests

`node --test`: **347 pass / 0 fail**.

- `meridians22.test.mjs` (new): twelve Meridians, four open; opening does not depend on the Stage; layout problems (closed Meridian, two Yantras in one, unslotted Yantras over the empty Meridians); Temp Flame spent first for Burns then Installs; the cap of 3 and the overflow into Scorch.
- `swords21.test.mjs`: labelled first-READY formula.
- `discovery21.test.mjs`, `rules21.test.mjs`, `alpha21.test.mjs`: four Meridians at any Stage; `spendFlame21` result shape.

## Not covered by a unit test

- Activating and Releasing a Technick with Temp Flame (the sheet update paths in `technick21.mjs`).
- The tracker's Flurry button.

## Checklist for Foundry

1. Combat tab, Meridians: twelve tiles, four marked Open. Press Open (10 XP) on one; XP drops by 10 and the tile turns Open. Close puts it back without a refund.
2. Press Meridian… on a Technick, choose a closed Meridian: a warning appears. Choose the same Meridian for two Yantras: a second warning.
3. Flame: press +1 Temp Flame four times; the fourth adds 1 Scorch and warns.
4. With 1 Temp Flame, activate a Technick that burns 1: Temp Flame goes to 0, Burnt Flame does not move, and the card says "1 from Temp Flame".
5. With Temp Flame, Install a Technick, then Release it: the Temp Flame comes back.
6. Chat cards: the small rules text is readable.
7. Ticks tracker: each of your combatants has a Flurry button; pressing it opens KILL THE BUDDHA and the row shows (Flurry 1) with "Flurry again (2 of 2)" and End Flurry.
8. Roll a first READY after the encounter has begun: the card reads `1d6 + N[Speed] + T[Tick]`.
