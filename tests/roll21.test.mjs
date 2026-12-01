import test from "node:test";
import assert from "node:assert/strict";

// Exercises the 2.1 roll workflows against a minimal Foundry stand-in; not a live Foundry test.
const queue = [];
const messages = [];
class FakeRoll {
  constructor(formula) { this.formula = formula; }
  async evaluate() {
    const count = Number(/^(\d+)d6/.exec(this.formula)?.[1] ?? 0);
    const results = this.formula === "0" ? [] : (queue.shift() ?? Array(count).fill(4)).map(result => ({result, active: true}));
    this.dice = [{results}];
    return this;
  }
  async toMessage(data) { messages.push(data); return data; }
}
let formValues = {};
const form = () => ({elements: new Proxy({}, {get: (_, name) => name === "namedItem" ? key => field(key) : field(name)})});
const field = name => name in formValues ? {value: String(formValues[name]), checked: formValues[name] === true} : undefined;
globalThis.foundry = {
  dice: {Roll: FakeRoll},
  applications: {api: {DialogV2: {prompt: async ({ok}) => ok.callback(null, {form: form()}), confirm: async () => true}}},
  documents: {ChatMessage: {getSpeaker: () => ({alias: "Test"}), create: async data => { messages.push(data); return data; }}}
};
globalThis.game = {settings: {get: () => "public"}};
globalThis.ui = {notifications: {warn: () => {}, info: () => {}}};

const {derive21} = await import("../scripts/rules21.mjs");
const {rollCheck21, killTheBuddha, castMagick21, countermagick22, breakCasting22, applyDamage21, damagePart} = await import("../scripts/roll21.mjs");

function makeActor(items = []) {
  const source = {cores: {phy: 3, mot: 2, mnd: 1, wit: 2, voc: 1, spi: 2}, skills: {beastShrine: 2, handEye: 2, stillness: 1},
    esoteric: [{name: "Astromancy", value: 2, core: "spi"}], parts: Object.fromEntries(["rleg", "lleg", "rarm", "larm", "torso", "head"].map(key => [key, {damage: 0, hpBonus: 0, soakBase: 0, soakLost: 0}])),
    conditions21: {}, assets: [], morale: {value: 3}, casting: {itemId: "", charges: 0}, ardor: {max: 2, burnt: 0, installed: 0}, checkBonus: 0, attackBonus: 0, xp: 0};
  const actor = {type: "wanderer", name: "Test", isOwner: true, updates: [],
    items: {contents: items, get: id => items.find(item => item.id === id)},
    toObject: () => ({system: structuredClone(source)}),
    async update(changes) { this.updates.push(changes); for (const [key, value] of Object.entries(changes)) { const path = key.replace(/^system\./, "").split("."); let node = source; while (path.length > 1) node = node[path.shift()]; node[path[0]] = value; } this.refresh(); return true; },
    refresh() { this.system = {...structuredClone(source), get availableArdor() { return source.ardor.max - source.ardor.burnt - source.ardor.installed; }}; this.system.r21 = derive21(this.system, items); }};
  actor.refresh();
  return actor;
}

test("Core + Cultivation check counts Strikes against Demand", async () => {
  messages.length = 0; queue.push([6, 5, 1, 2, 4]);
  formValues = {core: "phy", skill: "beastShrine", demand: 2, adjustment: 0, fact: false};
  await rollCheck21(makeActor());
  assert.match(messages[0].flavor, /3 Strikes<\/strong> vs Demand 2 — Success/);
  assert.equal(messages[0].flags["10kswordsfoundry"].check21.success, true);
});

