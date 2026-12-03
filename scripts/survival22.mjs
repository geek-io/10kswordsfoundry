// Rules 2.2 survival rules: Food and Eating (p.256), the Meal Buff tables (pp.256-257), Cooking (p.258), skipping Basket food
// (pp.219, 246) and the Hygiene System (p.260). Pure: no Foundry globals, so the tests can load it.
const int = value => Math.trunc(Number(value) || 0);

/** The four parts of a Full Meal (p.258: 1 Carb, 1 Protein, 1 Veggie, 1 Side). */
export const FOOD_CATEGORIES_22 = Object.freeze({
  carb: {label: "Carbohydrate", plural: "Carbohydrates", page: 256},
  protein: {label: "Protein", plural: "Proteins", page: 256},
  veggie: {label: "Vegetable", plural: "Vegetables", page: 257},
  side: {label: "Side", plural: "Sides", page: 257}
});
export const FOOD_CATEGORY_KEYS_22 = Object.freeze(Object.keys(FOOD_CATEGORIES_22));

/**
 * The 24 ingredients, d6 per category, with their Meal Buffs as printed (pp.256-257).
 * `once`: "Once while Well-Fed" buffs, spent from the sheet. `wellFed`: works only while Well-Fed. `uses`: a counted buff.
 * `auto`: what the system does by itself; anything else is shown on the sheet for the table to apply.
 */
