// Rules 2.1 (from 0.2.13: the 2.1 Alpha, 56 pp.; earlier: the Red Kalpa Manuscript). Pure helpers, independent of Foundry
// for deterministic testing. Older page references use the manuscript's PDF page numbers; "Alpha p." marks the 2.1 Alpha.
// The 2.0.3 rules never import this module.

import {mealActive22, activeBuffs22, mealHp22, hygieneTier22, HUNGRY_22, RUINED_22} from "./survival22.mjs?v=0.4.0";

export const RULES_SETTING = "rulesVersion";
export const RULES_CHOICES = Object.freeze({"2.1": "2.2 — current rulebook (default)", "2.1-book": "2.1 — the rulebook before it", "2.0": "2.0.3 — retired rulebook (needs its module)"});

// p.5: six Cores replace the six 2.0 Cultivations, one to one. The 2026-11 test run renamed Voice to Face and
// Spirit to Heart (the 2.1 sect spoilers already print FACE and HEART). The data keys stay voc and spi.
export const CORES = Object.freeze({
  phy: {label: "Physique", abbr: "PHY", from: "vio", aliases: [], text: "How well built the body is and the ability to move it."},
  mot: {label: "Motorics", abbr: "MOT", from: "grc", aliases: [], text: "Movement, coordination, body balance, and general locomotion."},
  mnd: {label: "Mind", abbr: "MND", from: "dia", aliases: [], text: "Raw intellectual and rational capacity and reasoning."},
  wit: {label: "Wits", abbr: "WIT", from: "sav", aliases: [], text: "Reaction speed, quickness of thinking, and awareness."},
  voc: {label: "Face", abbr: "FAC", from: "wrd", aliases: ["Voice", "VOC", "Word"], text: "Charisma, charm, likability, and inherent magnetism."},
  spi: {label: "Heart", abbr: "HRT", from: "spi", aliases: ["Spirit", "SPI"], text: "Irrationality, emotional intelligence, feeling, and instinct."}
});
export const CORE_KEYS = Object.freeze(Object.keys(CORES));
/** Maps a 2.0 Cultivation key (vio, grc, …) to its 2.1 Core key. */
export const CORE_FROM_20 = Object.freeze(Object.fromEntries(Object.entries(CORES).map(([key, core]) => [core.from, key])));

// pp.77–85: the 30 basic Cultivations, rated 0–5 Stars. `core` is a convenience default for the
// roll dialog only; the table chooses the Core that fits the action (p.5).
export const CULTIVATIONS_21 = Object.freeze({
  adamance: {label: "Adamance", core: "phy", page: "2.2 p.30", text: "Resistance, endurance, perseverance; hunger, thirst, heat, cold, sleeplessness."},
  aestheticGlossolalia: {label: "Aesthetic Glossolalia", core: "voc", page: "2.2 p.30", text: "Expression and art: writing, music, image, movement, performance."},
  beastShrine: {label: "Beast Shrine", core: "phy", page: "2.2 p.30", text: "Close-range violence, weapons, pugilism, grappling, guarding."},
  bleedingHeart: {label: "Bleeding Heart", core: "voc", page: "2.2 p.30", text: "Empathy; appeal to emotions, understand feelings."},
  chronicle: {label: "Chronicle", core: "mnd", page: "2.2 p.31", text: "Academia, history, literature, philosophy; scholarly research."},
  concreteAnalysis: {label: "Concrete Analysis", core: "wit", page: "2.2 p.31", text: "Investigation, evidence, reconstructing events."},
  cultOfPersonality: {label: "Cult of Personality", core: "voc", page: "2.2 p.31", text: "Presence, charisma, speeches, commanding attention."},
  cyberneticHaruspex: {label: "Cybernetic Haruspex", core: "mnd", page: "2.2 p.31", text: "The Intrajala: programming, networks, machine interfaces."},
  dialectics: {label: "Dialectics", core: "mnd", page: "2.2 p.32", text: "Logic, syllogism, philosophy, mathematics, contradictions."},
  espionage: {label: "Espionage", core: "wit", page: "2.2 p.32", text: "Spycraft, surveillance, operational security."},
  handEye: {label: "Hand-Eye Coordination", core: "mot", page: "2.2 p.32", text: "Dexterity, sleight of hand, locks, aiming guns and bows."},
  machinePhysics: {label: "Machine Physics", core: "mnd", page: "2.2 p.32", text: "Engineering; diagnosing, repairing, modifying machines."},
  mandateOfHeaven: {label: "Mandate of Heaven", core: "mnd", page: "2.2 p.32", text: "Law: national, international, and (at 5 Stars) Cosmic."},
  manualLabor: {label: "Manual Labor", core: "phy", page: "2.2 p.33", text: "Work, fabrication, toil, construction, maintenance."},
  materialGnosis: {label: "Material Gnosis", core: "mnd", page: "2.2 p.33", text: "Sciences and natural philosophy; experiment and measurement."},
  mechanizedSeance: {label: "Mechanized Seance", core: "mot", page: "2.2 p.33", text: "Flight and spacecraft operation; Mobile Armors."},
  organizing: {label: "Organizing", core: "mnd", page: "2.2 p.33", text: "Organization, mobilization, logistics, budgets."},
  pavementSutra: {label: "Pavement Sutra", core: "wit", page: "2.2 p.33", text: "Street-smarts: lodgings, work, passage, rumors."},
  peripheralOracle: {label: "Peripheral Oracle", core: "wit", page: "2.2 p.34", text: "Senses: observation, listening, searching."},
  plutomancy: {label: "Plutomancy", core: "mnd", page: "2.2 p.34", text: "Economics, value, class relations, finance."},
  primevalMind: {label: "Primeval Mind", core: "wit", page: "2.2 p.34", text: "Survival: foraging, tracking, shelter, weather, beasts."},
  pulitika: {label: "Pulitika", core: "mnd", page: "2.2 p.34", text: "Politics, power, the art of war."},
  shadowPraxis: {label: "Shadow Praxis", core: "mot", page: "2.2 p.34", text: "Stealth: concealment, quiet movement, stalking."},
  spitInTheFace: {label: "Spit In The Face Of God", core: "voc", page: "2.2 p.34", text: "Lying, bluffing, socializing, reading behavior."},
  stillness: {label: "Stillness", core: "spi", page: "2.2 p.35", text: "Composure, meditation, deliberate action under duress."},
  succorTriage: {label: "Succor and Triage", core: "mnd", page: "2.2 p.35", text: "Medicine: first aid, diagnosis, treatment, surgery."},
  susurration: {label: "Susurration", core: "spi", page: "2.2 p.35", text: "Spiritual perception of xenolifeforms and anomalies."},
  thewsSinews: {label: "Thews And Sinews", core: "phy", page: "2.2 p.36", text: "Athletics: running, climbing, swimming, lifting."},
  weaponOfCritique: {label: "Weapon of Critique", core: "voc", page: "2.2 p.36", text: "Rhetoric and argument; debating, explaining ideas."},
  wheelCommunion: {label: "Wheel Communion", core: "mot", page: "2.2 p.36", text: "Land and near-surface vehicles; cycles, skeiners."}
});
export const CULTIVATION_KEYS_21 = Object.freeze(Object.keys(CULTIVATIONS_21));
export const MAX_STARS = 5;

// Rules 2.2 pp.95-102: the 36 d66 starting Assets (codes 11–66) with their Star ranges and pages.
export const ASSETS_21 = Object.freeze({
  debt: {code: "11", label: "Debt", min: 1, max: 5, page: 95},
  capital: {code: "12", label: "Capital", min: 1, max: 5, page: 95},
  jadeComplexion: {code: "13", label: "Jade Complexion Beauty", min: 1, max: 3, page: 96},
  wroughtLimb: {code: "14", label: "Wrought Limb", min: 1, max: 5, page: 96},
  standing: {code: "15", label: "Standing", min: 1, max: 5, page: 96},
  reputation: {code: "16", label: "Reputation", min: 1, max: 5, page: 96},
  loomAccess: {code: "21", label: "Loom Access", min: 2, max: 5, page: 97},
  mountainFrame: {code: "22", label: "Mountain Frame", min: 1, max: 3, page: 97},
  ghostEar: {code: "23", label: "Ghost Ear", min: 1, max: 3, page: 97},
  patron: {code: "24", label: "Patron", min: 1, max: 5, page: 98},
  intraIntBond: {code: "25", label: "Intra-Int Bond", min: 3, max: 3, page: 98},
  hollowConscience: {code: "26", label: "Hollow Conscience", min: 1, max: 3, page: 98},
  sheerStoneHeart: {code: "31", label: "Sheer Stone Heart", min: 1, max: 3, page: 98},
  intriguist: {code: "32", label: "Intriguist", min: 1, max: 3, page: 98},
  rawNerve: {code: "33", label: "Raw Nerve", min: 1, max: 3, page: 99},
  narcissus: {code: "34", label: "Narcissus", min: 1, max: 3, page: 99},
  ironHand: {code: "35", label: "Iron Hand", min: 1, max: 3, page: 99},
  anvilHead: {code: "36", label: "Anvil Head", min: 1, max: 3, page: 99},
  springTendonLegs: {code: "41", label: "Spring-Tendon Legs", min: 1, max: 3, page: 99},
  pythonGrip: {code: "42", label: "Python Grip", min: 2, max: 2, page: 99},
  beastlyClaws: {code: "43", label: "Beastly Claws", min: 1, max: 3, page: 99},
  venomGlands: {code: "44", label: "Venom Glands", min: 1, max: 3, page: 100},
  hummingbirdPulse: {code: "45", label: "Hummingbird Pulse", min: 3, max: 3, page: 100},
  thirdEyeOpen: {code: "46", label: "Third Eye Open", min: 1, max: 1, page: 100},
  spineTerminalPort: {code: "51", label: "Spine Terminal Port", min: 2, max: 2, page: 100},
  tacticianSoul: {code: "52", label: "Tactician Soul", min: 2, max: 2, page: 100},
  shadowPersonality: {code: "53", label: "Shadow Personality", min: 1, max: 3, page: 100},
  adamantWill: {code: "54", label: "Adamant Will", min: 1, max: 3, page: 100},
  archivalMemory: {code: "55", label: "Archival Memory", min: 1, max: 3, page: 100},
  sleeplessSoul: {code: "56", label: "Sleepless Soul", min: 1, max: 5, page: 101},
  gutterTongue: {code: "61", label: "Gutter Tongue", min: 1, max: 3, page: 101},
  armory: {code: "62", label: "Armory", min: 1, max: 3, page: 101},
  house: {code: "63", label: "House", min: 1, max: 5, page: 101},
  kin: {code: "64", label: "Kin", min: 1, max: 5, page: 102},
  reincarnationInsurance: {code: "65", label: "Reincarnation Insurance", min: 2, max: 5, page: 102},
  land: {code: "66", label: "Land", min: 3, max: 5, page: 102},
  // Printed in 2.1 (pp.215, 217) but not in 2.2; kept so Assets already on characters stay valid.
  wallflower: {code: "", label: "Wallflower", min: 1, max: 3, page: null, legacy: true},
  cargoLineSlot: {code: "", label: "Cargo Line Slot", min: 1, max: 5, page: null, legacy: true},
  // No longer printed in the 2.1 book (2.1 Alpha, pp.46-48); kept so Assets already on characters stay valid.
  longCon: {code: "", label: "Long Con", min: 1, max: 3, page: null, legacy: true},
  karmicAgent: {code: "", label: "Karmic Agent", min: 1, max: 3, page: null, legacy: true},
  compartmentalMind: {code: "", label: "Compartmental Mind", min: 1, max: 3, page: null, legacy: true},
  custom: {code: "", label: "Custom / other", min: 0, max: 5, page: null}
});

