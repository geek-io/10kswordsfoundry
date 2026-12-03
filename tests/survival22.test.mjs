// 0.3.14: Rules 2.2 Food and Eating (pp.256-257), Cooking (p.258), skipped Basket food (pp.219, 246) and Hygiene (p.260).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {FOOD_22, FOOD_KEYS_22, FOOD_CATEGORY_KEYS_22, foodByRoll22, mealStatus22, cookedStatus22, mealHours22, mealActive22, activeBuffs22, mealHp22, eatMeal22, endMeal22,
  cookingBonus22, hygieneTier22, useHygiene22, dirty22, portion22, combinePortions22, ingredientData22, cookedMealData22} from "../scripts/survival22.mjs";
import {derive21, stateModifiers, readyDice21, encumbrance21} from "../scripts/rules21.mjs";

const SYSTEM = "10kswordsfoundry";
const base = (extra = {}) => ({cores: {phy: 2, mot: 2, wit: 2, mnd: 2, spi: 2, voc: 2}, skills: {}, sidhi: 0, parts: {}, conditions21: {}, ...extra});

test("the 24 ingredients: four d6 tables as printed on pp.256-257", () => {
  assert.equal(FOOD_KEYS_22.length, 24);
  for (const cat of FOOD_CATEGORY_KEYS_22) assert.deepEqual(FOOD_KEYS_22.filter(key => FOOD_22[key].cat === cat).map(key => FOOD_22[key].d6), [1, 2, 3, 4, 5, 6], cat);
  const row = (cat, d6) => FOOD_22[foodByRoll22(cat, d6)];
  assert.deepEqual([row("carb", 6).name, row("carb", 6).price, row("carb", 6).buff], ["Garlic Fried Rice (Sinangag)", 6, "Early Shift"]);
  assert.deepEqual([row("protein", 4).buff, row("protein", 6).name, row("protein", 6).price], ["Marrow-Thick", "Foraged Spirit-Mushrooms (Kabute)", 12]);
  assert.deepEqual([row("veggie", 6).buff, row("side", 1).buff, row("side", 5).price], ["Clear Mind", "Wake-Up Sting", 10]);
  assert.match(row("side", 6).text, /3\+ Net Strikes in a Conflict Check instead of 4\+/);
  assert.deepEqual(FOOD_KEYS_22.filter(key => FOOD_22[key].once), ["sukangSili", "kinilaw", "duckEgg", "puto"]);
  for (const key of FOOD_KEYS_22) { assert.ok(FOOD_22[key].text && FOOD_22[key].auto, key); assert.ok([256, 257].includes(FOOD_22[key].page)); }
});

test("Fed and Well-Fed (p.256), cooked meals (p.258) and how long they last", () => {
  assert.deepEqual([mealStatus22([]), mealStatus22(["carb"]), mealStatus22(["carb", "protein", "veggie"]), mealStatus22(["carb", "protein", "veggie", "side"])], ["", "fed", "fed", "wellFed"]);
  assert.equal(mealStatus22(["carb", "carb", "protein", "veggie"]), "fed", "a Full Meal needs one of each");
  assert.deepEqual([cookedStatus22(["carb"], 1), cookedStatus22(["carb", "carb"], 2), cookedStatus22(["carb", "protein", "veggie", "side"], 4)], ["", "fed", "wellFed"]);
  assert.deepEqual([mealHours22(2), mealHours22(2, true), mealHours22(0)], [3, 6, 1]);
  assert.deepEqual([cookingBonus22(0), cookingBonus22(1), cookingBonus22(2), cookingBonus22(5)], [0, 0, 1, 2]);
});

