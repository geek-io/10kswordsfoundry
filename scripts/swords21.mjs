// Structured scenes: TICKS (Rules 2.2 pp.24-25, as revised 2026-12-01). This replaces the earlier Round/Cut tracker.
// (File name swords21.mjs retained to avoid an esmodule rename across the deploy; the concept is "Ticks".)
// Foundry's Combat tracker carries the scene: one engine round is one Tick (1 second); a combatant's initiative is the
// Tick on which it is next READY, lowest first. Under 2.0.3 every class and hook here leaves the engine untouched.
import {usesRules21} from "./rules-version.mjs?v=0.3.13";
import {escapeHTML} from "./resolution.mjs?v=0.3.13";
import {spendFlame21, flurryReadyDelay21, ticksSpeed21, readyDice21, FLURRY_CONTINUATIONS_22, STUN_TICKS_22, QUICK_RECOVERY_22, recovery22, flashCost22} from "./rules21.mjs?v=0.3.13";
import {confirmScorch21, deviationCheck21} from "./scorch21.mjs?v=0.3.13";

const SYSTEM = "10kswordsfoundry";
const int = value => Math.trunc(Number(value) || 0);
const numeric = value => typeof value === "number" && Number.isFinite(value);

/** p.24 (revised): "roll 1d6 to find out when you are first READY. If your starting READY Tick is Tick 5, then you can only Act on TICK 5."
 *  Speed is no longer added (the p.25 example and the Quick Rules Reference agree; the tail of the p.241 example still adds it).
 *  Joining late counts from the live Tick. The `speed` argument is kept for callers and ignored. */
export function firstReady21(d6, speed = 0, tick = 0) { return Math.max(0, int(tick)) + Math.max(1, Math.min(6, int(d6) || 1)); }

/** Earliest READY first. Combatants without a READY go last; ties (simultaneous Acts) keep a stable order. */
export function readyOrder21(a, b) {
  const ia = numeric(a.initiative) ? a.initiative : Infinity;
  const ib = numeric(b.initiative) ? b.initiative : Infinity;
  if (ia !== ib) return ia === Infinity ? 1 : ib === Infinity ? -1 : ia - ib;
  return String(a.name ?? "").localeCompare(String(b.name ?? "")) || (a.id > b.id ? 1 : a.id < b.id ? -1 : 0);
}

/** p.129 Gambits: a WB's predetermined READY Ticks, e.g. "6... 15... 24". Returns sorted unique positive Ticks. */
export function parseGambit21(text) {
  const ticks = (Array.isArray(text) ? text : String(text ?? "").split(/[^0-9]+/)).map(int).filter(value => value > 0);
  return [...new Set(ticks)].sort((a, b) => a - b);
}
/** The next plotted READY after this Tick, or null when the list has run out. */
export function nextGambitReady21(list, tick) { return parseGambit21(list).find(value => value > int(tick)) ?? null; }

/** p.24 (revised): after an Act that triggers a Roll, next READY = this Tick + SPEED; after one that does not (a Dash, p.25), this Tick + 3.
 *  Gambit lists replace Recovery (p.243). `dash` is accepted as another way of saying the Act was not rolled. */
export function actReady21({tick, recovery, rolled = true, dash = false, gambit = null} = {}) {
  const now = Math.max(0, int(tick));
  if (gambit?.length) {
    const next = nextGambitReady21(gambit, now);
    if (next !== null) return next;
  }
  return now + recovery22(recovery, rolled && !dash);
}

/**
 * p.24 FLASH: during Recovery, Act now, then "add their full RECOVERY to that Tick instead, pushing their next READY further back".
 * Read as: next READY = the Flash Tick + RECOVERY, never earlier than the READY they already had (recorded ambiguity).
 * The first Flash since 8 hours of sleep is free; each one after burns an accumulating +1 Flame (flashCost22).
 */
export function flashReady21({tick, ready, recovery} = {}) {
  const now = Math.max(0, int(tick));
  if (!numeric(ready)) throw new Error("Roll this combatant's first READY before they Flash.");
  if (!(ready > now)) throw new Error("Flash is for Recovery: this combatant is READY now and can simply Act.");
  return Math.max(ready, now + Math.max(1, int(recovery)));
}

