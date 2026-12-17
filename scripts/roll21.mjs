// Roll workflows (Rules 2.2): Core + Cultivation Checks, KILL THE BUDDHA, Casting Magick and Countermagick, Stun and Incapacitation.
import {CORES, CULTIVATIONS_21, PARTS, PART_KEYS, ATTACHMENT_STRENGTHS, checkFormula21, openings, fusionOptions, staticOpenings,
  rangePenalty, firingMode, weaponProfile21, stateModifiers, addCharges, assetStars, incapacitationDemand, partFromD6,
  applyPartDamage, partState, targetReach, openingRank, sectCultivationNames21, withoutPenalties, entersFlow, canSuppress, spendFlame21,
  DAMAGE_TYPES_21, DAMAGE_TYPE_KEYS, damageOptions21, ARMOR_MODS_21, MANEUVERS_21, MANEUVER_KEYS, maneuverOutcome21, ticksSpeed21, flurryReadyDelay21,
  COVER_21, coverHits21, aimBonus21, outOfRange21, goesWide21, halvedPool21, visceralBonus21, aimDice22, ktbDamage22, ktbLanding22, blockNeedsSpecial22,
  flowFromNet22, SAMADHI_TICKS_22, FLURRY_CONTINUATIONS_22, weaponCores21, bestWeaponCore21, STUN_TICKS_22, allAssets21} from "./rules21.mjs?v=0.3.26";
import {confirmScorch21, deviationCheck21} from "./scorch21.mjs?v=0.3.26";
import {stunPush21, castTickNow22, castStart22, castEnd22, castBreak22} from "./swords21.mjs?v=0.3.26";
import {castProfile22, castingState22, castTick22, castReady22, castCheck22, castCost22, counterResult22, CAST_BREAKS_22, PUSH_FLAME_22} from "./casting22.mjs?v=0.3.26";
import {escapeHTML} from "./resolution.mjs?v=0.3.26";
import {fatigueCollapse22, fatigueCollapseEffects22} from "./endurance22.mjs?v=0.3.26";
import {occupiedSlots} from "./slots.mjs?v=0.3.26";
import {useWeapon} from "./equipment.mjs?v=0.3.26";
import {actingToken, collectTargets} from "./targeting21.mjs?v=0.3.26";
import {ammoSummary21} from "./ammunition.mjs?v=0.3.26";
import {abilityArea, placeAbilityArea} from "./areas.mjs?v=0.3.26";

const SYSTEM = "10kswordsfoundry";
/** Which KILL THE BUDDHA engine the world uses: "openings" (default, the Quick/Solid/Perfect exchange) or "strikes" (the 2.1 Block/Dodge rewrite). */
const ktbEngine21 = () => { try { return globalThis.game?.settings?.get(SYSTEM, "ktbEngine21") ?? "openings"; } catch { return "openings"; } };
const DialogV2 = () => foundry.applications.api.DialogV2;
const int = value => Math.trunc(Number(value) || 0);
const signed = value => `${value >= 0 ? "+" : ""}${value}`;

export const activeResults = roll => roll.dice.flatMap(die => die.results.filter(r => r.active !== false && !r.discarded).map(r => r.result));

/** Skill value by key: a basic Cultivation key, or `eso:<index>` for an Esoteric Cultivation. */
export function skillRating(system, skill) {
  const rating = baseSkillRating(system, skill);
  // p.18: during Sidhi Deviation every Cultivation falls to 1.
  return system.conditions21?.deviation && rating.value > 1 ? {label: `${rating.label} (Sidhi Deviation)`, value: 1} : rating;
}

function baseSkillRating(system, skill) {
  if (!skill) return {label: "No Cultivation", value: 0};
  if (skill.startsWith("eso:")) {
    const entry = system.esoteric?.[int(skill.slice(4))];
    return entry ? {label: entry.name || "Esoteric Cultivation", value: int(entry.value)} : {label: "Unknown", value: 0};
  }
  return CULTIVATIONS_21[skill] ? {label: CULTIVATIONS_21[skill].label, value: int(system.skills?.[skill])} : {label: "Unknown", value: 0};
}

/** Finds a skill selector by key or (for Magick data) by a written Cultivation name. */
export function resolveSkill(system, written) {
  const text = String(written ?? "").trim();
  if (!text) return "";
  if (CULTIVATIONS_21[text] || text.startsWith("eso:")) return text;
  const norm = value => value.toLowerCase().replace(/[^a-z]/g, "");
  const basic = Object.entries(CULTIVATIONS_21).find(([, value]) => norm(value.label) === norm(text));
  if (basic) return basic[0];
  const names = new Set(sectCultivationNames21(text).map(norm));
  const index = (system.esoteric ?? []).findIndex(entry => names.has(norm(entry.name ?? "")));
  return index >= 0 ? `eso:${index}` : "";
}

const coreOptions = selected => Object.entries(CORES).map(([key, core]) => `<option value="${key}" ${key === selected ? "selected" : ""}>${core.label} (${core.abbr})</option>`).join("");
function skillOptions(system, selected) {
  const basic = Object.entries(CULTIVATIONS_21).map(([key, value]) => `<option value="${key}" ${key === selected ? "selected" : ""}>${value.label} (${int(system.skills?.[key])})</option>`).join("");
  const eso = (system.esoteric ?? []).map((entry, index) => `<option value="eso:${index}" ${`eso:${index}` === selected ? "selected" : ""}>${escapeHTML(entry.name || "Esoteric")} (${int(entry.value)})</option>`).join("");
  return `<option value="" ${selected ? "" : "selected"}>— Core only —</option><optgroup label="Cultivations">${basic}</optgroup>${eso ? `<optgroup label="Esoteric Cultivations">${eso}</optgroup>` : ""}`;
}

export function disabledParts(actor) {
  const derived = actor.system.r21?.parts ?? {};
  return PART_KEYS.filter(key => derived[key]?.disabled);
}

function blockedByState(actor) {
  if (actor.system.conditions21?.stunned) throw new Error("Stunned: no Acts or voluntary movement until the 3 Ticks are over (2.2 p.238). You can still defend, with halved dice.");
}

function stateFor(actor, core, {ktb = false, skill = "", social = false, kind = ""} = {}) {
  return stateModifiers(actor.system, {core, ktb, skill, social, kind, disabledTorso: !!actor.system.r21?.parts?.torso?.disabled, encumbrance: actor.system.r21?.movement?.encumbrance,
    assets: allAssets21(actor.system, actor.items?.contents ?? [])});
}

async function evaluate(pool) {
  if (pool > 1000) throw new Error("Please use a pool of 1,000 dice or fewer.");
  const formula = checkFormula21(pool);
  const roll = await new foundry.dice.Roll(formula).evaluate();
  return {roll, formula, results: activeResults(roll)};
}

const diceHTML = results => `<div class="r21-dice">${results.toSorted((a, b) => b - a).map(value => `<span class="r21-die r21-die-${value === 6 ? "solid" : value >= 4 ? "quick" : "whiff"}">${value}</span>`).join("")}</div>`;
/** KILL THE BUDDHA dice coloured by Opening rank: 1–3 Whiff, 4–5 Quick, 6 Solid (Perfects come only from fusing two Solids). */
const openingDiceHTML = results => `<div class="r21-dice">${results.toSorted((a, b) => b - a).map(value => `<span class="r21-die r21-die-${openingRank(value)}" title="${openingRank(value)[0].toUpperCase()}${openingRank(value).slice(1)}">${value}</span>`).join("")}</div>`;
/** Target rows with chat actions; buttons are wired by chat21.mjs. */
export function targetsHTML(targets, {respond = true, spend = false} = {}) {
  if (!targets?.length) return "";
  return `<div class="r21-targets"><h4>Targets</h4><ul>${targets.map((target, index) => `<li><span class="r21-target-name">${escapeHTML(target.name)}${target.label ? ` · ${escapeHTML(target.label)}` : ""}${target.warning ? ` <strong class="r21-warning">${escapeHTML(target.warning)}</strong>` : ""}</span><span class="r21-target-actions">${respond ? `<button type="button" data-r21-action="respond" data-target="${index}">Respond: KILL THE BUDDHA</button>` : ""}${spend ? `<button type="button" data-r21-action="spend" data-target="${index}">Land the hit</button>` : ""}<button type="button" data-r21-action="damage" data-target="${index}">Apply damage</button></span></li>`).join("")}</ul><p class="hint">A GM or the target's owner uses these buttons.</p></div>`;
}
const partsHTML = parts => parts.length ? `<ul class="r21-mods">${parts.map(part => `<li>${escapeHTML(part.label)}: ${signed(part.value)}</li>`).join("")}</ul>` : "";

/** Defender rows for the Strikes engine: each defender Blocks or Dodges. Wired by chat21.mjs. */
function strikesTargetsHTML(targets) {
  if (!targets?.length) return `<p class="hint">Target tokens (T) first so the defender can Block or Dodge from this card.</p>`;
  return `<div class="r21-targets"><h4>Defenders</h4><ul>${targets.map((target, index) => `<li><span class="r21-target-name">${escapeHTML(target.name)}${target.label ? ` · ${escapeHTML(target.label)}` : ""}${target.warning ? ` <strong class="r21-warning">${escapeHTML(target.warning)}</strong>` : ""}</span><span class="r21-target-actions"><button type="button" data-r21-action="block" data-target="${index}">Block (your Weapon Check)</button><button type="button" data-r21-action="dodge" data-target="${index}">Dodge (Motorics + Thews And Sinews)</button></span></li>`).join("")}</ul><p class="hint">A GM or the defender's owner rolls the defense.</p></div>`;
}

/** Strikes engine: a defender Blocks (Physique + Beast Shrine) or Dodges (Motorics + Thews And Sinews). Their Strikes
 *  cancel the attacker's; any leftover land and are posted with an Apply-damage button on the defender. */
