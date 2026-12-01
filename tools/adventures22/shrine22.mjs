// Shrine of the Black Bodhisattva 2.2 (adventure, 25 pp): its World Beings and treasures, for the compendiums (0.3.13).
// World Beings go into data/bestiary-21.json under the folder "Shrine of the Black Bodhisattva"; treasures into data/goods-21.json
// under a folder of the same name. The adventure prints its own stat-block layout, so each block is typed in below in the Rules 2.2
// Bestiary layout (p.371) with the adventure's numbers, and read by the system's own importer. Idempotent: it replaces its own entries.
// Run it after gen_bestiary.mjs and patch22.py.   Usage: node tools/adventures22/shrine22.mjs      (from the repository root)
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {parseWorldBeings21} from '../../scripts/worldbeing-import21.mjs';
import {defaultItemIcon} from '../../scripts/item-icons.mjs';

const NAME = 'Shrine of the Black Bodhisattva', SYSTEM = '10kswordsfoundry';
const uid = (...parts) => createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 16);
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const source = page => `${NAME} 2.2, p.${page}`;
const load = pack => JSON.parse(readFileSync(`data/${pack}.json`, 'utf8'));
const save = (pack, data) => writeFileSync(`data/${pack}.json`, JSON.stringify(data, null, 1) + '\n');
const mine = doc => doc.flags?.[SYSTEM]?.adventure22?.name === NAME;

// ---------------------------------------------------------------------------------------------------------------- treasures
const goods = load('goods-21'), weapons = load('weapons-21'), armor = load('armor-21');
const NO_COVER = {rleg: 0, lleg: 0, rarm: 0, larm: 0, torso: 0, head: 0};
const NO_USE = {enabled: false, apCost: 0, health: 0, burntArdor: 0, morale: 0, allHealth: false, allBurntArdor: false, tempFlame: 0, flashReset: false};
const price = n => n ? `${n.toLocaleString('en-US')} ♄` : 'N/A';
const head = (rarity, kind, weight, cost) => `<p><strong>${rarity[0].toUpperCase()}${rarity.slice(1)} ${kind}${weight ? ` · ${weight} kg` : ''} · ${price(cost)}</strong></p>`;
const flags = page => ({[SYSTEM]: {rules21: {pack: 'goods-21'}, adventure22: {name: NAME, page}}});
const gear = (name, page, rarity, kind, weight, cost, text, use = {}, note = '') => ({name, type: 'gear', img: `systems/${SYSTEM}/assets/icons/gear.svg`,
  system: {description: `${head(rarity, kind, weight, cost)}<p>${text}</p>${note ? `<p><em>Catalog note: ${note}</em></p>` : ''}`, source: source(page), rarity, quantity: 1, slots: 1, magCost: cost, equipped: false, gearSlot: 'carry',
    tags: `2.2, Adventure, ${NAME}, ${kind}`, r21: {coverage: {...NO_COVER}, morale: 0, weight}, consumable: {...NO_USE, ...(Object.keys(use).length ? {enabled: true, ...use} : {})}}, effects: [], flags: flags(page)});
