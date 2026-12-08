// Rules 2.2 Fatigue and Endurance (pp.260–261): Fatigue Levels from labor, the collapse at a 0-dice pool, rest, staying awake,
// holding breath, drinking and the bender. Pure rules first; the sheet actions follow.
import {evaluate21, diceHTML21, partsHTML21, post21, stateFor21, skillRating, applyDamage21, damageConsequences, headChecksHTML21} from "./roll21.mjs?v=0.3.25";
import {assetStars, allAssets21} from "./rules21.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";

const int = value => Math.trunc(Number(value) || 0);
const SYSTEM = "10kswordsfoundry";

/** p.260: up to 6 Fatigue Levels, each −1 to all Checks; 8 hours of rest without strenuous activity clears them. */
export const FATIGUE_22 = Object.freeze({max: 6, restHours: 8, page: 260});
/** p.260 Staying Awake: Demand 1 PHYS + Adamance after 24 hours, +1 per further 24 hours. */
export const AWAKE_22 = Object.freeze({hours: 24, page: 260});
/** p.261 Holding Breath: PHYS × 30 seconds, then 1 Head damage per 30 seconds. */
export const BREATH_22 = Object.freeze({seconds: 30, page: 261});
/** p.261 Drinking: PHYS + Adamance strong drinks before Drunk (−2). p.260 Bender: Demand 3 (4 if long or hardcore) or a −1 hangover for the Day. */
export const DRINK_22 = Object.freeze({drunk: -2, hangover: -1, demand: 3, hardDemand: 4, page: 261});

export const clampFatigue22 = value => Math.min(FATIGUE_22.max, Math.max(0, int(value)));
/** The labor allowance in hours: PHYS + Adamance or Manual Labor, whichever is higher. */
export const laborThreshold22 = ({phy = 0, adamance = 0, manualLabor = 0} = {}) => Math.max(int(phy) + int(adamance), int(manualLabor));
/** Fatigue Levels from hours of labor since the last rest: the first hour past the allowance is −1, and −1 per hour after. */
export const laborLevels22 = (hours, threshold) => Math.max(0, int(hours) - Math.max(0, int(threshold)));
/** Logging more hours of labor: the Fatigue that results (never lowered by this, capped at 6). */
export function addLabor22({fatigue = 0, labor = 0, hours = 0, threshold = 0} = {}) {
  const before = laborLevels22(labor, threshold), total = Math.max(0, int(labor)) + Math.max(0, int(hours)), gained = laborLevels22(total, threshold) - before;
  return {labor: total, gained, fatigue: clampFatigue22(int(fatigue) + gained), capped: int(fatigue) + gained > FATIGUE_22.max};
}
/** Resting 8 hours clears all Fatigue; the Bintang Sign-Loft (p.249) clears only 1 Level unless the sleeper has a Sleepless Soul. */
export const restFatigue22 = (fatigue, {partial = false} = {}) => partial ? clampFatigue22(int(fatigue) - 1) : 0;
/** Fatigue that counts on a Check: Sleepless Soul ignores up to its Stars (p.101); Dragon-Kick ignores all (p.316). */
export const fatiguePenalty22 = (fatigue, {sleepless = 0, ignore = false} = {}) => ignore ? 0 : Math.max(0, clampFatigue22(fatigue) - Math.max(0, int(sleepless)));
/** Staying Awake Demand for the hours awake; 0 when no Check is due yet. */
export const awakeDemand22 = hours => Math.floor(Math.max(0, int(hours)) / AWAKE_22.hours);
export const breathSeconds22 = phy => Math.max(0, int(phy)) * BREATH_22.seconds;
export const drinkLimit22 = ({phy = 0, adamance = 0} = {}) => Math.max(0, int(phy) + int(adamance));
/**
 * p.260: "If she attempts a Check and her Fatigue penalties bring her to 0 or lower" she rolls a 0-dice Check, loses 1 Morale and takes
 * 1 damage to the Head. Read as: the pool is 0 or lower and would be above 0 without the Fatigue that counts.
 */
