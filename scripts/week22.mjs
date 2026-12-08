// Rules 2.2 economy on the sheet: Start Week (Basket, Shift Stance, Rupture) and Settlement Days (Rent, Cultivation Dues,
// Fixed Bills, Capital Extraction). The rules are in economy22.mjs.
import {WEEK_22, BASKET_ITEMS_22, BASKET_KEYS_22, STANCES_22, AGITATE_GAINS_22, OVERTIME_22, AGITATE_22, EXTRACTION_22, RENTALS_22, DISTRICTS_22, RENTAL_KEYS_22, DISTRICT_KEYS_22, SQUAT_22,
  econ22, housing22, basket22, weekPay22, noticeState22, healOverDays22, nextWeekDay22, calendar22, rupture22, cultivationDues22, capitalYield22, debtPayment22, kinDues22, insurance22} from "./economy22.mjs?v=0.3.25";
import {jobInfo22} from "./licenses22.mjs?v=0.3.25";
import {PART_KEYS, recoverFlame21, allAssets21, assetStars} from "./rules21.mjs?v=0.3.25";
import {evaluate21, diceHTML21, partsHTML21, post21, stateFor21, skillRating} from "./roll21.mjs?v=0.3.25";
import {dirty22} from "./survival22.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";

const int = value => Math.trunc(Number(value) || 0);
const Dialog = () => foundry.applications.api.DialogV2;
const money = value => `${int(value).toLocaleString("en-US")}♄`;
const chat = (actor, html, extra = {}) => foundry.documents.ChatMessage.create({speaker: foundry.documents.ChatMessage.getSpeaker({actor}), content: `<section class="r21-chat">${html}</section>`, ...extra});
const gmWhisper = () => (globalThis.game?.users?.contents ?? []).filter(user => user.isGM).map(user => user.id);

/** The Job being worked: the Job of the ingested Barang. */
export function workingJob22(actor) {
  const barang = (actor.items?.contents ?? []).find(item => item.type === "barang" && item.system.ingested && jobInfo22(item.system.sect));
  return barang ? jobInfo22(barang.system.sect) : null;
}

/** A Check rolled straight to chat: Core + Cultivation against a Demand. */
export async function check22(actor, {core, skill, demand, bonus = 0, title}) {
  const system = actor.system, rating = skillRating(system, skill), state = stateFor21(actor, core, {skill});
  const pool = int(system.cores?.[core]) + rating.value + state.total + int(bonus) + int(system.checkBonus);
  const {roll, formula, results} = await evaluate21(pool);
  const strikes = results.filter(value => value >= 4).length, success = strikes >= demand;
  await post21(actor, roll, `<h3>${escapeHTML(title)}</h3><p class="r21-result ${success ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${demand} — ${success ? "success" : "failure"}</p>${diceHTML21(results)}<p>Pool ${pool}. ${formula}${bonus ? ` (includes +${bonus})` : ""}</p>${partsHTML21(state.parts)}`);
  return {strikes, success};
}

/** What the sheet panel shows. */
export function economyContext22(actor) {
  const source = actor.toObject?.().system ?? actor.system, e = econ22(source.econ22), home = housing22(source.econ22), basket = basket22(source.econ22);
  const job = workingJob22(actor), state = noticeState22(e.notices), pay = weekPay22({wage: job?.wage ?? 0, notices: e.notices});
  const groups = DISTRICT_KEYS_22.map(district => ({label: DISTRICTS_22[district].label,
    options: RENTAL_KEYS_22.filter(key => RENTALS_22[key].district === district).map(key => ({value: key, label: `${RENTALS_22[key].d6}. ${RENTALS_22[key].name} (${RENTALS_22[key].rent}♄/Moon, capacity ${RENTALS_22[key].capacity})`, selected: e.housing === key}))}));
  const skipped = BASKET_KEYS_22.filter(key => e.skipped[key]).map(key => ({label: BASKET_ITEMS_22[key].label, text: BASKET_ITEMS_22[key].skip}));
  return {e, home, basket, calendar: calendar22(source.econ22), state, job, pay, groups, skipped, squatLabel: SQUAT_22.label,
    districts: DISTRICT_KEYS_22.map(key => ({value: key, label: `${DISTRICTS_22[key].label} (${DISTRICTS_22[key].basket}♄/Day)`, selected: home.district === key})),
    needsDistrict: !home.rental, custom: e.housing === "custom", hasDebt: assetStars(allAssets21(source, actor.items?.contents ?? []), "debt") > 0,
    dues: cultivationDues22(state.fired ? {...job, status: "Unregistered"} : job), canSettle: e.day >= 29};
}