export const FOOD_22 = Object.freeze({
  steamedRice: {cat: "carb", d6: 1, page: 256, name: "Steamed White Rice", price: 2, buff: "Steady Labor", text: "Ignore the +1 Recovery penalty on your first Dash each Structured Situation.",
    auto: "Shown on the sheet. The revised Ticks rules (2.2 p.24) give a Dash a flat Recovery 3, so there is no +1 to ignore."},
  mountainRice: {cat: "carb", d6: 2, page: 256, name: "Red or Black Mountain Rice", price: 3, buff: "Slow Burn", text: "Grants +2 Barrier.",
    auto: "When eaten, +2 Barrier on the Part or Morale you choose (Barriers never stack: the higher one is kept)."},
  coconutRice: {cat: "carb", d6: 3, page: 256, name: "Coconut Rice (Sinangag sa Gata)", price: 4, buff: "Full Belly", text: "Gain +1 to up to three PHYS based Checks.", uses: 3,
    auto: "Three uses. The Check dialog offers +1 die on a Physique Check while uses remain."},
  taro: {cat: "carb", d6: 4, page: 256, name: "Boiled Taro or Sweet Potato (Kamote)", price: 3, buff: "Hauler's Back", text: "Ignore the first tier of Overburden and gain +1d on lifting, climbing, or hauling Checks.",
    auto: "The first tier of Overburden (up to ×2 the Carry Limit) is ignored for Checks, Movement and Speed. Add the +1d on lifting, climbing or hauling by hand."},
  millet: {cat: "carb", d6: 5, page: 256, name: "Toasted Millet Porridge (Lugaw)", price: 4, buff: "Quick Feet", text: "Gain +1m Basic Move when moving during a Flurry or retreating.",
    auto: "Shown on the sheet."},
  garlicRice: {cat: "carb", d6: 6, page: 256, name: "Garlic Fried Rice (Sinangag)", price: 6, buff: "Early Shift", text: "Subtract −1 from your 1d6 + Speed starting READY roll (minimum Tick 1).",
    auto: "The first READY roll on the Ticks tracker is 1d6 − 1, never below 1."},
  sardines: {cat: "protein", d6: 1, page: 256, name: "Canned Sardines or Dried Tilapia", price: 2, buff: "Salt-Grit", text: "Gain +1d on Stun Checks against Head-hit Stun and Knockback collisions.",
    auto: "+1 die on the sheet's Stun Check. Add it by hand on Knockback collisions."},
  milkfish: {cat: "protein", d6: 2, page: 256, name: "Grilled Milkfish (Bangus) or Squid", price: 5, buff: "Iron Sinew", text: "1-in-6 chance of getting +1d on a Control Combat Maneuver.",
    auto: "Find an Opening → Control rolls a d6; on a 6 the Check gets +1 die."},
  adobo: {cat: "protein", d6: 3, page: 256, name: "Braised Pork or Chicken Adobo", price: 7, buff: "Heavy Hand", text: "Every net Strike also pushes 1m after the KILL THE BUDDHA.",
    auto: "Shown on the sheet."},
  bulalo: {cat: "protein", d6: 4, page: 257, name: "Stewed Carabao or Beef Shank (Bulalo)", price: 8, buff: "Marrow-Thick", text: "Gain an additional +1 Max HP on your Torso and Head while Fed or Well-Fed.",
    auto: "+1 maximum HP on the Torso and Head while the meal lasts."},
  oysters: {cat: "protein", d6: 5, page: 257, name: "Oysters, Mussels, or Octopus", price: 8, buff: "Slick Grip", text: "Foes suffer −1d when attempting to establish Control over your Limbs or Weapons.",
    auto: "A foe's Control on one of your Limbs, or a Disarm, rolls −1 die when you are the target."},
  kabute: {cat: "protein", d6: 6, page: 257, name: "Foraged Spirit-Mushrooms (Kabute)", price: 12, buff: "Womb-charged", text: "Gain +1 temp Flame while Well-Fed.", wellFed: true,
    auto: "When a Well-Fed meal is eaten, +1 Temp Flame (held Temp Flame is capped at 3; more becomes Scorch)."},
  kangkong: {cat: "veggie", d6: 1, page: 257, name: "Sautéed Water Spinach (Kangkong)", price: 2, buff: "Clotting Leaf", text: "Reduce Bleeding damage after 1 minute by 2 (min 1) and ignore the −1d penalty from your first Bleeding Part.",
    auto: "The −1 Bleeding penalty on physical Checks is ignored. Reduce the Bleeding damage by hand."},
  ampalaya: {cat: "veggie", d6: 2, page: 257, name: "Bitter Gourd (Ampalaya)", price: 2, buff: "Bitter Bile", text: "Gain +2d against poisons, venoms, infections, and Deviation Checks.",
    auto: "+2 dice on Deviation Checks. Add them by hand against poisons, venoms and infections."},
  moringa: {cat: "veggie", d6: 3, page: 257, name: "Moringa Leaf Soup (Malunggay)", price: 3, buff: "Green Balm", text: "Any Healing you receive (Pills, White Sorcery, or triage) restores +1 extra HP (once per Part while Fed).",
    auto: "Shown on the sheet."},
  daikon: {cat: "veggie", d6: 4, page: 257, name: "Daikon Radish & Cabbage", price: 5, buff: "Cool Meridian", text: "Reduce all Aflame damage by 1.",
    auto: "Shown on the sheet."},
  eggplant: {cat: "veggie", d6: 5, page: 257, name: "Daikon Charred Eggplant & String Beans", price: 3, buff: "Grounded Stance", text: "Reduce all incoming Knockback distances by 1m (minimum 1m).",
    auto: "Shown on the sheet."},
  celery: {cat: "veggie", d6: 6, page: 257, name: "Crisp Celery & Okra", price: 5, buff: "Clear Mind", text: "Gain +1d on [MND/HRT + STILLNESS] Checks and Countermagick rolls.",
    auto: "+1 die on Mind or Heart + Stillness Checks (Social Defense included) and on Countermagick."},
  sukangSili: {cat: "side", d6: 1, page: 257, name: "Spiced Cane Vinegar (Sukang Sili)", price: 5, buff: "Wake-Up Sting", text: "Once while Well-Fed, immediately clear Off-Balance on your READY Tick at 0 Recovery.", once: true, wellFed: true,
    auto: "Use it from the sheet: clears Off-Balanced."},
  dilis: {cat: "side", d6: 2, page: 257, name: "Fried Anchovies (Dilis) & Soy Sauce", price: 3, buff: "Second Wind", text: "Immediately Heal 1 Morale upon finishing the meal.",
    auto: "When eaten, heals 1 Morale (up to the maximum)."},
  atchara: {cat: "side", d6: 3, page: 257, name: "Pickled Papaya (Atchara)", price: 5, buff: "Fresh Palate", text: "Reduce your Hygiene Social penalty by 1 tier (e.g., Musty → Clean, Dirty → Musty) while Well-Fed.", wellFed: true,
    auto: "While Well-Fed, the sheet's Hygiene tier is one better."},
  kinilaw: {cat: "side", d6: 4, page: 257, name: "Raw Fish in Vinegar (Kinilaw) & Chilis", price: 7, buff: "Fire in the Belly", text: "Once while Well-Fed, if a Hit would Disable a Part, keep it at 1 HP instead (does not prevent Cleave).", once: true, wellFed: true,
    auto: "Use it from the sheet on the Part: its damage is set to leave 1 HP."},
  duckEgg: {cat: "side", d6: 5, page: 257, name: "Salted Duck Egg (Itlog na Maalat)", price: 10, buff: "Lucky Bite", text: "Once while Well-Fed, reroll 1 die on a single non-Magick Check.", once: true, wellFed: true,
    auto: "Use it from the sheet to mark it spent; reroll the die by hand."},
  puto: {cat: "side", d6: 6, page: 257, name: "Steamed or Glutinous Rice Cake (Puto / Kakanin)", price: 5, buff: "Sweet Flow", text: "Once while Well-Fed, enter Samadhi (Flow) on 3+ Net Strikes in a Conflict Check instead of 4+.", once: true, wellFed: true,
    auto: "Use it from the sheet when a Conflict Check wins by 3: it sets Samadhi."}
});
export const FOOD_KEYS_22 = Object.freeze(Object.keys(FOOD_22));
export const foodByRoll22 = (cat, d6) => FOOD_KEYS_22.find(key => FOOD_22[key].cat === cat && FOOD_22[key].d6 === int(d6)) ?? null;

