import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

// 0.3.11: the Bestiary compendium is the Rules 2.2 Bestiary (pp.372-396), built by tools/worldbeings21/gen_bestiary.mjs with the
// system's own stat-block importer. The World Being reference Items are moved to 2.2 by tools/worldbeings22/gen22.py.
const SYSTEM = "10kswordsfoundry";
const manifest = JSON.parse(readFileSync("system.json", "utf8"));
// Adventure World Beings (0.3.13) share the pack in folders of their own; tests/shrine22.test.mjs covers them.
const pack21 = JSON.parse(readFileSync("data/bestiary-21.json", "utf8"));
const actors = pack21.actors.filter(actor => !actor.flags["10kswordsfoundry"].adventure22), folders = pack21.folders.filter(folder => actors.some(actor => actor.folder === folder._id));
const yantras = JSON.parse(readFileSync("data/sects-21.json", "utf8")).items;
const byName = Object.fromEntries(actors.map(actor => [actor.name, actor]));
const soak = actor => Object.fromEntries(Object.entries(actor.system.parts).map(([key, part]) => [key, part.soakBase]));
const names = (actor, ...types) => actor.items.filter(item => types.includes(item.type)).map(item => item.name);

test("the Bestiary is an Actor compendium beside the World Beings pack, both labelled 2.2, with one folder", () => {
  const packs = manifest.packs.map(pack => pack.name), pack = manifest.packs.find(p => p.name === "bestiary-21");
  assert.equal(pack.type, "Actor"); assert.equal(pack.label, "2.2 World Beings · Bestiary"); assert.equal(pack.path, "packs/bestiary-21");
  assert.equal(manifest.packs.find(p => p.name === "worldbeings-21").label, "2.2 World Beings");
  assert.equal(packs.indexOf("bestiary-21"), packs.indexOf("worldbeings-21") + 1);
  assert.equal(folders.length, 1); assert.equal(folders[0].name, "Bestiary"); assert.equal(folders[0].type, "Actor");
  assert.equal(manifest.packs.filter(p => p.name.endsWith("-21") && /^2\.1 /.test(p.label)).length, 0, "no pack is still labelled 2.1");
});

