import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

// Exercises Cultivator Discovery (Rules 2.2 pp.56-62) against a minimal Foundry stand-in; not a live Foundry test.
const SYSTEM = "10kswordsfoundry";
const messages = new Map(), actors = [], notices = [], rollMessages = [];
let messageCount = 0, nextRolls = [], dialogAnswer = {owner: "player1"}, lastDialog = null, currentUser = null;
const users = [{id: "gm1", name: "GM", isGM: true}, {id: "player1", name: "Ana", isGM: false}, {id: "player2", name: "Ben", isGM: false}];
const setProperty = (object, path, value) => { const keys = path.split("."); let target = object; for (const key of keys.slice(0, -1)) target = target[key] ??= {}; target[keys.at(-1)] = value; };
const entry = (pack, id, name, type, system = {}, flags = {}) => ({_id: id, uuid: `Compendium.${SYSTEM}.${pack}.Item.${id}`, name, type, system, flags: {[SYSTEM]: flags}});
const catalogItems = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8")).items.map(item => ({...item, uuid: `Compendium.${SYSTEM}.${name}.Item.${item._id}`}));
const packs = {
  "options-21": [entry("options-21", "c1", "Proletariat", "job", {}, {class21: {roll: "9-12"}}), entry("options-21", "c2", "Lumpenproletariat", "job", {}, {class21: {roll: "3-6"}}),
    entry("options-21", "c3", "Petit Bourgeoisie", "job", {}, {class21: {roll: "13"}}), entry("options-21", "c4", "Landlord", "job", {}, {class21: {roll: "17"}}),
    entry("options-21", "k1", "Ragaan", "trait", {description: "<p>The river peoples of northern Jeng.</p>"}, {option21: {kind: "culture", codes: ["11"]}}), entry("options-21", "a1", "Communism", "trait", {description: "<p>Workers of all Spheres.</p>"}, {option21: {kind: "alignment", roll: "11-12"}}),
    entry("options-21", "a2", "Centrism", "trait", {}, {option21: {kind: "alignment", roll: "7"}})],
  "assets-21": [entry("assets-21", "as1", "Kin", "asset", {key: "kin", stars: 1, detail: "", description: "<p>You have people.</p>"}), entry("assets-21", "as2", "Debt", "asset", {key: "debt", stars: 1, detail: ""}),
    entry("assets-21", "as3", "Capital", "asset", {key: "capital", stars: 1, detail: ""}), entry("assets-21", "as4", "Land", "asset", {key: "land", stars: 3, detail: ""})],
  // Jobs, Licenses and Job Gear are the shipped 2.2 catalogs: the tool reads License Boards by their compendium ids.
  "barang-21": catalogItems("barang-21"), "sects-21": catalogItems("sects-21"), "sect-gear-21": catalogItems("sect-gear-21"),
  "weapons-21": [entry("weapons-21", "w1", "Gunong", "weapon", {magCost: 10, rarity: "common", quantity: 1, description: "<p>Utility knife.</p>", r21: {weight: 1, profile: "dagger"}}),
    entry("weapons-21", "w2", "Dagger (profile)", "weapon", {magCost: 0, rarity: "common", quantity: 1, r21: {weight: 0, profile: "dagger"}}),
    entry("weapons-21", "w3", "M8 Rifle", "weapon", {magCost: 400, rarity: "common", quantity: 1, r21: {weight: 4, profile: "longgun"}})],
  "armor-21": [entry("armor-21", "h1", "Adamant Helm", "fashion", {magCost: 900, rarity: "uncommon", quantity: 1, r21: {weight: 6, coverage: {head: 2}}}),
    entry("armor-21", "v1", "Silk Vest", "fashion", {magCost: 50, rarity: "common", quantity: 1, r21: {weight: 14, coverage: {torso: 1, rarm: 1, larm: 1}}})],
  "ammunition-21": [entry("ammunition-21", "m1", "Longgun Magazine", "ammunition", {magCost: 64, rarity: "common", quantity: 32, r21: {weight: 6.4}})],
  "goods-21": [entry("goods-21", "g1", "Communist Sutra", "salvage", {magCost: 1, rarity: "common", quantity: 1}), entry("goods-21", "g2", "Skyship", "gear", {magCost: 900000, rarity: "prestige", quantity: 1})]
};
// Market entries cite the 2.1 rulebook (357-page numbering, as the catalogs do); the M8 Rifle is Red Kalpa one-shot gear.
for (const name of ["weapons-21", "armor-21", "ammunition-21", "goods-21"]) for (const row of packs[name]) row.system.source = row.name === "M8 Rifle" ? "Rules 2.1 (Red Kalpa Manuscript), p.122" : "Rules 2.1 (2.1 rulebook), p.198";
const byUuid = new Map(Object.values(packs).flat().map(row => [row.uuid, row]));
class FakeMessage {
  constructor(data) { Object.assign(this, structuredClone(data)); this.id = `msg${++messageCount}`; this.author = {id: currentUser.id}; messages.set(this.id, this); }
  get isAuthor() { return this.author.id === currentUser.id; }
  async update(change) { for (const [key, value] of Object.entries(change)) setProperty(this, key, structuredClone(value)); return this; }
}
class FakeActor {
  constructor(data) { Object.assign(this, structuredClone(data)); this.id = `actor${actors.length + 1}`; this.uuid = `Actor.${this.id}`; this.items = {contents: []}; this.sheet = {render: () => { this.opened = true; }}; actors.push(this); }
  static async create(data) { return new FakeActor(data); }
  async createEmbeddedDocuments(type, rows) { this.items.contents.push(...structuredClone(rows)); return rows; }
  async update(change) { for (const [key, value] of Object.entries(change)) setProperty(this, key, value); return this; }
}
class FakeApp { constructor(options = {}) { this.options = options; this.rendered = false; } async render() { this.rendered = true; return this; } async close() { this.rendered = false; this.closed = true; return this; } async _onRender() {} }
globalThis.foundry = {
  applications: {api: {ApplicationV2: FakeApp, HandlebarsApplicationMixin: Base => Base,
    DialogV2: {prompt: async options => { lastDialog = options; return dialogAnswer ? options.ok.callback(null, {form: {elements: {owner: {value: dialogAnswer.owner}}}}) : null; }, confirm: async () => true}}},
  dice: {Roll: class { constructor(formula) { this.formula = formula; } async evaluate() { const count = Number(this.formula.split("d")[0]); const results = Array.from({length: count}, () => ({result: nextRolls.shift() ?? 1})); this.total = results.reduce((sum, row) => sum + row.result, 0); this.dice = [{results}]; return this; } async toMessage(data) { rollMessages.push({formula: this.formula, total: this.total, flavor: data.flavor}); } }},
  utils: {randomID: () => "rand", setProperty, deepClone: value => structuredClone(value), fromUuid: async uuid => byUuid.get(uuid) ?? actors.find(actor => actor.uuid === uuid) ?? null},
  documents: {ChatMessage: {create: async data => new FakeMessage(data)}}
};
const as = id => { currentUser = users.find(user => user.id === id); globalThis.game.user = currentUser; };
globalThis.game = {
  user: null, users: Object.assign([...users], {get: id => users.find(user => user.id === id)}), messages,
  packs: {get: id => { const name = id.split(".")[1]; return packs[name] ? {metadata: {label: name}, getIndex: async () => packs[name]} : undefined; }},
  items: {fromCompendium: doc => structuredClone({name: doc.name, type: doc.type, system: doc.system, flags: doc.flags, _id: doc._id})},
  settings: {get: () => "2.1"}, i18n: {localize: key => key}
};
globalThis.ui = {notifications: {info: text => notices.push(["info", text]), warn: text => notices.push(["warn", text]), error: text => notices.push(["error", text])}};
globalThis.CONST = {DOCUMENT_OWNERSHIP_LEVELS: {OWNER: 3}};
globalThis.getDocumentClass = () => FakeActor;
const hooks = {};
globalThis.Hooks = {on: (name, fn) => { (hooks[name] ??= []).push(fn); }};

const rules = await import("../scripts/discovery-rules21.mjs");
const tool = await import("../scripts/discovery21.mjs");
tool.registerDiscovery21();
const {CLASSES_21, discoveryCheck21, emptyDraft21, normalizeDraft21} = rules;
const {JOB_BOARDS_22: boards, BASIC_JOBS_22: basicJobs} = await import("../scripts/licenses22.mjs");
const uuid = (pack, id) => `Compendium.${SYSTEM}.${pack}.Item.${id}`;