/** p.256: Fed +1 HP to all Parts, Well-Fed +3. p.258: "+1 / +3 Max HP to all Parts". */
export const MEAL_STATUS_22 = Object.freeze({
  "": {label: "Not fed", hp: 0, rank: 0},
  fed: {label: "Fed", hp: 1, rank: 1},
  wellFed: {label: "Well-Fed", hp: 3, rank: 2}
});
export const MEAL_STATUS_KEYS_22 = Object.freeze(Object.keys(MEAL_STATUS_22));
const rank = status => MEAL_STATUS_22[status]?.rank ?? 0;
export const betterStatus22 = (a, b) => rank(b) > rank(a) ? b : (MEAL_STATUS_22[a] ? a : "");

/** p.256: a Full Meal (all four parts) is Well-Fed; up to 3/4 of one is Fed. */
export function mealStatus22(categories = []) {
  const set = new Set([...categories].filter(cat => FOOD_CATEGORIES_22[cat]));
  return set.size >= 4 ? "wellFed" : set.size ? "fed" : "";
}
/** p.258: a cooked meal of at least 2 parts is Fed; 1 Carb, 1 Protein, 1 Veggie and 1 Side is Well-Fed. A single part is no meal. */
export function cookedStatus22(categories = [], parts = categories.length) {
  return int(parts) < 2 ? "" : mealStatus22(categories);
}
/** p.256: Fed lasts 1 + PHYS hours. p.258: with a Carb in the meal, its Meal Buffs last 2 × [1 + PHYS] hours. Buffs end when the
 *  Fed status ends (p.256), so a meal with a Carb keeps the whole status for the doubled time (a Reading). */
export const mealHours22 = (physique, carb = false) => (1 + Math.max(0, int(physique))) * (carb ? 2 : 1);

/** p.258 Cooking: DEMAND 2, 3 in harsh conditions; MND or WIT + Manual Labor; 30 minutes; 1-2 servings. */
export const COOKING_22 = Object.freeze({demand: 2, harshDemand: 3, minutes: 30, spoilHours: 8, kitchenBonus: 1, page: 258});
/** p.258: every 2 excess Strikes is +1 serving, or +1 Temp Flame for 1 hour to anyone eating it hot. */
export const cookingBonus22 = excess => Math.floor(Math.max(0, int(excess)) / 2);
/** p.256: foraging in the wilds is a 10-minute DEMAND 2 WIT + PRIMEVAL MIND Check. */
export const FORAGE_22 = Object.freeze({demand: 2, minutes: 10, core: "wit", skill: "primevalMind", page: 256});