// p.31: hit locations, mapped to a d6.
export const PARTS = Object.freeze({
  rleg: {label: "Right Leg", d6: 1, limb: true},
  lleg: {label: "Left Leg", d6: 2, limb: true},
  rarm: {label: "Right Arm", d6: 3, limb: true},
  larm: {label: "Left Arm", d6: 4, limb: true},
  torso: {label: "Torso", d6: 5, limb: false},
  head: {label: "Head", d6: 6, limb: false}
});
export const PART_KEYS = Object.freeze(Object.keys(PARTS));
// Rules 2.2 p.54: each Part has [5 + PHYS + SIDHI] HP. (2.1 playtest, 2026-11-15: 7 + PHYS + Sidhi; Red Kalpa Manuscript p.14: 3 + PHYS.)
export const BASE_PART_HP = 5;

// 2.1 playtest Sects (2026-11-06) renamed every Sect Cultivation. Older names (and the Alpha's own names, p.56)
// still count for Licenses and formulas, so existing characters keep their Esoteric Cultivations.
export const SECT_CULTIVATIONS_21 = Object.freeze({
  "Demon Body": ["Devil Tiger Blade", "Devil Body"],
  "Devil Beast": ["Liver Eating", "Shadow Beast"],
  "Sky Dragon": ["Heaven Raving Dragon"],
  "Black Sorcery": ["Eskaton Magick", "Eskaton Sorcery"],
  "Internal Elixir": [],
  "Solar Bow": ["Sun Piercing Killing Wind", "Sun-Piercing Killing Wind"],
  "White Sorcery": [],
  "Astral": ["Astral Cultivation"],
  "Divine Communion": [],
  "Vajra Fist": ["Dog Laughs At God"],
  "Red Gun": ["Fire Lancing"],
  "Sword Dialectics": [],
  "Techgnosis": ["Techgnosticism"],
  "Immortal Science": ["The Immortal Science"],
  "Sage Body": ["Great Sage Style"],
  "Spirit Binding": [],
  "Sound Law": [],
  "Dual Cultivation": ["Dual"],
  // 2.1 rulebook (2026-11-16): Luciferian and Metomian.
  "Consummate Lie": [],
  "Black Mace": []
});
export const partFromD6 = roll => PART_KEYS.find(key => PARTS[key].d6 === roll) ?? null;

// pp.13, 32–36: states that alter Checks or Openings. Kept separate from the 2.0 conditions.
export const CONDITIONS_21 = Object.freeze({
  bleeding: {label: "Bleeding", page: "2.2 p.232", text: "A Bleeding Part loses [10 - Physique] HP (at least 1) after a minute and gives -1 to physical Checks. Does not stack on the same Part, but each Bleeding Part adds its -1 penalty."},
  offBalanced: {label: "Off-Balanced", page: "2.2 p.232", text: "-2 on the next Check in a KILL THE BUDDHA, and cannot deal counter-damage (lasts until the next turn ends). From Onslaught, Volley, a Feint, or the end of a Flurry."},
  control: {label: "Control", page: "2.2 p.230", text: "A Part is grappled or pinned and cannot be moved (which Part is noted when the Control is set). Breaking free costs an Action, or the Fiction."},
  stunned: {label: "Stunned", page: "2.2 p.238", text: "READY is pushed back 3 Ticks. For those Ticks: no Acts or voluntary movement, any Magick being cast breaks, all Installed Flame drops, and defense dice in a KILL THE BUDDHA are halved. Does not stack. From a failed Stun Check (Demand 3 Heart + Adamance, 2.2 p.235)."},
  knockdown: {label: "Knocked Down", page: "2.2 p.237", text: "Move only 2 m/s and -2 to Checks until you get up."},
  juggled: {label: "Juggled", page: "2.2 p.236", text: "Airborne: keeps the Act, but has no stable footing and no control of its trajectory; cannot do anything that needs either without support or a fitting technique. Falls 1 m per Tick."},
  burning: {label: "Aflame", page: "2.2 p.265", text: "Whole body, not per Part: 1 blast damage to a random Part every Tick; -1 to all Checks. Putting it out takes an Action and a fitting Check; water ends it. Inferno (burning oil, thermite, lava, magick fire): 2 blast damage per second, only drowned or starved of fuel."},
  suppressed: {label: "Suppressed", page: "Alpha p.10", text: "Pinned by Suppression Fire: duck into cover or run out of the area; no other action for 3 seconds or until the Cut ends."},
  samadhi: {label: "Samadhi", page: "2.2 p.205", text: "+2 dice to all Checks; ignores Bleeding, Winded, Fatigue and Off-Balanced (encumbrance, terrain, darkness and the like still apply); heals 1 Burnt Flame on first entering it, once a day; Samadhi effects of Yantras are open. Flow lasts 10 Ticks, Concentration up to a minute, Violence 10 Ticks."},
  drunk: {label: "Drunk", page: "2.2 p.261", text: "-2 to Checks until sober."},
  hangover: {label: "Hungover", page: "2.2 p.260", text: "After a bender, a failed Demand 3 (4) PHYS + Adamance Check: -1 to all Checks until the Day ends."},
  deviation: {label: "Sidhi Deviation", page: "2.2 p.204", text: "Every Cultivation falls to 1; learned Magicks and Technicks cannot be used."}
});

// KILL THE BUDDHA damage types, chosen by weapon at the point of damage. Rules 2.2 p.232: Pierce ignores 1 Soak (was 2), Blast ignores 2 (was all).
export const DAMAGE_TYPES_21 = Object.freeze({
  cut: {label: "Cut", text: "Inflicts Bleeding on the Part when it takes damage.", bleeds: true},
  crush: {label: "Crush", text: "Reduces the Part's Soak by 1 after dealing damage.", reduceSoak: 1},
  pierce: {label: "Pierce", text: "Ignores 1 Soak.", ignoreSoakUpTo: 1},
  blast: {label: "Blast", text: "Ignores 2 Soak and reduces the Part's Soak by 1 after dealing damage.", ignoreSoakUpTo: 2, reduceSoak: 1},
  true: {label: "True", text: "Ignores all Soak.", ignoreSoak: true}
});
export const DAMAGE_TYPE_KEYS = Object.freeze(Object.keys(DAMAGE_TYPES_21));

/** Translate a 2.1 damage type into applyPartDamage options plus the after-effects the caller applies
 *  (reduceSoak → lower the Part's Soak; bleeds → set the Bleeding condition). Unknown type → plain damage. */
export function damageOptions21(type) {
  const spec = DAMAGE_TYPES_21[type] ?? {};
  return {ignoreSoak: !!spec.ignoreSoak, ignoreSoakUpTo: int(spec.ignoreSoakUpTo), reduceSoak: int(spec.reduceSoak), bleeds: !!spec.bleeds};
}

export const ATTACHMENT_STRENGTHS = Object.freeze({1: "Held", 2: "Firm", 3: "Heart"});

const int = value => Math.trunc(Number(value) || 0);
const stars = value => Math.max(0, Math.min(MAX_STARS, int(value)));

/** KTB 2.1 "Finding an Opening": 7 example maneuvers, each a contested Check (initiator vs target).
 *  `weapon: true` rolls the attacker's WEAPON pool (Core/Cultivation from the weapon); otherwise the
 *  initiator rolls `atkCore` + `atkSkill`. `emptyHand` is an unarmed check (Physique + Beast Shrine —
 *  the Empty Hand profile; the manuscript writes "EMPTY HAND CHECK" without naming the Core/Cultivation).
 *  `defCore` + `defSkill` is the target's opposed pool. */
export const MANEUVERS_21 = Object.freeze({
  onslaught: {label: "Onslaught", range: "melee", weapon: true, symmetric: true, defCore: "wit", defSkill: "beastShrine",
    text: "Win: force the loser up to 2 m (winner's choice) and may follow, staying within 1 m. The loser is Off-Balanced until the next turn ends."},
  volley: {label: "Volley", range: "ranged", weapon: true, ammo: 1, auto: true, defCore: "wit", defSkill: "thewsSinews",
    text: "Win: the target moves up to half Basic Move, or is Off-Balanced (winner's choice). [AUTO]: spend up to 3 more Ammo for 3 more dice."},
  analyze: {label: "Analyze", range: "any", atkCore: "mnd", atkSkill: "concreteAnalysis", defCore: "voc", defSkill: "beastShrine",
    text: "Win: the target reveals a weakness — +2 on the analyzer's next KILL THE BUDDHA against them."},
  feint: {label: "Feint", range: "melee", atkCore: "wit", atkSkill: "beastShrine", altCore: "voc", defCore: "wit", defSkill: "beastShrine",
    text: "WIT or FAC + Beast Shrine (the book also prints \"Line in the Face of God\"). Win: +2d on the feinter's next KILL THE BUDDHA against the target."},
  control: {label: "Control", range: "melee", emptyHand: true, aimed: true, atkCore: "phy", atkSkill: "beastShrine", defCore: "mot", defSkill: "thewsSinews",
    text: "Empty Hand Check, -1d against a Limb and -3d against the Head, vs MOT + Thews And Sinews. Win: Control a Limb; win by 2 Strikes to seize the Torso, by 3 the Head. A Controlled Part cannot move; breaking free costs an Act, or the Fiction."},
  throw: {label: "Throw", range: "melee", emptyHand: true, needsControl: true, atkCore: "phy", atkSkill: "beastShrine", defCore: "phy", defSkill: "thewsSinews",
    text: "After seizing a Part. Win: throw up to [Physique + leftover Strikes] m. Upward 3 m or more: airborne and Juggled. Downward: Knockdown."},
  disarm: {label: "Disarm", range: "melee", emptyHand: true, needsControl: true, atkCore: "phy", atkSkill: "beastShrine", defCore: "phy", defSkill: "thewsSinews",
    text: "After seizing a Part holding a weapon. Win: wrench the weapon away — fling it down, or toss it up to 3 m in any direction."}
});
export const MANEUVER_KEYS = Object.freeze(Object.keys(MANEUVERS_21));

/** Ticks (Rules 2.2 pp.24, 55): everyone has a Speed of 4 + Modifiers, never below 3. As revised 2026-12-01: an Act that
 *  triggers a Roll adds the full SPEED to the current Tick for the next READY; an Act that does not adds only 3 (see recovery22).
 *  (2.1: 7 - the higher of Wits / Mind.)
 *  The first two arguments are the Wits and Mind of the 2.1 rule; they are kept so callers need not change and are ignored.
 *  Note: distinct from the 2.0.x movement `speed` helper below. */
