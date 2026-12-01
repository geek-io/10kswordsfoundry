import test from "node:test";
import assert from "node:assert/strict";

// 0.3.1: Rules 2.2 KILL THE BUDDHA (pp.231-238) in the Strikes engine, against a minimal Foundry stand-in; not a live Foundry test.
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
const field = name => name in formValues ? {value: String(formValues[name]), checked: formValues[name] === true} : undefined;
const form = () => ({elements: new Proxy({}, {get: (_, name) => name === "namedItem" ? key => field(key) : field(name)})});
globalThis.foundry = {
  dice: {Roll: FakeRoll},
  applications: {api: {DialogV2: {prompt: async ({ok}) => ok.callback(null, {form: form()}), confirm: async () => true}}},
  documents: {ChatMessage: {getSpeaker: () => ({alias: "Test"}), create: async data => { messages.push(data); return data; }}}
};
globalThis.game = {settings: {get: (scope, key) => key === "ktbEngine21" ? "strikes" : "public"}};
globalThis.ui = {notifications: {warn: () => {}, info: () => {}}};

const {derive21} = await import("../scripts/rules21.mjs");
const {killTheBuddha, resolveDefenseStrikes21, resolveManeuver21, stunCheck, incapacitationCheck} = await import("../scripts/roll21.mjs");

function makeActor(items = [], extra = {}) {
  const source = {cores: {phy: 3, mot: 2, mnd: 1, wit: 2, voc: 1, spi: 2}, skills: {beastShrine: 2, handEye: 2, stillness: 1, adamance: 1},
    esoteric: [], parts: Object.fromEntries(["rleg", "lleg", "rarm", "larm", "torso", "head"].map(key => [key, {damage: 0, hpBonus: 0, soakBase: 0, soakLost: 0}])),
    conditions21: {}, assets: [], morale: {value: 3}, casting: {itemId: "", charges: 0}, ardor: {max: 2, burnt: 0, installed: 0}, scorch: 0, sidhi: 0,
    checkBonus: 0, attackBonus: 0, xp: 0, ...extra};
  const actor = {type: "character", name: "Test", isOwner: true, updates: [],
    items: {contents: items, get: id => items.find(item => item.id === id)},
    toObject: () => ({system: structuredClone(source)}),
    async update(changes) { this.updates.push(changes); for (const [key, value] of Object.entries(changes)) { const path = key.replace(/^system\./, "").split("."); let node = source; while (path.length > 1) node = node[path.shift()]; node[path[0]] = value; } this.refresh(); return true; },
    refresh() { this.system = {...structuredClone(source), get availableArdor() { return source.ardor.max - source.ardor.burnt - source.ardor.installed; }}; this.system.r21 = derive21(this.system, items); }};
  actor.refresh();
  return actor;
}

const SYSTEM = "10kswordsfoundry";
const pistol = () => ({id: "g1", type: "weapon", name: "Pistol", system: {equipped: true, gearSlot: "right", ammo: {type: "", quantity: 0}, r21: {profile: "handgun", damage: 2, rate: 3, mods: {}}}});
const base = {weaponId: "g1", core: "mot", skill: "handEye", adjustment: 0, distance: "", mode: "shoot", shots: 1, demand: 1, ammoId: "", cover: "", aim: 0, height: 0, unstable: 0, part: ""};
const flag = message => message.flags[SYSTEM].ktbStrikes;


const attack = (strikes, extra = {}) => ({strikes, damage: 3, damageText: "PHYS + 1", weapon: "Saber", attacker: "Actor.atk", attackerToken: "", attackerName: "Attacker", flurry: 0, attackerSpeed: 5, attackerMot: 4, targets: [], ...extra});