/** A Proletarian who has performed the Sutras: Law Knight is her Basic Job (2.2 p.110). */
function finished() {
  return {...emptyDraft21(), name: "Songket", classKey: "proletariat", subtype: "", cores: {phy: 3, mot: 3, mnd: 2, wit: 2, voc: 1, spi: 1},
    skills: {adamance: 2, beastShrine: 2, manualLabor: 2, thewsSinews: 2, stillness: 2, organizing: 1, pulitika: 1, dialectics: 1, espionage: 1, susurration: 1},
    assets: [{key: "kin", stars: 2, detail: "The Datu family"}], maccaD6: 4, supply: [{uuid: uuid("weapons-21", "w1"), name: "Gunong", price: 10, qty: 1, free: false, note: ""}, {uuid: uuid("ammunition-21", "m1"), name: "Longgun Magazine", price: 64, qty: 1, free: false, note: ""}],
    culture: "Ragaan", alignment: "Communism", attachments: [{text: "I repay those who sheltered me.", strength: 1}, {text: "Workers should rule.", strength: 2}, {text: "I love my coworkers.", strength: 3}],
    basicJob: "Law Knight", sectStory: "Recruited from the mine.", sidhiColor: "Bruise violet", ajna: "A cracked half halo.", start: {mode: "sidhi", sidhi: 0, xp: 0, agreed: true}};
}
// The Asuri License Board (2.2 p.117): B2 is the ★ tile; A2, B1, B3 and C2 touch it; C3 is Gear.
const ASURI = {A1: ["sects-21", "f27aeab52b2df18a", "Lilithian Flower Method", 3], B1: ["sects-21", "6e31802cc35ef33c", "Demon Diamond Head", 2], A2: ["sects-21", "bfd8cd73ac915638", "Exude Killing Intent", 2],
  B2: ["sects-21", "6ad52cd769caa1ff", "Black Red Demon Thews", 1], C2: ["sects-21", "d21689d3523ebde0", "Six Demon Cutting Sword", 2], B3: ["sects-21", "be6db883aacf8fbd", "Kurukulla Blood Drinking", 2], C3: ["sect-gear-21", "a0625684cb2b3812", "Kalikhadga", 4]};
const tile = pos => { const [pack, id, name, stars] = ASURI[pos]; return {uuid: uuid(pack, id), name, stars, cultivation: "Demon Body", sect: "Asuri", pos, gear: pack === "sect-gear-21"}; };
const SKY = {B2: uuid("sects-21", "feb449074149bd22"), C2: uuid("sects-21", "f9a523af684ac895")};
/** A Petit Bourgeois: a Basic Job like everyone, and also an Advanced Job at ✦ with its ★ License (2.2 p.56). */
function bourgeois() {
  return {...finished(), classKey: "petitBourgeoisie", cores: {phy: 3, mot: 3, mnd: 3, wit: 2, voc: 1, spi: 1}, sect: "Asuri", cultivation: "Demon Body", barang: "Six-Armed Asura Spider", licenses: [tile("B2")]};
}

test("Classes follow Rules 2.2 (pp.58-62)", () => {
  const row = key => { const info = CLASSES_21[key]; return [info.roll, info.cores, info.cultivations, info.assets, info.maccaPerD6]; };
  assert.deepEqual(row("lumpenproletariat"), [[3, 6], [2, 2, 2, 2, 1, 1], {2: 3, 1: 3}, 1, 1]);
  assert.deepEqual(row("semiproletariat"), [[7, 8], [3, 2, 2, 2, 1, 1], {2: 4, 1: 4}, 2, 40]);
  assert.deepEqual(row("proletariat"), [[9, 12], [3, 3, 2, 2, 1, 1], {2: 5, 1: 5}, 2, 20]);
  assert.deepEqual(row("petitBourgeoisie"), [[13, 13], [3, 3, 3, 2, 1, 1], {2: 5, 1: 5}, 3, 160]);
  assert.deepEqual(row("sphericalBourgeoisie"), [[14, 14], [3, 3, 3, 2, 2, 1], {3: 1, 2: 5, 1: 5}, 4, 200]);
  assert.deepEqual(row("compradorBourgeois"), [[15, 15], [3, 3, 3, 2, 2, 2], {3: 2, 2: 5, 1: 5}, 5, 300]);
  assert.deepEqual(row("bureaucratCapitalists"), [[16, 16], [3, 3, 3, 2, 2, 2], {3: 2, 2: 5, 1: 5}, 5, 500]);
  assert.deepEqual(row("landlord"), [[17, 17], [3, 3, 3, 3, 2, 2], {3: 3, 2: 5, 1: 5}, 5, 800]);
  assert.deepEqual(row("heavenlyBourgeoisie"), [[18, 18], [4, 3, 3, 3, 2, 2], {3: 5, 2: 5, 1: 5}, 6, 1000]);
  assert.equal(CLASSES_21.lumpenproletariat.supply, "One item, randomly rolled");
  assert.equal(emptyDraft21().classKey, "proletariat", "You are Proletariat unless you choose or roll otherwise (p.56)");
  // Capital and Land come with the Class, on top of the Stars to buy (pp.60-62).
  const grants = key => CLASSES_21[key].grants.map(row => `${row.key} ${row.stars}`).join(", ");
  assert.deepEqual(["proletariat", "petitBourgeoisie", "sphericalBourgeoisie", "compradorBourgeois", "bureaucratCapitalists", "landlord", "heavenlyBourgeoisie"].map(grants),
    ["", "capital 1", "capital 2", "capital 2", "capital 4", "capital 3, land 3", "capital 5, land 3"]);
  assert.deepEqual(Object.keys(CLASSES_21).filter(key => CLASSES_21[key].bourgeois), ["petitBourgeoisie", "sphericalBourgeoisie", "compradorBourgeois", "bureaucratCapitalists", "landlord", "heavenlyBourgeoisie"]);
  assert.deepEqual(Object.values(CLASSES_21).map(row => row.page), [58, 59, 59, 60, 60, 61, 61, 62, 62]);
});

test("3d6 lands on exactly one Class, and the d6 sub-tables cover 1-6", () => {
  for (let total = 3; total <= 18; total++) assert.ok(rules.classFromRoll21(total), `no Class at ${total}`);
  assert.equal(rules.classFromRoll21(6), "lumpenproletariat"); assert.equal(rules.classFromRoll21(7), "semiproletariat");
  assert.equal(rules.classFromRoll21(12), "proletariat"); assert.equal(rules.classFromRoll21(13), "petitBourgeoisie"); assert.equal(rules.classFromRoll21(18), "heavenlyBourgeoisie");
  assert.equal(rules.classFromRoll21(2), null);
  for (const key of ["lumpenproletariat", "sphericalBourgeoisie"]) for (let d6 = 1; d6 <= 6; d6++) assert.ok(rules.subtypeFromRoll21(key, d6));
  assert.equal(rules.subtypeFromRoll21("lumpenproletariat", 5), "Underworld"); assert.equal(rules.subtypeFromRoll21("proletariat", 6), "", "2.2 prints no sector table: the Basic Job is the sector (p.59)");
  assert.equal(rules.subtypeFromRoll21("sphericalBourgeoisie", 4), "Sub-Spherical or National Bourgeoisie"); assert.equal(rules.subtypeFromRoll21("landlord", 3), "");
  assert.equal(rules.startingMacca21("petitBourgeoisie", 3), 480); assert.equal(rules.startingMacca21("proletariat", 0), 0);
});

test("the Name table is 11 rows by 10 columns, read row then column (2.2 p.76)", () => {
  assert.equal(rules.NAME_SYLLABLES_21.length, 11);
  for (const row of rules.NAME_SYLLABLES_21) assert.equal(row.length, 10);
  assert.equal(rules.nameSyllable21(2, 2), "SA"); assert.equal(rules.nameSyllable21(2, 3), "TA"); assert.equal(rules.nameSyllable21(2, 4), "KA");
  assert.equal(rules.nameSyllable21(2, 9), "SONG"); assert.equal(rules.nameSyllable21(2, 7), "KET");
  assert.equal(rules.nameSyllable21(12, 11), "YONG"); assert.equal(rules.nameSyllable21(12, 12), "YONG"); assert.equal(rules.nameSyllable21(9, 3), "INTA");
  assert.equal(rules.nameSyllable21(1, 5), ""); assert.equal(rules.nameFromSyllables21(["SONG", "KET"]), "Songket");
});