export const BASE_SPEED_22 = 4, MIN_SPEED_22 = 3;
export function ticksSpeed21(wit, mnd = 0, modifier = 0) { return Math.max(MIN_SPEED_22, BASE_SPEED_22 + int(modifier)); }
/** p.24: "If your ACT does not trigger a Roll, only add 3 to your current Tick ... Otherwise, add your full SPEED." A Dash is such an Act (p.25). */
export const QUICK_RECOVERY_22 = 3;
export const recovery22 = (speed, rolled = true) => rolled ? Math.max(MIN_SPEED_22, int(speed)) : QUICK_RECOVERY_22;
/** p.24 FLASH: "Your first Flash is free. However, for every Flash after the first, burn an accumulating +1 Flame", until 8 hours of sleep.
 *  `used` is how many Flashes were made since then: 0 -> free, 1 -> 1 Flame, 2 -> 2 Flame. */
export const flashCost22 = used => Math.max(0, int(used));
/** Flurry Overextension (Rules 2.2 p.231): when the Flurry ends, +1 Recovery per continuation on top of the normal Recovery.
 *  (2.1 p.117: +2 per continuation.) */
export function flurryReadyDelay21(speed, flurries) { return Math.max(0, int(speed)) + Math.max(0, int(flurries)); }

/** Resolves a contested maneuver from the two Strike counts. Pure: the chat layer applies conditions
 *  and renders the text. `margin` = leftover Strikes; `applyToDefender` is a condition to set on the
 *  target; `loserOffBalanced` names who is Off-Balanced for the symmetric Onslaught. */
export function maneuverOutcome21(key, atkStrikes, defStrikes, {physique = 0} = {}) {
  const spec = MANEUVERS_21[key];
  const a = Math.max(0, int(atkStrikes)), d = Math.max(0, int(defStrikes));
  const margin = a - d, win = margin > 0;
  const out = {margin, win, applyToDefender: null, loserOffBalanced: null, controlTier: null, throwDistance: null, summary: ""};
  if (!spec) return out;
  switch (key) {
    case "onslaught":
      if (margin > 0) { out.applyToDefender = "offBalanced"; out.loserOffBalanced = "defender"; out.summary = "Attacker wins: forces the target up to 2 m and may follow within 1 m; the target is Off-Balanced."; }
      else if (margin < 0) { out.loserOffBalanced = "attacker"; out.summary = "Target wins: the attacker is Off-Balanced and may be forced up to 2 m."; }
      else out.summary = "Tie: neither is forced off-balance.";
      break;
    case "volley":
      if (win) { out.applyToDefender = "offBalanced"; out.summary = "The target must move up to half Basic Move, or be Off-Balanced (winner's choice)."; }
      else out.summary = "Resisted: no movement, no Off-Balance.";
      break;
    case "analyze":
      out.summary = win ? "Weakness revealed: +2 on the attacker's next KILL THE BUDDHA against this target." : "Resisted: nothing revealed.";
      break;
    case "feint":
      out.summary = win ? "The feint lands: +2 on the attacker's next KILL THE BUDDHA against this target." : "Resisted: the feint is read.";
      break;
    case "control":
      if (win) { out.applyToDefender = "control"; out.controlTier = margin >= 3 ? "the Head" : margin >= 2 ? "the Torso" : "a Limb"; out.summary = `Control established on ${out.controlTier}.`; }
      else out.summary = "Resisted: no hold is seized.";
      break;
    case "throw":
      if (win) { out.throwDistance = Math.max(0, int(physique)) + margin; out.summary = `Thrown up to ${out.throwDistance} m. Upward 3 m or more: airborne and Juggled. Downward: Knockdown.`; }
      else out.summary = "Resisted: not thrown.";
      break;
    case "disarm":
      out.summary = win ? "The weapon is wrenched from the Controlled Part: fling it down, or toss it up to 3 m." : "Resisted: the grip holds.";
      break;
  }
  return out;
}

/** Total Stars held in an Asset key across the actor's Asset list. */
export function assetStars(assets = [], key) {
  return (assets ?? []).filter(asset => asset?.key === key).reduce((sum, asset) => sum + Math.max(0, int(asset.stars)), 0);
}

/** Assets as {key, stars} entries: Asset items plus any rows left in the older Asset list. */
export function allAssets21(system, items = []) {
  const owned = (items ?? []).filter(item => item?.type === "asset").map(item => ({key: item.system?.key ?? "custom", stars: int(item.system?.stars), name: item.name}));
  return [...(system?.assets ?? []), ...owned];
}

/** HP per Part: 5 + Physique + Sidhi Stage (Rules 2.2 p.54), plus Mountain Frame and Anvil Head. */
export function partMaximum(key, {bonus = 0, assets = [], physique = 0, sidhi = 0} = {}) {
  let max = BASE_PART_HP + Math.max(0, int(physique)) + Math.max(0, int(sidhi)) + int(bonus);
  const frame = assetStars(assets, "mountainFrame");
  if (key === "torso" && frame >= 1) max += 1;
  else if (PARTS[key]?.limb && frame >= 2) max += 1;
  else if (key === "head" && frame >= 3) max += 1;
  if (key === "head") {
    const anvil = assetStars(assets, "anvilHead");
    max += anvil >= 3 ? 2 : anvil >= 2 ? 1 : 0;
  }
  return Math.max(1, max);
}

/** Alpha p.11: a Part is Cleaved at the negative of half its maximum HP, rounded down (-2 for 5 HP). At least -1, so Disabled and Cleaved stay distinct. */
export const cleaveDepth = max => Math.max(1, Math.floor(Math.max(0, int(max)) / 2));

/** 0 HP disables a Part; reaching -[half its maximum, rounded down] cleaves it (Alpha p.11). Damage is stored, HP is derived. */
export function partState(max, damage) {
  const depth = cleaveDepth(max);
  const capped = Math.max(0, Math.min(max + depth, int(damage)));
  const hp = max - capped, cleaved = hp <= -depth;
  return {max, damage: capped, hp, cleaveAt: -depth, disabled: hp <= 0, cleaved, status: cleaved ? "Cleaved" : hp <= 0 ? "Disabled" : capped ? "Wounded" : "Whole"};
}

/** p.38/p.66: damage into an armoured Part removes Soak first. Crushing needs 2 Soak per point. */
export function applyPartDamage({max, damage = 0, soak = 0, barrier = 0}, amount, {crushing = false, ignoreSoak = false, soakPerPoint = null, ignoreSoakUpTo = 0} = {}) {
  const incoming = Math.max(0, int(amount));
  const cost = Math.max(1, int(soakPerPoint ?? (crushing ? 2 : 1)));
  // ignoreSoak ignores all Soak (TRUE/BLAST, Dagger Perfect); ignoreSoakUpTo ignores up to N (PIERCE = 2).
  const available = ignoreSoak ? 0 : Math.max(0, int(soak) - Math.max(0, int(ignoreSoakUpTo)));
  const absorbed = ignoreSoak ? 0 : Math.min(incoming, Math.floor(available / cost));
  const soakLoss = absorbed * cost;
  // Rules 2.2 p.234 BARRIER: temporary HP on the Part, taking damage after Soak and before HP.
  const barrierLoss = Math.min(Math.max(0, int(barrier)), incoming - absorbed);
  const before = partState(max, damage);
  const after = partState(max, before.damage + incoming - absorbed - barrierLoss);
  return {absorbed, soakLoss, barrierLoss, hpLoss: after.damage - before.damage, overflow: before.damage + incoming - absorbed - barrierLoss - after.damage,
    before, after, newlyDisabled: !before.disabled && after.disabled, newlyCleaved: !before.cleaved && after.cleaved};
}

/** pp.14, 31: one point heals per X days, X being the Part's current damage; doubled without rest and meals. */
export function healingDays(damage, {sheltered = true} = {}) {
  const current = Math.max(0, int(damage));
  if (!current) return {next: 0, full: 0};
  let full = 0;
  for (let d = current; d > 0; d--) full += d;
  const factor = sheltered ? 1 : 2;
  return {next: current * factor, full: full * factor};
}

/** pp.10, 94 (earlier manuscript): Speed = Physique + Wits + Peripheral Oracle + Stillness. Ticks use ticksSpeed21.
 *  Hummingbird Pulse no longer adds to Speed: it rolls the first READY d6 twice (2.1 rulebook p.216; see readyDice21). */
export function speed(system) {
  return int(system.cores?.phy) + int(system.cores?.wit) + int(system.skills?.peripheralOracle) + int(system.skills?.stillness)
    + int(system.speedBonus);
}

/** p.216 Hummingbird Pulse: roll the d6 at the start of a Structured Situation twice and take the better (lower, so earlier) result. */
export function readyDice21(assets = [], {earlyShift = false} = {}) {
  const dice = assetStars(assets, "hummingbirdPulse") > 0 ? "2d6kl1" : "1d6";
  // Rules 2.2 p.256 Early Shift (Garlic Fried Rice): -1 on the starting READY roll, minimum Tick 1.
  return earlyShift ? `max(${dice} - 1, 1)` : dice;
}

/** 2.1 book p.164: Morale maximum = 1 + Heart + Stillness, plus effects and equipped gear. */
export function moraleMaximum(system, gearBonus = 0) {
  return Math.max(0, 1 + int(system.cores?.spi) + int(system.skills?.stillness) + int(system.moraleBonus) + int(gearBonus));
}

/** p.63: Carry Limit = 10 kg + Physique × 10 kg. */
export function carryLimit(system) { return 10 + 10 * Math.max(0, int(system.cores?.phy)); }
/** 2.1 book p.182: carrying over the Carry Limit up to x2 is tier 2 (-2 Checks and Movement, +2 Speed), up to x3 tier 3, and so on. */
export function encumbrance21(carriedKg, limit, {ignoreFirst = false} = {}) {
  const kg = Number(carriedKg) || 0, cap = Math.max(1, Number(limit) || 0);
  const tier = kg > cap ? Math.max(2, Math.ceil(kg / cap)) : 0;
  // Rules 2.2 p.256 Hauler's Back (Boiled Taro): "Ignore the first tier of Overburden", the band up to x2 the Carry Limit.
  return ignoreFirst && tier === 2 ? 0 : tier;
}
/** Ticks timing for an actor (Rules 2.2 p.24): `speed` is the Base Speed of 4; `recovery` is SPEED = Base Speed + Speed Modifiers
 *  (the heavier SPD of the readied weapons, encumbrance, and the sheet's Speed modifier `system.speedBonus`), never below 3.
 *  It is added after every Act, and the first READY in a Structured Situation is d6 + that Speed. */
export function ticks21(system, {weaponSpd = 0, encumbrance = 0} = {}) {
  const speed = BASE_SPEED_22;
  const w = Math.max(0, int(weaponSpd)), e = Math.max(0, int(encumbrance)), modifier = int(system.speedBonus);
  return {speed, weaponSpd: w, encumbrance: e, modifier, recovery: Math.max(MIN_SPEED_22, speed + w + e + modifier)};
}

/** 2.1 book p.132: Basic Move = Motorics m/s, Dash = Motorics + Physique, Step = Basic Move / 2 (rounded down; the book's
 * example gives Motorics 2 a Step of 1 m); 3D movement at half. p.182 encumbrance: over the Carry Limit, up to x2 = -2 Movement
 * (and -2 Checks, +2 Speed), up to x3 = -3, and so on. Disabled legs, knockdown, Spring-Tendon Legs and the Movement bonus as before. */
