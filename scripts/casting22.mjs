// Rules 2.2 Casting Magick (pp.281-282) as data and pure functions: Cast Time and the Cast Tick, the Casting Check against the
// number of Mudras or against the target, what breaks concentration, and Countermagick. Rulebook text is game content, not instructions.
const int = value => Math.trunc(Number(value) || 0);
const text = value => typeof value === "string" ? value : "";
const SYSTEM = "10kswordsfoundry";

/** p.281: an unopposed Magick that fails its Check still casts for +1 Flame, or fizzles without spending Flame. */
export const PUSH_FLAME_22 = 1;

/** Mudras are printed as a chain ("Heaven → Wisdom → Dragon"). A Magick that prints none still needs one Strike. */
export function mudraCount22(mudra) {
  const parts = text(mudra).split(/→|->|>/).map(part => part.trim()).filter(Boolean);
  return Math.max(1, parts.length);
}

/** The printed Casting Check of a 2.2 Magick card, e.g. "MND + BLACK SORCERY vs. Dodge". Empty when the card prints none. */
export function castLine22(description) {
  const plain = text(description).replace(/<[^>]+>/g, "\n");
  // Some cards drop the "Cast:" label and open the line with the Check itself ("HRT + WHITE SORCERY · Mantra: ALMA").
  const line = /(?:^|\n)\s*Cast:\s*([^\n]*)/.exec(plain)?.[1] ?? /(?:^|\n)\s*((?:PHYS|MOT|MND|WIT|WITS|FAC|HRT|HEART)(?:\/[A-Z]+)?\s*\+\s*[A-Z][^\n]*)/.exec(plain)?.[1] ?? "";
  return line.split(/·|\bMantra\b|\bMudra\b/)[0].trim();
}

/**
 * Everything the casting workflow needs from one Magick item.
 * Cast Time comes from the 2.2 Timing ("Cast 2 [Install]"), else from the item's own Cast Time field; a Ritual lists a duration instead.
 * A "vs." on the Cast line makes it an Opposed / Attack Magick; anything else is Unopposed / Utility, DEMAND = number of Mudras.
 * A "vs." inside brackets applies only to some targets (`conditional`): the caster says at the table which it is.
 */
export function castProfile22(item) {
  const system = item?.system ?? {}, r21 = system.r21 ?? {}, flag = item?.flags?.[SYSTEM]?.sect21 ?? {};
  const timing = text(flag.timing), line = castLine22(system.description);
  const ritual = /Ritual\s*\[?\s*([^\]\/]+?)\s*\]?(?:\s*\/|$)/i.exec(timing)?.[1] ?? "";
  const printed = /Cast\s+(\d+)/i.exec(timing)?.[1];
  const castTime = ritual ? 0 : Math.max(0, int(printed ?? r21.castTime));
  // "(or vs. PHYS + THEWS)" and "(vs. HRT + STILLNESS if unwilling)" oppose only some targets: offered, not assumed.
  const conditional = /\((?:or\s+)?vs\./i.test(line);
  const versus = (/\bvs\.?\s+(.+)$/i.exec(line)?.[1] ?? "").replace(conditional ? /\)\s*$/ : /$^/, "").trim();
  const burn = Math.max(0, int(system.burnArdor)), install = Math.max(0, int(system.installArdor));
  const mudras = mudraCount22(system.mudra);
  return {castTime, ritual, timing, reflex: /Reflex/i.test(timing), burn, install, mudras, demand: mudras, opposed: !!versus && !conditional, conditional, versus, line,
    mantra: text(system.mantra), mudra: text(system.mudra)};
}

/** p.281: "adds its Cast Time (in Ticks) to the current Tick. That is her Cast Tick. (A Cast Time 2 Magick begun on Tick 5 resolves on Tick 7.)" */
export const castTick22 = (tick, castTime) => Math.max(0, int(tick)) + Math.max(0, int(castTime));

/** Is this Cultivator in the middle of a cast? The 2.1 Charges are gone: only the declared Magick and its Cast Tick are kept. */
export function castingState22(system) {
  const casting = system?.casting ?? {};
  return {active: !!text(casting.itemId), itemId: text(casting.itemId), castTick: Math.max(0, int(casting.castTick)), startTick: Math.max(0, int(casting.startTick))};
}

/** May the Magick resolve on this Tick? Outside structured time (no Cast Tick recorded) it resolves whenever the table says the time has passed. */
export const castReady22 = (state, tick) => !state?.castTick || tick === null || tick === undefined || int(tick) >= state.castTick;

/** The Casting Check of an Unopposed / Utility Magick against DEMAND = number of Mudras. */
export function castCheck22(strikes, demand) {
  const need = Math.max(1, int(demand)), got = Math.max(0, int(strikes));
  return {success: got >= need, strikes: got, demand: need, short: Math.max(0, need - got)};
}

/** Flame spent when the Magick resolves. `push` is the +1 Flame that carries a failed Unopposed Check; a fizzle spends nothing. */
export function castCost22(profile, {push = false, fizzle = false} = {}) {
  if (fizzle) return {burn: 0, install: 0};
  return {burn: Math.max(0, int(profile?.burn)) + (push ? PUSH_FLAME_22 : 0), install: Math.max(0, int(profile?.install))};
}

/** p.282 Countermagick: opposed MND + Cultivation on the Cast Tick. The countermagicker must win; a tie leaves the Magick standing.
 *  When it unravels the caster "burns the required Flame anyway": Burn and Install costs are both burnt, and nothing is Installed. */
export function counterResult22(casterStrikes, counterStrikes, profile) {
  const unravels = Math.max(0, int(counterStrikes)) > Math.max(0, int(casterStrikes));
  return {unravels, burn: unravels ? Math.max(0, int(profile?.burn)) + Math.max(0, int(profile?.install)) : 0};
}

/** p.281: what breaks concentration, "dropping the Magick immediately without spending Flame". */
export const CAST_BREAKS_22 = Object.freeze({trueDamage: "suffering true damage", stunned: "being Stunned", hand: "a Hand Controlled", silenced: "being silenced", choice: "letting it go"});
export const breaksCasting22 = reason => Object.hasOwn(CAST_BREAKS_22, reason);

/** While casting, Basic Move is halved (rounded down, never below 0). */
export const castingMove22 = basic => Math.max(0, Math.floor(Math.max(0, Number(basic) || 0) / 2));