test("a blank draft lists what every Sutra still needs", () => {
  const check = discoveryCheck21(emptyDraft21());
  assert.equal(check.complete, false);
  assert.deepEqual(check.issues.class, []);
  assert.match(check.issues.cores.join(" "), /✦✦✦ × 2, ✦✦ × 2, ✦ × 2/);
  assert.deepEqual(check.issues.cultivations, ["✦✦: 0 of 5 Cultivations chosen.", "✦: 0 of 5 Cultivations chosen."]);
  assert.deepEqual(check.issues.assets, []); assert.match(check.notes.assets.join(" "), /2 Asset Stars left unspent/);
  assert.match(check.issues.supply.join(" "), /20 × d6/);
  assert.equal(check.issues.identity.length, 7);
  assert.deepEqual(check.issues.sect, ["Choose or roll (d66) a Basic Job."]); assert.equal(check.issues.sidhi.length, 2);
});

test("a finished Proletarian passes every Sutra, and so does a Petit Bourgeois with an Advanced Job", () => {
  const check = discoveryCheck21(finished());
  assert.deepEqual(Object.values(check.issues).flat(), []);
  assert.equal(check.complete, true);
  assert.match(check.notes.sect.join(" "), /Law Knight \(State\): 6♄ per day; its Barang Iron-Badge Beetle, \+✦ On-the-Job Training in Beast Shrine/);
  const petit = discoveryCheck21(bourgeois());
  assert.deepEqual(Object.values(petit.issues).flat(), []);
  assert.match(petit.notes.assets.join(" "), /Petit Bourgeoisie starts with Capital ✦ on top of the 3 Stars to buy \(2\.2 p\.60\)/);
  assert.match(petit.notes.sect.join(" "), /Petit Bourgeoisie also chooses an Advanced Job at Sutra 7.*Law Knight \(State\)|Law Knight \(State\).*Petit Bourgeoisie also chooses an Advanced Job at Sutra 7/);
});