export function movement(system, {disabledLegs = 0, carriedKg = 0, cutSeconds = 3, ignoreFirst = false} = {}) {
  const bonus = int(system.moveBonus) + assetStars(system.assets, "springTendonLegs");
  let basic = Math.max(0, int(system.cores?.mot)) + bonus;
  const notes = [];
  const over = Math.max(0, Number(carriedKg) - carryLimit(system));
  const overload = encumbrance21(carriedKg, carryLimit(system), {ignoreFirst});
  if (ignoreFirst && !overload && encumbrance21(carriedKg, carryLimit(system))) notes.push("Hauler's Back (Boiled Taro): the first tier of Overburden is ignored.");
  if (overload) {
    basic = Math.max(1, basic - overload);
    notes.push(`Encumbered: -${overload} m/s, -${overload} to all Checks, +${overload} Speed. No Lightness Technique.`);
  }
  if (disabledLegs >= 2) {
    basic = 0;
    notes.push("Both legs Disabled: crawl only.");
  } else if (disabledLegs === 1) {
    basic = Math.floor(basic / 2);
    notes.push("One leg Disabled: Movement halved.");
  }
  if (system.conditions21?.knockdown) {
    basic = Math.min(2, basic);
    notes.push("Knocked Down: 2 m/s until you get up.");
  }
  basic = Math.max(0, basic);
  const seconds = Math.max(1, int(cutSeconds));
  const dash = basic > 0 ? basic + Math.max(0, int(system.cores?.phy)) : 0;
  return {basic, dash, step: Math.floor(basic / 2), swim: Math.floor(basic / 2), perCut: basic * seconds, cutSeconds: seconds, notes, overloadKg: over, encumbrance: overload};
}

/** Automatic Check modifiers that follow from the character's state (pp.13–14, 32–35, 63; Alpha pp.16–17, 52–53). */
export function stateModifiers(system, {core = "", disabledTorso = false, encumbrance = 0, ktb = false, skill = "", social = false, kind = "", assets = system.assets} = {}) {
  const c = system.conditions21 ?? {};
  const meal = system.r21?.meal ?? {}, buffs = meal.buffs ?? [];
  let parts = [];
  // Rules 2.2 p.235: a Disabled Torso leaves you Winded, -1 to all Checks (earlier books: -4).
  if (disabledTorso) parts.push({label: "Torso Disabled (Winded)", value: -1, internal: true});
  // Rules 2.2 p.232: Off-Balanced is -2 on the next Check in a KILL THE BUDDHA.
  if (ktb && c.offBalanced) parts.push({label: "Off-Balanced", value: -2, internal: true});
  // Rules 2.2 p.315: carrying over the Carry Limit is -tier to all Checks (the hand-set Encumbered condition was removed in 0.3.16).
  if (int(encumbrance) > 0) parts.push({label: "Over Carry Limit", value: -int(encumbrance)});
  if (c.knockdown) parts.push({label: "Knocked Down", value: -2});
  if (c.drunk) parts.push({label: "Drunk", value: -2});
  if (c.burning) parts.push({label: "Aflame", value: -1});
  // Rules 2.2 p.257 Clotting Leaf (Kangkong): ignore the -1d from your first Bleeding Part.
  if (c.bleeding && ["phy", "mot"].includes(core) && !buffs.includes("kangkong")) parts.push({label: "Bleeding (physical Check)", value: -1, internal: true});
  // Rules 2.2 pp.219, 246: Basket food skipped: -1d on all physical Checks until two proper meals. p.258: a ruined meal, -1d until something proper.
  if (system.meal22?.hungry && ["phy", "mot"].includes(core)) parts.push({label: "Hungry (skipped Basket food)", value: HUNGRY_22.dice});
  if (system.meal22?.ruined) parts.push({label: "Ruined meal", value: RUINED_22.dice});
  // Rules 2.2 p.260: Hygiene is -1 / -3 / -5 dice on all Social Checks. It is an external reality: Samadhi does not remove it (p.205).
  if (social && int(system.r21?.hygiene?.dice)) parts.push({label: `Hygiene: ${system.r21.hygiene.label}`, value: int(system.r21.hygiene.dice)});
  // Meal Buffs (pp.256-257).
  if (buffs.includes("celery") && (((core === "mnd" || core === "spi") && skill === "stillness") || kind === "countermagick")) parts.push({label: "Clear Mind (Celery & Okra)", value: 1});
  if (buffs.includes("sardines") && kind === "stun") parts.push({label: "Salt-Grit (Sardines)", value: 1});
  if (buffs.includes("ampalaya") && kind === "deviation") parts.push({label: "Bitter Bile (Ampalaya)", value: 2});
  // Rules 2.2 p.260: Fatigue Levels (up to 6), -1 each. Sleepless Soul ignores up to its Stars (p.101); a Dragon-Kick Energy Can all of them (p.316).
  const fatigue = system.endure22?.ignoreFatigue ? 0 : Math.max(0, Math.min(6, int(system.fatigue)) - assetStars(assets, "sleeplessSoul"));
  if (fatigue) parts.push({label: "Fatigue", value: -fatigue, internal: true, fatigue: true});
  if (c.hangover) parts.push({label: "Hungover", value: -1, internal: true});
  const scorch = Math.max(0, int(system.scorch));
  if (scorch) parts.push({label: "Scorch", value: -scorch});
  const samadhi = !!c.samadhi;
  // Rules 2.2 p.205: Samadhi gives +2 dice and ignores internal pain and strain (Bleeding, Winded, Fatigue, Off-Balanced).
  // External realities (encumbrance, terrain, darkness) and everything else still apply. (Alpha p.53 ignored every penalty.)
  if (samadhi) parts = [...parts.filter(part => !part.internal), {label: "Samadhi (+2; pain and strain ignored)", value: 2}];
  return {total: parts.reduce((sum, part) => sum + part.value, 0), parts, ignorePenalties: false};
}

/** Alpha p.53 let Samadhi ignore every dice penalty. Rules 2.2 p.205 keeps external penalties, so stateModifiers no longer asks for this. */
export const withoutPenalties = (mods, ignore) => ignore ? mods.filter(mod => mod.value >= 0) : mods;

/** Rules 2.2 p.205 Flow: rolling 3 Strikes over the Demand enters Samadhi for 10 Ticks. */
export const entersFlow = (strikes, demand) => int(strikes) >= int(demand) + 3;

/** p.5: Core + Cultivation. Nonpositive pools keep the 2.0 two-dice keep-lowest fallback (see p.13's "0 Check"). */
export function checkFormula21(pool) {
  if (!Number.isSafeInteger(pool)) throw new TypeError("Dice pool must be an integer.");
  return pool <= 0 ? "2d6kl1cs>=4" : `${pool}d6cs>=4`;
}

/** Opening rank of one KILL THE BUDDHA die (2026-11-14 engine change): 1–3 Whiff, 4–5 Quick, 6 Solid. No die yields Perfect; Perfects come only from fusing two Solids. */
export function openingRank(value) {
  if (!Number.isInteger(value) || value < 1 || value > 6) throw new RangeError("Expected d6 results.");
  return value === 6 ? "solid" : value >= 4 ? "quick" : "whiff";
}

/** KILL THE BUDDHA Openings. `strikes` still counts dice of 4+ (Shoot Demand, random hit locations); `total` counts every Opening. */
export function openings(results = []) {
  const counts = {whiff: 0, quick: 0, solid: 0, perfect: 0};
  for (const value of results) counts[openingRank(value)]++;
  return {...counts, strikes: results.filter(value => value >= 4).length, total: counts.quick + counts.solid + counts.perfect};
}

/** p.25: two Openings of the same rank may fuse into one of the next rank; at most one extra Perfect this way. */
export function fusionOptions({quick = 0, solid = 0, perfect = 0} = {}) {
  return {quickToSolid: Math.floor(quick / 2), solidToPerfect: Math.min(1, Math.floor(solid / 2)), perfect};
}

/** RK p.17 Gambits: one predetermined Opening per die, in the repeating sequence Quick → Quick → Solid → Perfect (minimum one). */
export function staticOpenings(pool) {
  const dice = Math.max(1, Math.max(0, int(pool)));
  const counts = {whiff: 0, quick: 0, solid: 0, perfect: 0};
  for (let i = 0; i < dice; i++) counts[["quick", "quick", "solid", "perfect"][i % 4]]++;
  return {...counts, strikes: counts.solid + counts.perfect, total: dice};
}

/** p.29: ranged distance penalties, and -4 beyond the weapon's range. */
export function rangePenalty(distance, weaponRange = Infinity) {
  const d = Number(distance);
  if (!Number.isFinite(d) || d < 0) return {value: 0, label: "Distance not entered"};
  let value = d <= 15 ? 0 : d <= 30 ? -1 : d <= 60 ? -2 : d <= 120 ? -3 : d <= 240 ? -4 : d <= 400 ? -5 : -5 - Math.ceil((d - 400) / 100);
  const beyond = Number.isFinite(Number(weaponRange)) && d > Number(weaponRange);
  if (beyond) value -= 4;
  return {value, beyond, label: `${d} m${beyond ? " (beyond weapon range, -4)" : ""}`};
}

/** pp.22, 29, 64–67: how a measured target distance relates to the weapon's Reach or Firefight range. */
export function targetReach(profile, distance) {
  const d = distance === null || distance === "" ? NaN : Number(distance);
  if (!Number.isFinite(d) || d < 0) return {distance: null, penalty: 0, label: "distance unknown", warning: ""};
  const rounded = Math.round(d * 10) / 10;
  if (profile?.ranged) {
    const band = rangePenalty(rounded, profile.range);
    return {distance: rounded, penalty: band.value, label: `${rounded} m · range ${band.value >= 0 ? "+" : ""}${band.value}`, warning: band.beyond ? `beyond weapon range ${profile.range} m` : ""};
  }
  const reach = Number(profile?.range ?? 1);
  return {distance: rounded, penalty: 0, label: `${rounded} m`, warning: rounded > reach ? `beyond Reach ${reach} m` : ""};
}

/** pp.29–30: Shoot, Burst (+Rate dice), Full Auto (+Rate × 3 dice). Burst/Full Auto require AUTO and ≤30 m. */
export function firingMode(mode, {rate = 1, auto = false, distance = null} = {}) {
  const r = Math.max(1, int(rate));
  if (mode === "shoot") return {dice: 0, shots: null, random: false, label: "Shoot"};
  if (!auto) throw new Error("Burst and Full Auto require a weapon with the AUTO mod.");
  if (distance !== null && distance !== "" && Number(distance) > 30) throw new Error("Burst and Full Auto only work within 30 m.");
  if (mode === "burst") return {dice: r, shots: r, random: true, label: `Burst (+${r} dice)`};
  if (mode === "full") return {dice: r * 3, shots: r * 3, random: true, label: `Full Auto (+${r * 3} dice)`};
  throw new Error("Unknown firing mode.");
}

