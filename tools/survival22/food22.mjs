// Rules 2.2 Food and Eating (pp.256-257), Cooking (p.258) and Hygiene (p.260) in the catalogs (0.3.14). Idempotent; run from the
// repository root after patch22.py, gearstats22.py, gen_bestiary.mjs and shrine22.mjs:   node tools/survival22/food22.mjs
// - goods-21: folder "Food & Cooking": the 24 ingredients, Corpo quick-food, and three rules references.
// - goods-21: the hygiene Common Market Items become usable (consumable.hygiene); the Bone-Broth Cup counts as Protein + Side;
//   the Canned Gyrass-Root & Sardines is a ration (Fed, no Meal Buffs).
// - sect-gear-21: Immanent White Robes always satisfy Clothing; the Sapphire Vestments' Courtesan Perfume always satisfies Freshness.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {FOOD_22, FOOD_KEYS_22, FOOD_CATEGORIES_22, FOOD_CATEGORY_KEYS_22, ingredientData22} from '../../scripts/survival22.mjs';

const SYSTEM = '10kswordsfoundry', FOLDER = 'Food & Cooking';
const uid = (...parts) => createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 16);
const load = pack => JSON.parse(readFileSync(`data/${pack}.json`, 'utf8'));
const save = (pack, data) => writeFileSync(`data/${pack}.json`, JSON.stringify(data, null, 1) + '\n');
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const NO_COVER = {rleg: 0, lleg: 0, rarm: 0, larm: 0, torso: 0, head: 0};
const USE = (extra = {}) => ({enabled: false, apCost: 0, health: 0, burntArdor: 0, morale: 0, allHealth: false, allBurntArdor: false, tempFlame: 0, flashReset: false, hygiene: '', ...extra});
const mine = item => item.flags?.[SYSTEM]?.survival22;
const reference = (name, page, html) => ({name, type: 'gear', img: `systems/${SYSTEM}/assets/icons/gear.svg`,
  system: {description: html, source: `Rules 2.2, p.${page}`, rarity: 'common', quantity: 1, slots: 1, magCost: 0, equipped: false, gearSlot: 'carry', tags: '2.2, Rules reference',
    r21: {coverage: {...NO_COVER}, morale: 0, weight: 0}, consumable: USE()}, effects: [], flags: {[SYSTEM]: {survival22: {reference: true}}}});
const table = cat => `<h3>${FOOD_CATEGORIES_22[cat].plural.toUpperCase()}</h3><ol>${FOOD_KEYS_22.filter(key => FOOD_22[key].cat === cat).map(key => `<li><strong>${esc(FOOD_22[key].name)}</strong> [${FOOD_22[key].price}♄] — <em>${esc(FOOD_22[key].buff)}</em>: ${esc(FOOD_22[key].text)}</li>`).join('')}</ol>`;