test("each Sutra's rule is enforced", () => {
  const broken = change => { const draft = finished(); change(draft); return discoveryCheck21(draft).issues; };
  assert.match(broken(d => { d.cores.phy = 4; }).cores.join(" "), /does not give: ✦✦✦✦ × 1/);
  assert.match(broken(d => { d.cores.spi = 0; }).cores.join(" "), /Still to assign: ✦ × 1/);
  assert.match(broken(d => { d.skills.chronicle = 2; }).cultivations.join(" "), /✦✦: 6 of 5/);
  assert.match(broken(d => { d.skills.chronicle = 3; }).cultivations.join(" "), /gives no Cultivations at ✦✦✦/);
  assert.match(broken(d => { d.assets.push({key: "debt", stars: 1, detail: ""}); }).assets.join(" "), /3 Asset Stars bought; Proletariat starts with 2/);
  assert.match(broken(d => { d.assets = [{key: "hummingbirdPulse", stars: 2, detail: ""}]; }).assets.join(" "), /Hummingbird Pulse takes ✦✦✦/);
  assert.match(broken(d => { d.assets = [{key: "longCon", stars: 1, detail: ""}]; }).assets.join(" "), /not one of the 36 starting Assets/);
  assert.match(broken(d => { d.maccaD6 = 1; d.supply[1].qty = 1; }).supply.join(" "), /Supply costs 74 Macca; starting Macca is 20/);
  assert.deepEqual(broken(d => { d.maccaD6 = 1; d.supply[1].free = true; }).supply, [], "a line marked free costs nothing");
  assert.match(broken(d => { d.attachments[2].strength = 2; }).identity.join(" "), /should be Heart/);
  assert.match(broken(d => { d.attachments[0].text = "  "; }).identity.join(" "), /at least 3 Attachments \(2 written\).*should be Held/);
  // Sutra 7 (p.56): a Basic Job for every Class, and an Advanced Job at ✦ with its ★ License from the Petit Bourgeoisie up.
  assert.match(broken(d => { d.basicJob = ""; }).sect.join(" "), /Choose or roll \(d66\) a Basic Job/);
  assert.match(broken(d => { d.sect = "Asuri"; d.licenses = [tile("B2")]; }).sect.join(" "), /Proletariat starts with a Basic Job.*Asuri is not a Job this Cultivator holds/);
  assert.match(discoveryCheck21({...bourgeois(), basicJob: ""}).issues.sect.join(" "), /Choose or roll \(d66\) a Basic Job/, "the upper Classes take a Basic Job too");
  const rich = change => { const draft = bourgeois(); change(draft); return discoveryCheck21(draft).issues.sect.join(" "); };
  assert.match(rich(d => { d.sect = ""; d.licenses = []; }), /Choose an Advanced Job and ingest its Barang/);
  assert.match(rich(d => { d.licenses = []; }), /Take the Job's first License, the ★ tile of its Board/);
  assert.match(rich(d => { d.licenses = [tile("A2")]; }), /Asuri: open the Board with its ★ License, Black Red Demon Thews, first \(2\.2 p\.115\)/);
  assert.match(rich(d => { d.licenses.push(tile("A2")); }), /This start gives 1 License \(2 chosen\); more cost 10 XP each/);
  // Sutra 9 (optional): ✦✦, two Licenses in Board order, 46 Foundation; any Class may be given it.
  assert.match(rich(d => { d.sutra9 = true; }), /Choose 2 Licenses from the Job's Board \(1 chosen\)/);
  assert.match(rich(d => { d.sutra9 = true; d.licenses.push(tile("A1")); }), /Lilithian Flower Method is not orthogonally next to a Asuri License you hold \(2\.2 p\.115\)/);
  assert.equal(rich(d => { d.sutra9 = true; d.licenses.push(tile("A2")); }), "");
  assert.deepEqual(broken(d => { d.sutra9 = true; d.sect = "Asuri"; d.cultivation = "Demon Body"; d.barang = "Six-Armed Asura Spider"; d.licenses = [tile("B2"), tile("C2")]; }).sect, [], "a Proletarian keeps the Basic Job beside a Sutra 9 Job");
  // A License above the Job Cultivation can be held; the sheet will not activate it (p.108).
  const high = discoveryCheck21({...bourgeois(), start: {mode: "xp", xp: 50, agreed: true}, licenses: [tile("B2"), tile("A2")]});
  assert.deepEqual(high.issues.sect, []); assert.match(high.notes.sect.join(" "), /Exude Killing Intent is ✦✦; Demon Body is ✦\. The License can be held/);
  assert.equal(broken(d => { d.sidhiColor = ""; d.ajna = ""; }).sidhi.length, 2);
  assert.match(discoveryCheck21({...finished(), classKey: "heavenlyBourgeoisie", subtype: ""}).issues.cores.join(" "), /Still to assign/);
  assert.match(broken(d => { d.start.agreed = false; }).start.join(" "), /you and your Intercessor agreed/);
});

// 0.2.47: step 1 sets the starting Sidhi Stage, or a custom amount of XP, agreed with the Intercessor (pp.100-101, 108).
test("starting Sidhi: Stages follow the Foundation table and custom XP lands on the Stage it reaches", () => {
  assert.deepEqual(rules.SIDHI_STAGES_21.map(row => row.foundation), [0, 50, 150, 300, 500, 750, 1050]);
  assert.deepEqual([0, 49, 50, 75, 149, 150, 299, 300, 1049, 1050, 9999].map(rules.sidhiFromXp21), [0, 0, 1, 1, 1, 2, 2, 3, 5, 6, 6]);
  const at = start => rules.xpBudget21({...finished(), start: {agreed: true, ...start}});
  assert.deepEqual([at({mode: "sidhi", sidhi: 2}).start, at({mode: "sidhi", sidhi: 2}).sidhi], [150, 2]);
  const custom = at({mode: "xp", xp: 75});
  assert.deepEqual([custom.start, custom.sidhi, custom.stage.name, custom.next.foundation, custom.meridians, custom.flame, custom.left], [75, 1, "Lightning Gatherer", 150, 4, 2, 75]);
  assert.match(discoveryCheck21({...finished(), start: {mode: "xp", xp: 75, agreed: true}}).notes.start.join(" "), /75 XP is past Sidhi 1 \(50\) but short of Sidhi 2, which needs 150/);
  assert.equal(rules.normalizeDraft21({start: {mode: "xp", xp: -5}}).start.xp, 0);
  assert.equal(rules.normalizeDraft21({}).start.mode, "sidhi", "old drafts start at Sidhi 0");
});

test("starting XP is spent on Sidhi Progression at its printed costs (2.2 p.198)", () => {
  const draft = {...bourgeois(), start: {mode: "xp", xp: 75, agreed: true},
    xpCores: {phy: 1}, xpSkills: {adamance: 1, chronicle: 1}, xpSect: 1,
    assets: [{key: "kin", stars: 2, detail: ""}, {key: "debt", stars: 1, detail: ""}, {key: "reputation", stars: 1, detail: ""}],
    licenses: [tile("B2"), tile("A2")]};
  const xp = rules.xpBudget21(draft);
  // PHYS ✦✦✦ → ✦✦✦✦ = 20; Adamance ✦✦ → ✦✦✦ = 9 and Chronicle 0 → ✦ = 3; Demon Body ✦ → ✦✦ = 6; Reputation ✦ past the Class's 3 Stars = 4; a second License = 10.
  assert.deepEqual([xp.cores, xp.cultivations, xp.sect, xp.assets, xp.licenses, xp.spent, xp.left], [20, 12, 6, 4, 10, 52, 23]);
  const check = discoveryCheck21(draft);
  assert.deepEqual([check.issues.start, check.issues.assets, check.issues.sect, check.issues.cultivations], [[], [], [], []], "XP purchases sit on top of the Class's Sutras");
  assert.match(check.notes.assets.join(" "), /1 Asset Star past the Class's 3 are bought with 4 XP/);
  assert.match(check.notes.sect.join(" "), /1 License bought with XP: the Macca price of each Yantra or Gear \(2\.2 p\.106\) is not taken from the starting Macca/);
  const system = rules.actorSystem21(draft);
  assert.deepEqual([system.cores.phy, system.skills.adamance, system.skills.chronicle, system.esoteric[0].value, system.sidhi, system.ardor.max, system.xp, system.foundation], [4, 3, 1, 2, 1, 2, 23, 52]);
  assert.match(system.notes, /Starting Sidhi/);
  // Overspending and Meridians are the limits. Gear needs no Meridian.
  const over = discoveryCheck21({...draft, xpCores: {phy: 2}});
  assert.match(over.issues.start.join(" "), /77 XP is spent; the start gives 75. Take 2 XP of purchases back/);
  const many = positions => discoveryCheck21({...bourgeois(), start: {mode: "xp", xp: 300, agreed: true}, licenses: positions.map(tile)}).issues.sect.join(" ");
  assert.match(many(["B2", "A2", "B1", "B3"]), /5 Yantras need as many open Meridians; 4 are open at the start \(2\.2 p\.202\)/, "the Basic Job's Yantra takes a Meridian too");
  assert.equal(many(["B2", "A2", "C2", "C3"]), "", "four Yantras (one the Basic Job's) and one Gear");
  assert.match(discoveryCheck21({...finished(), sutra9: true, sect: "Asuri", cultivation: "Demon Body", barang: "Six-Armed Asura Spider", start: {mode: "xp", xp: 300, agreed: true}, licenses: ["B2", "A2", "B3", "C2"].map(tile)}).issues.sect.join(" "),
    /5 Yantras need/, "the Basic Job's Yantra takes a Meridian too");
  // A whole new Asset bought with XP costs 4 × its rating, not every Star on the way.
  assert.equal(rules.xpBudget21({...finished(), start: {mode: "xp", xp: 100, agreed: true}, assets: [{key: "kin", stars: 2}, {key: "hummingbirdPulse", stars: 3}]}).assets, 12);
  // Ratings stop at five Stars.
  assert.equal(rules.xpBudget21({...finished(), start: {mode: "xp", xp: 500, agreed: true}, xpCores: {phy: 9}}).cores, 20 + 25);
});

test("a finished draft becomes Actor data: Stars, On-the-Job Training, the Job Cultivation, Attachments and the Macca left", () => {
  const system = rules.actorSystem21(finished());
  assert.deepEqual(system.cores, {phy: 3, mot: 3, mnd: 2, wit: 2, voc: 1, spi: 1});
  assert.equal(system.skills.adamance, 2); assert.equal(system.skills.pulitika, 1); assert.equal(system.skills.chronicle, 0);
  assert.equal(system.skills.beastShrine, 3, "Law Knight's On-the-Job Training: +✦ Beast Shrine (p.110)");
  assert.equal(Object.keys(system.skills).length, 30);
  assert.deepEqual(system.esoteric, [], "a Basic Job has no Job Cultivation");
  assert.deepEqual(system.attachments.map(row => row.strength), [1, 2, 3]);
  assert.equal(system.mag, 80 - 74); assert.equal(system.sidhi, 0); assert.equal(system.culture, "Ragaan"); assert.equal(system.alignment, "Communism"); assert.equal(system.foundation, 0);
  assert.match(system.notes, /Proletariat/); assert.match(system.notes, /Law Knight \(State\), 6♄ per day; OJT Beast Shrine/); assert.match(system.notes, /A cracked half halo\./); assert.match(system.notes, /20 × d6 \(4\) = 80/);
  assert.equal(rules.actorSystem21({...finished(), skills: {...finished().skills, beastShrine: 0}}).skills.beastShrine, 1);
  const petit = rules.actorSystem21(bourgeois());
  assert.deepEqual(petit.esoteric, [{name: "Demon Body", value: 1, core: "spi"}], "Sutra 7: +✦ Job Cultivation");
  assert.equal(petit.skills.beastShrine, 3, "the Basic Job's On-the-Job Training applies to every Class");
  const nine = rules.actorSystem21({...bourgeois(), sutra9: true, licenses: [tile("B2"), tile("A2")]});
  assert.deepEqual([nine.esoteric[0].value, nine.foundation, nine.sidhi], [2, 46, 0], "Sutra 9: ✦✦ and 46 Foundation, still Sidhi 0 (Sidhi 1 needs 50)");
});

test("stored drafts are normalised and the card escapes what players type", () => {
  const draft = normalizeDraft21({name: "<b>X</b>", classKey: "nope", cores: {phy: 99}, skills: {adamance: 2, bogus: 3, chronicle: 0}, supply: [{name: "no uuid"}], attachments: [{text: "a", strength: 9}], log: "x"});
  assert.equal(draft.classKey, "proletariat"); assert.equal(draft.cores.phy, 5); assert.deepEqual(draft.skills, {adamance: 2}); assert.deepEqual(draft.supply, []);
  assert.equal(draft.attachments[0].strength, 3); assert.deepEqual(draft.log, []);
  const card = rules.discoveryCard21(draft, {ownerName: "Ana", gmNote: "<script>"});
  assert.match(card, /&lt;b&gt;X&lt;\/b&gt;/); assert.doesNotMatch(card, /<script>/); assert.match(card, /data-status="draft"/); assert.match(card, /still to do: Starting Sidhi, Cores/);
  assert.match(rules.discoveryCard21(finished(), {}), /data-status="ready"/);
  const created = rules.discoveryCard21(finished(), {status: "created", actorName: "Songket"});
  assert.match(created, /data-discovery21="sheet"/); assert.match(created, /is in the Actors tab/);
  assert.equal(rules.canOpenDiscovery21({id: "p2", isGM: false}, "p1", "p1"), false); assert.equal(rules.canOpenDiscovery21({id: "p1", isGM: false}, "p1", "x"), true);
  assert.equal(rules.canOpenDiscovery21({id: "g", isGM: true}, "p1", "p1"), true);
});

test("nothing is written until Save; Save whispers one card and saving again updates it", async () => {
  as("player1"); messages.clear();
  const app = new tool.Discovery21();
  await app._prepareContext();
  app.draft = finished(); app.touch();
  assert.equal(messages.size, 0, "working on a draft creates nothing");
  await tool.Discovery21.save.call(app);
  assert.equal(messages.size, 1);
  const message = [...messages.values()][0], flags = message.flags[SYSTEM].discovery21;
  assert.deepEqual(message.whisper.toSorted(), ["gm1", "player1"]);
  assert.equal(flags.ownerId, "player1"); assert.equal(flags.status, "ready"); assert.equal(JSON.parse(flags.draftJSON).name, "Songket");
  assert.equal(app.dirty, false);
  app.draft.skills = {adamance: 2}; app.draft.name = "Tatdin";
  await tool.Discovery21.save.call(app);
  assert.equal(messages.size, 1, "the same card is updated");
  const again = JSON.parse(message.flags[SYSTEM].discovery21.draftJSON);
  assert.deepEqual(again.skills, {adamance: 2}, "removed Cultivations do not linger on the card"); assert.equal(message.flags[SYSTEM].discovery21.status, "draft");
  assert.match(message.content, /Tatdin/);
});

test("the saved card opens for its player and for a GM, not for another player", async () => {
  as("player1"); messages.clear(); notices.length = 0;
  const app = new tool.Discovery21(); await app._prepareContext(); app.draft = finished();
  await tool.Discovery21.save.call(app);
  const message = [...messages.values()][0];
  as("player2");
  await tool.openDiscovery21({message});
  assert.match(notices.at(-1)[1], /Only the player who saved this Discovery, or a GM/);
  const html = buttons => ({querySelectorAll: () => buttons});
  const removed = []; hooks.renderChatMessageHTML[0](message, html([{remove: () => removed.push(1), addEventListener: () => assert.fail("no handler for another player")}]));
  assert.equal(removed.length, 1);
  as("gm1");
  const opened = await tool.openDiscovery21({message});
  assert.equal(opened.draft.name, "Songket"); assert.equal(opened.ownerId, "player1"); assert.equal(opened.messageId, message.id);
});

test("the tool opens on Starting Sidhi and spends XP on Licenses and Stars", async () => {
  as("player1");
  const app = new tool.Discovery21();
  let context = await app._prepareContext();
  assert.equal(app.step, "start"); assert.equal(context.stages.length, 7); assert.equal(context.xp.any, false);
  assert.deepEqual(Object.values(rules.STEPS_21).map(label => label.split(" · ")[0]), ["0", "1", "2", "3", "4", "5", "6", "7", "8", "Review"]);
  app.setField("start.sidhi", 2); app.setField("start.mode", "xp");
  assert.deepEqual(app.draft.start, {mode: "xp", sidhi: 2, xp: 150, agreed: false}, "switching to custom XP keeps the Stage's XP");
  app.setField("start.xp", 75); app.setField("start.agreed", true);
  context = await app._prepareContext();
  assert.deepEqual([context.xp.sidhi, context.xp.start, context.customXp], [1, 75, true]);
  app.draft = {...bourgeois(), start: {mode: "xp", xp: 75, agreed: true}};
  app.step = "sect"; context = await app._prepareContext();
  assert.deepEqual(context.sect.rows.map(row => row.pos), ["A1", "B1", "C1", "A2", "B2", "C2", "A3", "B3", "C3"], "the whole Board, in order");
  const state = pos => { const row = context.sect.rows.find(entry => entry.pos === pos); return [row.name, row.chosen, row.locked, row.costsXp, row.weak]; };
  assert.deepEqual(state("B2"), ["Black Red Demon Thews", true, false, false, false]);
  assert.deepEqual(state("A2"), ["Exude Killing Intent", false, false, true, true], "next to the ★: open for 10 XP, above Demon Body ✦");
  assert.deepEqual(state("C3"), ["Kalikhadga", false, true, false, true], "not next to a License held");
  assert.deepEqual([context.job.basicStart, context.job.basic.job, context.job.advanced, context.sect.want, context.sect.status], [true, "Law Knight", true, 1, "Registered"]);
  app.setField("xpSect", 2); notices.length = 0;
  tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: tile("C3").uuid}});
  assert.equal(app.draft.licenses.length, 1); assert.match(notices.at(-1)[1], /Licenses follow the Board/);
  tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: tile("A2").uuid}});
  assert.deepEqual(app.draft.licenses.map(row => row.pos), ["B2", "A2"]);
  assert.deepEqual([rules.xpBudget21(app.draft).sect, rules.xpBudget21(app.draft).licenses], [6 + 9, 10]);
  app.step = "cores"; context = await app._prepareContext();
  assert.deepEqual(context.coreRows[0].xpOptions.map(row => row.label), ["+0", "+1 (20 XP)", "+2 (45 XP)"], "PHYS ✦✦✦: ✦✦✦✦ costs 20, then ✦✦✦✦✦ 25 more");
  app.step = "review"; context = await app._prepareContext();
  assert.match(context.review.start, /Sidhi 1 \(Lightning Gatherer\) · 75 XP agreed, 25 spent, 50 left/);
});