export async function resolveDefenseStrikes21(data, kind, defender, defenderToken) {
  // A Stunned defender still defends, with halved dice (2.2 p.238).
  const system = defender.system;
  const block = kind === "block";
  if (block && data.unblockable) throw new Error("This attack is UNBLOCKABLE: Dodge instead.");
  if (!block && data.undodgeable) throw new Error("This attack is UNDODGEABLE: Block instead.");
  // 2.2 p.231 (revised): a ranged attack from outside melee reach is defended with DODGE; BLOCK only in melee, Point-Blank or by something special.
  if (block && !data.undodgeable) {
    const heldNow = (defender.items?.contents ?? []).filter(item => item.type === "weapon" && item.system.equipped);
    const reachNow = weaponProfile21((heldNow.find(item => !weaponProfile21(item.system).ranged) ?? heldNow[0] ?? null)?.system ?? null, {cores: system.cores}).range;
    if (blockNeedsSpecial22({ranged: !!data.ranged, distance: data.distance, reach: reachNow}) && !await DialogV2().confirm({classes: ["swords-fit-dialog"], window: {title: `Block a shot from ${data.distance} m?`},
      content: `<p>This is a ranged attack from ${escapeHTML(String(data.distance))} m. Outside melee reach it is defended with <strong>Dodge</strong>; Block only in melee, at Point-Blank (2 m), or with a Yantra or item that says so (2.2 p.231).</p><p>Block anyway?</p>`, rejectClose: false})) return null;
  }
  // 2.1 book p.117: Block is the defender's own WEAPON CHECK; Dodge is Motorics + Thews And Sinews.
  const held = (defender.items?.contents ?? []).filter(item => item.type === "weapon" && item.system.equipped);
  const defWeapon = held.find(item => !weaponProfile21(item.system).ranged) ?? held[0] ?? null;
  // A Sword Blocks with Physique or Motorics (2.2 p.326) and a weapon with an Affinity may use that Core (p.329); the damage of a
  // winning Block follows the Core rolled. When those Cores differ the defender picks, the highest first.
  const blockCores = weaponCores21(defWeapon?.system ?? null);
  let blockCore = bestWeaponCore21(defWeapon?.system ?? null, system.cores);
  if (block && new Set(blockCores.map(key => int(system.cores?.[key]))).size > 1) {
    const rows = blockCores.map(key => ({key, value: int(system.cores?.[key]), damage: weaponProfile21(defWeapon?.system ?? null, {cores: system.cores, core: key}).damage}));
    const picked = await DialogV2().prompt({classes: ["swords-fit-dialog"], window: {title: `Block · ${defWeapon?.name ?? "Empty Hand"}`},
      content: `<label>Block with<select name="core">${rows.map(row => `<option value="${row.key}" ${row.key === blockCore ? "selected" : ""}>${CORES[row.key].label} ${row.value} — ${row.damage} damage if you win</option>`).join("")}</select></label>
        <p class="hint">This weapon is rolled with ${rows.map(row => CORES[row.key].label).join(" or ")}; its damage uses the Core rolled.</p>`,
      ok: {label: "Block", callback: (event, button) => button.form.elements.core.value}, rejectClose: false});
    if (!picked) return null;
    if (blockCores.includes(picked)) blockCore = picked;
  }
  const defProfile = weaponProfile21(defWeapon?.system ?? null, {cores: system.cores, core: block ? blockCore : null});
  const core = block ? blockCore : "mot", skill = block ? defProfile.skill : "thewsSinews";
  const label = block ? `Block · ${defWeapon?.name ?? "Empty Hand"}` : "Dodge";
  const rating = skillRating(system, skill), state = stateFor(defender, core, {ktb: true});
  const weaponBonus = block ? int(defProfile.bonus) : 0;
  const pool = int(system.cores?.[core]) + rating.value + weaponBonus + state.total + int(system.checkBonus) + int(system.defenseBonus);
  // The target of an Ambush (p.124) and anyone attacked while Casting Magick (p.119) rolls a halved pool, rounded down.
  const casting = castingState22(system).active, stunned = !!system.conditions21?.stunned, halved = !!data.ambush || casting || stunned;
  const rolled = halved ? halvedPool21(pool) : pool;
  const {roll, formula, results} = await evaluate(rolled);
  const defStrikes = results.filter(value => value >= 4).length, attackerStrikes = Math.max(0, int(data.strikes));
  // Whoever wins the Conflict Check deals weapon damage, even the Defender; a Tie deals none.
  const margin = attackerStrikes - defStrikes, net = Math.abs(margin), defenderWins = margin < 0;
  const defenderTarget = {name: defender.name, tokenUuid: defenderToken?.document?.uuid ?? defenderToken?.uuid ?? "", actorUuid: defender.uuid ?? ""};
  const attackerTarget = {name: data.attackerName || "the attacker", tokenUuid: data.attackerToken ?? "", actorUuid: data.attacker ?? ""};
  const loser = defenderWins ? attackerTarget : defenderTarget;
  const damage = defenderWins ? defProfile.damage : int(data.damage), damageText = defenderWins ? defProfile.damageText : data.damageText;
  const dealt = ktbDamage22(damage, net), aimedAt = PARTS[data.part] ? data.part : "";
  const single = defenderWins ? (defProfile.ranged && !defProfile.auto) : !!data.singleEffect;
  // Rules 2.2 p.232: an Off-Balanced winner of the defense deals no counter-damage. A defender whose weapon cannot reach the
  // shooter deals none either: the first 2.2 printing said so, the revision dropped the line, and it is kept as the reading.
  const hasDistance = data.distance !== "" && data.distance !== null && data.distance !== undefined && Number.isFinite(Number(data.distance)), distance = Number(data.distance);
  const outOfReach = !!data.ranged && hasDistance && distance > Math.max(0, Number(defProfile.range) || 0);
  const noCounter = defenderWins ? (system.conditions21?.offBalanced && !system.conditions21?.samadhi ? `${defender.name} is Off-Balanced and cannot deal counter-damage (2.2 p.232).`
    : outOfReach ? `The shot came from ${distance} m, outside ${defender.name}'s reach (${defProfile.range} m): the defense evades it and deals no damage.` : "") : "";
  const lands = defenderWins ? "a Random Part" : aimedAt ? `the ${PARTS[aimedAt].label}, the Part aimed at` : "a Random Part (none was named)";
  const verdict = margin === 0
    ? `<p class="r21-result"><strong>Tie.</strong> ${defStrikes} Strike${defStrikes === 1 ? "" : "s"} cancel all ${attackerStrikes} — no damage. The attacker may Flurry.</p>`
    : `<p class="r21-result ${defenderWins ? "success" : "failure"}"><strong>${escapeHTML(defenderWins ? defender.name : attackerTarget.name)} wins by ${net} Strike${net === 1 ? "" : "s"}</strong> — attacker ${attackerStrikes} vs ${escapeHTML(label)} ${defStrikes}.${defenderWins && !noCounter ? " The Defender deals the damage." : ""}</p>
       ${noCounter ? `<p><strong>No counter-damage.</strong> ${escapeHTML(noCounter)}</p>`
         : `<p><strong>${dealt} damage</strong> (${escapeHTML(damageText)}: ${damage}${net > 1 ? ` + ${net - 1} for the Net Strikes after the first` : ""}) to ${escapeHTML(lands)}. Choose the damage type when you apply it (2.2 pp.231–232).</p>${defenderWins && data.ranged && !hasDistance ? `<p class="hint">Ranged attack with no distance on the card: if the shooter is outside ${escapeHTML(defender.name)}'s reach, this defense only evades.</p>` : ""}`}`;
  // Cover (p.122): each instance of ranged damage has a 2-in-6 (Light) or 4-in-6 (Heavy) chance of hitting the cover instead.
  let coverHTML = "";
  if (!defenderWins && net > 0 && data.ranged && COVER_21[data.cover]) {
    const spec = COVER_21[data.cover], count = 1;
    const faces = activeResults(await new foundry.dice.Roll(`${count}d6`).evaluate()), hits = coverHits21(faces, data.cover);
    coverHTML = `<p><strong>${spec.label}</strong> (${spec.chance}-in-6 per instance of ranged damage): ${faces.map((value, index) => `<span class="r21-die r21-die-${hits[index] ? "whiff" : "quick"}">${value}</span> ${hits[index] ? "hits the cover" : "gets through"}`).join(" · ")}. ${spec.parts} Body Part${spec.parts === 1 ? "" : "s"} cannot be hit, following the fiction.</p>`;
  }
  // FLURRY (2.2 p.231): the Winner — or the Attacker on a Tie — may KILL THE BUDDHA again next Tick: 1 Opener and up to
  // 2 Continuations. Each continuation adds 1 to the RECOVERY afterwards. A winning Defender starts their own count.
  const speed = defenderWins ? (int(system.r21?.ticks?.recovery) || ticksSpeed21(system.cores?.wit, system.cores?.mnd, defProfile.spd)) : Math.max(0, int(data.attackerSpeed));
  const mot = defenderWins ? Math.max(0, int(system.cores?.mot)) : Math.max(0, int(data.attackerMot));
  const flurry = defenderWins ? 0 : Math.max(0, int(data.flurry));
  const canFlurry = flurry < FLURRY_CONTINUATIONS_22;
  const readyDelay = flurryReadyDelay21(speed, flurry);
  const presser = defenderWins ? defender.name : attackerTarget.name;
  const flurryHTML = `<p class="hint">Flurry (${escapeHTML(presser)}): ${flurry} of ${FLURRY_CONTINUATIONS_22} continuations used. Stop now and the next READY lands <strong>${readyDelay}</strong> Tick${readyDelay === 1 ? "" : "s"} after the Tick acted on (Recovery ${speed} + ${flurry})${flurry ? ", Off-Balanced until then" : ""}.${canFlurry ? " On a continuation you may move up to Basic Move and swap weapons." : " No continuation left."}</p>${canFlurry ? `<p><button type="button" data-r21-action="flurry" data-target="0">Flurry — ${escapeHTML(presser)} KILLS THE BUDDHA again</button></p>` : ""}`;
  // Samadhi (2.2 pp.205, 231): 4+ Net Strikes is Flow for 10 Ticks; winning the 3rd KILL THE BUDDHA of a Flurry is Samadhi for that Tick.
  let samadhiHTML = "";
  if (margin !== 0) {
    const winnerName = defenderWins ? defender.name : attackerTarget.name;
    if (flowFromNet22(net)) {
      let set = "";
      try {
        const winnerActor = defenderWins ? defender : ((await globalThis.fromUuid?.(data.attackerToken))?.actor ?? await globalThis.fromUuid?.(data.attacker));
        if (winnerActor?.isOwner && !winnerActor.system?.conditions21?.samadhi) { await winnerActor.update({"system.conditions21.samadhi": true}); set = " The condition is now on their sheet; clear it when the Ticks are up."; }
      } catch { /* the note below still tells the table */ }
      samadhiHTML = `<p><strong>Samadhi (Flow).</strong> ${net} Net Strikes: ${escapeHTML(winnerName)} enters Samadhi for ${SAMADHI_TICKS_22} Ticks (2.2 p.205).${set}</p>`;
    } else if (!defenderWins && flurry >= FLURRY_CONTINUATIONS_22) samadhiHTML = `<p><strong>3-Hit Finisher.</strong> ${escapeHTML(winnerName)} won the 3rd KILL THE BUDDHA of the Flurry: Samadhi for this Tick, and a Yantra's Samadhi effect may be invoked on this blow (2.2 p.231).</p>`;
  }
  const html = `<h3>${escapeHTML(label)} · ${escapeHTML(defender.name)}</h3>
    <p>Pool ${pool}: ${CORES[core].abbr} ${int(system.cores?.[core])} + ${escapeHTML(rating.label)} ${rating.value}${weaponBonus ? ` ${signed(weaponBonus)} weapon` : ""}${halved ? ` — <strong>halved to ${rolled}</strong> (${data.ambush ? "Ambushed" : casting ? "attacked while Casting Magick" : "Stunned"})` : ""}. ${formula}</p>${partsHTML(state.parts)}${diceHTML(results)}${verdict}${coverHTML}${margin === 0 || noCounter ? "" : targetsHTML([loser], {respond: false, spend: true})}${samadhiHTML}${flurryHTML}`;
  const winner = defenderWins
    ? {attacker: defender.uuid ?? "", attackerToken: defenderTarget.tokenUuid, attackerName: defender.name, defenderToken: data.attackerToken ?? "", weaponId: defWeapon?.id ?? "",
       weapon: defWeapon?.name ?? "Empty Hand", crushing: defProfile.crushing, piercing: defProfile.piercing, visceral: defProfile.visceral, part: "", defenderWon: true, randomParts: [], randomKeys: []}
    : {attacker: data.attacker, attackerToken: data.attackerToken, attackerName: data.attackerName ?? "", defenderToken: defenderTarget.tokenUuid, weaponId: data.weaponId ?? "",
       weapon: data.weapon, crushing: data.crushing, piercing: data.piercing, visceral: !!data.visceral, part: data.part, randomParts: data.randomParts, randomKeys: data.randomKeys};
  const flags = {[SYSTEM]: {ktbStrikes: {strikes: noCounter ? 0 : net, damage, damageText, single, targets: [loser], ...winner, flurry, attackerSpeed: speed, attackerMot: mot}}};
  return post(defender, roll, html, flags);
}

/** Target rows for a Find-an-Opening maneuver: each target Resists with the maneuver's opposed pool. */
function maneuverTargetsHTML(targets, resistLabel) {
  if (!targets?.length) return `<p class="hint">Target tokens (T) first so the target can Resist from this card.</p>`;
  return `<div class="r21-targets"><h4>Targets</h4><ul>${targets.map((target, index) => `<li><span class="r21-target-name">${escapeHTML(target.name)}${target.label ? ` · ${escapeHTML(target.label)}` : ""}</span><span class="r21-target-actions"><button type="button" data-r21-action="resist" data-target="${index}">Resist (${escapeHTML(resistLabel)})</button></span></li>`).join("")}</ul><p class="hint">A GM or the target's owner Resists.</p></div>`;
}

const maneuverResistLabel = spec => `${CORES[spec.defCore].abbr} + ${escapeHTML(CULTIVATIONS_21[spec.defSkill]?.label ?? spec.defSkill)}`;