const weaponLike = name => structuredClone(weapons.items.find(item => item.name === name));
function weapon(name, page, like, rarity, kind, weight, cost, mods, text, note = '') {
  const base = weaponLike(like), system = base.system;
  for (const key of Object.keys(system.r21.mods)) system.r21.mods[key] = mods.includes(key);
  Object.assign(system.r21, {damageBonus: 0, ferocious: 0, shield: 0, reach: 0, affinity: '', grade: '', morph: '', weight});
  Object.assign(system, {description: `${head(rarity, kind, weight, cost)}<p>${text}</p>${note ? `<p><em>Catalog note: ${note}</em></p>` : ''}`, source: source(page), rarity, magCost: cost, tags: `2.2, Adventure, ${NAME}, Weapon`});
  return {name, type: 'weapon', img: base.img, system, effects: [], flags: flags(page)};
}
const TREASURES = [
  gear('The Panacea', 21, 'prestige', 'Consumable', 0.1, 0, 'When ingested: restore all HP to every Part, recover all burnt Flame, cure all poisons and ailments; a Cleaved Part regrows. It is rendered from the shintai: drinking it is cannibalism. Gain the Heart Attachment "The Screaming Inside"; each night, HRT + STILLNESS (Demand 2) or lose 1 max Morale (min 1) until the dead inside are freed (an exorcism or a funeral rite).',
    {allHealth: true, allBurntArdor: true}, 'Using it from the sheet heals every Part and recovers all burnt Flame. The Attachment, the nightly Check and a regrown Part are the table\'s to apply.'),
  gear('The Black Bodhisattva', 21, 'prestige', 'Relic', 2, 0, 'The Deathless Sidhi; the engine of the Stilling. Refine: 20 XP; fence: 10,000♄ to a Sect. Taking it breaks the Stilling (see The Trap, p.22). Destroying it ends the Stilling without the score.', {},
    'The adventure prints three fence prices: 1,000,000♄ (p.4), 10,000♄ to a Sect (p.21) and 100,000♄ (p.22). No price is set on the item.'),
  gear('The Lunar Eye', 21, 'prestige', 'Esotery', 0.1, 0, 'Eat it: see INTRA-INTs and Lunarfolk permanently (SUSURRATION sense), +1 max Morale, but one Part of your choice permanently loses 2 max HP (a finger, a toe, an eye necrotizes). Install it: permanent spirit sight, cannot be Ambushed, −1 die to FACE Checks against those who see the silver eye. Refine: 20 XP. Dropped by Senzen if she is slain.', {},
    'Nothing is applied by the sheet; change max Morale and the Part by hand.'),
  gear('The Lunar Elixir', 21, 'prestige', 'Consumable', 0.1, 0, 'Drink: +1 PHYS, +1 MOT, +1 HRT, +2 max Flame, heal all HP; Alignment becomes Absolutist; gain the Heart Attachment "The Moon\'s Dream." One-way. The Fray drinks it if reduced to Phase 2. Hidden in the Mentra shrine\'s secret compartment (p.16).',
    {allHealth: true}, 'Using it from the sheet heals every Part. The Cores, max Flame, Alignment and Attachment are changed by hand.'),
  weapon('Metorangya Monkstaff', 14, 'Rattan Stick', 'prestige', 'Bludgeon', 2, 0, ['holy', 'ritual', 'thundering'], 'HOLY ✦ RITUAL ✦ THUNDERING. +1 damage against Pseudognostics and Mad Death Mendicants. It lies before the shattered statue in the secret shrine. Worth about 50,000♄ to the right buyer (p.23).',
    'Bludgeon Profile (Physique + 1 crush, +2 SPD, innate CRUSHING). The +1 against Pseudognostics and Mad Death Mendicants is added by hand. No Grip or Material is printed; Haft is assumed.'),
  weapon('HAECO Foldblade', 21, 'Kalis', 'common', 'Sword', 0, 1200, ['concealable'], 'CONCEALABLE. Carried by the Capital Knight (p.17): 5 cut/pierce at 1 m in her hands.',
    'Sword Profile. No rarity, weight or Grip is printed; Common and Hilt are assumed.'),
  gear('Abbot of the Moon Stole', 21, 'prestige', 'Accessory', 0, 500000, '+4 max Flame; once a day, after casting, enter Samadhi without a Check. Worn by Fray Xozanji. Worth about 500,000♄.', {}, 'The +4 max Flame is not applied by the sheet. No weight is printed.'),
  gear('The Ledger of the 1,001st Harvest', 14, 'enhanced', 'Esotery', 0.5, 10000, 'Evidence: the Guild\'s corpse-buy ledger with Xozanji\'s signatures. +3 dice as a Heart-level leverage against the Clergy or the Guild; 100,000♄ from the Union.'),
  gear('Prime-Mend Bandage', 10, 'common', 'Consumable', 0.1, 100, 'Heal 1 HP to one Part.', {health: 1}),
  gear('Adarna Potion', 13, 'uncommon', 'Consumable', 0.1, 300, 'Heal 2 HP to one Part.', {health: 2}),
  gear('Talisman Paper: Fire', 11, 'common', 'Talisman', 0.01, 20, 'Apply to a weapon as an Act: for 1 minute it gains [BLAZE] — 2-in-6 to set the target Aflame.'),
  gear('High-Grade Shard', 16, 'rare', 'Magicite', 0.1, 200000, 'Feeds 2 XP when refined. Two lie on the Mentra shrine.', {}, 'No rarity is printed; Rare is assumed. Refining follows Rules 2.2 pp.200–201.'),
  gear('Supreme-Grade Shard', 14, 'rare', 'Magicite', 0.1, 300000, 'Feeds 3 XP when refined. On the coffee table in the Scriptorium.', {}, 'No rarity is printed; Rare is assumed. Refining follows Rules 2.2 pp.200–201.'),
  gear('Lune Key', 9, 'common', 'Key', 0, 0, 'One of two crescent keys: #1 in the Cloister desk\'s talisman cache (p.11), #2 in the alms-bowl at the Oratory altar\'s foot (p.13). Together they form the double crescent that opens the Scriptorium\'s south door to the Ossuary.'),
  gear('Hospital Ledgers', 10, 'common', 'Evidence', 0, 200, 'The names of the dead, hidden in the Ward. Worth +1 leverage in a Change God\'s Mind against the Clergy, or 200♄ to the right buyer.'),
  gear('Pseudognostic\'s Sermon', 13, 'common', 'Evidence', 0, 1000, 'The Fray\'s own notes, hidden in the Oratory. Worth +2 dice to learning his hours and 1,000♄ to the right Nent.'),
  gear('Chapel Sedative', 10, 'common', 'Drug', 0, 0, 'From the Ward\'s drug cabinet. MND + MATERIAL GNOSIS (Demand 2) to identify it. It can be used on the guards, the incense, or the Fray\'s wine.'),
  gear('Lock of Senzen\'s Hair', 16, 'common', 'Leverage', 0, 0, 'In the Mentra shrine\'s secret compartment: a leverage to sway the Fray.'),
  gear('TTC People\'s Kiem 592 (key and registration)', 11, 'uncommon', 'Vehicle', 0, 12000, 'Xozanji\'s car, parked on the free road: a four-seat autocarriage; object Parts 30 Durability each; Speed 6 on the road. The getaway. The key and registration are a secret of the Cloister.'),
  ...[['Magick Manual: Eskatonian "Scour"', 13, 'Scour', 'Black Sorcery ✦✦', 'On the Oratory altar.'], ['Magick Manual: Eskatonian "Scathe"', 14, 'Scathe', 'Black Sorcery ✦', 'In the Scriptorium bookshelf.'],
    ['Technick Manual: Mendicant "Vajra Strike"', 14, 'Vajra Strike', 'Vajra Fist ✦', 'In the Scriptorium.'], ['Magick Manual: Immanent "Balm"', 16, 'Balm', 'White Sorcery ✦', 'In the Ossuary.']]
    .map(([name, page, yantra, stars, where]) => gear(name, page, 'uncommon', 'Yantra Manual', 0, 0, `${where} A Yantra Manual for ${yantra} (${stars} as the adventure prints it, p.21). These are Yantras that can be slotted in, but cause Deviation Checks: having the License does not automatically mean having access to it.`, {},
      `The Yantra itself is in the "2.2 Job Yantras" compendium. With a Manual a License costs half the XP (Rules 2.2 p.106): tick the Manual box when taking it.`))
];
// The Capital Armor Set is a Fashion item, built on an armor card's fields.
{
  const base = structuredClone(armor.items[0]);
  Object.assign(base.system, {description: `${head('common', 'Armor Set', 0, 20000)}<p><strong>Soak:</strong> Torso 3 · Limbs 2 · Head 2</p><p>Black carbon steel, the helmet featureless. Worn by the Capital Knight (p.17).</p><p><em>Catalog note: No rarity or weight is printed; Common is assumed.</em></p>`,
    source: source(21), rarity: 'common', magCost: 20000, tags: `2.2, Adventure, ${NAME}, Armor`, r21: {coverage: {rleg: 2, lleg: 2, rarm: 2, larm: 2, torso: 3, head: 2}, morale: 0, weight: 0}});
  TREASURES.push({name: 'Capital Armor Set', type: 'fashion', img: base.img, system: base.system, effects: [], flags: flags(21)});
}
const itemFolder = {_id: uid('folder', 'goods-21', NAME), name: NAME, folder: null, type: 'Item', sorting: 'a', sort: 900000, color: null};
goods.folders = [...goods.folders.filter(folder => folder._id !== itemFolder._id), itemFolder];
goods.items = [...goods.items.filter(item => !mine(item)), ...TREASURES.map((item, index) => ({_id: uid('shrine22', 'item', item.name), ...item, folder: itemFolder._id, sort: index * 1000}))];
if (new Set(goods.items.map(item => item._id)).size !== goods.items.length) throw new Error('Duplicate item id');
save('goods-21', goods);

