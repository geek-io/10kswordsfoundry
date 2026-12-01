# 0.3.8 testing and validation

Scope: Sutra 7 fix. Every Class takes a Basic Job; the Petit Bourgeoisie and up also take an Advanced Job (2.2 p.56).

## Tests

`node --test`: **359 pass / 0 fail**. `discovery21.test.mjs` now expects a Basic Job for the upper Classes too: the missing-Job issue, its Yantra counted against the four Meridians, On-the-Job Training on the created character, both Barang on export (Advanced ingested, Basic carried), both License records, and both Jobs from Roll all.

## Not tested here

Nothing below has been run inside Foundry yet.

## Checklist for Foundry

1. Cultivator Discovery as a **Petit Bourgeoisie** (or higher), step 8: the Basic Job list and **Roll d66** are there, and the Advanced Job list is under them. Leaving the Basic Job empty marks the step red.
2. Create the character. On the sheet: the Advanced Job's Barang is ingested, the Basic Job's Barang is carried, the Basic Yantra is under Technicks, the Basic Job's OJT Cultivation is one Star higher (not above ✦✦✦), and both the License Board and the Job & Wage row show.
3. As a **Proletariat**: unchanged from 0.3.7 (Basic Job only, unless Sutra 9 is ticked).
4. **Roll all** as an upper Class: both a Basic Job and an Advanced Job with its ★ License are filled in.
5. Compendium 2.1 Options → Classes → Landlord: the Job line names the Basic Job and the Advanced Job.