export const fatigueCollapse22 = (pool, fatigueCounted) => int(fatigueCounted) > 0 && int(pool) <= 0 && int(pool) + int(fatigueCounted) > 0;
/** Morale loss takes the Morale Barrier first (p.234). */
export function loseMorale22(morale = {}, amount = 1) {
  const barrier = Math.max(0, int(morale.barrier)), fromBarrier = Math.min(barrier, amount);
  return {barrier: barrier - fromBarrier, value: Math.max(0, int(morale.value) - (amount - fromBarrier)), fromBarrier};
}
export const endure22 = (source = {}) => ({labor: Math.max(0, int(source.labor)), awake: Math.max(0, int(source.awake)), drinks: Math.max(0, int(source.drinks)), ignoreFatigue: !!source.ignoreFatigue});

// ---- Sheet ----
const Dialog = () => foundry.applications.api.DialogV2;
const chat = (actor, html) => foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), content: `<section class="r21-chat">${html}</section>`});
const sleeplessStars = actor => assetStars(allAssets21(actor.toObject?.().system ?? actor.system, actor.items?.contents ?? []), "sleeplessSoul");
const numbers = actor => {
  const system = actor.system;
  return {phy: int(system.cores?.phy), adamance: skillRating(system, "adamance").value, manualLabor: skillRating(system, "manualLabor").value};
};

export function enduranceContext22(actor) {
  const source = actor.toObject?.().system ?? actor.system, e = endure22(source.endure22), n = numbers(actor), sleepless = sleeplessStars(actor);
  const fatigue = clampFatigue22(source.fatigue), counted = fatiguePenalty22(fatigue, {sleepless, ignore: e.ignoreFatigue}), threshold = laborThreshold22(n);
  const demand = awakeDemand22(e.awake), partial = source.econ22?.housing === "bintang" && !sleepless;
  return {e, fatigue, counted, threshold, laborLeft: Math.max(0, threshold - e.labor), sleepless, demand, breath: breathSeconds22(n.phy), drinkLimit: drinkLimit22(n),
    hangover: !!source.conditions21?.hangover, drunk: !!source.conditions21?.drunk, partial, max: FATIGUE_22.max,
    collapse: sleepless > 0 && e.awake >= sleepless * 24, boxes: Array.from({length: FATIGUE_22.max}, (_, index) => ({value: index + 1, filled: index < fatigue}))};
}

/** Log hours of manual labor (p.260). */
export async function labor22(actor) {
  const source = actor.toObject().system, e = endure22(source.endure22), threshold = laborThreshold22(numbers(actor));
  const hours = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Labor · ${actor.name}`},
    content: `<p>Hours of manual labor since the last rest: <strong>${e.labor}</strong>. Allowance: <strong>${threshold}</strong> (PHYS + Adamance or Manual Labor, whichever is higher). Each hour past it is a Fatigue Level, −1 to all Checks, up to ${FATIGUE_22.max} (2.2 p.260).</p>
      <label>Hours worked<input type="number" name="hours" min="1" step="1" value="1"></label>`,
    ok: {label: "Log labor", callback: (event, button) => int(button.form.elements.hours.value)}, rejectClose: false});
  if (!hours) return null;
  if (hours < 1) throw new Error("Enter whole hours of labor.");
  const result = addLabor22({fatigue: source.fatigue, labor: e.labor, hours, threshold});
  await actor.update({"system.endure22.labor": result.labor, "system.fatigue": result.fatigue});
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> labors ${hours} hour${hours === 1 ? "" : "s"} (${result.labor} since resting; allowance ${threshold}).${result.gained ? ` <strong>+${result.gained} Fatigue</strong> → ${result.fatigue} (−${result.fatigue} to all Checks).` : " No Fatigue yet."}${result.capped ? " Fatigue is at its maximum of 6." : ""}</p>`);
}

