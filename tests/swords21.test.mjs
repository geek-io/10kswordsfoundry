import test from "node:test";
import assert from "node:assert/strict";

// Pure 2.1 Ticks logic (2.1 book pp.22-23, 117, 129), plus the Combat class wrappers against stand-in base classes.
let rules = "2.1";
globalThis.game = {settings: {get: () => rules}};
const {firstReady21, readyOrder21, parseGambit21, nextGambitReady21, actReady21, flashReady21, flurryStep21, flurryEndReady21, stunReady21, tickState21,
  combatClass21, combatantClass21} = await import("../scripts/swords21.mjs");

test("0.3.12: first READY is the d6 alone (2.2 p.24 revised), counted from the live Tick for late arrivals", () => {
  assert.equal(firstReady21(1, 3), 1);
  assert.equal(firstReady21(6, 6), 6, "Speed is no longer added");
  assert.equal(firstReady21(2, 4, 5), 7);
  assert.equal(firstReady21(0), 1, "a READY is never Tick 0");
});

test("Earliest READY sorts first; ties stay stable; combatants without a READY go last", () => {
  const order = [{id: "k", name: "Kurasak", initiative: 3}, {id: "r", name: "Raura", initiative: 6}, {id: "x", name: "Unrolled", initiative: null},
    {id: "s", name: "Stone Lion", initiative: 6}, {id: "y", name: "Yuyan", initiative: 5}].sort(readyOrder21).map(entry => entry.name);
  assert.deepEqual(order, ["Kurasak", "Yuyan", "Raura", "Stone Lion", "Unrolled"]);
});

test("0.3.12: an Act with a Roll adds the full Speed, one without adds 3; a Dash is one without (book example: Kurasak, Raura)", async () => {
  const {recovery22, QUICK_RECOVERY_22, flashCost22} = await import("../scripts/rules21.mjs");
  assert.equal(QUICK_RECOVERY_22, 3);
  assert.deepEqual([recovery22(5, true), recovery22(5, false), recovery22(4), recovery22(2, true)], [5, 3, 4, 3], "never below 3");
  // p.25: Kurasak Dashes on Tick 2, "His Recovery is 3 from Dash: he Acts again on Tick 5". Raura on Tick 6 is next READY on Tick 10 (Speed 4).
  assert.equal(actReady21({tick: 2, recovery: 5, dash: true}), 5);
  assert.equal(actReady21({tick: 6, recovery: 4}), 10);
  assert.equal(actReady21({tick: 6, recovery: 6, rolled: false}), 9);
  assert.equal(actReady21({tick: 6, recovery: 0}), 9, "a READY always advances, by at least 3");
  assert.equal(actReady21({tick: 6, recovery: 5, dash: true, gambit: [9, 13, 17]}), 9, "a Gambit list replaces Recovery");
  // p.24: the first Flash is free, then an accumulating +1 Flame.
  assert.deepEqual([0, 1, 2, 3].map(flashCost22), [0, 1, 2, 3]);
});

test("Gambits plot READY Ticks instead of Recovery", () => {
  assert.deepEqual(parseGambit21("[6... 15... 24... 33... 40... 49...]"), [6, 15, 24, 33, 40, 49]);
  assert.deepEqual(parseGambit21("15, 6, 6, x"), [6, 15]);
  assert.equal(nextGambitReady21([6, 15, 24], 6), 15);
  assert.equal(nextGambitReady21([6, 15, 24], 24), null);
  assert.equal(actReady21({tick: 6, recovery: 4, gambit: [6, 15, 24]}), 15);
  assert.equal(actReady21({tick: 24, recovery: 4, gambit: [6, 15, 24]}), 28, "falls back to Recovery once the list runs out");
});

test("Flash acts now during Recovery and never brings the next READY forward", () => {
  assert.equal(flashReady21({tick: 5, ready: 6, recovery: 4}), 9);
  assert.equal(flashReady21({tick: 5, ready: 12, recovery: 4}), 12);
  assert.throws(() => flashReady21({tick: 6, ready: 6, recovery: 4}), /READY now/);
  assert.throws(() => flashReady21({tick: 6, ready: null, recovery: 4}), /first READY/);
});