/** Start Week (p.246): pay the Basket, work the Shift with a Stance, and the Intercessor's Rupture roll. */
export async function startWeek22(actor) {
  const source = actor.toObject().system, e = econ22(source.econ22), home = housing22(source.econ22), basket = basket22(source.econ22);
  if (e.day >= 29) throw new Error("It is the Settlement Days: close the Moon with Settlement Days first.");
  if (!home.set) throw new Error("Choose where you live first (Week & Settlement → Housing).");
  const job = workingJob22(actor), state = noticeState22(e.notices), mag = int(source.mag), savings = int(source.savings);
  const preview = weekPay22({wage: job?.wage ?? 0, notices: e.notices});
  const rows = basket.rows.filter(row => row.available).map(row => `<label class="attack-option" data-tooltip="${escapeHTML(`Skipped: ${row.skip}`)}"><input type="checkbox" name="b-${row.key}" ${row.cost <= 0 ? "checked disabled" : "checked"}> ${escapeHTML(row.label)} — ${money(row.cost)}</label>`).join("");
  const shift = !job ? `<p class="hint">No Job is being worked (no Barang ingested with a Job): no Wage this Week.</p>`
    : state.fired ? `<p class="capacity-warning">Fired & Delisted (3 Notices): no Wage. Lower the Notices when you are hired again.</p>`
    : `<p><strong>${escapeHTML(job.job)}</strong> · ${job.wage}♄/day${state.probation ? ` → <strong>${preview.daily}♄/day on Probation</strong>` : ""} · 5 Shift Days = ${money(preview.base)}</p>
      <label>Shift Stance<select name="stance">${Object.entries(STANCES_22).map(([key, stance]) => `<option value="${key}">${escapeHTML(stance.label)}</option>`).join("")}</select></label>
      <ul class="r21-mods">${Object.values(STANCES_22).map(stance => `<li><strong>${escapeHTML(stance.label)}:</strong> ${escapeHTML(stance.text)}</li>`).join("")}</ul>
      <label>Take Leave: Shift Days missed<input type="number" name="leaveDays" min="0" max="5" step="1" value="1"></label>
      ${e.notices ? `<label class="attack-option"><input type="checkbox" name="clear"> Overtime clears 1 Notice instead of +50% Wage</label>` : ""}
      <label>Agitate, on a success<select name="gain">${Object.entries(AGITATE_GAINS_22).map(([key, label]) => `<option value="${key}">${escapeHTML(label)}</option>`).join("")}</select></label>
      <label class="attack-option"><input type="checkbox" name="shift"> Agitate exploits a Material Shift (+4d)</label>`;
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Start Week · ${actor.name}`}, position: {width: 560},
    content: `<p class="hint">${escapeHTML(calendar22(source.econ22).label)} · ${escapeHTML(home.name)} (${escapeHTML(home.districtLabel)}). Carried ${money(mag)} · Savings ${money(savings)}. Rules 2.2 p.246.</p>
      <fieldset><legend>1 — Pay the Basket (${money(basket.total)} for 7 Days)</legend>${rows}<p class="hint">Untick an item to skip it; hover for what skipping costs.${home.squat ? " A Squat has no Utilities to buy." : ""}</p>
      <label>Pay from<select name="from"><option value="mag">Carried Mag</option><option value="savings">Savings</option></select></label></fieldset>
      <fieldset><legend>2 — Work the Shift</legend>${shift}</fieldset>
      <p class="hint">3 — The Intercessor's Rupture d6 is rolled and whispered to the GM.</p>`,
    ok: {label: "Start Week", callback: (event, button) => {
      const f = button.form.elements, on = name => !!f.namedItem(name)?.checked;
      return {paid: Object.fromEntries(BASKET_KEYS_22.map(key => [key, basket.rows.find(row => row.key === key)?.available ? on(`b-${key}`) : false])),
        from: f.namedItem("from")?.value === "savings" ? "savings" : "mag", stance: f.namedItem("stance")?.value ?? "", leaveDays: int(f.namedItem("leaveDays")?.value),
        clear: on("clear"), gain: f.namedItem("gain")?.value ?? "union", shift: on("shift")};
    }}, rejectClose: false});
  if (!input) return null;

  // 1 — the Basket.
  const cost = basket.rows.reduce((sum, row) => sum + (input.paid[row.key] ? row.cost : 0), 0), funds = input.from === "savings" ? savings : mag;
  if (cost > funds) throw new Error(`The Basket you ticked costs ${money(cost)} but ${input.from === "savings" ? "Savings hold" : "you carry"} ${money(funds)}. Untick items to skip them.`);
  const changes = {}, notes = [], skipped = Object.fromEntries(BASKET_KEYS_22.map(key => [key, !input.paid[key] && (basket.rows.find(row => row.key === key)?.cost ?? 0) > 0 || (home.squat && key === "utilities")]));
  changes[`system.${input.from}`] = funds - cost;
  // The previous Week ends: unpaid Fuel & Light costs 1 Morale.
  let morale = int(source.morale?.value);
  if (e.fuelMorale) { morale = Math.max(0, morale - 1); notes.push("Last Week's unpaid Fuel & Light: −1 Morale at the Week's end."); }
  if (skipped.food) { changes["system.meal22.hungry"] = true; changes["system.meal22.properMeals"] = 0; }
  const washFree = !!home.rental?.washFree;
  if ((skipped.utilities && !washFree) || home.rental?.wakeDirty) { changes["system.hygiene22"] = dirty22(source.hygiene22); notes.push(`${home.rental?.wakeDirty && !skipped.utilities ? `${home.name}: ` : ""}you wake Dirty (−3d Social) each morning this Week unless you pay 1♄ to wash.`); }
  for (const key of BASKET_KEYS_22) if (skipped[key] && !(home.squat && key === "utilities")) notes.push(`Skipped ${BASKET_ITEMS_22[key].label}: ${BASKET_ITEMS_22[key].skip}`);
  if (home.squat) notes.push(SQUAT_22.text);
  changes["system.econ22.skipped"] = skipped;
  changes["system.econ22.fuelMorale"] = !!skipped.fuel;
  if (skipped.clothing) changes["system.econ22.clothingWeeks"] = e.clothingWeeks + 1;

  // 2 — the Shift.
  let notices = e.notices, pay = {total: 0, daily: 0, days: 0, bonus: 0}, stanceLine = "";
  const stance = job && !noticeState22(notices).fired && STANCES_22[input.stance] ? input.stance : "";
  if (stance) {
    const overtimeClears = stance === "overtime" && input.clear && notices > 0;
    pay = weekPay22({wage: job.wage, notices, stance, leaveDays: input.leaveDays, overtimeClears});
    stanceLine = `<strong>${escapeHTML(STANCES_22[stance].label)}</strong>: ${pay.days} Shift Day${pay.days === 1 ? "" : "s"} at ${pay.daily}♄${pay.bonus ? ` + ${money(pay.bonus)} overtime` : ""} = <strong>${money(pay.total)}</strong>${pay.probation ? " (Probation: one Wage Tier lower)" : ""}.`;
    if (stance === "head") {
      const back = recoverFlame21(source.ardor ?? {}, source.scorch, {burnt: 1});
      changes["system.ardor.burnt"] = back.burnt; changes["system.scorch"] = back.scorch;
      morale = Math.min(Math.max(morale, int(actor.system.r21?.moraleMax ?? morale + 1)), morale + 1);
      if (input.paid.food || basket.rows.find(row => row.key === "food")?.cost === 0) {
        // Healing time doubles without Shelter (a Squat) or while Hungry from an earlier skipped Basket (p.234, p.220).
        const doubled = home.noShelter || !!source.meal22?.hungry, healed = [];
        for (const key of PART_KEYS) {
          const damage = int(source.parts?.[key]?.damage);
          if (!damage) continue;
          const result = healOverDays22(damage, WEEK_22.shiftDays, {doubled});
          if (result.healed) { changes[`system.parts.${key}.damage`] = result.damage; healed.push(`${key} −${result.healed}`); }
        }
        notes.push(`Keep Your Head Down: 1 Burnt Flame back (Scorch first) and +1 Morale${healed.length ? `; 5 Days of healing${doubled ? " (doubled time)" : ""}: ${healed.join(", ")}` : "; no wound healed in 5 Days"}.`);
      } else notes.push("Keep Your Head Down: 1 Burnt Flame back (Scorch first) and +1 Morale; no wound healing, the Basket's Food was skipped.");
    }
    if (stance === "overtime") {
      if (overtimeClears) notices -= 1;
      const roll = await check22(actor, {core: OVERTIME_22.core, skill: OVERTIME_22.skill, demand: OVERTIME_22.demand, title: "Pull Overtime · PHYS + Adamance"});
      if (!roll.success) { changes["system.fatigue"] = Math.min(6, int(source.fatigue) + 1); notes.push("Overtime: the Check failed. Day 6 starts with +1 Fatigue and no Morale recovered."); }
      else notes.push(overtimeClears ? "Overtime cleared 1 Notice." : "Overtime: +50% Wage.");
    }
    if (stance === "skim") notes.push("Skim & Scout: the Intercessor calls the Check to steal supplies, lift manifests or map the workplace.");
    if (stance === "agitate") {
      const roll = await check22(actor, {core: AGITATE_22.core, skill: AGITATE_22.skill, demand: AGITATE_22.demand, bonus: input.shift ? AGITATE_22.materialShift : 0, title: "Agitate · FAC + Organizing"});
      if (roll.success) notes.push(`Agitate succeeds: ${AGITATE_GAINS_22[input.gain] ?? AGITATE_GAINS_22.union}.${input.shift ? " The Material Shift halves the time needed." : ""}`);
      else { notices += 1; notes.push("Agitate fails: +1 Notice, and management plants a Sapphire Star informer or Asuri guard on your floor."); }
    }
    if (stance === "leave") { const missed = WEEK_22.shiftDays - pay.days; notices += missed; notes.push(`Take Leave: ${missed} Shift Day${missed === 1 ? "" : "s"} missed, +${missed} Notice${missed === 1 ? "" : "s"}.`); }
    notices = Math.min(3, Math.max(0, notices));
    if (notices >= 3 && e.notices < 3) notes.push("3 Notices: Fired & Delisted. Job Status drops to Unregistered: you keep every Internalized License but lose the Wage and cannot buy new Licenses from the Bureau register (p.248).");
    else if (notices > e.notices) notes.push("Probation: the Wage drops one Tier next Week and the supervisor gains Firm leverage against you (p.248).");
  }
  changes["system.econ22.notices"] = notices;
  changes["system.morale.value"] = morale;
  if (pay.total) changes["system.mag"] = (input.from === "mag" ? funds - cost : mag) + pay.total;
  if (home.rental?.drift) {
    const d6 = await new foundry.dice.Roll("1d6").evaluate({allowInteractive: false});
    if (d6.total === 1) notes.push(`${home.name}: the rock drifts miles off-course (d6 = 1): +1 Notice or 10♄ skiff fare.`);
  }
  const before = calendar22(source.econ22).label;
  changes["system.econ22.day"] = nextWeekDay22(e.day);
  await actor.update(changes);

  // 3 — the Rupture, for the Intercessor.
  const r = await new foundry.dice.Roll("1d6").evaluate({allowInteractive: false}), rupture = rupture22(r.total);
  await chat(actor, `<h3>Rupture · ${escapeHTML(actor.name)}'s Week</h3><p>d6 = ${r.total}: <strong>${escapeHTML(rupture.label)}</strong>. ${escapeHTML(rupture.text)}</p><p class="hint">Rules 2.2 p.247.</p>`, {whisper: gmWhisper()});
  return chat(actor, `<h3>${escapeHTML(actor.name)}: ${escapeHTML(before)}</h3>
    <p>Basket paid: <strong>${money(cost)}</strong> from ${input.from === "savings" ? "Savings" : "Carried Mag"} (${escapeHTML(home.districtLabel)}).</p>
    ${stanceLine ? `<p>${stanceLine}</p>` : `<p>No Wage this Week.</p>`}
    ${notes.length ? `<ul class="r21-mods">${notes.map(note => `<li>${escapeHTML(note)}</li>`).join("")}</ul>` : ""}
    <p>Notices: ${notices} (${escapeHTML(noticeState22(notices).label)}). Next: ${escapeHTML(calendar22({...source.econ22, day: nextWeekDay22(e.day)}).label)}.</p><p class="hint">Rules 2.2 pp.246–248.</p>`);
}