test("eating: a new meal starts the clock; while fed it adds one buff, may upgrade, and never extends", () => {
  const first = eatMeal22({}, {status: "fed", buffs: ["garlicRice", "sardines"], carb: true}, {now: 1000, physique: 2});
  assert.equal(first.started, true);
  assert.deepEqual([first.meal.status, first.meal.hours, first.meal.until, first.meal.buffs], ["fed", 6, 1000 + 6 * 3600, ["garlicRice", "sardines"]]);
  const second = eatMeal22(first.meal, {status: "wellFed", buffs: ["bulalo", "celery"]}, {now: 2000, physique: 2, keep: "celery"});
  assert.deepEqual([second.meal.status, second.meal.until, second.meal.buffs, second.upgraded, second.extended], ["wellFed", first.meal.until, ["garlicRice", "sardines", "celery"], true, false]);
  const ask = eatMeal22(first.meal, {status: "fed", buffs: ["bulalo", "celery"]}, {now: 2000, physique: 2});
  assert.deepEqual([ask.gained, ask.choices], [[], ["bulalo", "celery"]], "with no choice made, nothing is added and the choices are returned");
  const coconut = eatMeal22({}, {status: "fed", buffs: ["coconutRice"], carb: true}, {now: 1, physique: 1});
  assert.equal(coconut.meal.fullBelly, 3);
  assert.equal(mealActive22(first.meal, first.meal.until - 1), true);
  assert.equal(mealActive22(first.meal, first.meal.until), false, "over when the hours run out");
  assert.deepEqual(activeBuffs22(first.meal, first.meal.until), []);
  assert.deepEqual(endMeal22({...first.meal, hungry: true}), {...first.meal, hungry: true, status: "", buffs: [], used: [], until: 0, hours: 0, startedAt: 0, fullBelly: 0});
  // Well-Fed-only buffs (Kabute, Atchara, the "once" Sides) are inactive on a Fed meal.
  assert.deepEqual(activeBuffs22({status: "fed", buffs: ["kabute", "atchara", "duckEgg", "bulalo"]}), ["bulalo"]);
  assert.deepEqual(activeBuffs22({status: "wellFed", buffs: ["kabute", "atchara", "duckEgg", "bulalo"]}), ["kabute", "atchara", "duckEgg", "bulalo"]);
});

test("Part HP: +1 Fed, +3 Well-Fed, Marrow-Thick +1 on the Torso and Head; gone when the hours are up", () => {
  const meal = {status: "wellFed", buffs: ["bulalo"], until: 5000};
  assert.deepEqual([mealHp22(meal, "rarm", 100), mealHp22(meal, "torso", 100), mealHp22(meal, "head", 100), mealHp22(meal, "head", 5000)], [3, 4, 4, 0]);
  const plain = derive21(base(), []), fed = derive21(base({meal22: meal}), [], {now: 100}), over = derive21(base({meal22: meal}), [], {now: 9999});
  assert.equal(plain.parts.rarm.max, 7);
  assert.deepEqual([fed.parts.rarm.max, fed.parts.torso.max, fed.parts.head.max], [10, 11, 11]);
  assert.deepEqual([over.parts.torso.max, over.meal.active, over.meal.expired], [7, false, true]);
  assert.equal(derive21(base({meal22: {status: "fed", buffs: [], until: 0}}), []).parts.lleg.max, 8, "an untimed meal lasts until it is ended");
});

test("Meal Buffs on Checks, READY, Overburden and Bleeding", () => {
  const withBuffs = buffs => { const system = base({meal22: {status: "wellFed", buffs, until: 0}, conditions21: {bleeding: true}}); system.r21 = derive21(system, []); return system; };
  const labels = mods => mods.parts.map(part => `${part.label}:${part.value}`);
  assert.ok(labels(stateModifiers(withBuffs(["celery"]), {core: "mnd", skill: "stillness"})).includes("Clear Mind (Celery & Okra):1"));
  assert.ok(labels(stateModifiers(withBuffs(["celery"]), {core: "mnd", kind: "countermagick"})).includes("Clear Mind (Celery & Okra):1"));
  assert.ok(!labels(stateModifiers(withBuffs(["celery"]), {core: "mnd", skill: "dialectics"})).some(label => /Clear Mind/.test(label)));
  assert.ok(labels(stateModifiers(withBuffs(["sardines"]), {core: "spi", kind: "stun"})).includes("Salt-Grit (Sardines):1"));
  assert.ok(labels(stateModifiers(withBuffs(["ampalaya"]), {core: "phy", kind: "deviation"})).includes("Bitter Bile (Ampalaya):2"));
  assert.ok(labels(stateModifiers(withBuffs([]), {core: "phy"})).includes("Bleeding (physical Check):-1"));
  assert.ok(!labels(stateModifiers(withBuffs(["kangkong"]), {core: "phy"})).some(label => /Bleeding/.test(label)), "Clotting Leaf");
  assert.equal(readyDice21([], {earlyShift: true}), "max(1d6 - 1, 1)");
  assert.equal(readyDice21([], {}), "1d6");
  assert.deepEqual([encumbrance21(35, 30), encumbrance21(35, 30, {ignoreFirst: true}), encumbrance21(70, 30, {ignoreFirst: true})], [2, 0, 3], "Hauler's Back ignores only the x2 tier");
  const loaded = items => derive21(base({meal22: {status: "fed", buffs: ["taro"]}}), items);
  const heavy = [{type: "gear", system: {quantity: 1, r21: {weight: 35}}}];
  assert.deepEqual([loaded(heavy).movement.encumbrance, loaded(heavy).ticks.encumbrance, derive21(base(), heavy).movement.encumbrance], [0, 0, 2]);
});

