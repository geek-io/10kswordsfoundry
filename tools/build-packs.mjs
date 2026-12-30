// Compile data/<pack>.json catalogs into Foundry LevelDB compendium packs.
// Usage: node tools/build-packs.mjs [pack-name ...]
//   FOUNDRY_APP  Foundry install that provides classic-level (default: Windows install path)
//   PACK_ROOT    output folder for the compiled packs (default: packs)
//   PACK_BASE    folder with the manifest and data/ to build from (default: this system; modules/10kswords-203 for the Rules 2.0.3 module,
//                whose packs are written to that folder's packs/ unless PACK_ROOT is set)
// With no pack names, every pack in the manifest is rebuilt.
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const app=process.env.FOUNDRY_APP??'C:/Program Files/Foundry Virtual Tabletop/resources/app';
const base=process.env.PACK_BASE??'.';
const packRoot=process.env.PACK_ROOT??join(base,'packs');
const require=createRequire(join(app,'package.json'));
const {ClassicLevel}=require('classic-level');
const manifest=JSON.parse(await readFile(join(base,base==='.'?'system.json':'module.json'),'utf8'));
const all=manifest.packs.map(pack=>pack.name);
const wanted=process.argv.slice(2);
for(const name of wanted) assert.ok(all.includes(name),`Unknown pack: ${name}`);
const names=wanted.length?wanted:all;
for(const pack of names) {
if(manifest.packs.find(p=>p.name===pack).type==='Actor'){await buildActors(pack);continue;}
if(manifest.packs.find(p=>p.name===pack).type==='RollTable'){await buildTables(pack);continue;}
const source=JSON.parse(await readFile(join(base,`data/${pack}.json`),'utf8'));
await mkdir(packRoot,{recursive:true});
const database=new ClassicLevel(resolve(packRoot,pack),{keyEncoding:'utf8',valueEncoding:'json'});
await database.open();await database.clear();
const effects=database.sublevel('items.effects',{valueEncoding:'json'});
const items=database.sublevel('items',{valueEncoding:'json'}),folders=database.sublevel('folders',{valueEncoding:'json'});
for(const folder of source.folders)await folders.put(folder._id,folder);
for(const item of source.items){
for(const effect of item.effects??[])await effects.put(`${item._id}.${effect._id}`,effect);
await items.put(item._id,{...item,effects:(item.effects??[]).map(effect=>effect._id),ownership:{default:0},_stats:{coreVersion:'14.364',systemId:'10kswordsfoundry',systemVersion:manifest.version,createdTime:0,modifiedTime:0,lastModifiedBy:null}});
}
assert.equal((await items.keys().all()).length,source.items.length);
assert.equal((await folders.keys().all()).length,source.folders.length);
for(const item of source.items){assert.match(item._id,/^[a-z0-9]{16}$/);assert.ok(source.folders.some(f=>f._id===item.folder));assert.ok(item.name&&item.system.source&&item.system.description);}
for(const item of source.items){
 const stored=await items.get(item._id);
 assert.deepEqual(stored.effects,(item.effects??[]).map(effect=>effect._id));
 assert.deepEqual(await effects.getMany(stored.effects.map(id=>`${item._id}.${id}`)),item.effects??[]);
}
assert.equal((await effects.keys().all()).length,source.items.reduce((n,item)=>n+(item.effects?.length??0),0));
await database.close();console.log(`${pack}: built and read back ${source.items.length} items in ${source.folders.length} compendium folders.`);
}