test("Flurry: 1 Opener and up to 2 Continuations, no Recovery while it lasts, then Recovery + 1 per continuation (2.2 p.231)", () => {
  let state = flurryStep21({}, {tick: 6, ready: 6, motorics: 5});
  assert.deepEqual(state, {count: 1, from: 6, early: false, base: 6, ready: 7});
  state = flurryStep21(state, {tick: 7, ready: 7, motorics: 5});
  assert.equal(state.count, 2);
  assert.equal(state.ready, 8);
  assert.equal(flurryEndReady21(state, {tick: 8, recovery: 4}), 12);
  assert.throws(() => flurryStep21(state, {tick: 8, ready: 8, motorics: 5}), /up to 2 Continuations/);
  assert.equal(stunReady21({tick: 16, ready: 20}), 23, "the book's example (p.241): READY 20 becomes 23");
  assert.equal(stunReady21({tick: 16, ready: 12}), 19, "an overdue READY counts from the current Tick");
});

test("A Flurry started before the flurrier's READY adds to that READY; an Act already taken this Tick does not count as early", () => {
  const early = flurryStep21({}, {tick: 6, ready: 10, motorics: 4});
  assert.deepEqual(early, {count: 1, from: 6, early: true, base: 10, ready: 7});
  assert.equal(flurryEndReady21(early, {tick: 7, recovery: 4}), 15);
  const acted = flurryStep21({}, {tick: 6, ready: 10, motorics: 4, acted: 6});
  assert.equal(acted.early, false);
  assert.equal(flurryEndReady21(acted, {tick: 7, recovery: 4}), 11);
});

test("Tick state lists who is READY, in Recovery, holding, and the next READY Tick", () => {
  const state = tickState21([{id: "k", name: "Kurasak", initiative: 7}, {id: "r", name: "Raura", initiative: 6}, {id: "s", name: "Stone Lion", initiative: 6},
    {id: "y", name: "Yuyan", initiative: 10, held: {kind: "anticipate"}}, {id: "x", name: "Unrolled", initiative: null}], 6);
  assert.deepEqual(state.ready.map(entry => entry.id), ["r", "s"]);
  assert.deepEqual(state.recovering.map(entry => entry.id), ["k", "y"]);
  assert.deepEqual(state.waiting.map(entry => entry.id), ["y"]);
  assert.deepEqual(state.unrolled.map(entry => entry.id), ["x"]);
  assert.equal(state.nextReady, 7);
  assert.equal(tickState21([], 3).nextReady, null);
});

test("Combat classes use Ticks only under 2.1 and leave 2.0.3 untouched", async () => {
  const calls = [];
  class BaseCombat {
    _sortCombatants(a, b) { return b.initiative - a.initiative; }
    async nextTurn() { calls.push("turn"); } async nextRound() { calls.push("round"); }
    async previousTurn() { calls.push("prevTurn"); } async previousRound() { calls.push("prevRound"); }
  }
  class BaseCombatant { _getInitiativeFormula() { return "1d20"; } }
  const Combat = combatClass21(BaseCombat), Combatant = combatantClass21(BaseCombatant);
  const combat = new Combat();
  const early = {id: "a", initiative: 3}, late = {id: "b", initiative: 9};
  const combatant = Object.assign(new Combatant(), {actor: {system: {r21: {ticks: {speed: 4, recovery: 6}}}}, combat: {round: 0}});
  rules = "2.1";
  assert.ok(combat._sortCombatants(early, late) < 0);
  assert.equal(combatant._getInitiativeFormula(), "1d6", "the d6 alone (2.2 p.24 revised)");
  combatant.combat = {round: 5};
  assert.equal(combatant._getInitiativeFormula(), "1d6 + 5[Tick]", "rolled after the encounter began: counted from the live Tick, and labelled");
  combatant.actor.system.r21.assets = [{key: "hummingbirdPulse", stars: 3}];
  assert.equal(combatant._getInitiativeFormula(), "2d6kl1 + 5[Tick]", "Hummingbird Pulse: roll twice, keep the better (p.216)");
  combatant.actor.system.r21.assets = [];
  await combat.nextTurn(); await combat.previousTurn();
  rules = "2.0";
  assert.ok(combat._sortCombatants(early, late) > 0);
  assert.equal(combatant._getInitiativeFormula(), "1d20");
  await combat.nextTurn(); await combat.previousTurn();
  assert.deepEqual(calls, ["round", "prevRound", "turn", "prevTurn"]);
  rules = "2.1";
});