/** KTB 2.1 "Finding an Opening": the 7 example maneuvers. A contested Check; the target Resists from the card. */
export async function findOpening21(actor, {maneuver: chosenManeuver = "", weaponId = "", targets: chosenTargets, source: chosenSource} = {}) {
  blockedByState(actor);
  const system = actor.system;
  const weapons = (actor.items?.contents ?? []).filter(item => item.type === "weapon" && item.system.equipped);
  const source = chosenSource ?? actingToken(actor);
  const aimed = collectTargets(actor, {source, tokens: chosenTargets});
  const aimedHTML = aimed.length ? `<p class="hint">Targets: ${aimed.map(t => escapeHTML(t.name)).join(", ")}.</p>` : `<p class="hint">No targets. Target tokens (T) first so they can Resist from the chat card.</p>`;
  const maneuverOptions = MANEUVER_KEYS.map(key => `<option value="${key}" ${key === chosenManeuver ? "selected" : ""}>${escapeHTML(MANEUVERS_21[key].label)}</option>`).join("");
  const weaponOptions = `<option value="">Empty Hand</option>${weapons.map(w => `<option value="${w.id}" ${w.id === weaponId ? "selected" : ""}>${escapeHTML(w.name)}</option>`).join("")}`;
  const input = await DialogV2().prompt({
    classes: ["swords-attack-dialog"], window: {title: "Find an Opening"},
    content: `<label>Maneuver<select name="maneuver">${maneuverOptions}</select></label>
      <label>Weapon (Onslaught / Volley)<select name="weaponId">${weaponOptions}</select></label>
      <label>Bonus / penalty dice<input name="adjustment" type="number" step="1" value="0"></label>
      <label>Volley: extra Ammo dice ([AUTO], 0–3)<input name="autoAmmo" type="number" min="0" max="3" step="1" value="0"></label>
      <label>Control: Part to seize<select name="seize"><option value="limb">A Limb (-1d)</option><option value="torso">The Torso (+0d; needs a win by 2)</option><option value="head">The Head (-3d; needs a win by 3)</option></select></label>
      <label class="attack-option"><input type="checkbox" name="face"> Feint with FAC instead of WIT</label>
      ${aimedHTML}<p class="hint">A contested Check — the target Resists from the chat card. Onslaught and Volley roll the WEAPON pool; the others use the maneuver's listed Core + Cultivation.</p>`,
    ok: {label: "Roll", callback: (event, button) => {
      const f = button.form.elements;
      return {maneuver: f.maneuver.value, weaponId: f.weaponId.value, adjustment: Number(f.adjustment.value), autoAmmo: Number(f.autoAmmo.value), seize: f.seize?.value ?? "limb", face: !!f.face?.checked};
    }}, rejectClose: false
  });
  if (!input) return null;
  const spec = MANEUVERS_21[input.maneuver];
  if (!spec) throw new Error("Choose a maneuver.");
  if (!Number.isSafeInteger(input.adjustment)) throw new Error("Adjustments must be whole numbers.");

  let atkCore, atkSkill, atkLabel, weapon = null, ammoShots = 0;
  const mods = [];
  if (spec.weapon) {
    weapon = input.weaponId ? actor.items.get(input.weaponId) : null;
    if (input.weaponId && (weapon?.type !== "weapon" || !weapon.system.equipped)) throw new Error("Equip this weapon before the maneuver.");
    const profile = weaponProfile21(weapon?.system ?? null, {cores: system.cores});
    if (spec.range === "melee" && profile.ranged) throw new Error(`${spec.label} is a melee maneuver; ${profile.label} is a ranged weapon.`);
    if (spec.range === "ranged" && !profile.ranged) throw new Error(`${spec.label} is a ranged maneuver; equip a ranged weapon.`);
    // The WEAPON pool: a Sword (Physique or Motorics) or a weapon with an Affinity rolls its highest Core.
    atkCore = bestWeaponCore21(weapon?.system ?? null, system.cores); atkSkill = profile.skill; atkLabel = `${escapeHTML(weapon?.name ?? "Empty Hand")} · ${profile.label}${profile.coreChoices.length > 1 ? ` · ${CORES[atkCore].abbr}` : ""}`;
    if (profile.bonus) mods.push({label: "Weapon modifiers", value: profile.bonus});
    if (spec.auto) { const n = Math.max(0, Math.min(3, int(input.autoAmmo))); if (n) mods.push({label: `[AUTO] extra Ammo (${n})`, value: n}); ammoShots = n; }
  } else {
    atkCore = spec.altCore && input.face ? spec.altCore : spec.atkCore; atkSkill = spec.atkSkill;
    // 2.2 p.230 (revised): the Control Check is -1d against a Limb and -3d against the Head.
    if (spec.aimed) { const dice = aimDice22(input.seize === "head" ? "head" : input.seize === "torso" ? "torso" : "rarm"); if (dice) mods.push({label: `Seizing ${input.seize === "head" ? "the Head" : "a Limb"}`, value: dice}); }
    // Rules 2.2 p.256 Iron Sinew (Grilled Milkfish): 1-in-6 chance of +1d on a Control Combat Maneuver.
    if (input.maneuver === "control" && system.r21?.meal?.buffs?.includes("milkfish")) {
      const d6 = await new foundry.dice.Roll("1d6").evaluate(), face = activeResults(d6)[0];
      mods.push({label: `Iron Sinew (Milkfish): d6 = ${face}${face === 6 ? "" : ", no bonus"}`, value: face === 6 ? 1 : 0});
    }
    // Rules 2.2 p.257 Slick Grip (Oysters): foes suffer -1d establishing Control over your Limbs or Weapons (a Limb Control, or a Disarm).
    if ((input.maneuver === "control" && input.seize === "limb") || input.maneuver === "disarm") {
      const slick = aimed.map(target => { try { return foundry.utils.fromUuidSync(target.actorUuid); } catch { return null; } }).filter(target => target?.system?.r21?.meal?.buffs?.includes("oysters"));
      if (slick.length) mods.push({label: `Slick Grip (${slick.map(target => target.name).join(", ")})`, value: -1});
    }
    atkLabel = spec.emptyHand ? "Empty Hand" : `${CORES[atkCore].abbr} + ${escapeHTML(CULTIVATIONS_21[atkSkill]?.label ?? atkSkill)}`;
  }
  const state = stateFor(actor, atkCore);
  if (input.adjustment) mods.push({label: "Adjustment", value: input.adjustment});
  if (state.ignorePenalties) mods.splice(0, mods.length, ...withoutPenalties(mods, true));
  const rating = skillRating(system, atkSkill), coreValue = int(system.cores?.[atkCore]);
  const pool = coreValue + rating.value + mods.reduce((sum, mod) => sum + mod.value, 0) + state.total + int(system.checkBonus) + int(system.attackBonus);

  const perform = async () => {
    const {roll, formula, results} = await evaluate(pool);
    const strikes = results.filter(value => value >= 4).length;
    const targets = aimed.map(target => ({name: target.name, tokenUuid: target.tokenUuid, actorUuid: target.actorUuid, label: target.label}));
    const html = `<h3>Find an Opening · ${escapeHTML(spec.label)}</h3>
      <p class="r21-result"><strong>${strikes} Strike${strikes === 1 ? "" : "s"}</strong> · ${atkLabel}.</p>
      ${diceHTML(results)}
      <p>Pool ${pool}: ${CORES[atkCore].abbr} ${coreValue} + ${escapeHTML(rating.label)} ${rating.value}. ${formula}</p>${partsHTML([...mods.filter(mod => mod.value || /Iron Sinew/.test(mod.label)), ...state.parts])}
      <p class="hint">${escapeHTML(spec.text)}</p>
      ${spec.needsControl ? `<p class="hint">Requires a Part already Controlled (seize one with Control first).</p>` : ""}
      ${maneuverTargetsHTML(targets, maneuverResistLabel(spec))}`;
    return post(actor, roll, html, {[SYSTEM]: {ktbManeuver21: {maneuver: input.maneuver, strikes, targets,
      attacker: actor.uuid ?? "", attackerToken: source?.document?.uuid ?? "", physique: int(system.cores?.phy)}}});
  };
  if (weapon && spec.weapon && spec.ammo) return useWeapon(actor, weapon.id, () => perform(), "", Math.max(1, int(spec.ammo) + ammoShots));
  return perform();
}

/** The target Resists a Find-an-Opening maneuver: roll the opposed pool, resolve, and apply conditions. */
export async function resolveManeuver21(data, defender, defenderToken) {
  const spec = MANEUVERS_21[data.maneuver];
  if (!spec) throw new Error("Unknown maneuver.");
  const system = defender.system;
  const rating = skillRating(system, spec.defSkill), state = stateFor(defender, spec.defCore);
  const pool = int(system.cores?.[spec.defCore]) + rating.value + state.total + int(system.checkBonus) + int(system.defenseBonus);
  const {roll, formula, results} = await evaluate(pool);
  const defStrikes = results.filter(value => value >= 4).length, atkStrikes = Math.max(0, int(data.strikes));
  const outcome = maneuverOutcome21(data.maneuver, atkStrikes, defStrikes, {physique: int(data.physique)});
  const landed = outcome.applyToDefender === "control" || outcome.margin > 0;
  let note = "";
  if (spec.needsControl && !system.conditions21?.control) note += `<p class="hint">${escapeHTML(defender.name)} has no Controlled Part — this maneuver needs one first.</p>`;
  if (outcome.applyToDefender && defender.isOwner) {
    try { await defender.update({[`system.conditions21.${outcome.applyToDefender}`]: true}); }
    catch (error) { note += `<p class="hint">Could not set the condition automatically: ${escapeHTML(error.message)}</p>`; }
  }
  const resultClass = outcome.margin > 0 ? "failure" : outcome.margin < 0 ? "success" : "";
  const html = `<h3>Resist · ${escapeHTML(spec.label)} · ${escapeHTML(defender.name)}</h3>
    <p>Pool ${pool}: ${CORES[spec.defCore].abbr} ${int(system.cores?.[spec.defCore])} + ${escapeHTML(rating.label)} ${rating.value}. ${formula}</p>${diceHTML(results)}
    <p class="r21-result ${resultClass}"><strong>${atkStrikes} attacker vs ${defStrikes} defender</strong> — ${escapeHTML(outcome.summary)}</p>${note}`;
  // Starter (2.2 p.231): winning any Combat Maneuver counts as the Opener of a Flurry, so the winner may KILL THE BUDDHA
  // on the very next Tick (or Disarm / Throw after a Control) without going into Recovery.
  if (outcome.margin > 0 && data.attacker) {
    const defenderTarget = {name: defender.name, tokenUuid: defenderToken?.document?.uuid ?? defenderToken?.uuid ?? "", actorUuid: defender.uuid ?? ""};
    const starter = `<p class="hint">Starter: this win counts as a Flurry Opener.${landed && outcome.applyToDefender === "control" ? " With Control established, a Disarm or Throw may follow instead." : ""}</p><p><button type="button" data-r21-action="flurry" data-target="0">Flurry — chain into a KILL THE BUDDHA next Tick</button></p>`;
    return post(defender, roll, html + starter, {[SYSTEM]: {ktbStrikes: {strikes: 0, targets: [defenderTarget], attacker: data.attacker, attackerToken: data.attackerToken ?? "", defenderToken: defenderTarget.tokenUuid, weaponId: data.weaponId ?? "", flurry: 0}}});
  }
  return post(defender, roll, html, {});
}

async function post(actor, roll, html, flags = {}) {
  return roll.toMessage({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), flavor: `<section class="r21-chat">${html}</section>`, flags},
    {messageMode: game.settings.get("core", "messageMode")});
}

/** p.5: Core + Cultivation against Demand. */
export async function rollCheck21(actor, {core = "phy", skill = ""} = {}) {
  blockedByState(actor);
  const system = actor.system, fullBelly = int(system.r21?.meal?.buffs?.includes("coconutRice") ? system.r21.meal.fullBelly : 0);
  const input = await DialogV2().prompt({classes: ["swords-fit-dialog"], 
    window: {title: "Check · Core + Cultivation"},
    content: `<label>Core<select name="core">${coreOptions(core)}</select></label>
      <label>Cultivation<select name="skill">${skillOptions(system, skill)}</select></label>
      <label>Demand<input name="demand" type="number" min="1" step="1" value="2"></label>
      <label>Bonus / penalty dice<input name="adjustment" type="number" step="1" value="0"></label>
      <label><input type="checkbox" name="fact"> Applying an established Fact (+4, 2.2 p.272)</label>
      <label data-tooltip="Hygiene (2.2 p.260) takes dice off Social Checks: ${escapeHTML(system.r21?.hygiene?.label ?? "Clean")} ${int(system.r21?.hygiene?.dice) || 0}."><input type="checkbox" name="social" ${core === "voc" ? "checked" : ""}> Social Check (Hygiene applies)</label>
      ${fullBelly ? `<label><input type="checkbox" name="fullBelly" checked> Full Belly (Coconut Rice): +1 on a Physique Check (${fullBelly} left, 2.2 p.256)</label>` : ""}
      <p class="hint">Demand 1 is routine; 6+ is nigh impossible (2.2 p.23).</p>`,
    ok: {label: "Roll", callback: (event, button) => {
      const f = button.form.elements;
      return {core: f.core.value, skill: f.skill.value, demand: Number(f.demand.value), adjustment: Number(f.adjustment.value), fact: f.fact.checked, social: !!f.social?.checked, fullBelly: !!f.fullBelly?.checked};
    }}, rejectClose: false
  });
  if (!input) return null;
  if (!CORES[input.core] || !Number.isSafeInteger(input.demand) || input.demand < 1 || !Number.isSafeInteger(input.adjustment)) throw new Error("Choose a Core, a positive Demand and whole-number adjustments.");
  const rating = skillRating(system, input.skill), state = stateFor(actor, input.core, {skill: input.skill, social: input.social});
  const coreValue = int(system.cores?.[input.core]);
  const adjustment = state.ignorePenalties ? Math.max(0, input.adjustment) : input.adjustment;
  // Rules 2.2 p.256 Full Belly: +1 to up to three Physique Checks (read as +1 die).
  const belly = input.fullBelly && fullBelly > 0 && input.core === "phy";
  if (belly) { state.parts.push({label: `Full Belly (Coconut Rice, ${fullBelly - 1} left)`, value: 1}); state.total += 1; if (actor.isOwner) await actor.update({"system.meal22.fullBelly": fullBelly - 1}); }
  const pool = coreValue + rating.value + state.total + adjustment + (input.fact ? 4 : 0) + int(system.checkBonus);
  const {roll, formula, results} = await evaluate(pool);
  const strikes = results.filter(value => value >= 4).length, success = strikes >= input.demand;
  const extra = Math.max(0, strikes - input.demand);
  const flow = entersFlow(strikes, input.demand) && !system.conditions21?.samadhi;
  if (flow && actor.isOwner) await actor.update({"system.conditions21.samadhi": true});
  // Rules 2.2 p.260: Fatigue bringing the pool to 0 or lower costs 1 Morale and 1 damage to the Head.
  const fatigueCounted = -(state.parts.find(part => part.fatigue)?.value ?? 0), collapse = fatigueCollapse22(pool, fatigueCounted);
  const html = `<h3>${CORES[input.core].label} + ${escapeHTML(rating.label)}</h3>
    <p class="r21-result ${success ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${input.demand} — ${success ? "Success" : "Failure"}${success && extra ? ` (${extra} excess)` : ""}</p>
    ${diceHTML(results)}
    <p>Pool ${pool}: ${CORES[input.core].abbr} ${coreValue} + ${escapeHTML(rating.label)} ${rating.value}${input.fact ? " + Fact 4" : ""}${adjustment ? ` ${signed(adjustment)} adjustment` : ""}${adjustment !== input.adjustment ? " (penalty ignored in Samadhi)" : ""}. ${pool <= 0 ? `Fallback: ${formula}, only the kept die counts.` : formula}</p>${partsHTML(state.parts)}
    ${flow ? `<p class="r21-result success"><strong>Flow:</strong> Strikes reached the Demand + 3. ${escapeHTML(actor.name ?? "The Wanderer")} enters Samadhi for ${SAMADHI_TICKS_22} Ticks (+2 dice; Bleeding, Winded, Fatigue and Off-Balanced ignored). Clear Samadhi under Conditions when it ends (2.2 p.205).</p>` : ""}`;
  const message = await post(actor, roll, html + (collapse ? `<p class="r21-warning"><strong>Fatigue collapse:</strong> Fatigue brought the pool to 0 (2.2 p.260): −1 Morale and 1 damage to the Head.</p>` : ""), {[SYSTEM]: {check21: {core: input.core, skill: input.skill, strikes, demand: input.demand, success, flow, collapse}}});
  if (collapse && actor.isOwner) await fatigueCollapseEffects22(actor);
  return message;
}