// Actor packs (the 2.1 Bestiary): data/<pack>.json holds {folders, actors}; each actor's Items and their Effects are embedded,
// stored the way Foundry's server stores them: actors / actors.items (actorId.itemId) / actors.items.effects (actorId.itemId.effectId).
async function buildActors(pack){
const source=JSON.parse(await readFile(join(base,`data/${pack}.json`),'utf8'));
await mkdir(packRoot,{recursive:true});
const database=new ClassicLevel(resolve(packRoot,pack),{keyEncoding:'utf8',valueEncoding:'json'});
await database.open();await database.clear();
const sub=name=>database.sublevel(name,{valueEncoding:'json'});
const actors=sub('actors'),items=sub('actors.items'),itemEffects=sub('actors.items.effects'),actorEffects=sub('actors.effects'),folders=sub('folders');
const stats={coreVersion:'14.364',systemId:'10kswordsfoundry',systemVersion:manifest.version,createdTime:0,modifiedTime:0,lastModifiedBy:null};
for(const folder of source.folders)await folders.put(folder._id,folder);
let itemCount=0,effectCount=0;
for(const actor of source.actors){
 assert.match(actor._id,/^[a-z0-9]{16}$/);assert.ok(source.folders.some(f=>f._id===actor.folder),actor.name);assert.ok(actor.name&&actor.type);
 for(const effect of actor.effects??[])await actorEffects.put(`${actor._id}.${effect._id}`,effect);
 for(const item of actor.items??[]){
  assert.match(item._id,/^[a-z0-9]{16}$/);
  for(const effect of item.effects??[]){await itemEffects.put(`${actor._id}.${item._id}.${effect._id}`,effect);effectCount++;}
  await items.put(`${actor._id}.${item._id}`,{...item,effects:(item.effects??[]).map(effect=>effect._id),_stats:stats});itemCount++;
 }
 await actors.put(actor._id,{...actor,items:(actor.items??[]).map(item=>item._id),effects:(actor.effects??[]).map(effect=>effect._id),ownership:{default:0},_stats:stats});
}
assert.equal((await actors.keys().all()).length,source.actors.length);
assert.equal((await items.keys().all()).length,itemCount);
assert.equal((await itemEffects.keys().all()).length,effectCount);
assert.equal((await folders.keys().all()).length,source.folders.length);
await database.close();console.log(`${pack}: built and read back ${source.actors.length} actors (${itemCount} items, ${effectCount} item effects) in ${source.folders.length} compendium folders.`);
}

// RollTable packs (the 2.2 Intercessor tables): data/<pack>.json holds {folders, tables}; each table's results are embedded,
// stored as tables / tables.results (tableId.resultId).
async function buildTables(pack){
const source=JSON.parse(await readFile(join(base,`data/${pack}.json`),'utf8'));
await mkdir(packRoot,{recursive:true});
const database=new ClassicLevel(resolve(packRoot,pack),{keyEncoding:'utf8',valueEncoding:'json'});
await database.open();await database.clear();
const sub=name=>database.sublevel(name,{valueEncoding:'json'});
const tables=sub('tables'),results=sub('tables.results'),folders=sub('folders');
const stats={coreVersion:'14.364',systemId:'10kswordsfoundry',systemVersion:manifest.version,createdTime:0,modifiedTime:0,lastModifiedBy:null};
for(const folder of source.folders)await folders.put(folder._id,folder);
let resultCount=0;
for(const table of source.tables){
 assert.match(table._id,/^[a-z0-9]{16}$/);assert.ok(source.folders.some(f=>f._id===table.folder),table.name);assert.ok(table.name&&table.formula&&table.results.length);
 for(const result of table.results){assert.match(result._id,/^[a-z0-9]{16}$/);assert.ok(result.range[1]>=result.range[0]);await results.put(`${table._id}.${result._id}`,{...result,_stats:stats});resultCount++;}
 await tables.put(table._id,{...table,results:table.results.map(result=>result._id),ownership:{default:0},_stats:stats});
}
assert.equal((await tables.keys().all()).length,source.tables.length);
assert.equal((await results.keys().all()).length,resultCount);
assert.equal((await folders.keys().all()).length,source.folders.length);
await database.close();console.log(`${pack}: built and read back ${source.tables.length} tables (${resultCount} results) in ${source.folders.length} compendium folders.`);
}

// Fail the build if Foundry cannot reconstruct the embedded records.
process.env.PACK_ROOT=packRoot;process.env.PACK_NAMES=names.join(',');
await import("./check-pack-effects.mjs");