/** A meal on the actor is active while it has a status and its time (world seconds) has not run out. */
export function mealActive22(meal, now = null) {
  if (!meal || !MEAL_STATUS_22[meal.status] || !meal.status) return false;
  const until = Number(meal.until) || 0;
  return !until || now === null || now === undefined || Number(now) < until;
}
/** The Meal Buffs that work right now: Well-Fed-only buffs need Well-Fed; spent "once" buffs are listed but flagged. */
export function activeBuffs22(meal, now = null) {
  if (!mealActive22(meal, now)) return [];
  return [...new Set(meal.buffs ?? [])].filter(key => FOOD_22[key] && (!FOOD_22[key].wellFed || meal.status === "wellFed"));
}
/** Maximum HP added to a Part by the meal: +1 / +3 everywhere, and Marrow-Thick +1 on the Torso and Head (p.257). */
export function mealHp22(meal, partKey, now = null) {
  if (!mealActive22(meal, now)) return 0;
  const buffs = activeBuffs22(meal, now);
  return MEAL_STATUS_22[meal.status].hp + (buffs.includes("bulalo") && ["torso", "head"].includes(partKey) ? 1 : 0);
}

/**
 * Eating (p.256). `current` is the actor's meal; `portion` is what is eaten now: {status, buffs, carb}.
 * - Nothing running: the new status for 1 + PHYS hours (doubled with a Carb), with all the meal's buffs.
 * - Already Fed or Well-Fed: the hours are not extended; Well-Fed overwrites Fed; the new meal confers only one of its buffs (`keep`).
 */
export function eatMeal22(current = {}, portion = {}, {now = 0, physique = 0, keep = ""} = {}) {
  const status = MEAL_STATUS_22[portion.status] ? portion.status : "";
  const buffs = [...new Set(portion.buffs ?? [])].filter(key => FOOD_22[key]);
  const running = mealActive22(current, now);
  if (running) {
    const chosen = buffs.includes(keep) ? keep : buffs.length === 1 ? buffs[0] : "";
    const next = {...current, status: betterStatus22(current.status, status), buffs: [...new Set([...(current.buffs ?? []), ...(chosen ? [chosen] : [])])]};
    if (chosen === "coconutRice" && !(current.buffs ?? []).includes("coconutRice")) next.fullBelly = FOOD_22.coconutRice.uses;
    return {meal: next, gained: chosen ? [chosen] : [], upgraded: rank(next.status) > rank(current.status), extended: false, started: false, choices: buffs.length > 1 && !chosen ? buffs : []};
  }
  if (!status) return {meal: {...current}, gained: [], upgraded: false, extended: false, started: false, choices: []};
  const hours = mealHours22(physique, !!portion.carb), start = Number(now) || 0;
  const meal = {...current, status, buffs, used: [], hours, startedAt: start, until: start ? start + hours * 3600 : 0, fullBelly: buffs.includes("coconutRice") ? FOOD_22.coconutRice.uses : 0};
  return {meal, gained: buffs, upgraded: false, extended: false, started: true, choices: []};
}
/** A cleared meal: status and buffs gone; hunger and a ruined-meal penalty are kept. */
export const endMeal22 = (meal = {}) => ({...meal, status: "", buffs: [], used: [], until: 0, hours: 0, startedAt: 0, fullBelly: 0});

/** pp.219, 246: skipping Basket food doubles natural wound healing time and is −1d on all physical Checks until two proper meals in a Day. */
export const HUNGRY_22 = Object.freeze({dice: -1, meals: 2, page: 219});
/** p.258: a burnt batch is −1d on the next Check until something proper is eaten. */
export const RUINED_22 = Object.freeze({dice: -1, page: 258});

/** p.260 Hygiene: Clothing, Grooming and Freshness. */
export const HYGIENE_PARTS_22 = Object.freeze({
  clothing: {label: "Clothing", text: "Clean clothes."},
  grooming: {label: "Grooming", text: "Hair and teeth brushed."},
  freshness: {label: "Freshness", text: "Showered with soap."}
});
export const HYGIENE_KEYS_22 = Object.freeze(Object.keys(HYGIENE_PARTS_22));
/** Missing none: clean. One: Musty, −1d Social. Two: Dirty, −3d. All three: Unhygienic, −5d. */
export const HYGIENE_TIERS_22 = Object.freeze([
  {key: "clean", label: "Clean", dice: 0},
  {key: "musty", label: "Musty", dice: -1},
  {key: "dirty", label: "Dirty", dice: -3},
  {key: "unhygienic", label: "Unhygienic", dice: -5}
]);
/**
 * The Hygiene tier. `always` lists parts a worn item always satisfies (Immanent White Robes: Clothing; the Courtesan Perfume:
 * Freshness). `covered` is the Knockoff Zip-Hoodie (p.315: Dirty down to Musty for 1 Scene). `palate` is Atchara while Well-Fed
 * (p.257: one tier better).
 */