test("0.3.12: the winner deals weapon damage +1 per Net Strike after the first to the Part aimed at; the Flurry is 2 continuations at +1 Recovery", async () => {
  messages.length = 0;
  const defender = makeActor([]);
  queue.push([1, 1, 1, 1, 1]);
  await resolveDefenseStrikes21(attack(3, {part: "head"}), "block", defender, null);
  const card = messages.at(-1);
  assert.match(card.flavor, /<strong>5 damage<\/strong> \(PHYS \+ 1: 3 \+ 2 for the Net Strikes after the first\) to the Head, the Part aimed at/);
  assert.doesNotMatch(card.flavor, /PRESS|SPLIT|BREAK|Follow-Up/);
  assert.deepEqual([flag(card).part, flag(card).damage, flag(card).defenderWon], ["head", 3, undefined]);
  // A Defender who wins damages a Random Part with her own weapon (Empty Hand: PHYS 3), +1 per Net Strike after the first.
  queue.push([6, 6, 6, 1, 1]);
  await resolveDefenseStrikes21(attack(1, {part: "head"}), "block", defender, null);
  assert.match(messages.at(-1).flavor, /<strong>4 damage<\/strong> \(PHYS: 3 \+ 1 for the Net Strikes after the first\) to a Random Part/);
  assert.deepEqual([flag(messages.at(-1)).defenderWon, flag(messages.at(-1)).part, flag(messages.at(-1)).strikes], [true, "", 2]);
  queue.push([1, 1, 1, 1, 1]);
  await resolveDefenseStrikes21(attack(1), "block", defender, null);
  assert.match(messages.at(-1).flavor, /<strong>3 damage<\/strong> \(PHYS \+ 1: 3\) to a Random Part \(none was named\)/);
  queue.push([1, 1, 1, 1, 1]);
  await resolveDefenseStrikes21(attack(3), "block", defender, null);
  assert.match(card.flavor, /0 of 2 continuations used/); assert.match(card.flavor, /data-r21-action="flurry"/);
  assert.equal(flag(card).strikes, 3);
  queue.push([1, 1, 1, 1, 1]);
  await resolveDefenseStrikes21(attack(1, {flurry: 2}), "block", defender, null);
  assert.match(messages.at(-1).flavor, /2 of 2 continuations used.*Recovery 5 \+ 2\), Off-Balanced until then\. No continuation left/s);
  assert.doesNotMatch(messages.at(-1).flavor, /data-r21-action="flurry"/);
  assert.match(messages.at(-1).flavor, /3-Hit Finisher/);
});

test("An Off-Balanced Defender who wins deals no counter-damage, and takes -2 on the Check (2.2 p.232)", async () => {
  messages.length = 0;
  const defender = makeActor([], {conditions21: {offBalanced: true}});
  queue.push([6, 6, 6]); // PHYS 3 + Beast Shrine 2 - 2 = 3 dice
  await resolveDefenseStrikes21(attack(1), "block", defender, null);
  const card = messages.at(-1);
  assert.match(card.flavor, /Pool 3:/); assert.match(card.flavor, /Off-Balanced: -2/);
  assert.match(card.flavor, /No counter-damage\.<\/strong> Test is Off-Balanced/);
  assert.doesNotMatch(card.flavor, /data-r21-action="spend"/);
  assert.equal(flag(card).strikes, 0);
});

