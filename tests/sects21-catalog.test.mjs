import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PROFILES, GRIPS, WEAPON_MODS_21, PART_KEYS, CORE_KEYS, ASSETS_21, weaponProfile21, morphOptions21} from "../scripts/rules21.mjs";

const load = name => JSON.parse(readFileSync(`data/${name}.json`, "utf8"));
const manifest = JSON.parse(readFileSync("system.json", "utf8"));

test("2.1 sect compendiums are registered with their labels", () => {
  const packs = Object.fromEntries(manifest.packs.map(pack => [pack.name, pack.label]));
  assert.equal(packs["sects-21"], "2.2 Job Yantras");
  assert.equal(packs["sect-gear-21"], "2.2 Job Gear");
  for (const name of Object.keys(packs).filter(name => !name.endsWith("-21"))) assert.doesNotMatch(packs[name], /^2\.1/, "2.0.3 packs stay unchanged");
});

for (const name of ["sects-21", "sect-gear-21"]) {
  test(`${name}: unique ids, valid folders, sources and descriptions`, () => {
    const {folders, items} = load(name);
    const ids = new Set([...folders, ...items].map(doc => doc._id));
    assert.equal(ids.size, folders.length + items.length);
    for (const doc of [...folders, ...items]) assert.match(doc._id, /^[a-z0-9]{16}$/);
    for (const item of items) {
      assert.ok(folders.some(folder => folder._id === item.folder), item.name);
      // 0.3.4: the Yantras and the Gear on a License Board come from the Rules 2.2 Jobs chapter (pp.116-195).
      // Sect Gear that 2.2 no longer puts on a Board keeps its 2.1 source and is flagged legacy21.
      const flag = item.flags["10kswordsfoundry"].sect21;
      if (flag.basic) {
        // 0.3.5: the 36 Basic Job Yantras (pp.110-114) have no Board, Cultivation or Star rating.
        assert.match(item.system.source, /^Rules 2\.2, p\.11[0-4]$/, item.name);
        assert.ok(item.system.description.length > 40, item.name);
        continue;
      }
      if (flag.rules === "2.2") {
        assert.match(item.system.source, /^Rules 2\.2, p\.\d{3}$/, item.name);
        const page = Number(item.system.source.slice(-3));
        assert.ok(page >= 117 && page <= 195, item.name);
        // 0.3.10: the Dragonsteel Gauntlet, Helm and Plate are printed on the Greaves card (p.131) and have no tile of their own.
        if (flag.companionOf) assert.ok(items.some(other => other._id === flag.companionOf && other.flags["10kswordsfoundry"].sect21.companions.some(row => row.id === item._id)), item.name);
        else assert.match(flag.board, /^[ABC][123]$/, item.name);
      } else {
        assert.equal(name, "sect-gear-21", item.name);
        assert.match(item.system.source, /^Rules 2\.1 \(2\.1 rulebook\), p\.\d{3}$/);
        assert.equal(flag.legacy21, true, item.name);
      }
      assert.ok(item.system.description.length > 40, item.name);
      assert.ok(item.flags["10kswordsfoundry"].sect21.cultivation, item.name);
    }
  });
}

