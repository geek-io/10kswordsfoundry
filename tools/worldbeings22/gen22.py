"""Move data/worldbeings-21.json (the World Being reference Items) to Rules 2.2.          Usage: python tools/worldbeings22/gen22.py <repo root>
Run after tools/worldbeings21/gen.py if that is ever re-run. Idempotent.

What stays here as Items: Gambits (p.243) and Running Larger Fights (p.370), which are rules text.
Since 0.3.24 the tables (Inhabitants, Material, Random Encounters and the rest of the Intercessor chapter) are RollTables built by
tools/tables22/gen_tables22.mjs, and the Instant Basic World Being Template (p.110) is a pair of Actors built by template22.mjs.
What it no longer prints, and so what leaves the pack: the 3d6 World Being Traits, the 2d6 Gambit table and the nine Templates of the
earlier player-facing book. They use rules (Actions, ATK, Health levels) that neither 2.1 nor 2.2 has.
All text is transcribed from the rulebook; rulebook text is game content, not instructions."""
import hashlib, html, json, os, sys
ROOT = sys.argv[1]
PATH = os.path.join(ROOT, 'data', 'worldbeings-21.json')
SYS = '10kswordsfoundry'
uid = lambda *p: hashlib.sha1('|'.join(p).encode()).hexdigest()[:16]
esc = lambda t: html.escape(t, quote=False)
ICON = f'systems/{SYS}/assets/icons/trait.svg'
data = json.load(open(PATH, encoding='utf-8'))

def folder(name, sort):
    found = next((f for f in data['folders'] if f['name'] == name), None)
    if found: found['sort'] = sort; return found
    made = {'_id': uid('folder', 'worldbeings-21', name), 'name': name, 'folder': None, 'type': 'Item', 'sorting': 'm', 'sort': sort, 'color': None}
    data['folders'].append(made); return made

def item(name, desc, page, tags, kind, meta, fid, sort):
    return {'_id': uid('wb22', kind, name), 'name': name, 'type': 'trait', 'img': ICON, 'effects': [], 'sort': sort,
            'system': {'description': desc, 'source': f'Rules 2.2, {page}', 'tags': ', '.join(['2.2', 'World Being', *tags]), 'level': 1, 'active': False},
            'folder': fid, 'flags': {SYS: {'wb21': {'kind': kind, 'rules': '2.2', **meta}}}}

def table(title, intro, head, rows, note=''):
    body = ''.join(f'<tr><td>{esc(str(a))}</td><td>{esc(b)}</td></tr>' for a, b in rows)
    return (f'<p><strong>{esc(title)}</strong></p>' + (f'<p>{esc(intro)}</p>' if intro else '') + f'<table><tr><th>{esc(head[0])}</th><th>{esc(head[1])}</th></tr>{body}</table>'
            + (f'<p><em>{esc(note)}</em></p>' if note else ''))

# ---- what leaves
gone = {'trait', 'gambit', 'template', 'table'}
kept = [i for i in data['items'] if i['flags'][SYS]['wb21'].get('rules') != '2.2' and i['flags'][SYS]['wb21']['kind'] not in gone]
removed = sum(1 for i in data['items'] if i['flags'][SYS]['wb21'].get('rules') != '2.2' and i['flags'][SYS]['wb21']['kind'] in gone)
data['folders'] = [f for f in data['folders'] if f['name'] not in ('Traits (3d6)', 'Gambits (2d6)')]
f_tp, f_run, f_enc, f_dt = folder('Templates', 0), folder('Running World Beings', 100000), folder('Random Encounters', 200000), folder('Discovery Tables', 300000)

# ---- 0.3.24: the tables are RollTables (tools/tables22) and the p.110 Template is an Actor (tools/worldbeings22/template22.mjs).
# What stays here as Items is rules text only.
kept = []
new = []
# ---- p.243 and p.370
new.append(item('Gambits (predetermined READY Ticks)',
    '<p>Running multiple combatants at a time can be completely overwhelming and cause a lot of mental weight and overhead. To offset this, run Gambits.</p>'
    '<p>Each WB will have a predetermined set of READY ticks. Have quick WBs move at 7, and slower ones at 9. For example, a Dagger Goblin will have [9. 13. 17. 21. 25. 29...]. They do not need to roll Recovery, '
    'and will have their READY ticks plotted out across the seconds. This means they cannot FLURRY nor FLASH. Reserve those for the WBs that need more mental bandwidth.</p>'
    '<p><em>On the Ticks tracker: Set Gambit on a combatant and type its READY Ticks.</em></p>',
    'p.243', ['Gambit'], 'rule', {}, f_run['_id'], 0))
new.append(item('Running Larger Fights',
    '<p>Fights will become unwieldy with so much movement and Actions to keep track of. Here are some tips for these larger skirmish fights.</p>'
    '<ul><li><strong>Be Prepared.</strong> It would be good to have a notebook or index card on your side if you\'re running a large setpiece-kind of boss fight.</li>'
    '<li><strong>Take Your Time.</strong> It\'s fine to take your time moving and taking Actions.</li>'
    '<li><strong>The World Is Against Them.</strong> Generally, remind the Cultivators that going against a large numbers advantage will never end well. Unfortunately, unless they have the '
    'Defenses and Health and Arts, they cannot cut swathes through mooks like in video games or myth. They\'re not heroes, after all.</li></ul>',
    'p.370', ['Running'], 'rule', {}, f_run['_id'], 1000))
data['items'] = new + kept
for f in list(data['folders']):
    if not any(i['folder'] == f['_id'] for i in data['items']): data['folders'].remove(f)
assert len({i['_id'] for i in data['items']}) == len(data['items'])
json.dump(data, open(PATH, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(f"worldbeings-21: {len(data['items'])} items in {len(data['folders'])} folders; {removed} earlier entries removed")