function freeHandsForMagick(actor) {
  const held = (actor.items?.contents ?? []).filter(item => occupiedSlots(item).some(slot => ["left", "right"].includes(slot)));
  const occupied = new Set(held.flatMap(occupiedSlots));
  const free = ["left", "right"].filter(slot => !occupied.has(slot)).length;
  const focus = held.some(item => item.type === "weapon" && (item.system.r21?.mods?.focus || item.system.properties?.focus));
  if (free >= 2 || (free === 1 && focus)) return;
  throw new Error("Casting needs two free hands, or one hand holding a Focus (2.2 p.281).");
}

const chat = (actor, html, flags = {}) => foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), content: `<section class="r21-chat">${html}</section>`, flags});
const flameWords = cost => [cost.burn ? `burn ${cost.burn} ✹` : "", cost.install ? `install ${cost.install} ❂` : ""].filter(Boolean).join(" · ") || "no Flame";
const castCheckWords = profile => profile.opposed ? `Opposed: against the target's ${escapeHTML(profile.versus)}` : `Unopposed: DEMAND ${profile.demand} (${profile.demand} Mudra${profile.demand === 1 ? "" : "s"})${profile.conditional ? `; against ${escapeHTML(profile.versus)} when a target resists` : ""}`;

/** Rules 2.2 p.281: drops a Magick being cast "immediately without spending Flame". Safe to call when nothing is being cast. */
export async function breakCasting22(actor, reason = "choice") {
  const state = castingState22(actor?.system);
  if (!state.active) return null;
  const magick = actor.items?.get?.(state.itemId);
  await actor.update({"system.casting": {itemId: "", charges: 0, castTick: 0, startTick: 0}});
  try { await castBreak22(actor); } catch { /* the tracker is optional */ }
  return chat(actor, `<p><strong>${escapeHTML(actor.name)}</strong> loses ${escapeHTML(magick?.name ?? "the Magick")}: ${escapeHTML(CAST_BREAKS_22[reason] ?? CAST_BREAKS_22.choice)} breaks concentration. No Flame is spent (2.2 p.281).</p>`);
}

/**
 * Rules 2.2 p.281 Casting Magick. The first press declares the Magick: Cast Time is added to the current Tick to give the Cast Tick.
 * Pressing again on or after the Cast Tick resolves it: Flame is spent and the Casting Check rolled. Outside the Ticks tracker the
 * dialog can resolve at once.
 */
export async function castMagick21(actor, magick, {sheet = null} = {}) {
  if (magick?.type !== "magick") throw new Error("Choose a Magick.");
  const state = castingState22(actor.system);
  if (state.active && state.itemId === magick.id) return resolveCast22(actor, magick, {sheet});
  return declareCast22(actor, magick, {sheet});
}

async function declareCast22(actor, magick, {sheet = null} = {}) {
  blockedByState(actor);
  if (actor.system.conditions21?.deviation) throw new Error("Sidhi Deviation: learned Magicks cannot be cast (2.2 p.204).");
  freeHandsForMagick(actor);
  if (magick.system.equipped && int(magick.system.paidArdor) > 0) throw new Error(`${magick.name} is already Installed. Release it before casting it again.`);
  const profile = castProfile22(magick), previous = castingState22(actor.system);
  const other = previous.active ? actor.items?.get?.(previous.itemId)?.name ?? "another Magick" : "";
  const tick = castTickNow22(actor), tracked = tick !== null;
  const time = profile.ritual ? `Ritual: ${escapeHTML(profile.ritual)}` : `Cast Time ${profile.castTime} Tick${profile.castTime === 1 ? "" : "s"}${tracked ? ` → Cast Tick ${castTick22(tick, profile.castTime)}` : ""}`;
  const input = await DialogV2().prompt({classes: ["swords-fit-dialog"], 
    window: {title: `${magick.name}: Begin casting`},
    content: `<p><strong>${time}</strong> · ${flameWords(profile)} when it resolves · ${castCheckWords(profile)}.</p>
      ${profile.mantra || profile.mudra ? `<p>${profile.mantra ? `Mantra: ${escapeHTML(profile.mantra)}` : ""}${profile.mantra && profile.mudra ? " · " : ""}${profile.mudra ? `Mudra: ${escapeHTML(profile.mudra)}` : ""}</p>` : ""}
      ${other ? `<p>Beginning this drops ${escapeHTML(other)} without spending Flame.</p>` : ""}
      <label><input type="checkbox" name="now" ${tracked && !profile.ritual ? "" : "checked"}> The Cast Time has already passed: resolve it now</label>
      <p class="hint">Needs the License, two free hands (or one hand and a Focus) for Mudras, an unobstructed voice for Mantras, and time. While casting: Basic Move halved, defense dice halved in KILL THE BUDDHA. True damage, being Stunned, a Controlled Hand or being silenced drops the Magick without spending Flame (2.2 p.281).</p>`,
    ok: {label: "Begin casting", callback: (event, button) => ({now: !!button.form.elements.now?.checked})},
    rejectClose: false
  });
  if (!input) return null;
  let started = null;
  if (!input.now) { try { started = await castStart22(actor, profile.castTime); } catch (error) { globalThis.ui?.notifications?.warn(error.message); } }
  if (!await actor.update({"system.casting": {itemId: magick.id, charges: 0, castTick: started?.castTick ?? 0, startTick: started?.tick ?? 0}})) throw new Error("Casting could not be saved.");
  if (input.now) { actor.refresh?.(); return resolveCast22(actor, magick, {sheet}); }
  const when = profile.ritual ? `It resolves when the Ritual is done (${escapeHTML(profile.ritual)}).`
    : started ? `Tick ${started.tick} + Cast Time ${profile.castTime} → it resolves on <strong>Tick ${started.castTick}</strong>.`
    : `Cast Time ${profile.castTime} Tick${profile.castTime === 1 ? "" : "s"}; no Ticks tracker is running, so count them at the table.`;
  const skill = String(magick.system.r21?.skill ?? "");
  return chat(actor, `<h3>${escapeHTML(magick.name)} · Casting begins</h3>
    <p><strong>${escapeHTML(actor.name)}</strong> begins casting. ${when} ${castCheckWords(profile)}.</p>
    ${profile.mantra || profile.mudra ? `<p>${profile.mantra ? `Mantra: ${escapeHTML(profile.mantra)}` : ""}${profile.mantra && profile.mudra ? " · " : ""}${profile.mudra ? `Mudra: ${escapeHTML(profile.mudra)}` : ""}</p>` : ""}
    <p class="hint">While casting: Basic Move halved, defense dice halved in KILL THE BUDDHA. True damage, a Stun, a Controlled Hand or silence drops it with no Flame spent (2.2 p.281).</p>
    <p><button type="button" data-r21-counter="1">Countermagick</button> <span class="hint">Before the Cast Tick, from a READY Tick, a Held Action or a Flash, by someone who knows the Magick (2.2 p.282).</span></p>`,
    {[SYSTEM]: {cast22: {actor: actor.uuid ?? "", caster: actor.name, itemId: magick.id, name: magick.name, skill, castTick: started?.castTick ?? 0}}});
}

