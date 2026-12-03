import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PROFILES, GRIPS, WEAPON_MODS_21, PART_KEYS, derive21, itemWeight, consumableUse22, gainTempFlame22, ARMOR_MODS_21} from "../scripts/rules21.mjs";
import {consumableRecovery21} from "../scripts/sheet21.mjs";

// 0.3.10: the market catalogs are on Rules 2.2 (pp.312-341, Fuel p.201). The pack names keep "-21" so worlds keep their links.
const packs = {"weapons-21": "2.2 Weapons", "armor-21": "2.2 Armor", "consumables-21": "2.2 Consumables", "accessories-21": "2.2 Accessories", "ammunition-21": "2.2 Ammunition"};
const load = name => JSON.parse(readFileSync(`data/${name}.json`, "utf8"));
const all = Object.keys(packs).flatMap(name => load(name).items);
const byName = Object.fromEntries(all.map(item => [item.name, item]));

test("every market item compendium is registered under its 2.2 label", () => {
  const manifest = JSON.parse(readFileSync("system.json", "utf8"));
  const labels = Object.fromEntries(manifest.packs.map(pack => [pack.name, pack.label]));
  for (const [name, label] of Object.entries(packs)) assert.equal(labels[name], label);
  assert.deepEqual([labels["goods-21"], labels["assets-21"], labels["options-21"]], ["2.2 Market Goods", "2.2 Assets", "2.2 Cultivator Discovery"]);
});

test("catalogs hold every item of the 2.2 Gear chapter (pp.315-341, Fuel p.201) and the one-shot, with sources and folders", () => {
  for (const name of Object.keys(packs)) {
    const {folders, items} = load(name);
    for (const item of items) {
      assert.match(item._id, /^[a-z0-9]{16}$/);
      assert.ok(folders.some(folder => folder._id === item.folder), item.name);
      assert.ok(item.system.source && item.system.description, item.name);
      // Everything but the carried-over one-shot gear and Fangshi concoctions cites the 2.2 page that prints it.
      if (!/Red Kalpa Manuscript|playtest Sects/.test(item.system.source)) {
        assert.match(item.system.source, /^Rules 2\.2, p\.\d{3}$/, item.name);
        const page = Number(item.system.source.slice(-3));
        assert.ok(page === 201 || (page >= 320 && page <= 341), `${item.name}: p.${page}`);
        assert.doesNotMatch(item.system.description, /2\.1 p\.|2\.1 rulebook/, item.name);
      }
    }
  }
  for (const name of ["HaeCo Black Iron Saber", "TDF Feathersword", "VATAC Collapsing Lance", "MORTAR TD-7 Ruyi", "MORTAR Parabellum 9mm", "YEI Three Head Crown", "Heavenly Silk Vest",
    'VATAC Adamant Ballistic Breastplate "Kongo"', "Official's Coat", "YEI Heavy Duty Gloves", "SSA Red Eye Ring", "Silkspeaker Legs", 'VATAC Adamant Ballistic Greaves "Kongo"',
    "Clean Necktie", "ELIXIR Potion", "TMNI Stingray Tail", "Demon God Prayer Beads", "Fireshot", "Dart", "Acupoint Needles"]) assert.ok(byName[name], name);
  assert.ok(!byName["Demon God Black Sorcery Beads"], "renamed on the 2.2 card (p.340)");
  assert.equal(load("weapons-21").items.filter(item => item.name.endsWith("(profile)")).length, 13, "twelve Profiles and the Shield");
  assert.deepEqual(Object.keys(packs).map(name => load(name).items.length), [61, 26, 21, 12, 11], "2.2 adds the Acupoint Needles and six Fuels");
  assert.equal(load("goods-21").items.filter(item => !item.flags["10kswordsfoundry"].adventure22 && !item.flags["10kswordsfoundry"].survival22).length, 60, "24 goods + the 36 Common Market Items (adventure treasures and the Food & Cooking folder aside)");
  // Renamed items keep their compendium id, so a re-import updates them in place.
  assert.deepEqual([byName["ELIXIR Potion"]._id, byName["Clean Necktie"]._id].map(id => id.length), [16, 16]);
  assert.equal(byName["TMNI Blowgun"]._id, "3a44628652d08081");
});

