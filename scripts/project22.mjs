// Rules 2.2 p.26 Projects (Extended Checks): Demand per Check, a Duration between Checks, a Goal of Successes (excess Strikes
// count as extra Successes) and a Limit of Checks. Stored on the actor as flags.10kswordsfoundry.projects22.
import {evaluate21, diceHTML21, partsHTML21, post21, stateFor21, skillRating} from "./roll21.mjs?v=0.3.25";
import {CORES, CULTIVATIONS_21} from "./rules21.mjs?v=0.3.25";
import {escapeHTML} from "./resolution.mjs?v=0.3.25";

const int = value => Math.trunc(Number(value) || 0);
const SYSTEM = "10kswordsfoundry";

/** p.26: "usually half the Goal + 1". */
export const defaultLimit22 = goal => Math.floor(Math.max(1, int(goal)) / 2) + 1;
/** Successes one Check adds: 0 on a failure, else 1 + excess Strikes (p.26). */
export const projectGain22 = (strikes, demand) => int(strikes) >= int(demand) ? 1 + int(strikes) - int(demand) : 0;
/** A project after one Check. `status`: active, done (Goal reached) or ended (Limit reached first). */
export function advanceProject22(project = {}, strikes = 0) {
  const gain = projectGain22(strikes, project.demand), progress = int(project.progress) + gain, checks = int(project.checks) + 1;
  const status = progress >= int(project.goal) ? "done" : checks >= int(project.limit) ? "ended" : "active";
  return {...project, progress, checks, status, gain};
}
/** p.26: "The result of the work is a gradient": how far it got. */
export const projectShare22 = project => Math.min(1, int(project.progress) / Math.max(1, int(project.goal)));
export function newProject22(data = {}) {
  const goal = Math.max(1, int(data.goal) || 6);
  return {id: data.id ?? globalThis.foundry?.utils?.randomID?.() ?? Math.random().toString(36).slice(2, 12), name: String(data.name || "Project"), kind: data.kind ?? "custom",
    core: CORES[data.core] ? data.core : "mnd", skill: String(data.skill ?? ""), demand: Math.max(1, int(data.demand) || 2), goal,
    limit: Math.max(1, int(data.limit) || defaultLimit22(goal)), duration: String(data.duration ?? "1 day"), progress: 0, checks: 0, status: "active",
    notes: String(data.notes ?? ""), apply: data.apply ?? null};
}

// ---- Sheet ----
const Dialog = () => foundry.applications.api.DialogV2;
export const projects22 = actor => structuredClone(actor.getFlag?.(SYSTEM, "projects22") ?? actor.flags?.[SYSTEM]?.projects22 ?? []);
const save = (actor, list) => actor.setFlag ? actor.setFlag(SYSTEM, "projects22", list) : actor.update({[`flags.${SYSTEM}.projects22`]: list});
const skillOptions = (selected, system = {}) => `<option value="">— none —</option>${Object.entries(CULTIVATIONS_21).map(([key, row]) => `<option value="${key}" ${key === selected ? "selected" : ""}>${escapeHTML(row.label)}</option>`).join("")}${(system.esoteric ?? []).map((entry, index) => `<option value="eso:${index}" ${`eso:${index}` === selected ? "selected" : ""}>${escapeHTML(entry.name || "Esoteric Cultivation")}</option>`).join("")}`;
const coreOptions = selected => Object.entries(CORES).map(([key, row]) => `<option value="${key}" ${key === selected ? "selected" : ""}>${escapeHTML(row.label)}</option>`).join("");

export function projectContext22(actor) {
  return projects22(actor).map(p => ({...p, skillLabel: CULTIVATIONS_21[p.skill]?.label ?? "", coreLabel: CORES[p.core]?.abbr ?? p.core, active: p.status === "active",
    statusLabel: p.status === "done" ? "Complete" : p.status === "ended" ? `Ended at the Limit (${Math.round(projectShare22(p) * 100)}% of the Goal)` : `Check ${p.checks + 1} of ${p.limit}`}));
}

