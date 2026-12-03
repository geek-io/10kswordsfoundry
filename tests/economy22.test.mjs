// 0.3.17: Rules 2.2 economy — the Work Week, the Basket, housing, Notices and Settlement Days (pp.95, 219-221, 246-250).
import test from "node:test";
import assert from "node:assert/strict";
import {BASKET_KEYS_22, RENTALS_22, RENTAL_KEYS_22, DISTRICTS_22, econ22, housing22, basket22, probationWage22, noticeState22, weekPay22, healOverDays22,
  nextWeekDay22, calendar22, rupture22, cultivationDues22, capitalYield22, debtPayment22, kinDues22, insurance22} from "../scripts/economy22.mjs";
import {derive21} from "../scripts/rules21.mjs";

test("Districts and the eighteen rentals (pp.220, 248-250)", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(DISTRICTS_22).map(([key, d]) => [key, d.basket])), {shanties: 4, ring: 6, heart: 10});
  assert.equal(RENTAL_KEYS_22.length, 18);
  for (const district of Object.keys(DISTRICTS_22)) assert.deepEqual(RENTAL_KEYS_22.filter(key => RENTALS_22[key].district === district).map(key => RENTALS_22[key].d6), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(RENTAL_KEYS_22.map(key => RENTALS_22[key].rent), [40, 50, 55, 60, 65, 75, 100, 110, 115, 120, 140, 160, 250, 280, 300, 320, 350, 450]);
});

test("the Weekly Basket: 28 / 42 / 70♄, the item split, housing discounts and the side-holding", () => {
  assert.deepEqual(basket22({housing: "knuckle"}).items, {food: 14, utilities: 7, fuel: 7, clothing: 7, medicine: 7}, "p.246: the Blessed Ring items as printed");
  assert.equal(basket22({housing: "redShadow"}).total, 28);
  assert.equal(basket22({housing: "jadePavilion"}).total, 70);
  assert.equal(basket22({housing: "bintang"}).items.fuel, 0, "Tapped Current: 0♄ Fuel");
  assert.equal(basket22({housing: "abraxas"}).items.fuel, 0, "Free Steam Heat −1♄/Day off Fuel");
  assert.equal(basket22({housing: "merkabah"}).total, 35, "Pious Upkeep −1♄/Day off the Basket");
  assert.equal(basket22({housing: "knuckle", sideHolding: true}).total, 35, "Semiproletarian −7♄/Week");
  const squat = basket22({housing: "squat", district: "shanties"});
  assert.equal(squat.items.utilities, 0); assert.equal(squat.rows.find(row => row.key === "utilities").available, false);
});

test("housing: Rent share, capacity, Virulence and the Squat", () => {
  const flat = housing22({housing: "heartDeck", roommates: 2});
  assert.deepEqual([flat.rent, flat.share, flat.overCapacity, flat.virulence], [120, 40, false, 0]);
  assert.equal(housing22({housing: "knuckle", roommates: 1}).overCapacity, true, "capacity 1");
  assert.equal(housing22({housing: "custom", district: "heart", rent: 301, roommates: 1}).share, 151, "split evenly, rounded up");
  const squat = housing22({housing: "squat", district: "shanties"});
  assert.deepEqual([squat.rent, squat.noShelter, squat.virulence], [0, true, -4]);
  assert.equal(housing22({}).set, false);
});

test("Wage Tiers, Probation and Fired (p.248), and one Week's pay by Stance (p.246)", () => {
  assert.deepEqual([12, 9, 6, 3, 1, 22, 2].map(probationWage22), [9, 6, 3, 1, 1, 9, 1]);
  assert.deepEqual([0, 1, 2, 3].map(n => noticeState22(n).label), ["In good standing", "Probation (1 Notice)", "Probation (2 Notices)", "Fired & Delisted"]);
  assert.equal(weekPay22({wage: 6}).total, 30, "Reproduction 30♄ for 5 Days");
  assert.equal(weekPay22({wage: 9, stance: "overtime"}).total, 67, "Margin 45 + 50% (fractions dropped)");
  assert.equal(weekPay22({wage: 9, stance: "overtime", overtimeClears: true}).total, 45);
  assert.equal(weekPay22({wage: 6, notices: 1}).total, 15, "Probation: Deprived");
  assert.equal(weekPay22({wage: 6, notices: 3}).total, 0);
  assert.deepEqual([weekPay22({wage: 6, stance: "leave", leaveDays: 2}).days, weekPay22({wage: 6, stance: "leave", leaveDays: 9}).total], [3, 0]);
});