/** Rules 2.2 p.231 FLURRY: the Winner may KILL THE BUDDHA on the next Tick with no Recovery: 1 Opener and up to 2 Continuations.
 *  (2.1 p.117 allowed up to Motorics continuations; `motorics` is still accepted and ignored.) */
export function flurryStep21(state = {}, {tick, ready, motorics, acted = null} = {}) {
  const now = Math.max(0, int(tick)), count = Math.max(0, int(state.count)) + 1;
  if (count > FLURRY_CONTINUATIONS_22) throw new Error(`A Flurry is 1 Opener and up to ${FLURRY_CONTINUATIONS_22} Continuations (2.2 p.231). End the Flurry.`);
  // The Tick the Flurry started on, and whether it started before the flurrier's own READY (a winning Defender).
  const from = state.count ? int(state.from) : now;
  // Having already taken this Tick's Act (and its Recovery) is not "before their READY": the Flurry counts from this Tick.
  const early = state.count ? !!state.early : numeric(ready) && ready > now && int(acted) !== now;
  const base = state.count ? int(state.base) : (early ? ready : now);
  return {count, from, early, base, ready: now + 1};
}
/** Rules 2.2 p.231 Overextension: +1 Recovery per continuation. Speed 4, 2 continuations, Tick 6 -> READY 12. Started before their READY, it adds to that READY. */
export function flurryEndReady21(state = {}, {tick, recovery} = {}) {
  const base = state.count ? int(state.base) : Math.max(0, int(tick));
  return Math.max(Math.max(0, int(tick)) + 1, base + flurryReadyDelay21(Math.max(1, int(recovery)), state.count));
}

/** Who stands where on this Tick: READY now (or overdue), in Recovery, holding or anticipating, mid-Flurry, and the next READY Tick. */
export function tickState21(combatants = [], tick = 0) {
  const now = Math.max(0, int(tick));
  const entries = [...combatants].sort(readyOrder21);
  const ready = [], recovering = [], waiting = [], unrolled = [];
  for (const entry of entries) {
    if (!numeric(entry.initiative)) unrolled.push(entry);
    else if (entry.initiative <= now) ready.push(entry);
    else recovering.push(entry);
    if (entry.held) waiting.push(entry);
  }
  return {tick: now, ready, recovering, waiting, unrolled, nextReady: recovering.length ? recovering[0].initiative : null};
}

/** Combat document for 2.1 worlds: READY order, and the turn arrows move a whole Tick. Under 2.0.3 it behaves exactly like the base class. */
export function combatClass21(Base) {
  return class TicksCombat extends Base {
    _sortCombatants(a, b) { return usesRules21() ? readyOrder21(a, b) : super._sortCombatants(a, b); }
    async nextTurn() { return usesRules21() ? this.nextRound() : super.nextTurn(); }
    async previousTurn() { return usesRules21() ? this.previousRound() : super.previousTurn(); }
  };
}

const recoveryOf = combatant => {
  const system = combatant.actor?.system;
  return Math.max(1, int(system?.r21?.ticks?.recovery) || ticksSpeed21(system?.cores?.wit, system?.cores?.mnd));
};

/** Combatant document for 2.2 worlds: first READY = live Tick + d6 (Rules 2.2 p.24 as revised; Speed is no longer added).
 *  Hummingbird Pulse rolls the d6 twice and keeps the lower. */
export function combatantClass21(Base) {
  return class TicksCombatant extends Base {
    _getInitiativeFormula() {
      if (!usesRules21()) return super._getInitiativeFormula();
      // The two numbers are labelled on the roll card: a roll made after the encounter began counts from the live Tick.
      const tick = Math.max(0, int(this.combat?.round ?? this.parent?.round));
      return `${readyDice21(this.actor?.system?.r21?.assets)}${tick ? ` + ${tick}[Tick]` : ""}`;
    }
  };
}

