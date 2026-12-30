import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";

// 0.3.25: a tall dialog (Start Week) ran past the top and bottom of the window and could not be scrolled.
test("every Rules 2.2 and 2.1 dialog carries a class that keeps it inside the window and scrolls its content", () => {
  let calls = 0;
  for (const file of [...readdirSync("scripts").filter(name => /2[12]\.mjs$/.test(name)), ...readdirSync("scripts/r21").map(name => `r21/${name}`)]) {
    const source = readFileSync(`scripts/${file}`, "utf8");
    for (const match of source.matchAll(/(?:Dialog\(\)|DialogV2\(\)|DialogV2)\.(?:prompt|wait|confirm)\(\{/g)) {
      const head = source.slice(match.index, match.index + 300).split("content:")[0];
      assert.match(head, /classes: \["swords-(fit|attack)-dialog"\]/, `${file}: ${head.slice(0, 90)}`);
      calls++;
    }
  }
  assert.ok(calls >= 85, `${calls} dialogs checked`);
  const css = readFileSync("styles/system.css", "utf8");
  for (const name of ["swords-fit-dialog", "swords-attack-dialog"]) {
    assert.ok(css.includes(`.application.${name} { max-height:calc(100dvh - 24px);`), name);
    assert.match(css, new RegExp(`\\.application\\.${name} \\.dialog-content \\{[^}]*overflow-y:auto`), name);
    assert.match(css, new RegExp(`\\.application\\.${name} \\.form-footer \\{ flex:0 0 auto;`), name);
  }
});
