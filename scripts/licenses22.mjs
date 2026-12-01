// Rules 2.2 Job License Boards (pp.106, 115, 198). Pure rules; the sheet actions live in sheet21.mjs.
import {JOB_BOARDS_22} from "./job-boards22.mjs?v=0.3.13";
import {BASIC_JOBS_22} from "./basic-jobs22.mjs?v=0.3.13";

export {JOB_BOARDS_22, BASIC_JOBS_22};
/** A new License costs 10 XP on an Advanced Job's Board (p.198); a Yantra Manual halves it (p.106). */
export const LICENSE_XP_22 = 10;
/** A Basic Job's one Yantra costs 5 XP to License (pp.110, 198). Half of 5 is rounded up to 3 with a Manual. */
export const BASIC_LICENSE_XP_22 = 5;
export const licenseXp22 = ({manual = false, basic = false} = {}) => { const cost = basic ? BASIC_LICENSE_XP_22 : LICENSE_XP_22; return manual ? Math.ceil(cost / 2) : cost; };

/** Macca for a Basic Yantra (p.110): listed at 50♄; 0♄ State, 10♄ Registered or Unregistered, 35♄ Illegal. */
export const BASIC_YANTRA_LIST_22 = 50;
export const BASIC_YANTRA_PRICE_22 = {State: 0, Registered: 10, Unregistered: 10, Illegal: 35};
export const basicYantraPrice22 = status => BASIC_YANTRA_PRICE_22[status] ?? BASIC_YANTRA_LIST_22;

/** On-the-Job Training: +✦ in the Job's Cultivation, never taking it above ✦✦✦ (pp.105, 110). */
export const OJT_CAP_22 = 3;
export const ojtRating22 = current => { const now = Math.max(0, Math.trunc(Number(current) || 0)); return now >= OJT_CAP_22 ? now : now + 1; };

/** Daily Wage Tiers named on the Advanced Job pages and p.221. */
export const WAGE_TIERS_22 = {Starved: 1, Deprived: 3, Reproduction: 6, Margin: 9, Secured: 12};
/** Weekly Shift Pay is the daily wage × 5 (p.221). */
export const WEEK_SHIFT_DAYS_22 = 5;

/** What a Job pays and how the law treats it: a Basic Job (pp.110-114) or an Advanced Job (its Board page). Null for an unknown Job. */
export function jobInfo22(job) {
  const basic = BASIC_JOBS_22[job];
  if (basic) return {job, kind: "basic", code: basic.code, status: basic.status, wage: basic.wage, extra: basic.extra, wageText: `${basic.wage}♄ per day${basic.extra ? ` + ${basic.extra}` : ""}`,
    cultivation: basic.ojt, work: basic.group, page: basic.page, yantra: basic.yantra, yantraId: basic.yantraId, cost: basic.cost, price: basicYantraPrice22(basic.status)};
  const board = JOB_BOARDS_22[job];
  if (!board) return null;
  const text = String(board.wage ?? ""), cut = text.lastIndexOf(" · "), pay = cut >= 0 ? text.slice(cut + 3) : text, amount = pay.match(/(\d+)♄\/day/);
  const bench = pay.match(/\((\d+)♄ bench pay\)/), extra = pay.replace(/^.*?♄\/day\)?/, "").replace(/^\s*\+\s*/, "").trim();
  return {job, kind: "advanced", code: "", status: board.status ?? "", wage: amount ? Number(amount[1]) : 0, extra: bench ? "" : extra, bench: bench ? Number(bench[1]) : 0,
    wageText: pay, cultivation: board.cultivation, work: cut >= 0 ? text.slice(0, cut) : "", page: board.page};
}

/** Pay for a number of days at a Job's daily wage. */
export const wagePay22 = (job, days = 1) => Math.max(0, Math.trunc(Number(days) || 0)) * (jobInfo22(job)?.wage ?? 0);

const COLUMNS = "ABC", ROWS = "123";
const norm = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");

/** The tiles orthogonally next to a tile ("B2" -> A2, C2, B1, B3). */
export function adjacentTiles22(pos) {
  const column = COLUMNS.indexOf(String(pos ?? "")[0]), row = ROWS.indexOf(String(pos ?? "")[1]);
  if (column < 0 || row < 0) return [];
  return [[column - 1, row], [column + 1, row], [column, row - 1], [column, row + 1]]
    .filter(([c, r]) => c >= 0 && c < 3 && r >= 0 && r < 3).map(([c, r]) => `${COLUMNS[c]}${ROWS[r]}`);
}

/**
 * The state of each tile on one Board: "licensed", "available" (the ★ Opening License while the Board is closed, afterwards
 * any tile orthogonally adjacent to a License already earned) or "locked".
 */
export function boardState22(job, owned = []) {
  const board = JOB_BOARDS_22[job];
  if (!board) return null;
  const held = new Set((owned ?? []).filter(pos => board.tiles.some(tile => tile.pos === pos)));
  const start = board.tiles.find(tile => tile.start)?.pos ?? "B2";
  const reach = new Set(held.size ? [...held].flatMap(adjacentTiles22) : [start]);
  return {job, cultivation: board.cultivation, status: board.status ?? "", wage: board.wage ?? "", page: board.page, start, opened: held.has(start), count: held.size,
    tiles: board.tiles.map(tile => ({...tile, state: held.has(tile.pos) ? "licensed" : reach.has(tile.pos) ? "available" : "locked"}))};
}

/** Which Licenses a character holds on a Board: those recorded on it plus any of the Board's Yantras or Gear already on the sheet. */
export function heldTiles22(job, recorded = [], itemNames = []) {
  const board = JOB_BOARDS_22[job];
  if (!board) return [];
  const names = new Set(itemNames.map(norm));
  return board.tiles.filter(tile => recorded.includes(tile.pos) || names.has(norm(tile.item ?? tile.name)) || names.has(norm(tile.name))).map(tile => tile.pos);
}

/** Why a License cannot be taken yet, or "" when it can. */
export function licenseBlock22(job, owned, pos, {xp = 0, manual = false, barang = true} = {}) {
  const state = boardState22(job, owned), tile = state?.tiles.find(entry => entry.pos === pos);
  if (!tile) return "That tile is not on this License Board.";
  if (tile.state === "licensed") return `${tile.name} is already Licensed.`;
  if (!barang) return `Ingest the ${job} Barang first: a License can only be learned while its Barang is ingested (2.2 p.106).`;
  if (tile.state === "locked") return state.count ? `${tile.name} is not orthogonally next to a License you hold (2.2 p.115).` : `Open the Board with its ★ Opening License first (2.2 p.115).`;
  const cost = licenseXp22({manual});
  if (xp < cost) return `A new License costs ${cost} XP; you have ${xp}.`;
  return "";
}
