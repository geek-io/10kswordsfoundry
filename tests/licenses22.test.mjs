import test from "node:test";
import assert from "node:assert/strict";
import {JOB_BOARDS_22, LICENSE_XP_22, licenseXp22, adjacentTiles22, boardState22, heldTiles22, licenseBlock22} from "../scripts/licenses22.mjs";

const states = (job, owned) => Object.fromEntries(boardState22(job, owned).tiles.map(tile => [tile.pos, tile.state]));

test("2.2 License Boards (p.115): the ★ tile opens the Board, then only orthogonal neighbours of earned Licenses", () => {
  assert.deepEqual(adjacentTiles22("B2"), ["A2", "C2", "B1", "B3"]);
  assert.deepEqual(adjacentTiles22("A1"), ["B1", "A2"]);
  assert.deepEqual(adjacentTiles22("C3"), ["B3", "C2"]);
  assert.deepEqual(adjacentTiles22("D4"), []);
  const closed = states("Asuri", []);
  assert.equal(closed.B2, "available", "Black-Red Demon Thews is the Opening License");
  assert.equal(Object.values(closed).filter(state => state === "available").length, 1);
  const opened = states("Asuri", ["B2"]);
  assert.deepEqual([opened.B2, opened.A2, opened.C2, opened.B1, opened.B3, opened.A1, opened.C3], ["licensed", "available", "available", "available", "available", "locked", "locked"]);
  const corner = states("Asuri", ["B2", "A2"]);
  assert.deepEqual([corner.A1, corner.A3, corner.C1], ["available", "available", "locked"]);
  const board = boardState22("Asuri", ["B2"]);
  assert.deepEqual([board.cultivation, board.status, board.start, board.opened, board.count], ["Demon Body", "Registered", "B2", true, 1]);
  assert.equal(boardState22("Nobody", []), null);
  // The opening tile is not always the centre.
  for (const job of Object.keys(JOB_BOARDS_22)) {
    const state = boardState22(job, []);
    assert.deepEqual(state.tiles.filter(tile => tile.state === "available").map(tile => tile.pos), [state.start], job);
  }
});

test("2.2 Licenses cost 10 XP, 5 with a Yantra Manual, and need the Barang ingested (pp.106, 198)", () => {
  assert.deepEqual([LICENSE_XP_22, licenseXp22(), licenseXp22({manual: true})], [10, 10, 5]);
  assert.equal(licenseBlock22("Asuri", [], "B2", {xp: 10}), "");
  assert.match(licenseBlock22("Asuri", [], "B2", {xp: 9}), /costs 10 XP; you have 9/);
  assert.equal(licenseBlock22("Asuri", [], "B2", {xp: 5, manual: true}), "");
  assert.match(licenseBlock22("Asuri", [], "A2", {xp: 10}), /Opening License first/);
  assert.match(licenseBlock22("Asuri", ["B2"], "A1", {xp: 10}), /not orthogonally next/);
  assert.match(licenseBlock22("Asuri", ["B2"], "B2", {xp: 10}), /already Licensed/);
  assert.match(licenseBlock22("Asuri", [], "B2", {xp: 10, barang: false}), /Ingest the Asuri Barang/);
  assert.match(licenseBlock22("Asuri", [], "Z9", {xp: 10}), /not on this License Board/);
});

test("2.2 License Boards: Yantras and Gear already on the sheet count as Licensed", () => {
  assert.deepEqual(heldTiles22("Asuri", [], ["Black Red Demon Thews", "Asuri Kalikhadga", "Dagger"]), ["B2", "C3"]);
  assert.deepEqual(heldTiles22("Asuri", ["A2"], ["black-red demon thews"]), ["A2", "B2"]);
  assert.deepEqual(heldTiles22("Asuri", ["Z9"], []), []);
  assert.deepEqual(heldTiles22("Nobody", ["B2"], []), []);
});