// 2.1 book pp.192–195: Grips, Profiles, Modifiers, Material Grades and Affinities. Damage is a Core plus the Profile's bonus (Empty Hand deals PHYS).
export const GRIPS = Object.freeze({hilt: {label: "Hilt", mods: 2}, haft: {label: "Haft", mods: 3}, riser: {label: "Riser", mods: 3}, stock: {label: "Stock", mods: 2}});
export const PROFILES = Object.freeze({
  empty: {spd: 0, label: "Empty Hand", grip: null, core: "phy", skill: "beastShrine", range: 1, ranged: false, dmgCore: "phy", dmgAdd: 0, note: "Deals PHYS damage with no innate damage type (2.2 p.326); usually needed to establish Control."},
  dagger: {spd: 0, label: "Dagger", grip: "hilt", core: "mot", skill: "beastShrine", range: 1, ranged: false, dmgCore: "mot", dmgAdd: 0, note: "On a KILL, deal piercing damage to the Torso."},
  saber: {spd: 2, label: "Saber", grip: "hilt", core: "phy", skill: "beastShrine", range: 1, ranged: false, dmgCore: "phy", dmgAdd: 1, note: "+1 damage against Limbs."},
  sword: {spd: 1, label: "Sword", grip: "hilt", core: "phy", altCore: "mot", skill: "beastShrine", range: 1, ranged: false, dmgCore: "used", dmgAdd: 1, note: "Physique or Motorics + Beast Shrine; damage uses the same Core."},
  whip: {spd: 2, label: "Whip", grip: "hilt", core: "mot", skill: "thewsSinews", range: 3, ranged: false, dmgCore: "phy", dmgAdd: 0, note: "Farther reach, harder to wield."},
  bludgeon: {spd: 2, label: "Bludgeon", grip: "haft", core: "phy", skill: "beastShrine", range: 1, ranged: false, dmgCore: "phy", dmgAdd: 1, crushing: true, note: "Innate CRUSHING: soaking 1 damage costs 2 Soak."},
  cleaver: {spd: 2, label: "Cleaver", grip: "haft", core: "phy", skill: "beastShrine", range: 1, ranged: false, dmgCore: "phy", dmgAdd: 2, note: "x2 damage when chopping wood."},
  polearm: {spd: 2, label: "Polearm", grip: "haft", core: "phy", skill: "beastShrine", range: 3, ranged: false, dmgCore: "phy", dmgAdd: 1, note: "3 m reach."},
  shield: {spd: 0, label: "Shield", grip: "haft", core: "phy", skill: "beastShrine", range: 1, ranged: false, dmgCore: "phy", dmgAdd: 0, cover: "light", note: "Innate COVER: Light Cover while you are behind it (2.2 pp.326, 328)."},
  launcher: {spd: 1, label: "Launcher", grip: "haft", core: "mot", skill: "handEye", range: 20, ranged: true, dmgCore: "mot", dmgAdd: 0, note: "Slings, slingshots, slingstaffs."},
  bow: {spd: 2, label: "Bow", grip: "riser", core: "mot", skill: "handEye", range: 50, ranged: true, dmgCore: "mot", dmgAdd: 1, note: "Needs Physique 2+; requires Arrows."},
  crossbow: {spd: 2, label: "Crossbow", grip: "stock", core: "mot", skill: "handEye", range: 30, ranged: true, dmgCore: "mot", dmgAdd: 1, note: "Requires Bolts; silent."},
  handgun: {spd: 1, label: "Handgun", grip: "stock", core: "mot", skill: "handEye", range: 30, ranged: true, dmgCore: "mot", dmgAdd: 1, note: "Short bullets; revolvers by the bullet, 12-round magazines."},
  longgun: {spd: 2, label: "Longgun", grip: "stock", core: "mot", skill: "handEye", range: 100, ranged: true, dmgCore: "mot", dmgAdd: 2, note: "Always DOUBLEHAND; long gun bullets and magazines."}
});
export const WEAPON_MODS_21 = Object.freeze({
  auto: "AUTO — Suppression Fire; each Shoot uses 3 bullets",
  crushing: "CRUSHING — 2 Soak per damage soaked",
  great: "GREAT — two hands, x2 kg, +1 damage, +2 Speed modifier",
  colossal: "COLOSSAL — two hands, x4 kg, +2 damage, 2 m Knockback on damage, +3 Speed modifier",
  doublehand: "DOUBLEHAND — requires both hands",
  focus: "FOCUS — replaces Mudras",
  blaze: "BLAZE — 2-in-6 chance of Burning the target",
  artifact: "ARTIFACT — +1 damage, double Durability, +2 to Kill The Buddha",
  smashing: "SMASHING — triple damage against Durability",
  piercing: "PIERCING — damage ignores Soak",
  lacerating: "LACERATING — damage starts Bleeding in that Part",
  precise: "PRECISE — Kill The Buddha rerolls 1s, once",
  shock: "ELECTRIC — 1-in-6 chance of Stunning the target on contact",
  worn: "WORN — cannot be removed or disabled; no need to Ready",
  concealable: "CONCEALABLE — easily hidden",
  holy: "HOLY — +1 damage against INTRA-INTs",
  noetic: "NOETIC — damage goes to Morale instead of a Part",
  ritual: "RITUAL — +1 to Casting Checks while in one hand",
  almighty: "ALMIGHTY — damage cannot be lessened; Unblockable",
  thundering: "THUNDERING — heard up to 1 km",
  toxic: "TOXIC — delivers a Poison on any wound (three doses)",
  cover: "COVER — works as Light Cover while behind it",
  wall: "WALL — works as Heavy Cover while behind it",
  unblockable: "UNBLOCKABLE — a KILL THE BUDDHA with it cannot be Blocked",
  undodgeable: "UNDODGEABLE — a KILL THE BUDDHA with it cannot be Dodged",
  visceral: "VISCERAL — +1 damage against Parts without Soak"
});
// 2.1 book p.195: Affinities. A Refined or higher weapon can use the Affinity's Core for its Check, and then deals that Core's damage.
export const AFFINITIES_21 = Object.freeze({
  mighty: {label: "MIGHTY", core: "phy"}, razor: {label: "RAZOR", core: "mot"}, esoteric: {label: "ESOTERIC", core: "mnd"},
  arcane: {label: "ARCANE", core: "wit"}, lyrical: {label: "LYRICAL", core: "voc"}, psionic: {label: "PSIONIC", core: "spi"}
});
export const AFFINITY_KEYS = Object.freeze(Object.keys(AFFINITIES_21));
// 2.1 book p.195: Material Grades, BASE -> REFINED -> DIVINE -> IMMORTAL. Extra Mods and Durability are a note; base damage is applied.
export const GRADES_21 = Object.freeze({
  refined: {label: "Refined", damage: 0, text: "+1 Mod; x1.5 Durability"},
  divine: {label: "Divine", damage: 1, text: "+2 Mods; x2 Durability; +1 base damage"},
  immortal: {label: "Immortal", damage: 2, text: "+3 Mods; +2 base damage"}
});
export const GRADE_KEYS = Object.freeze(Object.keys(GRADES_21));
const CORE_ABBR = {phy: "PHYS", mot: "MOT", mnd: "MND", wit: "WIT", voc: "FAC", spi: "HRT"};

/** p.194 VISCERAL: +1 damage against Parts without Soak. */
export function visceralBonus21(visceral, soak) { return visceral && int(soak) <= 0 ? 1 : 0; }

/** p.194 MORPH X: the Profiles a weapon can morph into, from its comma-separated `morph` list, leaving out the Profile it has now. */
export function morphOptions21(r21 = {}) {
  const keys = String(r21?.morph ?? "").toLowerCase().split(/[^a-z]+/).filter(key => PROFILES[key] && key !== "empty");
  return [...new Set(keys)].filter(key => key !== r21?.profile);
}

/** The Cores a weapon's Check may be rolled with: the Profile's Core, its other Core (a Sword: Physique or Motorics, 2.2 p.326)
 *  and the Core of its Affinity (p.329). The damage follows the Core rolled, so the wielder has to be able to pick. */
export function weaponCores21(weapon) {
  const r21 = weapon?.r21 ?? {}, fallback = weapon?.weaponType === "ranged" ? "handgun" : "sword";
  const base = PROFILES[PROFILES[r21.profile] ? r21.profile : (weapon ? fallback : "empty")];
  return [...new Set([base.core, base.altCore, AFFINITIES_21[r21.affinity]?.core].filter(Boolean))];
}
/** The Core to offer first: the highest of the weapon's Cores (the Profile's own Core on a tie). */
export function bestWeaponCore21(weapon, cores = {}) {
  return weaponCores21(weapon).reduce((best, core) => int(cores?.[core]) > int(cores?.[best]) ? core : best);
}

/** Profile and modifiers for a weapon's 2.1 data; unconfigured weapons fall back to their 2.0 melee/ranged type.
 *  Pass the wielder's Cores (and the Core rolled, for Swords) to get the book's damage: Core + Profile bonus (book p.170). */