/** New Project… (any Extended Check). */
export async function newProjectDialog22(actor, preset = {}) {
  const p = newProject22(preset);
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `New Project · ${actor.name}`}, position: {width: 480},
    content: `<label>Name<input name="name" value="${escapeHTML(p.name)}"></label>
      <label>Core<select name="core">${coreOptions(p.core)}</select></label><label>Cultivation<select name="skill">${skillOptions(p.skill, actor.system)}</select></label>
      <label>Demand (each Check)<input type="number" name="demand" min="1" value="${p.demand}"></label>
      <label>Duration (each Check)<input name="duration" value="${escapeHTML(p.duration)}"></label>
      <label>Goal (Successes)<input type="number" name="goal" min="1" value="${p.goal}"></label>
      <label>Limit (Checks)<input type="number" name="limit" min="1" value="${p.limit}"></label>
      <p class="hint">Goals run about 8–10 for difficult work, 11–15 for long opuses, 16+ for daunting tasks; the Limit is usually half the Goal + 1. Excess Strikes count as extra Successes (2.2 p.26).</p>`,
    ok: {label: "Start", callback: (event, button) => Object.fromEntries(["name", "core", "skill", "demand", "duration", "goal", "limit"].map(key => [key, button.form.elements[key].value]))}, rejectClose: false});
  if (!input) return null;
  return addProject22(actor, newProject22({...preset, ...input}));
}

export async function addProject22(actor, project) {
  await save(actor, [...projects22(actor), project]);
  return project;
}

export async function removeProject22(actor, id) {
  return save(actor, projects22(actor).filter(p => p.id !== id));
}

/** Roll the next Check of a Project. `onDone(actor, project)` runs when the Goal is reached (Crafting applies its work). */
export async function rollProject22(actor, id, {onDone = null} = {}) {
  const list = projects22(actor), index = list.findIndex(p => p.id === id), project = list[index];
  if (!project) throw new Error("That Project is gone.");
  if (project.status !== "active") throw new Error(`${project.name} is finished.`);
  const input = await Dialog().prompt({classes: ["swords-fit-dialog"], window: {title: `${project.name} · Check ${project.checks + 1}`},
    content: `<p>Demand ${project.demand}, after ${escapeHTML(project.duration)} of work. ${project.progress} of ${project.goal} Successes; Check ${project.checks + 1} of ${project.limit}.</p>
      <label>Core<select name="core">${coreOptions(project.core)}</select></label><label>Cultivation<select name="skill">${skillOptions(project.skill, actor.system)}</select></label>
      <label>Bonus / penalty dice (tools, a workshop, help)<input type="number" name="bonus" value="0"></label>`,
    ok: {label: "Roll", callback: (event, button) => ({core: button.form.elements.core.value, skill: button.form.elements.skill.value, bonus: button.form.elements.bonus.value})}, rejectClose: false});
  if (!input) return null;
  const bonus = int(input.bonus);
  if (CORES[input.core]) project.core = input.core;
  project.skill = String(input.skill ?? "");
  const system = actor.system, rating = skillRating(system, project.skill), state = stateFor21(actor, project.core, {skill: project.skill});
  if (bonus) state.parts.push({label: "Tools / help", value: bonus});
  const pool = int(system.cores?.[project.core]) + rating.value + state.total + bonus + int(system.checkBonus);
  const {roll, formula, results} = await evaluate21(pool);
  const strikes = results.filter(value => value >= 4).length, next = advanceProject22(project, strikes);
  delete next.gain;
  list[index] = next;
  await save(actor, list);
  const gain = projectGain22(strikes, project.demand);
  const outcome = next.status === "done" ? `<strong>Complete</strong> (${next.progress} of ${next.goal}).` : next.status === "ended" ? `<strong>The Limit is reached</strong> with ${next.progress} of ${next.goal} Successes: the result is a gradient (2.2 p.26).` : `${next.progress} of ${next.goal} Successes; ${next.limit - next.checks} Check(s) left.`;
  await post21(actor, roll, `<h3>${escapeHTML(project.name)} · Check ${next.checks} of ${next.limit}</h3><p class="r21-result ${gain ? "success" : "failure"}"><strong>${strikes} Strikes</strong> vs Demand ${project.demand} — ${gain ? `+${gain} Success${gain === 1 ? "" : "es"}` : "no progress"}</p>${diceHTML21(results)}<p>Pool ${pool}: ${CORES[project.core]?.abbr ?? ""} + ${escapeHTML(rating.label)}. ${formula}</p>${partsHTML21(state.parts)}<p>${outcome}</p>`);
  if (next.status === "done" && onDone) await onDone(actor, next);
  return next;
}
