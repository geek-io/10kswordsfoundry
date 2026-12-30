export function activatePanel(sheet,panel) {
 if(sheet._showPanel)return sheet._showPanel(panel); // the inked sheet has its tabs marked in its templates
 if(panel==='state')panel='combat';
 // Rules 2.1 folds Inventory into Combat & Gear: a remembered or requested tab that no longer exists falls back to it.
 if(panel==='inventory'&&!sheet.element.querySelector('[data-action="sheetPanel"][data-panel="inventory"]'))panel='combat';
 sheet._swordsPanel=panel;
 for(const button of sheet.element.querySelectorAll('[data-action="sheetPanel"]')) {const active=button.dataset.panel===panel;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
 const body=sheet.element.querySelector('.sheet-body');
 let current='overview';
 for(const child of body?.children??[]) {
  if(child.matches('header,nav')) continue;
  // Rules 2.1 templates name their panel explicitly; 2.0 templates keep heading-based placement.
  if(child.dataset?.panel){current=child.dataset.panel;child.hidden=current!==panel;continue;}
  const heading=child.querySelector('legend,h2')?.textContent.trim();
  if(sheet.document.documentName==='Actor') {
   if(heading) current=['Traits','Job','Identity','Cultivation & Travel'].includes(heading)?'identity':['Gambits','Special Abilities','Conditions & Actions','Readied Combat Items','Health Sutra','Health, Armor & Ardor','AP & Ardor','Armor'].includes(heading)?'combat':['Weapons','Gear','Accessories','Ammo','Weapon Mods','Salvage','Gear Slots','Licenses','Fashion','Gear & Abilities','Magicks','Technicks'].includes(heading)?'inventory':heading==='Notes'?'notes':heading==='Active Effects'?'effects':'overview';
  } else {
   if(heading) current=['Special Abilities','Ammo','Upgrade','Affinity (optional)','Attack profile','Mods'].includes(heading)?'combat':heading==='Active Effects'?'effects':'overview';
   if(child.matches('label')||child.matches('prose-mirror,.rich-content')) current='notes';
  }
  child.hidden=current!==panel;
 }
}
export function sheetPanel(event,target){activatePanel(this,target.dataset.panel);}
/** From a sheet: `data-shelf` on the button picks the shelf, and what is found can be added to that character. */
export async function openCompendium(event,target){const {openLibrary}=await import('./browser.mjs?v=0.4.0');return openLibrary({shelf:target?.dataset?.shelf??'',actor:this?.document?.documentName==='Actor'?this.document:null});}