async function resolveCast22(actor, magick, {sheet = null} = {}) {
  blockedByState(actor);
  const system = actor.system, r21 = magick.system.r21 ?? {}, profile = castProfile22(magick), state = castingState22(system);
  const tick = castTickNow22(actor);
  if (!castReady22(state, tick)) throw new Error(`${magick.name} resolves on Tick ${state.castTick}; it is Tick ${tick}. Break concentration to drop it.`);
  const defaultSkill = resolveSkill(system, r21.skill);
  const input = await DialogV2().prompt({classes: ["swords-fit-dialog"], 
    window: {title: `${magick.name}: Resolve`},
    content: `<p><strong>${castCheckWords(profile)}</strong> · ${flameWords(profile)}${profile.line ? ` · printed Check: ${escapeHTML(profile.line)}` : ""}.</p>
      <label><input type="checkbox" name="opposed" ${profile.opposed ? "checked" : ""}> Opposed: a target resists${profile.versus ? ` with ${escapeHTML(profile.versus)}` : ""} <span class="hint">unticked: Unopposed, DEMAND ${profile.demand}</span></label>
      <label>Core<select name="core">${coreOptions(CORES[r21.core] ? r21.core : "spi")}</select></label>
      <label>Cultivation<select name="skill">${skillOptions(system, defaultSkill)}</select></label>
      <label>Bonus / penalty dice (gear, Magicks)<input name="adjustment" type="number" step="1" value="${int(r21.bonus)}"></label>
      <label>Countermagick against this: the countermagicker's Strikes <span class="hint">leave empty if none</span><input name="counter" type="number" min="0" step="1" value=""></label>
      <p class="hint">Opposed: Flame is spent, then the Check is rolled against the target's. Unopposed: on a failure the Magick still casts for +${PUSH_FLAME_22} Flame, or fizzles without spending Flame. Afterwards Recovery is added to this Tick (2.2 p.281).</p>`,
    ok: {label: "Resolve", callback: (event, button) => { const f = button.form.elements, counter = String(f.counter?.value ?? "").trim();
      return {core: f.core.value, skill: f.skill.value, adjustment: Number(f.adjustment.value), opposed: !!f.opposed?.checked, counter: counter === "" ? null : Number(counter)}; }},
    rejectClose: false
  });
  if (!input) return null;
  if (!CORES[input.core] || !Number.isSafeInteger(input.adjustment)) throw new Error("Choose a Core and a whole-number adjustment.");
  if (input.counter !== null && (!Number.isSafeInteger(input.counter) || input.counter < 0)) throw new Error("The countermagicker's Strikes must be a whole number of 0 or more.");
  const opposed = input.opposed, versus = profile.versus || "opposing Check";
  const rating = skillRating(system, input.skill), cleared = {itemId: "", charges: 0, castTick: 0, startTick: 0};
  const recover = async () => { try { const done = await castEnd22(actor); return done ? ` Recovery ${done.recovery} from Tick ${done.tick} → next READY <strong>Tick ${done.ready}</strong>.` : ""; } catch { return ""; } };
  const spend = async cost => {
    const source = actor.toObject().system, temp = Math.max(0, int(source.tempFlame));
    const spent = spendFlame21(source.ardor, source.scorch, {burn: cost.burn, install: cost.install, temp});
    const update = {"system.casting": cleared, "system.ardor.burnt": spent.burnt, "system.ardor.installed": spent.installed, "system.scorch": spent.scorch};
    if (temp) Object.assign(update, {"system.tempFlame": spent.temp, "system.tempInstalled": Math.max(0, int(source.tempInstalled)) + spent.tempInstall});
    if (!await actor.update(update)) throw new Error("Flame could not be saved.");
    if (cost.install) await magick.update?.({"system.paidArdor": cost.install, "system.equipped": true});
    return spent;
  };
  const afford = async cost => cost.burn + cost.install <= int(system.availableArdor) + Math.max(0, int(system.tempFlame)) || await confirmScorch21(actor, {burn: cost.burn, install: cost.install, name: magick.name});
  const spentWords = (cost, spent) => cost.burn || cost.install ? ` ${[cost.burn ? `Burnt ${cost.burn} Flame` : "", cost.install ? `Installed ${cost.install} Flame` : ""].filter(Boolean).join(", ")}${spent?.added ? ` (${spent.added} into Scorch)` : ""}.` : "";

  // Countermagick (p.282): both roll MND + Cultivation on the Cast Tick. If the countermagicker wins the Magick unravels and the Flame burns anyway.
  let counterHTML = "";
  if (input.counter !== null) {
    const mindState = stateFor(actor, "mnd"), mindPool = int(system.cores?.mnd) + rating.value + mindState.total + int(system.checkBonus);
    const duel = await evaluate(mindPool), mine = duel.results.filter(value => value >= 4).length, verdict = counterResult22(mine, input.counter, profile);
    if (verdict.unravels) {
      const cost = {burn: verdict.burn, install: 0};
      if (!await afford(cost)) return null;
      const spent = await spend(cost), after = await recover();
      const message = await post(actor, duel.roll, `<h3>${escapeHTML(magick.name)} · Countermagick</h3>
        <p class="r21-result failure"><strong>${mine} Strikes</strong> against the countermagicker's ${input.counter} — the Magick unravels</p>${diceHTML(duel.results)}
        <p>Pool ${mindPool}: MND + ${escapeHTML(rating.label)}. ${duel.formula}${spentWords(cost, spent)} The required Flame burns anyway (2.2 p.282).${after}</p>`,
        {[SYSTEM]: {cast21: {itemId: magick.id, strikes: mine, unleashed: false, unravelled: true, targets: []}}});
      if (spent.added) await deviationCheck21(actor, spent.scorch);
      return message;
    }
    await animate3d(duel.roll);
    counterHTML = `<p>Countermagick: MND + ${escapeHTML(rating.label)}, <strong>${mine} Strikes</strong> against ${input.counter} — the Magick holds (a tie goes to the caster).</p>${diceHTML(duel.results)}`;
  }

  const coreState = stateFor(actor, input.core);
  const situational = withoutPenalties([{label: "Adjustment", value: input.adjustment}], coreState.ignorePenalties);
  const pool = int(system.cores?.[input.core]) + rating.value + situational.reduce((sum, mod) => sum + mod.value, 0) + coreState.total + int(system.checkBonus);
  // An Opposed Magick spends its Flame before the Check; an Unopposed one may still fizzle for nothing.
  let cost = castCost22(profile), spent = null;
  if (opposed) { if (!await afford(cost)) return null; spent = await spend(cost); }
  const {roll, formula, results} = await evaluate(pool);
  const strikes = results.filter(value => value >= 4).length, check = castCheck22(strikes, profile.demand);
  let outcome = "cast", headline;
  if (opposed) headline = `<strong>${strikes} Strikes</strong> against the target's ${escapeHTML(versus)}`;
  else if (check.success) headline = `<strong>${strikes} Strikes</strong> vs DEMAND ${check.demand} — the Magick casts`;
  else {
    const push = await DialogV2().confirm({classes: ["swords-fit-dialog"], window: {title: `${magick.name}: ${strikes} Strikes vs DEMAND ${check.demand}`},
      content: `<p>The Casting Check failed by ${check.short}. Burn <strong>+${PUSH_FLAME_22} Flame</strong> on top of the normal cost (${flameWords(castCost22(profile, {push: true}))}) and cast anyway?</p><p class="hint">No: it fizzles safely and no Flame is spent (2.2 p.281).</p>`,
      yes: {label: `Burn +${PUSH_FLAME_22} and cast`}, no: {label: "Fizzle"}, rejectClose: false});
    if (push && await afford(castCost22(profile, {push: true}))) { outcome = "pushed"; cost = castCost22(profile, {push: true}); headline = `<strong>${strikes} Strikes</strong> vs DEMAND ${check.demand} — failed, cast anyway for +${PUSH_FLAME_22} Flame`; }
    else { outcome = "fizzle"; cost = castCost22(profile, {fizzle: true}); headline = `<strong>${strikes} Strikes</strong> vs DEMAND ${check.demand} — it fizzles; no Flame spent`; }
  }
  if (!opposed) {
    if (outcome === "cast" && !await afford(cost)) return null;
    spent = await spend(cost);
  }
  const unleashed = outcome !== "fizzle";
  let targets = [];
  if (unleashed) {
    const area = abilityArea(magick.system);
    if (area.shape !== "none" && area.size > 0) {
      try { await placeAbilityArea({sheet: sheet ?? {}, actor, name: magick.name, shape: area.shape, size: area.size, range: area.range}); }
      catch (error) { globalThis.ui?.notifications?.warn(error.message); }
    }
    targets = collectTargets(actor);
  }
  const after = await recover();
  const html = `<h3>${escapeHTML(magick.name)} · Casting</h3>
    <p class="r21-result ${outcome === "fizzle" ? "failure" : "success"}">${headline}</p>
    ${diceHTML(results)}${counterHTML}
    <p>Pool ${pool}: ${CORES[input.core].abbr} + ${escapeHTML(rating.label)}${situational.map(mod => mod.value ? ` ${signed(mod.value)} ${escapeHTML(mod.label.toLowerCase())}` : "").join("")}. ${formula}${spentWords(cost, spent)}${cost.install && unleashed ? " Release it from the sheet to get the Installed Flame back." : ""}${after}</p>
    ${opposed ? `<p class="hint">The target rolls ${escapeHTML(versus)} from their sheet; the Magick takes hold if the caster has more Strikes.</p>` : ""}${partsHTML(coreState.parts)}${targetsHTML(targets, {respond: false})}`;
  const message = await post(actor, roll, html, {[SYSTEM]: {cast21: {itemId: magick.id, strikes, demand: opposed ? null : check.demand, opposed, outcome, unleashed, targets: unleashed ? targets : []}}});
  if (spent?.added) await deviationCheck21(actor, spent.scorch);
  return message;
}

/** Rules 2.2 p.282 Countermagick: the countermagicker's half of the opposed MND + Cultivation Check. The caster enters these Strikes when the Magick resolves. */
export async function countermagick22(actor, {name = "", caster = "", skill = ""} = {}) {
  blockedByState(actor);
  const system = actor.system, defaultSkill = resolveSkill(system, skill);
  const input = await DialogV2().prompt({classes: ["swords-fit-dialog"], 
    window: {title: `Countermagick${name ? `: ${name}` : ""}`},
    content: `<p>Opposed <strong>MND + Cultivation</strong> on the Cast Tick. Win and the Magick unravels; the caster burns the required Flame anyway (2.2 p.282).</p>
      <label>Cultivation<select name="skill">${skillOptions(system, defaultSkill)}</select></label>
      <label>Bonus / penalty dice<input name="adjustment" type="number" step="1" value="0"></label>
      <p class="hint">Declare it from a READY Tick, a Held Action or a Flash, before the Cast Tick. You must know the Magick; if not at a glance, a MND + Cultivation Check first. Countermagick cannot unravel martial arts or Technicks.</p>`,
    ok: {label: "Roll", callback: (event, button) => ({skill: button.form.elements.skill.value, adjustment: Number(button.form.elements.adjustment.value)})},
    rejectClose: false
  });
  if (!input) return null;
  if (!Number.isSafeInteger(input.adjustment)) throw new Error("The adjustment must be a whole number.");
  const rating = skillRating(system, input.skill), state = stateFor(actor, "mnd", {kind: "countermagick"});
  const pool = int(system.cores?.mnd) + rating.value + input.adjustment + state.total + int(system.checkBonus);
  const {roll, formula, results} = await evaluate(pool);
  const strikes = results.filter(value => value >= 4).length;
  return post(actor, roll, `<h3>Countermagick${name ? ` · ${escapeHTML(name)}` : ""}</h3>
    <p class="r21-result"><strong>${strikes} Strikes</strong>${caster ? ` against ${escapeHTML(caster)}` : ""}</p>${diceHTML(results)}
    <p>Pool ${pool}: MND + ${escapeHTML(rating.label)}${input.adjustment ? ` ${signed(input.adjustment)} adjustment` : ""}. ${formula} The caster enters these Strikes when the Magick resolves and rolls MND + Cultivation against them; the countermagicker must win (2.2 p.282).</p>${partsHTML(state.parts)}`,
    {[SYSTEM]: {counter22: {strikes, name, caster}}});
}

/** Dice So Nice: animate a roll that is shown through custom HTML rather than its own chat card (bonus dice: Ferocious, Precise).
 *  A no-op when Dice So Nice is not installed. Guarded so it never blocks the roll. */
async function animate3d(roll) {
  try { await globalThis.game?.dice3d?.showForRoll?.(roll, globalThis.game?.user, true); } catch { /* DSN optional */ }
}

async function ferociousDice(sixes, limit) {
  const extra = [];
  let pending = sixes;
  while (pending > 0 && extra.length < limit) {
    const count = Math.min(pending, limit - extra.length);
    const roll = await new foundry.dice.Roll(`${count}d6`).evaluate();
    await animate3d(roll);
    const values = activeResults(roll);
    extra.push(...values);
    pending = values.filter(value => value === 6).length;
  }
  return extra;
}

async function randomParts(count) {
  if (count < 1) return [];
  const roll = await new foundry.dice.Roll(`${count}d6`).evaluate();
  return activeResults(roll).map(value => partFromD6(value)).filter(Boolean);
}