test("rolls happen inside the tool and are logged for the GM", async () => {
  as("player1");
  const app = new tool.Discovery21(); await app._prepareContext();
  nextRolls = [1, 2, 3]; await tool.Discovery21.rollClass.call(app);
  assert.equal(app.draft.classKey, "lumpenproletariat");
  nextRolls = [6]; await tool.Discovery21.rollSubtype.call(app); assert.equal(app.draft.subtype, "Declassed");
  nextRolls = [5]; await tool.Discovery21.rollMacca.call(app); assert.equal(app.draft.maccaD6, 5);
  nextRolls = [1, 1, 4, 5]; await tool.Discovery21.rollSyllable.call(app); assert.equal(app.draft.name, "Song");
  nextRolls = [1, 1]; await tool.Discovery21.rollCulture.call(app); assert.equal(app.draft.culture, "Ragaan");
  nextRolls = [6, 5]; await tool.Discovery21.rollAlignment.call(app); assert.equal(app.draft.alignment, "Communism");
  nextRolls = [6, 4]; await tool.Discovery21.rollAsset.call(app); assert.deepEqual(app.draft.assets, [{key: "kin", stars: 1, detail: ""}]);
  nextRolls = [1]; await tool.Discovery21.randomSupply.call(app);
  assert.equal(app.draft.supply.length, 1); assert.equal(app.draft.supply[0].free, true);
  assert.equal(app.draft.log.length, 8); assert.match(app.draft.log[0], /Class 3d6 \(1, 2, 3\) = 6: Lumpenproletariat/);
  nextRolls = [6, 6]; await tool.Discovery21.rollBasicJob.call(app);
  assert.equal(app.draft.basicJob, "Reaper"); assert.match(app.draft.log.at(-1), /Basic Job d66 = \[6\]\[6\]: Reaper/);
  // Sutra 9 gives any Class an Advanced Job; its two Licenses are free and follow the Board.
  app.setField("sutra9", true); app.setField("sect", "Asuri");
  assert.equal(app.draft.cultivation, "Demon Body"); assert.equal(app.draft.barang, "Six-Armed Asura Spider");
  const click = pos => tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: tile(pos).uuid}});
  click("C3"); tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: SKY.B2}});
  assert.deepEqual(app.draft.licenses, [], "a tile away from the ★, and another Job's License, are refused");
  click("B2"); click("A2"); click("B1");
  assert.deepEqual(app.draft.licenses.map(row => row.name), ["Black Red Demon Thews", "Exude Killing Intent"], "a third License needs XP");
  click("B2");
  assert.deepEqual(app.draft.licenses, [], "removing the ★ removes what hung from it");
  click("B2");
  app.setField("classKey", "landlord"); assert.equal(app.draft.subtype, ""); assert.equal(app.draft.sect, "Asuri");
  app.setField("sutra9", false); assert.equal(app.draft.sect, "Asuri", "a Landlord has an Advanced Job from Sutra 7");
  app.setField("classKey", "proletariat"); assert.deepEqual([app.draft.sect, app.draft.licenses, app.draft.basicJob], ["", [], "Reaper"], "a Proletarian without Sutra 9 has no Advanced Job");
  assert.equal(messages.size, 1, "rolling saves no Discovery card");
  assert.equal(rollMessages.length, 10, "every roll is posted to chat: Class, sub-table, Macca, two for the syllable, Culture, Alignment, Asset, random Supply, Basic Job");
  assert.deepEqual([rollMessages[0].formula, rollMessages[0].total], ["3d6", 6]); assert.match(rollMessages[0].flavor, /Cultivator Discovery<\/strong> · Class \(3d6\)/);
});

test("Core and Cultivation lists offer only what is left", () => {
  const draft = emptyDraft21();
  assert.deepEqual(rules.coreChoices21(draft, "phy"), [3, 2, 1]);
  draft.cores.phy = 3; draft.cores.mot = 3;
  assert.deepEqual(rules.coreChoices21(draft, "mnd"), [2, 1], "both ✦✦✦ are used");
  assert.deepEqual(rules.coreChoices21(draft, "phy"), [3, 2, 1], "a Core keeps its own value in its list");
  Object.assign(draft.cores, {mnd: 2, wit: 2, voc: 1, spi: 1});
  assert.deepEqual(rules.coreChoices21(draft, "spi"), [1]);
  assert.deepEqual(rules.cultivationChoices21(draft, "adamance"), [1, 2]);
  for (const key of ["adamance", "beastShrine", "manualLabor", "thewsSinews", "stillness"]) draft.skills[key] = 2;
  assert.deepEqual(rules.cultivationChoices21(draft, "chronicle"), [1], "all five ✦✦ are placed");
  assert.deepEqual(rules.cultivationChoices21(draft, "adamance"), [1, 2]);
  for (const key of ["organizing", "pulitika", "dialectics", "espionage", "susurration"]) draft.skills[key] = 1;
  assert.deepEqual(rules.cultivationChoices21(draft, "chronicle"), []); assert.deepEqual(rules.cultivationChoices21(draft, "pulitika"), [1]);
});