test("67 World Beings from 2.2 pp.372-396, each an npc with unique ids, a page and its stat-block items", () => {
  assert.equal(actors.length, 67);
  const ids = new Set();
  for (const actor of actors) {
    assert.equal(actor.type, "npc"); assert.equal(actor.folder, folders[0]._id); assert.match(actor._id, /^[a-z0-9]{16}$/);
    const flag = actor.flags[SYSTEM].bestiary21; assert.equal(flag.rules, "2.2"); assert.ok(flag.page >= 372 && flag.page <= 396, actor.name);
    // 2.2 p.202: Flame is 1 + Sidhi, and every printed block follows it.
    assert.equal(actor.system.ardor.max, 1 + actor.system.sidhi, actor.name);
    assert.ok(actor.items.length > 0, actor.name);
    for (const id of [actor._id, ...actor.items.map(item => item._id)]) { assert.ok(!ids.has(id), `${actor.name}: ${id}`); ids.add(id); }
    for (const item of actor.items) {
      assert.ok(item.name && item.type && item.img, `${actor.name}: ${item.name}`);
      assert.doesNotMatch(item.name, /\[|\(Gear|\(Technick|\(Magick/, `${actor.name}: ${item.name} carries no gate or kind in its name`);
      assert.equal(item.system.equipped ?? false, item.type === "weapon" ? item.system.equipped : false, `${actor.name}: ${item.name} only weapons start readied`);
    }
  }
  assert.equal(new Set(actors.map(a => a.name)).size, actors.length);
  for (const name of ["Aristocrat (Sidhi 0)", "Aristocrat (Sidhi 3)", "Aristocrat (Sidhi 5)", "Orbital (Sidhi 5)", "Glasswing", "Warhound", "Dragon God", "Tide Soul", "Bear Goblin", "Ferryman", "Wizard Demon", "Salt God", "Wheel Seraph"]) assert.ok(byName[name], name);
  for (const name of ["Crane Goblin", "Fire-Lance Goblin", "Dagger Goblin (p.372)"]) assert.ok(!byName[name], `${name}: the short 2.1 Goblin blocks are not in 2.2`);
});

test("printed Part HP is 5 + PHYS + Sidhi for the Folk, so nothing is added on top", () => {
  for (const actor of actors.filter(a => /\(Sidhi \d\)$/.test(a.name))) assert.ok(Object.values(actor.system.parts).every(part => part.hpBonus === 0), actor.name);
  assert.match(byName["Aristocrat (Sidhi 3)"].system.notes, /Parts HP 7\/11\/14/);
  assert.deepEqual([byName["Aristocrat (Sidhi 0)"].system.cores.phy, byName["Aristocrat (Sidhi 3)"].system.cores.phy, byName["Divine Dragon"].system.cores.voc], [2, 3, 4], "FAC wrapped onto its own line is read");
});

test("Licenses are the 2.2 Job Yantras, with their Meridian, gated by Sidhi", () => {
  const licenses = actors.flatMap(actor => actor.items.filter(item => ["technique", "magick"].includes(item.type)).map(item => [actor.name, item]));
  assert.equal(licenses.length, 127);
  const own = licenses.filter(([, item]) => !/^Rules 2\.2, p\.\d+$/.test(item.system.source));
  assert.deepEqual(own.map(([actor, item]) => `${actor}: ${item.name}`), ["Wizard Demon: Calamity", "Wizard Demon: Mahakali", "Salt God: Mahakali"], "only these are not on a License Board");
  for (const [actor, item] of licenses) {
    assert.match(item.system.description, /<strong>Stat block \((?:Technick|Magick) · /, `${actor}: ${item.name}`);
    if (own.some(([, other]) => other === item)) continue;
    const card = yantras.find(entry => entry.name === item.name);
    assert.ok(card, `${actor}: ${item.name}`); assert.equal(item.type, card.type); assert.equal(item.flags[SYSTEM].meridian22, card.flags[SYSTEM].meridian22, `${actor}: ${item.name} keeps the card's Meridian`);
  }
  assert.deepEqual(names(byName["Aristocrat (Sidhi 0)"], "technique"), ["Phoenix First Impression", "Almony Across the Heavens"]);
  assert.deepEqual(names(byName["Aristocrat (Sidhi 3)"], "technique"), ["Phoenix First Impression", "Almony Across the Heavens", "Unraveling Silks Method"], "[3+] from Sidhi 3");
  assert.deepEqual(names(byName["War Sorcerer (Sidhi 0)"], "magick", "technique"), ["Fulm", "Scathe", "Scour"]);
  assert.deepEqual(names(byName["War Sorcerer (Sidhi 5)"], "magick", "technique"), ["Fulm", "Scathe", "Scour", "Self-Furnace", "Carve"]);
  assert.match(byName["War Sorcerer (Sidhi 0)"].system.notes, /CASTING: MND \+ Black Sorcery \(5d\/9d\/10d/);
  const calamity = byName["Wizard Demon"].items.find(item => item.name === "Calamity");
  assert.deepEqual([calamity.type, calamity.system.burnArdor, calamity.system.r21.castTime, calamity.flags[SYSTEM].meridian22], ["magick", 6, "3", "solar"]);
});

test("armor and weapons follow their Sidhi gates, and Soak lands on the printed Parts", () => {
  assert.deepEqual(soak(byName["Soldier (Sidhi 0)"]), {rleg: 0, lleg: 0, rarm: 0, larm: 0, torso: 2, head: 2}, "Kongo plate and helm");
  assert.deepEqual(soak(byName["Soldier (Sidhi 3)"]), {rleg: 2, lleg: 2, rarm: 2, larm: 2, torso: 4, head: 2}, "the [3/5] San Tou Liu Bi over the plate");
  assert.deepEqual(names(byName["Soldier (Sidhi 0)"], "fashion"), ['VATAC Adamant Ballistic Breastplate "Kongo"', 'VATAC Adamant Helm "Kongo"'], "matched to the market cards");
  assert.deepEqual(names(byName["Healer (Sidhi 0)"], "fashion"), ["Heavenly Silk Vest"], "[0] is the Sidhi 0 version only");
  assert.deepEqual(names(byName["Healer (Sidhi 3)"], "fashion"), ["Immanent White Robes"], "[3+] Job Gear replaces it");
  assert.deepEqual(soak(byName["Wizard Demon"]), {rleg: 2, lleg: 2, rarm: 2, larm: 2, torso: 2, head: 0}, "Torso/Limbs");
  assert.deepEqual(soak(byName["Registry Angel"]), {rleg: 4, lleg: 4, rarm: 4, larm: 4, torso: 4, head: 4}, "All Soak 4 (except Halo)");
  assert.deepEqual(names(byName["War Sorcerer (Sidhi 0)"], "weapon"), []);
  assert.deepEqual(names(byName["War Sorcerer (Sidhi 3)"], "weapon"), ["Eskatonian Trismegistus"], "[3+] Job Gear weapon");
  assert.equal(byName["Orbital (Sidhi 0)"].items.find(item => item.type === "asset").system.stars, 3, "an Asset printed as a bare name and Stars");
  assert.ok(names(byName["River Goddess"], "trait").some(name => /^Domain: /.test(name)));
});

test("World Being reference Items are what Rules 2.2 prints", () => {
  const pack = JSON.parse(readFileSync("data/worldbeings-21.json", "utf8")), folder = id => pack.folders.find(f => f._id === id).name;
  assert.deepEqual(pack.folders.map(f => f.name).toSorted(), ["Discovery Tables", "Random Encounters", "Running World Beings", "Templates"]);
  assert.deepEqual(pack.items.map(item => [folder(item.folder), item.name, item.system.source]).toSorted(), [
    ["Discovery Tables", "Inhabitants (d66)", "Rules 2.2, pp.360–361"], ["Discovery Tables", "Material (2d6)", "Rules 2.2, p.364"],
    ["Random Encounters", "Beast Encounter (d6)", "Rules 2.2, p.379"], ["Random Encounters", "Folk Encounter (2d6)", "Rules 2.2, p.372"],
    ["Random Encounters", "Intra-Int Encounter (d6)", "Rules 2.2, p.386"], ["Random Encounters", "Random Encounter (d6)", "Rules 2.2, p.371"],
    ["Running World Beings", "Gambits (predetermined READY Ticks)", "Rules 2.2, p.243"], ["Running World Beings", "Running Larger Fights", "Rules 2.2, p.370"],
    ["Templates", "Instant Basic World Being (Sidhi 0 / Sidhi 1)", "Rules 2.2, p.110"]].toSorted());
  assert.equal(new Set(pack.items.map(item => item._id)).size, pack.items.length);
  for (const item of pack.items) { assert.match(item.system.tags, /^2\.2, World Being/, item.name); assert.doesNotMatch(item.system.description, /\bATK\b|free Actions|Health:/, item.name); }
  const text = name => pack.items.find(item => item.name === name).system.description;
  assert.match(text("Instant Basic World Being (Sidhi 0 / Sidhi 1)"), /Parts HP 7 \/ 9 · Flame 1 \/ 2 · Morale 4 \/ 6 · Speed 4/);
  assert.match(text("Material (2d6)"), /grants \+1 HP healed/);
  assert.match(text("Folk Encounter (2d6)"), /<td>7<\/td><td>Bandit<\/td>/);
  assert.match(text("Gambits (predetermined READY Ticks)"), /\[9\. 13\. 17\. 21\. 25\. 29\.\.\.\]/);
});
