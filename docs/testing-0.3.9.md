# 0.3.9 testing and validation

Scope: Rules 2.2 step 7, Casting Magick and Countermagick (pp.281–282).

## Tests

`node --test`: **366 pass / 0 fail**.

- `casting22.test.mjs` (new): Cast Time, Mudra count, Ritual time and Opposed / Unopposed read from all 43 shipped Magicks; Cast Tick (Tick 5 + Cast Time 2 = Tick 7); DEMAND check; cost with the +1 Flame push and the free fizzle; Countermagick (the countermagicker must win; Burn and Install both burn); what breaks a cast; halved Basic Move.
- `roll21.test.mjs`: an Unopposed cast that succeeds, one pushed for +1 Flame, one that fizzles for nothing; declare then resolve; an Opposed Magick spending Flame first; an Install Magick marked Installed and refused a second cast; Countermagick lost, tied and rolled by the countermagicker; true damage and a Stun dropping the Magick, other damage not.
- `swords21.test.mjs`: READY moves to the Cast Tick, Recovery from the Tick it resolves, a broken cast leaves READY alone.
- `targeting21.test.mjs`: the Countermagick button refuses the caster and a token the user does not own.
- `alpha21.test.mjs`: resolving past 0 Flame goes into Scorch with a Deviation Check.

## Not tested here

Nothing below has been run inside Foundry yet.

## Checklist for Foundry

1. A character with a Magick (for example Balm, Cast 1, Mudra "Heaven → Wisdom"). Combat & Gear → Magick Casting: the row reads "Cast Time 1 · DEMAND 2 · Burn 1 ✹".
2. Outside an encounter, press **Cast**: "resolve it now" is ticked. Resolve. With 2+ Strikes it casts and burns 1 Flame.
3. Cast again and fail: the dialog offers **Burn +1 and cast** or **Fizzle**. Fizzle spends no Flame; the other burns 2.
4. In an encounter with READY rolled, on your READY Tick press **Cast** (box unticked). The chat card gives the Cast Tick, the tracker shows "(casting → Tick N)" and your READY is that Tick; the sheet shows the Cast Tick and the halved Basic Move.
5. Press **Resolve** before the Cast Tick: it refuses. Advance to the Cast Tick and resolve: the card adds Recovery and gives the next READY, and the tracker follows.
6. While casting, have someone Kill The Buddha you: your Block or Dodge is halved ("attacked while Casting Magick").
7. While casting, apply **True** damage to a Part, or fail a Stun Check: a chat line says the Magick is lost, no Flame is spent, and the tracker loses the casting mark.
8. **Break concentration** on the sheet does the same by hand.
9. An Opposed Magick (Fulm, "vs. Dodge"): the row reads "vs Dodge"; resolving spends the Flame first and the card names the target's Check.
10. An Install Magick (Flux or Solace): after resolving it reads "Installed (n ❂)" with **Release**; Release returns the Flame. Cast is refused while it is Installed.
11. Countermagick: on a "Casting begins" card, select another token and press **Countermagick**; note the Strikes. The caster resolves and types those Strikes in: with fewer Strikes on MND + Cultivation the Magick unravels and its Flame burns; on a tie or better it goes on to the Casting Check.
12. A Ritual (Oryeline): the row reads "Ritual 1 Hour"; Cast offers to resolve at once.
13. Rules 2.0.3 world: Magicks cast as before.