/** 8 hours of rest without strenuous activity (p.260). */
export async function rest22(actor) {
  const source = actor.toObject().system, sleepless = sleeplessStars(actor), partial = source.econ22?.housing === "bintang" && !sleepless;
  const fatigue = restFatigue22(source.fatigue, {partial}), c = source.conditions21 ?? {};
  const ok = await Dialog().confirm({classes: ["swords-fit-dialog"], window: {title: `Rest 8 hours · ${actor.name}`},
    content: `<p>Eight hours of rest with no strenuous activity: Fatigue ${clampFatigue22(source.fatigue)} → <strong>${fatigue}</strong>.${partial ? " The Bintang Sign-Loft's ads and mantras let sleep heal only 1 Level (2.2 p.249)." : ""}</p><p class="hint">Also resets hours of labor and hours awake, and clears a hangover, the drink count and Drunk.</p>`, rejectClose: false});
  if (!ok) return null;
  await actor.update({"system.fatigue": fatigue, "system.endure22.labor": 0, "system.endure22.awake": 0, "system.endure22.drinks": 0, "system.endure22.ignoreFatigue": false,
    ...(c.hangover ? {"system.conditions21.hangover": false} : {}), ...(c.drunk ? {"system.conditions21.drunk": false} : {})});
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> rests 8 hours. Fatigue ${clampFatigue22(source.fatigue)} → ${fatigue}${partial ? " (Bintang Sign-Loft: 1 Level only)" : ""} (2.2 p.260).</p>`);
}

/** Medicine or a Thunder Brew (Barista, p.111): clear 1 Fatigue Level. */
export async function clearFatigue22(actor) {
  const fatigue = clampFatigue22(actor.toObject().system.fatigue);
  if (!fatigue) throw new Error("No Fatigue to clear.");
  await actor.update({"system.fatigue": fatigue - 1});
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> clears 1 Fatigue Level (medicine, a Thunder Brew): ${fatigue} → ${fatigue - 1}.</p>`);
}

/** A PHYS + Adamance Check to chat. */
async function endureCheck(actor, {demand, bonus = 0, bonusLabel = "", title}) {
  const system = actor.system, rating = skillRating(system, "adamance"), state = stateFor21(actor, "phy", {skill: "adamance"});
  if (bonus) state.parts.push({label: bonusLabel, value: bonus});
  const pool = int(system.cores?.phy) + rating.value + state.total + int(bonus) + int(system.checkBonus);
  const {roll, formula, results} = await evaluate21(pool);
  const strikes = results.filter(value => value >= 4).length, success = strikes >= demand;
  return {roll, success, strikes, html: `<h3>${escapeHTML(title)}</h3><p class="r21-result ${success ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${demand} — ${success ? "success" : "failure"}</p>${diceHTML21(results)}<p>Pool ${pool}: PHYS + ${escapeHTML(rating.label)}. ${formula}</p>${partsHTML21(state.parts)}`};
}