test("Rules 2.2 Jobs (pp.116-195): 149 Yantras across 20 License Boards, with Meridian, timing, Samadhi and Flame cost", async () => {
  const {JOB_BOARDS_22} = await import("../scripts/job-boards22.mjs");
  const {MERIDIANS_22} = await import("../scripts/rules21.mjs");
  const all = load("sects-21"), items = all.items.filter(item => !item.flags["10kswordsfoundry"].sect21.basic), folders = all.folders.filter(folder => !folder.flags?.["10kswordsfoundry"]?.basic22);
  assert.equal(items.length, 149);
  assert.deepEqual(folders.filter(folder => !folder.folder).map(folder => folder.name), ["Asuri", "Aswang", "Dracontine", "Eskatonian", "Fangshi", "Houyi", "Immanent", "Jyotisha", "Katalonan", "Mendicant", "Nezha", "Sword Dialectician", "Techgnostic", "Ultramystic", "Wukong", "Zhongkui", "Bidadari", "Sapphire Star", "Luciferian", "Metomian"]);
  assert.equal(items.filter(item => item.type === "magick").length, 43);
  const byName = Object.fromEntries(items.map(item => [item.name, item])), flag = item => item.flags["10kswordsfoundry"].sect21;
  // Boards: 20 Jobs x 9 tiles, one starred opening tile each, every tile pointing at a catalog entry.
  assert.equal(Object.keys(JOB_BOARDS_22).length, 20);
  const gear = load("sect-gear-21").items, ids = new Set([...items, ...gear].map(item => item._id));
  for (const [job, board] of Object.entries(JOB_BOARDS_22)) {
    assert.deepEqual(board.tiles.map(tile => tile.pos), ["A1", "B1", "C1", "A2", "B2", "C2", "A3", "B3", "C3"], job);
    assert.equal(board.tiles.filter(tile => tile.start).length, 1, job);
    for (const tile of board.tiles) {
      assert.ok(ids.has(tile.id), `${job} ${tile.pos} ${tile.name}`);
      assert.deepEqual([tile.price], [{1: 150, 2: 500, 3: 2000, 4: 5000, 5: 10000}[tile.stars]], `${job} ${tile.pos}: the price follows the Stars`);
      if (tile.kind === "Gear") assert.equal(tile.pack, "sect-gear-21"); else assert.ok(MERIDIANS_22[tile.meridian], `${job} ${tile.pos}`);
    }
  }
  assert.equal(Object.values(JOB_BOARDS_22).flatMap(board => board.tiles).filter(tile => tile.kind === "Gear").length, 31);
  assert.deepEqual([JOB_BOARDS_22.Asuri.status, JOB_BOARDS_22.Aswang.status, JOB_BOARDS_22["Sapphire Star"].status, JOB_BOARDS_22.Mendicant.status], ["Registered", "Illegal", "State", "Unregistered"]);
  // Entries.
  const thews = byName["Black Red Demon Thews"];
  assert.deepEqual([thews.system.burnArdor, thews.system.installArdor, thews.flags["10kswordsfoundry"].meridian22, flag(thews).board, flag(thews).start, flag(thews).timing, flag(thews).price], [0, 1, "liver", "B2", true, "Install [Act]", 150]);
  assert.match(flag(thews).samadhi, /^Knockback doubles/);
  assert.match(thews.system.description, /Pressurized dark Sidhi doubles Carry/);
  assert.deepEqual([byName["Vajra-Sundering Vajra"].system.burnArdor, flag(byName["Vajra-Sundering Vajra"]).meridian, flag(byName["Vajra-Sundering Vajra"]).stars], [2, "solar", 5]);
  assert.deepEqual([byName["Chthonian Seraph Body"].system.installArdor, flag(byName["Chthonian Seraph Body"]).needs], [2, "❂❂ [Burns on uninstall]"]);
  assert.equal(byName["Exude Killing Intent"]._id, "bfd8cd73ac915638", "ids are kept where the name survives from 2.1");
  assert.deepEqual([byName["Twin-Headed Butterfly"].system.installArdor, byName["Phantom Arrow Multiplication"].system.burnArdor], [1, 1], "a partner's Flame and an alternative cost are not charged");
  assert.deepEqual(byName["Fulm"].system.r21, {potency: 1, castTime: "1", core: "mnd", skill: "Black Sorcery", bonus: 0});
  assert.deepEqual([byName["Fulm"].system.mantra, byName["Fulm"].system.mudra], ["VARAM", "Spear → Dragon"]);
  assert.equal(byName["On Earth we're Briefly Gorgeous"].system.r21.skill, "Dual Cultivation");
  assert.equal(byName["Copper Head Iron Limbs"].system.r21.core, "phy", "PHYS + SAGE BODY");
  assert.doesNotMatch(byName["Vajra Strike"].system.description, /THEREIS|KARMA/, "decorative page text removed");
  assert.ok(byName["Emptiness Sealing Palm"] && byName["Black Star Breaker Vajra"] && byName["Savage Carving Fang"], "titles the page layout hides are taken from the Board");
  assert.ok(!byName["Ghost Hand Talisman"] && !byName["Kalikhadga"], "Gear tiles are filed under Sect Gear");
  assert.equal(items.filter(item => item.system.sect === "Immanent").length, 8);
  for (const item of items) {
    assert.doesNotMatch(item.system.description, /\bArdor\b/, item.name);
    assert.ok(flag(item).stars >= 1 && flag(item).stars <= 5, item.name);
    assert.ok(MERIDIANS_22[item.flags["10kswordsfoundry"].meridian22], item.name);
    assert.ok(flag(item).timing && flag(item).samadhi.length > 20, item.name);
    assert.ok(item.system.burnArdor + item.system.installArdor <= 5, item.name);
  }
  for (const item of items.filter(item => item.type === "magick")) assert.ok(CORE_KEYS.includes(item.system.r21.core), item.name);
});