test("weapons use valid 2.1 profiles, grips, Rate and ammo families", () => {
  for (const item of all.filter(item => item.type === "weapon")) {
    assert.ok(PROFILES[item.system.r21.profile], item.name);
    assert.ok(GRIPS[item.system.r21.grip] || ["empty", "shield"].includes(item.system.r21.profile), item.name);
    assert.deepEqual(Object.keys(item.system.r21.mods), Object.keys(WEAPON_MODS_21), item.name);
    if (item.system.source.startsWith("Rules 2.2")) assert.equal(item.system.r21.mods.artifact, false, `${item.name}: ARTIFACT is no longer printed`);
  }
  const ruyi = byName["MORTAR TD-7 Ruyi"].system;
  assert.deepEqual([ruyi.r21.rate, ruyi.r21.capacity, ruyi.r21.mods.auto, ruyi.ammoFamily], [3, 32, true, "gun"], "AUTO uses 3 bullets per Action (p.194); Capacity 32 (p.201)");
  assert.deepEqual([byName["MORTAR Parabellum 9mm"].system.r21.capacity, byName["AWW Magicite Onslaught Rifle"].system.r21.capacity, byName["MORTAR AT-CR Cudgel"].system.r21.mods.smashing], [12, 36, true]);
  assert.deepEqual([byName["MA Reaping Teppōkatana"].system.r21.ferocious, byName["TTC People's Kiem 592"].system.r21.ferocious], [2, 1]);
  assert.deepEqual([byName["TMNI Venom Balaraw"].system.r21.mods.toxic, byName["Ritual Keris"].system.r21.mods.ritual, byName["Ritual Keris"].system.r21.mods.focus], [true, true, true]);
  assert.equal(byName["Bow (profile)"].system.ammoFamily, "bow");
  assert.equal(byName["Shield (profile)"].system.r21.profile, "shield");
  // 0.2.35: Affinity, Material Grade and VISCERAL come from the printed card (2.1 pp.194-195).
  const r21 = name => byName[name].system.r21;
  assert.deepEqual([r21("AWW Longclaws").affinity, r21("HDF Cutting Logic Jian").affinity, r21("EXK Vampire Hunter").affinity, r21("Kalis").affinity], ["razor", "esoteric", "psionic", ""]);
  assert.deepEqual([r21("Ritual Keris").grade, r21("TMNI Buddhocommunist Ginunting").grade, r21("MA Stardust Wrap").grade, r21("Kalis").grade], ["divine", "immortal", "refined", ""]);
  assert.deepEqual([r21("MA Reaping Teppōkatana").mods.visceral, r21("HaeCo Folding Spear").mods.visceral, r21("Kalis").mods.visceral], [true, true, false]);
});

test("armor Soak, Morale and effects feed the 2.1 derived data", () => {
  const worn = ["Heavenly Silk Vest", 'VATAC Adamant Ballistic Greaves "Kongo"', "YEI Three Head Crown", "Clean Necktie"].map(name => ({...byName[name], system: {...byName[name].system, equipped: true}}));
  const derived = derive21({cores: {spi: 2, phy: 2}, skills: {stillness: 1}, parts: {}, assets: [], carriedKg: 0}, worn);
  // Soak is one per printed shield glyph (pp.203-206).
  assert.deepEqual([derived.parts.torso.soakMax, derived.parts.head.soakMax, derived.parts.rarm.soakMax, derived.parts.rleg.soakMax], [1, 0, 0, 2]);
  assert.equal(derived.moraleMax, 1 + 2 + 1 + 1 + 1, "1 + HRT + Stillness, +1 Crown, +1 Necktie");
  assert.equal(derived.itemKg, 8.05);
  for (const item of all.filter(item => item.type !== "weapon" && item.type !== "ammunition")) assert.deepEqual(Object.keys(item.system.r21.coverage).sort(), [...PART_KEYS].sort());
  const soak = (name, part) => byName[name].system.r21.coverage[part];
  assert.deepEqual([soak('VATAC Adamant Helm "Kongo"', "head"), soak('AWW "Genji" Visor', "head"), soak('HDF "Mingwang" Mask', "head"), soak("Working Class Headwrap", "head")], [2, 1, 3, 0]);
  assert.deepEqual([soak('HDF "Mingwang" Cuirass', "torso"), soak('AWW "Genji" Sleeves', "rarm"), soak('AWW "Genji" Sleeves', "larm"), soak("YEI Worker Bottoms", "lleg")], [3, 2, 0, 1]);
  assert.deepEqual(byName['VATAC Adamant Ballistic Breastplate "Kongo"'].effects[0].system.changes.map(change => [change.key, change.value]), [["system.moveBonus", "-1"]]);
  assert.deepEqual(byName['VATAC Adamant Helm "Kongo"'].effects[0].system.changes.map(change => [change.key, change.value]), [["system.speedBonus", "2"]]);
  assert.deepEqual([byName["Heavenly Silk Vest"].system.magCost, byName['HDF "Mingwang" Cuirass'].system.magCost, byName["SSA Angel Arm Prosthetic"].system.magCost], [399, 899999, 4000000]);
});

