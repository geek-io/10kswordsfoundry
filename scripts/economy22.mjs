// Rules 2.2 economy: the Work Week, the Provisioning Basket, Districts and Rent, Notices and Settlement Days
// (pp.219-221, 246-250), with the Capital Extraction Stance (p.95). Pure rules; the sheet workflows are in week22.mjs.

const int = value => Math.trunc(Number(value) || 0);

/** p.246: a Week is 7 Days (5 Shift Days); four Weeks and 2 Settlement Days (Days 29-30) make a Moon of 30 Days. */
export const WEEK_22 = Object.freeze({days: 7, shiftDays: 5, weeksPerMoon: 4, settlement: [29, 30], moonDays: 30});

/** p.219: the five Basket items, their share of the standard 6♄ Day, and what skipping one costs. */
export const BASKET_ITEMS_22 = Object.freeze({
  food: {label: "Food", share: 2, skip: "Wound healing time doubles; −1d on physical Checks until you eat two proper meals in a Day (Hungry)."},
  utilities: {label: "Utilities & Upkeep", share: 1, skip: "No clean water or power: wake Dirty (−3d Social) each morning unless you pay 1♄ to wash."},
  fuel: {label: "Fuel & Light", share: 1, skip: "Cannot Refine or Craft at home; −1 Morale at the Week's end."},
  clothing: {label: "Clothing & Repair", share: 1, skip: "One piece of worn Armor loses 1 Soak, or one Weapon or Tool loses 3 Durability, at the Moon's end."},
  medicine: {label: "Medicine", share: 1, skip: "−2d to Virulence Checks; any Bleeding wound forces a Wound Infection Check (Pathogenicity 3)."}
});
export const BASKET_KEYS_22 = Object.freeze(Object.keys(BASKET_ITEMS_22));

/** p.220: Districts set the Daily Basket, the Rent band and Virulence. */
export const DISTRICTS_22 = Object.freeze({
  shanties: {label: "Peripheral Shanties", basket: 4, rent: [40, 75], virulence: -2},
  ring: {label: "The Blessed Ring", basket: 6, rent: [100, 160], virulence: 0},
  heart: {label: "The Exalted Heart", basket: 10, rent: [250, 450], virulence: 2}
});
export const DISTRICT_KEYS_22 = Object.freeze(Object.keys(DISTRICTS_22));

