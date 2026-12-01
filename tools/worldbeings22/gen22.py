"""Move data/worldbeings-21.json (the World Being reference Items) to Rules 2.2.          Usage: python tools/worldbeings22/gen22.py <repo root>
Run after tools/worldbeings21/gen.py if that is ever re-run. Idempotent.

What Rules 2.2 prints, and so what stays or is added:
  - Inhabitants (d66, pp.360-361) and Material (2d6, p.364): kept; the text is the 2.1 text but for "+1 HP healed".
  - Random Encounter tables (pp.371, 372, 379, 386), the Instant Basic World Being Template (p.110) and Gambits (p.243): added.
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
gone = {'trait', 'gambit', 'template'}
kept = [i for i in data['items'] if i['flags'][SYS]['wb21'].get('rules') != '2.2' and i['flags'][SYS]['wb21']['kind'] not in gone]
removed = sum(1 for i in data['items'] if i['flags'][SYS]['wb21'].get('rules') != '2.2' and i['flags'][SYS]['wb21']['kind'] in gone)
assert sorted(i['name'] for i in kept) == ['Inhabitants (d66)', 'Material (2d6)'], [i['name'] for i in kept]
data['folders'] = [f for f in data['folders'] if f['name'] not in ('Traits (3d6)', 'Gambits (2d6)')]
f_tp, f_run, f_enc, f_dt = folder('Templates', 0), folder('Running World Beings', 100000), folder('Random Encounters', 200000), folder('Discovery Tables', 300000)

# ---- the two Discovery tables 2.2 keeps
for it in kept:
    s = it['system']
    s['source'] = 'Rules 2.2, pp.360–361' if it['name'].startswith('Inhabitants') else 'Rules 2.2, p.364'
    s['tags'] = s['tags'].replace('2.1, ', '2.2, ')
    s['description'] = s['description'].replace('grants +1 Health healed', 'grants +1 HP healed')
    it['flags'][SYS]['wb21']['page22'] = 360 if it['name'].startswith('Inhabitants') else 364

new = []
# ---- p.110
new.append(item('Instant Basic World Being (Sidhi 0 / Sidhi 1)',
    '<p><em>Use below as an instant basic world being template, and add a Basic Job to it with a d66.</em></p>'
    '<ul><li><strong>Stats:</strong> Parts HP 7 / 9 · Flame 1 / 2 · Morale 4 / 6 · Speed 4 · Move 2m / 3m · Dash 4m / 6m · Step 1m.</li>'
    '<li><strong>Pools:</strong> 4d / 6d general Checks; 5d / 7d for the Job\'s OJT Cultivation and Job Weapon.</li>'
    '<li><strong>Loadout:</strong> Common Work Tool or Sidearm (2–3 dmg; State/Guard WBs wear Soak 1–2 vest/coat) + the Job\'s Yantra internalized and active.</li></ul>'
    '<p><em>A Template — the first figure is Sidhi 0, the second Sidhi 1. The 36 Basic Jobs and their Yantras are in the Job compendiums.</em></p>',
    'p.110', ['Template'], 'template', {}, f_tp['_id'], 0))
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
# ---- p.371
new.append(item('Random Encounter (d6)',
    table('Random Encounter · roll d6 for Classification, then d6 for Genus', 'Each Classification will have appropriate roll numbers for their Genera.', ('d6', 'Classification'),
          [('1–2', 'FOLK (Genera: Homo Ascendens, Rong Sapiens, Aves Geniti, Titanes Saxi)'), ('3–4', 'BEAST (Genera: Dragon, Tiger, Bear, Lion, Crocodile, etc.)'),
           ('5', 'INTRA-INT (Genera: Goblin, Ghost, Numina, Demon, Soul, etc.)'), ('6', 'BEYOND HEAVEN (Genera: Angels, Gods, Akashic Leviathans)')])
    + table('What Is It Doing? · roll d6', '', ('d6', 'It is'), [(1, 'Eating something it shouldn\'t be.'), (2, 'Waiting for something.'), (3, 'Negotiating with something.'),
           (4, 'Fleeing something worse.'), (5, 'Guarding something.'), (6, 'Performing a rite.')])
    + table('What Does It Want? · roll d6', '', ('d6', 'It wants'), [(1, 'To be fed.'), (2, 'One of its Attachments.'), (3, 'To be left alone.'), (4, 'To be seen.'), (5, 'To be forgiven.'), (6, 'To be obeyed.')]),
    'p.371', ['Encounter', 'd6'], 'table', {'table': 'd6'}, f_enc['_id'], 0))
new.append(item('Folk Encounter (2d6)',
    table('Folk · Random Encounter · roll 2d6', 'The most common kind of world beings: sapient creatures, all of roughly the same intelligence and consciousness, that of human level.', ('2d6', 'Folk'),
          [(2, 'Aristocrat'), (3, 'Capitalist'), (4, 'Soldier'), (5, 'Courtier'), (6, 'Guard'), (7, 'Bandit'), (8, 'Assassin'), (9, 'Sorcerer'), (10, 'Healer'), (11, 'Revolutionary'), (12, 'Orbital')],
          'The Bestiary entry for 9 is the War Sorcerer.'),
    'p.372', ['Encounter', '2d6'], 'table', {'table': '2d6'}, f_enc['_id'], 1000))
new.append(item('Beast Encounter (d6)',
    table('Beast · Random Encounter · roll d6', 'Animals and great beasts. But mundane—magical beasts are Souls.', ('d6', 'Beast'), [('1–3', 'A Mundane Beast.'), ('4–6', 'A Dragon.')])
    + table('Mundane Beasts · roll d6', 'Normal animals, perhaps slightly stronger due to ambient Cultivation. Maybe in the future they will become Beast Souls.', ('d6', 'Mundane Beast'),
            [(1, 'Glasswing'), (2, 'Hound'), (3, 'Grave-Crow'), (4, 'Stone Lion'), (5, 'Devil Tiger'), (6, 'White Elephant')])
    + table('Dragons · roll d6', 'A Dragon at Sidhi 0 is Larval; each Sidhi Stage after that is a new shape.', ('d6', 'Dragon'),
            [(1, 'Cinder Drake'), (2, 'Fulgur Wyvern'), (3, 'Stone Glatisant'), (4, 'Serpentine'), (5, 'Divine Dragon'), (6, 'Dragon God')],
            'The Bestiary entries are the Warhound (Hound) and the Fury Glatisant (Stone Glatisant).'),
    'p.379', ['Encounter', 'd6'], 'table', {'table': 'd6'}, f_enc['_id'], 2000))
new.append(item('Intra-Int Encounter (d6)',
    table('Intra-Int · roll d6 to find out what kind', 'Intramaterial Intelligences. The five kinds are here.', ('d6', 'Kind'),
          [(1, 'Soul'), (2, 'Goblin'), (3, 'Ghost'), (4, 'Numina'), (5, 'Demon'), (6, 'Reroll and have two')]),
    'p.386', ['Encounter', 'd6'], 'table', {'table': 'd6'}, f_enc['_id'], 3000))

data['items'] = new + kept
for f in list(data['folders']):
    if not any(i['folder'] == f['_id'] for i in data['items']): data['folders'].remove(f)
assert len({i['_id'] for i in data['items']}) == len(data['items'])
json.dump(data, open(PATH, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(f"worldbeings-21: {len(data['items'])} items in {len(data['folders'])} folders; {removed} entries Rules 2.2 no longer prints were removed")
