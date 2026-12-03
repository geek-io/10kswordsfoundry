# 0.3.17 testing and validation

Scope: the Work Week, the Provisioning Basket, housing and Settlement Days (Rules 2.2 pp.95, 219–221, 246–250).

## Tests

`node --test`: **402 pass / 0 fail** (`economy22.test.mjs` new: Districts and rentals, Basket split and discounts, housing, Wage Tiers and Notices, healing over Days, the calendar, and a four-Week Moon with Settlement run against stand-ins). Templates precompile with Handlebars.

## Checklist for Foundry

1. 2.2 Cultivator with a Job Barang ingested (e.g. Law Knight). Overview → **Week & Settlement**: choose *Saint King #04 Knuckle Dorms*. It shows Rent 100♄, Weekly Basket 42♄ (Food 14, the rest 7), the Job's 30♄ a Week and Cultivation Dues 30♄.
2. Give the character 100♄ Carried. **Start Week**: untick Fuel & Light, choose Keep Your Head Down. Carried becomes 100 − 35 + 30; Burnt Flame −1; Morale +1; a damaged Part heals; the panel lists "Skipped Fuel & Light". The GM gets a whispered Rupture card.
3. **Start Week** again with Take Leave, 2 Days: +2 Notices (Probation), Morale −1 for last Week's Fuel. The panel's Wage drops a Tier.
4. Pull Overtime with "clears 1 Notice": Notices go down by one.
5. After the fourth Week the Day is 29: Start Week refuses. **Settlement Days**: Rent and Dues ticked; a Capital Asset offers Hold Steady / Squeeze / Super-Exploit. Settle: the Moon goes up by one, Day 1.
6. Choose *Squat*: no Utilities in the Basket, and the Body panel's healing days double.
7. Add a Debt Asset: a Debt principal field appears; Settlement bills 1/10 of it.