// ------------------------------------------------------------------------------------------------------------ World Beings
// Each block: the adventure's numbers in the Rules 2.2 Bestiary layout. Sidhi is printed for three of them; for the others it is
// read from Flame = 1 + Sidhi (the Part HP agrees each time). `notes` holds what the layout has no place for.
const BLOCKS = [
  {page: 10, notes: ['Disposition: Violent.', 'Gambits: 3... 7... 11... 15... 19... 23... 27... 31...', 'No Morale. The man on the bed (p.10) rises as a Wandering Dead with 2 fewer HP per Part.'], gambit: [3, 7, 11, 15, 19, 23, 27, 31], text: `WANDERING DEAD ✦ exdead SIDHI 0
Move 2 · Dash 4 · Step 1
Speed 4 · Flame 1
Parts HP 7
WEAPONS
EMPTY HAND (4d) · 2 crush · 1m
CORES
PHYS 2 · MOT 2 · WIT 1 · MND 1 · HRT 2 · FAC 1
CULTIVATIONS
BEAST SHRINE 2 · THEWS AND SINEWS 1
TRAITS
REANIMATED — Immune to Bleeding, poison, Stun, and social effects; no Morale; cannot be reasoned with. Collapses when 3 Parts are Disabled or its Head is Cleaved.`},
  {page: 12, notes: ['Printed as [LEVEL 3].', 'Disposition: Friendly (2d6 = 9).', 'Attachments: Heart "The orphanage — a home." Firm "My dog-half is still me." Held "The Fray will come back for me."', 'Want: the Panacea, so she can walk again.', 'Drops the Lunar Eye if slain.'], text: `SENZEN, THE FORSAKEN DAUGHTER ✦ beast-man SIDHI 1
An orphan the Fray took "as an act of kindness". She does not fight back.
Move 4 · Dash 8 · Step 2
Speed 4 · Flame 2 · Morale 6
Parts HP 10
WEAPONS
BEAST CLAWS (8d) · 6 crush · 1m
CORES
PHYS 4 · MOT 4 · WIT 2 · MND 1 · HRT 3 · FAC 2
CULTIVATIONS
DEVIL BEAST 4 · BEAST SHRINE 3 · THEWS AND SINEWS 3 · ADAMANCE 2 · STILLNESS 2
LICENSES
MANANANGGAL TECHNIQUE (Technick · Spine · ❂) — Install [Act]; splits at the waist; upper body flies at double Basic Move (8m), up to a 120m tether from her lower half; any attack against her stationary lower body damages her directly (0 Defense if found).
ASWANG FANG (Technick · Liver · ❂) — On Hit [❂] / Reflex [Uninstall & Burn]; drawing blood injects [FANG] (+1 damage from all sources; purge PHYS + ADAMANCE vs. HRT + DEVIL BEAST).
TRAITS
BEAST-MAN — Her Empty Hand is [CRUSHING] and deals +2.
DOES NOT FIGHT BACK — She does not fight back.
BERSERK — At 3 Disabled Parts her Beast half takes over until pinned or the Panacea is used.`},
  {page: 13, notes: ['Two to six sleepwalk through the Oratory. Waking one wakes all.', 'Soak 0.'], text: `PSEUDOGNOSTIC ✦ human SIDHI 2
Move 2 · Dash 4 · Step 1
Speed 4 · Flame 3 · Morale 8
Parts HP 9
CORES
PHYS 2 · MOT 2 · WIT 2 · MND 3 · HRT 4 · FAC 1
CULTIVATIONS
SUSURRATION 3 · STILLNESS 3 · BEAST SHRINE 1 · THEWS AND SINEWS 1
LICENSES
SEARING GNOSIS (Technick) — CHECK 7d vs. the target's HRT + STILLNESS. Deal 2 Morale loss. If Shattered, their mind joins the Choir (an exorcism can still fetch them back).`},
  {page: 15, notes: ['Printed: SIDHI 1 · FLAME 4 — SPEED 5. No Move is printed.', 'Disposition: Neutral.', 'Attachments: Heart "An honorable death." Held "My mask."', 'Sundang: +1 vs Limbs.'], text: `ARMOR GHOST ✦ ghost SIDHI 1
Speed 5 · Flame 4
Parts HP 9
ARMOR
GHOST ARMOR — All Soak 3
WEAPONS
SUNDANG (6d) · 4 cut · 1m
RECTANGLE SHIELD (6d) · 3 crush · 1m
CORES
PHYS 3 · MOT 3 · MND 2 · WIT 3 · FAC 2 · HRT 4
CULTIVATIONS
BEAST SHRINE 3 · THEWS AND SINEWS 2 · STILLNESS 2 · SUSURRATION 2
TRAITS
GHOST — Cannot be grappled; ignores Bleeding, poison, Stun; destroyed at Morale 0.
HONOR-BOUND — Accepts a single duel.
EXORCISM — HRT + SUSURRATION, Demand 1, Goal 4, Limit 7: success shatters it (its armor and Sundang are salvage; the chapel's Stilling gutters).`},
  {page: 15, notes: ['Printed: PARTS 10 each · SIDHI 1 · FLAME 4/4 · SPEED 4 · BASIC MOVE 2m.', 'Disposition: Violent. No Morale.'], text: `SAGE OF CORPSES ✦ exdead SIDHI 1
Move 2
Speed 4 · Flame 4
Parts HP 10
WEAPONS
RITUAL KNIFE (3d) · 2 cut (cut/pierce) · 1m · RITUAL
CORES
PHYS 2 · MOT 2 · MND 3 · WIT 2 · FAC 1 · HRT 4
CULTIVATIONS
BLACK SORCERY 3 · SUSURRATION 2 · STILLNESS 2 · BEAST SHRINE 1
LICENSES
SCATHE (Magick · ✹ · Cast 3) — BLACK SORCERY ✦✦; MND + BLACK SORCERY vs. Dodge; 20m, 2m radius, 3 BLAST + Aflame.
SCOUR (Magick · ✹ · Cast 2) — BLACK SORCERY ✦✦✦; MND + BLACK SORCERY; 20m; a 3m-wide, 3m-tall pillar of solid ice (DR 30); targets inside who fail DEMAND 3 MOT + THEWS are encased (Control on all Parts until broken free).
TRAITS
EXDEAD — Immune to Bleeding, poison, Stun, and social effects; no Morale.
DARKFLAME — If its SCATHE Charge is broken, it explodes in Dark Flame, dealing 4 blast damage to all in 3m radius and setting aflame. Loses SCATHE for the night.`},
  {page: 15, notes: ['Printed: PARTS 14 HP each · SIDHI 1 · FLAME 4 · SPEED 6: BASIC MOVE 1m · DASH 3m.', 'Disposition: Violent.', 'Ultra Greatknife: Saber, COLOSSAL, FEROCIOUS 2.'], text: `TWINLORD GIANT DEMON ✦ demon SIDHI 1
Move 1 · Dash 3
Speed 6 · Flame 4
Parts HP 14
WEAPONS
ULTRA GREATKNIFE (9d) · 9 cut · 1m · profile saber · COLOSSAL · FEROCIOUS 2
CORES
PHYS 5 · MOT 2 · MND 1 · WIT 2 · FAC 1 · HRT 4
CULTIVATIONS
BEAST SHRINE 5 · THEWS AND SINEWS 4 · ADAMANCE 3
TRAITS
SIZE 2 — +3 max HP per Part; others are −2 dice to Knockback/Knockdown it; it cannot be Juggled.
BLINDED — Perceives only within 3m.
ADAMANT — Cannot be Stunned.
MURDERER — Never checks Morale.
DEMON — Demon.`},
  {page: 17, notes: ['Disposition: Neutral; turnable with a Risk-level Change God\'s Mind (p.16).', 'Attachments: Heart "The Abbot — he saved me." Firm "My oath to the RNC." Held "My armor."', 'Shares her armor, Foldblade, shield, 1,000♄, and a d6 × 100♄ purse.', 'Rectangle Shield: +0 SPD, COVER.'], text: `CAPITAL KNIGHT ✦ human SIDHI 1
A warrior in black carbon steel, helmet featureless.
Move 3 · Dash 7 · Step 1
Speed 5 · Flame 2 · Morale 6
Parts HP 10
ARMOR
CAPITAL ARMOR SET — Limbs/Head Soak 2 · Torso Soak 3
WEAPONS
HAECO FOLDBLADE (8d) · 5 cut (cut/pierce) · 1m
RECTANGLE SHIELD (8d) · 4 crush · 1m
CORES
PHYS 4 · MOT 3 · WIT 3 · MND 2 · HRT 3 · FAC 2
CULTIVATIONS
BEAST SHRINE 4 · ADAMANCE 3 · PLUTOMANCY 3 · MANDATE OF HEAVEN 2 · STILLNESS 2
LICENSES
COIN TOSS (Technick · ✹) — Throw a coin up to 12m; CHECK PLUTOMANCY 3 + FAC 2 = 5 dice vs. the target's WIT + STILLNESS; on a win the coin inflicts Stunned (+3 Ticks), she swaps places with it, and makes a free KILL THE BUDDHA against the Stunned target.
GILD SLASH (Technick · ✹✹) — Spend 1,000♄: her weapon gains [FEROCIOUS 2] and +2 damage for 3 minutes.
TRAITS
MILITARY STANDARD — +2 dice on discipline, rank, and formation.
HOLLOWED — If she or the Abbot is wounded in her sight, −1 die on her next Check.`},
  {page: 19, notes: ['Printed: Flame 4/4 (max 8 with his stole).', 'Empty Hand (MOON DANCER): attacks use HRT: HRT 5 + BEAST SHRINE 2 (7d) · 5 crush + 1 true.', 'Disposition: Neutral.', 'Attachments: Heart "Mentra\'s dream of the Moon." Firm "My Enlightenment — the Actuarian is my body." Held "The orphans are specimens."',
    'Swaying him: a Ruin-level Change God\'s Mind. Success turns him Violent, but he falters: −2d Defenses and −1 die to his Phase 1 attacks for the fight.', 'The Rite of the Seventh Arm (p.18): Demand 5 · Duration one hour · Goal 12 · Limit 3; MND + BLACK SORCERY (8 dice) each hour.', 'Carries the Panacea, the Lunar Elixir and the Abbot of the Moon Stole.'], text: `FRAY XOZANJI ✦ human SIDHI 3
A fervent devotee of the Witch Immortal Mentra.
Move 3 · Dash 5 · Step 1
Speed 4 · Flame 4 · Morale 10
Parts HP 10
WEAPONS
EMPTY HAND (7d) · 5 crush (+1 true; MOON DANCER, attacks use HRT) · 1m
CORES
PHYS 2 · MOT 3 · WIT 3 · MND 4 · HRT 5 · FAC 2
CULTIVATIONS
BLACK SORCERY 4 · SUSURRATION 4 · STILLNESS 4 · DEVIL BEAST 3 · VAJRA FIST 3 · SUCCOR AND TRIAGE 3 · BEAST SHRINE 2
LICENSES
SCATHE (Magick · ✹ · Cast 3) — BLACK SORCERY ✦✦; MND + BLACK SORCERY vs. Dodge; 20m, 2m radius, 5 BLAST + Aflame.
SCOUR (Magick · ✹ · Cast 2) — BLACK SORCERY ✦✦✦; MND + BLACK SORCERY; 20m; a 3m-wide, 3m-tall pillar of solid ice (DR 30); targets inside who fail DEMAND 5 MOT + THEWS are encased (Control on all Parts until broken free).
FULM (Magick · 0 Flame · Cast 1) — BLACK SORCERY ✦; MND + BLACK SORCERY vs. Dodge; 10 × Black Sorcery (40m) bolt; 2 BLAST.
VAJRA STRIKE (Technick · ✹) — VAJRA FIST ✦; Empty Hand; On Hit, choose 1: 2 BLAST at end of next Tick's Steps, Aflame, or 4 + Sidhi m Knockback.
MANANANGGAL TECHNIQUE (Technick · Spine · ❂) — DEVIL BEAST ✦✦; Install [Act]; splits at the waist; upper body flies at double Basic Move (6m), up to a 120m tether from his lower half; any attack against his stationary lower body damages him directly (0 Defense if found).
TRAITS
MOON DANCER — Attacks use HRT; a Lunarfiend rides him.
MAD DEATH MENDICANT — +2 dice to SUCCOR AND TRIAGE on the dead.
ABBOT OF THE MOON — +4 max Flame; once a day, after casting, enter Samadhi without a Check.
PHASES — When 3 Parts are Disabled or a Part is Cleaved, he spends his next Act drinking the LUNAR ELIXIR: he becomes the Actuarian, all Cleaved and Disabled Parts return to 1 HP, and then he heals 3 HP on every Part.`},
  {page: 20, notes: ['Phase 2 of Fray Xozanji. Printed: flight 4m · Soak 0.', 'Disposition: Absolute; he does not negotiate in Phase 2.', 'Lunar Enlightenment Code: LUNAR HOLLOW SUTRA ✦✦✦; Mantra TA BI SA BI; Mudras Dragon → Wisdom → Thunderbolt; CHARGE 8.'], text: `XOZANJI, ACTUARIAN OF THE MOON IMMORTAL ✦ lunarfiend SIDHI 4
The Moon Actuarian, collector of ♄ for the infinite progress of the Moon.
Move 4 · Dash 7 · Step 2
Speed 4 · Flame 11 · Morale 11
Parts HP 12
CORES
PHYS 3 · MOT 4 · WIT 3 · MND 5 · HRT 5 · FAC 2
CULTIVATIONS
BLACK SORCERY 5 · SUSURRATION 5 · STILLNESS 5 · DEVIL BEAST 4 · VAJRA FIST 4 · BEAST SHRINE 3
LICENSES
LUNAR ENLIGHTENMENT CODE (Magick · ✹✹ · Cast 8) — LUNAR HOLLOW SUTRA ✦✦✦; TA BI SA BI | Dragon → Wisdom → Thunderbolt; CHECK HRT 5 + SUSURRATION 5 = 10 dice vs each target's HRT + STILLNESS; CHARGE 8; every being within 20m not of his Alignment (Facsist) suffers 1 Morale Loss and 1 true damage to the Head.
HOLY MOON SCYTHE (Magick · ✹✹) — Summon a [PRESTIGE] [HOLY] [REACH 2] CLEAVER (3m reach, 5 cut, +2 SPD, +1 vs INTRA-INTs).
TRAITS
LUNATIC — Parts he damages cannot be healed until he is destroyed or an exorcism (SUSURRATION, Demand 3) is performed on the wound.
DIVINE MIEN — His Self-Flame is 8+, celestial and otherworldly for 30 minutes.
SEVEN ARMS — He can hold the Scythe and cast.`}
];
const manifest = JSON.parse(readFileSync('system.json', 'utf8')), candidates = [];
for (const pack of manifest.packs.filter(p => p.type === 'Item' && p.name.endsWith('-21')).sort((a, b) => a.name.localeCompare(b.name)))
  for (const item of load(pack.name).items)
    candidates.push({...item, type: item.type === 'armor' ? 'fashion' : item.type, _importUuid: `Compendium.${SYSTEM}.${pack.name}.Item.${item._id}`, importPriority: 1, importSource: pack.label});

