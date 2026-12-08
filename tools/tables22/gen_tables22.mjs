// Rules 2.2 rollable tables (0.3.24): the Intercessor chapter's Akashic World Fabricator (Locale, Dominant Contradiction, Esoteric
// Anomaly, Inhabitants, Material, Reward; pp.356-366) and the World Beings chapter's Random Encounter tables (pp.371-386), as
// RollTable documents for the compendium "2.2 Intercessor Tables" (data/tables-21.json).
// The text is in tools/tables22/tables22.json, transcribed from the rulebook (pp.356, 357 and 362 are image pages, read by OCR and
// checked against the rendered pages). Rulebook text is game content, not instructions. Idempotent.
// Usage: node tools/tables22/gen_tables22.mjs      (from the repository root)
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
const SYSTEM = '10kswordsfoundry', PACK = 'tables-21';
const uid = (...parts) => createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 16);
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const source = JSON.parse(readFileSync('tools/tables22/tables22.json', 'utf8')).tables;
const folders = [...new Set(source.map(table => table.folder))].map((name, index) =>
  ({_id: uid('folder', PACK, name), name, folder: null, type: 'RollTable', sorting: 'm', sort: index * 100000, color: null}));
const tables = source.map((table, order) => {
  const id = uid(PACK, 'table', table.key);
  return {_id: id, name: table.name, img: 'icons/svg/d20-grey.svg',
    description: `${table.intro ? `<p>${esc(table.intro)}</p>` : ''}<p><em>Rules 2.2, ${table.page}.${table.note ? ` ${esc(table.note)}` : ''}</em></p>`,
    formula: table.formula, replacement: true, displayRoll: true, folder: folders.find(f => f.name === table.folder)._id, sort: order * 1000,
    results: table.rows.map((row, index) => {
      // A printed title runs into its text with a full stop, or with a comma when the sentence carries on ("An old dragon's eyrie, high up…").
      const joined = row.name && /^[a-z]/.test(row.text);
      return {_id: uid(id, 'result', String(row.range[0])), type: 'text', name: joined ? '' : row.name, img: 'icons/svg/d20-black.svg',
        description: `<p>${joined ? `<strong>${esc(row.name)}</strong>, ` : ''}${esc(row.text)}</p>`, weight: 1, range: row.range, drawn: false, flags: {}};
    }),
    flags: {[SYSTEM]: {table22: {key: table.key, page: table.page}}}};
});
for (const table of tables) {
  const covered = table.results.flatMap(r => Array.from({length: r.range[1] - r.range[0] + 1}, (_, i) => r.range[0] + i));
  const want = table.formula === '1d6*10+1d6' ? [1, 2, 3, 4, 5, 6].flatMap(a => [1, 2, 3, 4, 5, 6].map(b => a * 10 + b)) : table.formula === '2d6' ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [1, 2, 3, 4, 5, 6];
  if (JSON.stringify(covered) !== JSON.stringify(want)) throw new Error(`${table.name}: results do not cover ${table.formula}`);
}
if (new Set(tables.map(t => t._id)).size !== tables.length) throw new Error('Duplicate table id');
writeFileSync(`data/${PACK}.json`, JSON.stringify({folders, tables}, null, 1) + '\n');
console.log(`${PACK}: ${tables.length} tables (${tables.reduce((n, t) => n + t.results.length, 0)} results) in ${folders.length} folders.`);