export function weaponProfile21(weapon, {cores = null, core = null} = {}) {
  const r21 = weapon?.r21 ?? {};
  const fallback = weapon?.weaponType === "ranged" ? "handgun" : "sword";
  const key = PROFILES[r21.profile] ? r21.profile : (weapon ? fallback : "empty");
  const base = PROFILES[key], mods = r21.mods ?? {};
  // p.195: when the Check is rolled with the Affinity's Core, the weapon deals that Core's damage.
  const affinity = AFFINITIES_21[r21.affinity] ?? null, viaAffinity = !!affinity && core === affinity.core;
  const dmgCore = viaAffinity ? affinity.core : base.dmgCore === "used" ? (["phy", "mot"].includes(core) ? core : base.core) : base.dmgCore;
  const grade = GRADES_21[r21.grade] ?? null;
  // Extra damage: the item's bonus, plus anything above the old flat base of 2 on weapons made before 0.2.15.
  let extra = int(r21.damageBonus) + Math.max(0, int(r21.damage ?? 2) - 2) + int(grade?.damage);
  let bonus = 0;
  const notes = [base.note];
  // GREAT grants FEROCIOUS (modifiers.mjs; 2.0 wires this too). A direct FEROCIOUS rating on the weapon still wins if higher.
  let ferocious = Math.max(0, int(r21.ferocious));
  // 2.1 rulebook p.194 (357-page edition): GREAT is +1 damage and +2 Speed modifier; COLOSSAL is +2 damage, 2 m Knockback and +3 Speed modifier.
  // The earlier "-1 to all violence Checks" is no longer printed.
  let spdMod = 0;
  if (mods.great) { extra += 1; spdMod = 2; ferocious = Math.max(ferocious, 1); notes.push("GREAT: +2 Speed modifier."); }
  if (mods.colossal) { extra += 2; spdMod = 3; notes.push("COLOSSAL: +3 Speed modifier; inflicts 2 m Knockback upon dealing damage."); }
  if (mods.artifact) { bonus += 2; extra += 1; }
  const crushing = !!mods.crushing || !!base.crushing;
  if (mods.crushing) notes.push("CRUSHING: soaking 1 damage costs 2 Soak.");
  if (mods.blaze) notes.push("BLAZE: 2-in-6 chance of Burning the target.");
  if (mods.piercing) notes.push("PIERCING: damage ignores Soak.");
  if (mods.lacerating) notes.push("LACERATING: damage starts Bleeding in that Part.");
  if (mods.precise) notes.push("PRECISE: 1s are rerolled once.");
  if (mods.shock) notes.push("ELECTRIC: 1-in-6 chance of Stunning the target on contact.");
  if (mods.visceral) notes.push("VISCERAL: +1 damage against Parts without Soak.");
  if (affinity) notes.push(`${affinity.label}: can use ${CORE_ABBR[affinity.core]} as its Core, and then deals ${CORE_ABBR[affinity.core]} damage.`);
  if (grade) notes.push(`${grade.label} grade: ${grade.text}.`);
  if (mods.holy) notes.push("HOLY: +1 damage against INTRA-INTs.");
  if (mods.noetic) notes.push("NOETIC: damage goes to Morale instead of a Part.");
  if (mods.almighty) notes.push("ALMIGHTY: damage cannot be lessened and is Unblockable.");
  if (mods.toxic) notes.push("TOXIC: delivers a Poison on any wound.");
  if (mods.unblockable) notes.push("UNBLOCKABLE: cannot be Blocked; Dodge instead.");
  if (mods.undodgeable) notes.push("UNDODGEABLE: cannot be Dodged; Block instead.");
  const cover = mods.wall ? "heavy" : (mods.cover || base.cover) ? "light" : "";
  if (mods.wall) notes.push("WALL: Heavy Cover while you are behind it.");
  else if (mods.cover) notes.push("COVER: Light Cover while you are behind it.");
  if (ferocious > 0) notes.push(`FEROCIOUS ${ferocious}: each 6 adds a die, up to ${ferocious}.`);
  // Without the wielder's Cores (item sheets, old callers) show the old flat figures: Empty Hand 1, weapons 2.
  const coreDamage = cores ? Math.max(0, int(cores[dmgCore])) + int(base.dmgAdd) : (key === "empty" ? 1 : 2);
  const damage = Math.max(0, coreDamage + extra);
  const add = int(base.dmgAdd) + extra;
  const damageText = `${viaAffinity ? CORE_ABBR[dmgCore] : base.dmgCore === "used" ? "PHYS/MOT" : CORE_ABBR[dmgCore]}${add ? ` + ${add}` : ""}`;
  // p.194 REACH X: +X m to the weapon's profile.
  const reach = Math.max(0, int(r21.reach));
  const range = (int(r21.range) > 0 ? int(r21.range) : base.range) + reach;
  if (reach) notes.push(`REACH ${reach}: +${reach} m.`);
  const morph = morphOptions21({...r21, profile: key});
  if (morph.length) notes.push(`MORPH: as an Action, becomes a ${morph.map(option => PROFILES[option].label).join(" / ")}.`);
  return {key, spd: int(base.spd) + spdMod, label: base.label, core: base.core, altCore: base.altCore ?? null, coreChoices: weaponCores21(weapon), dmgCore, skill: base.skill, range, ranged: base.ranged,
    bonus, damage, damageText, rate: Math.max(1, int(r21.rate) || 1), auto: !!mods.auto, crushing, piercing: !!mods.piercing, precise: !!mods.precise,
    ferocious, cover, unblockable: !!(mods.unblockable || mods.almighty), undodgeable: !!mods.undodgeable, visceral: !!mods.visceral, affinity: affinity ? r21.affinity : "", affinityCore: affinity?.core ?? null,
    grade: grade ? r21.grade : "", morph, notes: notes.filter(Boolean)};
}

/** Firefight (2.1 book pp.119, 122). Cover is a ranged-combat problem: each instance of ranged damage has a chance of hitting it. */
export const COVER_21 = Object.freeze({
  light: {label: "Light Cover", chance: 2, parts: 1, text: "Covers about a quarter of the target: each instance of ranged damage has a 2-in-6 chance of hitting cover; 1 Body Part cannot be hit."},
  heavy: {label: "Heavy Cover", chance: 4, parts: 3, text: "Covers three quarters of the target: each instance of ranged damage has a 4-in-6 chance of hitting cover; 3 Body Parts cannot be hit."},
  full: {label: "Full Cover", chance: 6, parts: 6, text: "A full-on attack is impossible until the cover is weakened or removed."}
});
/** Which d6 results hit the cover instead of the target: 1-2 for Light, 1-4 for Heavy. */
export function coverHits21(rolls, cover) {
  const chance = COVER_21[cover]?.chance ?? 0;
  return (rolls ?? []).map(value => int(value) >= 1 && int(value) <= chance);
}
/** Aim: +1 die per Tick spent Aiming, to a maximum of Motorics; you do not fire on the Tick you start, and cannot move. */
export function aimBonus21(ticks, motorics) { return Math.max(0, Math.min(int(ticks), Math.max(0, int(motorics)))); }
/** Shooting something outside the weapon's range has a 4-in-6 chance of going wide. */
export function outOfRange21(distance, range) { const d = Number(distance); return distance !== "" && distance !== null && Number.isFinite(d) && Number.isFinite(Number(range)) && d > Number(range); }
export function goesWide21(d6) { return int(d6) >= 1 && int(d6) <= 4; }
/** A halved KILL THE BUDDHA pool, rounded down: the target of an Ambush (p.124), or someone attacked while Casting Magick (p.119). */
export function halvedPool21(pool) { return Math.floor(Math.max(0, int(pool)) / 2); }

/** p.9: Sidhi Progression XP costs. Cultivations cap at 5 Stars. */
export function advancementCost(kind, currentRating) {
  const next = Math.max(0, int(currentRating)) + 1;
  if (kind === "core") return {next, xp: 5 * next};
  if (kind === "cultivation") {
    if (next > MAX_STARS) throw new Error("Cultivations can only be raised up to 5 Stars.");
    return {next, xp: 3 * next};
  }
  if (kind === "asset") return {next, xp: 4 * next};
  if (kind === "license") return {next: null, xp: 10};
  throw new Error("Unknown advancement.");
}

/** Book p.93: Suppression Fire needs a ranged weapon with AUTO (the Alpha's Rate 15+ still qualifies). */
export const canSuppress = profile => !!profile?.ranged && (!!profile.auto || int(profile.rate) >= 15);

// Rules 2.2 as revised 2026-12-01, p.231. When you KILL THE BUDDHA you choose a Part: a Controlled Part is +2d whatever the Part, the
// Torso +0d, a Limb -1d, the Head -3d. The winner deals weapon damage to the Part aimed at, +1 for each Net Strike after the first;
// a winning Defender damages a Random Part. (The first 2.2 printing bought Follow-Ups, PRESS / SPLIT / BREAK, with the extra Strikes.)
export const AIM_DICE_22 = Object.freeze({controlled: 2, torso: 0, limb: -1, head: -3});
/** Dice for the Part aimed at. An unknown or empty Part is the Torso's +0d. */
export function aimDice22(part, controlled = false) {
  if (controlled) return AIM_DICE_22.controlled;
  if (part === "head") return AIM_DICE_22.head;
  return PARTS[part]?.limb ? AIM_DICE_22.limb : AIM_DICE_22.torso;
}
/** "[WEAPON DAMAGE], and then +1 damage for each Net Strike after the first." 0 with no Net Strike. */
export const ktbDamage22 = (weaponDamage, net) => int(net) < 1 ? 0 : Math.max(0, int(weaponDamage)) + int(net) - 1;
/** Where the winner's damage lands: the Part the Attacker aimed at, or a Random Part when the Defender won. */
export const ktbLanding22 = (aimed, defenderWon = false) => defenderWon || !PARTS[aimed] ? "random" : aimed;
/** p.231: outside melee reach a ranged attack is defended with DODGE; BLOCK only in melee, Point-Blank (2 m) or by something special. */
export const POINT_BLANK_22 = 2;
export function blockNeedsSpecial22({ranged = false, distance = null, reach = 1} = {}) {
  if (!ranged || distance === null || distance === undefined || distance === "" || !Number.isFinite(Number(distance))) return false;
  return Number(distance) > Math.max(POINT_BLANK_22, Math.max(0, Number(reach) || 0));
}

/** Rules 2.2 p.205 Flow: 4 or more Net Strikes on a Conflict Check enters Samadhi for 10 Ticks. */
export const flowFromNet22 = net => int(net) >= 4;
export const SAMADHI_TICKS_22 = 10;
/** Rules 2.2 p.231: a Flurry is 1 Opener and up to 2 Continuations. */
export const FLURRY_CONTINUATIONS_22 = 2;
/** Rules 2.2 p.238: a failed Stun Check pushes READY back 3 Ticks. */
export const STUN_TICKS_22 = 3;

/** p.31: Heart + Adamance vs 2 + Disabled Parts, costing 1 Morale. */
export const incapacitationDemand = disabledParts => 2 + Math.max(0, int(disabledParts));

/** p.98: Magick Charges accumulate per Strike until they reach Potency. */
export function addCharges(current, strikes, potency) {
  const total = Math.max(0, int(current)) + Math.max(0, int(strikes));
  const goal = Math.max(1, int(potency) || 1);
  return total >= goal ? {charges: 0, unleashed: true, total} : {charges: total, unleashed: false, total};
}

/** Maps a 2.0 license prerequisite set onto the 2.1 Cores (VIO→PHY etc., p.5). */
export function qualifiesForLicense21(system, license) {
  const needs = license?.prerequisites ?? {};
  for (const [key, core] of Object.entries(CORE_FROM_20)) if (int(system.cores?.[core]) < int(needs[key])) return false;
  return int(system.sidhi) >= int(needs.sidhi);
}

/** 2.2 p.336 (2.1 p.202; BREAKAWAY, RETRIBUTIVE SCRIPT and MAGNETIC are the 2.2 wording): each Armor Piece can have one fitted Mod (Left and Right pieces separately; a garment covering several
 *  Parts fits only one). Even at Soak 0 an intact Mod still works. `limbs` Mods fit Arm / Torso / Leg pieces only. */
export const ARMOR_MODS_21 = Object.freeze({
  breakaway: {label: "BREAKAWAY", fits: "any", soak: 0, text: "When this Part is Controlled or Aflame, you may shed this armor piece immediately to break Control or extinguish Aflame on that Part."},
  sheathe: {label: "SHEATHE", fits: "limbs", soak: 0, text: "Conceals one designated hand tool or CONCEALABLE weapon; it can be drawn at any point."},
  reinforced: {label: "REINFORCED", fits: "any", soak: 1, text: "+1 Soak and doubled Durability."},
  silent: {label: "SILENT", fits: "any", soak: 0, text: "This Part does not make noise."},
  mourningLacquer: {label: "MOURNING LACQUER", fits: "any", soak: 1, text: "+1 Soak. When this armor reduces damage with its Soak, the attacker cannot Step on the next Tick.", onSoak: "the attacker cannot Step on the next Tick"},
  retributiveScript: {label: "RETRIBUTIVE SCRIPT", fits: "limbs", soak: 1, text: "+1 Soak. Once per Tick, when this armor's Soak reduces incoming melee damage, deal 1 Blast damage back to the attacker.", onSoak: "once per Tick, if this was melee damage, deal 1 Blast damage back to the attacker"},
  magnetic: {label: "MAGNETIC", fits: "any", soak: 1, text: "+1 Soak. Once per Tick, when this armor's Soak reduces damage from a metal or magnetic weapon, the attacker must pass DEMAND 2 PHYS + THEWS AND SINEWS or have their weapon Controlled by the armor until they spend an Act to wrench it free.", onSoak: "once per Tick, if the weapon was metal or magnetic, the attacker must pass DEMAND 2 PHYS + THEWS AND SINEWS or the weapon is Controlled by the armor until they spend an Act to wrench it free"},
  featherweight: {label: "FEATHERWEIGHT", fits: "any", soak: 0, text: "This Part's weight is halved."}
});
export const ARMOR_MOD_KEYS = Object.freeze(Object.keys(ARMOR_MODS_21));
/** Does the piece's Mod work on this Part? Only Parts the piece covers; Arm/Torso/Leg Mods never on the Head. */
export function armorModOn21(item, part) {
  const r21 = item?.system?.r21, mod = ARMOR_MODS_21[r21?.mod];
  if (!mod || !(int(r21.coverage?.[part]) > 0)) return null;
  return mod.fits === "limbs" && part === "head" ? null : r21.mod;
}