test("healing over Days, the calendar, Rupture, Dues and Fixed Bills", () => {
  assert.deepEqual(healOverDays22(3, 5), {damage: 1, healed: 2, unused: 0}, "3 Days then 2 Days");
  assert.deepEqual(healOverDays22(3, 5, {doubled: true}), {damage: 3, healed: 0, unused: 5});
  assert.deepEqual([1, 8, 15, 22].map(nextWeekDay22), [8, 15, 22, 29]);
  assert.equal(calendar22({day: 15, moon: 2}).label, "Moon 2, Week 3 (Day 15)");
  assert.equal(calendar22({day: 29}).settlement, true);
  assert.deepEqual([1, 3, 6].map(v => rupture22(v).key), ["societal", "squeeze", "quiet"]);
  assert.deepEqual([cultivationDues22({kind: "basic", status: "State"}), cultivationDues22({kind: "advanced", status: "Registered"}), cultivationDues22({kind: "advanced", status: "Illegal"}), cultivationDues22(null)], [30, 100, 0, 0]);
  assert.deepEqual([capitalYield22(2, "hold"), capitalYield22(2, "squeeze"), capitalYield22(2, "superExploit")], [250, 500, 750]);
  assert.deepEqual([debtPayment22(1205), kinDues22(2), insurance22(3)], [121, 20, 1500]);
  assert.deepEqual(econ22({notices: 7, day: 40}).notices, 3);
});

