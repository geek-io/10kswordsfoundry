// Rules 2.2 GLEAN (p.299): learning another's Attachments. Interaction is an opposed WIT + Spit In The Face Of God Check against the
// target's WIT + Stillness, Shadow Praxis, Espionage or Spit In The Face Of God; Observation, Rumors and Investigation are worked
// out by the table; a Rhetoric premise (p.303) is MND + Dialectics against Demand 2–3. Violence goes through Threatening.
import {CORES, CULTIVATIONS_21} from "./rules21.mjs?v=0.3.25";
import {STRENGTH_LABEL, DISPOSITIONS21} from "./social-rules21.mjs?v=0.3.25";
import {evaluate21, diceHTML21, partsHTML21, post21, stateFor21, blockedByState21, skillRating} from "./roll21.mjs?v=0.3.25";
import {collectTargets} from "./targeting21.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";

const SYSTEM = "10kswordsfoundry";
const int = value => Math.trunc(Number(value) || 0);

export const GLEAN_METHODS_22 = Object.freeze({
  interaction: {label: "Interaction: talk to them, get to know what makes them tick", core: "wit", skill: "spitInTheFace", opposed: true},
  observation: {label: "Observation: watch them for a few minutes to an hour", core: "wit", skill: "espionage", demand: 2},
  rumors: {label: "Rumors: ask around town, in the crannies and crevices", core: "voc", skill: "spitInTheFace", demand: 2},
  investigation: {label: "Investigation: search their study, their things, where they just left", core: "wit", skill: "espionage", demand: 2},
  premise: {label: "Rhetoric premise: find a premise to argue from (p.303)", core: "mnd", skill: "dialectics", demand: 2},
  violence: {label: "Violence: threaten real harm as Leverage", threat: true}
});
/** The target's defenses against Interaction (p.299). */
export const GLEAN_DEFENSES_22 = Object.freeze(["stillness", "shadowPraxis", "espionage", "spitInTheFace"]);
/** Ties go to the defender, as with every social Conflict Check (p.300). */
export const gleanSucceeds22 = (strikes, defense) => int(strikes) > int(defense);

const Dialog = () => foundry.applications.api.DialogV2;
const skillOptions = (selected, system = {}) => Object.entries(CULTIVATIONS_21).map(([key, row]) => `<option value="${key}" ${key === selected ? "selected" : ""}>${escapeHTML(row.label)}</option>`).join("")
  + (system.esoteric ?? []).map((entry, index) => `<option value="eso:${index}">${escapeHTML(entry.name || "Esoteric Cultivation")}</option>`).join("");
const coreOptions = selected => Object.entries(CORES).map(([key, row]) => `<option value="${key}" ${key === selected ? "selected" : ""}>${escapeHTML(row.label)}</option>`).join("");
async function actorFrom(uuid, tokenUuid) {
  const token = tokenUuid ? await globalThis.fromUuid?.(tokenUuid) : null;
  return token?.actor ?? (uuid ? await globalThis.fromUuid?.(uuid) : null);
}
async function rollPool(actor, core, skill, extra = 0) {
  const state = stateFor21(actor, core, {skill, social: true}), rating = skillRating(actor.system, skill);
  if (extra) state.parts.push({label: "Bonus / penalty", value: extra});
  const pool = int(actor.system.cores?.[core]) + rating.value + state.total + int(extra) + int(actor.system.checkBonus);
  const {roll, formula, results} = await evaluate21(pool);
  return {roll, formula, results, pool, rating, state, strikes: results.filter(value => value >= 4).length};
}

