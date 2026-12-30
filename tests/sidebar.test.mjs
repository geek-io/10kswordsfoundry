import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {addTool} from "../scripts/sidebar-tools.mjs";

const node = tag => ({tag, dataset: {}, children: [], append(child) { this.children.push(child); }, addEventListener() {}});
function directory() {
  const header = node("header"), create = node("div"), search = node("search"); header.children = [create, search];
  search.before = row => header.children.splice(header.children.indexOf(search), 0, row);
  header.querySelector = () => search;
  const row = () => header.children.find(child => "swordsTools" in child.dataset);
  return {header, root: {querySelector: query => query === "[data-swords-tools]" ? row() : query.startsWith("[data-swords-tool=") ? row()?.children.find(child => query.includes(`"${child.dataset.swordsTool}"`)) : header}};
}

test("the system's buttons share one row above the search bar, once each, with tooltips", () => {
  const saved = globalThis.document; globalThis.document = {createElement: node};
  try {
    const {header, root} = directory();
    for (let i = 0; i < 2; i++) { addTool(root, "importer", "Importer", "Import things.", () => {}); addTool(root, "discovery21", "Cultivator Discovery", "Make a character.", () => {}); }
    assert.deepEqual(header.children.map(child => child.tag), ["div", "div", "search"]);
    assert.deepEqual(header.children[1].children.map(button => button.textContent), ["Importer", "Cultivator Discovery"]);
    assert.ok(header.children[1].children.every(button => button.dataset.tooltip));
  } finally { globalThis.document = saved; }
});

test("hidden compendiums and Items do not rely on style.display, which Foundry's search filter rewrites", () => {
  const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  assert.doesNotMatch(read("scripts/sidebar-tools.mjs"), /entry\.style/);
  assert.match(read("styles/system.css"), /\.directory-item\.swords-other-rules \{ display: none !important; \}/);
});