const flags = combatant => combatant.getFlag?.(SYSTEM, "ticks21") ?? {};
const tickOf = combat => Math.max(0, int(combat?.round));
const view = combatant => ({id: combatant.id, name: combatant.name, initiative: combatant.initiative, held: flags(combatant).held ?? null, flurry: flags(combatant).flurry ?? null});
const say = (combatant, text) => foundry.documents.ChatMessage.create({speaker: {alias: combatant.name}, content: `<section class="r21-chat"><p>${text}</p></section>`});
const combatantOf = actor => {
  const combat = globalThis.game?.combat;
  if (!usesRules21() || !combat?.started || !actor) return null;
  return combat.combatants.find(entry => entry.actor === actor || (!!actor.uuid && entry.actor?.uuid === actor.uuid)) ?? null;
};
function need(combat, combatant) {
  if (!combat?.started) throw new Error("Begin the encounter first: Tick 0 ticks up to Tick 1.");
  if (!combatant?.isOwner) throw new Error("A GM or this combatant's owner must do this.");
  return tickOf(combat);
}
const patch = (combatant, initiative, changes) => combatant.update({initiative, [`flags.${SYSTEM}.ticks21`]: {...flags(combatant), ...changes}});

/** Act (optionally a Dash, Hold or Anticipate): sets the next READY and announces it. */
export async function act21(combat, combatant, {dash = false, rolled = true, hold = "", trigger = ""} = {}) {
  const tick = need(combat, combatant), state = flags(combatant);
  if (numeric(combatant.initiative) && combatant.initiative > tick) throw new Error(`${combatant.name} is in Recovery until Tick ${combatant.initiative}. Flash to Act now.`);
  if (state.flurry?.count) throw new Error(`${combatant.name} is mid-Flurry: continue from the KILL THE BUDDHA card or end the Flurry.`);
  const quick = dash || !rolled, speed = recoveryOf(combatant), recovery = recovery22(speed, !quick), ready = actReady21({tick, recovery: speed, rolled: !quick, gambit: state.gambit});
  const held = hold ? {kind: hold, trigger: String(trigger ?? "").trim(), since: tick} : null;
  await patch(combatant, ready, {held, flurry: null, acted: tick});
  const what = hold === "anticipate" ? `Anticipates${held.trigger ? `: “${escapeHTML(held.trigger)}”` : ""}. It goes off immediately before that Action, as long as that is before Tick ${ready}`
    : hold === "hold" ? `Holds their Act${held.trigger ? `: “${escapeHTML(held.trigger)}”` : ""}. It fires when that happens, and expires when they are READY again on Tick ${ready}`
    : dash ? "Dashes" : quick ? "Acts without a Roll" : "Acts";
  const why = hold ? "" : quick ? ` (no Roll: ${QUICK_RECOVERY_22})` : ` (a Roll: full Speed ${speed})`;
  return say(combatant, `<strong>Tick ${tick}: ${escapeHTML(combatant.name)}</strong> ${what}. ${state.gambit?.length ? "Gambit" : `Recovery ${recovery}${why}`} → next READY <strong>Tick ${ready}</strong> (2.2 p.24).`);
}

/** Resolve a Held or Anticipated Act: the READY already figured stays as it is. */
export async function release21(combat, combatant) {
  const tick = need(combat, combatant), held = flags(combatant).held;
  if (!held) throw new Error(`${combatant.name} is not holding an Act.`);
  await patch(combatant, combatant.initiative, {held: null});
  return say(combatant, `<strong>Tick ${tick}: ${escapeHTML(combatant.name)}</strong> ${held.kind === "anticipate" ? `acts on what they Anticipated${held.trigger ? ` (“${escapeHTML(held.trigger)}”)` : ""}, immediately before it` : "resolves their Held Act"}. Next READY stays Tick ${combatant.initiative} (2.2 p.24).`);
}