/** pp.248-250: the eighteen rentals of New Selorong (d6 per District). */
export const RENTALS_22 = Object.freeze({
  abraxas: {district: "shanties", d6: 1, name: "Abraxas Rib-Cage Loft", rent: 40, capacity: 2, landlord: "ScrapWarlord", text: "Free Steam Heat: −1♄/Day off Fuel; +1d to scavenging nearby. Wake Dirty (−3d Social) every morning unless you spend 1♄ on clean water.", fuelOff: 1, wakeDirty: true},
  container44: {district: "shanties", d6: 2, name: "Container Stack 44", rent: 50, capacity: 2, landlord: "Caishen Coin-Op Shrine", text: "Off-Grid: zero Intrajala tracking (+2d to hide Illegal Barang or fugitives). Miss Settlement by 24 hours and the Shrine seals the hatch, or drops the clamp into the Pearl Sea."},
  kilo9: {district: "shanties", d6: 3, name: "Kilo9 Drift-Rock", rent: 55, capacity: 2, landlord: "Tugboat Union Boss", text: "Moving Target: +2d to evade Debt Collectors and Law Knights at home. Roll 1d6 every Week: on a 1 the rock drifts (+1 Notice or 10♄ skiff fare).", drift: true},
  verdigris: {district: "shanties", d6: 4, name: "Verdigris Jade Terrace", rent: 60, capacity: 2, landlord: "Dragon Slave Triad", text: "Raw Dust: +1d to Refining or Magicite Checks at home. Expect Triad shakedowns and sudden buyouts."},
  redShadow: {district: "shanties", d6: 5, name: "Red Shadow Tenement", rent: 65, capacity: 2, landlord: "Petit Bourgeois Widow", text: "Red Proximity: walking distance to a Secretary of Bread kitchen and CommIntern drops. Any local Rupture triggers a door-to-door Bureau sweep."},
  bintang: {district: "shanties", d6: 6, name: "The Bintang Sign-Loft", rent: 75, capacity: 2, landlord: "Bintang Company Sub-Lease", text: "Tapped Current: hotplates or a bootleg Gossamer Loom at 0♄ Fuel. −1d Stillness during sleep; sleep heals only 1 level of Fatigue unless you have Sleepless Soul.", fuelFree: true},
  knuckle: {district: "ring", d6: 1, name: "Saint King #04 Knuckle Dorms", rent: 100, capacity: 1, landlord: "Namlang Real-Estate Syndicate", text: "Direct Tram: five minutes from the lines. Lobby scanners log every entry, exit and registered Barang ping to the Bureau."},
  xio: {district: "ring", d6: 2, name: "Xio Porcelains Barracks", rent: 110, capacity: 2, landlord: "Xio Porcelains HR", text: "Clean & Fed: auto-deducted Rent, a free shower block (clear Dirty daily) and cheap cafeteria bowls. At 3 Notices you are fired, delisted and locked out of your gear the same hour.", washFree: true},
  merkabah: {district: "ring", d6: 3, name: "Bride of Merkabah Homes", rent: 115, capacity: 2, landlord: "Church of the Merkabah", text: "Pious Upkeep: free dawn gruel and bandages shave −1♄/Day off the Basket. Mandatory dawn chanting and Deacon inspections.", basketOff: 1},
  heartDeck: {district: "ring", d6: 4, name: "Iron Saint King Heart-Deck, Fl. 66", rent: 120, capacity: 3, landlord: "Bureaucrat Capitalist Trust", text: "Real Kitchen & Bath: cook full 4-Part Meals and wash off Dirty for free daily. 10♄ fine per unregistered overnight guest.", washFree: true},
  gutterLoom: {district: "ring", d6: 5, name: "The Gutter-Loom Loft", rent: 140, capacity: 3, landlord: "Corrupt Renge-Koenig Floor Manager", text: "Workshop Floor: +1d Crafting or Refining at home. Lantern Goblins and stray INTRA-INTs crawl up the chutes at night."},
  glassSpine: {district: "ring", d6: 6, name: "The Glass-Spine Suite", rent: 160, capacity: 2, landlord: "Caishen & Co. Subsidiary", text: "Good Address: +1d starting Disposition with corporate HR, August Sect fixers and rich clients. Entering Bleeding or Dirty: +1 Notice."},
  relayView: {district: "heart", d6: 1, name: "Relay-View Micro-Penthouse", rent: 250, capacity: 2, landlord: "Comprador Minister", text: "Clean Air & Clout: +2d Virulence and a legal Exalted Heart pass. Scanners confiscate unlicensed weapons and flag Illegal Barang."},
  relayCrew: {district: "heart", d6: 2, name: "Relay-Crew Quarters", rent: 280, capacity: 2, landlord: "The High Word / Devrendra", text: "Manifest Access: an ear on orbital cargo schedules. Random data-sweeps bring Orbital-grade Law Knights."},
  rongxeng: {district: "heart", d6: 3, name: "Rongxeng Terrace Villa-Share", rent: 300, capacity: 4, landlord: "Spherical Bourgeois Matriarch", text: "Deep Sidhi: +1d to Refining and Cultivation Checks. Tremors every 0300: DEMAND 2 MND + Stillness or lose 1 Morale."},
  longevity: {district: "heart", d6: 4, name: "Renge-Koenig Longevity Condo", rent: 320, capacity: 2, landlord: "Renge-Koenig", text: "Bio-Optimized: never Dirty at home; heal +1 HP per 8 hours of sleep. The plumbing logs every illness, pill and Deviation.", washFree: true},
  vaultFlats: {district: "heart", d6: 5, name: "Golden Dragon Vault-Flats", rent: 350, capacity: 3, landlord: "Caishen & Co. Bullion Branch", text: "Ironclad Stash: a warded safe and +1d Plutomancy. Rent auto-debits on Day 29: 1♄ short freezes your Savings Shrine."},
  jadePavilion: {district: "heart", d6: 6, name: "The Jade Pavilion Penthouse", rent: 450, capacity: 4, landlord: "Absentee Heavenly Bourgeoisie Trust", text: "Elite Sanctuary: a private Lifespring (+1 HP per 8 hours of sleep) and +2d Disposition hosting brass. Prime kidnap target."}
});
export const RENTAL_KEYS_22 = Object.freeze(Object.keys(RENTALS_22));

