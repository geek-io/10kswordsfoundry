// Rules 2.2 pp.198–201: refining Magicite, Pills, Cores, treasures and places of power into XP; spent XP becoming Foundation; and the
// Self-Negation Tribulation that ascends a Sidhi Stage. Pure rules first; the sheet actions follow.
import {SIDHI_STAGES_21} from "./discovery-rules21.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";
import {gainPerversion22} from "./perversion22.mjs?v=0.3.25";

const int = value => Math.trunc(Number(value) || 0);

/** p.200–201: what refines into how much XP, and its market price (♄). */
export const REFINE_SOURCES_22 = Object.freeze({
  lowShard: {group: "Magicite", label: "Low-Grade Magicite Shard", xp: 1, price: 100000, magicite: true},
  highShard: {group: "Magicite", label: "High-Grade Magicite Shard", xp: 2, price: 200000, magicite: true},
  supremeShard: {group: "Magicite", label: "Supreme-Grade Magicite Shard", xp: 3, price: 300000, magicite: true},
  lowChunk: {group: "Magicite", label: "Low-Grade Magicite Chunk", xp: 8, price: 1600000, magicite: true},
  highChunk: {group: "Magicite", label: "High-Grade Magicite Chunk", xp: 16, price: 3200000, magicite: true},
  supremeChunk: {group: "Magicite", label: "Supreme-Grade Magicite Chunk", xp: 24, price: 4200000, magicite: true},
  minorPill: {group: "Pills and Cores", label: "Minor Cultivation Pill", xp: 1, price: 30000},
  minorCore: {group: "Pills and Cores", label: "Minor Beast Core", xp: 3, price: 90000, meal: true},
  greaterPill: {group: "Pills and Cores", label: "Greater Cultivation Pill", xp: 5, price: 120000},
  greaterCore: {group: "Pills and Cores", label: "Greater Beast Core", xp: 15, price: 240000, meal: true},
  place: {group: "Experience", label: "A new locale, or meditating in a Sidhi-heavy place of power", xp: 5},
  treasure: {group: "Experience", label: "A Sidhi-dense item (Spiritual Treasure, Magick Item, Ancient Shrine, Bone of God…)", xp: 10},
  rareTreasure: {group: "Experience", label: "A rare Spiritual Treasure", xp: 20},
  custom: {group: "Experience", label: "Other (enter the XP)", xp: 0}
});
export const REFINE_KEYS_22 = Object.freeze(Object.keys(REFINE_SOURCES_22));
/** Where Magicite is refined (p.200 Refineries; p.198 a Refinery session is 1,000♄; p.219 an unpaid Fuel & Light stops it at home). */
export const REFINERIES_22 = Object.freeze({
  sanctuary: {label: "Sect sanctuary, campsite, shrine, altar or cauldron", cost: 0},
  session: {label: "A rented Refinery session (1,000♄)", cost: 1000},
  home: {label: "At home", cost: 0, home: true}
});
export const REFINERY_SESSION_22 = 1000;