/** pp.22–38: KILL THE BUDDHA — the attack check, rolled by every participant. */
export async function killTheBuddha(actor, {weaponId = "", targets: chosenTargets, source: chosenSource, flurry = 0} = {}) {
  blockedByState(actor);
  const system = actor.system;
  // 2.2 p.236: a Juggled combatant keeps its Act; only the Openings engine (2.1 draft p.35) takes its Openings away.
  if (system.conditions21?.juggled && ktbEngine21() !== "strikes") throw new Error("Juggled: you have no Openings in this KILL THE BUDDHA (2.1 draft p.35).");
  const weapons = (actor.items?.contents ?? []).filter(item => item.type === "weapon" && item.system.equipped);
  const chosen = weapons.find(weapon => weapon.id === weaponId) ?? null;
  const preview = weaponProfile21(chosen?.system ?? null, {cores: system.cores});
  // The Core and Cultivation offered follow the weapon: its highest Core (a Sword: Physique or Motorics), and they follow it again when the weapon is changed.
  const previewCore = bestWeaponCore21(chosen?.system ?? null, system.cores);
  const followWeapon = (event, dialog) => {
    const form = (dialog?.element ?? dialog)?.querySelector?.("form") ?? null, picker = form?.elements?.weaponId;
    picker?.addEventListener("change", () => {
      const option = picker.selectedOptions?.[0];
      if (option?.dataset.core && form.elements.core) form.elements.core.value = option.dataset.core;
      if (option?.dataset.skill && form.elements.skill) form.elements.skill.value = option.dataset.skill;
    });
  };
  const ammo = (actor.items?.contents ?? []).filter(item => item.type === "ammunition").map(item => `<option value="${item.id}">${escapeHTML(item.name)} (${item.system.quantity})</option>`).join("");
  const source = chosenSource ?? actingToken(actor);
  const aimed = collectTargets(actor, {source, tokens: chosenTargets});
  const measured = aimed.find(target => target.distance !== null)?.distance;
  const aimedHTML = aimed.length ? `<p class="hint">Targets: ${aimed.map(target => `${escapeHTML(target.name)}${target.distance !== null ? ` (${target.distance} m)` : ""}`).join(", ")}${source ? "" : " · select your own token to measure distance"}.</p>` : `<p class="hint">No targets. Target tokens (T) first to measure distance and apply damage from the chat card.</p>`;
  const select = (name, options, chosenValue = null) => `<select name="${name}">${options.map(([value, label]) => `<option value="${value}" ${chosenValue !== null && value === chosenValue ? "selected" : ""}>${label}</option>`).join("")}</select>`;
  // Strikes engine: the 2.1 book's Firefight (Aim, cover per damage instance, out of range goes wide) replaces the dice penalties.
  const strikesEngine = ktbEngine21() === "strikes", motorics = Math.max(0, int(system.cores?.mot));
  const targetTokens = (chosenTargets ?? [...(globalThis.game?.user?.targets ?? [])]).filter(token => token?.actor && token !== source);
  // A lone target behind a Shield, COVER or WALL weapon starts with that cover selected.
  const carried = targetTokens.length === 1 ? (targetTokens[0].actor.items?.contents ?? []).filter(item => item.type === "weapon" && item.system.equipped).map(item => weaponProfile21(item.system).cover) : [];
  const defaultCover = carried.includes("heavy") ? "heavy" : carried.includes("light") ? "light" : "";
  const input = await DialogV2().prompt({
    classes: ["swords-attack-dialog"], position: {width: 620, height: 700}, window: {title: "KILL THE BUDDHA", resizable: true},
    render: followWeapon,
    content: `<fieldset class="attack-group"><legend>Weapon &amp; pool</legend><div class="attack-fields">
      <label>Weapon<select name="weaponId"><option value="" data-core="phy" data-skill="beastShrine">Empty Hand (PHYS damage)</option>${weapons.map(weapon => {
        const wp = weaponProfile21(weapon.system); const wa = wp.ranged ? ammoSummary21(actor, weapon) : null;
        return `<option value="${weapon.id}" data-core="${bestWeaponCore21(weapon.system, system.cores)}" data-skill="${wp.skill}" ${weapon.id === chosen?.id ? "selected" : ""}>${escapeHTML(weapon.name)} · ${wp.label}${wa ? ` · ⦾ ${wa.count} ${escapeHTML(wa.label)}` : ""}</option>`;
      }).join("")}</select></label>
      <label>Core (a Sword: Physique or Motorics; damage uses the Core rolled)<select name="core">${coreOptions(previewCore)}</select></label>
      <label>Cultivation<select name="skill">${skillOptions(system, preview.skill)}</select></label>
      <label>Bonus / penalty dice<input name="adjustment" type="number" step="1" value="0"></label></div>
      ${aimedHTML}<p class="hint">Physique + Beast Shrine to strike or parry; Motorics + Beast Shrine to move or dodge; Motorics + Hand-Eye Coordination to shoot (2.1 draft p.22).</p></fieldset>
      <fieldset class="attack-group"><legend>${strikesEngine ? "Ranged (Firefight, 2.2 p.233)" : "Ranged (Firefight, 2.1 draft p.29)"}</legend><div class="attack-fields">
      <label>Distance (m)<input name="distance" type="number" min="0" step="any" value="${measured ?? ""}"></label>
      <label>Firing mode${select("mode", [["shoot", "Shoot"], ["burst", "Burst (+Rate dice)"], ["full", "Full Auto (+Rate×3 dice)"], ["suppress", "Suppression Fire (Rate 15+, Alpha p.10)"]])}</label>
      <label>Shots (Shoot, up to Rate)<input name="shots" type="number" min="1" step="1" value="1"></label>
      <label>Shoot Demand (+1 damage when exceeded)<input name="demand" type="number" min="1" step="1" value="1"></label>
      <label>Ammo<select name="ammoId"><option value="">Use weapon selection</option>${ammo}</select></label>
      ${strikesEngine ? `<label>Ticks spent Aiming (+1 die each, max MOT ${motorics}; no moving)<input name="aim" type="number" min="0" max="${motorics}" step="1" value="0"></label>
      <label>Target's cover (ranged only)${select("cover", [["", "None"], ["light", "Light — 2-in-6 per damage instance hits cover"], ["heavy", "Heavy — 4-in-6 per damage instance hits cover"], ["full", "Full — no attack until it is removed"]], defaultCover)}</label>`
        : `<label>Cover (ranged only)${select("cover", [["0", "None"], ["-2", "Light cover (-2)"], ["-4", "Heavy cover (-4)"]])}</label>`}</div>
      ${strikesEngine ? `<p class="hint">Beyond the weapon's range a shot has a 4-in-6 chance of going wide. Reloading takes an Act, or is free outside a KILL THE BUDDHA.</p>` : ""}</fieldset>
      <fieldset class="attack-group"><legend>Situation (${strikesEngine ? "2.2 pp.236–238" : "2.1 draft pp.13, 33–36"})</legend><div class="attack-fields">
      <label>Height${strikesEngine ? select("height", [["0", "Level, or below the target"], ["1", "At least 1 m above the target (+1)"]]) : select("height", [["0", "Level"], ["-1", "Steps / gentle slope (-1)"], ["-2", "Spiral steps / steep slope (-2)"], ["-3", "Unclimbable / ladder (-3)"]])}</label>
      <label>Unstable terrain${select("unstable", [["0", "Stable"], ["-1", "Unstable (-1)"], ["-2", "Very unstable (-2)"], ["-3", "Treacherous (-3)"]])}</label></div>
      <div class="attack-options">
      <label class="attack-option"><input type="checkbox" name="impaired"> Impaired senses (-2)</label>
      <label class="attack-option"><input type="checkbox" name="lowLight"> Low light (-2 to anything that needs sight)</label>
      <label class="attack-option"><input type="checkbox" name="mud"> Knee-deep water or mud (-2)</label>
      ${strikesEngine ? "" : '<label class="attack-option"><input type="checkbox" name="juggledTarget"> Target is Juggled (+2, 2.1 draft p.35)</label>'}
      <label class="attack-option"><input type="checkbox" name="ambush"> ${strikesEngine ? "Ambush: the target's pool is halved (2.2 p.238)" : "Ambush: Strikes damage one Part (2.1 draft p.36)"}</label>
      ${actor.type === "npc" ? '<label class="attack-option"><input type="checkbox" name="static"> Gambits: predetermined Openings, Quick → Quick → Solid → Perfect per die (Alpha p.13)</label>' : ""}
      </div>${strikesEngine ? `<label>Part aimed at (2.2 p.231)${select("part", PART_KEYS.map(key => [key, `${PARTS[key].label} (${signed(aimDice22(key))}d)`]), "torso")}</label>
      <label class="attack-option"><input type="checkbox" name="controlled"> You Control that Part: +2d, whatever the Part</label>`
        : `<label>Ambush / called Part${select("part", [["", "—"], ...PART_KEYS.map(key => [key, PARTS[key].label])])}</label>`}</fieldset>`,
    ok: {label: "KILL THE BUDDHA", callback: (event, button) => {
      const f = button.form.elements, num = name => Number(f.namedItem(name)?.value ?? 0), on = name => f.namedItem(name)?.checked ?? false;
      return {weaponId: f.weaponId.value, core: f.core.value, skill: f.skill.value, adjustment: num("adjustment"), distance: f.distance.value, mode: f.mode.value,
        shots: num("shots"), demand: num("demand"), ammoId: f.ammoId.value, cover: strikesEngine ? f.cover.value : num("cover"), aim: num("aim"), height: num("height"), unstable: num("unstable"),
        impaired: on("impaired"), lowLight: on("lowLight"), mud: on("mud"), juggledTarget: on("juggledTarget"), ambush: on("ambush"), static: on("static"), part: f.part.value, controlled: on("controlled")};
    }}, rejectClose: false
  });
  if (!input) return null;
  if (!CORES[input.core] || !Number.isSafeInteger(input.adjustment)) throw new Error("Choose a Core and whole-number adjustments.");
  const weapon = input.weaponId ? actor.items.get(input.weaponId) : null;
  if (input.weaponId && (weapon?.type !== "weapon" || !weapon.system.equipped)) throw new Error("Equip this weapon before attacking.");
  const profile = weaponProfile21(weapon?.system ?? null, {cores: system.cores, core: input.core});
  if (input.mode === "suppress" && profile.ranged) return suppressionFire(actor, weapon, profile, input);
  const mods = [];
  if (profile.bonus) mods.push({label: "Weapon modifiers (GREAT/COLOSSAL/ARTIFACT)", value: profile.bonus});
  let fire = {dice: 0, shots: 1, random: false, label: "Melee"};
  if (profile.ranged) {
    fire = firingMode(input.mode, {rate: profile.rate, auto: profile.auto, distance: input.distance});
    if (input.mode === "shoot") {
      if (!Number.isSafeInteger(input.shots) || input.shots < 1 || input.shots > profile.rate) throw new Error(`Shots must be between 1 and the weapon's Rate (${profile.rate}).`);
      fire.shots = input.shots * (profile.auto ? 3 : 1); // book p.171: every Shoot with an AUTO weapon uses 3 bullets
    }
    if (fire.dice) mods.push({label: fire.label, value: fire.dice});
    if (strikesEngine) {
      if (input.cover === "full") throw new Error("Full Cover: a full-on attack is impossible until the cover is weakened or removed (2.2 p.236).");
      if (!Number.isSafeInteger(input.aim) || input.aim < 0) throw new Error("Ticks spent Aiming must be a whole number, 0 or more.");
      const aim = aimBonus21(input.aim, motorics);
      if (aim) mods.push({label: `Aim (${aim} Tick${aim === 1 ? "" : "s"})`, value: aim});
    } else {
      const range = rangePenalty(input.distance === "" ? NaN : input.distance, profile.range);
      if (range.value) mods.push({label: `Range ${range.label}`, value: range.value});
      if (input.cover) mods.push({label: "Cover", value: input.cover});
    }
  }
  for (const [key, label, value] of [["impaired", "Impaired senses", -2], ["lowLight", "Low light", -2], ["mud", "Water or mud", -2], ["juggledTarget", "Target Juggled", 2]]) if (input[key]) mods.push({label, value});
  // 2.2 p.231 (revised): the Part aimed at sets the dice. Controlled +2d whatever the Part; Torso +0d; Limb -1d; Head -3d.
  if (strikesEngine) {
    if (!PARTS[input.part]) input.part = "torso";
    const aim = aimDice22(input.part, input.controlled);
    if (aim) mods.push({label: input.controlled ? `Aiming at a Controlled Part (${PARTS[input.part].label})` : `Aiming at the ${PARTS[input.part].label}`, value: aim});
  }
  if (input.height) mods.push({label: input.height > 0 ? "Above the target" : "Height", value: input.height});
  if (input.unstable) mods.push({label: "Unstable terrain", value: input.unstable});
  if (input.adjustment) mods.push({label: "Adjustment", value: input.adjustment});
  const state = stateFor(actor, input.core, {ktb: true});
  if (state.ignorePenalties) mods.splice(0, mods.length, ...withoutPenalties(mods, true));
  const rating = skillRating(system, input.skill), coreValue = int(system.cores?.[input.core]);
  const pool = coreValue + rating.value + mods.reduce((sum, mod) => sum + mod.value, 0) + state.total + int(system.checkBonus) + int(system.attackBonus);

  const perform = async () => {
    let roll, formula, results, counts;
    if (input.static) {
      roll = await new foundry.dice.Roll("0").evaluate();
      results = []; formula = "static"; counts = staticOpenings(pool);
    } else {
      ({roll, formula, results} = await evaluate(pool));
      if (profile.precise) { // book p.171: PRECISE rerolls 1s, once
        const ones = results.filter(value => value === 1).length;
        if (ones) {
          const reroll = await new foundry.dice.Roll(`${ones}d6`).evaluate();
          await animate3d(reroll);
          const again = activeResults(reroll);
          results = [...results.filter(value => value !== 1), ...again]; mods.push({label: `PRECISE rerolled ${ones} die${ones === 1 ? "" : "s"} (${again.join(", ")})`, value: 0});
        }
      }
      if (profile.ferocious) {
        const extra = await ferociousDice(results.filter(value => value === 6).length, profile.ferocious);
        if (extra.length) { results = [...results, ...extra]; mods.push({label: `FEROCIOUS extra dice (${extra.join(", ")})`, value: 0}); }
      }
      counts = openings(results);
    }
    const fusion = fusionOptions(counts);
    const damage = profile.damage + (profile.ranged && input.mode === "shoot" && counts.strikes > Math.max(1, input.demand) ? 1 : 0);
    const randomKeys = fire.random ? await randomParts(counts.strikes) : [];
    const random = randomKeys.map(key => PARTS[key].label);
    const targets = aimed.map(target => {
      const distance = target.distance ?? (aimed.length === 1 && input.distance !== "" ? Number(input.distance) : null);
      const reach = targetReach(profile, distance);
      return {...target, distance: reach.distance, label: reach.label, warning: reach.warning};
    });
    if (ktbEngine21() === "strikes") {
      // 2.1 Strikes engine: the defender Blocks or Dodges; their Strikes cancel the attacker's, leftovers buy damage.
      let landed = counts.strikes, firefightHTML = "";
      if (profile.ranged && outOfRange21(input.distance, profile.range)) {
        const face = int(activeResults(await new foundry.dice.Roll("1d6").evaluate())[0]), wide = goesWide21(face);
        if (wide) landed = 0;
        firefightHTML += `<p class="r21-result ${wide ? "failure" : "success"}"><strong>Out of range</strong> (${escapeHTML(String(input.distance))} m; range ${profile.range} m): d6 = ${face} — ${wide ? "the shot goes wide. No Strikes land" : "still on target"} (4-in-6 to go wide).</p>`;
      }
      const cover = profile.ranged && COVER_21[input.cover] ? input.cover : "";
      if (cover) firefightHTML += `<p class="hint">${COVER_21[cover].label}: ${escapeHTML(COVER_21[cover].text)} Rolled when the defender resolves.</p>`;
      if (input.ambush) firefightHTML += `<p class="hint">Ambush: the target's KILL THE BUDDHA pool is halved, rounded down.</p>`;
      const sHtml = `<h3>KILL THE BUDDHA — Strikes · ${escapeHTML(weapon?.name ?? "Empty Hand")}${int(flurry) > 0 ? ` · Flurry ${int(flurry)}` : ""}</h3>
      <p class="r21-result"><strong>${landed} Strike${landed === 1 ? "" : "s"}</strong>, aimed at the <strong>${escapeHTML(PARTS[input.part]?.label ?? "Torso")}</strong>${input.controlled ? " (Controlled)" : ""}.${int(flurry) > 0 ? ` <span class="hint">Flurry continuation ${int(flurry)} of ${FLURRY_CONTINUATIONS_22}: no free dice, full counter-damage risk.</span>` : ""}</p>
      ${input.static ? "" : openingDiceHTML(results)}${firefightHTML}
      <p>Pool ${pool}: ${CORES[input.core].abbr} ${coreValue} + ${escapeHTML(rating.label)} ${rating.value}. ${input.static ? "" : formula}</p>${partsHTML([...mods.filter(mod => mod.value || mod.label.startsWith("FEROCIOUS") || mod.label.startsWith("PRECISE")), ...state.parts])}
      <p><strong>${profile.label}</strong>: ${damage} damage (${profile.damageText}), +1 for each Net Strike after the first${profile.piercing ? " · PIERCING, ignores Soak" : ""}${profile.ranged ? ` · Range ${profile.range} m · Rate ${profile.rate} · ${fire.label}, ${fire.shots} shot(s)` : ` · Reach ${profile.range} m`}.</p>
      ${profile.notes.map(note => `<p class="hint">${escapeHTML(note)}</p>`).join("")}
      <details open><summary>Resolving Strikes</summary><p>Each Defender Strike cancels one attacker Strike; whoever has Net Strikes wins, even the Defender. The winner deals <strong>weapon damage, +1 for each Net Strike after the first</strong>: the Attacker to the Part aimed at, a winning Defender to a Random Part. A ranged attack from outside melee reach is Dodged; Block only in melee, at Point-Blank (2 m) or with something special. <strong>Many Against One:</strong> when 2 or more attack the same person on the same Tick, she rolls one Defense Check and applies it to every attack (use the same Strikes on each card), and cannot trigger a Flurry (2.2 p.231). Choose the damage type when you apply damage.</p></details>
      ${random.length ? `<p><strong>Random hit locations</strong>: ${random.map(escapeHTML).join(", ")}.</p>` : ""}${strikesTargetsHTML(targets)}`;
      return post(actor, roll, sHtml, {[SYSTEM]: {ktbStrikes: {strikes: landed, ranged: !!profile.ranged, cover, ambush: !!input.ambush, damage, damageText: profile.damageText, weapon: weapon?.name ?? "Empty Hand",
        crushing: profile.crushing, piercing: profile.piercing, visceral: profile.visceral, part: input.part, randomParts: random, randomKeys, targets,
        distance: input.distance === "" || input.distance === undefined ? null : Number(input.distance),
        attacker: actor.uuid ?? "", attackerToken: source?.document?.uuid ?? "", attackerName: actor.name ?? "", flurry: int(flurry), weaponId: input.weaponId ?? "",
        attackerSpeed: int(system.r21?.ticks?.recovery) || ticksSpeed21(system.cores?.wit, system.cores?.mnd, profile.spd), attackerMot: Math.max(0, int(system.cores?.mot)),
        singleEffect: !!profile.ranged && !profile.auto, unblockable: !!profile.unblockable, undodgeable: !!profile.undodgeable}}});
    }
    const html = `<h3>KILL THE BUDDHA · ${escapeHTML(weapon?.name ?? "Empty Hand")}</h3>
      <div class="r21-openings"><span class="r21-open quick">${counts.quick} Quick</span><span class="r21-open solid">${counts.solid} Solid</span><span class="r21-open perfect">${counts.perfect} Perfect</span><span class="r21-open whiff">${counts.whiff} Whiff</span></div>
      ${input.static ? `<p>Gambit Openings: one per die of pool ${pool}, in the sequence Quick → Quick → Solid → Perfect.</p>` : openingDiceHTML(results)}
      <p>Pool ${pool}: ${CORES[input.core].abbr} ${coreValue} + ${escapeHTML(rating.label)} ${rating.value}. ${input.static ? "" : formula}</p>${partsHTML([...mods.filter(mod => mod.value || mod.label.startsWith("FEROCIOUS") || mod.label.startsWith("PRECISE")), ...state.parts])}
      <p><strong>${profile.label}</strong>: ${damage} damage (${profile.damageText}) per damaging Opening${profile.piercing ? " · PIERCING, ignores Soak" : ""}${profile.ranged ? ` · Range ${profile.range} m · Rate ${profile.rate} · ${fire.label}, ${fire.shots} shot(s)` : ` · Reach ${profile.range} m`}.</p>
      ${profile.notes.map(note => `<p class="hint">${escapeHTML(note)}</p>`).join("")}
      ${input.ambush ? `<p><strong>Ambush:</strong> each Strike deals ${damage} damage to ${escapeHTML(PARTS[input.part]?.label ?? "the Part named before the Ambush")} immediately.</p>` : ""}
      ${random.length ? `<p><strong>Random hit locations</strong> (every Strike must deal damage, no aiming): ${random.map(escapeHTML).join(", ")}.</p>` : ""}
      <details><summary>Resolving Openings</summary><ul>
      <li>Each die is an Opening: 1–3 Whiff, 4–5 Quick, 6 Solid. No die rolls a Perfect — Perfects come only from fusing two Solids. Quick Openings resolve first, then Solid, then Perfect (2.1 draft p.23).</li>
      <li>Counter with an Opening of equal or greater rank; Solid vs Quick or Perfect vs Solid is a Greater Counter (+Quick); Perfect vs Quick is an Overwhelming Counter (+Solid) (2.1 draft pp.26–27).</li>
      <li>Fuse two equal Openings into the next rank: up to ${fusion.quickToSolid} Quick→Solid, ${fusion.solidToPerfect} Solid→Perfect (2.1 draft p.25). Cultivators may burn 1 Sidhi to upgrade an Opening or turn a Whiff into a Quick (2.1 draft p.26).</li>
      </ul></details>${targetsHTML(targets)}`;
    const message = await post(actor, roll, html, {[SYSTEM]: {ktb: {...counts, weapon: weapon?.name ?? "Empty Hand", damage, pool, randomParts: random, randomKeys,
      targets, attackerToken: source?.document?.uuid ?? "", attacker: actor.uuid ?? "", crushing: profile.crushing, piercing: profile.piercing, visceral: profile.visceral, part: input.part}}});
    return message;
  };
  const shots = profile.ranged ? fire.shots ?? 1 : 0;
  if (weapon && profile.ranged) return useWeapon(actor, weapon.id, () => perform(), input.ammoId ?? "", Math.max(1, shots));
  return perform();
}