test("KILL THE BUDDHA reports Openings and Empty Hand damage", async () => {
  messages.length = 0; queue.push([6, 6, 5, 4, 2]);
  formValues = {weaponId: "", core: "phy", skill: "beastShrine", adjustment: 0, distance: "", mode: "shoot", shots: 1, demand: 1, ammoId: "", cover: 0, height: 0, unstable: 0, part: ""};
  await killTheBuddha(makeActor());
  const ktb = messages[0].flags["10kswordsfoundry"].ktb;
  assert.deepEqual([ktb.quick, ktb.solid, ktb.perfect, ktb.whiff, ktb.damage], [2, 2, 0, 1, 3], "6, 6, 5, 4, 2: 4–5 Quick, 6 Solid, 2 Whiff; Empty Hand deals PHYS (2.1 p.192)");
});

test("Full Auto adds Rate × 3 dice, rolls random Parts and requires AUTO", async () => {
  messages.length = 0;
  const rifle = {id: "w1", type: "weapon", name: "TD-7 Ruyi", system: {equipped: true, gearSlot: "both", ammo: {type: "", quantity: 0}, r21: {profile: "longgun", damage: 2, rate: 4, mods: {auto: true}}}};
  const actor = makeActor([rifle]);
  formValues = {weaponId: "w1", core: "mot", skill: "handEye", adjustment: 0, distance: 20, mode: "full", shots: 1, demand: 1, ammoId: "", cover: 0, height: 0, unstable: 0, part: ""};
  queue.push(Array(2 + 2 + 12 - 1).fill(4), [1, 6, 5]);
  await killTheBuddha(actor);
  assert.match(messages[0].flavor, /Full Auto \(\+12 dice\): \+12/);
  assert.match(messages[0].flavor, /Random hit locations/);
  rifle.system.r21.mods.auto = false;
  await assert.rejects(() => killTheBuddha(actor), /AUTO/);
});

test("Juggled and Stunned characters cannot KILL THE BUDDHA", async () => {
  const actor = makeActor();
  await actor.update({"system.conditions21.juggled": true});
  await assert.rejects(() => killTheBuddha(actor), /Juggled/);
  await actor.update({"system.conditions21.juggled": false, "system.conditions21.stunned": true});
  await assert.rejects(() => killTheBuddha(actor), /Stunned/);
});

// Rules 2.2 p.281: Astromancy ✦✦ + HRT 2 = 4 dice; two Mudras make DEMAND 2.
const nailOf = (system = {}) => { const item = {id: "m1", type: "magick", name: "Luminant Nail", system: {burnArdor: 1, installArdor: 0, mudra: "Heaven → Wisdom", description: "", r21: {core: "spi", skill: "Astromancy", bonus: 0}, ...system},
  async update(changes) { for (const [key, value] of Object.entries(changes)) this.system[key.replace(/^system\./, "")] = value; return this; }}; return item; };
const idle = {itemId: "", charges: 0, castTick: 0, startTick: 0};

test("an Unopposed Magick rolls against DEMAND = its Mudras; a failure casts for +1 Flame or fizzles for nothing", async () => {
  messages.length = 0;
  let nail = nailOf(), actor = makeActor([nail]);
  formValues = {core: "spi", skill: "eso:0", adjustment: 0, now: true, counter: ""};
  queue.push([4, 5, 1, 2]);
  await castMagick21(actor, nail);
  assert.match(messages.at(-1).flavor, /2 Strikes<\/strong> vs DEMAND 2 — the Magick casts/);
  assert.deepEqual([actor.toObject().system.casting, actor.toObject().system.ardor.burnt], [idle, 1]);
  assert.deepEqual(messages.at(-1).flags["10kswordsfoundry"].cast21.outcome, "cast");
  // One Strike short: the stand-in says yes to "burn +1 and cast anyway".
  nail = nailOf(); actor = makeActor([nail]); queue.push([6, 1, 1, 1]);
  await castMagick21(actor, nail);
  assert.match(messages.at(-1).flavor, /1 Strikes<\/strong> vs DEMAND 2 — failed, cast anyway for \+1 Flame/);
  assert.equal(actor.toObject().system.ardor.burnt, 2, "1 ✹ and the extra Flame");
  // Saying no: it fizzles and no Flame is spent.
  const confirm = foundry.applications.api.DialogV2.confirm;
  foundry.applications.api.DialogV2.confirm = async () => false;
  nail = nailOf(); actor = makeActor([nail]); queue.push([6, 1, 1, 1]);
  await castMagick21(actor, nail);
  foundry.applications.api.DialogV2.confirm = confirm;
  assert.match(messages.at(-1).flavor, /it fizzles; no Flame spent/);
  assert.deepEqual([actor.toObject().system.ardor.burnt, actor.toObject().system.casting, messages.at(-1).flags["10kswordsfoundry"].cast21.unleashed], [0, idle, false]);
});