/** Glean… from the sheet. */
export async function glean22(actor) {
  blockedByState21(actor);
  const [target] = collectTargets(actor);
  const input = await Dialog().prompt({classes: ["swords-attack-dialog"], window: {title: `Glean · ${actor.name}`, resizable: true},
    content: `<p>${target ? `Target: <strong>${escapeHTML(target.name)}</strong>` : "No target selected: for Interaction, target a token (T) so its owner or the GM can resist."}</p>
      <label>Method<select name="method">${Object.entries(GLEAN_METHODS_22).map(([key, row]) => `<option value="${key}">${escapeHTML(row.label)}</option>`).join("")}</select></label>
      <label>Core (not Interaction)<select name="core">${coreOptions("wit")}</select></label><label>Cultivation (not Interaction)<select name="skill">${skillOptions("espionage", actor.system)}</select></label>
      <label>Demand (not Interaction; the table's call)<input type="number" name="demand" min="1" value="2"></label>
      <label>Bonus / penalty dice<input type="number" name="adjustment" value="0"></label>
      <p class="hint">Interaction: WIT + Spit In The Face Of God against the target's WIT + Stillness, Shadow Praxis, Espionage or Spit In The Face Of God. Success: you learn something from them — an Attachment, its Strength, a Disposition — as the Fiction dictates. Failure: they block you out; try another approach or wait a few days (2.2 p.299). Observation, Rumors and Investigation default to the Core and Cultivation shown; a Rhetoric premise is MND + Dialectics against 2–3 (p.303).</p>`,
    ok: {label: "Glean", callback: (event, button) => { const f = button.form.elements;
      return {method: f.method.value, core: f.core.value, skill: f.skill.value, demand: int(f.demand.value), adjustment: int(f.adjustment.value)}; }},
    rejectClose: false, render: (event, dialog) => {
      const form = dialog.element.querySelector("form") ?? dialog.element, method = form.querySelector("[name=method]");
      method?.addEventListener("change", () => { const row = GLEAN_METHODS_22[method.value]; if (row?.core) form.querySelector("[name=core]").value = row.core; if (row?.skill) form.querySelector("[name=skill]").value = row.skill; if (row?.demand) form.querySelector("[name=demand]").value = row.demand; });
    }});
  if (!input) return null;
  const method = GLEAN_METHODS_22[input.method];
  if (!method) throw new Error("Choose a method.");
  if (method.threat) throw new Error("Violence as Leverage is Change God's Mind with the Threatening approach (PHY + Beast Shrine, 2.2 p.303); failing it leads into fights.");
  const core = method.opposed ? method.core : (CORES[input.core] ? input.core : method.core), skill = method.opposed ? method.skill : (input.skill || method.skill);
  const r = await rollPool(actor, core, skill, input.adjustment);
  const head = `<h3>Glean${target ? ` · ${escapeHTML(target.name)}` : ""}</h3><p><strong>${escapeHTML(method.label)}</strong></p>`;
  const body = `${diceHTML21(r.results)}<p>Pool ${r.pool}: ${CORES[core].abbr} + ${escapeHTML(r.rating.label)}. ${r.formula}</p>${partsHTML21(r.state.parts)}`;
  if (method.opposed) {
    const data = {initiator: actor.uuid ?? "", initiatorName: actor.name, strikes: r.strikes, targetName: target?.name ?? "", targetActor: target?.actorUuid ?? "", targetToken: target?.tokenUuid ?? ""};
    return post21(actor, r.roll, `${head}<p class="r21-result"><strong>${r.strikes} Strikes</strong></p>${body}<p class="r21-target-actions"><button type="button" data-glean22="resist">Resist (target's owner or GM)</button></p>`, {[SYSTEM]: {glean22: data}});
  }
  const demand = Math.max(1, input.demand || method.demand || 2), success = r.strikes >= demand;
  return post21(actor, r.roll, `${head}<p class="r21-result ${success ? "success" : "failure"}"><strong>${r.strikes} Strikes</strong> vs Demand ${demand} — ${success ? "success" : "failure"}</p>${body}
    <p>${success ? (input.method === "premise" ? "A premise to argue from: connect it to a logical conclusion (2.2 p.303)." : "Something is learned, as the Fiction dictates: an Attachment, its Strength, a Disposition (2.2 p.299).") : "Nothing useful turns up this way."}</p>`);
}