export function hygieneTier22(hygiene = {}, {always = [], covered = false, palate = false} = {}) {
  const missing = HYGIENE_KEYS_22.filter(key => hygiene[key] === false && !always.includes(key));
  let tier = missing.length;
  const notes = [];
  if (covered && tier >= 2) { tier -= 1; notes.push("Zip-Hoodie over the mess (this Scene)"); }
  if (palate && tier >= 1) { tier -= 1; notes.push("Fresh Palate (Atchara, Well-Fed)"); }
  return {...HYGIENE_TIERS_22[tier], tier, missing, notes};
}
/** What a hygiene item does when used (pp.315-316): it satisfies one part, or covers the mess for a Scene. */
export const HYGIENE_USES_22 = Object.freeze({
  freshness: {label: "Satisfies Freshness"},
  grooming: {label: "Satisfies Grooming"},
  clothing: {label: "Restores Clothing"},
  cover: {label: "Covers Dirty as Musty for 1 Scene"},
  all: {label: "Satisfies all three"}
});
export function useHygiene22(hygiene = {}, kind = "") {
  const next = {clothing: hygiene.clothing !== false, grooming: hygiene.grooming !== false, freshness: hygiene.freshness !== false, covered: !!hygiene.covered};
  if (kind === "all") Object.assign(next, {clothing: true, grooming: true, freshness: true});
  else if (kind === "cover") next.covered = true;
  else if (HYGIENE_PARTS_22[kind]) next[kind] = true;
  return next;
}
/** p.260: "Some actions can cause one to become dirty (rolling into mud, getting caked in blood, and so on)": Clothing and Freshness. */
export const dirty22 = (hygiene = {}) => ({...useHygiene22(hygiene), clothing: false, freshness: false, covered: false});