test("2.1 Sect Gear: profiles, grips, mods and Soak use the 2.1 data model", () => {
  const {items} = load("sect-gear-21");
  assert.equal(items.length, 46, "44 Gear entries + the 2 Metomian weapons summoned by Technicks (0.2.46)");
  for (const item of items.filter(item => item.type === "weapon")) {
    assert.ok(PROFILES[item.system.r21.profile], item.name);
    assert.ok(GRIPS[item.system.r21.grip], item.name);
    assert.deepEqual(Object.keys(item.system.r21.mods), Object.keys(WEAPON_MODS_21), item.name);
    assert.equal(item.system.r21.mods.artifact, false, `${item.name}: ARTIFACT is no longer printed`);
  }
  for (const item of items.filter(item => item.type !== "weapon")) assert.deepEqual(Object.keys(item.system.r21.coverage).sort(), [...PART_KEYS].sort());
  const byName = Object.fromEntries(items.map(item => [item.name, item]));
  // Soak is printed as shield glyphs: one glyph = 1 Soak on each covered Part.
  assert.equal(byName["Golden Chainmail Shirt"].system.r21.coverage.torso, 0, "[SAGE BODY], set by hand");
  assert.deepEqual(PART_KEYS.map(key => byName["Ultramystic Revolt Suit"].system.r21.coverage[key]), PART_KEYS.map(key => ["torso", "rarm", "larm"].includes(key) ? 1 : 0), "2.2 p.187: Torso + Arms");
  assert.equal(byName["Ultramystic Revolt Suit"].system.r21.morale, 1);
  assert.equal(byName["Nezha Huojianqiang"].system.r21.rate, 15);
  assert.equal(byName["Nezha Huojianqiang"].system.r21.mods.auto, false);
  assert.ok(!byName["Sword Runner Trousers"] && !byName["Sword Runner Jacket"], "not printed in the 2.1 rulebook");
  assert.equal(byName["Nezha San Tou Liu Bi"].system.r21.coverage.lleg, 1);
  assert.equal(byName["Zhongkui Dharma Robe"].system.r21.coverage.torso, 1);
  assert.equal(byName["Immanent White Robes"].system.r21.coverage.larm, 1);
  assert.deepEqual([byName["Interlocking Dragonsteel Helm"].system.r21.coverage.head, byName["Phoenix Feather Cap"].system.r21.coverage.head], [2, 2]);
  assert.deepEqual([byName["Katalonan Shrine Raiments"].system.ardor, byName["Katalonan Shrine Raiments"].system.r21.morale], [1, 2], "2.2 p.163: +1 Max Flame, +2 Max Morale");
  assert.deepEqual([byName["Asuri Kalikhadga"].system.r21.ferocious, byName["Houyi Tonggong"].system.r21.ferocious, byName["Atardar's Fang"].system.r21.ferocious], [2, 2, 2]);
  assert.deepEqual([byName["Personal Vajra"].system.r21.reach, byName["Personal Vajra"].system.r21.range, byName["Personal Vajra"].system.r21.mods.almighty, byName["Personal Vajra"].system.r21.mods.focus], [3, 0, true, true]);
  // 0.2.46: the Chakra Rod and Adamantine Noose Technicks print their weapons' cards (final book p.288).
  const rod = byName["Metomian Chakra Rod"].system, noose = byName["Metomian Adamantine Noose"].system;
  assert.deepEqual([rod.r21.profile, rod.r21.grip, rod.r21.mods.focus, rod.r21.weight], ["bludgeon", "haft", true, 1]);
  assert.deepEqual([noose.r21.profile, noose.r21.grip, noose.r21.reach, noose.r21.weight], ["whip", "hilt", 4, 0.5]);
  assert.equal(weaponProfile21(noose).range, 7, "REACH 4: Whip 3 m + 4 m");
  assert.equal(byName["Metomian Chakra Rod"].folder, byName["Personal Vajra"].folder, "Metomian / Weapons");
  // 0.2.35: Affinities, Material Grades, MORPH and VISCERAL are data, not tags (2.1 pp.194-195).
  assert.equal(weaponProfile21(byName["Personal Vajra"].system).range, 4, "REACH 3: Bludgeon 1 m + 3 m");
  assert.deepEqual([byName["Benzaiten's Drum"].system.r21.affinity, byName["Asuri Kalikhadga"].system.r21.grade, byName["Atardar's Fang"].system.r21.mods.visceral], ["lyrical", "refined", true]);
  assert.deepEqual(morphOptions21(byName["Nezha Huojianqiang"].system.r21), ["polearm"]);
  assert.deepEqual(morphOptions21(byName["Houyi Tonggong"].system.r21), ["crossbow", "launcher", "handgun", "longgun"]);
  assert.equal(byName["Benzaiten's Drum"].system.r21.range, 12);
  assert.equal(byName["Adamantite Shell"].type, "accessory");
  assert.equal(byName["Techgnostic COMP"]._id, "57c66fab9557a47c", "renamed, id kept");
  assert.equal(byName["Zhongkui Demon Subjugating Sword"].system.r21.profile, "sword");
  assert.equal(byName["Nezha Huojianqiang"].system.weaponType, "ranged");
  assert.deepEqual(byName["Cloud Walking Boots"].effects[0].system.changes[0], {key: "system.moveBonus", type: "add", value: "3", phase: "initial", priority: 20});
});

