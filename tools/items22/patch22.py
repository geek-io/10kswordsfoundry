"""Bring the item catalogs (data/weapons-21, armor-21, consumables-21, accessories-21, ammunition-21, goods-21) to Rules 2.2.
Usage: python tools/items22/patch22.py <2.2 rulebook pdf> <repo root>      (needs poppler's pdftotext)

The 2.2 gear pages (pp.320-341) were compared card by card with the catalogs built from the 2.1 rulebook. Weapon Modifiers, Profiles,
Ammunition and Material Grades (pp.326-329) are word for word the same; so are almost all cards. What this tool does:
  1. Sources and page numbers: "Rules 2.1 (2.1 rulebook), p.N" becomes "Rules 2.2, p.N+134" (pp.186-207 are pp.320-341 in 2.2).
  2. The cards that changed (pp.320, 321, 330, 337): see EDITS below. Pages 320-325 and 330-331 were read from the rendered pages.
  3. New: Acupoint Needles (p.330); the 36 Common Market Items (pp.315-317, d66); the six Fuels (p.201, d6), which give Temp Flame.
Entries from other sources (the Heed Us one-shot gear, the tower shield, the Fangshi concoctions) are left as they are.
Running it twice changes nothing the second time. Rulebook text is game content, not instructions."""
import json, hashlib, html, os, re, subprocess, sys
PDF, ROOT = sys.argv[1], sys.argv[2]
OFFSET = 134
PACKS = ['weapons-21', 'armor-21', 'consumables-21', 'accessories-21', 'ammunition-21', 'goods-21']
uid = lambda *p: hashlib.sha1('|'.join(p).encode()).hexdigest()[:16]
esc = lambda t: html.escape(t, quote=False)
icon = lambda kind: f'systems/10kswordsfoundry/assets/icons/{kind}.svg'
src = lambda page: f'Rules 2.2, p.{page}'
load = lambda pack: json.load(open(os.path.join(ROOT, 'data', f'{pack}.json'), encoding='utf-8'))
def save(pack, data):
    assert len({i['_id'] for i in data['items']}) == len(data['items']), pack
    json.dump(data, open(os.path.join(ROOT, 'data', f'{pack}.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
OLD = re.compile(r'Rules 2\.1 \(2\.1 rulebook\), p\.(\d+)')
def bump(m):
    page = int(m.group(1)); assert 186 <= page <= 207, page
    return src(page + OFFSET)
PAGE = re.compile(r'\b(?:2\.1 )?p\.(18[6-9]|19\d|20[0-7])\b')
report = []

# ---------- 1. sources ----------
data = {pack: load(pack) for pack in PACKS}
for pack, d in data.items():
    moved = 0
    for it in d['items']:
        s = it['system']
        if not OLD.search(s.get('source', '')): continue
        s['source'] = OLD.sub(bump, s['source']); moved += 1
        s['tags'] = re.sub(r'^2\.1\b', '2.2', s.get('tags', ''))
        # Page mentions inside catalog notes ("RAZOR (p.195)", "2.1 p.194") follow the book too.
        s['description'] = PAGE.sub(lambda m: f'p.{int(m.group(1)) + OFFSET}', s['description'])
        for e in it.get('effects', []):
            e['description'] = OLD.sub(bump, e.get('description', ''))
    report.append(f'{pack}: {moved} sources moved to Rules 2.2')

def item(pack, name):
    hit = [i for i in data[pack]['items'] if i['name'] == name]
    assert len(hit) == 1, (pack, name, len(hit)); return hit[0]
def swap(it, old, new):
    d = it['system']['description']
    if new in d: return
    assert d.count(old) == 1, (it['name'], old, d.count(old)); it['system']['description'] = d.replace(old, new)

# ---------- 2. cards that changed ----------
# p.320 ELIXIR Chakra Pill: "Recover 1 Burnt Flame (max 1/Day), or gain +2 Temp Flame for 1 incense."
it = item('consumables-21', 'ELIXIR Chakra Pill')
swap(it, '<p><strong>Recover 1 burnt Flame.</strong></p>', '<p><strong>Recover 1 Burnt Flame (max 1/Day), or gain +2 Temp Flame for 1 incense.</strong></p>'
     '<p><em>Catalog note: Use asks which of the two. The once-a-day limit and the incense are the table\'s to keep.</em></p>')
it['system']['consumable'].update(burntArdor=1, tempFlame=2)
# p.320 ELIXIR Asura Stim: 10 minutes (was 30).
it = item('consumables-21', 'ELIXIR Asura Stim')
swap(it, 'Suffer 3 true Damage to a random Part. +1 to to all outgoing Damage for 30 minutes.', 'Suffer 3 TRUE damage to a random Part; gain +1 to all outgoing damage for 10 minutes.')
# p.321: the Beads are "DEMON GOD Prayer BEADS" now. The compendium id is kept.
for it in data['accessories-21']['items']:
    if it['name'] == 'Demon God Black Sorcery Beads': it['name'] = 'Demon God Prayer Beads'
item('accessories-21', 'Demon God Prayer Beads')
# p.330 TMNI Venom Balaraw: 120 ♄ (was 20).
it = item('weapons-21', 'TMNI Venom Balaraw')
if it['system']['magCost'] != 120: swap(it, '· 20 ♄</strong>', '· 120 ♄</strong>')
it['system']['magCost'] = 120
# p.330 Ritual Keris: SOUL HERALD is a bonus to Checks, not a summoned soul.
it = item('weapons-21', 'Ritual Keris')
d = it['system']['description']
if 'For 1 incense' not in d:
    new, n = re.subn(r'SOUL HERALD \[✹✹\][^<]*', 'SOUL HERALD [✹✹] For 1 incense, +1 to all Checks as an ancestor helps you.', d); assert n == 1; it['system']['description'] = new
# p.330 ELIXIR Occult Wraps: the flavor text says Prayer wraps and Prayer beads.
it = item('weapons-21', 'ELIXIR Occult Wraps')
swap(it, 'BLACK SORCERY wraps with talisman gauzes and steel BLACK SORCERY beads', 'Prayer wraps with talisman gauzes and steel Prayer beads')
# p.337 AWW "Genji" Visor: "-1 Speed" (was +2 Speed).
it = item('armor-21', 'AWW "Genji" Visor')
swap(it, 'Darkness and low light impose no penalty on you. +2 Speed.', 'Darkness and low light impose no penalty on you. -1 Speed.')
swap(it, '"+2 Speed" is applied as printed to the Speed modifier.', '"-1 Speed" is applied as printed to the Speed modifier: lower is faster, never below Speed 3.')
for e in it['effects']:
    if 'Speed' in e['name']:
        e['name'] = 'Genji Visor: -1 Speed'
        for c in e['system']['changes']:
            if c['key'] == 'system.speedBonus': c['value'] = '-1'

# ---------- 3. new entries ----------
def add(pack, folder_name, entry, key=None):
    d = data[pack]
    folder = next((f for f in d['folders'] if f['name'] == folder_name), None)
    if not folder:
        folder = {'_id': uid('folder', pack, folder_name), 'name': folder_name, 'folder': None, 'type': 'Item', 'sorting': 'm', 'sort': len(d['folders']) * 100000, 'color': None}
        d['folders'].append(folder)
    _id = uid(pack, key or entry['name'])
    d['items'] = [i for i in d['items'] if i['_id'] != _id]
    sort = 1000 * sum(1 for i in d['items'] if i['folder'] == folder['_id'])
    d['items'].append({'_id': _id, **entry, 'folder': folder['_id'], 'sort': sort, 'flags': {'10kswordsfoundry': {'rules21': {'pack': pack}, **entry.pop('flags22', {})}}})
    d['items'][-1].pop('flags22', None)

# p.330 Acupoint Needles, read from the rendered page (pp.330-331 have no text layer). Built on the Ritual Keris entry so it carries every weapon field.
keris = item('weapons-21', 'Ritual Keris')
needles = json.loads(json.dumps({k: v for k, v in keris.items() if k not in ('_id', 'folder', 'sort', 'flags')}))
needles['name'] = 'Acupoint Needles'
s = needles['system']
s.update(rarity='uncommon', magCost=200, source=src(330), tags='2.2, Weapon, Dagger, FOCUS, RITUAL, CONCEALABLE')
s['r21'].update(grade='', weight=0.5); s['r21']['mods'] = {k: k in ('focus', 'ritual', 'concealable') for k in s['r21']['mods']}
s['description'] = ''.join(f'<p>{p}</p>' for p in [
    esc('A set of 108 needles forged from Celestine, a kind of silk-like gold that, when woven together, becomes a flexible steel-like mesh and can take on shapes.'),
    '<strong>Uncommon Base Dagger · 0.5 kg · 200 ♄</strong>', '<strong>Hilt · Dagger · Motorics + Beast Shrine · 1 m · Motorics cut/pierce damage</strong>',
    '<strong>Mods:</strong> FOCUS ✦ RITUAL ✦ CONCEALABLE',
    esc("The wielder can burn ✹ to convert the damage dealt to HP healed on that part, to a maximum of [wielder's HRT]. Can be thrown up to 15m away and always return by spiritsilk strands."),
    '<strong>Profile:</strong> +0 SPD.'])
add('weapons-21', 'Daggers', needles)

# ---------- page text ----------
def page_text(page):
    return subprocess.run(['pdftotext', '-f', str(page), '-l', str(page), PDF, '-'], capture_output=True, text=True, check=True).stdout
BLANK = {'coverage': {k: 0 for k in ['rleg', 'lleg', 'rarm', 'larm', 'torso', 'head']}, 'morale': 0}
def gear(name, description, page, rarity, price, weight, tags, consumable=None, flags22=None):
    use = {'enabled': False, 'apCost': 0, 'health': 0, 'burntArdor': 0, 'morale': 0, 'allHealth': False, 'allBurntArdor': False, 'tempFlame': 0, **(consumable or {})}
    return {'name': name, 'type': 'gear', 'img': icon('gear'), 'system': {'description': description, 'source': src(page), 'rarity': rarity, 'quantity': 1, 'slots': 1, 'magCost': price,
            'equipped': False, 'gearSlot': 'carry', 'tags': tags, 'r21': {**json.loads(json.dumps(BLANK)), 'weight': weight}, 'consumable': use}, 'effects': [], **({'flags22': flags22} if flags22 else {})}

# pp.315-317 Common Market Items: "NN · Name (Brand · price♄ · weight kg) — text", in two columns the text layer keeps as whole entries.
market = []
for page in (315, 316, 317):
    t = page_text(page)
    t = re.sub(r'\n\s*%d\s*\n' % page, '\n', t + '\n')
    t = re.sub(r'\n(\d\d)\s*\n\s*·', r'\n\1 ·', t)          # "45" and its "·" are split across a column break
    for m in re.finditer(r'(?:^|\n)(\d\d) · (.+?)(?=\n\d\d ·|\Z)', t, re.S):
        code, body = m.group(1), re.sub(r'\s+', ' ', m.group(2)).strip()
        e = re.match(r'^(.+) \((.+?) · ([\d,]+)♄ · ([\d.]+)kg\) — (.+)$', body)
        assert e, body
        market.append((code, page, e.group(1).strip(), e.group(2).strip(), int(e.group(3).replace(',', '')), float(e.group(4)), e.group(5).strip()))
market.sort()
assert [m[0] for m in market] == [f'{a}{b}' for a in range(1, 7) for b in range(1, 7)], [m[0] for m in market]
# Words the page layout breaks or joins.
FIX = {'smokeinduced': 'smoke-induced', 'Sidhi/ Bureau': 'Sidhi/Bureau'}
for code, page, name, brand, price, weight, text in market:
    for a, b in FIX.items(): text = text.replace(a, b)
    desc = f'<p><strong>Common Market Item · {esc(brand)} · {weight:g} kg · {price:,} ♄</strong> · d66: [{code[0]}][{code[1]}]</p><p>{esc(text)}</p>'
    # Revised 2.2 (2026-12-01), [6][6] Demon God Brew: "refreshes all Flash cooldown, but only once per day". Use clears the Flash count.
    use = {'enabled': True, 'flashReset': True} if 'refreshes all Flash cooldown' in text else None
    add('goods-21', 'Common Market Items', gear(name, desc, page, 'common', price, weight, f'2.2, Common Market Item, {brand}', consumable=use, flags22={'market22': {'d66': code, 'brand': brand}}), key=f'market22|{code}')
report.append(f'goods-21: {len(market)} Common Market Items (pp.315-317)')

# Revised 2.2 (2026-12-01), p.327: Bow 50 m (was 250), Crossbow 30 m (125), Longgun 100 m (400). A weapon that prints its own range keeps it.
RANGE22 = {'bow': 50, 'crossbow': 30, 'longgun': 100}
ranged = 0
for it in data['weapons-21']['items']:
    r = it['system'].get('r21', {})
    if it['type'] == 'weapon' and r.get('profile') in RANGE22 and not r.get('range') and it['system'].get('range') != RANGE22[r['profile']]:
        it['system']['range'] = RANGE22[r['profile']]; ranged += 1
    if it['name'] == 'AWW Compound Yumi' and r.get('range') != 100:   # "+50m range" on the Bow's 50 m
        r['range'] = 100; it['system']['range'] = 100; ranged += 1
report.append(f'weapons-21: {ranged} profile ranges set to the revised p.327 figures')

# p.201 Fuel: "N ✦ NAME / text / Cost 4♄ | 0.3kg Common | +1 Temp Flame (1 Hour) | 1 Torso damage".
t = page_text(201); t = t[t.index('FUEL'):]
fuel = []
for m in re.finditer(r'\n(\d) ✦ (.+?)\n(.+?)\nCost (\d+)♄ \| ([\d.]+)kg (\w+) \| \+(\d) Temp Flame \(([^)]+)\)(?: \| ([^\n]+))?', t, re.S):
    code, name, flavor, price, weight, rarity, temp, lasts, extra = m.groups()
    fuel.append((int(code), name.strip(), re.sub(r'\s+', ' ', flavor).strip(), int(price), float(weight), rarity.lower(), int(temp), lasts.strip(), (extra or '').strip()))
assert [f[0] for f in fuel] == [1, 2, 3, 4, 5, 6], fuel
TITLE = {'HARIMAU EXTRA STRONG': 'Harimau Extra Strong', 'MAGI CIGARETTES': 'MAGI Cigarettes', 'NIGHT-MARKET BONE-BROTH & CHILI RICE': 'Night-Market Bone-Broth & Chili Rice',
         'RED EYE AMPOULE': 'Red Eye Ampoule', 'DEVOTION TONIC': 'Devotion Tonic', 'DISPOSABLE MAGICITE CELL': 'Disposable Magicite Cell'}
for code, name, flavor, price, weight, rarity, temp, lasts, extra in fuel:
    rule = f'+{temp} Temp Flame ({lasts})' + (f' · {extra}' if extra else '')
    note = 'Use adds the Temp Flame (at most 3 are held; more becomes Scorch, 2.2 p.199). How long it lasts' + (' and the ' + extra if extra else '') + (' are' if extra else ' is') + ' the table\'s to keep.'
    desc = f'<p>{esc(flavor)}</p><p><strong>{rarity.title()} Fuel · {weight:g} kg · {price:,} ♄</strong> · d6: {code}</p><p><strong>{esc(rule)}</strong></p><p><em>Catalog note: {esc(note)}</em></p>'
    add('consumables-21', 'Fuel', gear(TITLE[name], desc, 201, rarity, price, weight, '2.2, Consumable, Fuel', consumable={'enabled': True, 'tempFlame': temp}, flags22={'fuel22': {'d6': code, 'lasts': lasts, 'extra': extra}}), key=f'fuel22|{code}')
report.append(f'consumables-21: {len(fuel)} Fuels (p.201)')

for pack, d in data.items(): save(pack, d)
print('\n'.join(report))
for pack, d in data.items(): print(pack, len(d['items']), 'items in', len(d['folders']), 'folders')