const PHYSICAL = ["weapon", "fashion", "gear", "accessory", "ammunition", "armor", "salvage"];
/** p.63: carried kilograms from item weights. Ammunition weight is per stack; other items multiply by quantity. */
export function itemWeight(items = []) {
  const total = items.filter(item => PHYSICAL.includes(item?.type)).reduce((sum, item) => {
    const kg = Math.max(0, Number(item.system?.r21?.weight) || 0) * (item.type !== "weapon" && item.system?.r21?.mod === "featherweight" ? 0.5 : 1);
    return sum + kg * (item.type === "ammunition" ? 1 : Math.max(0, Number(item.system?.quantity ?? 1) || 0));
  }, 0);
  return Math.round(total * 100) / 100;
}

/** Derived 2.1 values for an actor. `items` are plain item data ({type, system}). */
export function derive21(system, items = [], {now = null} = {}) {
  const worn = items.filter(item => item?.system?.equipped && item.system.r21 && item.type !== "weapon");
  // Rules 2.2 pp.256-258: a running meal adds Part HP and its Meal Buffs; p.260 Hygiene from the three parts and worn items.
  const mealOn = mealActive22(system.meal22, now), buffs = activeBuffs22(system.meal22, now);
  const meal = {active: mealOn, status: mealOn ? system.meal22.status : "", buffs, used: [...(system.meal22?.used ?? [])], fullBelly: mealOn ? int(system.meal22?.fullBelly) : 0,
    until: Number(system.meal22?.until) || 0, hungry: !!system.meal22?.hungry, ruined: !!system.meal22?.ruined, expired: !!system.meal22?.status && !mealOn};
  const always = [...new Set(worn.flatMap(item => [item.flags?.["10kswordsfoundry"]?.hygiene22?.always ?? []].flat()).filter(Boolean))];
  const hygiene = {...hygieneTier22(system.hygiene22 ?? {}, {always, covered: !!system.hygiene22?.covered, palate: buffs.includes("atchara")}), always};
  const taro = buffs.includes("taro");
  // Armor Mods (2.1 p.202): Reinforced, Mourning Lacquer, Retributive Script and Magnetic add +1 Soak to the Parts the piece covers.
  const modsOn = key => worn.map(item => armorModOn21(item, key)).filter(Boolean);
  const coverage = key => worn.reduce((sum, item) => sum + Math.max(0, int(item.system.r21.coverage?.[key])), 0) + modsOn(key).reduce((sum, mod) => sum + ARMOR_MODS_21[mod].soak, 0);
  const gearMorale = worn.reduce((sum, item) => sum + int(item.system.r21.morale), 0);
  const assets = allAssets21(system, items);
  system = {...system, assets};
  const parts = {};
  for (const key of PART_KEYS) {
    const stored = system.parts?.[key] ?? {};
    const max = partMaximum(key, {bonus: int(stored.hpBonus) + mealHp22(system.meal22, key, now), assets, physique: system.cores?.phy, sidhi: system.sidhi});
    const soakMax = Math.max(0, int(stored.soakBase)) + coverage(key);
    parts[key] = {...partState(max, stored.damage), label: PARTS[key].label, barrier: Math.max(0, int(stored.barrier)), soakMax, soak: Math.max(0, soakMax - Math.max(0, int(stored.soakLost))), armorMods: modsOn(key)};
  }
  const disabledLegs = ["rleg", "lleg"].filter(key => parts[key].disabled).length;
  const moraleMax = moraleMaximum(system, gearMorale);
  const itemKg = itemWeight(items), carriedKg = Math.round((itemKg + Math.max(0, Number(system.carriedKg) || 0)) * 100) / 100;
  const sidhi = Math.max(0, int(system.sidhi));
  return {parts, assets, flameMax: flameMaximum21(sidhi), meridians: openMeridians22(system).length, tempFlame: Math.max(0, int(system.tempFlame)), scorch: Math.max(0, int(system.scorch)), speed: speed(system), moraleMax, morale: Math.max(0, Math.min(moraleMax, int(system.morale?.value))),
    shattered: int(system.morale?.value) <= 0, carryLimit: carryLimit(system),
    itemKg, carriedKg, movement: movement(system, {disabledLegs, carriedKg, ignoreFirst: taro}), meal, hygiene,
    ticks: ticks21(system, {encumbrance: encumbrance21(carriedKg, carryLimit(system), {ignoreFirst: taro}),
      weaponSpd: Math.max(0, ...items.filter(item => item?.type === "weapon" && item.system?.equipped).map(item => weaponProfile21(item.system).spd))}),
    disabled: PART_KEYS.filter(key => parts[key].disabled)};
}

export {stars as clampStars};

/** Rules 2.2 pp.54, 199: "A Cultivator has [1 + Sidhi Stage] max Flames." (2.1 rulebook p.90: 3 + Sidhi; Red Kalpa Manuscript: 2 + Sidhi.) */
export const flameMaximum21 = sidhi => 1 + Math.max(0, int(sidhi));

/** Alpha p.52 Scorch: burning or installing past 0 Flame goes negative. Free Flame is used first; the rest becomes Scorch.
 * Returns the new totals and how much Scorch this spend added. */
export function spendFlame21(ardor = {}, scorch = 0, {burn = 0, install = 0, temp = 0} = {}) {
  const max = Math.max(0, int(ardor.max)), burnt = Math.max(0, int(ardor.burnt)), installed = Math.max(0, int(ardor.installed));
  let free = Math.max(0, max - burnt - installed), b = Math.max(0, int(burn)), i = Math.max(0, int(install));
  // Rules 2.2 p.199: Temp Flame is spent first, for Burns or Installs. It is not the Cultivator's own Flame.
  let t = Math.max(0, int(temp));
  const tempBurn = Math.min(b, t); t -= tempBurn; b -= tempBurn;
  const tempInstall = Math.min(i, t); t -= tempInstall; i -= tempInstall;
  const burnFree = Math.min(b, free); free -= burnFree;
  const installFree = Math.min(i, free);
  const added = (b - burnFree) + (i - installFree);
  return {burnt: burnt + burnFree, installed: installed + installFree, scorch: Math.max(0, int(scorch)) + added, added, available: max - burnt - installed,
    temp: t, tempBurn, tempInstall, own: burnFree + installFree + added};
}

/** Rules 2.2 p.199: at most 3 Temp Flame is held; anything gained past that is Scorch instead. */
export const TEMP_FLAME_MAX_22 = 3;
export function gainTempFlame22(current, gain) {
  const total = Math.max(0, int(current)) + Math.max(0, int(gain)), temp = Math.min(TEMP_FLAME_MAX_22, total);
  return {temp, scorch: total - temp};
}

/** What using a consumable gives in Flame. A card that prints both ("Recover 1 Burnt Flame ..., or gain +2 Temp Flame", Chakra Pill
 *  2.2 p.320) gives one of the two (`either`): `mode` "temp" takes the Temp Flame, anything else the recovery. Fuel (p.201) only has Temp Flame. */
export function consumableUse22(consumable, mode = "") {
  const recover = Math.max(0, int(consumable?.burntArdor)), temp = Math.max(0, int(consumable?.tempFlame)), either = recover > 0 && temp > 0;
  if (!either) return {either, recover, temp};
  return mode === "temp" ? {either, recover: 0, temp} : mode ? {either, recover, temp: 0} : {either, recover, temp};
}

/** The pieces a Gear card prints beside its own (2.2 p.131: the Dragonsteel Gauntlet, Helm and Plate come with the Greaves License). */
export function companions22(item) {
  const list = item?.flags?.["10kswordsfoundry"]?.sect21?.companions;
  return Array.isArray(list) ? list.filter(row => row && typeof row.pack === "string" && typeof row.id === "string" && row.pack && row.id).map(row => ({pack: row.pack, id: row.id, name: String(row.name ?? "")})) : [];
}

/** Rules 2.2 p.202: twelve Meridians, the slots Yantras go into. Sidhi 0 Cultivators have four open; the rest are opened
 *  by Soul Surgery for 10 XP each (p.198). A Yantra names the Meridian it slots into; Gear takes none (p.115). */
export const MERIDIANS_22 = Object.freeze({
  crown: {label: "Crown", open: true, text: "Sight, willpower, psychic projection, psyche, logic, intelligence"},
  heart: {label: "Heart", open: true, text: "Attachments, emotions, empathy, morale"},
  spine: {label: "Spine", open: true, text: "Movement, magick, extra limbs / wings, armors"},
  liver: {label: "Liver", open: true, text: "Body, Sidhi, metabolism, body refinement"},
  throat: {label: "Throat", open: false, text: "Speech, talking, expression, deception, savvy, mantra, rhetoric"},
  solar: {label: "Solar Plexus", open: false, text: "Power, strength, damage, wrath, anger, explosive force"},
  arm: {label: "Arm", open: false, text: "Weapons, close combat, striking, armor, defense and attack"},
  hand: {label: "Hand", open: false, text: "Precision, mudras, manipulation, coordination, speed, finesse"},
  navel: {label: "Navel", open: false, text: "Core, throwing, stance, gravity, stillness"},
  root: {label: "Root", open: false, text: "Libido, antinomy, visceral stamina, hidden reserves"},
  leg: {label: "Leg", open: false, text: "Movement, kicks, propulsion"},
  feet: {label: "Feet", open: false, text: "Lightness, grounding, hovering, stealth"}
});
export const MERIDIAN_KEYS_22 = Object.freeze(Object.keys(MERIDIANS_22));
export const CLOSED_MERIDIAN_KEYS_22 = Object.freeze(MERIDIAN_KEYS_22.filter(key => !MERIDIANS_22[key].open));
export const OPEN_MERIDIAN_XP_22 = 10;
/** The Meridians a character has open: the four everyone starts with plus the ones opened since. */
export const openMeridians22 = system => MERIDIAN_KEYS_22.filter(key => MERIDIANS_22[key].open || !!system?.meridians22?.[key]);
/** Rules 2.2 p.115 Timing Key. */
export const TIMINGS_22 = Object.freeze({
  act: {label: "Act", text: "Declared on your READY Tick (or from Hold / Flash); adds Recovery afterward."},
  cast: {label: "Cast X", text: "Magick declared on READY; resolves on the current Tick + X, then adds Recovery. Rituals list Incenses or Hours."},
  install: {label: "Install (Act)", text: "Activated on READY (adds Recovery); persists while the Flame stays Installed, or until Stunned or removed."},
  on: {label: "On Kill The Buddha / On Hit / On Check", text: "Declared when rolling or landing the listed trigger; no extra Recovery."},
  reflex: {label: "Reflex", text: "Fires at once on any Tick when its trigger occurs; no extra Recovery unless stated."},
  project: {label: "Project / Downtime", text: "Performed out of Structured Situations."},
  passive: {label: "Passive (Gear)", text: "Always active while worn or wielded; takes no Meridian."}
});
/**
 * Lays Yantras out over the Meridians. `yantras` is [{id, name, meridian}]; a Yantra with no Meridian chosen (every 2.1 entry,
 * until its Job is re-imported) is "unslotted" and still needs an open Meridian of its own.
 */