/** Alpha p.10: Suppression Fire. No Openings are rolled; everyone in the marked 3 m wide area tests their nerve. */
async function suppressionFire(actor, weapon, profile, input) {
  if (!canSuppress(profile)) throw new Error(`Suppression Fire needs a ranged weapon with the AUTO mod (${weapon?.name ?? "this weapon"} does not have it).`);
  const targets = collectTargets(actor);
  const perform = async () => foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}),
    content: `<section class="r21-chat"><h3>Suppression Fire · ${escapeHTML(weapon.name)}</h3>
      <p>Marks a 3 m wide area, up to the weapon's range (${profile.range} m). ${profile.rate} rounds spent.</p>
      <ul class="r21-mods"><li>Everyone inside makes a <strong>Heart + Stillness Check vs Demand 3</strong>.</li>
      <li>Failure: duck into cover or run out of the area and become <strong>Suppressed</strong> (no other action for 3 seconds or until the Cut ends).</li>
      <li>Success: may run out of the area with Movement left this Cut; otherwise take ${profile.damage} weapon damage to four random Parts.</li><li>Afterwards the suppressor must reload (Alpha p.10).</li></ul>
      ${targetsHTML(targets, {respond: false})}</section>`,
    flags: {[SYSTEM]: {suppression21: {weapon: weapon.name, damage: profile.damage, targets}}}});
  return useWeapon(actor, weapon.id, () => perform(), input.ammoId ?? "", Math.max(1, profile.rate));
}

/** Rules 2.2 p.235: any damage to the Head forces a Stun Check, DEMAND 3 Heart + Adamance (2.1: Heart + Stillness). Anvil Head adds dice. */
export async function stunCheck(actor) {
  const system = actor.system, assets = system.r21?.assets ?? system.assets;
  const input = await DialogV2().prompt({classes: ["swords-fit-dialog"], window: {title: "Stun Check"}, content: `<p>Heart + Adamance${assetStars(assets, "anvilHead") ? ` + Anvil Head ${assetStars(assets, "anvilHead")}` : ""}. Demand 3 (2.2 p.235). On a failure you are Stunned: your READY is pushed back 3 Ticks, Installed Flame drops, and your defense dice are halved for those Ticks (2.2 p.238).</p><label>Demand<input name="demand" type="number" min="1" step="1" value="3"></label>`,
    ok: {label: "Roll", callback: (event, button) => Number(button.form.elements.demand.value)}, rejectClose: false});
  if (!input) return null;
  if (!Number.isSafeInteger(input) || input < 1) throw new Error("Demand must be a positive whole number.");
  // Rules 2.2 p.256 Salt-Grit (Sardines): +1d on Head-hit Stun Checks, through stateFor's "stun" kind.
  const stunState = stateFor(actor, "spi", {kind: "stun"});
  const pool = int(system.cores?.spi) + int(system.skills?.adamance) + assetStars(assets, "anvilHead") + stunState.total;
  const {roll, results} = await evaluate(pool);
  const strikes = results.filter(value => value >= 4).length, success = strikes >= input;
  const already = !!system.conditions21?.stunned;
  let pushed = "";
  if (!success && !already) {
    await actor.update({"system.conditions21.stunned": true});
    try { await breakCasting22(actor, "stunned"); } catch { /* the Stun stands either way */ }
    try { const moved = await stunPush21(actor); if (moved) pushed = ` On the Ticks tracker their READY moved from Tick ${moved.from} to <strong>Tick ${moved.to}</strong>.`; }
    catch (error) { pushed = ` Move their READY back ${STUN_TICKS_22} Ticks by hand (${escapeHTML(error.message)}).`; }
  }
  const outcome = success ? "keeps their head" : already ? "fails, but is already Stunned: it does not stack" : `Stunned: READY pushed back ${STUN_TICKS_22} Ticks`;
  return post(actor, roll, `<h3>Stun Check</h3><p class="r21-result ${success ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${input} — ${outcome}</p>${diceHTML(results)}${partsHTML(stunState.parts)}${!success && !already ? `<p>For those ${STUN_TICKS_22} Ticks: no Acts or voluntary movement, any Magick being cast breaks, all Installed Flame drops, defense dice in a KILL THE BUDDHA are halved (2.2 p.238).${pushed} Clear the Stunned condition when the Ticks are up.</p>` : ""}`);
}

/** p.14: spend 1 Morale; Heart + Adamance vs 2 + Disabled Parts to keep fighting. */
export async function incapacitationCheck(actor) {
  const system = actor.system, source = actor.toObject().system;
  if (int(source.morale?.value) < 1) throw new Error("No Morale remains to spend on an Incapacitation Check.");
  const disabled = disabledParts(actor), demand = incapacitationDemand(disabled.length);
  const ok = await DialogV2().confirm({classes: ["swords-fit-dialog"], window: {title: "Morale Check · keep fighting?"}, content: `<p>Spend 1 Morale to roll Heart + Adamance against Demand ${demand} (2 + ${disabled.length} Disabled Parts)?</p><p class="hint">Made when a Part is Disabled and the fight goes on (2.2 p.234), and at this table after losing Head HP.</p>`, rejectClose: false});
  if (!ok) return null;
  await actor.update({"system.morale.value": int(source.morale.value) - 1});
  const pool = int(system.cores?.spi) + int(system.skills?.adamance) + stateFor(actor, "spi").total;
  const {roll, results} = await evaluate(pool);
  const strikes = results.filter(value => value >= 4).length, success = strikes >= demand;
  return post(actor, roll, `<h3>Morale Check · Incapacitation</h3><p class="r21-result ${success ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${demand} — ${success ? "keeps fighting" : "succumbs to pain"}</p>${diceHTML(results)}<p>Spent 1 Morale.${success && disabled.length ? ` Violence: spending Morale to stay in the fight with a Disabled Part puts them in <strong>Samadhi for ${SAMADHI_TICKS_22} Ticks</strong> (2.2 p.205).` : ""}</p>`);
}

/** p.31 hit location table. */
export async function randomPart(actor) {
  const roll = await new foundry.dice.Roll("1d6").evaluate();
  const key = partFromD6(activeResults(roll)[0]);
  return post(actor, roll, `<h3>Hit location</h3><p><strong>${PARTS[key].label}</strong> (d6 = ${PARTS[key].d6})</p>`);
}