test("Hungry (skipped Basket food) and a ruined meal", () => {
  const hungry = base({meal22: {hungry: true}}), ruined = base({meal22: {ruined: true}});
  assert.equal(stateModifiers(hungry, {core: "phy"}).total, -1);
  assert.equal(stateModifiers(hungry, {core: "mot"}).total, -1);
  assert.equal(stateModifiers(hungry, {core: "mnd"}).total, 0, "physical Checks only");
  assert.equal(stateModifiers(ruined, {core: "voc"}).total, -1);
});

test("Hygiene (p.260): Musty -1, Dirty -3, Unhygienic -5 on Social Checks; worn gear, the Zip-Hoodie and Atchara", () => {
  assert.deepEqual([{}, {clothing: false}, {clothing: false, freshness: false}, {clothing: false, grooming: false, freshness: false}].map(h => [hygieneTier22(h).label, hygieneTier22(h).dice]),
    [["Clean", 0], ["Musty", -1], ["Dirty", -3], ["Unhygienic", -5]]);
  assert.equal(hygieneTier22({clothing: false, freshness: false}, {always: ["clothing"]}).label, "Musty", "White Robes always satisfy Clothing");
  assert.equal(hygieneTier22({clothing: false, freshness: false}, {covered: true}).label, "Musty", "the Zip-Hoodie downgrades Dirty to Musty");
  assert.equal(hygieneTier22({clothing: false}, {covered: true}).label, "Musty", "the hoodie does nothing for Musty");
  assert.equal(hygieneTier22({clothing: false}, {palate: true}).label, "Clean", "Fresh Palate: Musty to Clean");
  assert.deepEqual(dirty22({}), {clothing: false, grooming: true, freshness: false, covered: false});
  assert.deepEqual(useHygiene22({clothing: false, freshness: false}, "freshness"), {clothing: false, grooming: true, freshness: true, covered: false});
  // On an actor: Social Checks only; Samadhi does not remove it.
  const robes = [{type: "fashion", system: {equipped: true, r21: {coverage: {}}}, flags: {[SYSTEM]: {hygiene22: {always: ["clothing"]}}}}];
  const system = base({hygiene22: {clothing: false, grooming: false, freshness: true}, conditions21: {samadhi: true}});
  system.r21 = derive21(system, []);
  assert.deepEqual([system.r21.hygiene.label, stateModifiers(system, {core: "voc", social: true}).total, stateModifiers(system, {core: "voc"}).total], ["Dirty", -1, 2]);
  const robed = base({hygiene22: {clothing: false, grooming: false}}); robed.r21 = derive21(robed, robes);
  assert.equal(robed.r21.hygiene.label, "Musty");
  const palate = base({hygiene22: {clothing: false}, meal22: {status: "wellFed", buffs: ["atchara"]}}); palate.r21 = derive21(palate, []);
  assert.equal(palate.r21.hygiene.label, "Clean");
});

test("portions: raw parts, counts-as foods, rations, cooked meals and spoiled food", () => {
  const meal = combinePortions22([portion22({key: "steamedRice"}), portion22({cats: ["protein", "side"]}), portion22({key: "celery"})]);
  assert.deepEqual([meal.status, meal.carb, meal.buffs], ["wellFed", true, ["steamedRice", "celery"]]);
  assert.deepEqual(combinePortions22([portion22({ration: true})]).status, "fed");
  const cooked = {meal: {status: "fed", buffs: ["adobo"], carb: false, morale: 1, tempFlame: 1, spoilsAt: 100}};
  assert.deepEqual([combinePortions22([portion22(cooked, {now: 50})]).status, combinePortions22([portion22(cooked, {now: 50})]).morale], ["fed", 1]);
  const spoiled = combinePortions22([portion22(cooked, {now: 100})]);
  assert.deepEqual([spoiled.status, spoiled.ruined, spoiled.spoiled, spoiled.proper], ["", true, true, false]);
  assert.equal(combinePortions22([portion22({meal: {ruined: true}})]).ruined, true);
});