const bestiary = load('bestiary-21');
const actorFolder = {_id: uid('folder', 'bestiary-21', NAME), name: NAME, folder: null, type: 'Actor', sorting: 'm', sort: 100000, color: null};
const actors = [], report = [];
for (const [order, block] of BLOCKS.entries()) {
  const [{actor, warnings}, ...rest] = parseWorldBeings21(block.text, candidates);
  if (rest.length) throw new Error(`${actor.name}: more than one block read`);
  const id = uid('shrine22', 'actor', actor.name);
  const items = actor.items.map((item, index) => {
    const copy = structuredClone(item); delete copy._importUuid; delete copy.importPriority; delete copy.importSource; delete copy.folder; delete copy.sort;
    const itemId = uid(id, String(index), copy.name), system = copy.system ?? {};
    if (Object.hasOwn(system, 'equipped') && copy.type !== 'weapon') system.equipped = false;
    if (copy.type === 'weapon') system.ammoId = '';
    if (copy.name === 'Ultra Greatknife') { system.r21.mods = {...system.r21.mods, colossal: true}; system.r21.ferocious = 2; }
    if (copy.name === 'Rectangle Shield' && actor.name === 'Capital Knight') system.r21.mods = {...system.r21.mods, cover: true};
    if (copy.name === 'Lunar Enlightenment Code') Object.assign(system, {mantra: 'TA BI SA BI', mudra: 'Dragon → Wisdom → Thunderbolt', r21: {...system.r21, core: 'spi', skill: 'Susurration', bonus: 0}});
    if (copy.name === 'Ritual Knife') system.r21.mods = {...system.r21.mods, ritual: true};
    return {...copy, system, name: String(copy.name).trim(), img: defaultItemIcon(copy.type, copy.img) ?? 'icons/svg/item-bag.svg', _id: itemId, sort: (index + 1) * 1000,
      effects: (copy.effects ?? []).map((effect, e) => ({...structuredClone(effect), _id: uid(itemId, 'effect', String(e))}))};
  });
  // The layout takes one Soak figure per armor line; the Capital Armor Set prints Torso 3.
  if (actor.name === 'Capital Knight') actor.system.parts.torso.soakBase = 3;
  // With no Move line the importer repeats the stat line as lore.
  actor.system.notes = actor.system.notes.replace(/<p><em>Speed [^<]*<\/em><\/p>/, '');
  actor.system.notes += `<p><strong>${esc(source(block.page))}.</strong> ${block.notes.map(esc).join(' ')}</p>`;
  actors.push({_id: id, name: actor.name, type: 'npc', img: 'icons/svg/mystery-man.svg', folder: actorFolder._id, sort: order * 1000, system: actor.system, items, effects: [],
    prototypeToken: {name: actor.name, actorLink: false}, flags: {[SYSTEM]: {adventure22: {name: NAME, page: block.page, ...(block.gambit ? {gambit: block.gambit} : {})}, rules21: {pack: 'bestiary-21'}}}});
  report.push(`p.${block.page} ${actor.name}: ${items.length} items\n${warnings.map(line => `    - ${line}`).join('\n')}`);
}
bestiary.folders = [...bestiary.folders.filter(folder => folder._id !== actorFolder._id), actorFolder];
bestiary.actors = [...bestiary.actors.filter(a => !mine(a)), ...actors];
if (new Set(bestiary.actors.map(a => a._id)).size !== bestiary.actors.length) throw new Error('Duplicate actor id');
save('bestiary-21', bestiary);
console.log(report.join('\n'));
console.log(`${actors.length} World Beings and ${TREASURES.length} treasures from ${NAME}.`);