/** pp.31–34, 38, 66: damage removes Soak first, then HP; reports Disabled/Cleaved consequences. */
export async function damagePart(actor, partKey, {part: defaultPart = "", amount = 2, crushing = false, ignoreSoak = false, visceral = false, hint = ""} = {}) {
  const parts = actor.system.r21?.parts ?? {};
  const selected = PARTS[partKey] ? partKey : defaultPart;
  const input = await DialogV2().prompt({classes: ["swords-fit-dialog"], window: {title: `Apply damage · ${actor.name ?? "Target"}`},
    content: `${hint ? `<p class="hint">${escapeHTML(hint)}</p>` : ""}<label>Part<select name="part">${PART_KEYS.map(key => `<option value="${key}" ${key === selected ? "selected" : ""}>${PARTS[key].label} (HP ${parts[key]?.hp ?? "?"}, Soak ${parts[key]?.soak ?? 0})</option>`).join("")}</select></label>
      <label>Damage<input name="amount" type="number" min="1" step="1" value="${Math.max(1, int(amount) || 2)}"></label>
      <label>Damage type (2.1)<select name="dtype"><option value="">— (use the boxes below)</option>${DAMAGE_TYPE_KEYS.map(key => `<option value="${key}">${DAMAGE_TYPES_21[key].label} — ${escapeHTML(DAMAGE_TYPES_21[key].text)}</option>`).join("")}</select></label>
      <label><input type="checkbox" name="crushing" ${crushing ? "checked" : ""}> CRUSHING / Bludgeon Perfect: 2 Soak per damage</label>
      <label><input type="checkbox" name="ignoreSoak" ${ignoreSoak ? "checked" : ""}> Ignores Soak (e.g. Dagger Perfect Opening)</label>
      <label><input type="checkbox" name="visceral" ${visceral ? "checked" : ""}> VISCERAL: +1 damage if the Part has no Soak (2.2 p.328)</label>`,
    ok: {label: "Apply", callback: (event, button) => ({part: button.form.elements.part.value, amount: Number(button.form.elements.amount.value), dtype: button.form.elements.dtype?.value ?? "", crushing: button.form.elements.crushing.checked, ignoreSoak: button.form.elements.ignoreSoak.checked, visceral: button.form.elements.visceral?.checked ?? false})},
    rejectClose: false});
  if (!input) return null;
  if (!PARTS[input.part] || !Number.isSafeInteger(input.amount) || input.amount < 1) throw new Error("Choose a Part and a positive whole amount of damage.");
  const applied = await applyDamage21(actor, input.part, input.amount, input);
  return postDamage(actor, input.part, applied.result, applied.typeLabel, applied.visceral ? "VISCERAL: +1 damage, the Part had no Soak." : "");
}

/** Applies damage to one Part without asking: Soak first, then HP, with the chosen 2.1 damage type. Returns what happened. */
export async function applyDamage21(actor, part, amount, {dtype = "", crushing = false, ignoreSoak = false, visceral = false} = {}) {
  const derived = actor.system.r21?.parts?.[part], source = actor.toObject().system.parts[part];
  if (!derived || !source) throw new Error("That Part is not on this character.");
  // A chosen 2.1 damage type overrides the crushing/ignore-Soak boxes; otherwise keep the old behaviour.
  const type = DAMAGE_TYPES_21[dtype] ? damageOptions21(dtype) : null;
  const dealt = Math.max(1, int(amount)) + visceralBonus21(visceral, derived.soak);
  const result = applyPartDamage({max: derived.max, damage: source.damage, soak: derived.soak, barrier: source.barrier}, dealt, type ?? {crushing, ignoreSoak});
  const changes = {[`system.parts.${part}.damage`]: result.after.damage, ...(result.barrierLoss ? {[`system.parts.${part}.barrier`]: Math.max(0, int(source.barrier) - result.barrierLoss)} : {}),
    [`system.parts.${part}.soakLost`]: int(source.soakLost) + result.soakLoss + (type ? int(type.reduceSoak) : 0)};
  if (type?.bleeds && result.hpLoss > 0) changes["system.conditions21.bleeding"] = true;
  await actor.update(changes);
  // 2.2 p.281: suffering true damage breaks a caster's concentration.
  if (dtype === "true") { try { await breakCasting22(actor, "trueDamage"); } catch { /* the damage stands either way */ } }
  return {result, dealt, typeLabel: type ? DAMAGE_TYPES_21[dtype].label : "", visceral: dealt > Math.max(1, int(amount))};
}

/** Buttons for the two Checks that follow lost Head HP; chat21.mjs wires them through the message's headHit21 flag. */
export const headChecksHTML21 = () => `<p class="r21-head-checks"><button type="button" data-r21-check="stun">Stun Check</button><button type="button" data-r21-check="morale">Morale Check (1 Morale)</button></p><p class="hint">A GM or the character's owner rolls these.</p>`;

/**
 * Land the damage won in a KILL THE BUDDHA (Rules 2.2 p.231 as revised 2026-12-01): weapon damage, +1 for each Net Strike after the
 * first, on the Part the Attacker aimed at; a winning Defender damages a Random Part. One card reports it.
 * (The name is kept from the first 2.2 printing, when the extra Strikes bought Follow-Ups.)
 */
export async function spendStrikes21(loser, data) {
  const strikes = Math.max(0, int(data.strikes)), base = Math.max(1, int(data.damage) || 1);
  if (strikes < 1) throw new Error("No Strikes were won on this card.");
  const total = ktbDamage22(base, strikes), landing = ktbLanding22(data.part, !!data.defenderWon), parts = loser.system.r21?.parts ?? {};
  const where = [["random", "A random Part (rolls d6)"], ...PART_KEYS.map(key => [key, PARTS[key].label])];
  const input = await DialogV2().prompt({classes: ["swords-fit-dialog"], window: {title: `Land the hit · ${data.attackerName || "Winner"} → ${loser.name ?? "Target"}`},
    content: `<p><strong>${strikes} Net Strike${strikes === 1 ? "" : "s"}</strong>: ${base} (${escapeHTML(data.damageText ?? "weapon damage")})${strikes > 1 ? ` + ${strikes - 1} for the Net Strikes after the first` : ""} = <strong>${total} damage</strong> (2.2 p.231).</p>
      <label>Lands on<select name="part">${where.map(([value, label]) => `<option value="${value}" ${value === landing ? "selected" : ""}>${escapeHTML(label)}</option>`).join("")}</select></label>
      <p class="hint">${data.defenderWon ? "The Defender won: the damage goes to a Random Part." : PARTS[data.part] ? `The Attacker aimed at the ${escapeHTML(PARTS[data.part].label)}.` : "No Part was named on the attack: a random Part is rolled."}</p>
      <label>Damage<input name="amount" type="number" min="1" step="1" value="${total}"></label>
      <label>Damage type<select name="dtype"><option value="">— as the weapon (boxes below)</option>${DAMAGE_TYPE_KEYS.map(key => `<option value="${key}">${DAMAGE_TYPES_21[key].label} — ${escapeHTML(DAMAGE_TYPES_21[key].text)}</option>`).join("")}</select></label>
      <label><input type="checkbox" name="crushing" ${data.crushing ? "checked" : ""}> CRUSHING: 2 Soak per damage</label>
      <label><input type="checkbox" name="ignoreSoak" ${data.piercing ? "checked" : ""}> Ignores Soak</label>
      <label><input type="checkbox" name="visceral" ${data.visceral ? "checked" : ""}> VISCERAL: +1 damage if the Part has no Soak</label>
      <p class="hint">${PART_KEYS.map(key => `${PARTS[key].label}: HP ${parts[key]?.hp ?? "?"}, Soak ${parts[key]?.soak ?? 0}${parts[key]?.barrier ? `, Barrier ${parts[key].barrier}` : ""}`).join(" · ")}</p>
      <p class="hint">If the card rolled Cover and the shot hit the cover, cancel instead. Change the amount for a Yantra or an item that adds to it.</p>`,
    ok: {label: "Apply", callback: (event, button) => { const fields = button.form.elements; return {part: fields.part?.value ?? landing, amount: Number(fields.amount?.value), dtype: fields.dtype?.value ?? "", crushing: !!fields.crushing?.checked, ignoreSoak: !!fields.ignoreSoak?.checked, visceral: !!fields.visceral?.checked}; }},
    rejectClose: false});
  if (!input) return null;
  if (!Number.isSafeInteger(input.amount) || input.amount < 1) throw new Error("Damage must be a positive whole number.");
  let part = input.part, rolled = "";
  if (!PARTS[part]) { const d6 = activeResults(await new foundry.dice.Roll("1d6").evaluate())[0]; part = partFromD6(d6); rolled = ` (d6 = ${d6})`; }
  const applied = await applyDamage21(loser, part, input.amount, input);
  const result = applied.result, notes = damageConsequences(part, result);
  if (applied.visceral) notes.unshift("VISCERAL: +1 damage, the Part had no Soak.");
  if (result.absorbed > 0) for (const key of loser.system.r21?.parts?.[part]?.armorMods ?? []) if (ARMOR_MODS_21[key]?.onSoak) notes.push(`${ARMOR_MODS_21[key].label}: the armor's Soak reduced this damage — ${ARMOR_MODS_21[key].onSoak}.`);
  const headHit = part === "head" && result.hpLoss > 0, killed = isDeath21(part, result);
  const sum = input.amount === total ? (strikes > 1 ? ` (${base} + ${strikes - 1})` : "") : ` (changed from ${total})`;
  const content = `<section class="r21-chat"><h3>Hit landed · ${escapeHTML(data.attackerName || "Winner")} → ${escapeHTML(loser.name ?? "Target")}</h3>
    <p>${strikes} Net Strike${strikes === 1 ? "" : "s"}${data.weapon ? ` with ${escapeHTML(data.weapon)}` : ""} (2.2 p.231).</p><ul class="r21-mods">
    <li><strong>HIT → ${PARTS[part].label}</strong>${rolled}${applied.typeLabel ? ` · ${escapeHTML(applied.typeLabel)}` : ""}: ${applied.dealt} damage${sum}. Soaked ${result.absorbed} (Soak −${result.soakLoss})${result.barrierLoss ? ` · Barrier −${result.barrierLoss}` : ""} · HP −${result.hpLoss} → ${result.after.hp} / ${result.after.max} · <strong>${result.after.status}</strong>${notes.map(note => `<br><span class="hint">${escapeHTML(note)}</span>`).join("")}</li></ul>
    ${killed ? `<p><strong>Killing</strong> a living, sentient being costs ${escapeHTML(data.attackerName || "the killer")} 1 Morale (2.2 p.236).</p>` : ""}${headHit ? headChecksHTML21() : ""}</section>`;
  return foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor: loser}), content, flags: headHit ? {[SYSTEM]: {headHit21: {actor: loser.uuid ?? ""}}} : {}});
}

/** Rules 2.2 p.240: a Disabled or Cleaved Head, or a Cleaved Torso, is death. */
export const isDeath21 = (part, result) => (part === "head" && (result.newlyDisabled || result.newlyCleaved)) || (part === "torso" && result.newlyCleaved);

export function damageConsequences(part, result) {
  const notes = [];
  if (part === "head" && result.hpLoss > 0) notes.push("Head damage: make a Stun Check (Demand 3 Heart + Adamance, 2.2 p.235) and a Morale Check.");
  if (result.newlyDisabled) {
    notes.push("A Part is Disabled: most beings stop fighting; spend 1 Morale for an Incapacitation Check to continue (2.2 p.234).");
    if (part === "torso") notes.push("Torso Disabled: Winded, -1 to all Checks (2.2 p.235).");
    if (part === "head") notes.push("Head Disabled: death. Killing a living, sentient being costs the killer 1 Morale (2.2 p.236).");
    if (part === "rarm" || part === "larm") notes.push("Arm Disabled: drop the weapon in that hand.");
    if (part === "rleg" || part === "lleg") notes.push("Leg Disabled: Movement halved; both legs Disabled means crawling.");
  }
  if (result.newlyCleaved) notes.push(part === "torso" || part === "head" ? "Cleaved: death. Killing a living, sentient being costs the killer 1 Morale (2.2 p.236)." : "Cleaved off: staunch the blood flow (Mind + Succor and Triage) or bleed to death in an hour; reattaching needs thaumaturgical healing or a wrought limb (2.2 pp.234–235).");
  return notes;
}

async function postDamage(actor, part, result, damageType = "", extraNote = "") {
  const notes = damageConsequences(part, result), headHit = part === "head" && result.hpLoss > 0;
  if (extraNote) notes.unshift(extraNote);
  // Armor Mods that answer when the piece's Soak reduces damage (2.1 p.202).
  if (result.absorbed > 0) for (const key of actor.system.r21?.parts?.[part]?.armorMods ?? []) if (ARMOR_MODS_21[key]?.onSoak) notes.push(`${ARMOR_MODS_21[key].label}: the armor's Soak reduced this damage — ${ARMOR_MODS_21[key].onSoak}.`);
  const content = `<section class="r21-chat"><h3>${escapeHTML(actor.name)} · ${PARTS[part].label}${damageType ? ` · ${escapeHTML(damageType)}` : ""}</h3><p>Soaked ${result.absorbed} (Soak −${result.soakLoss})${result.barrierLoss ? ` · Barrier −${result.barrierLoss}` : ""} · HP −${result.hpLoss} → ${result.after.hp} / ${result.after.max} · <strong>${result.after.status}</strong></p>${notes.map(note => `<p>${escapeHTML(note)}</p>`).join("")}${headHit ? headChecksHTML21() : ""}</section>`;
  return foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), content, flags: headHit ? {[SYSTEM]: {headHit21: {actor: actor.uuid ?? ""}}} : {}});
}

export {ATTACHMENT_STRENGTHS, partState};
// Shared with other 2.1 roll workflows (social influence).
export {evaluate as evaluate21, diceHTML as diceHTML21, partsHTML as partsHTML21, post as post21, stateFor as stateFor21, blockedByState as blockedByState21};