test("Supply over the Carry Limit warns, is allowed, and carries the p.315 penalties", async () => {
  const draft = finished();
  draft.cores.phy = 1; draft.cores.voc = 3;
  draft.supply = [{uuid: uuid("armor-21", "v1"), name: "Silk Vest", price: 50, kg: 14, qty: 1, free: false, note: ""}];
  assert.deepEqual([rules.carryCheck21(draft).limit, rules.carryCheck21(draft).kg, rules.carryCheck21(draft).tier], [20, 14, 0]);
  draft.supply[0].qty = 2;
  const carry = rules.carryCheck21(draft);
  assert.deepEqual([carry.kg, carry.tier, carry.over], [28, 2, true]); assert.match(carry.text, /-2 to all Checks, -2 m\/s Movement, \+2 Speed/);
  draft.supply[0].qty = 3; assert.equal(rules.carryCheck21(draft).tier, 3);
  assert.match(discoveryCheck21(draft).notes.supply.join(" "), /Carry Limit of 20 kg/); assert.doesNotMatch(discoveryCheck21(draft).issues.supply.join(" "), /Carry/, "over Carry never blocks");
  as("player1"); notices.length = 0;
  const app = new tool.Discovery21(); await app._prepareContext();
  app.draft.cores.phy = 1;
  const add = id => tool.Discovery21.addSupply.call(app, null, {dataset: {uuid: uuid("armor-21", id)}});
  await add("v1"); assert.equal(notices.length, 0, "14 kg of 20 kg");
  await add("v1"); assert.equal(notices.length, 1); assert.match(notices[0][1], /^Over Carry\. Carrying 28 kg against a Carry Limit of 20 kg/); assert.equal(app.draft.supply[0].qty, 2, "it is still added");
  await add("h1"); assert.equal(notices.length, 1, "34 kg is the same tier: no second warning");
  await add("v1"); assert.equal(notices.length, 2, "48 kg is the next tier");
  app.step = "supply"; app.shop.part = "head";
  const context = await app._prepareContext();
  assert.deepEqual(context.shop.rows.map(row => row.name), ["Adamant Helm"], "the market filters armor by the Part it covers");
  assert.equal(context.shop.rows[0].covers, "Head 2"); assert.equal(context.carry.over, true); assert.equal(context.supplyRows[0].covers, "Right Arm 1, Left Arm 1, Torso 1");
  const {stateModifiers} = await import("../scripts/rules21.mjs");
  assert.deepEqual(stateModifiers({}, {encumbrance: 2}).parts, [{label: "Over Carry Limit", value: -2}]);
  assert.deepEqual(stateModifiers({conditions21: {encumbered: true}}, {encumbrance: 2}).parts, [{label: "Over Carry Limit", value: -2}], "an old hand-set Encumbered tick does nothing (0.3.16)");
  assert.equal(stateModifiers({}, {}).total, 0);
});

test("descriptions come with the options: Assets, Culture, Alignment, Licenses and market items", async () => {
  as("player1");
  const app = new tool.Discovery21(); await app._prepareContext();
  app.draft = finished(); app.step = "assets"; app.assetPick = "kin";
  let context = await app._prepareContext();
  assert.equal(context.assetRows[0].description, "<p>You have people.</p>"); assert.equal(context.assetPreview.description, "<p>You have people.</p>");
  app.step = "identity"; context = await app._prepareContext();
  assert.equal(context.cultureText, "<p>The river peoples of northern Jeng.</p>"); assert.equal(context.alignmentText, "<p>Workers of all Spheres.</p>");
  app.step = "sect"; context = await app._prepareContext();
  assert.equal(context.sect, null); assert.deepEqual([context.job.basic.job, context.job.basic.wageText, context.job.basic.barang, context.job.basic.yantra], ["Law Knight", "6♄ per day", "Iron-Badge Beetle", "Shadow Shackle"]);
  assert.ok(context.job.basic.yantraText.length > 20); assert.equal(context.job.basicChoices.length, 37);
  app.draft = bourgeois(); context = await app._prepareContext();
  assert.match(context.sect.rows.find(row => row.pos === "B2").description, /<p>/);
  app.step = "supply"; context = await app._prepareContext();
  assert.equal(context.shop.rows.find(row => row.name === "Gunong").description, "<p>Utility knife.</p>");
});

test("Roll everything fills every Sutra but the Attachments, and says so in one chat message", async () => {
  as("player1"); messages.clear(); rollMessages.length = 0; notices.length = 0;
  for (const seed of [0.07, 0.31, 0.5, 0.83, 0.999]) {
    const app = new tool.Discovery21(); await app._prepareContext();
    let n = 0; app.random = () => { n += 1; return (seed + n * 0.6180339887) % 1; };
    app.draft.attachments = [{text: "I repay those who sheltered me.", strength: 1}, {text: "Workers should rule.", strength: 2}, {text: "I love my coworkers.", strength: 3}];
    app.draft.sectStory = "kept";
    nextRolls = Array.from({length: 200}, (_, index) => 1 + Math.floor(((seed * 7 + index * 0.37) % 1) * 6));
    const before = messages.size;
    await tool.Discovery21.rollEverything.call(app);
    const check = discoveryCheck21(app.draft), draft = app.draft, info = CLASSES_21[draft.classKey];
    assert.deepEqual(check.issues.cores, []); assert.deepEqual(check.issues.cultivations, []); assert.deepEqual(check.issues.assets, []); assert.deepEqual(check.issues.supply, []);
    assert.deepEqual(check.issues.class, []); assert.deepEqual(check.issues.identity, []); assert.deepEqual(check.issues.sidhi, []);
    assert.deepEqual(check.issues.sect, []);
    if (info.bourgeois) {
      const board = boards[draft.sect];
      assert.ok(board, "an Advanced Job"); assert.ok(basicJobs[draft.basicJob], "and a Basic Job");
      assert.deepEqual(draft.licenses.map(row => row.pos), [board.tiles.find(entry => entry.start).pos], "its ★ License");
    } else { assert.ok(basicJobs[draft.basicJob], "a Basic Job"); assert.deepEqual([draft.sect, draft.licenses], ["", []]); }
    assert.equal(rules.xpBudget21(draft).spent, 0, "Roll all (spend no XP) buys nothing with XP");
    assert.ok(rules.assetBudget21(draft).left >= 0); assert.ok(rules.supplyBudget21(draft).left >= 0);
    assert.equal(draft.supply.some(row => row.free), !!info.supply, "only a Class with a Supply line gets the free item");
    assert.equal(draft.attachments.length, 3); assert.equal(draft.sectStory, "kept");
    assert.equal(messages.size, before + 1, "one chat message"); assert.equal(rollMessages.length, 0);
    const posted = [...messages.values()].at(-1);
    assert.match(posted.content, /Pure chaos/); assert.match(posted.content, new RegExp(`Class 3d6 .*: ${info.label}`)); assert.equal(posted.flags, undefined, "it is not a Discovery card");
    assert.equal(app.step, "review"); assert.equal(app.dirty, true);
  }
  assert.deepEqual(rules.randomCores21("heavenlyBourgeoisie", () => 0.42) && Object.values(rules.randomCores21("heavenlyBourgeoisie", () => 0.42)).toSorted(), [2, 2, 3, 3, 3, 4]);
  const skills = rules.randomCultivations21("landlord", () => 0.42);
  assert.deepEqual([3, 2, 1].map(rating => Object.values(skills).filter(value => value === rating).length), [3, 5, 5]);
  assert.deepEqual(rules.shuffle21([1, 2, 3, 4], () => 0.999).toSorted(), [1, 2, 3, 4]);
});

test("prices and Licenses are re-read from the compendia before a character is created", async () => {
  const catalog = await tool.discoveryCatalog21(), draft = bourgeois();
  draft.supply[0].price = 1; draft.licenses[0] = {...tile("B2"), stars: 4, pos: ""};
  draft.supply.push({uuid: "Compendium.gone.Item.x", name: "Ghost Blade", price: 0, qty: 1});
  const result = await tool.verifyDraft21(draft, catalog);
  assert.equal(result.draft.supply[0].price, 10); assert.equal(result.draft.supply[0].kg, 1, "weights are re-read too");
  assert.deepEqual([result.draft.licenses[0].stars, result.draft.licenses[0].pos], [1, "B2"], "Stars and the Board tile come from the catalog");
  assert.equal(result.changed.length, 2); assert.deepEqual(result.missing, ["Ghost Blade (not a Rules 2.2 market item)"]);
  assert.deepEqual(discoveryCheck21(result.draft).issues.sect, []);
});

