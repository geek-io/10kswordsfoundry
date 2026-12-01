import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {BASIC_JOBS_22, JOB_BOARDS_22, BASIC_LICENSE_XP_22, WEEK_SHIFT_DAYS_22, WAGE_TIERS_22, licenseXp22, basicYantraPrice22, ojtRating22, jobInfo22, wagePay22} from "../scripts/licenses22.mjs";
import {CULTIVATIONS_21} from "../scripts/rules21.mjs";

const load = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));

test("Rules 2.2 Basic Jobs (pp.110-114): 36 Jobs on the d66 with Status, wage, On-the-Job Training, Barang and Yantra", () => {
  const jobs = Object.entries(BASIC_JOBS_22);
  assert.equal(jobs.length, 36);
  assert.deepEqual(jobs.map(([, job]) => job.code), Array.from({length: 36}, (unused, index) => `${Math.floor(index / 6) + 1}${index % 6 + 1}`));
  const labels = new Set(Object.values(CULTIVATIONS_21).map(entry => entry.label));
  for (const [name, job] of jobs) {
    assert.equal(job.status, {1: "State", 2: "Registered", 3: "Registered", 4: "Registered", 5: "Unregistered", 6: "Illegal"}[job.code[0]], name);
    assert.ok(labels.has(job.ojt), `${name}: ${job.ojt} is a Cultivation on the sheet`);
    assert.ok([1, 3, 6, 9].includes(job.wage), name);
    assert.match(job.cost, /^[✹❂]$/, name);
    assert.ok(job.page >= 110 && job.page <= 114, name);
    assert.ok(!JOB_BOARDS_22[name], name);
    if (job.status === "Unregistered") assert.ok(job.wage <= WAGE_TIERS_22.Deprived, `${name}: an Unregistered wage cannot exceed Deprived (p.107)`);
  }
  assert.deepEqual(BASIC_JOBS_22["Law Knight"], {code: "11", status: "State", group: "State Jobs", wage: 6, extra: "", ojt: "Beast Shrine", barang: "Iron-Badge Beetle", barangId: BASIC_JOBS_22["Law Knight"].barangId,
    yantra: "Shadow Shackle", yantraId: BASIC_JOBS_22["Law Knight"].yantraId, cost: "✹", page: 110, meridian: "liver"});
  assert.deepEqual([BASIC_JOBS_22.Manager.wage, BASIC_JOBS_22.Manager.ojt, BASIC_JOBS_22.Manager.yantra], [9, "Organizing", "Clock Eye"]);
  assert.deepEqual([BASIC_JOBS_22.Judge.barang, BASIC_JOBS_22["Night Watchman"].barang], ["Seal-Hornet", "Owl-Moth"], "names the page layout joins are repaired");
  assert.deepEqual([BASIC_JOBS_22.Reaper.wage, BASIC_JOBS_22.Reaper.extra, BASIC_JOBS_22.Revolutionary.extra, BASIC_JOBS_22["Ghost-Sweeper"].wage], [1, "bounties", "Pouches", 1]);
  assert.equal(BASIC_JOBS_22["Bio-Vat Technician"].group, "Registered: Construction, Factory & Extraction");
});