/** FLASH: Act now during Recovery. The first since 8 hours of sleep is free; each one after burns an accumulating +1 Flame (2.2 p.24). */
export async function flash21(combat, combatant) {
  const tick = need(combat, combatant), actor = combatant.actor;
  if (!actor) throw new Error("This combatant has no actor to burn Flame.");
  if (flags(combatant).gambit?.length) throw new Error(`${combatant.name} runs on a Gambit and cannot Flash (2.2 p.243).`);
  const recovery = recoveryOf(combatant), ready = flashReady21({tick, ready: combatant.initiative, recovery});
  const source = actor.toObject().system, temp = Math.max(0, int(source.tempFlame)), used = Math.max(0, int(source.flashes)), cost = flashCost22(used);
  if (cost > int(actor.system.availableArdor) + temp && !await confirmScorch21(actor, {burn: cost, name: "Flash"})) return null;
  const spent = cost ? spendFlame21(source.ardor, source.scorch, {burn: cost, temp}) : null;
  await actor.update({"system.flashes": used + 1, ...(spent ? {"system.ardor.burnt": spent.burnt, "system.ardor.installed": spent.installed, "system.scorch": spent.scorch, ...(temp ? {"system.tempFlame": spent.temp} : {})} : {})});
  await patch(combatant, ready, {});
  const paid = cost ? `burning ${cost} Flame (Flash ${used + 1} since sleeping)` : "their first Flash since sleeping, free";
  const message = await say(combatant, `<strong>Tick ${tick}: ${escapeHTML(combatant.name)} FLASHES</strong>, ${paid}, to Act now, even before someone's KILL THE BUDDHA. Resolve their Act first. READY was Tick ${combatant.initiative}; Recovery ${recovery} from this Tick → next READY <strong>Tick ${ready}</strong>. The next Flash burns ${flashCost22(used + 1)} Flame; 8 hours of sleep clears the count (2.2 p.24).`);
  if (spent?.added) await deviationCheck21(actor, spent.scorch);
  return message;
}
/** What the next Flash costs this actor, for the tracker button. */
export const nextFlashCost22 = actor => flashCost22(actor?.system?.flashes);

/** Called when a Flurry button is pressed on a KILL THE BUDDHA card: the flurrier acts again next Tick with no Recovery. */
export async function noteFlurry21(actor) {
  const combatant = combatantOf(actor), combat = globalThis.game?.combat;
  if (!combatant) return null;
  const state = flags(combatant);
  if (state.gambit?.length) throw new Error(`${combatant.name} runs on a Gambit and cannot Flurry (2.2 p.243).`);
  const tick = tickOf(combat), next = flurryStep21(state.flurry ?? {}, {tick, ready: combatant.initiative, motorics: actor.system?.cores?.mot, acted: state.acted});
  const {ready, ...flurry} = next;
  await patch(combatant, ready, {flurry, held: null});
  return say(combatant, `<strong>Tick ${tick}: ${escapeHTML(combatant.name)}</strong> presses the advantage: Flurry ${flurry.count}. No Recovery; they KILL THE BUDDHA on <strong>Tick ${ready}</strong>, and may move up to Basic Move and swap weapons first (2.2 p.231).`);
}

/** The tracker's Flurry button: counts the continuation, then opens that combatant's KILL THE BUDDHA as the next continuation. */
export async function flurryFromTracker21(combatant) {
  const actor = combatant?.actor;
  if (!actor) throw new Error("This combatant has no actor.");
  if (!combatant.isOwner) throw new Error("A GM or this combatant's owner must Flurry.");
  const next = int(flags(combatant).flurry?.count) + 1;
  await noteFlurry21(actor);
  const {killTheBuddha} = await import("./roll21.mjs?v=0.3.13");
  return killTheBuddha(actor, {source: combatant.token?.object ?? undefined, flurry: next});
}