test("2.1 ammunition (p.193): bundles weigh and cost their full count, special ammo is sold singly", () => {
  const ammo = Object.fromEntries(load("ammunition-21").items.map(item => [item.name, item.system]));
  assert.deepEqual([ammo["Quiver of Arrows"].quantity, ammo["Quiver of Arrows"].r21.weight, ammo["Quiver of Arrows"].magCost], [15, 3, 30]);
  assert.deepEqual([ammo["Handgun Magazine (Short Bullets)"].quantity, ammo["Handgun Magazine (Short Bullets)"].r21.weight], [12, 1.2]);
  assert.deepEqual([ammo.Fireshot.ammoType, ammo.Fireshot.magCost, ammo["Impact Arrow"].ammoType, ammo.Dart.ammoType, ammo.Slingshot.ammoType], ["fireshot", 100, "bluntArrow", "dart", "bluntDart"]);
  for (const item of load("ammunition-21").items) assert.match(item.system.source, /^Rules 2\.2, p\.(327|335)$/, item.name);
});

test("item weights count quantity, except ammunition stacks", () => {
  assert.equal(itemWeight([{type: "gear", system: {quantity: 3, r21: {weight: 0.25}}}, {type: "ammunition", system: {quantity: 30, r21: {weight: 1}}}, {type: "license", system: {r21: {weight: 9}}}]), 1.75);
});

test("2.1 consumables heal a Part and burnt Flame; the Fangshi pills and elixirs are listed", () => {
  const potion = byName["ELIXIR Potion"].system.consumable, pill = byName["ELIXIR Chakra Pill"].system.consumable;
  assert.deepEqual(consumableRecovery21({parts: {torso: {damage: 2}}}, potion, "torso"), {"system.parts.torso.damage": 1});
  assert.deepEqual(consumableRecovery21({ardor: {burnt: 3}, morale: {value: 1}}, pill, ""), {"system.ardor.burnt": 2}, "Recover 1 burnt Flame (p.186)");
  assert.deepEqual([byName["ELIXIR Soma"].system.consumable.allHealth, byName["ELIXIR Soma"].system.consumable.allBurntArdor, byName["ELIXIR Soma"].system.magCost], [true, true, 3000000]);
  assert.deepEqual(load("consumables-21").items.map(item => item.name), ["ELIXIR Potion", "Gussio Thunderbolt Latte", "ELIXIR Magnesium Pill", "ELIXIR Chakra Pill", "ELIXIR Asura Stim", "ELIXIR Soma",
    "Healing Pill", "Antidote Pill", "Fulfilness Pill", "Fireball Pill", "Chakra Elixir", "Disguise Elixir", "Thunderbolt Elixir", "Inferno Elixir", "Five Dragons Pill",
    "Harimau Extra Strong", "MAGI Cigarettes", "Night-Market Bone-Broth & Chili Rice", "Red Eye Ampoule", "Devotion Tonic", "Disposable Magicite Cell"]);
});

