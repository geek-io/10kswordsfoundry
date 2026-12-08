// Rules 2.2 Food and Eating, Cooking and Foraging (pp.256-258), skipped Basket food (pp.219, 246) and Hygiene (p.260): sheet workflows.
// The rules themselves are in survival22.mjs.
import {FOOD_22, FOOD_KEYS_22, FOOD_CATEGORIES_22, FOOD_CATEGORY_KEYS_22, MEAL_STATUS_22, COOKING_22, FORAGE_22, HUNGRY_22, HYGIENE_USES_22,
  eatMeal22, endMeal22, combinePortions22, portion22, cookedStatus22, cookingBonus22, mealHours22, ingredientData22, cookedMealData22, foodByRoll22, useHygiene22, dirty22} from "./survival22.mjs?v=0.3.25";
import {PARTS, PART_KEYS, CORES, gainTempFlame22, entersFlow} from "./rules21.mjs?v=0.3.25";
import {evaluate21, diceHTML21, partsHTML21, post21, stateFor21, skillRating} from "./roll21.mjs?v=0.3.25";
import {deviationCheck21} from "./scorch21.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";

const SYSTEM = "10kswordsfoundry";
const int = value => Math.trunc(Number(value) || 0);
const Dialog = () => foundry.applications.api.DialogV2;
const now = () => Number(globalThis.game?.time?.worldTime) || 0;
const chat = (actor, html) => foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), content: `<section class="r21-chat">${html}</section>`});
const foodFlag = item => item?.flags?.[SYSTEM]?.food22 ?? null;
const foodItems = actor => (actor.items?.contents ?? []).filter(item => item.type === "gear" && foodFlag(item) && int(item.system.quantity) > 0);
const buffLine = key => `<li><strong>${escapeHTML(FOOD_22[key].buff)}</strong> (${escapeHTML(FOOD_22[key].name)}): ${escapeHTML(FOOD_22[key].text)}</li>`;
export const hoursText22 = seconds => { const s = Math.max(0, Math.round(Number(seconds) || 0)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`; };

const categoryOptions = cat => `<option value="">— none —</option>${FOOD_KEYS_22.filter(key => FOOD_22[key].cat === cat).map(key => `<option value="${key}">${FOOD_22[key].d6}. ${escapeHTML(FOOD_22[key].name)} [${FOOD_22[key].price}♄] — ${escapeHTML(FOOD_22[key].buff)}</option>`).join("")}`;
const barrierOptions = () => `${PART_KEYS.map(key => `<option value="${key}" ${key === "torso" ? "selected" : ""}>${PARTS[key].label}</option>`).join("")}<option value="morale">Morale</option>`;

/** Eat a meal (p.256): food from the pack and food bought and eaten on the spot. */
export async function eat22(actor, {itemId = ""} = {}) {
  const items = foodItems(actor), source = actor.toObject().system, t = now();
  const running = !!actor.system.r21?.meal?.active;
  const rows = items.map(item => { const flag = foodFlag(item), meal = flag.meal, cat = flag.key ? FOOD_CATEGORIES_22[FOOD_22[flag.key]?.cat]?.label : flag.cats ? flag.cats.map(c => FOOD_CATEGORIES_22[c]?.label).join(" + ") : flag.ration ? "Ration" : meal?.ruined ? "Ruined" : MEAL_STATUS_22[meal?.status]?.label ?? "Meal";
    const spoiled = meal?.spoilsAt && t >= meal.spoilsAt;
    return `<label class="attack-option"><input type="checkbox" name="item" value="${item.id}" ${item.id === itemId ? "checked" : ""}> ${escapeHTML(item.name)} × ${int(item.system.quantity)} <small>(${escapeHTML(cat ?? "")}${spoiled ? ", spoiled" : ""})</small></label>`; }).join("");
  const input = await Dialog().prompt({window: {title: `Eat · ${actor.name}`}, classes: ["swords-attack-dialog"],
    content: `<p class="hint">A Full Meal (Carb, Protein, Vegetable, Side) makes you Well-Fed (+3 HP to all Parts); up to 3/4 of one makes you Fed (+1). Fed lasts 1 + PHYS hours (2 × with a Carb). ${running ? "<strong>You are already " + escapeHTML(MEAL_STATUS_22[actor.system.r21.meal.status].label) + ":</strong> this meal does not extend the hours, may raise Fed to Well-Fed, and confers only one of its Meal Buffs (2.2 p.256)." : ""}</p>
      ${rows ? `<h4>From your pack (one serving each)</h4>${rows}` : `<p class="hint">No food carried.</p>`}
      <h4>Bought and eaten on the spot</h4>${FOOD_CATEGORY_KEYS_22.map(cat => `<label>${FOOD_CATEGORIES_22[cat].label}<select name="spot-${cat}">${categoryOptions(cat)}</select></label>`).join("")}
      <label class="attack-option"><input type="checkbox" name="quick"> Corpo quick-food or emergency ration: Fed, no Meal Buffs (2.2 p.258)</label>
      <label>Slow Burn Barrier (Red or Black Mountain Rice) goes on<select name="barrier">${barrierOptions()}</select></label>`,
    ok: {label: "Eat", callback: (event, button) => { const f = button.form.elements, picked = [...button.form.querySelectorAll('input[name="item"]:checked')].map(box => box.value);
      return {picked, spot: FOOD_CATEGORY_KEYS_22.map(cat => f[`spot-${cat}`]?.value).filter(Boolean), quick: !!f.quick?.checked, barrier: f.barrier?.value ?? "torso"}; }}, rejectClose: false});
  if (!input) return null;
  const chosen = input.picked.map(id => actor.items.get(id)).filter(Boolean);
  const portions = [...chosen.map(item => portion22(foodFlag(item), {now: t})), ...input.spot.map(key => portion22({key})), ...(input.quick ? [portion22({ration: true})] : [])];
  if (!portions.filter(Boolean).length) throw new Error("Choose something to eat.");
  const meal = combinePortions22(portions);
  if (meal.spoiled && !await Dialog().confirm({classes: ["swords-fit-dialog"], window: {title: "Spoiled food"}, content: "<p>A cooked meal here is past its 8 hours (2.2 p.258). Eat it anyway? It counts as a ruined meal: −1d on your next Check until you eat something proper.</p>", rejectClose: false})) return null;
  let keep = "";
  if (running && meal.status && meal.buffs.length > 1) {
    keep = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: "One Meal Buff"}, content: `<p>Already ${escapeHTML(MEAL_STATUS_22[actor.system.r21.meal.status].label)}: the new meal confers only one of its Meal Buffs (2.2 p.256).</p><label>Keep<select name="keep">${meal.buffs.map(key => `<option value="${key}">${escapeHTML(FOOD_22[key].buff)} (${escapeHTML(FOOD_22[key].name)})</option>`).join("")}</select></label>`,
      ok: {label: "Keep", callback: (event, button) => button.form.elements.keep.value}, rejectClose: false});
    if (!keep) return null;
  }
  const current = {...source.meal22, status: running ? actor.system.r21.meal.status : ""};
  const result = meal.status ? eatMeal22(current, meal, {now: t, physique: actor.system.cores?.phy, keep}) : {meal: current, gained: [], started: false, upgraded: false};
  const next = {...result.meal}, changes = {}, notes = [];
  // A proper meal clears a ruined-meal penalty and counts toward ending hunger; ruined or spoiled food brings the penalty.
  if (meal.ruined) { next.ruined = true; notes.push("Ruined or spoiled food: −1d on your next Check until you eat something proper (2.2 p.258)."); }
  else if (meal.proper) {
    if (next.ruined) notes.push("The ruined-meal penalty is gone.");
    next.ruined = false;
    if (next.hungry) { next.properMeals = int(next.properMeals) + 1; if (next.properMeals >= HUNGRY_22.meals) { next.hungry = false; next.properMeals = 0; notes.push("Two proper meals: no longer Hungry."); } else notes.push(`Hungry: ${next.properMeals} of ${HUNGRY_22.meals} proper meals.`); }
  }
  changes["system.meal22"] = next;
  // Effects on eating.
  let morale = int(source.morale?.value), temp = int(source.tempFlame), scorch = int(source.scorch), overflow = 0;
  const moraleMax = int(actor.system.r21?.moraleMax);
  const gain = n => { const g = gainTempFlame22(temp, n); temp = g.temp; overflow += g.scorch; };
  if (result.gained.includes("dilis")) { morale = Math.min(Math.max(moraleMax, morale), morale + 1); notes.push("Second Wind: +1 Morale."); }
  if (meal.morale && !meal.ruined) { morale = Math.min(Math.max(moraleMax, morale), morale + meal.morale); notes.push(`Soot Sprite kitchen: +${meal.morale} Morale.`); }
  if (result.gained.includes("kabute") && next.status === "wellFed") { gain(1); notes.push("Womb-charged: +1 Temp Flame."); }
  if (meal.tempFlame && !meal.ruined) { gain(meal.tempFlame); notes.push(`Eaten hot: +${meal.tempFlame} Temp Flame for 1 hour.`); }
  if (result.gained.includes("mountainRice")) {
    if (input.barrier === "morale") { changes["system.morale.barrier"] = Math.max(int(source.morale?.barrier), 2); notes.push("Slow Burn: Barrier 2 on Morale."); }
    else if (PARTS[input.barrier]) { changes[`system.parts.${input.barrier}.barrier`] = Math.max(int(source.parts?.[input.barrier]?.barrier), 2); notes.push(`Slow Burn: Barrier 2 on the ${PARTS[input.barrier].label}.`); }
  }
  if (morale !== int(source.morale?.value)) changes["system.morale.value"] = morale;
  if (temp !== int(source.tempFlame)) changes["system.tempFlame"] = temp;
  if (overflow) { scorch += overflow; changes["system.scorch"] = scorch; notes.push(`${overflow} Temp Flame past 3 becomes Scorch.`); }
  await actor.update(changes);
  const used = chosen.map(item => ({_id: item.id, "system.quantity": int(item.system.quantity) - 1}));
  if (used.length) await actor.updateEmbeddedDocuments("Item", used);
  const statusLine = !meal.status ? (meal.ruined ? "No meal status." : "Nothing here makes a meal.")
    : result.started ? `<strong>${escapeHTML(MEAL_STATUS_22[next.status].label)}</strong> (+${MEAL_STATUS_22[next.status].hp} Max HP to all Parts) for ${next.hours} hours${next.until ? ` (until world time +${hoursText22(next.until - t)})` : ""}.`
    : `Already fed: the hours are not extended.${result.upgraded ? ` Now <strong>${escapeHTML(MEAL_STATUS_22[next.status].label)}</strong>.` : ""}${result.gained.length ? "" : " No new Meal Buff."}`;
  const eaten = [...chosen.map(item => escapeHTML(item.name)), ...input.spot.map(key => escapeHTML(FOOD_22[key].name)), ...(input.quick ? ["quick-food"] : [])].join(", ");
  const message = await chat(actor, `<h3>Meal · ${escapeHTML(actor.name)}</h3><p>Ate ${eaten}.</p><p>${statusLine}</p>${result.gained.length ? `<ul>${result.gained.map(buffLine).join("")}</ul>` : ""}${notes.map(note => `<p>${escapeHTML(note)}</p>`).join("")}<p class="hint">Rules 2.2 pp.256–258.</p>`);
  if (overflow) await deviationCheck21(actor, scorch);
  return message;
}

/** End the meal by hand (its hours are up, or the GM says so). */
export async function endMealNow22(actor) {
  const source = actor.toObject().system;
  if (!source.meal22?.status) return null;
  await actor.update({"system.meal22": endMeal22(source.meal22)});
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong>'s ${escapeHTML(MEAL_STATUS_22[source.meal22.status]?.label ?? "meal")} ends, and its Meal Buffs with it (2.2 p.256).</p>`);
}