/** The Flurry ends (or is broken by a Defender): Recovery + 1 per continuation, and Off-Balanced until the next READY (2.2 p.231). */
export async function endFlurry21(combat, combatant) {
  const tick = need(combat, combatant), state = flags(combatant).flurry;
  if (!state?.count) throw new Error(`${combatant.name} is not in a Flurry.`);
  const recovery = recoveryOf(combatant), ready = flurryEndReady21(state, {tick, recovery});
  await patch(combatant, ready, {flurry: null});
  let offBalance = " They are Off-Balanced until then.";
  try { if (combatant.actor?.isOwner) await combatant.actor.update({"system.conditions21.offBalanced": true}); else offBalance = " Set Off-Balanced on their sheet until then."; }
  catch { offBalance = " Set Off-Balanced on their sheet until then."; }
  return say(combatant, `<strong>${escapeHTML(combatant.name)}</strong> ends a Flurry of ${state.count} continuation${state.count === 1 ? "" : "s"}: Recovery ${recovery} + ${state.count}${state.early ? `, added to the READY they already had (Tick ${state.base})` : ` from Tick ${state.base}`} → next READY <strong>Tick ${ready}</strong>.${offBalance} Clear it when they are READY (2.2 p.231).`);
}

/** Casting Magick (2.2 p.281). The current Tick of a running encounter the actor is in with a READY rolled, or null when there is none. */
export function castTickNow22(actor) {
  const combatant = combatantOf(actor);
  return combatant && numeric(combatant.initiative) ? tickOf(globalThis.game.combat) : null;
}
/** Declaring a Magick: the caster's next READY becomes the Cast Tick (current Tick + Cast Time). */
export async function castStart22(actor, castTime) {
  const combatant = combatantOf(actor);
  if (!combatant || !numeric(combatant.initiative)) return null;
  const tick = tickOf(globalThis.game.combat), castTick = tick + Math.max(0, int(castTime));
  await patch(combatant, castTick, {held: null, flurry: null, casting: castTick, acted: tick});
  return {tick, castTick};
}
/** The Magick resolved: "add her Recovery to her current Tick to find out her next READY tick". */
export async function castEnd22(actor) {
  const combatant = combatantOf(actor);
  if (!combatant || !numeric(combatant.initiative)) return null;
  const tick = tickOf(globalThis.game.combat), recovery = recoveryOf(combatant), ready = tick + recovery;
  await patch(combatant, ready, {casting: null, acted: tick});
  return {tick, recovery, ready};
}
/** Concentration broke: the cast is off the tracker. The READY stays where it was (the book gives no new one). */
export async function castBreak22(actor) {
  const combatant = combatantOf(actor);
  if (!combatant || !flags(combatant).casting) return null;
  await patch(combatant, combatant.initiative, {casting: null});
  return {ready: combatant.initiative};
}

/** Rules 2.2 p.238: a failed Stun Check pushes the READY Tick back 3. Returns the old and new READY, or null outside a structured scene. */
export function stunReady21({tick, ready} = {}) { return Math.max(Math.max(0, int(tick)), numeric(ready) ? ready : 0) + STUN_TICKS_22; }
export async function stunPush21(actor) {
  const combatant = combatantOf(actor), combat = globalThis.game?.combat;
  if (!combatant || !numeric(combatant.initiative)) return null;
  const from = combatant.initiative, to = stunReady21({tick: tickOf(combat), ready: from});
  await patch(combatant, to, {held: null});
  return {from, to};
}

async function setGambit(combatant) {
  const current = (flags(combatant).gambit ?? []).join(", ");
  const text = await foundry.applications.api.DialogV2.prompt({window: {title: `${combatant.name}: Gambit READY Ticks`},
    content: `<label>READY Ticks<input name="ticks" value="${escapeHTML(current)}" placeholder="9, 13, 17, 21, 25, 29"></label>
      <p class="hint">A WB on a Gambit has its READY Ticks plotted out, rolls no Recovery and cannot Flurry nor Flash. Have quick WBs move at 7, and slower ones at 9 (2.2 p.243). Leave empty to use Speed and Recovery again.</p>`,
    ok: {label: "Set Gambit", callback: (event, button) => button.form.elements.ticks.value}, rejectClose: false});
  if (text === null || text === undefined) return null;
  const gambit = parseGambit21(text), tick = tickOf(combatant.combat ?? combatant.parent);
  const next = gambit.length ? nextGambitReady21(gambit, Math.max(0, tick - 1)) : null;
  return patch(combatant, next ?? combatant.initiative, {gambit, flurry: null});
}