test("Assets (Rules 2.2 pp.95-102): the 36 d66 Assets as Asset items with their Star ranges", () => {
  const {folders, items} = load("assets-21");
  assert.equal(items.length, 36);
  assert.equal(folders.length, 6);
  const keys = Object.entries(ASSETS_21).filter(([, asset]) => asset.code);
  assert.deepEqual(items.map(item => item.system.key).sort(), keys.map(([key]) => key).sort());
  for (const item of items) {
    const info = ASSETS_21[item.system.key], flag = item.flags["10kswordsfoundry"].asset21;
    assert.equal(item.type, "asset");
    assert.equal(flag.code, info.code, item.name);
    assert.deepEqual([flag.minStars, flag.maxStars], [info.min, info.max], item.name);
    assert.equal(item.system.stars, info.min, item.name);
    assert.match(item.system.source, /^Rules 2\.2, p\.(9[5-9]|10[0-2])$/);
    assert.equal(Number(item.system.source.split("p.")[1]), info.page, item.name);
    assert.ok(folders.some(folder => folder._id === item.folder));
  }
  const text = name => items.find(item => item.name === name).system.description;
  assert.deepEqual([ASSETS_21.hummingbirdPulse.min, ASSETS_21.hummingbirdPulse.max], [3, 3]);
  assert.match(text("Hummingbird Pulse"), /twice and take the better result/);
  assert.match(text("Python Grip"), /Control and Throw Checks/);
  assert.match(text("Beastly Claws"), /deals cut damage/);
  assert.match(text("Capital"), /200♄\/mo/);
  // 2.2 adds House [6][3] and Land [6][6]; Wallflower and Cargo Line Slot are no longer printed and stay only for older characters.
  assert.deepEqual([ASSETS_21.house.code, ASSETS_21.land.code, ASSETS_21.land.min, ASSETS_21.jadeComplexion.max, ASSETS_21.pythonGrip.min, ASSETS_21.pythonGrip.max], ["63", "66", 3, 3, 2, 2]);
  assert.match(text("Land"), /900♄/); assert.match(text("House"), /no Landlord collects Rent/);
  assert.deepEqual([ASSETS_21.wallflower.legacy, ASSETS_21.cargoLineSlot.legacy, ASSETS_21.wallflower.code], [true, true, ""]);
});

test("2.2 Barang: one per Advanced Job with its Cultivation, and one per Basic Job", () => {
  const all = load("barang-21"), folders = all.folders, items = all.items.filter(item => !item.flags["10kswordsfoundry"].barang21.basic22);
  assert.deepEqual(folders.map(folder => folder.name), ["Advanced Job Barang", "Basic Job Barang"]);
  assert.equal(all.items.length - items.length, 36);
  const preview = new Set(load("sects-21").items.filter(item => item.flags["10kswordsfoundry"].sect21.preview).map(item => item.folder));
  const sects = load("sects-21").folders.filter(folder => !folder.folder && !preview.has(folder._id) && !folder.flags?.["10kswordsfoundry"]?.basic22).map(folder => folder.name);
  assert.deepEqual(items.map(item => item.system.sect), sects);
  for (const item of items) {
    assert.equal(item.type, "barang");
    assert.equal(item.system.ingested, false);
    assert.ok(item.system.cultivation, item.name);
    assert.ok(folders.some(folder => folder._id === item.folder));
  }
  const cultivations = Object.fromEntries(items.map(item => [item.system.sect, item.system.cultivation]));
  for (const item of load("sects-21").items.filter(item => !item.flags["10kswordsfoundry"].sect21.preview && !item.flags["10kswordsfoundry"].sect21.basic)) assert.equal(item.flags["10kswordsfoundry"].sect21.cultivation, cultivations[item.system.sect], item.name);
});

