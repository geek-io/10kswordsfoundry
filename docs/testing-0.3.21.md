# 0.3.21 testing and validation

Scope: Projects (Rules 2.2 p.26) and Crafting (pp.342–343).

## Tests

`node --test`: **419 pass / 0 fail** (`craft22.test.mjs` new: Goal, Limit and excess Strikes; the Material, Mod tier and Do-the-Work tables; Crafting Cost and the work row; refused Rule-Breakers and Immortal; item changes; and rolling a craft Project to completion against stand-ins). Templates precompile with Handlebars. No pack change.

## Checklist for Foundry

1. Overview → **Projects & Crafting** → **New Project…**: Goal 6, Limit 4, Demand 2. **Roll Check**: the chat shows the Strikes and "+N Successes"; the panel shows the progress. Roll until it completes or ends at the Limit.
2. Put a Sword (125♄) on the sheet. **Craft…** → Refit → tick PRECISE: Cost 250♄, the 1-hour row (Goal 4, Limit 3, Demand 2). Confirm: Carried goes down 250♄; a "Refit Sword" Project appears.
3. Roll it to the Goal: the Sword now has PRECISE ticked.
4. **Craft…** → Make a new one, name "Dragon Sword", Dragonsteel, BLAZE: Cost 63 + 2,000 + 1,500 = 3,563♄; Standard row (Goal 8); 1 Flame burnt. At the Goal, "Dragon Sword" is added with BLAZE.
5. Refit with ALMIGHTY or Grade Immortal: refused.
6. An Armor piece with two Mods ticked: refused (one Mod per piece).