/** Settlement Days (pp.247-248): Rent, Cultivation Dues, Fixed Bills and Capital, then a new Moon. */
export async function settlement22(actor) {
  const source = actor.toObject().system, e = econ22(source.econ22), home = housing22(source.econ22), mag = int(source.mag), savings = int(source.savings);
  if (e.day < 29 && !await Dialog().confirm({classes: ["swords-fit-dialog"], window: {title: "Settlement Days"}, content: `<p>It is Day ${e.day}. Close the Moon now?</p>`, rejectClose: false})) return null;
  const assets = allAssets21(source, actor.items?.contents ?? []), job = workingJob22(actor), fired = noticeState22(e.notices).fired;
  const dues = cultivationDues22(fired ? (job ? {...job, status: "Unregistered"} : null) : job);
  const bills = [];
  if (home.share > 0) bills.push({key: "rent", label: `Rent: ${home.name}${home.roommates ? ` (your share with ${home.roommates} roommate${home.roommates === 1 ? "" : "s"})` : ""}`, cost: home.share,
    unpaid: "Eviction: the Landlord cuts your block's power or anti-grav, locks your door or sends collectors — unless the tenants organize a Rent Strike."});
  if (job) bills.push({key: "dues", label: `Cultivation Dues: ${job.job} Barang (${job.kind === "basic" ? "Basic" : "Advanced"}${dues ? "" : `, ${fired ? "Unregistered" : job.status}`})`, cost: dues,
    unpaid: "The Bureau shuts down one of your Licenses until every overdue fee is paid."});
  const debtStars = assetStars(assets, "debt"), kin = assetStars(assets, "kin"), insurance = assetStars(assets, "reincarnationInsurance");
  if (debtStars && e.debt) bills.push({key: "debt", label: `Debt: 1/10 of the ${money(e.debt)} principal`, cost: debtPayment22(e.debt), unpaid: "Two missed Moons in a row add +1 Star to the Debt and send collectors."});
  if (kin) bills.push({key: "kin", label: `Kin dues (${kin} Stars × 10♄)`, cost: kinDues22(kin), unpaid: "Lose 1 Star of Kin."});
  if (insurance) bills.push({key: "insurance", label: `Reincarnation Insurance (${insurance} Stars × 500♄)`, cost: insurance22(insurance), unpaid: "The policy lapses."});
  const capital = assets.filter(asset => asset.key === "capital" && int(asset.stars) > 0);
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `Settlement Days · ${actor.name}`}, position: {width: 560},
    content: `<p class="hint">Days 29–30 of Moon ${e.moon}. Carried ${money(mag)} · Savings ${money(savings)}. Rules 2.2 pp.247–248.</p>
      <fieldset><legend>Bills</legend>${bills.length ? bills.map(bill => `<label class="attack-option" data-tooltip="${escapeHTML(`Unpaid: ${bill.unpaid}`)}"><input type="checkbox" name="p-${bill.key}" ${bill.cost > 0 ? "checked" : "checked disabled"}> ${escapeHTML(bill.label)} — ${money(bill.cost)}</label>`).join("") : "<p>No bills this Moon.</p>"}
      ${debtStars && !e.debt ? `<p class="hint">You hold Debt: enter its principal under Week &amp; Settlement to have the 1/10 payment billed.</p>` : ""}
      <label>Pay from<select name="from"><option value="mag">Carried Mag</option><option value="savings">Savings</option></select></label></fieldset>
      ${capital.length ? `<fieldset><legend>Capital: Extraction Stance (p.95)</legend>${capital.map((asset, index) => `<label>${escapeHTML(asset.name ?? "Capital")} ${"✦".repeat(int(asset.stars))}<select name="c-${index}">${Object.entries(EXTRACTION_22).map(([key, stance]) => `<option value="${key}">${escapeHTML(stance.label)} (${money(capitalYield22(asset.stars, key))})</option>`).join("")}</select></label>`).join("")}
        <ul class="r21-mods">${Object.values(EXTRACTION_22).map(stance => `<li><strong>${escapeHTML(stance.label)}:</strong> ${escapeHTML(stance.text)}</li>`).join("")}</ul>
        <label>Yield goes to<select name="to"><option value="savings">Savings</option><option value="mag">Carried Mag</option></select></label></fieldset>` : ""}`,
    ok: {label: "Settle the Moon", callback: (event, button) => {
      const f = button.form.elements;
      return {paid: Object.fromEntries(bills.map(bill => [bill.key, bill.cost <= 0 || !!f.namedItem(`p-${bill.key}`)?.checked])), from: f.namedItem("from")?.value === "savings" ? "savings" : "mag",
        stances: capital.map((asset, index) => f.namedItem(`c-${index}`)?.value ?? "hold"), to: f.namedItem("to")?.value === "mag" ? "mag" : "savings"};
    }}, rejectClose: false});
  if (!input) return null;
  const cost = bills.reduce((sum, bill) => sum + (input.paid[bill.key] ? bill.cost : 0), 0), funds = input.from === "savings" ? savings : mag;
  if (cost > funds) throw new Error(`The bills you ticked come to ${money(cost)} but ${input.from === "savings" ? "Savings hold" : "you carry"} ${money(funds)}. Untick what goes unpaid.`);
  const wallet = {mag, savings};
  wallet[input.from] -= cost;
  const notes = [], lines = bills.map(bill => `<li>${escapeHTML(bill.label)}: ${input.paid[bill.key] ? `paid ${money(bill.cost)}` : `<strong>unpaid</strong> — ${escapeHTML(bill.unpaid)}`}</li>`);
  for (const [index, asset] of capital.entries()) {
    const key = input.stances[index], stance = EXTRACTION_22[key] ?? EXTRACTION_22.hold, income = capitalYield22(asset.stars, key);
    wallet[input.to] += income;
    let crisis = stance.crisis === "auto";
    if (stance.crisis === "roll") { const d6 = await new foundry.dice.Roll("1d6").evaluate({allowInteractive: false}); crisis = d6.total <= 3; notes.push(`Squeeze d6 = ${d6.total}${crisis ? ": Capital Crisis" : ": no Crisis"}.`); }
    lines.push(`<li>${escapeHTML(asset.name ?? "Capital")} · ${escapeHTML(stance.label)}: +${money(income)} to ${input.to === "mag" ? "Carried Mag" : "Savings"}${crisis ? ". <strong>Capital Crisis</strong>: the Intercessor declares workers striking, the Sects hiking your material (Debt ✦ to Caishen or lose 1 Star), or a workplace accident (pay this Moon's yield as hush money or draw Law Knights)" : ""}${key === "superExploit" ? "; −1 die to worker Disposition" : ""}.</li>`);
  }
  const changes = {"system.mag": wallet.mag, "system.savings": wallet.savings, "system.econ22.day": 1, "system.econ22.moon": e.moon + 1, "system.econ22.clothingWeeks": 0};
  if (e.fuelMorale) { changes["system.morale.value"] = Math.max(0, int(source.morale?.value) - 1); changes["system.econ22.fuelMorale"] = false; notes.push("Unpaid Fuel & Light: −1 Morale at the Week's end."); }
  if (e.clothingWeeks) notes.push(`Clothing & Repair went unpaid ${e.clothingWeeks} Week${e.clothingWeeks === 1 ? "" : "s"}: for each, one piece of worn Armor loses 1 Soak, or one Weapon or Tool loses 3 Durability (apply by hand).`);
  if (bills.some(bill => !input.paid[bill.key] && bill.key === "rent")) notes.push("An Eviction is a Material Shift: +4d and halved time on relevant Change God's Mind Checks against you.");
  notes.push("Organizations with Standing: pay their Obligation by hand (pp.252–253).");
  await actor.update(changes);
  return chat(actor, `<h3>${escapeHTML(actor.name)}: Settlement Days, Moon ${e.moon}</h3><ul class="r21-mods">${lines.join("")}</ul>
    ${notes.length ? `<ul class="r21-mods">${notes.map(note => `<li>${escapeHTML(note)}</li>`).join("")}</ul>` : ""}
    <p>Carried ${money(wallet.mag)} · Savings ${money(wallet.savings)}. Moon ${e.moon + 1} begins on Day 1.</p><p class="hint">Rules 2.2 pp.95, 247–248.</p>`);
}