test("a GM creates the character: Items, ownership, Macca left, and the card is marked created", async () => {
  as("player1"); messages.clear(); actors.length = 0;
  const mine = new tool.Discovery21(); await mine._prepareContext(); mine.draft = finished(); mine.draft.supply[1].qty = 2; mine.draft.supply[1].free = true;
  await tool.Discovery21.save.call(mine);
  const message = [...messages.values()][0];
  await tool.Discovery21.createActor.call(mine);
  assert.equal(actors.length, 0, "a player cannot create the character");
  as("gm1"); dialogAnswer = {owner: "player1"};
  const review = await tool.openDiscovery21({message}); await review._prepareContext();
  review.gmNote = "Welcome to the Sect.";
  await tool.Discovery21.createActor.call(review);
  assert.match(lastDialog.content, /All the Sutras are performed/);
  assert.equal(actors.length, 1);
  const actor = actors[0], names = actor.items.contents.map(item => item.name);
  assert.equal(actor.name, "Songket"); assert.equal(actor.type, "wanderer"); assert.deepEqual(actor.ownership, {default: 0, player1: 3});
  assert.deepEqual(names, ["Iron-Badge Beetle", "Shadow Shackle", "Proletariat", "Ragaan", "Communism", "Kin", "Gunong", "Longgun Magazine", "Longgun Magazine"], "the Basic Job's Barang and Yantra; two magazines stay two Items of 32");
  const item = name => actor.items.contents.find(entry => entry.name === name);
  assert.equal(item("Iron-Badge Beetle").system.ingested, true); assert.equal(item("Iron-Badge Beetle").flags[SYSTEM].ojt22, true, "the sheet will not give the On-the-Job Training twice");
  assert.deepEqual(actor.flags[SYSTEM].licenses22, [{job: "Law Knight", owned: ["Y"]}], "the Basic License is on record");
  assert.equal(actor.system.skills.beastShrine, 3); assert.equal(item("Kin").system.stars, 2); assert.equal(item("Kin").system.detail, "The Datu family");
  assert.equal(item("Longgun Magazine").system.quantity, 32);
  assert.equal(actor.system.mag, 70); assert.deepEqual(actor.system.esoteric, []); assert.ok(actor.system.morale.value >= 1);
  const flags = message.flags[SYSTEM].discovery21;
  assert.equal(flags.status, "created"); assert.equal(flags.actorUuid, actor.uuid); assert.equal(flags.gmNote, "Welcome to the Sect.");
  assert.match(message.content, /data-status="created"/); assert.equal(messages.size, 1); assert.equal(actor.opened, true);
  const after = await tool.openDiscovery21({message});
  assert.equal(after.locked, true);
  await tool.Discovery21.save.call(after); await tool.Discovery21.createActor.call(after);
  assert.equal(actors.length, 1, "a created Discovery cannot be saved over or created twice");
});

test("an unfinished Discovery can only be created as the GM's call, with the gaps listed", async () => {
  as("gm1"); messages.clear(); actors.length = 0;
  const app = new tool.Discovery21(); await app._prepareContext(); app.draft = {...finished(), ajna: ""};
  dialogAnswer = null;
  await tool.Discovery21.createActor.call(app);
  assert.match(lastDialog.content, /Not complete yet/); assert.match(lastDialog.content, /Imagine her Ajna/); assert.equal(lastDialog.ok.label, "Create anyway");
  assert.equal(actors.length, 0); assert.equal(messages.size, 0, "declining creates nothing");
});

test("Job Gear is a License tile; the market hides profile templates and filters weapons by type; Class Assets come with the character", async () => {
  const catalog = await tool.discoveryCatalog21();
  const gear = catalog.licenses.find(row => row.sect === "Asuri" && row.pos === "C3");
  assert.deepEqual([gear.name, gear.cultivation, gear.stars, gear.gear, gear.kind, gear.price], ["Kalikhadga", "Demon Body", 4, true, "Gear", 5000]);
  assert.equal(catalog.licenses.length, 20 * 9, "twenty Boards of nine tiles"); assert.equal(catalog.sects.length, 20); assert.equal(catalog.basics.length, 36);
  assert.equal(catalog.sects.some(row => basicJobs[row.sect]), false, "Basic Job Barang are not Advanced Jobs");
  assert.equal(catalog.shop.some(row => row.name === "Dagger (profile)"), false, "\"(profile)\" templates are not for sale");
  assert.equal(catalog.shop.some(row => row.name === "M8 Rifle"), false, "gear not printed in the 2.1 rulebook is not for sale");
  assert.equal(catalog.shop.find(row => row.name === "Gunong").page, 212, "the page is the final book's (357-page p.198 + 14)");
  assert.deepEqual([rules.bookPage21("Rules 2.1 (2.1 rulebook), p.193"), rules.bookPage21("Rules 2.1 (2.1 rulebook), p.20"), rules.bookPage21("Rules 2.1 (2.1 playtest Sects), p.147"), rules.bookPage21("")], [207, 22, null, null]);
  assert.deepEqual([rules.bookPage21("Rules 2.2, p.330"), rules.bookPage21("Rules 2.2, p.201"), rules.bookPage21("Rules 2.1 (Red Kalpa Manuscript), p.4")], [330, 201, null], "0.3.10: a 2.2 source is the page as printed");
  as("player1");
  const app = new tool.Discovery21(); await app._prepareContext();
  app.draft = {...bourgeois(), start: {mode: "xp", xp: 300, agreed: true}, xpSect: 3};
  app.step = "sect"; let context = await app._prepareContext();
  assert.equal(context.sect.rows.find(entry => entry.pos === "C3").typeLabel, "Gear");
  for (const pos of ["C2", "C3"]) tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: tile(pos).uuid}});
  assert.deepEqual(app.draft.licenses.map(entry => entry.name).slice(1), ["Six Demon Cutting Sword", "Kalikhadga"]); assert.equal(rules.xpBudget21(app.draft).licenses, 20);
  assert.equal(rules.yantraCount22(app.draft), 3, "two Asuri Yantras and the Basic Job's; Gear takes no Meridian");
  app.step = "supply"; app.shop.profile = "dagger"; context = await app._prepareContext();
  assert.deepEqual(context.shop.rows.map(entry => [entry.name, entry.typeLabel]), [["Gunong", "TYPES.Item.weapon · Dagger"]]);
  assert.deepEqual(context.shop.profiles.map(entry => entry.label), ["Any weapon type", "Dagger"], "only weapon types the market has");
  actors.length = 0;
  const actor = await tool.exportDiscovery21(app.draft, catalog), item = name => actor.items.contents.find(entry => entry.name === name);
  assert.ok(item("Asuri Kalikhadga") && item("Six Demon Cutting Sword") && item("Black Red Demon Thews"), "Yantras and Gear are added");
  assert.equal(item("Six-Armed Asura Spider").system.ingested, true);
  assert.deepEqual(actor.flags[SYSTEM].licenses22, [{job: "Asuri", owned: ["B2", "C2", "C3"]}, {job: "Law Knight", owned: ["Y"]}], "the sheet's License Board starts filled in");
  assert.deepEqual([item("Iron-Badge Beetle").system.ingested, item("Iron-Badge Beetle").flags[SYSTEM].ojt22, !!item("Shadow Shackle"), actor.system.skills.beastShrine], [false, true, true, 3], "the Basic Job comes too: Barang carried, Yantra and On-the-Job Training given");
  assert.deepEqual([item("Capital").system.stars, item("Capital").system.detail, actor.system.esoteric[0].value], [1, "Petit Bourgeoisie (2.2 p.60)", 4]);
  const landlord = await tool.exportDiscovery21({...bourgeois(), classKey: "landlord"}, catalog), assets = landlord.items.contents.filter(entry => entry.type === "asset").map(entry => [entry.name, entry.system.stars]);
  assert.deepEqual(assets, [["Capital", 3], ["Land", 3], ["Kin", 2]], "Capital and Land from the Class (p.62), then the Assets bought");
});