test("item data: ingredients and cooked meals", () => {
  const rice = ingredientData22("garlicRice");
  assert.deepEqual([rice.name, rice.type, rice.system.magCost, rice.system.source, rice.flags[SYSTEM].food22, rice.system.consumable.enabled], ["Garlic Fried Rice (Sinangag)", "gear", 6, "Rules 2.2, p.256", {key: "garlicRice", cat: "carb"}, true]);
  const meal = cookedMealData22({status: "wellFed", cats: ["carb", "protein", "veggie", "side"], buffs: ["steamedRice", "adobo", "celery", "dilis"], carb: true, tempFlame: 1, spoilsAt: 99}, 3);
  assert.equal(meal.system.quantity, 3);
  assert.match(meal.name, /^Well-Fed Meal: Steamed White Rice, Braised Pork or Chicken Adobo/);
  assert.deepEqual([meal.flags[SYSTEM].food22.meal.status, meal.flags[SYSTEM].food22.meal.tempFlame, meal.flags[SYSTEM].food22.meal.spoilsAt], ["wellFed", 1, 99]);
  assert.equal(cookedMealData22({ruined: true}).name, "Ruined Meal");
});

test("catalogs: the Food & Cooking folder, the hygiene Market Items and the gear that always satisfies Hygiene", () => {
  const goods = JSON.parse(readFileSync("data/goods-21.json", "utf8")), folder = goods.folders.find(f => f.name === "Food & Cooking");
  const inFolder = goods.items.filter(item => item.folder === folder._id);
  assert.equal(inFolder.length, 28);
  assert.equal(inFolder.filter(item => item.flags[SYSTEM].food22?.key).length, 24);
  assert.equal(inFolder.filter(item => /Rules reference/.test(item.system.tags)).length, 3);
  assert.ok(inFolder.find(item => item.flags[SYSTEM].food22?.ration));
  const byName = Object.fromEntries(goods.items.map(item => [item.name, item]));
  assert.deepEqual(["Fresh-Shift Wet Wipes (10-pack)", "Lye-Soap Brick", "Mint-Ash Chewsticks (Bundle)", "Knockoff AWW Zip-Hoodie", "Coin-Op Laundromat Tokens (3-pack)"].map(name => [byName[name].system.consumable.enabled, byName[name].system.consumable.hygiene]),
    [[true, "freshness"], [true, "freshness"], [true, "grooming"], [true, "cover"], [true, "clothing"]]);
  assert.deepEqual(byName["Spiced Bone-Broth Cup"].flags[SYSTEM].food22, {cats: ["protein", "side"]});
  assert.deepEqual(byName["Canned Gyrass-Root & Sardines"].flags[SYSTEM].food22, {ration: true});
  assert.equal(new Set(goods.items.map(item => item._id)).size, goods.items.length);
  const gear = JSON.parse(readFileSync("data/sect-gear-21.json", "utf8")).items;
  assert.deepEqual(gear.filter(item => item.flags[SYSTEM].hygiene22).map(item => [item.name, item.flags[SYSTEM].hygiene22.always]).toSorted(),
    [["Immanent White Robes", ["clothing"]], ["Plenipotentiary's Sapphire Vestments", ["freshness"]]]);
});