// ---------------------------------------------------------------------------------------------------- items and portions
const SYSTEM = "10kswordsfoundry";
const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const NO_COVER = {rleg: 0, lleg: 0, rarm: 0, larm: 0, torso: 0, head: 0};
const food = (consumable = {}) => ({enabled: true, apCost: 0, health: 0, burntArdor: 0, morale: 0, allHealth: false, allBurntArdor: false, tempFlame: 0, flashReset: false, hygiene: "", ...consumable});
/** Item data for one ingredient (the catalog and the Forage button use the same shape). Weight is not printed; 0.25 kg is a Reading. */
export function ingredientData22(key) {
  const entry = FOOD_22[key];
  if (!entry) throw new Error(`Unknown ingredient: ${key}`);
  const cat = FOOD_CATEGORIES_22[entry.cat];
  return {name: entry.name, type: "gear", img: `systems/${SYSTEM}/assets/icons/gear.svg`,
    system: {description: `<p><strong>${cat.label} · d6: ${entry.d6} · ${entry.price} ♄</strong></p><p><strong>${esc(entry.buff)}:</strong> ${esc(entry.text)}</p>`
      + `<p><em>On the sheet: ${esc(entry.auto)}</em></p><p class="hint">Eat it with others for a meal: a Full Meal (Carb, Protein, Vegetable, Side) is Well-Fed (+3 HP to all Parts), less is Fed (+1). Fed lasts 1 + PHYS hours; a Carb doubles it. Unrefrigerated raw meat or fish spoils in 1 Day (2.2 p.258).</p>`,
      source: `Rules 2.2, p.${entry.page}`, rarity: "common", quantity: 1, slots: 1, magCost: entry.price, equipped: false, gearSlot: "carry", tags: `2.2, Food, ${cat.label}`,
      r21: {coverage: {...NO_COVER}, morale: 0, weight: 0.25}, consumable: food()},
    flags: {[SYSTEM]: {food22: {key, cat: entry.cat}}}};
}
/** A cooked meal (p.258), or the ruined batch. `meal`: {status, cats, buffs, carb, morale, tempFlame, cookedAt, spoilsAt, cook, ruined}. */
export function cookedMealData22(meal = {}, servings = 1) {
  const names = (meal.buffs ?? []).map(key => FOOD_22[key]?.name).filter(Boolean);
  const name = meal.ruined ? "Ruined Meal" : `${MEAL_STATUS_22[meal.status]?.label ?? "Cooked"} Meal${names.length ? `: ${names.map(n => n.replace(/\s*\(.*\)$/, "")).join(", ")}` : ""}`;
  const lines = meal.ruined
    ? ["Burnt or ruined (2.2 p.258). Anyone forced to eat it takes −1d on their next Check until they eat something proper or wash out the taste."]
    : [`${MEAL_STATUS_22[meal.status]?.label ?? "No status"}${meal.status ? ` (+${MEAL_STATUS_22[meal.status].hp} Max HP to all Parts)` : " (a single part is no meal, 2.2 p.258)"}.`,
      names.length ? `Meal Buffs: ${(meal.buffs ?? []).map(key => `${FOOD_22[key].buff} (${FOOD_22[key].name})`).join("; ")}.` : "No Meal Buffs.",
      meal.carb ? "Has a Carb: lasts 2 × [1 + PHYS] hours." : "Lasts 1 + PHYS hours.",
      int(meal.tempFlame) ? `Eaten hot: +${int(meal.tempFlame)} Temp Flame for 1 hour.` : "",
      int(meal.morale) ? `Cooked with a Soot Sprite: heals ${int(meal.morale)} Morale when eaten.` : "",
      "Keeps for 8 hours unless kept cold or sealed (2.2 p.258)."];
  return {name: name.slice(0, 120), type: "gear", img: `systems/${SYSTEM}/assets/icons/gear.svg`,
    system: {description: `${lines.filter(Boolean).map(line => `<p>${esc(line)}</p>`).join("")}${meal.cook ? `<p class="hint">Cooked by ${esc(meal.cook)}.</p>` : ""}`, source: "Rules 2.2, p.258",
      rarity: "common", quantity: Math.max(1, int(servings)), slots: 1, magCost: 0, equipped: false, gearSlot: "carry", tags: "2.2, Food, Cooked Meal",
      r21: {coverage: {...NO_COVER}, morale: 0, weight: 0.5}, consumable: food()},
    flags: {[SYSTEM]: {food22: {meal: {status: meal.ruined ? "" : (meal.status ?? ""), cats: [...(meal.cats ?? [])], buffs: [...(meal.buffs ?? [])], carb: !!meal.carb, morale: int(meal.morale),
      tempFlame: int(meal.tempFlame), cookedAt: Number(meal.cookedAt) || 0, spoilsAt: Number(meal.spoilsAt) || 0, cook: String(meal.cook ?? ""), ruined: !!meal.ruined}}}}};
}
/** What one serving of a food item contributes. Raw ingredients and "counts as" foods give parts; cooked meals and rations a status. */
export function portion22(flag = {}, {now = null} = {}) {
  if (flag.key && FOOD_22[flag.key]) return {cats: [FOOD_22[flag.key].cat], buffs: [flag.key], carb: FOOD_22[flag.key].cat === "carb"};
  if (Array.isArray(flag.cats)) return {cats: flag.cats.filter(cat => FOOD_CATEGORIES_22[cat]), buffs: []};
  if (flag.ration) return {status: "fed", cats: [], buffs: [], ration: true};
  if (flag.meal) {
    const meal = flag.meal, spoiled = !!(meal.spoilsAt && now !== null && now !== undefined && Number(now) >= Number(meal.spoilsAt));
    if (meal.ruined || spoiled) return {ruined: true, spoiled, cats: [], buffs: []};
    return {status: meal.status ?? "", cooked: true, cats: [], buffs: [...(meal.buffs ?? [])], carb: !!meal.carb, morale: int(meal.morale), tempFlame: int(meal.tempFlame)};
  }
  return null;
}
/** Everything eaten at one sitting: raw parts make Fed / Well-Fed by p.256; a cooked meal brings its own status; a ration is Fed. */
export function combinePortions22(portions = []) {
  const list = portions.filter(Boolean), cats = new Set(), buffs = new Set();
  let status = "", carb = false, morale = 0, tempFlame = 0, ruined = false, spoiled = false;
  for (const p of list) {
    p.cats?.forEach(cat => cats.add(cat)); p.buffs?.forEach(key => buffs.add(key));
    if (p.status) status = betterStatus22(status, p.status);
    carb ||= !!p.carb; morale += int(p.morale); tempFlame += int(p.tempFlame); ruined ||= !!p.ruined; spoiled ||= !!p.spoiled;
  }
  status = betterStatus22(status, mealStatus22([...cats]));
  return {status, cats: [...cats], buffs: [...buffs], carb, morale, tempFlame, ruined, spoiled, proper: !!status};
}