test("Start Week and Settlement Days against stand-ins", async () => {
  const {startWeek22, settlement22, economyContext22} = await import("../scripts/week22.mjs");
  const said = [], answers = [];
  const before = {foundry: globalThis.foundry, game: globalThis.game};
  globalThis.game = {time: {worldTime: 0}, user: {isGM: true}, users: {contents: [{id: "gm", isGM: true}]}, settings: {get: () => "publicroll"}};
  globalThis.foundry = {applications: {api: {DialogV2: {prompt: async () => answers.shift(), confirm: async () => true}}},
    documents: {ChatMessage: {create: async m => { said.push(m); return m; }, getSpeaker: () => ({})}},
    dice: {Roll: class { constructor(formula) { this.formula = formula; } async evaluate() { const n = Number(/^(\d+)d6/.exec(this.formula)?.[1] ?? 1); this.dice = [{results: Array.from({length: n}, () => ({result: 6, active: true}))}]; this.total = 6; return this; }
      async toMessage(data) { said.push({content: data.flavor}); return data; } }}};
  try {
    const source = {cores: {phy: 2, mot: 2, wit: 2, mnd: 2, spi: 2, voc: 2}, skills: {}, sidhi: 1, conditions21: {}, mag: 100, savings: 500, fatigue: 0, scorch: 0,
      ardor: {max: 2, burnt: 1, installed: 0}, morale: {value: 1, barrier: 0}, parts: {rarm: {damage: 2}}, meal22: {hungry: false, properMeals: 0},
      hygiene22: {clothing: true, grooming: true, freshness: true, covered: false},
      econ22: {housing: "knuckle", district: "ring", rent: 0, roommates: 0, sideHolding: false, day: 1, moon: 1, notices: 0, debt: 1000, skipped: {}, fuelMorale: false, clothingWeeks: 0}};
    const items = [{id: "b1", type: "barang", name: "Iron-Badge Beetle", system: {ingested: true, sect: "Law Knight"}},
      {id: "a1", type: "asset", name: "Debt", system: {key: "debt", stars: 1}}, {id: "a2", type: "asset", name: "Capital", system: {key: "capital", stars: 1}}];
    const actor = {name: "Raura", get system() { const s = structuredClone(source); s.r21 = derive21(s, items); return s; }, toObject: () => ({system: structuredClone(source)}),
      items: {contents: items},
      async update(changes) { for (const [key, value] of Object.entries(changes)) { const path = key.replace(/^system\./, "").split("."); let node = source; while (path.length > 1) node = node[path.shift()] ??= {}; node[path[0]] = structuredClone(value); } }};
    const context = economyContext22(actor);
    assert.deepEqual([context.basket.total, context.home.rent, context.pay.total, context.dues], [42, 100, 30, 30], "Law Knight: 6♄/day, State Basic Barang");
    // Week 1: skip Fuel and Clothing, Keep Your Head Down.
    answers.push({paid: {food: true, utilities: true, fuel: false, clothing: false, medicine: true}, from: "mag", stance: "head", leaveDays: 0, clear: false, gain: "union", shift: false});
    await startWeek22(actor);
    assert.deepEqual([source.mag, source.ardor.burnt, source.morale.value, source.parts.rarm.damage, source.econ22.day], [100 - 28 + 30, 0, 2, 0, 8], "28♄ Basket, 30♄ Wage, Flame back, +1 Morale; 2 + 1 Days heal the arm");
    assert.deepEqual([source.econ22.fuelMorale, source.econ22.clothingWeeks, source.econ22.skipped.fuel], [true, 1, true]);
    assert.ok(said.some(m => m.whisper?.includes("gm") && /Quiet Exploitation/.test(m.content)), "the Rupture goes to the GM");
    // Week 2: Take Leave for 2 Days: +2 Notices; last Week's Fuel costs 1 Morale.
    answers.push({paid: {food: true, utilities: true, fuel: true, clothing: true, medicine: true}, from: "savings", stance: "leave", leaveDays: 2, clear: false, gain: "union", shift: false});
    await startWeek22(actor);
    assert.deepEqual([source.savings, source.mag, source.econ22.notices, source.morale.value, source.econ22.day], [458, 102 + 18, 2, 1, 15]);
    // Week 3: Agitate succeeds (all dice 6); Probation pays a Tier lower.
    answers.push({paid: {food: false, utilities: true, fuel: true, clothing: true, medicine: true}, from: "mag", stance: "agitate", leaveDays: 0, clear: false, gain: "gate", shift: true});
    await startWeek22(actor);
    assert.deepEqual([source.mag, source.meal22.hungry, source.econ22.notices], [120 - 28 + 15, true, 2], "Probation: Deprived 3♄ × 5");
    assert.match(said.at(-1).content, /Gate of Need/);
    // Week 4, then Settlement.
    answers.push({paid: {food: true, utilities: true, fuel: true, clothing: true, medicine: true}, from: "mag", stance: "overtime", leaveDays: 0, clear: true, gain: "union", shift: false});
    await startWeek22(actor);
    assert.deepEqual([source.econ22.notices, source.econ22.day], [1, 29]);
    await assert.rejects(() => startWeek22(actor), /Settlement Days/);
    answers.push({paid: {rent: true, dues: true, debt: false}, from: "savings", stances: ["squeeze"], to: "savings"});
    await settlement22(actor);
    assert.deepEqual([source.savings, source.econ22.day, source.econ22.moon, source.econ22.clothingWeeks], [458 - 130 + 200, 1, 2, 0], "Rent 100 + Dues 30; Capital ✦ Squeeze +200");
    assert.match(said.at(-1).content, /Debt: 1\/10 of the 1,000♄ principal: <strong>unpaid/);
    assert.match(said.at(-1).content, /one piece of worn Armor loses 1 Soak/);
  } finally { globalThis.foundry = before.foundry; globalThis.game = before.game; }
});
