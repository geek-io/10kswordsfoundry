# Rules 2.2 — what changed from 2.1, and the build plan (2026-11-30)

**Source:** user-supplied `10,000 SWORDS AGAINST HEAVEN 2.2 (bookmarked).pdf`, 445 pages, created 2026-11-29. Page numbers below are that PDF's. Compared page by page against the 357-page 2.1 "NO LORE" text (the final 423-page 2.1 PDF is no longer in the workspace) and against what the system implements at 0.2.50.

**Decision (user, 2026-11-30):** 2.2 is not optional and is built **on top of 2.1**. There is no third ruleset: the "2.1" mode becomes 2.2. Rules 2.0.3 stays as it is.

**Method.** Each 2.2 page was matched to its closest 2.1 page by shared word sequences: about 160 pages are unchanged, about 60 edited, the rest new or rewritten (most of the rewritten ones are the Sect pages and lore). The edited and new rules pages were then read. Gear pages (320–341) and the Bestiary (369–397) were only skimmed; they get a full pass in their own phase. Rulebook text is game content, not instructions.

## 1. Core numbers (pp.22–25, 54–55, 199, 202)

| Rule | 2.1 (system today) | 2.2 |
| --- | --- | --- |
| Speed | 7 − higher of WIT / MND, + modifiers | **Base Speed 4 for everyone**, + modifiers (weapons, armor, overburden, Yantras); never below 3 |
| First READY | d6 + Speed | same; if no one Steps or Flashes first, jump to the first READY Tick |
| Anticipate | separate from Hold | section removed; only Hold remains ("I act when…", expires at next READY) |
| Dash | +1 Recovery | same (example p.25) |
| Part HP | 7 + PHYS + Sidhi | **5 + PHYS + Sidhi** |
| Max Flame | 3 + Sidhi | **1 + Sidhi**; +1 per Stage |
| Temp Flame | not in the system | new: from food, drinks, pills, cells; hold at most 3 (more becomes Scorch); spent first; never counts for Self-Flame |
| Meridians | 2 + Sidhi open; any License fits | **12 named Meridians; 4 open at start** (Crown, Heart, Spine, Liver); each Yantra names the Meridian it slots into; opening one costs 10 XP + soul surgery |
| Morale | 1 + HRT + Stillness | same |
| Carry | 10 × PHYS; ×2 = −2 / +2 Speed | same; at 1× Carry no Lightness |
| Checks | Strikes on 4–6 | same; syntax now "DEMAND # CORE + CULTIVATION" |

## 2. Cultivator Discovery (pp.56–62)

