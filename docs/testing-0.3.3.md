# 0.3.3 testing and validation

Scope: three fixes reported from the 0.3.2 test in Foundry. User report for 0.3.2: every other checklist step passed.

## Tests

`node --test`: **348 pass / 0 fail**.

- `technick21.test.mjs` (new case): Install with 1 Temp Flame and 1 own Flame, then Release: the Temp Flame returns, both Technicks are still on the sheet, and the actor update never carries the item list. The stand-in Technick now has its own `update`, as a Foundry Item does.

## Not reproduced here

The removal itself was reported from Foundry and could not be reproduced in the stand-in; the fix removes the only route by which a Release touched the character's item list. Please re-test.

## Checklist for Foundry

1. Install a Technick, then Release it: it stays in the Technicks list and its Flame returns.
2. With 1 Temp Flame, Install a ❂ Technick, then Release: Temp Flame is 1 again.
3. As a player: the Flame panel shows six figures and no boxes; as the Intercessor: the boxes are there.
4. Press +1 Temp Flame, End Temp Flame and Recover 1 Burnt Flame: the sheet stays where it was scrolled.