test("2.2 sheet: a Board for every Barang and every Board shown by hand, with tile states, the item on the sheet and the Cultivation rating", async () => {
  const {licenseBoards22} = await import("../scripts/sheet21.mjs");
  const item = (name, type, system = {}) => ({id: name, name, type, system});
  const actor = {flags: {"10kswordsfoundry": {licenses22: [{job: "Nezha", owned: ["B2"], shown: true}, {job: "Nobody", owned: ["B2"]}]}}, system: {cultivations: {}, esoteric: [{name: "Demon Body", value: 2, core: "phy"}]},
    items: {contents: [item("Six-Armed Asura Spider", "barang", {sect: "Asuri", ingested: true}), item("Black Red Demon Thews", "technique")]}};
  const view = licenseBoards22(actor), [asuri, nezha] = view.boards, tile = (board, pos) => board.tiles.find(entry => entry.pos === pos);
  assert.deepEqual(view.boards.map(board => board.job), ["Asuri", "Nezha"]);
  assert.equal(view.choices.length, 18);
  assert.deepEqual([asuri.barang, asuri.count, asuri.ratingStars, asuri.removable], [true, 1, "✦✦", false]);
  assert.deepEqual([tile(asuri, "B2").licensed, tile(asuri, "B2").itemId, tile(asuri, "B2").canGet, tile(asuri, "B2").noted], [true, "Black Red Demon Thews", false, false], "a Yantra on the sheet counts as Licensed");
  assert.deepEqual([tile(asuri, "A2").available, tile(asuri, "A2").canTake, tile(asuri, "A2").weak, tile(asuri, "A1").locked, tile(asuri, "A1").canTake, tile(asuri, "A1").weak], [true, true, false, true, false, true]);
  assert.deepEqual([tile(asuri, "C3").meridianLabel, tile(asuri, "C3").priceText, tile(asuri, "B2").meridianLabel], ["0 Meridians", "5,000♄", "Liver (Open)"]);
  assert.deepEqual([nezha.barang, nezha.hasBarang, nezha.ratingStars, nezha.removable, tile(nezha, "B2").canGet, tile(nezha, "B2").noted], [false, false, "none", true, true, true]);
  const empty = licenseBoards22({flags: {}, system: {}, items: {contents: []}});
  assert.deepEqual([empty.boards.length, empty.choices.length], [0, 20]);
});

test("0.3.6: removing a Barang hides its Board; the Licenses stay recorded and return with the Barang", async () => {
  const {licenseBoards22, jobItems22, jobRows22} = await import("../scripts/sheet21.mjs");
  const item = (name, type, system = {}) => ({id: name, name, type, system});
  const spider = item("Six-Armed Asura Spider", "barang", {sect: "Asuri", ingested: true}), thews = item("Black Red Demon Thews", "technique"), blade = item("Asuri Kalikhadga", "weapon"), knife = item("Dagger", "weapon");
  const flags = {"10kswordsfoundry": {licenses22: [{job: "Asuri", owned: ["B2", "A2"]}]}};
  const withBarang = {flags, system: {}, items: {contents: [spider, thews, blade, knife]}}, without = {flags, system: {}, items: {contents: [thews, blade, knife]}};
  assert.deepEqual(licenseBoards22(withBarang).boards.map(board => [board.job, board.count, board.removable]), [["Asuri", 3, false]]);
  assert.deepEqual(licenseBoards22(without).boards, [], "no Barang on the sheet, no Board, even with Licenses recorded and Yantras held");
  assert.ok(licenseBoards22(without).choices.includes("Asuri"), "Show Board can still bring it up");
  assert.deepEqual(jobItems22(withBarang, "Asuri").map(entry => entry.name), ["Black Red Demon Thews", "Asuri Kalikhadga"], "only this Job's Yantras and Gear");
  assert.deepEqual(jobItems22(withBarang, "Nobody"), []);
  const basic = {flags: {}, system: {}, items: {contents: [item("Iron-Badge Beetle", "barang", {sect: "Law Knight"}), item("Shadow Shackle", "technique"), knife]}};
  assert.deepEqual(jobItems22(basic, "Law Knight").map(entry => entry.name), ["Shadow Shackle"]);
  assert.deepEqual(jobRows22({flags: {}, system: {}, items: {contents: [item("Shadow Shackle", "technique")]}}).rows, [], "a Basic Job row leaves with its Barang");
});

test("0.3.6: Esoteric Cultivation names are text on the sheet, not a field", async () => {
  const {readFileSync} = await import("node:fs");
  const read = name => readFileSync(new URL(`../templates/sheet/${name}.hbs`, import.meta.url), "utf8"), template = read("self") + read("licenses");
  assert.match(template, /\{\{#if \.\.\/book21\}\}<input name="system\.esoteric\.\{\{index\}\}\.name"[^>]*>\{\{else\}\}<button[^]*?<input type="hidden" name="system\.esoteric\.\{\{index\}\}\.name"/, "typed only under Rules 2.1");
  assert.match(template, /data-action="addEsoteric22"/);
  assert.match(template, /data-action="\{\{#if \.\.\/book21\}\}removeEquipment\{\{else\}\}removeBarang22\{\{\/if\}\}"/);
});