async function askTrigger(combatant) {
  return foundry.applications.api.DialogV2.prompt({window: {title: `${combatant.name}: Hold`},
    content: `<label>I act when…<input name="trigger" placeholder="I KILL THE BUDDHA when she attacks"></label>
      <p class="hint">A Held Act fires when its trigger happens and expires when you are READY again (2.2 pp.24, 241). The trigger can be left empty.</p>`,
    ok: {label: "Hold", callback: (event, button) => button.form.elements.trigger.value}, rejectClose: false});
}

/** GM: announces a Tick on which someone is READY, and lets unused Held Acts lapse once their holder is READY again. */
async function onTick(combat, changes) {
  if (!usesRules21() || !game.user.isActiveGM || !("round" in changes) || !(combat.round > 0)) return;
  const tick = tickOf(combat);
  const lapsed = combat.combatants.contents.filter(entry => flags(entry).held && numeric(entry.initiative) && entry.initiative <= tick);
  for (const entry of lapsed) await entry.update({[`flags.${SYSTEM}.ticks21`]: {...flags(entry), held: null}});
  const state = tickState21(combat.combatants.contents.map(view), tick);
  if (!state.ready.length && !lapsed.length) return;
  const names = list => list.map(entry => escapeHTML(entry.name)).join(", ");
  const waiting = state.waiting.filter(entry => !lapsed.some(gone => gone.id === entry.id));
  const content = `<section class="r21-chat"><h3>Tick ${tick}</h3><p>Everyone who can may Step or Manipulate. ${state.ready.length ? `<strong>READY:</strong> ${names(state.ready)}${state.ready.length > 1 ? " — they Act simultaneously; settle opposed Acts by the fiction or a Conflict Check" : ""}.` : ""}
    ${waiting.length ? ` Held or Anticipated Acts: ${names(waiting)}.` : ""}${lapsed.length ? ` Unused Held Acts lapse: ${names(lapsed)}.` : ""}</p></section>`;
  await foundry.documents.ChatMessage.create({content, speaker: {alias: "Ticks"}});
}

const run = promise => promise.catch(error => ui.notifications.warn(error.message));
function button(label, title, handler) {
  const element = document.createElement("button");
  element.type = "button"; element.textContent = label; element.title = title;
  element.addEventListener("click", event => { event.preventDefault(); run(Promise.resolve().then(handler)); });
  return element;
}