test("Winning a defense against a shot from outside your reach only evades (2.2 p.231)", async () => {
  messages.length = 0;
  const defender = makeActor([]);
  queue.push([6, 6, 6, 6, 6]);
  await resolveDefenseStrikes21(attack(1, {ranged: true, distance: 12}), "dodge", defender, null);
  assert.match(messages.at(-1).flavor, /from 12 m, outside Test&#39;s reach \(1 m\).*deals no damage/s);
  queue.push([6, 6, 6, 6, 6]);
  await resolveDefenseStrikes21(attack(1, {ranged: true, distance: 1}), "dodge", defender, null);
  assert.match(messages.at(-1).flavor, /data-r21-action="spend"/);
  queue.push([6, 6, 6, 6, 6]);
  await resolveDefenseStrikes21(attack(1, {ranged: true, distance: null}), "dodge", defender, null);
  assert.match(messages.at(-1).flavor, /no distance on the card/);
});

test("0.3.12: a shot from outside melee reach is Dodged; Block asks first, and is free at Point-Blank (2.2 p.231)", async () => {
  messages.length = 0;
  const defender = makeActor([]), dialogs = foundry.applications.api.DialogV2;
  let asked = 0, answer = false;
  const confirm = dialogs.confirm; dialogs.confirm = async ({content}) => { asked += 1; assert.match(content, /defended with <strong>Dodge<\/strong>/); return answer; };
  try {
    assert.equal(await resolveDefenseStrikes21(attack(1, {ranged: true, distance: 12}), "block", defender, null), null, "declined: nothing is rolled");
    assert.deepEqual([asked, messages.length], [1, 0]);
    answer = true; queue.push([1, 1, 1, 1, 1]);
    await resolveDefenseStrikes21(attack(1, {ranged: true, distance: 12}), "block", defender, null);
    assert.deepEqual([asked, messages.length], [2, 1], "a Yantra that says so: the Block is rolled");
    queue.push([1, 1, 1, 1, 1]);
    await resolveDefenseStrikes21(attack(1, {ranged: true, distance: 2}), "block", defender, null);
    queue.push([1, 1, 1, 1, 1]);
    await resolveDefenseStrikes21(attack(1, {ranged: true, distance: 12}), "dodge", defender, null);
    queue.push([1, 1, 1, 1, 1]);
    await resolveDefenseStrikes21(attack(1, {distance: 12}), "block", defender, null);
    assert.equal(asked, 2, "Point-Blank, a Dodge and a melee attack are not questioned");
  } finally { dialogs.confirm = confirm; }
});

test("A Stunned defender still defends, with halved dice; 4 Net Strikes is Flow (2.2 pp.205, 238)", async () => {
  messages.length = 0;
  const stunned = makeActor([], {conditions21: {stunned: true}});
  await resolveDefenseStrikes21(attack(1), "block", stunned, null);
  assert.match(messages.at(-1).flavor, /halved to 2<\/strong> \(Stunned\)/);
  const defender = makeActor([]);
  queue.push([6, 6, 6, 6, 6]);
  await resolveDefenseStrikes21(attack(1), "block", defender, null);
  assert.match(messages.at(-1).flavor, /Samadhi \(Flow\).*4 Net Strikes: Test enters Samadhi for 10 Ticks/s);
  assert.equal(defender.toObject().system.conditions21.samadhi, true);
});

test("Winning a Combat Maneuver is a Flurry Opener (2.2 p.231)", async () => {
  messages.length = 0;
  const defender = makeActor([]);
  queue.push([1, 1, 1, 1]);
  await resolveManeuver21({maneuver: "feint", strikes: 2, attacker: "Actor.atk", attackerToken: "", weaponId: "w1"}, defender, null);
  assert.match(messages.at(-1).flavor, /Starter: this win counts as a Flurry Opener/);
  const data = flag(messages.at(-1));
  assert.deepEqual([data.flurry, data.attacker, data.weaponId, data.targets.length], [0, "Actor.atk", "w1", 1]);
  queue.push([6, 6, 6, 6]);
  await resolveManeuver21({maneuver: "feint", strikes: 1, attacker: "Actor.atk"}, defender, null);
  assert.doesNotMatch(messages.at(-1).flavor, /Starter/);
});

test("A failed Stun Check sets Stunned once; fighting on with a Disabled Part is Samadhi (2.2 pp.205, 238)", async () => {
  messages.length = 0;
  const actor = makeActor([]);
  formValues = {demand: 3}; queue.push([1, 1, 1]);
  await stunCheck(actor);
  assert.equal(actor.toObject().system.conditions21.stunned, true);
  assert.match(messages.at(-1).flavor, /READY pushed back 3 Ticks/); assert.match(messages.at(-1).flavor, /all Installed Flame drops/);
  queue.push([1, 1, 1]);
  await stunCheck(actor);
  assert.match(messages.at(-1).flavor, /already Stunned: it does not stack/);
  const hurt = makeActor([]);
  await hurt.update({"system.parts.rarm.damage": 99});
  queue.push([6, 6, 6]);
  await incapacitationCheck(hurt);
  assert.match(messages.at(-1).flavor, /Samadhi for 10 Ticks/);
});

test("0.3.12: the attack names a Part; the dice follow it (Torso +0d, Limb -1d, Head -3d, Controlled +2d)", async () => {
  const run = async extra => {
    messages.length = 0; formValues = {...base, weaponId: "", core: "phy", skill: "beastShrine", ...extra};
    const actor = makeActor([]);
    await killTheBuddha(actor, {targets: []});
    return messages.at(-1);
  };
  // PHYS 3 + Beast Shrine 2 = 5 dice.
  const torso = await run({part: "torso"});
  assert.match(torso.flavor, /Pool 5:/); assert.match(torso.flavor, /aimed at the <strong>Torso<\/strong>/); assert.doesNotMatch(torso.flavor, /Aiming at/);
  assert.equal(flag(torso).part, "torso");
  const head = await run({part: "head"});
  assert.match(head.flavor, /Pool 2:/); assert.match(head.flavor, /Aiming at the Head: -3/); assert.equal(flag(head).part, "head");
  const limb = await run({part: "larm"});
  assert.match(limb.flavor, /Pool 4:/); assert.match(limb.flavor, /Aiming at the Left Arm: -1/);
  const held = await run({part: "head", controlled: true});
  assert.match(held.flavor, /Pool 7:/); assert.match(held.flavor, /Aiming at a Controlled Part \(Head\): \+2/); assert.match(held.flavor, /\(Controlled\)/);
  const none = await run({part: ""});
  assert.equal(flag(none).part, "torso", "no Part named: the Torso");
  assert.match(none.flavor, /\+1 for each Net Strike after the first/); assert.match(none.flavor, /Many Against One/);
  assert.doesNotMatch(none.flavor, /PRESS|SPLIT|BREAK/);
});