/** p.220: Squat, Street or Barge — no Rent, no Utilities, No Shelter. */
export const SQUAT_22 = Object.freeze({label: "Squat / Street / Barge", rent: 0,
  text: "No Shelter: natural wound healing time doubles, −2d to Virulence Checks, and Freshness needs a paid bathhouse. No Utilities to buy."});

/** p.246: Shift Stances. */
export const STANCES_22 = Object.freeze({
  head: {label: "Keep Your Head Down", text: "Full Wage; recover 1 Burnt Flame and 1 Morale; 5 Days of wound healing (if the Basket's Food is paid)."},
  overtime: {label: "Pull Overtime", text: "+50% Wage (fractions dropped) or clear 1 Notice. Roll DEMAND 2 PHYS + Adamance or start Day 6 with +1 Fatigue."},
  skim: {label: "Skim & Scout", text: "Full Wage; roll to steal supplies, lift manifests or map the workplace (the Intercessor calls the Check)."},
  agitate: {label: "Agitate", text: "Full Wage; DEMAND 2 FAC + Organizing. Success: choose one gain. Failure: +1 Notice and an informer or guard on your floor."},
  leave: {label: "Take Leave", text: "Skip Shift Days to Refine, Craft, Heal or undergo Soul Surgery: no Wage for them and +1 Notice per missed Day."}
});
export const AGITATE_GAINS_22 = Object.freeze({
  union: "Advance a Union / Strike Project (Goal 6–8, Limit 3–4)",
  coworkers: "Raise coworkers' Disposition one step (or Held → Firm)",
  gate: "Log progress toward the Gate of Need (joining the Party)"
});
export const OVERTIME_22 = Object.freeze({demand: 2, core: "phy", skill: "adamance"});
export const AGITATE_22 = Object.freeze({demand: 2, core: "voc", skill: "organizing", materialShift: 4});

/** p.247: the Intercessor's Rupture d6 at the end of the Work Week. */
export function rupture22(d6) {
  const v = int(d6);
  if (v <= 2) return {key: "societal", label: "Societal Rupture", text: "A wildcat strike, Devil Engine blowout, Triad turf war or Bureau sweep erupts nearby. Adventure arrives at your door."};
  if (v <= 4) return {key: "squeeze", label: "Market Squeeze", text: "Prices spike (+1♄/Day to one Basket item this Week) or a local employer docks shifts."};
  return {key: "quiet", label: "Quiet Exploitation", text: "Business as usual. Choose your own trouble on Day 6."};
}

/** p.247: Cultivation Dues while an ingested Barang is cultivated: 30♄ Basic, 100♄ Advanced, 0♄ Unregistered or Illegal. */
export function cultivationDues22(job) {
  if (!job) return 0;
  if (["Unregistered", "Illegal"].includes(job.status)) return 0;
  return job.kind === "basic" ? 30 : 100;
}

/** p.95: Capital yields by Stars and the Extraction Stances on Days 29-30. */
export const CAPITAL_YIELD_22 = Object.freeze({1: 200, 2: 500, 3: 1500, 4: 5000, 5: 20000});
export const EXTRACTION_22 = Object.freeze({
  hold: {label: "Hold Steady", factor: 0.5, crisis: "none", text: "Take half the yield; no Crisis."},
  squeeze: {label: "Squeeze", factor: 1, crisis: "roll", text: "Take the full yield; roll 1d6, on 1–3 a Capital Crisis."},
  superExploit: {label: "Super-Exploit", factor: 1.5, crisis: "auto", text: "Take 1.5× the yield; an automatic Capital Crisis and −1 die to worker Disposition."}
});
export const capitalYield22 = (stars, stance) => Math.floor((CAPITAL_YIELD_22[Math.min(5, Math.max(0, int(stars)))] ?? 0) * (EXTRACTION_22[stance]?.factor ?? 0));

