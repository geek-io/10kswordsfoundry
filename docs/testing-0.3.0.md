# 0.3.0 testing and validation

Scope: Rules 2.2, step 1 (core numbers). Rules 2.0.3 code, templates and data are untouched.

## Book check

Read from the 2.2 PDF (445 pages): pp.22–25 (Checks, Ticks, Speed), 54–55 (stat spread, read from the rendered pages because the text layer is curved), 199 (Flame), 232 (damage types, Off-Balanced), 235 (Stun Check), 238 (Stunned), 241 (worked example).

## Tests

`node --test`: **337 pass / 0 fail**. Changed expectations:

- `rules21.test.mjs`: Speed 4 + modifiers, minimum 3, independent of Wits / Mind; Recovery; Part HP 5 + PHYS + Sidhi with Mountain Frame and Anvil Head; Flame 1 / 4 / 7 at Sidhi 0 / 3 / 6; Pierce and Blast against 4 Soak.
- `swords21.test.mjs`: first READY formula is d6 + Speed including modifiers.
- `import21.test.mjs`: a printed 2.1 Part HP is kept as a +2 bonus over the 2.2 formula.
- `discovery21.test.mjs`: a created character's maximum Flame at Sidhi 1 is 2.

## Not verified here (pending in Foundry)

- The sheet's Speed line, Part HP and Flame hint on a live 2.2 sheet.
- The Stun Check dialog and card.
- Initiative rolled from the Combat tracker with an equipped weapon.