test("Cast declares the Magick and Resolve finishes it; an Opposed Magick spends Flame first; an Install stays until released", async () => {
  messages.length = 0;
  const nail = nailOf({burnArdor: 0, installArdor: 1, description: "<p>Cast: HRT + ASTRAL vs. HRT + STILLNESS (or HRT + ASTRAL for objects) Mantra: SAN</p>"}), actor = makeActor([nail]);
  formValues = {core: "spi", skill: "eso:0", adjustment: 0, now: false, counter: ""};
  await castMagick21(actor, nail);
  assert.deepEqual(actor.toObject().system.casting, {...idle, itemId: "m1"}, "declared, nothing spent");
  assert.match(messages.at(-1).content, /Casting begins/); assert.match(messages.at(-1).content, /data-r21-counter/);
  assert.deepEqual(messages.at(-1).flags["10kswordsfoundry"].cast22, {actor: "", caster: "Test", itemId: "m1", name: "Luminant Nail", skill: "Astromancy", castTick: 0});
  actor.refresh(); queue.push([1, 1, 1, 1]); formValues.opposed = true;
  await castMagick21(actor, nail);
  assert.match(messages.at(-1).flavor, /0 Strikes<\/strong> against the target's HRT \+ STILLNESS \(or HRT \+ ASTRAL for objects\)/);
  assert.match(messages.at(-1).flavor, /Installed 1 Flame/);
  assert.deepEqual([actor.toObject().system.ardor.installed, nail.system.paidArdor, nail.system.equipped, actor.toObject().system.casting], [1, 1, true, idle]);
  actor.refresh();
  await assert.rejects(() => castMagick21(actor, nail), /already Installed/);
});

test("Countermagick: the caster rolls MND + Cultivation against the countermagicker; a loss unravels the Magick and burns its Flame", async () => {
  messages.length = 0;
  let nail = nailOf({burnArdor: 1, installArdor: 1}), actor = makeActor([nail]);
  formValues = {core: "spi", skill: "eso:0", adjustment: 0, now: true, counter: 2};
  queue.push([6, 1, 1]); // MND 1 + Astromancy 2
  await castMagick21(actor, nail);
  assert.match(messages.at(-1).flavor, /1 Strikes<\/strong> against the countermagicker's 2 — the Magick unravels/);
  assert.deepEqual([actor.toObject().system.ardor.burnt, actor.toObject().system.ardor.installed, nail.system.equipped ?? false], [2, 0, false], "Burn and Install costs both burn; nothing is Installed");
  // A tie goes to the caster, who then rolls the Casting Check as usual.
  nail = nailOf(); actor = makeActor([nail]); queue.push([6, 5, 1], [4, 4, 1, 1]);
  await castMagick21(actor, nail);
  assert.match(messages.at(-1).flavor, /2 Strikes<\/strong> against 2 — the Magick holds/); assert.match(messages.at(-1).flavor, /vs DEMAND 2 — the Magick casts/);
  // The countermagicker's own roll.
  formValues = {skill: "eso:0", adjustment: 0}; queue.push([6, 6, 1]);
  await countermagick22(makeActor(), {name: "Luminant Nail", caster: "Rival"});
  assert.match(messages.at(-1).flavor, /Countermagick · Luminant Nail/); assert.equal(messages.at(-1).flags["10kswordsfoundry"].counter22.strikes, 2);
});

test("a Stun or true damage breaks concentration: the Magick drops and no Flame is spent", async () => {
  messages.length = 0;
  const nail = nailOf(), actor = makeActor([nail]);
  await actor.update({"system.casting": {...idle, itemId: "m1", castTick: 7}});
  await breakCasting22(actor, "trueDamage");
  assert.deepEqual([actor.toObject().system.casting, actor.toObject().system.ardor.burnt], [idle, 0]);
  assert.match(messages.at(-1).content, /loses Luminant Nail: suffering true damage breaks concentration\. No Flame is spent/);
  assert.equal(await breakCasting22(actor, "stunned"), null, "nothing is being cast");
  await actor.update({"system.casting": {...idle, itemId: "m1"}});
  await applyDamage21(actor, "torso", 1, {dtype: "true"});
  assert.equal(actor.toObject().system.casting.itemId, "");
  await actor.update({"system.casting": {...idle, itemId: "m1"}});
  await applyDamage21(actor, "torso", 1, {dtype: "cut"});
  assert.equal(actor.toObject().system.casting.itemId, "m1", "other damage does not");
});

test("damage removes Soak before HP and reports a Disabled arm", async () => {
  messages.length = 0;
  const vest = {id: "f1", type: "fashion", name: "Vest", system: {equipped: true, r21: {coverage: {rarm: 2}, morale: 0}}};
  const actor = makeActor([vest]);
  formValues = {part: "rarm", amount: 12, crushing: false, ignoreSoak: false};
  await damagePart(actor, "rarm");
  const source = actor.toObject().system.parts.rarm;
  assert.deepEqual([source.damage, source.soakLost], [10, 2], "12 damage - 2 Soak = 10 to HP, Disabling the arm (max 7 + Physique 3)");
  assert.match(messages[0].content, /Disabled/);
  assert.match(messages[0].content, /drop the weapon/);
});

test("0.3.12 KILL THE BUDDHA (2.2 p.231 revised): dice for the Part aimed at, +1 damage per Net Strike after the first", async () => {
  const {aimDice22, AIM_DICE_22, ktbDamage22, ktbLanding22, blockNeedsSpecial22, flowFromNet22} = await import("../scripts/rules21.mjs");
  assert.deepEqual(AIM_DICE_22, {controlled: 2, torso: 0, limb: -1, head: -3});
  assert.deepEqual(["torso", "rarm", "larm", "rleg", "lleg", "head", "", "nowhere"].map(part => aimDice22(part)), [0, -1, -1, -1, -1, -3, 0, 0]);
  assert.deepEqual([aimDice22("head", true), aimDice22("torso", true), aimDice22("rleg", true)], [2, 2, 2], "Controlled: +2d regardless of Part");
  // The book's example (p.241): 4 Strikes to 1 is 3 Net Strikes; the jian's 5 cut, +1 for each of the two extra, is 7.
  assert.deepEqual([ktbDamage22(5, 3), ktbDamage22(5, 1), ktbDamage22(5, 0), ktbDamage22(3, 6)], [7, 5, 0, 8]);
  assert.deepEqual([ktbLanding22("head"), ktbLanding22("head", true), ktbLanding22(""), ktbLanding22("torso", false)], ["head", "random", "random", "torso"]);
  assert.deepEqual([blockNeedsSpecial22({ranged: true, distance: 12, reach: 1}), blockNeedsSpecial22({ranged: true, distance: 2, reach: 1}), blockNeedsSpecial22({ranged: true, distance: 3, reach: 3}),
    blockNeedsSpecial22({ranged: false, distance: 12}), blockNeedsSpecial22({ranged: true, distance: null}), blockNeedsSpecial22({ranged: true, distance: ""})], [true, false, false, false, false, false]);
  assert.deepEqual([flowFromNet22(4), flowFromNet22(3)], [true, false]);
});

test("0.3.12 Land the hit: the damage goes to the Part aimed at, or a random Part when the Defender won, on one card", async () => {
  const {spendStrikes21} = await import("../scripts/roll21.mjs");
  const loser = makeActor(); loser.uuid = "Actor.loser";
  messages.length = 0;
  // The dialog opens on the Part aimed at with the summed damage; the test form returns what the dialog would.
  formValues = {part: "larm", amount: 6, dtype: "", crushing: false, ignoreSoak: false, visceral: false};
  await spendStrikes21(loser, {strikes: 4, damage: 3, damageText: "PHYS", attackerName: "Winner", weapon: "Saber", part: "larm"});
  assert.equal(loser.toObject().system.parts.larm.damage, 6, "3 + 3 for the Net Strikes after the first");
  assert.equal(messages.length, 1);
  assert.match(messages[0].content, /Hit landed · Winner → Test/); assert.match(messages[0].content, /4 Net Strikes with Saber/);
  assert.match(messages[0].content, /HIT → Left Arm<\/strong>: 6 damage \(3 \+ 3\)/);
  assert.doesNotMatch(messages[0].content, /data-r21-check|PRESS|SPLIT|BREAK/);
  // A winning Defender: a random Part is rolled.
  formValues = {part: "random", amount: 3, dtype: "", crushing: false, ignoreSoak: false, visceral: false}; queue.push([1]);
  await spendStrikes21(loser, {strikes: 1, damage: 3, attackerName: "Defender", defenderWon: true, part: ""});
  assert.equal(loser.toObject().system.parts.rleg.damage, 3);
  assert.match(messages.at(-1).content, /HIT → Right Leg<\/strong> \(d6 = 1\): 3 damage\./);
  // The amount can be changed for a Yantra or an item; the card says so.
  formValues = {part: "torso", amount: 9, dtype: "", crushing: false, ignoreSoak: false, visceral: false};
  await spendStrikes21(loser, {strikes: 2, damage: 4, attackerName: "Winner", part: "torso"});
  assert.match(messages.at(-1).content, /9 damage \(changed from 5\)/);
  const before = JSON.stringify(loser.toObject().system.parts);
  formValues = {part: "torso", amount: 0, dtype: ""};
  await assert.rejects(() => spendStrikes21(loser, {strikes: 2, damage: 3}), /positive whole number/);
  await assert.rejects(() => spendStrikes21(loser, {strikes: 0, damage: 3}), /No Strikes/);
  assert.equal(JSON.stringify(loser.toObject().system.parts), before, "a refused hit changes nothing");
});

test("Barrier takes damage after Soak and before HP (2.2 p.234); a killing blow notes the Morale cost (p.236)", async () => {
  const {applyPartDamage} = await import("../scripts/rules21.mjs");
  const {spendStrikes21} = await import("../scripts/roll21.mjs");
  const hit = applyPartDamage({max: 8, damage: 0, soak: 1, barrier: 2}, 5);
  assert.deepEqual([hit.absorbed, hit.barrierLoss, hit.hpLoss], [1, 2, 2]);
  assert.deepEqual([applyPartDamage({max: 8, damage: 0, soak: 0, barrier: 5}, 3).barrierLoss, applyPartDamage({max: 8, damage: 0, soak: 0, barrier: 5}, 3).hpLoss], [3, 0]);
  assert.equal(applyPartDamage({max: 8, damage: 0, soak: 0}, 3).barrierLoss, 0);
  const loser = makeActor(); loser.uuid = "Actor.loser";
  await loser.update({"system.parts.torso.barrier": 2});
  messages.length = 0;
  formValues = {part: "torso", amount: 3, dtype: "", crushing: false, ignoreSoak: false, visceral: false};
  await spendStrikes21(loser, {strikes: 1, damage: 3, attackerName: "Winner", part: "torso"});
  assert.deepEqual([loser.toObject().system.parts.torso.barrier, loser.toObject().system.parts.torso.damage], [0, 1]);
  assert.match(messages[0].content, /Barrier −2/);
  formValues = {part: "head", amount: 33, dtype: "", crushing: false, ignoreSoak: false, visceral: false};
  await spendStrikes21(loser, {strikes: 4, damage: 30, attackerName: "Winner", part: "head"});
  assert.match(messages.at(-1).content, /<strong>Killing<\/strong> a living, sentient being costs Winner 1 Morale/);
});

test("lost Head HP offers Stun and Morale Check buttons, on the card and from the sheet", async () => {
  const {spendStrikes21, damagePart} = await import("../scripts/roll21.mjs");
  const {runHeadCheck21, runChatAction21} = await import("../scripts/chat21.mjs");
  const loser = makeActor(); loser.uuid = "Actor.loser";
  messages.length = 0;
  formValues = {part: "head", amount: 3, dtype: "", crushing: false, ignoreSoak: false, visceral: false};
  await runChatAction21({strikes: 1, damage: 3, part: "head", targets: [{name: "Test", actorUuid: "Actor.loser"}]}, "spend", 0, {resolve: async uuid => uuid === "Actor.loser" ? loser : null, isGM: true});
  assert.equal(loser.toObject().system.parts.head.damage, 3);
  const flag = messages[0].flags["10kswordsfoundry"].headHit21;
  assert.deepEqual(flag, {actor: "Actor.loser"}); assert.match(messages[0].content, /data-r21-check="stun">Stun Check/); assert.match(messages[0].content, /data-r21-check="morale">Morale Check \(1 Morale\)/);
  formValues = {part: "head", amount: 1, dtype: "", crushing: false, ignoreSoak: false, visceral: false};
  await damagePart(loser, "head");
  assert.match(messages.at(-1).content, /data-r21-check="stun"/); assert.deepEqual(messages.at(-1).flags["10kswordsfoundry"].headHit21, {actor: "Actor.loser"});
  formValues = {part: "torso", amount: 1, dtype: "", crushing: false, ignoreSoak: false, visceral: false};
  await damagePart(loser, "torso");
  assert.doesNotMatch(messages.at(-1).content, /data-r21-check/); assert.deepEqual(messages.at(-1).flags, {});
  const resolve = async uuid => uuid === "Actor.loser" ? loser : null;
  formValues = {demand: 2}; queue.push([1, 2, 3]);
  await runHeadCheck21(flag, "stun", {resolve, isGM: false});
  assert.equal(loser.toObject().system.conditions21.stunned, true, "no Strikes on the Stun Check (Heart + Adamance since 2.2): Stunned");
  assert.match(messages.at(-1).flavor, /Stun Check/);
  queue.push([6, 6, 1, 1]);
  await runHeadCheck21(flag, "morale", {resolve, isGM: false});
  assert.equal(loser.toObject().system.morale.value, 2, "the Morale Check spends 1 Morale"); assert.match(messages.at(-1).flavor, /Morale Check · Incapacitation/);
  loser.isOwner = false;
  await assert.rejects(() => runHeadCheck21(flag, "stun", {resolve, isGM: false}), /A GM or the owner of Test/);
  await assert.rejects(() => runHeadCheck21({actor: "Actor.gone"}, "stun", {resolve, isGM: true}), /no longer available/);
  const {readFileSync} = await import("node:fs");
  const sheet = readFileSync(new URL("../templates/actor-21.hbs", import.meta.url), "utf8");
  assert.match(sheet, /data-action="stun21"[^>]*>Stun Check<\/button><button type="button" data-action="incap21"[^>]*>Morale Check \(1 Morale\)/);
  assert.doesNotMatch(sheet, /anyDisabled/, "the Morale Check button no longer waits for a Disabled Part");
  assert.doesNotMatch(sheet, /data-panel="inventory"/, "Inventory is folded into the Combat & Gear tab");
  assert.match(sheet, /data-panel="combat">Combat &amp; Gear<\/button>/); assert.match(sheet, /data-panel="combat"><h2>Gear Slots/);
});