test("sheet workflows against stand-ins: Eat (items and on the spot), Cook, a spent buff and a hygiene item", async () => {
  const {eat22, cook22, spendBuff22, useHygieneItem22, survivalContext22} = await import("../scripts/food22.mjs");
  const {ingredientData22: data} = await import("../scripts/survival22.mjs");
  const said = [], answers = [];
  const before = {foundry: globalThis.foundry, game: globalThis.game};
  globalThis.game = {time: {worldTime: 1000}, user: {isGM: true}, settings: {get: () => "publicroll"}};
  globalThis.foundry = {applications: {api: {DialogV2: {prompt: async () => answers.shift(), confirm: async () => true}}},
    documents: {ChatMessage: {create: async m => { said.push(m.content); return m; }, getSpeaker: () => ({})}},
    dice: {Roll: class { constructor(formula) { this.formula = formula; } async evaluate() { const n = Number(/^(\d+)d6/.exec(this.formula)?.[1] ?? 1); this.dice = [{results: Array.from({length: n}, () => ({result: 6, active: true}))}]; this.total = 6; return this; }
      async toMessage(data) { said.push(data.flavor); return data; } }},
    utils: {fromUuidSync: () => null}};
  try {
    let n = 0;
    const source = base({morale: {value: 2, barrier: 0}, tempFlame: 0, scorch: 0, meal22: {status: "", buffs: [], used: [], until: 0, hours: 0, startedAt: 0, fullBelly: 0, hungry: true, properMeals: 0, ruined: true}, hygiene22: {clothing: false, grooming: true, freshness: false, covered: false}});
    const items = new Map();
    const add = d => { const id = `i${++n}`; items.set(id, {id, ...structuredClone(d), system: {...structuredClone(d.system)}}); return id; };
    const actor = {name: "Raura", isOwner: true, uuid: "Actor.x",
      get system() { const s = structuredClone(source); s.r21 = derive21(s, [...items.values()], {now: 1000}); return s; },
      toObject: () => ({system: structuredClone(source)}),
      items: {get: id => items.get(id), get contents() { return [...items.values()]; }},
      async update(changes) { for (const [key, value] of Object.entries(changes)) { const path = key.replace(/^system\./, "").split("."); let node = source; while (path.length > 1) node = node[path.shift()] ??= {}; node[path[0]] = structuredClone(value); } },
      async updateEmbeddedDocuments(type, rows) { for (const row of rows) items.get(row._id).system.quantity = row["system.quantity"]; },
      async createEmbeddedDocuments(type, rows) { return rows.map(row => items.get(add(row))); }};
    const rice = add(data("mountainRice")), adobo = add(data("adobo")), celery = add(data("celery")), dilis = add(data("dilis"));
    // Eat a Full Meal: rice, adobo and anchovies from the pack, celery bought on the spot.
    answers.push({picked: [rice, adobo, dilis], spot: ["celery"], quick: false, barrier: "head"});
    await eat22(actor);
    assert.deepEqual([source.meal22.status, source.meal22.hours, source.meal22.until], ["wellFed", 6, 1000 + 6 * 3600], "PHYS 2, with a Carb: 2 × 3 hours");
    assert.deepEqual(source.meal22.buffs.toSorted(), ["adobo", "celery", "dilis", "mountainRice"]);
    assert.deepEqual([source.morale.value, source.parts.head.barrier, source.meal22.ruined, source.meal22.hungry, source.meal22.properMeals], [3, 2, false, true, 1]);
    assert.deepEqual([items.get(rice).system.quantity, items.get(celery).system.quantity], [0, 1]);
    assert.equal(actor.system.r21.parts.rarm.max, 10, "Well-Fed: +3");
    assert.match(said.at(-1), /Well-Fed<\/strong> \(\+3 Max HP to all Parts\) for 6 hours/);
    // A second meal while Well-Fed: one buff kept, hours unchanged.
    const until = source.meal22.until;
    answers.push({picked: [celery], spot: ["sardines"], quick: false, barrier: "torso"}, "sardines");
    await eat22(actor);
    assert.deepEqual([source.meal22.until, source.meal22.buffs.includes("sardines"), source.meal22.buffs.includes("celery"), source.meal22.hungry], [until, true, true, false]);
    // Cook two parts: Fed, 2 servings (all dice are 6 here; 2 dice meet Demand 2 with no excess).
    const taro = add(data("taro")), bulalo = add(data("bulalo"));
    answers.push({picked: [taro, bulalo], core: "mnd", harsh: false, kitchen: false, sprite: true, servings: 2, excess: "servings", adjustment: 0});
    await cook22(actor);
    const cooked = [...items.values()].find(item => item.flags[SYSTEM].food22?.meal);
    assert.deepEqual([cooked.flags[SYSTEM].food22.meal.status, cooked.flags[SYSTEM].food22.meal.morale, cooked.system.quantity], ["fed", 1, 2], "MND 2 + Manual Labor 0: 2 dice, 2 Strikes vs Demand 2, no excess: the 2 servings chosen");
    // A once-per-meal buff needs Well-Fed and its ingredient.
    await assert.rejects(() => spendBuff22(actor, "duckEgg"), /works only while Well-Fed/);
    // Hygiene: Dirty, then soap.
    assert.equal(actor.system.r21.hygiene.label, "Dirty");
    const soap = add({name: "Lye-Soap Brick", type: "gear", system: {quantity: 1, consumable: {enabled: true, hygiene: "freshness"}}, flags: {}});
    await useHygieneItem22(actor, items.get(soap));
    assert.equal(actor.system.r21.hygiene.label, "Musty");
    const context = survivalContext22(actor);
    assert.deepEqual([context.status, context.hp, context.timeLeft, context.hygiene.penalty], ["Well-Fed", 3, "6 h", -1]);
  } finally { globalThis.foundry = before.foundry; globalThis.game = before.game; }
});