/** The "Once while Well-Fed" Meal Buffs (p.257) and their effects. */
export async function spendBuff22(actor, key) {
  const entry = FOOD_22[key], meal = actor.system.r21?.meal, source = actor.toObject().system;
  if (!entry?.once) throw new Error("This Meal Buff is not spent.");
  if (!meal?.buffs?.includes(key)) throw new Error(`${entry.buff} works only while Well-Fed after eating ${entry.name}.`);
  if ((source.meal22?.used ?? []).includes(key)) throw new Error(`${entry.buff} was already used for this meal.`);
  const changes = {"system.meal22.used": [...(source.meal22?.used ?? []), key]};
  let note = "";
  if (key === "sukangSili") { changes["system.conditions21.offBalanced"] = false; note = "Off-Balanced cleared at 0 Recovery."; }
  if (key === "puto") { changes["system.conditions21.samadhi"] = true; note = "Flow on 3+ Net Strikes: Samadhi for 10 Ticks. Clear it under Conditions when it ends."; }
  if (key === "duckEgg") note = "Reroll 1 die on this non-Magick Check.";
  if (key === "kinilaw") {
    const parts = actor.system.r21?.parts ?? {}, list = PART_KEYS.filter(k => parts[k]?.disabled && !parts[k]?.cleaved);
    if (!list.length) throw new Error("No Disabled (and not Cleaved) Part to keep at 1 HP.");
    const part = list.length === 1 ? list[0] : await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: "Fire in the Belly"}, content: `<label>Keep at 1 HP<select name="part">${list.map(k => `<option value="${k}">${PARTS[k].label}</option>`).join("")}</select></label>`,
      ok: {label: "Keep", callback: (event, button) => button.form.elements.part.value}, rejectClose: false});
    if (!part) return null;
    changes[`system.parts.${part}.damage`] = Math.max(0, int(parts[part].max) - 1);
    note = `The ${PARTS[part].label} stays at 1 HP instead of being Disabled.`;
  }
  await actor.update(changes);
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> uses <strong>${escapeHTML(entry.buff)}</strong> (${escapeHTML(entry.name)}): ${escapeHTML(entry.text)}</p>${note ? `<p>${escapeHTML(note)}</p>` : ""}`);
}

/** Cooking (p.258): 30 minutes, DEMAND 2 (3 in harsh conditions) MND or WIT + Manual Labor. */
export async function cook22(actor) {
  const items = foodItems(actor).filter(item => foodFlag(item).key);
  if (!items.length) throw new Error("Cooking needs raw ingredients (Carbs, Proteins, Vegetables, Sides) in the inventory.");
  const input = await Dialog().prompt({window: {title: `Cook · ${actor.name}`}, classes: ["swords-attack-dialog"],
    content: `<p class="hint">30 minutes at a stove, camp-fire or hotplate. At least 2 parts is Fed; 1 Carb, 1 Protein, 1 Vegetable and 1 Side is Well-Fed. Each ingredient gives its Meal Buff (2.2 p.258).</p>
      <h4>Ingredients (one of each is used)</h4>${items.map(item => `<label class="attack-option"><input type="checkbox" name="item" value="${item.id}"> ${escapeHTML(item.name)} × ${int(item.system.quantity)} <small>(${escapeHTML(FOOD_CATEGORIES_22[FOOD_22[foodFlag(item).key].cat].label)})</small></label>`).join("")}
      <label>Core<select name="core"><option value="mnd">Mind</option><option value="wit">Wits</option></select></label>
      <label class="attack-option"><input type="checkbox" name="harsh"> Harsh conditions (DEMAND 3)</label>
      <label class="attack-option"><input type="checkbox" name="kitchen"> Blessed Ring or Exalted Heart kitchen with proper gear (+1d)</label>
      <label class="attack-option"><input type="checkbox" name="sprite"> Cooking with a Soot Sprite INTRA-INT (the meal heals 1 Morale)</label>
      <label>Servings<select name="servings"><option value="1">1</option><option value="2" selected>2</option></select></label>
      <label>Every 2 excess Strikes adds<select name="excess"><option value="servings">+1 serving</option><option value="flame">+1 Temp Flame for 1 hour to anyone eating it hot</option></select></label>
      <label>Bonus / penalty dice<input name="adjustment" type="number" step="1" value="0"></label>`,
    ok: {label: "Cook", callback: (event, button) => { const f = button.form.elements;
      return {picked: [...button.form.querySelectorAll('input[name="item"]:checked')].map(box => box.value), core: f.core.value, harsh: !!f.harsh.checked, kitchen: !!f.kitchen.checked, sprite: !!f.sprite.checked,
        servings: Number(f.servings.value), excess: f.excess.value, adjustment: Number(f.adjustment.value)}; }}, rejectClose: false});
  if (!input) return null;
  const chosen = input.picked.map(id => actor.items.get(id)).filter(Boolean);
  if (!chosen.length) throw new Error("Choose the ingredients to cook.");
  if (!Number.isSafeInteger(input.adjustment)) throw new Error("The adjustment must be a whole number.");
  const system = actor.system, rating = skillRating(system, "manualLabor"), state = stateFor21(actor, input.core, {skill: "manualLabor"});
  const demand = input.harsh ? COOKING_22.harshDemand : COOKING_22.demand, kitchen = input.kitchen ? COOKING_22.kitchenBonus : 0;
  const pool = int(system.cores?.[input.core]) + rating.value + state.total + input.adjustment + kitchen + int(system.checkBonus);
  const {roll, formula, results} = await evaluate21(pool);
  const strikes = results.filter(value => value >= 4).length, success = strikes >= demand, bonus = success ? cookingBonus22(strikes - demand) : 0;
  const keys = chosen.map(item => foodFlag(item).key), cats = keys.map(key => FOOD_22[key].cat), t = now();
  const status = cookedStatus22([...new Set(cats)], keys.length), servings = input.servings + (input.excess === "servings" ? bonus : 0);
  const meal = success ? {status, cats: [...new Set(cats)], buffs: [...new Set(keys)], carb: cats.includes("carb"), morale: input.sprite ? 1 : 0, tempFlame: input.excess === "flame" ? bonus : 0,
    cookedAt: t, spoilsAt: t + COOKING_22.spoilHours * 3600, cook: actor.name} : {ruined: true, cookedAt: t, cook: actor.name};
  await actor.updateEmbeddedDocuments("Item", chosen.map(item => ({_id: item.id, "system.quantity": int(item.system.quantity) - 1})));
  const [created] = await actor.createEmbeddedDocuments("Item", [cookedMealData22(meal, success ? servings : input.servings)]);
  const flow = entersFlow(strikes, demand) && !system.conditions21?.samadhi;
  if (flow && actor.isOwner) await actor.update({"system.conditions21.samadhi": true});
  const html = `<h3>Cooking · ${CORES[input.core].abbr} + Manual Labor</h3>
    <p class="r21-result ${success ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${demand} — ${success ? `Success${strikes > demand ? ` (${strikes - demand} excess)` : ""}` : "the batch is burnt or ruined"}</p>${diceHTML21(results)}
    <p>Pool ${pool}: ${CORES[input.core].abbr} ${int(system.cores?.[input.core])} + Manual Labor ${rating.value}${kitchen ? " + kitchen 1" : ""}${input.adjustment ? ` ${input.adjustment > 0 ? "+" : ""}${input.adjustment}` : ""}. ${formula}</p>${partsHTML21(state.parts)}
    <p>${success ? `<strong>${escapeHTML(created?.name ?? "Meal")}</strong> × ${servings}: ${status ? `${escapeHTML(MEAL_STATUS_22[status].label)} (+${MEAL_STATUS_22[status].hp} Max HP to all Parts)` : "a single part is no meal (Fed needs 2 parts)"}${meal.carb ? ", with a Carb (2 × [1 + PHYS] hours)" : ""}.${meal.tempFlame ? ` Eaten hot: +${meal.tempFlame} Temp Flame for 1 hour.` : ""}${meal.morale ? " Heals 1 Morale when eaten (Soot Sprite)." : ""} Keeps 8 hours.`
      : "The ingredients are wasted. Anyone forced to eat it takes −1d on their next Check until they eat something proper."}</p>
    ${flow ? `<p class="r21-result success"><strong>Flow:</strong> Strikes reached the Demand + 3: Samadhi for 10 Ticks.</p>` : ""}<p class="hint">Rules 2.2 p.258.</p>`;
  return post21(actor, roll, html, {[SYSTEM]: {cook22: {strikes, demand, success}}});
}

/** Foraging (p.256): a 10-minute DEMAND 2 WIT + PRIMEVAL MIND Check. What is found is the table's call; the tables are d6. */
export async function forage22(actor) {
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Forage · ${actor.name}`},
    content: `<p class="hint">Ten minutes in the wilds. Lunar colonies, orbital stations and alien planets may be harder (2.2 p.256).</p><label>Demand<input name="demand" type="number" min="1" step="1" value="${FORAGE_22.demand}"></label><label>Bonus / penalty dice<input name="adjustment" type="number" step="1" value="0"></label>`,
    ok: {label: "Forage", callback: (event, button) => ({demand: Number(button.form.elements.demand.value), adjustment: Number(button.form.elements.adjustment.value)})}, rejectClose: false});
  if (!input) return null;
  if (!Number.isSafeInteger(input.demand) || input.demand < 1 || !Number.isSafeInteger(input.adjustment)) throw new Error("Use a positive Demand and a whole-number adjustment.");
  const system = actor.system, rating = skillRating(system, FORAGE_22.skill), state = stateFor21(actor, FORAGE_22.core, {skill: FORAGE_22.skill});
  const pool = int(system.cores?.wit) + rating.value + state.total + input.adjustment + int(system.checkBonus);
  const {roll, formula, results} = await evaluate21(pool);
  const strikes = results.filter(value => value >= 4).length, success = strikes >= input.demand;
  const message = await post21(actor, roll, `<h3>Foraging · WIT + Primeval Mind</h3><p class="r21-result ${success ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${input.demand} — ${success ? "food found" : "nothing edible"}</p>${diceHTML21(results)}<p>Pool ${pool}. ${formula}</p>${partsHTML21(state.parts)}<p class="hint">Rules 2.2 p.256.</p>`);
  if (!success) return message;
  const found = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: "What was found"}, content: `<p class="hint">The book leaves what is found to the table. Pick it, or roll the d6 table of a category.</p>
      <label>Ingredient<select name="key"><option value="">— roll instead —</option>${FOOD_CATEGORY_KEYS_22.map(cat => `<optgroup label="${FOOD_CATEGORIES_22[cat].plural}">${FOOD_KEYS_22.filter(key => FOOD_22[key].cat === cat).map(key => `<option value="${key}">${FOOD_22[key].d6}. ${escapeHTML(FOOD_22[key].name)}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <label>Or roll d6 on<select name="cat">${FOOD_CATEGORY_KEYS_22.map(cat => `<option value="${cat}">${FOOD_CATEGORIES_22[cat].plural}</option>`).join("")}</select></label>`,
    ok: {label: "Add to inventory", callback: (event, button) => ({key: button.form.elements.key.value, cat: button.form.elements.cat.value})}, rejectClose: false});
  if (!found) return message;
  let key = found.key;
  if (!key) { const d6 = await new foundry.dice.Roll("1d6").evaluate({allowInteractive: false}); key = foodByRoll22(found.cat, d6.total); }
  if (!FOOD_22[key]) return message;
  await actor.createEmbeddedDocuments("Item", [ingredientData22(key)]);
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> forages <strong>${escapeHTML(FOOD_22[key].name)}</strong> (${escapeHTML(FOOD_22[key].buff)}).</p>`);
}

/** Hygiene items (pp.315-316): Wet Wipes, Lye-Soap, Chewsticks, Laundromat Tokens and the Zip-Hoodie. */
export async function useHygieneItem22(actor, item) {
  const kind = item?.system?.consumable?.hygiene;
  if (!HYGIENE_USES_22[kind]) throw new Error("This item does nothing for Hygiene.");
  if (int(item.system.quantity) < 1) throw new Error(`No ${item.name} remain.`);
  const source = actor.toObject().system;
  await actor.update({"system.hygiene22": useHygiene22(source.hygiene22, kind)});
  await actor.updateEmbeddedDocuments("Item", [{_id: item.id, "system.quantity": int(item.system.quantity) - 1}]);
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> uses <strong>${escapeHTML(item.name)}</strong>: ${escapeHTML(HYGIENE_USES_22[kind].label)} (2.2 p.260).</p>`);
}
export async function hygiene22(actor, what) {
  const source = actor.toObject().system, current = source.hygiene22 ?? {};
  const next = what === "dirty" ? dirty22(current) : what === "wash" ? {...useHygiene22(current, "all"), covered: false} : what === "uncover" ? {...useHygiene22(current), covered: false} : null;
  if (!next) throw new Error("Unknown Hygiene action.");
  return actor.update({"system.hygiene22": next});
}