/** XP and price for refining `count` of a source; `xp` is used for the custom source. */
export function refineGain22(key, {count = 1, xp = 0} = {}) {
  const source = REFINE_SOURCES_22[key];
  if (!source) throw new Error("Choose what you refine.");
  const n = Math.max(1, int(count));
  const each = key === "custom" ? Math.max(0, int(xp)) : source.xp;
  return {xp: each * (key === "custom" ? 1 : n), price: (source.price ?? 0) * (key === "custom" ? 0 : n), count: key === "custom" ? 1 : n};
}
/** Why Magicite cannot be refined here, or "". */
export function refineBlock22(key, {where = "sanctuary", fuelSkipped = false} = {}) {
  if (!REFINE_SOURCES_22[key]?.magicite) return "";
  if (!REFINERIES_22[where]) return "Magicite is refined only at a Refinery (2.2 p.200).";
  if (REFINERIES_22[where].home && fuelSkipped) return "Fuel & Light went unpaid this Week: you cannot Refine Magicite at home (2.2 p.219).";
  return "";
}
/** Spending XP (p.198 "Every XP spent turns into Foundation"): the update for the XP and Foundation fields. */
export function spendXp22(system = {}, cost = 0) {
  const xp = int(system.xp), spend = Math.max(0, int(cost));
  if (spend > xp) throw new Error(`That costs ${spend} XP; you have ${xp}.`);
  return {"system.xp": xp - spend, "system.foundation": Math.max(0, int(system.foundation)) + spend};
}
/** The next Stage, and whether Foundation has reached its Ascension Threshold (p.199). */
export function ascension22({sidhi = 0, foundation = 0} = {}) {
  const stage = Math.max(0, int(sidhi)), current = SIDHI_STAGES_21[Math.min(stage, SIDHI_STAGES_21.length - 1)], next = SIDHI_STAGES_21[stage + 1] ?? null;
  const have = Math.max(0, int(foundation));
  return {stage, current, next, foundation: have, ready: !!next && have >= next.foundation, short: next ? Math.max(0, next.foundation - have) : 0,
    months: next ? next.stage : 0, cost: next ? 10000 * next.stage : 0};
}

// ---- Sheet ----
const Dialog = () => foundry.applications.api.DialogV2;
const money = value => `${int(value).toLocaleString("en-US")}♄`;
const chat = (actor, html) => foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), content: `<section class="r21-chat">${html}</section>`});

export function progressionContext22(actor) {
  const source = actor.toObject?.().system ?? actor.system, a = ascension22(source);
  return {...a, label: a.next ? `Foundation ${a.foundation} / ${a.next.foundation} for Sidhi ${a.next.stage} (${a.next.name})` : `Foundation ${a.foundation} · Sidhi ${a.stage} is the last Stage`};
}

/** Refine… (pp.200–201). */
export async function refine22(actor) {
  const source = actor.toObject().system, fuelSkipped = !!source.econ22?.skipped?.fuel;
  const groups = [...new Set(Object.values(REFINE_SOURCES_22).map(row => row.group))].map(group => `<optgroup label="${group}">${REFINE_KEYS_22.filter(key => REFINE_SOURCES_22[key].group === group)
    .map(key => { const row = REFINE_SOURCES_22[key]; return `<option value="${key}">${escapeHTML(row.label)}${row.xp ? ` — ${row.xp} XP` : ""}${row.price ? ` (${money(row.price)})` : ""}</option>`; }).join("")}</optgroup>`).join("");
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Refine · ${actor.name}`}, position: {width: 520},
    content: `<label>What<select name="key">${groups}</select></label>
      <label>How many<input type="number" name="count" min="1" step="1" value="1"></label>
      <label>XP (Other only)<input type="number" name="xp" min="0" step="1" value="0"></label>
      <label>Where (Magicite)<select name="where">${Object.entries(REFINERIES_22).map(([key, row]) => `<option value="${key}">${escapeHTML(row.label)}</option>`).join("")}</select></label>
      <label class="attack-option"><input type="checkbox" name="buy"> Buy it now at the market price</label>
      <label>Pay from<select name="from"><option value="mag">Carried Mag</option><option value="savings">Savings</option></select></label>
      <p class="hint">Magicite is refined only at a Refinery: a Sect sanctuary, or in the field a campsite, shrine, altar or cauldron (2.2 p.200).${fuelSkipped ? " Fuel &amp; Light went unpaid this Week, so not at home (p.219)." : ""} Beast Cores are eaten in a meal. A good pace is about 10 XP a session (p.208). Carried ${money(source.mag)} · Savings ${money(source.savings)}.</p>`,
    ok: {label: "Refine", callback: (event, button) => { const f = button.form.elements;
      return {key: f.key.value, count: int(f.count.value), xp: int(f.xp.value), where: f.where.value, buy: f.buy.checked, from: f.from.value === "savings" ? "savings" : "mag"}; }},
    rejectClose: false});
  if (!input) return null;
  const row = REFINE_SOURCES_22[input.key], gain = refineGain22(input.key, input);
  if (!gain.xp) throw new Error("Enter the XP this gives.");
  const block = refineBlock22(input.key, {where: input.where, fuelSkipped});
  if (block) throw new Error(block);
  const cost = (input.buy ? gain.price : 0) + (row.magicite && input.where === "session" ? REFINERY_SESSION_22 : 0), funds = int(source[input.from]);
  if (cost > funds) throw new Error(`This costs ${money(cost)}; ${input.from === "savings" ? "Savings hold" : "you carry"} ${money(funds)}.`);
  await actor.update({"system.xp": int(source.xp) + gain.xp, ...(cost ? {[`system.${input.from}`]: funds - cost} : {})});
  const what = input.key === "custom" ? "something" : `${gain.count > 1 ? `${gain.count} × ` : ""}${escapeHTML(row.label)}`;
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> refines ${what}: <strong>+${gain.xp} XP</strong> (now ${int(source.xp) + gain.xp}).${cost ? ` Paid ${money(cost)}${input.buy && gain.price ? " at market" : ""}${row.magicite && input.where === "session" ? " incl. a Refinery session" : ""}.` : ""}${row.meal ? " Beast Cores are eaten in a meal." : ""} (2.2 pp.200–201)</p>`);
}