test("another Advanced Job is bought with XP: ingesting gives ✦, further Stars and every License cost XP, and its Barang is carried", async () => {
  as("player1");
  const app = new tool.Discovery21(); await app._prepareContext();
  app.draft = {...bourgeois(), start: {mode: "xp", xp: 75, agreed: true}};
  app.step = "sect"; let context = await app._prepareContext();
  assert.equal(context.addSect.choices.length, 19); assert.equal(context.addSect.choices.some(entry => entry.value === "Asuri"), false, "the starting Job is not offered again");
  const picker = value => ({closest: () => ({querySelector: () => ({value})})});
  tool.Discovery21.addSect.call(app, null, picker("Dracontine"));
  assert.deepEqual(app.draft.extraSects, [{sect: "Dracontine", cultivation: "Sky Dragon", barang: "Sky Dancing Wyrm", stars: 1}]);
  assert.equal(rules.xpBudget21(app.draft).extraSects, 0, "ingesting the Barang gives ✦ (p.107)");
  tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: SKY.C2}});
  assert.equal(app.draft.licenses.length, 1, "Wyrm Tooth is not the ★ tile");
  tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: SKY.B2}}); tool.Discovery21.toggleLicense.call(app, null, {dataset: {uuid: SKY.C2}});
  app.setField("extraSects.0.stars", 2);
  let xp = rules.xpBudget21(app.draft);
  assert.deepEqual([xp.extraSects, xp.licenses, xp.spent, xp.left], [6, 20, 26, 49], "✦✦ is 3 × 2; its Licenses are never free");
  context = await app._prepareContext();
  const row = pos => { const found = context.extraSects[0].rows.find(entry => entry.pos === pos); return [found.name, found.costsXp, found.chosen]; };
  assert.deepEqual([row("B2"), row("C2"), row("A2")], [["Sky Dancing", false, true], ["Wyrm Tooth", false, true], ["Air Rave: High Wind", true, false]]);
  let check = discoveryCheck21(app.draft);
  assert.deepEqual(check.issues.sect, []); assert.match(check.notes.sect.join(" "), /Ingesting it gives Sky Dragon ✦ \(2\.2 p\.107\); ✦✦ costs 6 XP, and each License costs 10 XP.*The Barang itself has no printed price/);
  const system = rules.actorSystem21(app.draft);
  assert.deepEqual(system.esoteric, [{name: "Demon Body", value: 1, core: "spi"}, {name: "Sky Dragon", value: 2, core: "spi"}]);
  const catalog = await tool.discoveryCatalog21(); actors.length = 0;
  const actor = await tool.exportDiscovery21(app.draft, catalog);
  const barang = actor.items.contents.filter(item => item.type === "barang").map(item => [item.name, item.system.ingested]);
  assert.deepEqual(barang, [["Six-Armed Asura Spider", true], ["Iron-Badge Beetle", false], ["Sky Dancing Wyrm", false]], "one Barang ingested at a time; the others are carried");
  assert.deepEqual(actor.flags[SYSTEM].licenses22, [{job: "Asuri", owned: ["B2"]}, {job: "Dracontine", owned: ["B2", "C2"]}, {job: "Law Knight", owned: ["Y"]}]);
  app.draft.start = {mode: "sidhi", sidhi: 0, xp: 0, agreed: true};
  assert.match(discoveryCheck21(app.draft).issues.sect.join(" "), /Another Advanced Job is bought with XP/);
  tool.Discovery21.removeSect.call(app, null, {dataset: {index: "0"}});
  assert.deepEqual([app.draft.extraSects, app.draft.licenses.length], [[], 1], "removing the Job drops its Licenses");
  app.draft = {...bourgeois(), start: {mode: "xp", xp: 75, agreed: true}, extraSects: [{sect: "Dracontine", cultivation: "Sky Dragon", barang: "Sky Dancing Wyrm", stars: 1}]};
  app.draft.licenses.push({uuid: SKY.B2, name: "Sky Dancing", stars: 1, cultivation: "Sky Dragon", sect: "Dracontine", pos: "B2"});
  app.setField("sect", "Dracontine");
  assert.deepEqual([app.draft.sect, app.draft.extraSects, app.draft.licenses.length], ["Dracontine", [], 0], "making the bought Job the starting Job folds it in");
  // A Proletarian with XP can take one too: the Basic Job's Barang stays ingested.
  const worker = {...finished(), start: {mode: "xp", xp: 75, agreed: true}, extraSects: [{sect: "Asuri", cultivation: "Demon Body", barang: "Six-Armed Asura Spider", stars: 1}], licenses: [tile("B2")]};
  assert.deepEqual(discoveryCheck21(worker).issues.sect, []); assert.equal(rules.xpBudget21(worker).licenses, 10);
  const made = await tool.exportDiscovery21(worker, catalog);
  assert.deepEqual(made.items.contents.filter(item => item.type === "barang").map(item => [item.name, item.system.ingested]), [["Iron-Badge Beetle", true], ["Six-Armed Asura Spider", false]]);
  assert.deepEqual(made.system.esoteric, [{name: "Demon Body", value: 1, core: "spi"}]);
});

test("Roll all comes in two forms, and each step has its own roll", async () => {
  as("player1"); messages.clear();
  const seed = () => { let n = 0; return () => { n += 1; return (0.37 + n * 0.6180339887) % 1; }; };
  const app = new tool.Discovery21(); await app._prepareContext(); app.random = seed();
  app.draft.start = {mode: "xp", xp: 300, agreed: true};
  let context = await app._prepareContext();
  assert.equal(context.roll, null, "the starting Sidhi is agreed, not rolled");
  for (const [step, xp] of [["class", false], ["cores", true], ["cultivations", true], ["assets", false], ["supply", false], ["identity", false], ["sect", true], ["sidhi", false]]) {
    app.step = step; context = await app._prepareContext();
    assert.deepEqual([context.roll.step, context.roll.xp], [step, xp], step);
  }
  nextRolls = Array.from({length: 200}, (_, index) => 1 + (index * 5) % 6);
  await tool.Discovery21.rollStep.call(app, null, {dataset: {step: "cores", xp: "1"}});
  const xp = rules.xpBudget21(app.draft);
  assert.ok(xp.cores > 0 && xp.left >= 0, "Cores rolled, then XP spent on Cores");
  assert.equal(xp.cultivations + xp.sect + xp.licenses, 0, "only on Cores");
  assert.match([...messages.values()].at(-1).content, /Rolled Cores \(spending XP\)/);
  await tool.Discovery21.rollStep.call(app, null, {dataset: {step: "cores", xp: "0"}});
  assert.equal(rules.xpBudget21(app.draft).cores, 0, "a plain roll clears the step's XP Stars");
  await tool.Discovery21.rollEverything.call(app, null, {dataset: {xp: "1"}});
  let budget = rules.xpBudget21(app.draft), check = discoveryCheck21(app.draft);
  assert.ok(budget.spent > 250 && budget.left >= 0, `XP spent at random: ${budget.spent} of 300`);
  for (const key of ["cores", "cultivations", "sect", "supply", "start"]) assert.deepEqual(check.issues[key], [], key);
  assert.match([...messages.values()].at(-1).content, /Pure chaos \(spending XP\)/);
  await tool.Discovery21.rollEverything.call(app, null, {dataset: {xp: "0"}});
  budget = rules.xpBudget21(app.draft);
  assert.deepEqual([budget.spent, budget.left], [0, 300]);
  const draft = {...finished(), start: {mode: "xp", xp: 40, agreed: true}};
  const bought = rules.spendXpRandom21(draft, {kinds: ["cultivations"], random: seed()});
  assert.ok(bought.length > 0 && rules.xpBudget21(draft).left >= 0 && rules.xpBudget21(draft).left < 3 + 3, bought.join(", "));
});

test("0.3.10: a Gear License whose card prints more pieces brings them along (Dragonsteel Greaves, 2.2 p.131)", async () => {
  as("gm1");
  const catalog = await tool.discoveryCatalog21(), greaves = catalog.licenses.find(row => row.name === "Interlocking Dragonsteel" && row.gear);
  assert.ok(greaves?.gear);
  const draft = bourgeois();
  draft.licenses.push({...rules.licenseRow22(greaves), uuid: greaves.uuid});
  const actor = await tool.exportDiscovery21(draft, catalog), names = actor.items.contents.map(item => item.name).filter(name => name.includes("Dragonsteel"));
  assert.deepEqual(names, ["Interlocking Dragonsteel Greaves", "Interlocking Dragonsteel Gauntlet", "Interlocking Dragonsteel Helm", "Interlocking Dragonsteel Plate"]);
});
