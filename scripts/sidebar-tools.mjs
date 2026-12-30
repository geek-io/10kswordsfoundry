/** Adds a button to a row of its own above the directory's search bar, under Foundry's Create buttons. */
export function addTool(html,id,label,tooltip,callback) {
 const root=html?.querySelector?html:html?.[0];if(!root||root.querySelector(`[data-swords-tool="${id}"]`)) return;
 const button=document.createElement('button');button.type='button';button.dataset.swordsTool=id;button.textContent=label;button.dataset.tooltip=tooltip;
 button.addEventListener('click',()=>Promise.resolve(callback()).catch(error=>ui.notifications.error(error.message)));
 const header=root.querySelector('.directory-header,.header-actions,header');
 let row=root.querySelector('[data-swords-tools]');
 if(!row){row=document.createElement('div');row.className='header-actions action-buttons flexrow';row.dataset.swordsTools='';const search=header?.querySelector('search,.header-search,input[type="search"]');if(search)search.before(row);else if(header)header.append(row);else root.prepend(row);}
 row.append(button);
}
import {usesRules21,packRules,hiddenPack,hiddenItem20} from './rules-version.mjs?v=0.4.0';
export function registerSidebarTools() {
 const importer=(app,html)=>{
  if(game.user.isGM||game.user.can('ITEM_CREATE')||game.user.can('ACTOR_CREATE'))addTool(html,'importer','Importer','Create an Item or World Being by hand, or import several from pasted text or a file.',async()=>{const {openItemCreator}=await import('./item-creator.mjs?v=0.4.0');return openItemCreator(game.user.isGM||game.user.can('ITEM_CREATE')?'single':'world');});
 };
 Hooks.on('renderItemDirectory',importer);
 Hooks.on('renderActorDirectory',importer);
 // Rules 2.2 and 2.1: Cultivator Discovery. Any player may start one; nothing is created until a GM does it.
 Hooks.on('renderActorDirectory',(app,html)=>{if(usesRules21())addTool(html,'discovery21','Cultivator Discovery','Make a new character step by step. The GM reviews it before it becomes an Actor.',async()=>{const {openDiscovery21}=await import('./ruleset-register.mjs?v=0.4.0');return openDiscovery21();});});
 // The World Being creator is the GM's.
 Hooks.on('renderActorDirectory',(app,html)=>{if(usesRules21()&&game.user.isGM)addTool(html,'being','World Being','Make a World Being from the Bestiary, from the book\'s template or from nothing. Only a GM sees this.',async()=>{const {BeingMaker}=await import('./ink-being.mjs?v=0.4.0');return BeingMaker.open();});});
 // Compendia of the rulebooks this world does not play, and 2.0.3 world Items outside 2.0.3, are hidden from the lists. Nothing is deleted. A class, not an inline style: Foundry's search filter rewrites style.display after every draw.
 Hooks.on('renderItemDirectory',(app,html)=>{const root=html?.querySelector?html:html?.[0];if(!root||!usesRules21())return;for(const entry of root.querySelectorAll('[data-entry-id]'))if(hiddenItem20(game.items?.get?.(entry.dataset.entryId)))entry.classList.add('swords-other-rules');});
 Hooks.on('renderCompendiumDirectory',(app,html)=>{const root=html?.querySelector?html:html?.[0];if(!root)return;for(const pack of game.packs??[]){if(!packRules(pack))continue;const hide=hiddenPack(pack);for(const entry of root.querySelectorAll(`[data-pack="${pack.collection}"],[data-entry-id="${pack.collection}"]`))entry.classList.toggle('swords-other-rules',hide);}});
 Hooks.on('renderCompendiumDirectory',(app,html)=>{importer(app,html);addTool(html,'browser','Compendium Browser','Search every compendium of this world\'s rulebook in one window.',async()=>{const {openLibrary}=await import('./browser.mjs?v=0.4.0');return openLibrary();});});
}