/** Staying Awake (p.260), with Sleepless Soul (p.101) and the Spritz-Zero Soda (p.316). */
export async function stayAwake22(actor) {
  const source = actor.toObject().system, e = endure22(source.endure22), sleepless = sleeplessStars(actor);
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Stay awake · ${actor.name}`},
    content: `<label>Hours awake<input type="number" name="awake" min="24" step="1" value="${Math.max(24, e.awake)}"></label>
      <label class="attack-option"><input type="checkbox" name="soda"> Spritz-Zero Soda: +1d to resist Sleep (2.2 p.316)</label>
      <p class="hint">After 24 hours awake: Demand 1 PHYS + Adamance, +1 per further 24 hours (2.2 p.260).${sleepless ? ` Sleepless Soul adds +${sleepless} dice (2.2 p.101).` : ""}</p>`,
    ok: {label: "Roll", callback: (event, button) => ({awake: int(button.form.elements.awake.value), soda: button.form.elements.soda.checked})}, rejectClose: false});
  if (!input) return null;
  const demand = awakeDemand22(input.awake);
  if (demand < 1) throw new Error("No Check is due before 24 hours awake.");
  const bonus = sleepless + (input.soda ? 1 : 0);
  const check = await endureCheck(actor, {demand, bonus, bonusLabel: [sleepless ? `Sleepless Soul +${sleepless}` : "", input.soda ? "Spritz-Zero +1" : ""].filter(Boolean).join(", "), title: `Staying awake · ${input.awake} hours`});
  await actor.update({"system.endure22.awake": input.awake});
  return post21(actor, check.roll, `${check.html}<p>${check.success ? "Stays awake." : "<strong>Falls asleep.</strong>"}</p>${sleepless && input.awake >= sleepless * 24 ? `<p class="r21-warning">Sleepless Soul: after ${sleepless} days without proper rest the body collapses for a full day (2.2 p.101).</p>` : ""}`);
}

/** Have a strong drink (p.261): past PHYS + Adamance drinks, Drunk. */
export async function drink22(actor) {
  const source = actor.toObject().system, e = endure22(source.endure22), limit = drinkLimit22(numbers(actor)), drinks = e.drinks + 1, drunk = drinks > limit;
  await actor.update({"system.endure22.drinks": drinks, ...(drunk && !source.conditions21?.drunk ? {"system.conditions21.drunk": true} : {})});
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> has a strong drink: ${drinks} of ${limit}.${drunk ? " <strong>Drunk</strong>: −2 to Checks until sober (2.2 p.261)." : ""}</p>`);
}

/** The morning after a bender (p.260): Demand 3 (4) PHYS + Adamance, or a −1 hangover until the Day ends. */
export async function bender22(actor) {
  const hard = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `After the bender · ${actor.name}`},
    content: `<label class="attack-option"><input type="checkbox" name="hard"> A particularly long or hardcore bender (Demand 4)</label><p class="hint">Failure: a hangover, −1 to all Checks until the Day ends (2.2 p.260).</p>`,
    ok: {label: "Roll", callback: (event, button) => button.form.elements.hard.checked}, rejectClose: false});
  if (hard === null || hard === undefined) return null;
  const check = await endureCheck(actor, {demand: hard ? DRINK_22.hardDemand : DRINK_22.demand, title: "After the bender"});
  if (!check.success) await actor.update({"system.conditions21.hangover": true});
  return post21(actor, check.roll, `${check.html}<p>${check.success ? "No hangover." : "<strong>Hungover</strong>: −1 to all Checks until the Day ends."}</p>`);
}

/** p.260: a Check that Fatigue brings to 0 dice costs 1 Morale and 1 damage to the Head. Called by the Check dialog after it rolls. */
export async function fatigueCollapseEffects22(actor) {
  const source = actor.toObject().system, morale = loseMorale22(source.morale, 1);
  await actor.update({"system.morale.value": morale.value, "system.morale.barrier": morale.barrier});
  const applied = await applyDamage21(actor, "head", 1, {ignoreSoak: true});
  const notes = damageConsequences("head", applied.result), headHit = applied.result.hpLoss > 0;
  return foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}),
    content: `<section class="r21-chat"><h3>${escapeHTML(actor.name)} · Fatigue collapse</h3><p>Fatigue brought the pool to 0: −1 Morale${morale.fromBarrier ? " (from the Morale Barrier)" : ""} and 1 damage to the Head, Soak ignored (2.2 p.260). Head HP ${applied.result.after.hp} / ${applied.result.after.max} · <strong>${escapeHTML(applied.result.after.status)}</strong>.</p>${notes.map(note => `<p>${escapeHTML(note)}</p>`).join("")}${headHit ? headChecksHTML21() : ""}</section>`,
    flags: headHit ? {[SYSTEM]: {headHit21: {actor: actor.uuid ?? ""}}} : {}});
}
