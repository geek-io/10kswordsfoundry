# 0.3.23 testing and validation

Scope: the 2.2 character sheet layout. No rules, data or pack change.

## Tests

`node --test`: **423 pass / 0 fail**. Templates precompile with Handlebars. A render of `actor-21.hbs` confirms every panel sits at the top level of the sheet body (Overview 8, Combat & Gear 11, Identity 8, Downtime 3, Notes 1, Effects 1 with an empty character).

## Checklist for Foundry

1. Open a 2.2 character: the tabs read Overview · Combat & Gear · Identity · **Downtime** · Notes · Effects.
2. **Downtime** shows Projects & Crafting, Hygiene and Week & Settlement. Craft…, New Project, Roll Check, Start Week, Settlement, the Hygiene boxes, Got dirty and Wash & change all work there.
3. **Overview** no longer shows those three panels or the License Boards; **Food** (Eat, Cook, Forage, Meal Buffs, Hungry, Ruined meal), Fatigue & Endurance, Barang and Job & Wage are still there.
4. **Identity** shows **Job License Boards** under Class: Take License, Get, Open, Hide and Show Board work.
5. Change a field on the Downtime tab (e.g. Roommates): the sheet re-renders and stays on Downtime.