test("Casting on the tracker: READY moves to the Cast Tick, then Recovery from the Tick it resolves; a broken cast leaves READY alone (2.2 p.281)", async () => {
  const {castTickNow22, castStart22, castEnd22, castBreak22} = await import("../scripts/swords21.mjs");
  const actor = {uuid: "Actor.a", system: {r21: {ticks: {recovery: 4}}}};
  const combatant = {name: "Adept", actor, initiative: 5, isOwner: true, flags: {},
    getFlag(scope, key) { return this.flags[key]; },
    async update(changes) { this.initiative = changes.initiative; this.flags.ticks21 = changes["flags.10kswordsfoundry.ticks21"]; }};
  assert.equal(castTickNow22(actor), null, "no encounter: nothing to count");
  globalThis.game.combat = {started: true, round: 5, combatants: {find: test => [combatant].find(test)}};
  assert.equal(castTickNow22(actor), 5);
  assert.deepEqual(await castStart22(actor, 2), {tick: 5, castTick: 7}, "a Cast Time 2 Magick begun on Tick 5 resolves on Tick 7");
  assert.deepEqual([combatant.initiative, combatant.flags.ticks21.casting], [7, 7]);
  game.combat.round = 7;
  assert.deepEqual(await castEnd22(actor), {tick: 7, recovery: 4, ready: 11});
  assert.deepEqual([combatant.initiative, combatant.flags.ticks21.casting], [11, null]);
  assert.equal(await castBreak22(actor), null, "nothing is being cast");
  await castStart22(actor, 3);
  assert.deepEqual(await castBreak22(actor), {ready: 10}); assert.equal(combatant.flags.ticks21.casting, null);
  delete globalThis.game.combat;
});

test("0.3.12 on the tracker: Act with and without a Roll, Dash, and Flash (first free, then +1 Flame each) against stand-ins", async () => {
  const {act21, flash21, nextFlashCost22} = await import("../scripts/swords21.mjs");
  const said = [];
  const before = globalThis.foundry;
  globalThis.foundry = {documents: {ChatMessage: {create: async data => { said.push(data.content); return data; }}}, applications: {api: {DialogV2: {confirm: async () => true}}}};
  try {
    const source = {ardor: {max: 3, burnt: 0, installed: 0}, scorch: 0, tempFlame: 0, flashes: 0};
    const actor = {name: "Raura", isOwner: true, toObject: () => ({system: structuredClone(source)}),
      get system() { return {...structuredClone(source), availableArdor: source.ardor.max - source.ardor.burnt - source.ardor.installed, r21: {ticks: {recovery: 5}}}; },
      async update(changes) { for (const [key, value] of Object.entries(changes)) { const path = key.replace(/^system\./, "").split("."); let node = source; while (path.length > 1) node = node[path.shift()]; node[path[0]] = value; } }};
    const store = {};
    const combatant = {id: "c1", name: "Raura", isOwner: true, actor, initiative: 4, getFlag: () => store.ticks21,
      async update(changes) { this.initiative = changes.initiative; store.ticks21 = changes["flags.10kswordsfoundry.ticks21"]; }};
    const combat = {started: true, round: 4};
    await act21(combat, combatant);
    assert.equal(combatant.initiative, 9, "a Roll: Tick 4 + Speed 5");
    assert.match(said.at(-1), /Recovery 5 \(a Roll: full Speed 5\) → next READY <strong>Tick 9<\/strong>/);
    combat.round = 9;
    await act21(combat, combatant, {rolled: false});
    assert.equal(combatant.initiative, 12); assert.match(said.at(-1), /Acts without a Roll\. Recovery 3 \(no Roll: 3\)/);
    combat.round = 12;
    await act21(combat, combatant, {dash: true});
    assert.equal(combatant.initiative, 15); assert.match(said.at(-1), /Dashes\. Recovery 3/);
    // Flash during Recovery: free, then 1 Flame, then 2.
    combat.round = 13;
    assert.equal(nextFlashCost22(actor), 0);
    await flash21(combat, combatant);
    assert.deepEqual([source.flashes, source.ardor.burnt, combatant.initiative], [1, 0, 18]);
    assert.match(said.at(-1), /their first Flash since sleeping, free/); assert.match(said.at(-1), /The next Flash burns 1 Flame/);
    combat.round = 14;
    await flash21(combat, combatant);
    assert.deepEqual([source.flashes, source.ardor.burnt, combatant.initiative], [2, 1, 19]);
    assert.match(said.at(-1), /burning 1 Flame \(Flash 2 since sleeping\)/);
    combat.round = 15;
    await flash21(combat, combatant);
    assert.deepEqual([source.flashes, source.ardor.burnt, nextFlashCost22(actor)], [3, 3, 3]);
    // A World Being on a Gambit can neither Flash nor Flurry.
    store.ticks21 = {...store.ticks21, gambit: [9, 13, 17, 21]}; combat.round = 16;
    await assert.rejects(() => flash21(combat, combatant), /runs on a Gambit and cannot Flash/);
  } finally { globalThis.foundry = before; }
});