const REFERENCES = [
  reference('Food and Eating (rules)', 256, `<p>Eating a Full Meal makes sure you're Well-Fed. Eating only up to 3/4 of a Full Meal (for example, eating some junk food or a burger without lettuce) only makes you Fed.</p>
<ul><li><strong>Fed.</strong> +1 HP to all Parts.</li><li><strong>Well-Fed.</strong> +3 HP to all Parts.</li></ul>
<p><strong>Fed and Well-Fed are the same status.</strong> Well-Fed overwrites Fed. You cannot extend the extension of Fed. You cannot stack Fed and Well-Fed. <strong>All Meal Buffs expire when that instance of Fed ends.</strong></p>
<p><strong>Fed status lasts for 1 + PHYS hours.</strong> Eating a new meal does not extend the hours, and the new meal can only confer one of its meal benefits. How long a cultivator can benefit from their food largely depends on their own bodily composition and the quality of the food. Better food components can grant better food buffs.</p>
<p>Eating before going out becomes an important aspect of surviving. Failing to do so comes with penalties to basic survival. More premium and healthier food grants more benefits.</p>
<p><strong>Outside of Spheres,</strong> orbital stations and star barges offer corpo-fabricated quick-food, which taste and give the same nutrients, but have a slightly off or muted taste to them.</p>
<p>Foraging for food out in the wilds requires an appropriate 10 minutes long <strong>DEMAND 2 WIT + PRIMEVAL MIND</strong> Check. This might be more difficult when it comes to lunar colonies, orbital stations, alien planets, and so on.</p>
${FOOD_CATEGORY_KEYS_22.map(table).join('')}
<p><strong>Skipping Basket food</strong> (pp.219, 246): natural wound healing time doubles; −1d on all physical Checks until you eat two proper meals in a Day. The Basket's food (2♄/day) keeps you fed and healing, but grants no Meal Buffs or Temporary Flame.</p>
<p class="hint">On the sheet (Overview → Food &amp; Hygiene): Eat, Cook and Forage; the status adds its HP to every Part; Meal Buffs are listed with what the system does for each.</p>`),
  reference('Cooking (rules)', 258, `<p>Cooking turns raw ingredients (Carbs, Proteins, Veggies, Sides—foraged, scavenged, or bought) into hot meals before heading out. It takes 30 minutes at a stove, camp-fire, or hotplate and produces 1–2 servings (plus +1 serving per excess Strike on the Check).</p>
<p><strong>The Cooking Check:</strong> DEMAND 2 (3 in harsh conditions) [MND/WIT + MANUAL LABOR]</p>
<ul><li><strong>Success:</strong> You cook a proper meal from your ingredients. If you combine at least 2 parts, it counts as Fed (+1 Max HP to all Parts); a full 4-part meal (1 Carb, 1 Protein, 1 Veggie, 1 Side) counts as Well-Fed (+3 Max HP to all Parts). Each ingredient used grants its Meal Buff for 1 + PHYS hours (doubled to 2 × [1 + PHYS] hours if the meal includes a Carb).</li>
<li><strong>Excess Strikes:</strong> Every 2 excess Strikes either adds +1 extra serving or grants +1 Temp Flame for 1 hour to anyone eating it hot.</li>
<li><strong>Failure:</strong> You burn or ruin the batch. The ingredients are wasted, and anyone forced to eat it takes −1d on their next Check until they eat something proper or wash out the taste.</li></ul>
<p><strong>Some Adjustments</strong></p>
<ul><li><strong>Spoilage:</strong> Cooked meals keep for 8 hours unless kept cold/sealed; unrefrigerated raw meat or fish spoils in 1 Day.</li>
<li><strong>Corpo / Ration Shortcuts:</strong> Corpo quick-food or emergency rations prevent starvation and count as Fed (+1 Max HP), but carry no Meal Buffs and taste like chalk or tin.</li>
<li><strong>Spirit &amp; Sidhi Kitchens:</strong> Cooking with a Soot Sprite INTRA-INT lets the finished meal also heal 1 Morale when eaten, while cooking in a Blessed Ring or Exalted Heart kitchen with proper gear grants +1d to the Cooking Check.</li></ul>
<p class="hint">On the sheet: Cook uses one of each chosen ingredient and makes a Cooked Meal item (or a Ruined Meal) with the servings; anyone holding it eats it with Eat or Use.</p>`),
  reference('Hygiene (rules)', 260, `<p>Hygiene is contingent on three things: <strong>Clothing, Grooming, and Freshness.</strong></p>
<ul><li>You need clean clothes.</li><li>You must shower with soap.</li><li>You need to brush your hair and teeth.</li></ul>
<p>If missing one, you are <strong>Musty</strong> (−1d to all Social Checks). Missing two is <strong>Dirty</strong> (−3d to all Social Checks). Missing all three is <strong>Unhygienic</strong> (−5d to all Social Checks).</p>
<p>Some actions can cause one to become dirty (rolling into mud, getting caked in blood, and so on).</p>
<p>Hygiene is an external reality: Samadhi does not remove it (p.205). Housing (pp.219, 246–250): skipping Utilities &amp; Upkeep means waking Dirty (−3d Social) each morning unless you pay 1♄ to wash; some homes clear Dirty daily or are never Dirty. Items (pp.315–316): Fresh-Shift Wet Wipes clear Freshness; a Lye-Soap Brick satisfies Freshness; Mint-Ash Chewsticks satisfy Grooming; Coin-Op Laundromat Tokens restore Clothing; a Knockoff AWW Zip-Hoodie downgrades Dirty to Musty for 1 Scene; a Foldable Plastic Umbrella prevents weather-induced Dirty. The Immanent White Robes always satisfy Clothing (p.147); the Celestial Courtesan Perfume always satisfies Freshness (p.175). Pickled Papaya (Atchara) reduces the penalty by 1 tier while Well-Fed (p.257).</p>
<p class="hint">On the sheet: three boxes for Clothing, Grooming and Freshness, the tier and its dice, Got dirty and Wash &amp; change. Social Checks (Change God's Mind, and Checks marked Social) take the dice.</p>`)
];
const QUICK = {name: 'Corpo Quick-Food / Emergency Ration', type: 'gear', img: `systems/${SYSTEM}/assets/icons/gear.svg`,
  system: {description: `<p><strong>Corpo / Ration Shortcut</strong> (p.258)</p><p>Corpo quick-food or emergency rations prevent starvation and count as Fed (+1 Max HP), but carry no Meal Buffs and taste like chalk or tin. Outside of Spheres, orbital stations and star barges offer corpo-fabricated quick-food, which taste and give the same nutrients, but have a slightly off or muted taste to them (p.256).</p><p><em>Catalog note: no price or weight is printed.</em></p>`,
    source: 'Rules 2.2, p.258', rarity: 'common', quantity: 1, slots: 1, magCost: 0, equipped: false, gearSlot: 'carry', tags: '2.2, Food, Ration', r21: {coverage: {...NO_COVER}, morale: 0, weight: 0}, consumable: USE({enabled: true})},
  effects: [], flags: {[SYSTEM]: {food22: {ration: true}}}};

