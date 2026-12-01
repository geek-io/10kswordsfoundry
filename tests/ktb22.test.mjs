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

test("The verdict names the 1st Net Strike and the Follow-Ups; the Flurry is 2 continuations at +1 Recovery", async () => {
  messages.length = 0;
  const defender = makeActor([]);
  queue.push([1, 1, 1, 1, 1]);
  await resolveDefenseStrikes21(attack(3), "block", defender, null);
  const card = messages.at(-1);
  assert.match(card.flavor, /1st Net Strike lands <strong>3 damage<\/strong>/);
  assert.match(card.flavor, /PRESS \[1\] \+2 damage \(once\) · SPLIT \[1\] 1 to a second Part/);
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
  assert.match(messages.at(-1).flavor, /from 12 m, outside Test&#39;s reach \(1 m\).*no counter-damage/s);
  queue.push([6, 6, 6, 6, 6]);
  await resolveDefenseStrikes21(attack(1, {ranged: true, distance: 1}), "dodge", defender, null);
  assert.match(messages.at(-1).flavor, /data-r21-action="spend"/);
  queue.push([6, 6, 6, 6, 6]);
  await resolveDefenseStrikes21(attack(1, {ranged: true, distance: null}), "dodge", defender, null);
  assert.match(messages.at(-1).flavor, /no distance on the card/);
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