test("Rules 2.2 Basic Jobs: the compendium holds each Yantra and each Barang", () => {
  const yantras = load("sects-21").items.filter(item => item.flags["10kswordsfoundry"].sect21.basic), folders = load("sects-21").folders;
  const barang = load("barang-21").items.filter(item => item.flags["10kswordsfoundry"].barang21.basic22);
  assert.deepEqual([yantras.length, barang.length], [36, 36]);
  const top = folders.find(folder => folder.name === "Basic Jobs" && !folder.folder);
  assert.deepEqual(folders.filter(folder => folder.folder === top._id).map(folder => folder.name), ["State Jobs", "Registered: Office, Service & Retail", "Registered: Construction, Factory & Extraction", "Registered: Transport, Docks & Utilities", "Unregistered Jobs", "Illegal Jobs"]);
  for (const [name, job] of Object.entries(BASIC_JOBS_22)) {
    const yantra = yantras.find(item => item._id === job.yantraId), bug = barang.find(item => item._id === job.barangId);
    assert.deepEqual([yantra.name, yantra.type, yantra.system.sect, yantra.system.burnArdor, yantra.system.installArdor], [job.yantra, "technique", name, job.cost === "✹" ? 1 : 0, job.cost === "❂" ? 1 : 0], name);
    assert.deepEqual([bug.name, bug.type, bug.system.sect, bug.system.cultivation, bug.system.ingested], [job.barang, "barang", name, job.ojt, false], name);
    // 0.3.12: the revised 2.2 book prints each Basic Yantra's Meridian, always one of the four open at the start.
    assert.equal(yantra.flags["10kswordsfoundry"].meridian22, job.meridian, name);
    assert.ok(["crown", "heart", "spine", "liver"].includes(job.meridian), name);
    assert.match(yantra.system.description, /It slots into the (Crown|Heart|Spine|Liver) Meridian\./, name);
    assert.equal(yantra.flags["10kswordsfoundry"].sect21.stars, 0, "no Cultivation Stars are needed to use it");
  }
  const shackle = yantras.find(item => item.name === "Shadow Shackle");
  assert.match(shackle.system.description, /stamps or points at a target's shadow within 10m/);
  assert.match(shackle.system.description, /0♄ for a State Job/);
  assert.match(yantras.find(item => item.name === "Debt Scent").system.description, /fear-sweat/);
  assert.match(shackle.system.description, /Sidhi-iron/, "a word the revised layout joins is repaired");
  const count = key => Object.values(BASIC_JOBS_22).filter(job => job.meridian === key).length;
  assert.deepEqual([count("spine"), count("crown"), count("liver"), count("heart")], [13, 11, 8, 4]);
  assert.deepEqual([BASIC_JOBS_22["Law Knight"].meridian, BASIC_JOBS_22.Arithmetician.meridian, BASIC_JOBS_22.Machinist.meridian, BASIC_JOBS_22.Reaper.meridian], ["liver", "crown", "heart", "spine"]);
});

test("Rules 2.2 Basic Jobs: License 5 XP, Yantra price by Job Status, OJT cap, wages (pp.107, 110, 221)", () => {
  assert.deepEqual([BASIC_LICENSE_XP_22, licenseXp22({basic: true}), licenseXp22({basic: true, manual: true}), licenseXp22(), licenseXp22({manual: true})], [5, 5, 3, 10, 5]);
  assert.deepEqual(["State", "Registered", "Unregistered", "Illegal", ""].map(basicYantraPrice22), [0, 10, 10, 35, 50]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(ojtRating22), [1, 2, 3, 3, 4, 5]);
  assert.deepEqual(WAGE_TIERS_22, {Starved: 1, Deprived: 3, Reproduction: 6, Margin: 9, Secured: 12});
  const knight = jobInfo22("Law Knight"), asuri = jobInfo22("Asuri"), aswang = jobInfo22("Aswang");
  assert.deepEqual([knight.kind, knight.status, knight.wage, knight.wageText, knight.price, knight.cultivation], ["basic", "State", 6, "6♄ per day", 0, "Beast Shrine"]);
  assert.deepEqual([jobInfo22("Thief").price, jobInfo22("Thief").wageText, jobInfo22("Clerk").price], [35, "1♄ per day + cuts", 10]);
  assert.deepEqual([asuri.kind, asuri.status, asuri.wage, asuri.bench, asuri.cultivation], ["advanced", "Registered", 9, 3, "Demon Body"]);
  assert.deepEqual([aswang.wage, aswang.extra, jobInfo22("Sapphire Star").wage, jobInfo22("Nezha").wage, jobInfo22("Nobody")], [1, "bounties", 12, 0, null]);
  for (const job of Object.keys(JOB_BOARDS_22)) { const info = jobInfo22(job); if (info.wage) assert.ok(Object.values(WAGE_TIERS_22).includes(info.wage), job); }
  assert.deepEqual([wagePay22("Manager", WEEK_SHIFT_DAYS_22), wagePay22("Manager", 0), wagePay22("Nezha", 5), wagePay22("Nobody", 5)], [45, 0, 0, 0]);
});

test("2.2 sheet: Job & Wage rows follow the Barang on the sheet, the ingested Job first", async () => {
  const {jobRows22, licenseBoards22} = await import("../scripts/sheet21.mjs");
  const item = (name, type, system = {}) => ({id: name, name, type, system});
  const actor = {flags: {"10kswordsfoundry": {licenses22: [{job: "Clerk", owned: ["Y"]}]}}, system: {skills: {beastShrine: 2}, esoteric: [{name: "Demon Body", value: 1}]},
    items: {contents: [item("Six-Armed Asura Spider", "barang", {sect: "Asuri", ingested: false}), item("Iron-Badge Beetle", "barang", {sect: "Law Knight", ingested: true}), item("Paper-Mite", "barang", {sect: "Clerk", ingested: false}),
      item("Homebrew Bug", "barang", {sect: "Nobody", ingested: false}), item("Shadow Shackle", "technique")]}};
  const {rows} = jobRows22(actor), by = Object.fromEntries(rows.map(row => [row.job, row]));
  assert.deepEqual(rows.map(row => row.job), ["Law Knight", "Asuri", "Clerk"]);
  assert.deepEqual([by["Law Knight"].basic, by["Law Knight"].ingested, by["Law Knight"].canCollect, by["Law Knight"].week, by["Law Knight"].rating, by["Law Knight"].licensed, by["Law Knight"].itemId, by["Law Knight"].canTake, by["Law Knight"].canGet],
    [true, true, true, 30, "✦✦", true, "Shadow Shackle", false, false], "a Basic Yantra already on the sheet counts as Licensed");
  assert.deepEqual([by.Asuri.basic, by.Asuri.canCollect, by.Asuri.rating, by.Asuri.status], [false, false, "✦", "Registered"]);
  assert.deepEqual([by.Clerk.licensed, by.Clerk.canGet, by.Clerk.canTake, by.Clerk.price], [true, true, false, 10], "a recorded License without the Yantra offers Get");
  assert.deepEqual(licenseBoards22(actor).boards.map(board => board.job), ["Asuri"], "a Basic Job has no License Board");
  const fresh = jobRows22({flags: {}, system: {}, items: {contents: [item("Paper-Mite", "barang", {sect: "Clerk", ingested: true})]}}).rows[0];
  assert.deepEqual([fresh.licensed, fresh.canTake, fresh.xp, fresh.rating], [false, true, 5, "none"]);
});
