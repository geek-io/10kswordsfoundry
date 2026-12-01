// 0.3.13: Shrine of the Black Bodhisattva 2.2 — its World Beings and treasures in the compendium catalogs.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bookPage21} from "../scripts/discovery-rules21.mjs";

const SYSTEM = "10kswordsfoundry", NAME = "Shrine of the Black Bodhisattva";
const load = name => JSON.parse(readFileSync(`data/${name}.json`, "utf8"));
const bestiary = load("bestiary-21"), goods = load("goods-21");
const beings = bestiary.actors.filter(actor => actor.flags[SYSTEM].adventure22?.name === NAME), treasures = goods.items.filter(item => item.flags[SYSTEM].adventure22?.name === NAME);
const being = name => beings.find(actor => actor.name === name), treasure = name => treasures.find(item => item.name === name);
const hp = actor => 5 + actor.system.cores.phy + actor.system.sidhi + actor.system.parts.torso.hpBonus;

test("nine World Beings in their own folder of the Bestiary pack, with the adventure's numbers", () => {
  const folder = bestiary.folders.find(entry => entry.name === NAME);
  assert.ok(folder); assert.equal(bestiary.folders.length, 2);
  assert.deepEqual(beings.map(actor => actor.name), ["Wandering Dead", "Senzen, the Forsaken Daughter", "Pseudognostic", "Armor Ghost", "Sage of Corpses", "Twinlord Giant Demon", "Capital Knight", "Fray Xozanji", "Xozanji, Actuarian of the Moon Immortal"]);
  for (const actor of beings) { assert.equal(actor.type, "npc"); assert.equal(actor.folder, folder._id); assert.match(actor.system.notes, /Shrine of the Black Bodhisattva 2\.2, p\.\d+/); }
  assert.equal(new Set(bestiary.actors.map(actor => actor._id)).size, bestiary.actors.length);
  // Printed Part HP, Flame and Sidhi (Sidhi read from Flame = 1 + Sidhi where the block prints none).
  assert.deepEqual(beings.map(actor => [hp(actor), actor.system.ardor.max, actor.system.sidhi]), [[7, 1, 0], [10, 2, 1], [9, 3, 2], [9, 4, 1], [10, 4, 1], [14, 4, 1], [10, 2, 1], [10, 4, 3], [12, 11, 4]]);
  assert.deepEqual(being("Wandering Dead").flags[SYSTEM].adventure22.gambit, [3, 7, 11, 15, 19, 23, 27, 31]);
  assert.deepEqual(being("Fray Xozanji").system.cores, {phy: 2, mot: 3, wit: 3, mnd: 4, spi: 5, voc: 2});
  assert.equal(being("Fray Xozanji").system.morale.value, 10);
});

test("armor, weapons and Licenses: Soak on the Parts, catalog Yantras by name, the rest from the stat-block text", () => {
  const soak = actor => Object.fromEntries(Object.entries(actor.system.parts).map(([key, part]) => [key, part.soakBase]));
  assert.deepEqual(soak(being("Capital Knight")), {rleg: 2, lleg: 2, rarm: 2, larm: 2, torso: 3, head: 2});
  assert.deepEqual(new Set(Object.values(soak(being("Armor Ghost")))), new Set([3]));
  const items = actor => Object.fromEntries(actor.items.map(item => [item.name, item]));
  const knight = items(being("Capital Knight"));
  assert.deepEqual([knight["HAECO Foldblade"].system.r21.profile, knight["HAECO Foldblade"].system.equipped, knight["Rectangle Shield"].system.r21.mods.cover], ["sword", true, true]);
  assert.deepEqual([knight["Coin Toss"].system.burnArdor, knight["Gild Slash"].system.burnArdor], [1, 2]);
  const giant = items(being("Twinlord Giant Demon"))["Ultra Greatknife"].system.r21;
  assert.deepEqual([giant.profile, giant.damageBonus, giant.mods.colossal, giant.ferocious], ["saber", 3, true, 2], "9 cut = PHYS 5 + 1 + 3");
  const fray = items(being("Fray Xozanji"));
  for (const name of ["Scathe", "Scour", "Fulm"]) { assert.equal(fray[name].type, "magick"); assert.match(fray[name].system.source, /^Rules 2\.2, p\.13[345]$/); assert.match(fray[name].system.description, /Stat block/); }
  assert.match(fray.Scathe.system.description, /5 BLAST \+ Aflame/); assert.match(items(being("Sage of Corpses")).Scathe.system.description, /3 BLAST \+ Aflame/);
  assert.equal(fray["Manananggal Technique"].flags[SYSTEM].meridian22, "spine");
  assert.equal(fray["Empty Hand"].system.r21.damageBonus, 3, "5 crush on PHYS 2");
  const code = items(being("Xozanji, Actuarian of the Moon Immortal"))["Lunar Enlightenment Code"].system;
  assert.deepEqual([code.burnArdor, code.r21.castTime, code.mantra, code.r21.core], [2, "8", "TA BI SA BI", "spi"]);
  assert.equal(items(being("Senzen, the Forsaken Daughter"))["Beast Claws"].system.r21.damageBonus, 2);
});

test("24 treasures in their own folder of Market Goods; none of them is offered by the Discovery market", () => {
  const folder = goods.folders.find(entry => entry.name === NAME);
  assert.ok(folder); assert.equal(treasures.length, 24);
  for (const item of treasures) { assert.equal(item.folder, folder._id); assert.match(item.system.source, /^Shrine of the Black Bodhisattva 2\.2, p\.\d+$/); assert.equal(bookPage21(item.system.source), null); assert.match(item._id, /^[a-z0-9]{16}$/); }
  assert.equal(new Set(goods.items.map(item => item._id)).size, goods.items.length);
  const use = name => treasure(name).system.consumable;
  assert.deepEqual([use("The Panacea").enabled, use("The Panacea").allHealth, use("The Panacea").allBurntArdor], [true, true, true]);
  assert.deepEqual([use("Prime-Mend Bandage").health, use("Adarna Potion").health, use("The Lunar Elixir").allHealth, use("The Lunar Eye").enabled], [1, 2, true, false]);
  assert.deepEqual([treasure("Prime-Mend Bandage").system.magCost, treasure("Adarna Potion").system.magCost, treasure("Talisman Paper: Fire").system.magCost, treasure("The Ledger of the 1,001st Harvest").system.magCost], [100, 300, 20, 10000]);
  assert.deepEqual([treasure("High-Grade Shard").system.magCost, treasure("Supreme-Grade Shard").system.magCost], [200000, 300000]);
  const staff = treasure("Metorangya Monkstaff").system;
  assert.deepEqual([treasure("Metorangya Monkstaff").type, staff.r21.profile, staff.r21.weight, staff.rarity, Object.keys(staff.r21.mods).filter(key => staff.r21.mods[key])], ["weapon", "bludgeon", 2, "prestige", ["holy", "ritual", "thundering"]]);
  const set = treasure("Capital Armor Set");
  assert.deepEqual([set.type, set.system.magCost, set.system.r21.coverage], ["fashion", 20000, {rleg: 2, lleg: 2, rarm: 2, larm: 2, torso: 3, head: 2}]);
  assert.equal(treasures.filter(item => /Manual:/.test(item.name)).length, 4);
  assert.match(treasure("The Black Bodhisattva").system.description, /1,000,000♄ \(p\.4\), 10,000♄ to a Sect \(p\.21\) and 100,000♄ \(p\.22\)/);
});