/** p.248: Fixed Bills. Debt 1/10 of the principal; Kin dues Stars × 10♄; Reincarnation Insurance Stars × 500♄. */
export const debtPayment22 = principal => Math.ceil(Math.max(0, int(principal)) / 10);
export const kinDues22 = stars => Math.max(0, int(stars)) * 10;
export const insurance22 = stars => Math.max(0, int(stars)) * 500;

/** The economy settings with defaults filled in. */
export function econ22(source = {}) {
  const e = source ?? {};
  const skipped = Object.fromEntries(BASKET_KEYS_22.map(key => [key, !!e.skipped?.[key]]));
  const housing = RENTALS_22[e.housing] || ["custom", "squat"].includes(e.housing) ? e.housing : "";
  return {housing, district: DISTRICTS_22[e.district] ? e.district : "ring", rent: Math.max(0, int(e.rent)), roommates: Math.max(0, int(e.roommates)),
    sideHolding: !!e.sideHolding, day: Math.min(30, Math.max(1, int(e.day) || 1)), moon: Math.max(1, int(e.moon) || 1), notices: Math.min(3, Math.max(0, int(e.notices))),
    debt: Math.max(0, int(e.debt)), skipped, fuelMorale: !!e.fuelMorale, clothingWeeks: Math.max(0, int(e.clothingWeeks))};
}

/** Where the Cultivator lives: District, Basket, Rent, Virulence and housing notes. */
export function housing22(source = {}) {
  const e = econ22(source), rental = RENTALS_22[e.housing];
  const district = rental ? rental.district : e.district, info = DISTRICTS_22[district];
  const squat = e.housing === "squat";
  const fullRent = rental ? rental.rent : squat ? 0 : e.housing === "custom" ? e.rent : 0;
  const share = Math.ceil(fullRent / (1 + e.roommates));
  return {key: e.housing, district, districtLabel: info.label, name: rental?.name ?? (squat ? SQUAT_22.label : e.housing === "custom" ? "Custom housing" : "No housing set"),
    rent: fullRent, share, roommates: e.roommates, capacity: rental?.capacity ?? 0, overCapacity: !!rental && 1 + e.roommates > rental.capacity,
    virulence: info.virulence + (squat ? -2 : 0), squat, noShelter: squat, text: rental?.text ?? (squat ? SQUAT_22.text : ""), rental: rental ?? null, set: !!e.housing};
}

/** Splits a weekly Basket total between the five items by their share of the 6♄ Day (largest remainder, so the parts add up). */
function splitBasket(total) {
  const shares = BASKET_KEYS_22.map(key => BASKET_ITEMS_22[key].share), sum = shares.reduce((a, b) => a + b, 0);
  const raw = shares.map(share => total * share / sum), parts = raw.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  raw.map((value, index) => [value - Math.floor(value), index]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, index]) => { if (left > 0) { parts[index]++; left--; } });
  return Object.fromEntries(BASKET_KEYS_22.map((key, index) => [key, parts[index]]));
}

/**
 * The Weekly Basket: the District's Daily Basket × 7, split between the items, with the housing's discounts
 * (Merkabah −1♄/Day off the Basket, Abraxas −1♄/Day off Fuel, Bintang 0♄ Fuel) and the Semiproletarian side-holding (−7♄/Week, p.220).
 * A Squat buys no Utilities.
 */
export function basket22(source = {}) {
  const e = econ22(source), home = housing22(source), rental = home.rental;
  const items = splitBasket(DISTRICTS_22[home.district].basket * WEEK_22.days);
  if (rental?.fuelFree) items.fuel = 0;
  if (rental?.fuelOff) items.fuel = Math.max(0, items.fuel - rental.fuelOff * WEEK_22.days);
  if (home.squat) items.utilities = 0;
  let off = (rental?.basketOff ?? 0) * WEEK_22.days + (e.sideHolding ? 7 : 0);
  // Discounts come off Food first, then the other items in order.
  for (const key of BASKET_KEYS_22) { const take = Math.min(items[key], off); items[key] -= take; off -= take; }
  const rows = BASKET_KEYS_22.map(key => ({key, ...BASKET_ITEMS_22[key], cost: items[key], available: !(home.squat && key === "utilities")}));
  return {rows, items, total: rows.reduce((sum, row) => sum + row.cost, 0), daily: DISTRICTS_22[home.district].basket};
}

