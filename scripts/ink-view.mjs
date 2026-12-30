// What the inked character sheet shows on top of the sheet data both rulebooks prepare (sheet21.mjs, r21/sheet21.mjs). Pure: no Foundry globals.
const int = value => Math.trunc(Number(value) || 0);
/** What a rating in Stars is called (2.2 p.55). */
export const STAR_WORDS = Object.freeze(["Untrained", "Basic", "Journeyman", "Adept", "Expert", "Master"]);
export const starWord = stars => STAR_WORDS[Math.max(0, Math.min(5, int(stars)))];
/** Cores run from 1 to 5 (2.2 p.28); the book names no steps between, so these are plain words for a new player. */
export const coreWord = value => int(value) <= 1 ? "the lowest" : int(value) >= 6 ? "beyond human" : ["", "", "low", "solid", "strong", "the human peak"][int(value)];

/** Jobs with a colour set of their own in styles/ink-jobs.css. */
export const INK_JOBS = Object.freeze(["Asuri", "Aswang", "Bidadari", "Dracontine", "Eskatonian", "Fangshi", "Houyi", "Immanent", "Jyotisha", "Katalonan", "Luciferian", "Mendicant", "Metomian", "Nezha", "Sapphire Star",
  "Sword Dialectician", "Techgnostic", "Ultramystic", "Wukong", "Zhongkui"]);