test("0.3.10 Job Gear carries the statistics of its 2.2 card: Board price, weight, mods and Soak", async () => {
  const {JOB_BOARDS_22} = await import("../scripts/licenses22.mjs");
  const {companions22} = await import("../scripts/rules21.mjs");
  const {items} = load("sect-gear-21"), byName = Object.fromEntries(items.map(item => [item.name, item]));
  const board = items.filter(item => item.flags["10kswordsfoundry"].sect21.board);
  assert.equal(board.length, 31);
  const tiles = Object.values(JOB_BOARDS_22).flatMap(row => row.tiles).filter(tile => tile.kind === "Gear");
  for (const item of board) {
    const tile = tiles.find(row => row.id === item._id);
    assert.ok(tile, item.name);
    assert.equal(item.system.magCost, tile.price, `${item.name}: the price is the Board tile's`);
    assert.match(item.system.description, /Catalog note: Rules 2\.2 statistics, read from the card\./, item.name);
    assert.doesNotMatch(item.system.description, /Gear step|statistics on this item/, item.name);
  }
  const r21 = name => byName[name].system.r21, on = name => Object.keys(r21(name).mods).filter(key => r21(name).mods[key]);
  assert.deepEqual([r21("Asuri Kalikhadga").weight, r21("Asuri Kalikhadga").grade, byName["Asuri Kalikhadga"].system.damageType, r21("Asuri Kalikhadga").mods.crushing], [10, "refined", "impact", false], "CRUSH DAMAGE is the damage type");
  assert.deepEqual(on("Asuri Kalikhadga").toSorted(), ["doublehand", "great"]);
  assert.deepEqual(on("Eskatonian Trismegistus").toSorted(), ["doublehand", "focus", "ritual"]);
  assert.deepEqual(on("Nezha Huojianqiang").toSorted(), ["doublehand", "holy", "smashing"]);
  assert.deepEqual([r21("Nezha Huojianqiang").morph.split(", ").at(-1), r21("Houyi Tonggong").damageBonus, r21("Wukong Ruyi Jingu Bang").reach, r21("Benzaiten's Drum").affinity], ["polearm", 1, 1, "lyrical"]);
  assert.deepEqual(on("Wukong Ruyi Jingu Bang").toSorted(), ["concealable", "crushing"]);
  const soak = name => PART_KEYS.filter(key => r21(name).coverage[key]).map(key => `${key}${r21(name).coverage[key]}`).toSorted();
  assert.deepEqual(soak("Interlocking Dragonsteel Greaves"), ["lleg2", "rleg2"]);
  assert.deepEqual(soak("Cloud Walking Boots"), ["lleg2", "rleg2"]);
  assert.deepEqual(soak("Nezha San Tou Liu Bi"), ["larm1", "lleg1", "rarm1", "rleg1", "torso1"]);
  assert.deepEqual([soak("Liver-Eater's Raiment"), soak("Hermetic Robes"), soak("Apsara's Flowing Hagoromo")], [[], [], []], "clothing: no Soak printed");
  assert.deepEqual([r21("Five Thunder Talisman").weight, r21("Adamantite Shell").weight, r21("Cloud Walking Boots").weight], [0.15, 0, 0.25]);
  // The Greaves card prints three more pieces with no price: they come with the License.
  const greaves = byName["Interlocking Dragonsteel Greaves"];
  assert.deepEqual(companions22(greaves).map(row => row.name), ["Interlocking Dragonsteel Gauntlet", "Interlocking Dragonsteel Helm", "Interlocking Dragonsteel Plate"]);
  for (const row of companions22(greaves)) {
    const piece = items.find(item => item._id === row.id);
    assert.deepEqual([row.pack, piece.name, piece.system.source, piece.system.magCost], ["sect-gear-21", row.name, "Rules 2.2, p.131", 0]);
  }
  assert.deepEqual([soak("Interlocking Dragonsteel Gauntlet"), soak("Interlocking Dragonsteel Helm"), soak("Interlocking Dragonsteel Plate")], [["larm2", "rarm2"], ["head2"], ["torso2"]]);
  assert.deepEqual([r21("Interlocking Dragonsteel Gauntlet").weight, r21("Interlocking Dragonsteel Helm").weight, r21("Interlocking Dragonsteel Plate").weight], [1, 1.5, 2]);
  assert.deepEqual([companions22(byName["Cloud Walking Boots"]), companions22(null), companions22({flags: {"10kswordsfoundry": {sect21: {companions: [{pack: "", id: "x"}, null]}}}})], [[], [], []]);
});