/** The target resists an Interaction Glean. */
export async function resistGlean22(message) {
  const data = message.getFlag(SYSTEM, "glean22");
  if (!data) throw new Error("That is not a Glean card.");
  if (game.messages.contents.some(entry => entry.getFlag(SYSTEM, "glean22result")?.source === message.id)) throw new Error("This Glean has already been resisted.");
  let defender = await actorFrom(data.targetActor, data.targetToken);
  if (!defender) defender = globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? null;
  if (!defender) throw new Error("Select the target's token, or target one before Gleaning.");
  if (!defender.isOwner && !game.user.isGM) throw new Error(`Only ${defender.name}'s owner or a GM can resist.`);
  const best = GLEAN_DEFENSES_22.reduce((top, key) => skillRating(defender.system, key).value > skillRating(defender.system, top).value ? key : top, GLEAN_DEFENSES_22[0]);
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `${defender.name}: resist Glean`},
    content: `<p>${escapeHTML(data.initiatorName)} tries to get to know ${escapeHTML(defender.name)} (${data.strikes} Strikes).</p>
      <label>WIT +<select name="skill">${GLEAN_DEFENSES_22.map(key => `<option value="${key}" ${key === best ? "selected" : ""}>${escapeHTML(CULTIVATIONS_21[key].label)} (${skillRating(defender.system, key).value})</option>`).join("")}</select></label>
      <label>Bonus / penalty dice<input type="number" name="adjustment" value="0"></label>`,
    ok: {label: "Resist", callback: (event, button) => ({skill: button.form.elements.skill.value, adjustment: int(button.form.elements.adjustment.value)})}, rejectClose: false});
  if (!input) return null;
  const r = await rollPool(defender, "wit", GLEAN_DEFENSES_22.includes(input.skill) ? input.skill : best, input.adjustment);
  const success = gleanSucceeds22(data.strikes, r.strikes);
  return post21(defender, r.roll, `<h3>Resist Glean · ${escapeHTML(defender.name)}</h3><p class="r21-result ${success ? "failure" : "success"}"><strong>${r.strikes} Strikes</strong> vs ${data.strikes} — ${success ? "something slips out" : "blocked"}</p>${diceHTML21(r.results)}<p>Pool ${r.pool}: WIT + ${escapeHTML(r.rating.label)}. ${r.formula}</p>${partsHTML21(r.state.parts)}
    ${success ? `<p>${escapeHTML(data.initiatorName)} learns something, as the Fiction dictates (2.2 p.299).</p><p class="r21-target-actions"><button type="button" data-glean22="reveal">Reveal to ${escapeHTML(data.initiatorName)} (owner or GM)</button></p>`
      : `<p>${escapeHTML(defender.name)} blocks the attempt; it takes a different approach or a few days to try again (2.2 p.299).</p>`}`,
    {[SYSTEM]: {glean22result: {source: message.id, success, defender: defender.uuid ?? "", defenderName: defender.name, initiator: data.initiator, initiatorName: data.initiatorName}}});
}

/** The target's owner (or GM) picks what is learned and whispers it to the initiator's owners. */
export async function revealGlean22(message) {
  const data = message.getFlag(SYSTEM, "glean22result");
  if (!data?.success) throw new Error("Nothing was learned.");
  const defender = await globalThis.fromUuid?.(data.defender);
  if (!defender) throw new Error(`${data.defenderName} is no longer available.`);
  if (!defender.isOwner && !game.user.isGM) throw new Error(`Only ${data.defenderName}'s owner or a GM can choose what is revealed.`);
  const source = defender.toObject().system, attachments = source.attachments ?? [];
  const pick = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `What ${data.initiatorName} learns`},
    content: `<label>Reveal<select name="pick">${attachments.map((entry, index) => `<option value="a${index}">Attachment: ${escapeHTML(entry.text || "(blank)")} · ${STRENGTH_LABEL[int(entry.strength)] ?? "Held"}</option>`).join("")}
      <option value="d">Disposition: ${escapeHTML(DISPOSITIONS21[source.disposition21]?.label ?? "Neutral")}</option><option value="o">Something else (write it)</option></select></label>
      <label>Something else<input name="other"></label>`,
    ok: {label: "Reveal", callback: (event, button) => ({pick: button.form.elements.pick.value, other: button.form.elements.other.value.trim()})}, rejectClose: false});
  if (!pick) return null;
  let text = pick.other;
  if (pick.pick === "d") text = `Disposition: ${DISPOSITIONS21[source.disposition21]?.label ?? "Neutral"}`;
  else if (pick.pick.startsWith("a")) { const entry = attachments[int(pick.pick.slice(1))]; text = `Attachment: “${entry?.text ?? ""}” (${STRENGTH_LABEL[int(entry?.strength)] ?? "Held"})`; }
  if (!text) throw new Error("Write what is learned.");
  const initiator = await globalThis.fromUuid?.(data.initiator);
  const whisper = game.users.contents.filter(user => user.isGM || (initiator && initiator.testUserPermission?.(user, "OWNER"))).map(user => user.id);
  return foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor: defender}), whisper,
    content: `<section class="r21-chat"><p><strong>${escapeHTML(data.initiatorName)}</strong> learns about ${escapeHTML(data.defenderName)}: ${escapeHTML(text)}</p></section>`});
}

export function registerGlean22() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!message.isContentVisible) return;
    const handlers = {resist: () => resistGlean22(message), reveal: () => revealGlean22(message)};
    for (const button of html.querySelectorAll("[data-glean22]")) button.addEventListener("click", async event => {
      event.preventDefault(); button.disabled = true;
      try { await handlers[button.dataset.glean22]?.(); }
      catch (error) { ui.notifications.warn(error.message); }
      finally { button.disabled = false; }
    });
  });
}