/** GM side: a meal whose world-time hours are up ends by itself. */
export function registerSurvival22() {
  Hooks.on("updateWorldTime", async worldTime => {
    if (!game.user?.isGM) return;
    const actors = [...(game.actors?.contents ?? []), ...(canvas?.tokens?.placeables ?? []).filter(token => !token.document?.actorLink).map(token => token.actor).filter(Boolean)];
    for (const actor of actors) {
      const meal = actor.system?.meal22;
      if (!meal?.status || !meal.until || worldTime < meal.until) continue;
      try { await actor.update({"system.meal22": endMeal22(actor.toObject().system.meal22)}); } catch (error) { console.warn("10,000 Swords | could not end a meal.", error); }
    }
  });
}

/** Sheet context for the Food & Hygiene panel. */
export function survivalContext22(actor) {
  const meal = actor.system.r21?.meal ?? {}, hygiene = actor.system.r21?.hygiene ?? {}, source = actor.toObject?.().system ?? actor.system, t = now();
  const left = meal.active && meal.until ? meal.until - t : 0;
  return {
    status: meal.active ? MEAL_STATUS_22[meal.status].label : "", hp: meal.active ? MEAL_STATUS_22[meal.status].hp : 0, expired: !!meal.expired,
    hours: int(source.meal22?.hours), timeLeft: left > 0 ? hoursText22(left) : "", untimed: meal.active && !meal.until,
    buffs: (meal.buffs ?? []).map(key => ({key, ...FOOD_22[key], used: (meal.used ?? []).includes(key), spendable: !!FOOD_22[key].once && !(meal.used ?? []).includes(key),
      count: key === "coconutRice" ? `${int(meal.fullBelly)} of ${FOOD_22.coconutRice.uses} left` : ""})),
    marrow: (meal.buffs ?? []).includes("bulalo"), hungry: !!source.meal22?.hungry, properMeals: int(source.meal22?.properMeals), ruined: !!source.meal22?.ruined,
    hygiene: {...hygiene, parts: ["clothing", "grooming", "freshness"].map(key => ({key, label: {clothing: "Clothing", grooming: "Grooming", freshness: "Freshness"}[key],
      text: {clothing: "Clean clothes", grooming: "Hair and teeth brushed", freshness: "Showered with soap"}[key], ok: source.hygiene22?.[key] !== false, always: (hygiene.always ?? []).includes(key)})),
      covered: !!source.hygiene22?.covered, penalty: int(hygiene.dice)}
  };
}