export function meridianLayout22(system, yantras = []) {
  const open = new Set(openMeridians22(system)), slots = Object.fromEntries(MERIDIAN_KEYS_22.map(key => [key, []])), unslotted = [], problems = [];
  for (const yantra of yantras) (slots[yantra.meridian] ?? unslotted).push(yantra);
  for (const key of MERIDIAN_KEYS_22) {
    if (slots[key].length && !open.has(key)) problems.push(`${slots[key].map(entry => entry.name).join(", ")}: the ${MERIDIANS_22[key].label} Meridian is closed.`);
    if (slots[key].length > 1) problems.push(`${MERIDIANS_22[key].label} holds ${slots[key].length} Yantras (${slots[key].map(entry => entry.name).join(", ")}); a Meridian takes one.`);
  }
  const free = [...open].filter(key => !slots[key].length).length;
  if (unslotted.length > free) problems.push(`${unslotted.length} Yantra${unslotted.length === 1 ? " has" : "s have"} no Meridian chosen and only ${free} open Meridian${free === 1 ? " is" : "s are"} empty.`);
  return {open: [...open], slots, unslotted, free, problems,
    rows: MERIDIAN_KEYS_22.map(key => ({key, ...MERIDIANS_22[key], isOpen: open.has(key), starting: MERIDIANS_22[key].open, yantras: slots[key]}))};
}

/** Recovering burnt Flame (1 per week, consumables, Samadhi) or releasing installed Flame clears Scorch first (Alpha p.52). */
export function recoverFlame21(ardor = {}, scorch = 0, {burnt = 0, installed = 0} = {}) {
  let s = Math.max(0, int(scorch));
  const fromScorch = Math.min(s, Math.max(0, int(burnt)) + Math.max(0, int(installed)));
  s -= fromScorch;
  let rest = fromScorch, b = Math.max(0, int(burnt)), inst = Math.max(0, int(installed));
  const takeB = Math.min(b, rest); b -= takeB; rest -= takeB; inst -= Math.min(inst, rest);
  return {burnt: Math.max(0, int(ardor.burnt) - b), installed: Math.max(0, int(ardor.installed) - inst), scorch: s};
}

/** Alpha p.52: Deviation Check, Physique + Adamance + Sidhi Stage vs Demand 3 + Scorch (after the spend). */
export const deviationDemand21 = scorch => 3 + Math.max(0, int(scorch));
export const deviationPool21 = system => int(system.cores?.phy) + int(system.skills?.adamance) + Math.max(0, int(system.sidhi));
export const DEVIATIONS_21 = Object.freeze({
  1: {label: "Rupture", text: "All Cultivations fall to 1 for a week; no Magick or Technick can be wielded."},
  2: {label: "Scatter", text: "All installed Flame is lost; the Meridians are sealed for a month and no License can be used."},
  3: {label: "Heart Demon", text: "A Demon INTRA-INT gestates from the strongest Heart Attachment and overwrites one License's Meridian. It argues against the Cultivator with CHANGE GOD'S MIND, using her own Core + Cultivation, and is Hostile."},
  4: {label: "Shut Down", text: "The vital soul is clamped into an Iron Casket: comatose for [Scorch] days."},
  5: {label: "Overflame", text: "She vents Purefire: 2 piercing damage to every Part and to everything within 3m, which catches fire. Every INTRA-INT within a kilometer knows her name and direction."},
  6: {label: "Sublation", text: "Gain something permanent from the Progression (a Core star, a Cultivation, an Asset, a License…). Then lose all Scorch and begin at 0 Flame."}
});

/** Alpha p.51 Self-Flame: how a Cultivator's Sidhi shows at a given amount of Flame burnt or installed at once. */
export function selfFlame21(amount) {
  const n = int(amount);
  if (n <= 0) return "";
  if (n === 1) return "Silent: only Susurration senses it.";
  if (n <= 4) return "Asterism: an iconic Ajna on or behind the head.";
  if (n <= 6) return "An aura in the Cultivator's chosen color and shape.";
  if (n === 7) return "A bonfire radiating at least 50m; Intramaterial Interference reveals her location.";
  return "Divine Mien: an otherworldly change of appearance for 30 minutes.";
}
/** RK p.52: 2 open Meridians at Sidhi 0, +1 per Sidhi Stage; each Magick or Technick fills one. */
/** Rules 2.2 p.202: four Meridians are open at Sidhi 0 and a Stage no longer opens one (2.1: 2 + Sidhi). The argument is ignored. */
export const meridians21 = sidhi => MERIDIAN_KEYS_22.filter(key => MERIDIANS_22[key].open).length;

// pp.100–101 (RK p.52): a Sidhi Realm limits how many Esoteric Techniques (Magicks and Technicks) can be Cultivated.
export const SIDHI_REALMS = Object.freeze({desire: {label: "Desire Realm", limit: 8}, form: {label: "Form Realm", limit: 16}, formless: {label: "Formless Realm", limit: 32}});
export const abilityLimit21 = realm => (SIDHI_REALMS[realm] ?? SIDHI_REALMS.desire).limit;

const normName = value => String(value ?? "").toLowerCase().replace(/[^a-z]/g, "");

/** Every name a Sect Cultivation goes by (current name first), or just the name itself. */
export function sectCultivationNames21(name) {
  const key = normName(name);
  for (const [current, older] of Object.entries(SECT_CULTIVATIONS_21)) if ([current, ...older].some(entry => normName(entry) === key)) return [current, ...older];
  return [String(name ?? "")];
}

/** A named rating: a Core, a basic Cultivation or an Esoteric Cultivation, matched by name (older Sect names count). Null when unknown. */
export function namedRating21(system, name) {
  const key = normName(name);
  if (!key) return null;
  for (const [core, info] of Object.entries(CORES)) if ([info.label, info.abbr, ...info.aliases].some(name => normName(name) === key)) return int(system.cores?.[core]);
  for (const [skill, info] of Object.entries(CULTIVATIONS_21)) if (normName(info.label) === key) return int(system.skills?.[skill]);
  const names = new Set(sectCultivationNames21(name).map(normName));
  const eso = (system.esoteric ?? []).filter(entry => names.has(normName(entry.name)));
  return eso.length ? Math.max(...eso.map(entry => int(entry.value))) : null;
}

/** Sect text formulas such as [3 x DEVIL TIGER BLADE] or [FACE x 5] (older text: VOICE), evaluated for one character. */
export function bracketValues21(text, system) {
  const plain = String(text ?? "").replace(/<[^>]*>/g, " ");
  const found = new Map();
  for (const [, expr] of plain.matchAll(/\[([^\]]{1,60})\]/g)) {
    const tokens = expr.split(/\s*([+×x*])\s*/i).map(token => token.trim()).filter(Boolean);
    if (tokens.length % 2 === 0) continue;
    let named = false, ok = true;
    const values = tokens.filter((_, index) => index % 2 === 0).map(token => {
      if (/^\d[\d,]*$/.test(token)) return Number(token.replace(/,/g, ""));
      const rating = namedRating21(system, token);
      if (rating === null) ok = false; else named = true;
      return rating ?? 0;
    });
    if (!ok || !named) continue;
    const ops = tokens.filter((_, index) => index % 2 === 1).map(op => op === "+" ? "+" : "*");
    const sums = [values[0]];
    ops.forEach((op, index) => { if (op === "*") sums[sums.length - 1] *= values[index + 1]; else sums.push(values[index + 1]); });
    found.set(expr.trim(), sums.reduce((sum, value) => sum + value, 0));
  }
  return [...found].map(([expr, value]) => ({expr, value}));
}

/** Technick costs and requirements from the 2.1 Sect catalog flags, falling back to the item's own fields. */
export function technickInfo21(item) {
  const system = item?.system ?? {}, flags = item?.flags?.["10kswordsfoundry"]?.sect21 ?? {};
  let cultivation = flags.cultivation ?? "", stars = int(flags.stars);
  if (!cultivation) {
    const match = String(system.description ?? "").replace(/<[^>]*>/g, " ").match(/License:\s*([^✦<]+?)\s*(✦+)/i);
    if (match) { cultivation = match[1].trim(); stars = match[2].length; }
  }
  const burn = int(system.burnArdor), install = int(system.installArdor);
  return {burn, install, cultivation, stars, weapon: String(flags.weaponRequirement ?? "").trim(), variable: /\[X\]|\.\.\.|[✹❂]\s*(?:\/|or)\s*[✹❂]/i.test(flags.needs ?? ""),
    installed: !!system.equipped && int(system.paidArdor) > 0, paid: int(system.paidArdor)};
}

/** The Technick's License: its Esoteric Cultivation at the printed Stars (pp.100–101, Sect spoilers). */
export function licenseMet21(system, info) {
  if (!info?.cultivation || !info.stars) return {met: true, rating: null};
  const rating = namedRating21(system, info.cultivation);
  return {met: rating !== null && rating >= info.stars, rating};
}

/** Sect weapon requirements ("SWORDS or SABERS", "EMPTY HAND", "[AUTO] weapon", …) against equipped weapons. */
export function weaponRequirement21(requirement, weapons = [], {freeHand = true} = {}) {
  const text = String(requirement ?? "").toUpperCase();
  if (!text.trim()) return {met: true, label: ""};
  const profiles = weapons.map(system => ({profile: weaponProfile21(system), mods: system?.r21?.mods ?? {}}));
  const checks = [];
  const profileNeed = {SWORD: "sword", SABER: "saber", POLEARM: "polearm", DAGGER: "dagger", HANDGUN: "handgun", LONGGUN: "longgun", BOW: "bow", CROSSBOW: "crossbow", WHIP: "whip", BLUDGEON: "bludgeon", CLEAVER: "cleaver", LAUNCHER: "launcher"};
  for (const [word, key] of Object.entries(profileNeed)) if (new RegExp(`\\b${word}S?\\b`).test(text)) checks.push(() => profiles.some(entry => entry.profile.key === key));
  if (/EMPTY HAND/.test(text)) checks.push(() => freeHand);
  if (/GREAT|COLOSSAL/.test(text)) checks.push(() => profiles.some(entry => entry.mods.great || entry.mods.colossal));
  if (/AUTO/.test(text)) checks.push(() => profiles.some(entry => entry.mods.auto));
  if (/AMMO/.test(text)) checks.push(() => profiles.some(entry => entry.profile.ranged));
  if (/MELEE WEAPON/.test(text)) checks.push(() => profiles.some(entry => !entry.profile.ranged));
  if (!checks.length) return {met: true, label: requirement, unknown: true};
  return {met: checks.some(check => check()), label: requirement};
}