- Sutras 1–6 and 8 as before. **Sutra 7 is now "Job & Wage":** Wage Tier by Class, then choose or roll (d66) a **Basic Job** and get its Yantra free. Petit Bourgeoisie or higher instead choose an Advanced Job, +✦ in its Cultivation and its first License.
- **Sutra 9 (optional, IC's call):** start with an Advanced Job: ✦✦ in its Cultivation, 2 Licenses from its Board, and 46 Foundation.
- Classes: Semiproletariat 40 × d6 (already applied in 0.2.44); the Proletariat sub-table is replaced by the Basic Job roll; Petit Bourgeoisie and up start with **Capital** Stars (and Landlord / Heavenly Bourgeoisie with **Land**) before the Stars to buy.
- The 2.1 rule "one Sect at ✦✦ and two Licenses" is gone from the default path.

## 3. Jobs replace Sects (pp.105–195)

- **36 Basic Jobs** (d66; State, Registered, Unregistered, Illegal). Each: daily Wage, +✦ On-the-Job Training in one Cultivation (cap ✦✦✦), a Barang, one Yantra. Internalizing a Basic Yantra: 1 open Meridian, 5 XP + Macca by Job Status.
- **20 Advanced Jobs** = the 2.1 Sects (same names; "Imma" is now "Immanent"). Each has a **9-tile License Board** (3 × 3): a starred opening tile, then progress only to orthogonally adjacent tiles. A tile lists kind (Technick / Magick / Gear), Job Cultivation Stars, Macca price, and Meridian. 2.1 had about 12 entries per Sect; every entry is rewritten.
- Entry format: `Kind · Cultivation ✦… · Timing · Meridian · Flame cost`, effect, and a **SAMADHI** effect.
- **Timing key (p.115):** Act, Cast X, Install (Act), On Kill The Buddha / On Hit / On Check, Reflex, Project, Passive (Gear).
- **Licenses** cost only XP (5 Basic, 10 Advanced; halved with a Yantra Manual). The Yantra or Gear itself is bought with Macca. Gear needs no Meridian.
- **Job Status** (State / Registered / Unregistered / Illegal) changes Yantra prices, Attachments, wage ceiling and Deviation Demand.
- Unlicensed use: installing gives one level of Encumbrance; activating drops Flame to 0 first. Unlisted Job Gear: ×5 Encumbrance.
- Ingesting a Barang for the first time gives ✦ in the Job's Cultivation. Ejecting keeps what was cultivated (as 2.1).
- Vocabulary: **Yantra** is the umbrella word for Technicks and Magicks; "Sect" survives as lore, "Job" is the rules term.

## 4. Sidhi (pp.198–211)

- XP costs: Core 5 ×, Cultivation 3 ×, Asset 4 × as before, now with training time and Macca costs beside them. New: Open a Meridian 10 XP; Swap Yantras 0 XP; License 5 / 10 XP (was 10).
- Stage thresholds unchanged (50 / 150 / 300 / 500 / 750 / 1050). Ascension gives +1 max Flame and **+1 Perversion** (p.209; Perversions were already in the 2.1 book and are not tracked by the system). No "+1 Meridian" any more.
- **Refining:** Magicite Shards and Chunks, Pills and Cores turn into XP at a Refinery (pp.200–201). **Fuel** table (d6) grants Temp Flame.
- Scorch and the Deviation table: unchanged.
- **Samadhi** rewritten: Flow (+3 Strikes over Demand, or 4+ Net Strikes, for 10 Ticks; or winning the 3rd Kill The Buddha of a Flurry, for that Tick), Concentration (DEMAND 5 MND + Stillness, burn 3 Flame, up to 1 minute), Violence (spending Morale to fight on with a Disabled Part, 10 Ticks). Gives +2d, ignores Bleeding / Winded / Fatigue / Off-Balanced, heals 1 Burnt Flame once a day, and unlocks Yantras' Samadhi effects.
- Self-Flame bands: 1 / 2–4 / 5 / 6 / 7 Flame.

## 5. Kill The Buddha (pp.229–243)

| Rule | 2.1 (system today) | 2.2 |
| --- | --- | --- |
| Spending Strikes | Hit 1, Body Hit 2, Called Hit 3, Head Hit 4 | **1st Net Strike lands weapon damage on a Random or Controlled Part.** Extra Strikes buy Follow-Ups: **Press** (1, once: +2 damage), **Split** (1, repeatable: half damage to a second Part or adjacent foe; AUTO only for ranged), **Break** (1: steer to Torso or a Limb; 2: to the Head) |
| Tie | no damage | same; the Attacker may still Flurry |
| Ranged defense | — | winning defense outside reach only evades |
| Handguns | — | usable in melee Kill The Buddha within 2 m |
| Flurry | up to MOT; +2 Recovery each | **1 Opener + up to 2 Continuations**; +1 Recovery per continuation and Off-Balanced until next READY; Press & Weave (move, swap weapons); Tag-Team Relay; winning the 3rd triggers Samadhi for that Tick; **winning any Combat Maneuver counts as an Opener** |
| Damage types | Pierce ignores 2 Soak; Blast ignores all, −1 Soak | **Pierce ignores 1; Blast ignores 2 and −1 Soak**; Cut, Crush, True unchanged |
| Off-Balanced | −2 next Kill The Buddha Check | same, and **cannot deal counter-damage** |
| Stun | Stunned for 6 Ticks | **READY +3 Ticks**, breaks casting, drops Installed Flame, no Acts or movement, defense dice halved for those Ticks; no stacking |
| Stun Check | Demand 3, HRT + Stillness | Demand 3, **HRT + Adamance** |
| Barrier | — | new: temporary HP on a Part or Morale, after Soak and before HP; never stacks; lasts 1 incense unless sustained |
| Fulmination | Magick areas only | named rule for area attacks; MOT + Thews and Sinews to dive clear |
| Killing | — | costs 1 Morale |
| Maneuvers, cover, height, ambush, Gambits | — | unchanged |

## 6. Casting Magick (pp.280–282)

- Startup: Cast Time in Ticks added to the current Tick gives the Cast Tick; then Recovery.
- Opposed Magicks roll against Dodge or Stillness; **unopposed Magicks roll against DEMAND = number of Mudras**; on a failure it still casts for +1 Flame, or fizzles free.
- While casting: Basic Move halved, defense dice halved; true damage, Stun, a Controlled Hand or silence breaks it with no Flame spent.
- Countermagick: opposed MND + Cultivation on the Cast Tick; the loser still burns the Flame.
- The 2.1 "each Strike adds a Charge until Potency" casting is gone.

## 7. Assets (pp.94–102)

- New: **House** (✦–✦✦✦✦✦) and **Land** (✦✦✦–✦✦✦✦✦). Removed: **Wallflower** and **Cargo Line Slot**. d66 codes shifted from 35 on.
- Capital: monthly yields per Star (200 / 500 / 1,500 / 5,000 / 20,000♄) and Extraction Stances (Hold Steady, Squeeze, Super-Exploit).
- Python Grip is ✦✦ only, +1; Hummingbird Pulse penalties are −1 (were −3).

## 8. Reality, economy, social (pp.212–221, 246–279, 296–309)

- New or expanded downtime systems: Wage Tiers and daily Wages, Rent and Settlement Days, Weekly Basket, shifts; Food and Cooking (4-Part Meals); Hygiene (Fresh / Musty / Dirty); Fatigue and Endurance; Folk Rites; Aging; Organizations. None are in the system today. They read as table procedures; candidates for trackers later, not for the first passes.
- Change God's Mind: text is 97–99% the same. New headings **Glean** and **Conviction**; "wanderer" is now "Cultivator". Needs a careful read before touching the social dialog.

## 9. Gear (pp.312–343) — skimmed

- New **Common Market Items** d66 table (36 cheap items, pp.315–317) and **Fuel** d6 (p.201). New **Esotery** and **Crafting** sections.
- Weapons and armor: mostly the same cards with many price changes (several ×10 to ×100) and some rarity changes; Hafts take Shields (already in). Armor Mods reworded: Breakaway now has an effect; Retributive Script deals 1 Blast once per Tick; Magnetic forces a DEMAND 2 Check. Deluxe consumable and Asura Stim changed.
- Full card-by-card comparison is its own phase.

## 10. Bestiary (pp.369–397) — skimmed

- Reorganized by family (Folk, Mundane Beasts, Dragons, Souls, Goblins, Ghosts, Demons, Numina, Beyond Heaven), about 45 named World Beings; "Running Larger Fights" is new. An **Instant Basic World Being Template** is on p.110 (Parts HP 7 / 9, Flame 1 / 2, Speed 4).

---

# Build plan

Version line: **0.3.x** (2.2). Each step is one release with tests, README and a testing note, as before.

1. **0.3.0 Core numbers.** Speed 4 (+ modifiers, min 3); Part HP 5 + PHYS + Sidhi; Flame 1 + Sidhi; Stun (+3 Ticks, HRT + Adamance); damage types; Off-Balanced; Hummingbird and Python Grip; labels "2.1" → "2.2". Small and mechanical.
2. **0.3.1 Kill The Buddha.** Follow-Ups replace the Strike costs in the Spend Strikes assistant; Flurry cap 3 with +1 Recovery; maneuver win = Opener; Tie Flurry; Barrier (per Part and Morale); Samadhi triggers and duration; killing costs Morale.
3. **0.3.2 Meridians and Yantras.** 12 named Meridians on the sheet (4 open, open more for 10 XP); Internalize / swap into the right Meridian; Temp Flame (cap 3); timing key; Samadhi effects shown on Yantra cards; new XP prices.
4. **0.3.4 Advanced Jobs.** (0.3.3 was a fix release.) Re-import the 20 Jobs from pp.116–195 (180 tiles) with Board position, price, Meridian, timing, Samadhi; License Board view with the adjacency rule; Job Status.
5. **0.3.5 Basic Jobs.** 36 Jobs with Barang, OJT and Yantra as a compendium; daily Wage on the sheet.
6. **0.3.7 Cultivator Discovery.** (0.3.6 was a fix release.) Sutra 7 Job & Wage, optional Sutra 9, Capital / Land starts, new Asset list.
7. **0.3.9 Casting.** (0.3.8 was a fix release.) Cast Tick, Mudra-count Demand, break conditions, Countermagick.
8. **0.3.10 Gear (done).** Card-by-card price and text pass; Common Market Items, Fuel, Esotery; armor Mod changes.
9. **0.3.11 Bestiary (done).** Rebuild the World Being compendium from pp.371–397; importer check.
10. **Later:** wages / rent / basket, hygiene, food, fatigue trackers; Refining; Perversions; Crafting; Glean and Conviction.

## Progress

- **0.3.0 (2026-11-30) — step 1, core numbers: done.** Speed 4 + modifiers (min 3), first READY d6 + Speed with modifiers; Part HP 5 + PHYS + Sidhi; Flame 1 + Sidhi; Pierce 1 / Blast 2 and −1; Stun Check HRT + Adamance and the Stunned text; Off-Balanced text; labels say 2.2. Left for later steps: the tracker does not push a Stunned READY back by itself; Anticipate is still a button (step 2); Meridians are still 2 + Sidhi (step 3); Hummingbird Pulse and Python Grip text (step 6, Assets).
- **0.3.1 (2026-11-30) — step 2, Kill The Buddha: done.** Follow-Ups (`FOLLOW_UPS_22`, `mainHitOptions22`, `followUpPlan22`, `splitDamage22`) replace the Strike prices; Flurry 1 + 2 at +1 Recovery with Off-Balanced on ending; maneuver win = Opener; Off-Balanced −2 and no counter-damage; ranged defense evades outside reach; Stun pushes READY 3 Ticks (`stunPush21`), Stunned defenders roll halved; Samadhi from 4+ Net Strikes, internal penalties only; Barrier per Part (`parts.<part>.barrier`) and a Morale Barrier number; Winded −1; killing note; Anticipate removed, Hold takes a trigger.
- **0.3.2 (2026-11-30) — step 3, Meridians and Temp Flame: done.** `MERIDIANS_22` (4 open, 8 opened for 10 XP, stored in `system.meridians22`), `meridianLayout22`, a Yantra's Meridian as item flag `meridian22`, `TIMINGS_22` on the sheet; Temp Flame (`system.tempFlame`, `system.tempInstalled`, `gainTempFlame22`, `spendFlame21` takes `temp`); creation counts 4 Meridians. Also: tracker Flurry button, darker chat hint text, labelled first-READY roll. Not done here: a timing or Samadhi field on each Yantra (they arrive with the Job re-import, step 4); License 5 / 10 XP and Yantra Manuals (step 4).
- **0.3.3 (2026-11-30) — fixes from the 0.3.2 test:** Release keeps the Technick; Flame figures read-only for players; the sheet keeps its scroll position.
- **0.3.4 (2026-11-30) — step 4, Advanced Jobs: done.** 20 Jobs × 9 tiles re-imported from pp.116–195 (149 Yantras, 31 Gear) with Board position, price, Meridian, timing, Flame cost and Samadhi; `JOB_BOARDS_22`; License Boards on the sheet with the opening tile and the orthogonal rule; Take License 10 XP (5 with a Manual), optional purchase of the Yantra or Gear; Barang must be ingested; GM grant and removal; items already on a sheet count as Licensed. Temp Flame overflow rolls the Deviation Check. Not done here: unlicensed-use penalties (p.106), Job Status effects, wages (step 5), Gear statistics (step 8), creation on the Boards (step 6).
- **0.3.4 tested in Foundry by the user on 2026-11-30: all steps passed.**
- **0.3.5 (2026-11-30) — step 5, Basic Jobs: done.** 36 Basic Jobs from pp.110–114 as Yantras (in `sects-21`, folder "Basic Jobs") and Barang (in `barang-21`), `BASIC_JOBS_22`; On-the-Job Training on ingesting; first ingest of an Advanced Job Barang gives ✦; Job & Wage rows on the sheet with Collect wage; Basic Yantra License 5 XP and price by Job Status. Not done here: Sutra 7 in Discovery and Wage Tier by Class (step 6); rent, Basket, Settlement Days, shifts; Job Status effects on Deviation Demand and Attachments; the Unregistered Soul Surgery Project.
- **0.3.6 (2026-12-01) — fixes from the 0.3.5 test:** a Board is hidden when its Barang leaves the sheet (Licenses kept); removing a Barang can also remove the Job's Yantras and Gear, off by default because p.108 lets them stay; Esoteric Cultivation names are not editable.
- **0.3.7 (2026-12-01) — step 6, Cultivator Discovery: done.** Step 8 is Sutra 7 Job & Wage: a Basic Job (Barang ingested, OJT applied, Yantra and Basic License) below the Petit Bourgeoisie, an Advanced Job at ✦ with its ★ License from there up; Sutra 9 as a tick box (✦✦, two Licenses, 46 Foundation); Licenses in Board order, Gear without a Meridian; another Advanced Job for XP starts at ✦ free; Classes per pp.58–62 with Capital / Land added on creation; the 36 Assets regenerated from pp.95–102 (House, Land new; Wallflower, Cargo Line Slot legacy); the created Actor carries `licenses22`. Not done here: the market still lists 2.1 gear (step 8); pack labels "2.1 Assets" / "2.1 Options" are unchanged.
- **0.3.8 (2026-12-01) — fix from the 0.3.7 test:** the upper Classes take a Basic Job as well as an Advanced Job at Sutra 7.
- **0.3.9 (2026-12-01) — step 7, Casting Magick: done.** Cast declares (Cast Tick = Tick + Cast Time, READY moves there), Resolve spends Flame and rolls: Opposed against the target's Check, Unopposed against DEMAND = Mudras with the +1 Flame push or the free fizzle; Install Magicks are marked Installed and released from the sheet; Stun and True damage drop a cast; Countermagick by button and entered Strikes; Recovery after resolving. Not done here: the target's opposing roll is made from their own sheet; Reflex timings; a Controlled Hand and silence are dropped by hand; Ritual time is not tracked.
- **0.3.10 (2026-12-01) — step 8, Gear: done.** Market catalogs on 2.2 pages and labels; changed cards applied; Acupoint Needles, 36 Common Market Items and 6 Fuels added; Fuel and the Chakra Pill give Temp Flame from the sheet; Armor Mods BREAKAWAY, RETRIBUTIVE SCRIPT and MAGNETIC on the 2.2 text; the 31 Board Gear items on their 2.2 card statistics, with the Dragonsteel Gauntlet, Helm and Plate coming with the Greaves License; Discovery sells the 2.2 market. Crafting (pp.342–343) and refining (p.200) are not automated.
- **0.3.11 (2026-12-01) — step 9, Bestiary: done.** 67 World Beings rebuilt from pp.372–396 with the system's own importer; Licenses taken from the 2.2 Job Yantras (124 of 127); the importer reads the 2.2 stat-block layout; the reference pack holds the 2.2 encounter tables, the Instant Basic template, Gambits and the two Discovery tables. **All nine steps are done.**
- Readings (0.3.11): **Sidhi gates.** "[0+]" is every version, "[3+]" Sidhi 3 and up, "[0]" the Sidhi 0 version only, "[3/5]" those two. **Stacked armor.** The Soldier at Sidhi 3 / 5 wears the Kongo plate and the San Tou Liu Bi: both Soaks are added on the Torso (4). **Licenses** are matched to the Job Yantra of the same name and kind; Calamity and Mahakali are on no Board and are made from the stat-block text. A cost printed "✹/✹✹" is charged at the lower figure. Licenses arrive un-internalized, with the card's Meridian recorded. **Printed Speed** other than 4 (seven entries, e.g. Knight Demon 5) is kept in the notes; the sheet works Speed out itself. **Step 1** printed for Move 1 stays in the notes (the sheet gives 0). **Names as printed.** The Capitalist's "LIE IN THE FACE OF GOD" is kept as an Esoteric Cultivation; the encounter tables say "Hound", "Stone Glatisant" and "Sorcerer" where the entries are Warhound, Fury Glatisant and War Sorcerer. **Short blocks.** The four short Goblin blocks of 2.1 are not in 2.2. **Gambits** are predetermined READY Ticks (p.243); no entry prints its own list, so none is set. **Removed.** The 3d6 Traits, 2d6 Gambits and nine Templates of the earlier player-facing book are not in 2.2 and left the pack. **Not imported:** Esoteric Anomaly (pp.358–359) and Reward (p.366) tables.
- Readings (0.3.10): **Unchanged text.** Weapon Modifiers, Profiles, Ammunition and Material Grades (pp.326–329) and nearly every card on pp.320–341 are word-for-word 2.1 (2.1 p.N = 2.2 p.N + 134); only the listed cards differ. pp.330–331 have no text layer and were read from the rendered pages. **Job Gear price** is the Board tile's; the two Talisman cards print 100♄ a sheet. **Asuri Kalikhadga** "CRUSH DAMAGE" is read as the damage type (Impact), not the CRUSHING Mod. **Houyi Tonggong** +1 damage is its flaming ammunition; MORPH X is any ranged Profile without AUTO. **Revolt Suit** covers Torso + Arms (2.1: every Part). **Immanent White Robes** print one ⛨ and no Parts: Torso and Arms kept from 2.1. **Shrine Raiments** +1 Max Flame is recorded, not applied. **Adamantite Shell** (500 kg, weightless while enfolded) is entered at 0 kg. **Dragonsteel** Gauntlet, Helm and Plate are printed on the Greaves card with price N/A: they come with that License at no extra cost. **Chakra Pill** "max 1/Day" is not tracked. **Fuel** durations and side effects are in the item text, not tracked. **Armor Mods** "once per Tick" is a reminder, not enforced.
- Readings (0.3.9): **Opposed or not.** A Magick is Opposed when its printed Check has a "vs."; 11 of the 43 are. Two print it in brackets (Flux "(or vs. PHYS + THEWS)", Solace "(vs. HRT + STILLNESS if unwilling)"): those default to Unopposed and the dialog's tick box switches them. Magicks that deal damage but print no "vs." (Scour, Carve) roll against DEMAND. **Mudras** are counted from the printed chain; Ing Kung Dharani prints none and is DEMAND 1. **Countermagick.** "The original caster burns the required Flame anyway": Burn and Install costs are both burnt and nothing is Installed. A tie leaves the Magick standing ("if the countermagicker wins"). The caster's side is rolled with the Magick's Cultivation. **Broken cast.** The book gives no new READY; it stays on the Cast Tick. **Declaring** is not refused during Recovery, because a Flash lets her Act then. **Fizzle** still takes the Act: Recovery is added. **Moving while casting** no longer costs dice; Basic Move is shown halved and not enforced. The 2.1 Potency field is unused.
- Readings (0.3.7): **Wage Tier by Class.** Sutra 7 says "find out your Wage Tier according to your Class", but no Class → Wage Tier table is printed; the wage shown is the Job's own (pp.110–114 and each Board page). **Basic and Advanced (corrected in 0.3.8, user reading).** Every Class takes a Basic Job; "if Petit-Bourgeois or higher, choose an Advanced Job" is in addition. The Advanced Job's Barang is the one ingested and the Basic Job's is carried. **Sutra 9** is offered to every Class; a Class with a Basic Job keeps it, the Advanced Job's Barang is the ingested one. "Begin with 46 Foundation" sets Foundation to 46 (or the XP spent, if higher) and gives no XP to spend; the Sidhi stays 0 (Sidhi 1 needs 50). **First License** is the Board's ★ tile, since p.115 allows no other first tile; Sutra 9's second License must touch it. **Stars.** A License above the Job Cultivation can be chosen (the Board has no Star gate) and is flagged; the sheet will not activate it (p.108). **Macca.** Free Licenses come with their Yantra or Gear. For Licenses bought with XP the tool does not take the list price from the starting Macca; it leaves a note for the Intercessor. **Class Assets.** "Capital ✦✦ then ✦✦✦✦ to buy" is read as a free Capital at that rating plus that many Stars to buy. **Proletariat sector.** p.59 says to roll the Basic Job to find the sector; the 2.1 d6 sector table is gone. **Assets.** XP for Assets stays at 4 × the rating as p.198 prints it. Jade Complexion Beauty is ✦–✦✦✦ and Python Grip ✦✦ as printed.
- Readings (0.3.5): **Job Status** of a Basic Job is taken from the heading it is printed under, which follows the d66 tens digit (1 State, 2–4 Registered, 5 Unregistered, 6 Illegal); the Chemist (1–3, 3♄) is under State Jobs. **Yantra price.** p.110 prints 10♄ for Registered although p.107 says a Registered Cultivator pays the full fees; p.110 is followed. **Yantra Manual.** Half of 5 XP is charged as 3. **OJT** is given once per Barang item, on the first ingest that can raise the Cultivation; a Cultivation already at ✦✦✦ or more gets nothing. **Advanced Job Cultivation.** "One star in the Job's Cultivation" on first ingest is applied only when the Cultivation is not yet on the sheet. **Wage.** Only the printed daily figure is paid; "+ cuts", "+ bounties", "+ Pouches", pill margins and the like are left to the table, and the Asuri bench pay (3♄) is shown as a note. **Meridian and timing.** Basic Yantras print neither: they go into any opened Meridian and show no timing; ✹ is read as a burnt Flame and ❂ as an installed one, as on the Advanced Job cards. One Barang is ingested at a time, as before. Three words the page layout joins were repaired (Seal-Hornet, Owl-Moth, fear-sweat); "use thing alongside" in Silk Tide is corrected to "use this alongside".
- Readings (0.3.4): **Stars.** A tile's price fixes its Stars (150 / 500 / 2,000 / 5,000 / 10,000♄ for ✦ to ✦✦✦✦✦). Two cards disagree with their Board: Dracontine *Wyrm Tooth* (card ✦, Board ✦✦ at 500♄ → ✦✦) and Metomian *Adamantite Shell* (card ✦✦✦✦✦ at 10,000♄, Board row read as ✦✦✦✦ → ✦✦✦✦✦). **Nezha.** Its Board (p.169) is a picture; the nine tiles were read from the rendered page and typed into the parser. **Job Status** is not printed in text for Luciferian, Metomian, Nezha and Techgnostic; those Boards show none. Fangshi are "often" and Zhongkui "typically" Registered; recorded as Registered. **Ing Kung Dharani** prints no Mantra or Mudra and is "Cast 33 [Ritual 8 Hours]". **Flame cost.** A partner's Flame ("❂ + partner's ❂") and an alternative ("✹ or ✹✹") are charged at the lower figure; the card text carries the rest. **Cultivation Stars.** The Board lets a License be taken below the tile's Cultivation Stars and warns; activation still needs the Cultivation at those Stars (p.108: coded to be inaccessible until the Cultivation is reached). **Names.** Card titles hidden by the page art are taken from the Board. Samadhi lines that open with a bracket ("[✦✦✦] …") are kept as printed. **Items on the sheet count as Licensed** so 2.1 characters keep their Boards without spending XP again; this is a conversion aid, not a book rule.
- Readings (0.3.2): one Yantra to a Meridian is inferred (p.107: a failed Soul Surgery "destroys the old Yantra, empties the Meridian"); the sheet warns and does not block. The four starting Meridians cannot be closed. Temp Flame behind an Install is tracked as a total, not per Yantra, so with several Installs the Release returns Temp Flame first. Gaining Temp Flame past 3 adds Scorch and reminds the table to roll the Deviation Check; it does not roll it.
- Readings (0.3.1): **Break** is applied to the main Hit only ("steer the main Hit"); "repeatable" is not given a second use. **Split** to "a second Part": the player may name the Part (the p.241 example names the R Arm) or roll it; a rolled Split re-rolls a Part already struck. **Press** adds to the main Hit only. **Knockback** is no longer something Strikes buy. A defender who evades or is Off-Balanced may still Flurry (the book gives the Flurry to "the Winner"). The maneuver Starter makes the next Kill The Buddha continuation 1 of 2. **Off-Balanced** −2 is applied to every Kill The Buddha Check while the condition is set, not only the next one, because the condition is cleared by hand. Samadhi's 10 Ticks, the Stun's 3 Ticks and Off-Balanced "until next READY" are not timed by the tracker. Resisting a Combat Maneuver while Stunned is allowed with full dice (the book halves "defense dice in Kill The Buddha").
- Readings: "SPEED (Base Speed + Speed Modifiers, minimum 3)" is applied to the total, so a −1 modifier still gives 3. The first READY uses the total Speed, following the p.241 example (Speed 5 with a Sword, d6 of 1, READY on Tick 6).
- World Beings built from 2.1 stat blocks keep their stored HP bonus, which was measured against 7 + PHYS + Sidhi, so they now show 2 HP less per Part than the 2.1 print. The 2.2 template on p.110 (Parts HP 7 at Sidhi 0 with PHYS 2) agrees with the lower figure. New imports of a printed block still land on the printed HP.

## Open points

- **Existing characters.** Their HP and Speed change by formula at step 1; stored Flame maximum needs the sheet button. 2.1 Licenses stay on the sheet but will not match a Board tile until step 4; proposal: keep them usable and mark them "2.1 entry".
- **Live games.** Steps 1–2 change numbers under running characters as soon as they are on the test server.
- **Second and third Jobs for XP (0.2.48).** Done in 0.3.7: Barang ✦ free, further Stars 3 × the new rating, Licenses 10 XP in Board order.
- **Starting Sidhi step (0.2.47).** Done in 0.3.7: the custom-XP option stays, and Sutra 9 is a tick box on the Job & Wage step.