const goods = load('goods-21');
const folder = {_id: uid('folder', 'goods-21', FOLDER), name: FOLDER, folder: null, type: 'Item', sorting: 'm', sort: 800000, color: null};
goods.folders = [...goods.folders.filter(f => f._id !== folder._id), folder];
const made = [...FOOD_KEYS_22.map(key => ({...ingredientData22(key), effects: []})), QUICK, ...REFERENCES].map((item, index) => {
  const flags = {...item.flags, [SYSTEM]: {...item.flags[SYSTEM], survival22: {...(item.flags[SYSTEM].survival22 ?? {}), catalog: true}, rules21: {pack: 'goods-21'}}};
  return {_id: uid('survival22', item.name), ...item, flags, folder: folder._id, sort: index * 1000};
});
goods.items = [...goods.items.filter(item => !mine(item)), ...made];
// Existing Common Market Items (pp.315-316).
const HYGIENE = {'Fresh-Shift Wet Wipes (10-pack)': 'freshness', 'Lye-Soap Brick': 'freshness', 'Mint-Ash Chewsticks (Bundle)': 'grooming', 'Knockoff AWW Zip-Hoodie': 'cover', 'Coin-Op Laundromat Tokens (3-pack)': 'clothing'};
const FOODS = {'Spiced Bone-Broth Cup': {cats: ['protein', 'side']}, 'Canned Gyrass-Root & Sardines': {ration: true}};
let touched = 0;
for (const item of goods.items) {
  if (HYGIENE[item.name]) { item.system.consumable = {...USE(), ...item.system.consumable, enabled: true, hygiene: HYGIENE[item.name]}; touched++; }
  if (FOODS[item.name]) { item.system.consumable = {...USE(), ...item.system.consumable, enabled: true}; item.flags[SYSTEM] = {...item.flags[SYSTEM], food22: FOODS[item.name]}; touched++; }
}
if (touched !== 7) throw new Error(`Expected 7 Common Market Items, found ${touched}`);
if (new Set(goods.items.map(item => item._id)).size !== goods.items.length) throw new Error('Duplicate id in goods-21');
save('goods-21', goods);

const gear = load('sect-gear-21'), ALWAYS = {'Immanent White Robes': ['clothing'], "Plenipotentiary's Sapphire Vestments": ['freshness']};
let always = 0;
for (const item of gear.items) if (ALWAYS[item.name]) { item.flags[SYSTEM] = {...item.flags[SYSTEM], hygiene22: {always: ALWAYS[item.name]}}; always++; }
if (always !== 2) throw new Error('Expected the White Robes and the Sapphire Vestments in sect-gear-21');
save('sect-gear-21', gear);
console.log(`goods-21: ${made.length} items in "${FOLDER}" (24 ingredients, 1 ration, 3 references); ${touched} Common Market Items updated. sect-gear-21: ${always} hygiene items.`);