function ticksPanel(combat) {
  const panel = document.createElement("section");
  panel.className = "r21-round r21-ticks";
  if (!combat) { panel.innerHTML = `<p><strong>Ticks.</strong> Create an encounter to structure the violence.</p>`; return panel; }
  const tick = tickOf(combat), state = tickState21(combat.combatants.contents.map(view), tick);
  const names = list => list.map(entry => escapeHTML(entry.name)).join(", ");
  panel.innerHTML = !combat.started
    ? `<p><strong>Tick 0.</strong> Roll each first READY (1d6), then begin the encounter to tick up to Tick 1.</p>`
    : `<p><strong>Tick ${tick}</strong> · 1 second · everyone may Step or Manipulate</p>
       <p>${state.ready.length ? `<strong>READY:</strong> ${names(state.ready)}` : "Nobody is READY."}${state.nextReady !== null ? ` · next READY Tick ${state.nextReady}` : ""}${state.unrolled.length ? ` · no READY yet: ${names(state.unrolled)}` : ""}</p>`;
  if (!combat.started) return panel;
  if (game.user.isGM) {
    const row = document.createElement("div"); row.className = "r21-tick-row";
    row.append(button("Next Tick", "Advance one second", () => combat.nextRound()));
    if (state.nextReady !== null && state.nextReady > tick + 1) row.append(button(`Skip to Tick ${state.nextReady}`, "Jump to the next Tick on which someone is READY (everyone Steps each Tick in between)", () => combat.update({round: state.nextReady, turn: 0})));
    panel.append(row);
  }
  for (const combatant of [...combat.combatants.contents].sort(readyOrder21)) {
    if (!combatant.isOwner || !numeric(combatant.initiative)) continue;
    const info = flags(combatant), row = document.createElement("div");
    row.className = "r21-tick-row";
    const label = document.createElement("span");
    label.textContent = `${combatant.name}${info.held ? info.held.kind === "anticipate" ? " (anticipating)" : " (holding)" : ""}${info.flurry?.count ? ` (Flurry ${info.flurry.count})` : ""}${info.casting ? ` (casting → Tick ${info.casting})` : ""}`;
    row.append(label);
    // Flurry (2.2 p.231): also offered on the KILL THE BUDDHA and maneuver cards. Here it is always at hand for whoever won.
    const count = int(info.flurry?.count);
    const flurryButton = () => button(count ? `Flurry again (${count + 1} of ${FLURRY_CONTINUATIONS_22})` : "Flurry", "After winning a KILL THE BUDDHA or a Combat Maneuver (or as the Attacker on a Tie): KILL THE BUDDHA again next Tick with no Recovery. 1 Opener + 2 Continuations.", () => flurryFromTracker21(combatant));
    if (count) { if (count < FLURRY_CONTINUATIONS_22 && combatant.actor) row.append(flurryButton()); row.append(button("End Flurry", "The Flurry ends: Recovery + 1 per continuation, Off-Balanced until the next READY", () => endFlurry21(combat, combatant))); }
    else if (combatant.initiative <= tick) row.append(
      button("Act (Roll)", "An Act that triggers a Roll: next READY is this Tick + your full Speed", () => act21(combat, combatant)),
      button("Act (no Roll)", "An Act with no Roll: next READY is this Tick + 3", () => act21(combat, combatant, {rolled: false})),
      button("Dash", "A Dash is an Act with no Roll: next READY is this Tick + 3", () => act21(combat, combatant, {dash: true})),
      button("Hold", "Hold your Act: say what you act on; it expires when you are READY again", async () => {
        const trigger = await askTrigger(combatant);
        if (trigger !== null && trigger !== undefined) await act21(combat, combatant, {hold: "hold", trigger});
      }), ...(combatant.actor && !info.gambit?.length ? [flurryButton()] : []));
    else {
      if (combatant.actor && !info.gambit?.length) row.append(flurryButton());
      if (info.held) row.append(button("Release", "Resolve the Held or Anticipated Act now", () => release21(combat, combatant)));
      if (!info.gambit?.length) { const cost = nextFlashCost22(combatant.actor); row.append(button(cost ? `Flash ✹${cost}` : "Flash (free)", "During Recovery, Act now. The first Flash since 8 hours of sleep is free; each one after burns an accumulating +1 Flame", () => flash21(combat, combatant))); }
    }
    panel.append(row);
  }
  return panel;
}

export function registerTicks21() {
  CONFIG.Combat.documentClass = combatClass21(CONFIG.Combat.documentClass);
  CONFIG.Combatant.documentClass = combatantClass21(CONFIG.Combatant.documentClass);
  Hooks.on("updateCombat", (combat, changes) => { onTick(combat, changes).catch(error => console.error(error)); });
  Hooks.on("renderCombatTracker", (app, html) => {
    if (!usesRules21()) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;
    root.querySelector(".r21-round")?.remove();
    const list = root.querySelector(".combat-tracker, ol.directory-list, .combatants");
    const panel = ticksPanel(app.viewed ?? game.combat);
    if (list) list.before(panel); else root.prepend(panel);
  });
  // Combatant flag changes (Hold, Flurry, Gambit) do not always redraw the tracker on their own.
  Hooks.on("updateCombatant", (combatant, changes) => { if (usesRules21() && changes.flags?.[SYSTEM]) ui.combat?.render(); });
  Hooks.on("getCombatantContextOptions", (app, options) => {
    const combatantFor = li => (app.viewed ?? game.combat)?.combatants.get(li.dataset.combatantId);
    options.push({label: "Gambit READY Ticks", icon: "fa-solid fa-list-ol",
      visible: li => usesRules21() && !!game.user.isGM && !!combatantFor(li),
      onClick: (event, li) => { const combatant = combatantFor(li); if (combatant) run(setGambit(combatant)); }});
  });
}
