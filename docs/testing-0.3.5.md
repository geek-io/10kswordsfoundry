# 0.3.5 testing and validation

Scope: Rules 2.2 step 5, Basic Jobs and wages (2.2 pp.105–114, 221).

## Tests

`node --test`: **357 pass / 0 fail**.

- `basic-jobs22.test.mjs` (new): 36 Jobs on d66 codes 11–66; Status by group; every OJT Cultivation exists on the sheet; wages 1 / 3 / 6 / 9 and no Unregistered wage above Deprived; each Job's Yantra and Barang are in the catalogs with the right Flame cost, Job and Cultivation; License 5 XP (3 with a Manual); Yantra price by Status; OJT cap; wage read from Basic and Advanced Jobs; the sheet's Job & Wage rows.
- `assets21.test.mjs`: first ingest of an Advanced Job Barang gives ✦; OJT +✦ once, never above ✦✦✦.
- `sects21-catalog.test.mjs`: the Advanced Job counts are unchanged beside the Basic entries; Barang folders.

## Checked by hand against the book

All 36 rows (code, name, wage, OJT, Barang, Yantra, cost) were printed and compared with pp.110–114.

## Not tested here

Nothing below has been run inside Foundry yet. The packs were rebuilt on the test server.

## Checklist for Foundry

1. Compendiums: **2.2 Job Yantras** has a *Basic Jobs* folder with six groups and 36 Yantras; **2.2 Barang** has *Advanced Job Barang* (20) and *Basic Job Barang* (36).
2. Drag *Iron-Badge Beetle* (Law Knight) onto a 2.2 character and press **Ingest**: the dialog offers Beast Shrine +✦; after it, Beast Shrine is one Star higher and the chat card says so.
3. Eject and ingest the same Barang again: no second Star is offered.
4. With a Cultivation already at ✦✦✦, ingest that Job's Barang: the dialog says it cannot go higher.
5. Overview → **Job & Wage** shows Law Knight · Basic Job (d66 1–1) · State · 6♄ per day · Working.
6. **Collect wage**, 5 days: Carried Mag rises by 30♄ and a chat card is posted.
7. **Take License (5 XP)** with the buy box ticked: 5 XP is taken, 0♄ for a State Job, *Shadow Shackle* appears under Technicks. Use **Meridian…** in the Meridians panel (Combat tab) to slot it.
8. Repeat with a Registered Job (10♄) and an Illegal one (35♄); tick "starting Basic Job" on another: no XP, no Macca.
9. Ingest an Advanced Job Barang the character has never had: its Cultivation is added at ✦, the Job & Wage row shows its wage, and its License Board still appears below.
10. A Job with no printed wage (Nezha) shows "no wage printed" and no Collect button.
11. Cultivator Discovery: the Sect step still lists only the twenty Advanced Jobs.
12. Rules 2.0.3 world: nothing changed.