/** The Wage Tier at or below a daily wage, and the tier one step lower (Probation, p.248). Starved stays Starved. */
export const TIER_ORDER_22 = Object.freeze([["Starved", 1], ["Deprived", 3], ["Reproduction", 6], ["Margin", 9], ["Secured", 12]]);
export function probationWage22(wage) {
  const w = Math.max(0, int(wage));
  if (!w) return 0;
  const index = TIER_ORDER_22.reduce((found, [, value], i) => value <= w ? i : found, -1);
  if (index <= 0) return Math.min(w, TIER_ORDER_22[0][1]);
  return TIER_ORDER_22[index - 1][1];
}

/** Notices (p.248): 0 fine; 1-2 Probation (Wage one Tier lower, supervisor's Firm leverage); 3 Fired & Delisted. */
export function noticeState22(notices) {
  const n = Math.min(3, Math.max(0, int(notices)));
  return {notices: n, probation: n >= 1 && n <= 2, fired: n >= 3,
    label: n >= 3 ? "Fired & Delisted" : n >= 1 ? `Probation (${n} Notice${n === 1 ? "" : "s"})` : "In good standing"};
}

/**
 * One Work Week's pay. `wage` is the Job's daily wage. Probation lowers it a Tier; Fired pays nothing.
 * Take Leave pays only the Days worked; Overtime adds 50% (dropping fractions) unless the overtime clears a Notice.
 */
export function weekPay22({wage = 0, notices = 0, stance = "head", leaveDays = 0, overtimeClears = false} = {}) {
  const state = noticeState22(notices);
  if (state.fired) return {daily: 0, days: 0, base: 0, bonus: 0, total: 0, probation: false, fired: true};
  const daily = state.probation ? probationWage22(wage) : Math.max(0, int(wage));
  const days = stance === "leave" ? Math.max(0, WEEK_22.shiftDays - Math.min(WEEK_22.shiftDays, Math.max(0, int(leaveDays)))) : WEEK_22.shiftDays;
  const base = daily * days, bonus = stance === "overtime" && !overtimeClears ? Math.floor(base / 2) : 0;
  return {daily, days, base, bonus, total: base + bonus, probation: state.probation, fired: false};
}

/**
 * Natural healing over a number of Days (p.234): a Part with X damage heals 1 after X Days (2X when doubled).
 * Returns the damage left and the Days of progress not yet used (the sheet does not keep partial progress).
 */
export function healOverDays22(damage, days, {doubled = false} = {}) {
  let d = Math.max(0, int(damage)), left = Math.max(0, int(days));
  const factor = doubled ? 2 : 1;
  while (d > 0 && left >= d * factor) { left -= d * factor; d -= 1; }
  return {damage: d, healed: Math.max(0, int(damage)) - d, unused: d > 0 ? left : 0};
}

/** Moves the calendar on by a Work Week: Days 1, 8, 15, 22 start Weeks; after Day 28 come the Settlement Days. */
export function nextWeekDay22(day) {
  const d = Math.min(30, Math.max(1, int(day) || 1));
  return d + WEEK_22.days > 28 ? 29 : d + WEEK_22.days;
}
export function calendar22(source = {}) {
  const e = econ22(source), settlement = e.day >= 29;
  return {day: e.day, moon: e.moon, settlement, week: settlement ? 0 : Math.min(4, Math.floor((e.day - 1) / 7) + 1),
    label: settlement ? `Moon ${e.moon}, Settlement Days (29–30)` : `Moon ${e.moon}, Week ${Math.min(4, Math.floor((e.day - 1) / 7) + 1)} (Day ${e.day})`};
}
