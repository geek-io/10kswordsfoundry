# 0.3.18 testing and validation

Scope: Fatigue and Endurance (Rules 2.2 pp.260–261), Sleepless Soul (p.101), the Bintang Sign-Loft (p.249), Dragon-Kick and Spritz-Zero (p.316).

## Tests

`node --test`: **408 pass / 0 fail** (`endurance22.test.mjs` new: labor allowance and Levels, rest, Sleepless Soul and Dragon-Kick, staying awake, breath and drink, the collapse rule, Check modifiers, and Labor → collapsing Check → Drink → Rest against stand-ins). Templates precompile with Handlebars.

## Checklist for Foundry

1. 2.2 character with PHYS 2, Adamance 1 (allowance 3). Overview → **Fatigue & Endurance** shows "Labor: 0 of 3 hours".
2. **Labor…** 5 hours: Fatigue 2, the diamonds fill, "−2 to all Checks". Roll any Check: the chat lists Fatigue −2.
3. Click the 6th diamond (Fatigue 6) and roll a Check with a small pool (e.g. Wit + an empty Cultivation): the card says **Fatigue collapse**, Morale drops by 1 and a second card shows 1 Head damage with Stun / Morale Check buttons.
4. **Rest 8 hours**: Fatigue 0, labor and hours awake 0. Choose the Bintang Sign-Loft under Week & Settlement and rest again from Fatigue 3: Fatigue 2.
5. **Stay awake** with 48 hours: Demand 2.
6. **Have a drink** past PHYS + Adamance: Drunk is ticked. **After the bender** and fail: Hungover (−1) under Conditions. Rest clears both.
7. Tick **Ignoring Fatigue (Dragon-Kick)**: Checks no longer list Fatigue.
8. A Sleepless Soul Asset item with 2 Stars: Fatigue 3 shows −1 on Checks.