test("0.3.10 Fuel (2.2 p.201) gives Temp Flame; the Chakra Pill recovers 1 burnt Flame or gives 2 Temp Flame", () => {
  const fuel = load("consumables-21").items.filter(item => item.flags["10kswordsfoundry"]?.fuel22);
  assert.deepEqual(fuel.map(item => [item.flags["10kswordsfoundry"].fuel22.d6, item.system.consumable.tempFlame, item.system.consumable.enabled]), [[1, 1, true], [2, 1, true], [3, 1, true], [4, 1, true], [5, 1, true], [6, 2, true]]);
  for (const item of fuel) { assert.equal(item.system.source, "Rules 2.2, p.201", item.name); assert.equal(item.system.consumable.burntArdor, 0, item.name); }
  assert.deepEqual(consumableUse22(fuel[5].system.consumable), {either: false, recover: 0, temp: 2});
  const pill = byName["ELIXIR Chakra Pill"].system.consumable;
  assert.deepEqual([pill.burntArdor, pill.tempFlame], [1, 2]);
  assert.match(byName["ELIXIR Chakra Pill"].system.description, /Recover 1 Burnt Flame \(max 1\/Day\), or gain \+2 Temp Flame for 1 incense/);
  assert.deepEqual(consumableUse22(pill), {either: true, recover: 1, temp: 2}, "the sheet asks which");
  assert.deepEqual(consumableUse22(pill, "temp"), {either: true, recover: 0, temp: 2});
  assert.deepEqual(consumableUse22(pill, "recover"), {either: true, recover: 1, temp: 0});
  assert.deepEqual(consumableUse22({burntArdor: 2}), {either: false, recover: 2, temp: 0}, "a 2.1 pill is unchanged");
  assert.deepEqual(gainTempFlame22(2, 2), {temp: 3, scorch: 1}, "a fourth Temp Flame is Scorch (p.199)");
});

test("0.3.10 Common Market Items (2.2 pp.315-317): 36 on a d66, with brand and price", () => {
  const {folders, items} = load("goods-21"), folder = folders.find(entry => entry.name === "Common Market Items");
  const common = items.filter(item => item.folder === folder._id);
  assert.equal(common.length, 36);
  assert.deepEqual(common.map(item => item.flags["10kswordsfoundry"].market22.d66).toSorted(), [1, 2, 3, 4, 5, 6].flatMap(a => [1, 2, 3, 4, 5, 6].map(b => `${a}${b}`)));
  for (const item of common) {
    assert.match(item.system.source, /^Rules 2\.2, p\.31[567]$/, item.name);
    assert.ok(item.system.magCost > 0 && item.system.description.length > 30, item.name);
    assert.equal(item.system.rarity, "common", item.name);
  }
});

test("0.3.10 cards that changed in 2.2, and the 2.2 Armor Mods (p.336)", () => {
  const sys = name => byName[name].system;
  assert.deepEqual([sys("Acupoint Needles").r21.profile, sys("Acupoint Needles").magCost, sys("Acupoint Needles").r21.weight, sys("Acupoint Needles").rarity], ["dagger", 200, 0.5, "uncommon"]);
  assert.deepEqual(["focus", "ritual", "concealable"].map(key => sys("Acupoint Needles").r21.mods[key]), [true, true, true]);
  assert.equal(sys("Acupoint Needles").source, "Rules 2.2, p.330");
  assert.equal(sys("TMNI Venom Balaraw").magCost, 120);
  assert.match(sys("Ritual Keris").description, /For 1 incense, \+1 to all Checks as an ancestor helps you/);
  assert.match(sys("ELIXIR Asura Stim").description, /10 minutes/);
  assert.deepEqual(byName['AWW "Genji" Visor'].effects[0].system.changes.map(change => [change.key, change.value]), [["system.speedBonus", "-1"]]);
  assert.match(ARMOR_MODS_21.breakaway.text, /shed this armor piece immediately to break Control or extinguish Aflame/);
  assert.match(ARMOR_MODS_21.retributiveScript.text, /Once per Tick.*melee damage, deal 1 Blast damage/);
  assert.match(ARMOR_MODS_21.magnetic.text, /DEMAND 2 PHYS \+ THEWS AND SINEWS.*spend an Act to wrench it free/);
  assert.ok(!ARMOR_MODS_21.breakaway.onSoak && ARMOR_MODS_21.retributiveScript.onSoak && ARMOR_MODS_21.magnetic.onSoak);
});

test("2.1 lets several armor pieces be worn and two-handed mods take both hands; 2.0.3 keeps one Fashion slot", async () => {
  const {occupiedSlots} = await import("../scripts/slots.mjs");
  const vest = {type: "fashion", system: {equipped: true}};
  const lance = {type: "weapon", system: {equipped: true, gearSlot: "right", properties: {}, mods: [], r21: {mods: {doublehand: true}}}};
  assert.deepEqual(occupiedSlots(vest), ["fashion"]);
  assert.deepEqual(occupiedSlots(lance), ["right"]);
  globalThis.game = {settings: {get: () => "2.1"}};
  try {
    assert.deepEqual(occupiedSlots(vest), []);
    assert.deepEqual(occupiedSlots(lance), ["left", "right"]);
  } finally { delete globalThis.game; }
});