const SAME = {Imma: "Immanent", "Ultra Mystic": "Ultramystic"}; // 2.1 spellings
/** The Job whose colours the sheet wears: the ingested Advanced Job, else one carried, else the Job most of its Yantras come from, else none (crimson). */
export function inkJob(barang = [], yantras = []) {
  const jobs = [...barang].sort((a, b) => Number(!!b.ingested) - Number(!!a.ingested)).map(row => SAME[row.sect] ?? row.sect);
  const known = jobs.find(job => INK_JOBS.includes(job)); if (known) return known;
  const count = new Map(); for (const sect of yantras) { const job = SAME[sect] ?? sect; if (INK_JOBS.includes(job)) count.set(job, (count.get(job) ?? 0) + 1); }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

/** One mark per point of Flame: lit, burnt (hatched), installed (ringed), then Temp Flame and Scorch. */
export function flameMarks({max = 0, burnt = 0, installed = 0, temp = 0, scorch = 0} = {}) {
  const free = Math.max(0, int(max) - int(burnt) - int(installed)), many = (name, count) => Array.from({length: Math.min(24, Math.max(0, int(count)))}, () => name);
  return [...many("lit", free), ...many("temp", temp), ...many("held", installed), ...many("burnt", burnt), ...many("scorch", scorch)];
}

const many = item => ({...item, count: int(item.system?.quantity) > 1 ? int(item.system.quantity) : 0});

const WHY = {
  esoteric: "Job and Sect Cultivations, such as a Martial Art or Occult Science. A Technick or Magick can only be used with its Cultivation at the printed Stars.",
  skills: "Skills, in Stars from 0 to 5: Untrained, Basic, Journeyman, Adept, Expert, Master. A Check rolls Core + Cultivation; each die of 4 or more is a Strike, counted against the Demand: 1 is easy, 6 next to impossible.",
  assets: "Assets make something materially true about you, with its benefits and its burdens. Mountain Frame, Anvil Head, Spring-Tendon Legs, Sleepless Soul and Hummingbird Pulse work by themselves on this sheet; the rest is settled at the table. A new Star costs 4 × the new rating in XP."
};
/** The rules behind each card, behind its “?” button. */
export function whyTexts(first = false) {
  return first ? {...WHY,
    body: "Each Part has 7 + Physique + Sidhi HP. At 0 it is Disabled and works again only once fully healed; at minus half its maximum it is Cleaved and needs thaumaturgical healing or a wrought limb. Soak takes damage first. A Part heals 1 point every X days, X being its current damage; twice that without rest and two meals.",
    stun: "After any damage to the Head: Demand 3 Heart + Stillness, or Stunned for 6 Ticks (2.1 p.121).", incap: "Spend 1 Morale: Heart + Adamance against 2 + Disabled Parts, to fight on with a Disabled Part (2.1 p.120).",
    flame: "Maximum 3 + Sidhi (2.1 p.90). ✹ is burnt and returns 1 per week; ❂ stays Installed until you Release it. Spending past 0 is Scorch: −1 to all Checks per point, and a Deviation Check each time it grows.",
    morale: "Maximum Heart + Stillness, plus worn gear. Returns 1 per week. At 0 you are Shattered.",
    technicks: "✹ is burnt when the Technick activates; ❂ stays Installed until you Release it. Each needs its License: the Esoteric Cultivation at the printed Stars. Open Meridians: 2 + Sidhi, one Yantra each.",
    magicks: "Each Strike on the Casting Check is a Charge. At its Potency the Magick unleashes and burns its Flame. Being forced into KILL THE BUDDHA or stopping to act loses the Charges.",
    barang: "The insect-like aperture at the heart of a Cultivation Womb. Ingest one to Cultivate its Sect's Esoteric Techniques; ejecting it keeps what you have Cultivated. A new Sect License needs that Sect's Barang ingested.",
    attachments: "Short, punchy statements. Held 1, Firm 2, Heart 3. In a Social Defense an Attachment that opposes the influence gives +2, +4 or +6.",
    xp: "Core: 5 × the new rating. Cultivation: 3 ×, up to 5 Stars. Asset: 4 ×. Sect License: 10 XP, with the Barang ingested."
  } : {...WHY,
    body: "Each Part has 5 + Physique + Sidhi HP (2.2 p.54). At 0 it is Disabled and works again only once fully healed; at minus half its maximum it is Cleaved and needs thaumaturgical healing or a wrought limb. Soak takes damage first, then Barrier. A Part heals 1 point every X days, X being its current damage; twice that without rest and two meals (2.2 pp.234–235).",
    stun: "After any damage to the Head: Demand 3 Heart + Adamance, or READY moves back 3 Ticks (2.2 p.235).", incap: "Spend 1 Morale: Heart + Adamance against 2 + Disabled Parts. When a Part is Disabled and you fight on, and after losing Head HP (2.2 p.234).",
    flame: "Maximum 1 + Sidhi (2.2 p.199). Burnt Flame returns 1 per week; Installed Flame stays until you Release it. Temp Flame, at most 3, is spent first and ends when its source says: Release what it powers, then press End Temp. Spending past 0 is Scorch: −1 to all Checks per point, and a Deviation Check each time it grows (2.2 pp.203–204).",
    morale: "Maximum 1 + Heart + Stillness, plus worn gear. Returns 1 per week. At 0 you are Shattered (2.2 pp.296–297).",
    technicks: "✹ is burnt when the Technick activates; ❂ stays Installed until you Release it. Each needs its License and the Job's Cultivation at the printed Stars, and sits in one open Meridian.",
    magicks: "Cast declares the Magick: its Cast Time is added to the current Tick. Resolve on that Tick spends the Flame and rolls the Casting Check, against the target or against the number of Mudras. A failure still casts for +1 Flame, or fizzles for nothing. True damage, a Stun, a Controlled Hand or silence drops it with no Flame spent (2.2 pp.281–282).",
    meridians: "Twelve Meridians; Crown, Heart, Spine and Liver are open from the start. Each Yantra slots into the Meridian its card names, one to a Meridian; Gear takes none. Opening another is Soul Surgery: 10 XP, a day at a clinic and 1,000♄. Swapping Yantras costs a day and no XP (2.2 pp.115, 198, 202).",
    barang: "The insect-like aperture at the heart of a Cultivation Womb. A Basic Job's Barang gives +✦ On-the-Job Training, never above ✦✦✦; an Advanced Job's gives ✦ in its Cultivation the first time. Ejecting it keeps what you have Cultivated. A new License needs that Job's Barang ingested (2.2 pp.106–110).",
    jobs: "The ingested Barang is the Job you are working. A Basic Job has one Yantra: its License is 5 XP, the Yantra 0♄ State, 10♄ Registered or Unregistered, 35♄ Illegal. An Advanced Job has the License Board below (2.2 pp.105–114).",
    boards: "Nine tiles per Advanced Job. The ★ tile opens the Board; after that you take only tiles orthogonally next to one you hold. A License costs 10 XP, half with its Yantra Manual, and is yours for life; the Macca on a tile buys the Yantra or Gear itself (2.2 pp.106, 115, 198).",
    attachments: "Short, punchy statements. Held 1, Firm 2, Heart 3 (2.2 p.298). In a Social Defense an Attachment that opposes the influence gives +2, +4 or +6. Strengthening or weakening a Firm or Heart one is a Project of weekly Checks, tracked under Downtime (2.2 pp.301, 306).",
    xp: "Core: 5 × the new rating. Cultivation: 3 ×, up to 5 Stars. Asset: 4 ×. License: 5 XP Basic, 10 Advanced. XP spent here is added to Foundation, which opens the next Stage (2.2 pp.106, 198–199).",
    projects: "A Project is an Extended Check: each Check is made after its Duration, against the Demand. Successes and excess Strikes count toward the Goal; the Limit caps the Checks. A finished craft refits the item or adds the new one (2.2 pp.26, 342–343).",
    food: "A Full Meal (Carb, Protein, Vegetable, Side) is Well-Fed, +3 HP to every Part; up to three quarters of one is Fed, +1. It lasts 1 + PHYS hours, twice that with a Carb. Meal Buffs end with it. A second meal adds only one of its buffs and no hours (2.2 pp.256, 258).",
    hygiene: "Missing one of Clothing, Grooming and Freshness is Musty, −1d on Social Checks; two is Dirty, −3d; all three Unhygienic, −5d (2.2 p.260).",
    fatigue: "Each Level is −1 to all Checks. A Check that Fatigue brings to 0 dice costs 1 Morale and 1 Head damage. Past your breath, 1 Head damage every 30 seconds (2.2 pp.260–261).",
    week: "A Week is 5 Shift Days and a 48-hour weekend. Four Weeks and the Settlement Days (29–30) make a Moon. Start Week pays the Basket and works the Shift; Settlement Days pays Rent, Dues and fixed bills (2.2 p.246)."
  };
}

const TABS = [["overview", "Self", "Cores, Cultivations and how you are holding up"], ["combat", "Violence", "Weapons, wounds, Flame, Technicks and Magicks"], ["inventory", "Gear", "Everything you wear and carry"],
  ["licenses", "Licenses", "Barang, Jobs and what they can teach you"], ["identity", "Identity", "Class, Attachments, Assets, XP and money"], ["downtime", "Downtime", "Projects, food, rest, wages and rent"], ["notes", "Notes", "Notes and Active Effects"]];

/** `context` is the finished sheet context; `texts` the enriched descriptions by item id. */
export function inkContext(context, {first = false, being = false, sects = [], stored = {}, texts = {}, engine = "strikes"} = {}) {
  const cores = context.coreRows ?? [], coreOf = Object.fromEntries(cores.map(row => [row.key, row])), top = Math.max(0, ...cores.map(row => int(row.value)));
  const spread = new Set(cores.map(row => int(row.value))).size > 1;
  const meridian = id => context.meridians22?.yantras?.find(entry => entry.id === id)?.meridianLabel ?? "";
  const gains = {phy: " It also adds HP to every Part and raises how much you can carry.", mot: " It also adds to your Move.", spi: " It also adds to Morale."};
  const skills = (context.skillRows ?? []).map(row => { const value = int(row.value), coreValue = int(coreOf[row.core]?.value); return {...row, word: starWord(row.base), coreLabel: coreOf[row.core]?.label ?? "", coreValue, dice: coreValue + value,
    tip: `<strong>${row.label}: ${starWord(value)}</strong><br>${row.text}<br>Press to roll it with ${coreOf[row.core]?.label ?? "a Core"}: ${coreValue + value} dice.${row.page ? ` (${/^\d/.test(String(row.page)) && !/2\.2/.test(String(row.page)) ? "p." : ""}${row.page})` : ""}`}; });
  const trained = skills.filter(row => int(row.base) > 0 || int(row.value) > 0).sort((a, b) => b.dice - a.dice || a.label.localeCompare(b.label)), rest = skills.filter(row => !trained.includes(row));
  const flame = {max: int(stored.ardor?.max), burnt: int(stored.ardor?.burnt), installed: int(stored.ardor?.installed), temp: first ? 0 : Math.max(0, int(stored.tempFlame)), scorch: Math.max(0, int(stored.scorch))};
  const free = Math.max(0, flame.max - flame.burnt - flame.installed), ticks = context.ticks21 ?? {}, move = context.movement21 ?? {};
  const adept = (context.barangRows21 ?? []).find(row => row.ingested), job = inkJob(context.barangRows21 ?? [], sects);
  const rating = adept ? (stored.esoteric ?? []).find(row => String(row.name).trim().toLowerCase() === String(adept.cultivation ?? "").trim().toLowerCase())?.value : 0;
  const line = [being && !adept ? job : "", adept ? `${adept.sect}${rating ? ` ${"✦".repeat(Math.min(5, int(rating)))}` : ""}` : "", context.classItem21?.name, stored.alignment, stored.culture].filter(Boolean).join(" · ");
  const signed = value => `${int(value) < 0 ? "−" : "+"} ${Math.abs(int(value))}`;
  const head = ["head", "torso", "rarm", "larm", "rleg", "lleg"], parts = [...(context.partRows ?? [])].sort((a, b) => head.indexOf(a.key) - head.indexOf(b.key))
    .map(row => ({...row, healing: String(row.healing ?? "").replace(/^next point heals in (\d+) day\(s\); (\d+) day\(s\) to full$/, (all, next, full) => next === full ? `heals in ${full} day${full === "1" ? "" : "s"}` : `1 HP in ${next} days, all in ${full}`)}));
  return {
    parts, job, line: line || (being ? "World Being" : "No Job, no Class, no past. Yet."), engine: engine === "openings" ? "Openings" : "Strikes", why: whyTexts(first),
    tabs: TABS.filter(([key]) => !(first && key === "downtime")).map(([key, label, tip]) => ({key, label, tip})),
    cores: cores.map(row => ({...row, best: spread && int(row.value) === top, gain: gains[row.key] ?? "",
      tip: `<strong>${row.label} ${row.base}: ${coreWord(row.base)}</strong><br>${row.text}<br>Every Check with it rolls this many dice, plus the Cultivation's Stars. Cores run from 1 to 5.`})),
    skillGroups: trained.length ? [{rows: trained}, {rows: rest, fold: true, title: `${rest.length} untrained`}].filter(group => group.rows.length) : [{rows: rest}],
    flame: {...flame, free, marks: flameMarks(flame), edit: first || !!context.flame22?.isIC,
      tip: `${free} of ${flame.max} Flame free${flame.temp ? `, and ${flame.temp} Temp Flame` : ""}. ${flame.burnt} Burnt, ${flame.installed} Installed${flame.scorch ? `, Scorch ${flame.scorch}: −${flame.scorch} to all Checks` : ""}. It pays for Technicks and Magicks.`},
    recoveryTip: first ? `Ticks until you are READY again after an Act: Speed ${ticks.speed} (7 − the higher of Wits and Mind) ${signed(ticks.weaponSpd)} weapon ${signed(ticks.encumbrance)} load ${signed(ticks.modifier)} modifier. Lower is faster. A Dash adds 1. First READY: 1d6 + Speed (2.1 p.22).`
      : `Ticks until you are READY again after an Act with a Roll: Base Speed ${ticks.speed} ${signed(ticks.weaponSpd)} weapon ${signed(ticks.encumbrance)} load ${signed(ticks.modifier)} modifier, never below 3. Lower is faster. An Act without a Roll, such as a Dash, adds only 3. First READY: 1d6 (2.2 p.24).`,
    moveTip: `Basic Move ${move.basic} m/s from Motorics. Dash ${move.dash} m: Motorics + Physique. Step ${move.step} m: half your Move, free each Tick. Swim ${move.swim} m/s.`,
    warnings: [...(move.notes ?? []), ...(context.morale?.shattered ? ["Shattered: withdraw, break down, abandon the objective, or seek safety."] : []), ...(flame.scorch ? [`Scorch ${flame.scorch}: −${flame.scorch} to all Checks.`] : []),
      ...(context.effectiveSummary21 ? [context.effectiveSummary21] : [])],
    conditions: (context.conditionRows21 ?? []).filter(row => row.active),
    technicks: (context.technickRows21 ?? []).map(row => ({...row, meridian: meridian(row.id), text: texts[row.id] ?? ""})),
    magicks: (context.magickRows21 ?? []).map(row => ({...row, meridian: meridian(row.id), text: texts[row.id] ?? ""})),
    gear: (context.inventoryGroups ?? []).map(group => ({...group, items: group.items.map(many)})),
    fashions: (context.fashions ?? []).map(item => ({id: item.id, name: item.name, system: item.system, equippable: true})).map(many)
  };
}