/** Self-Negation (p.199): alone for [next Stage] months, refining [10,000 × next Stage]♄, to ascend one Stage. */
export async function ascend22(actor) {
  const source = actor.toObject().system, a = ascension22(source);
  if (!a.next) throw new Error("Sidhi 6 is the last Stage of the Desire Realm.");
  if (!a.ready) throw new Error(`Sidhi ${a.next.stage} needs ${a.next.foundation} Foundation; you have ${a.foundation} (${a.short} short).`);
  const from = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Self-Negation · ${actor.name}`},
    content: `<p>Foundation ${a.foundation} has reached the Ascension Threshold of <strong>Sidhi ${a.next.stage}, ${escapeHTML(a.next.name)}</strong> (${a.next.foundation}).</p>
      <p>The Tribulation: <strong>${a.months} month${a.months === 1 ? "" : "s"}</strong> alone in a remote place to meditate or self-criticize, refining <strong>${money(a.cost)}</strong> (2.2 p.199).</p>
      <label>Pay from<select name="from"><option value="savings">Savings (${money(source.savings)})</option><option value="mag">Carried Mag (${money(source.mag)})</option></select></label>
      <p class="hint">On ascending: +1 maximum Flame, and gain a Perversion (rolled or chosen next).</p>`,
    ok: {label: "Ascend", callback: (event, button) => button.form.elements.from.value === "mag" ? "mag" : "savings"}, rejectClose: false});
  if (!from) return null;
  const funds = int(source[from]);
  if (funds < a.cost) throw new Error(`Self-Negation refines ${money(a.cost)}; ${from === "savings" ? "Savings hold" : "you carry"} ${money(funds)}.`);
  await actor.update({"system.sidhi": a.next.stage, [`system.${from}`]: funds - a.cost});
  const message = await chat(actor, `<h3>${escapeHTML(actor.name)} · Sidhi ${a.next.stage}, ${escapeHTML(a.next.name)}</h3><p>After ${a.months} month${a.months === 1 ? "" : "s"} of Self-Negation, refining ${money(a.cost)}, ${escapeHTML(actor.name)} ascends. +1 maximum Flame; <strong>gain a Perversion</strong>. Part HP rise with the Stage (2.2 pp.54, 199).</p>`);
  // p.206: "Every Stage, the Cultivator gains a Perversion." Closing the dialog leaves it for later (the Perversions panel shows it is owed).
  try { await gainPerversion22(actor, {reason: `Sidhi ${a.next.stage}, ${a.next.name}: the Perversion of this Stage manifests.`}); }
  catch (error) { globalThis.ui?.notifications?.warn(error.message); }
  return message;
}
