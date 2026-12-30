"""0.3.27: bring the last 2.1 entries of the 2.2 catalogs up to Rules 2.2 and drop what 2.2 no longer prints.
Usage: python3 tools/cleanup22/clean22.py <text of the 2.2 PDF, pages split by form feeds (pdftotext)>
Reads and writes data/{options,barang,consumables,sect-gear,weapons,armor}-21.json. Safe to run twice."""
import html, json, re, sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / 'data'
PAGES = Path(sys.argv[1]).read_text(encoding='utf-8', errors='ignore').split('\f')
SYS = '10kswordsfoundry'
load = lambda name: json.loads((DATA / f'{name}-21.json').read_text(encoding='utf-8'))
def save(name, data): (DATA / f'{name}-21.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
esc = lambda text: html.escape(text, quote=False)
def tidy(lines):
    text = re.sub(r'\s+', ' ', ' '.join(line.strip() for line in lines)).strip()
    # Words the PDF broke at a line end without keeping a space.
    for bad, good in {'nonphysical': 'non-physical', 'silkproducing': 'silk-producing', 'Floatingfragment': 'Floating-fragment', 'blackmarket': 'black-market', 'windreading': 'wind-reading',
                      'fieldsurgery': 'field-surgery', 'nightschool': 'night-school', 'deadend': 'dead-end', 'idenity': 'identity', 'Amatsuadjacent': 'Amatsu-adjacent', 'nighindustrial': 'nigh-industrial', 'GodKing': 'God-King', 'MerchantPhilosopher': 'Merchant-Philosopher', '— sampans': '—sampans'}.items(): text = text.replace(bad, good)
    return text

# --- Entries 2.2 does not print: only sources of the 2.1 manuscripts, never a "Rules 2.2" one.
KEEP_PILLS = {'Healing Pill', 'Antidote Pill', 'Filling', 'Fulfilness Pill', 'Fireball Pill', 'Chakra Elixir', 'Disguise Elixir', 'Five Dragons Pill', 'Raxaxa Brew'}
removed = []
def drop(name, gone):
    data = load(name)
    out = [item for item in data['items'] if '2.2' not in item['system']['source'] and gone(item)]
    ids = {item['_id'] for item in out}
    data['items'] = [item for item in data['items'] if item['_id'] not in ids]
    used, parents = {item['folder'] for item in data['items']}, {f['_id']: f.get('folder') for f in data['folders']}
    for folder in list(used):
        while parents.get(folder): folder = parents[folder]; used.add(folder)
    data['folders'] = [f for f in data['folders'] if f['_id'] in used]
    removed.extend(f'{name}: {item["name"]}' for item in out)
    return data

for name in ('weapons', 'armor'): save(name, drop(name, lambda item: True))
gear = drop('sect-gear', lambda item: item['flags'][SYS]['sect21'].get('legacy21'))
for item in gear['items']:
    for effect in item.get('effects') or []: effect['description'] = re.sub(r'Rules 2\.1 \([^)]*\), p\.\d+', item['system']['source'], effect.get('description') or '')
save('sect-gear', gear)
# The Bestiary's embedded traits are 2.2 text under an old label.
beings = load('bestiary')
for actor in beings['actors']:
    for item in actor.get('items') or []:
        if 'tags' in item['system']: item['system']['tags'] = re.sub(r'^2\.1,', '2.2,', item['system']['tags'])
save('bestiary', beings)

# --- Fangshi pills and elixirs (pp.137-138).
pills = drop('consumables', lambda item: item['name'] not in KEEP_PILLS)
REFINE = 'Refined by a Fangshi with PILL REFINEMENT (Internal Elixir ✦; Project [1 Day] in a lab or refinery: DEMAND 2 MND + Internal Elixir, Goal 8, Limit 4).'
CRAFT = 'Brewed by a Fangshi with ELIXIR CRAFTING (Internal Elixir ✦✦✦; Project [3 Hours] in a lab or refinery: DEMAND 3 MND + Internal Elixir, Goal 12, Limit 6; 1,000♄ reagents).'
PILLS = {
    'Healing Pill': (REFINE, 'Heal 2 Part HP.', '', 137, {'health': 2}),
    'Antidote Pill': (REFINE, 'Purges 1 poison.', 'Removing the poison is resolved by the table.', 137, {}),
    'Filling': (REFINE, 'Grants Well-Fed (+3 Max HP) for 1 + Sidhi days without food.', 'Set the meal on the sheet; the days are the table\'s to count.', 137, {}),
    'Fireball Pill': (REFINE, 'Ignites into an orbiting 2 BLAST ember for 1 + Sidhi minutes.', 'PILL BULLET can throw pills.', 137, {}),
    'Disguise Elixir': (CRAFT, 'Alters face and voice.', '', 138, {}),
    'Raxaxa Brew': (CRAFT, '3 TRUE to a random Part; +1 outgoing damage for 1 Incense.', 'The damage and the bonus are applied by the table.', 138, {}),
    'Chakra Elixir': (CRAFT, 'Heal 1 Burnt personal Flame, max 1/Day, or +2 Temp Flame for 1 Incense.', 'Use asks which of the two. The once-a-day limit and the incense are the table\'s to keep.', 138, {'burntArdor': 1, 'tempFlame': 2}),
    'Five Dragons Pill': ('The SAMADHI of ELIXIR CRAFTING unlocks it (DEMAND 5 MND + Internal Elixir, 5 Hours, 10,000♄ dragon reagents).', '3 TRUE to the Head, then shapes earth, fire, lightning, or water within 20m for 3 + Sidhi BLAST for 1 Incense.', 'The damage is applied by the table.', 138, {}),
}
rows = {item['name']: item for item in pills['items']}
if 'Fulfilness Pill' in rows: rows['Fulfilness Pill']['name'] = 'Filling'; rows['Filling'] = rows.pop('Fulfilness Pill')
if 'Raxaxa Brew' not in rows:
    brew = json.loads(json.dumps(rows['Disguise Elixir'])); brew.update(_id='22f6a7c1d03b58e4', name='Raxaxa Brew', sort=6000)
    pills['items'].append(brew); rows['Raxaxa Brew'] = brew
for name, (made, effect, note, page, use) in PILLS.items():
    s = rows[name]['system']; kg = s['r21']['weight']
    s['description'] = f'<p>{made}</p><p><strong>{effect}</strong></p><p>{kg:g} kg</p>' + (f'<p><em>Catalog note: {note}</em></p>' if note else '')
    s['source'] = f'Rules 2.2, p.{page}'; s['tags'] = s['tags'].replace('2.1,', '2.2,')
    s['consumable'].update({'health': 0, 'burntArdor': 0, 'morale': 0, **use})
save('consumables', pills)

# --- Discovery options: Truths go; Cultures are rewritten and renumbered (pp.80-92); Alignments (pp.65-75) and Names (p.76) are word for word.
options = drop('options', lambda item: (item['flags'][SYS].get('option21') or {}).get('kind') == 'truth')
cultures = []
for page in range(80, 93):
    lines, current = [l for l in PAGES[page - 1].split('\n') if not re.fullmatch(r'\s*\d{0,4}\s*', l)], None
    for i, line in enumerate(lines):
        head = re.match(r'\s*([1-6][1-6]) ?✦ ?(.*)', line)
        if head:
            if current: current['lines'].pop()
            current = {'code': head[1], 'name': lines[i - 1].strip().title(), 'page': page, 'lines': [head[2]]}; cultures.append(current)
        elif current: current['lines'].append(line)
assert len({c['code'] for c in cultures}) == len(cultures) == 36, [c['code'] for c in cultures]
SPILL = {'21': 1, '25': 1, '53': 1}  # the "a | b | c" line runs on to a second line
# Each entry is two paragraphs, each opened by a short bold title ending in a full stop.
def paragraphs(lines):
    out = []
    for line in lines:
        starts = re.match(r"([A-Z][^.]{2,48})\. (?=[A-Z“\"'])", line)
        ended = not out or re.search(r'[.!?”"]$', out[-1][-1].strip())
        if starts and ended and (not out or len(' '.join(out[-1])) > 120) and len(out) < 2: out.append([line])
        else: out[-1].append(line)
    return out
by_name = {item['name']: item for item in options['items'] if (item['flags'][SYS].get('option21') or {}).get('kind') == 'culture'}
if 'Vatuanese' in by_name: by_name['Vatuan'] = by_name.pop('Vatuanese')
for c in cultures:
    item, spill = by_name[c['name']], SPILL.get(c['code'], 0)
    tags = tidy(c['lines'][:1 + spill]).rstrip('| ').split(' | ')
    body = ''
    for para in paragraphs(c['lines'][1 + spill:]):
        lead, rest = tidy(para).split('. ', 1); body += f'<p><strong>{esc(lead)}.</strong> {esc(rest)}</p>'
    item['name'] = c['name']; item['sort'] = 1000 * sorted(x['code'] for x in cultures).index(c['code'])
    item['system'].update(description=f'<p><strong>Culture · d66 [{c["code"][0]}][{c["code"][1]}]</strong></p><p><em>{esc(" · ".join(tags))}</em></p>{body}', source=f'Rules 2.2, p.{c["page"]}', tags=f'2.2, Culture, d66 {c["code"]}')
    item['flags'][SYS]['option21']['codes'] = [c['code']]
ALIGN = {'Fascism': '65', 'Absolutism': '66', 'Accelerationism': '67', 'Liberalism': '68', 'Libertarianism': '69', 'Centrism': '70', 'Social Democracy': '71', 'Democratic Socialism': '72', 'Romantic Socialism': '73', 'Communism': '74'}
for item in options['items']:
    if item['name'] in ALIGN: item['system'].update(source=f'Rules 2.2, p.{ALIGN[item["name"]]}', tags=item['system']['tags'].replace('2.1', '2.2'))
    if item['name'] == 'Names':
        item['system'].update(source='Rules 2.2, p.76', tags='2.2, Names')
        item['system']['description'] = item['system']['description'].replace('<td>LUN</td><td>YONG</td></tr><tr><th>9</th>', '<td>LUN</td><td>GO</td></tr><tr><th>9</th>')
save('options', options)

# --- Advanced Job Barang: page, first words of the Cultivation paragraph, weapons it may be rolled with, Job status and (where the page breaks the paragraph up) the text itself.
JOBS = {
    'Asuri': (116, 'Asuri cultivate the', 'GREAT/COLOSSAL melee weapons, Empty Hand', 'Registered'), 'Aswang': (120, 'The Aswang Sect cultivates', 'Empty Hand, Dagger, Saber', 'Illegal'),
    'Bidadari': (124, 'Bidadari cultivate the Sound', 'LYRICAL weapons', 'Registered'), 'Dracontine': (128, 'The Dracontines cultivate the\n', 'Dagger, Polearm', 'Unregistered'),
    'Eskatonian': (132, 'The Eskatonians cultivate', '', 'Registered'), 'Fangshi': (136, 'The Fangshi cultivates', '', 'often Registered'),
    'Houyi': (140, 'They cultivate the Solar', 'All ranged weapons without [AUTO]', 'Illegal'), 'Immanent': (144, 'Immanents Cultivate White', '', 'Unregistered'),
    'Jyotisha': (148, 'Jyotisha is a Registered', '', 'Registered'), 'Katalonan': (152, 'The Katalonan cultivate', '', 'Unregistered'),
    'Luciferian': (156, 'Luciferians cultivate the', '', ''), 'Mendicant': (160, None, 'Empty Hand', 'Unregistered'),
    'Metomian': (164, 'Metomians Cultivate the', 'Bludgeon, Whip', ''), 'Nezha': (168, None, 'Handgun, Longgun, Launcher, Polearm', 'State'),
    'Sapphire Star': (172, 'The Sapphire Star cultivates', '', 'State'), 'Sword Dialectician': (176, 'Sword Dialecticians cultivate', 'Sword, Saber', 'Unregistered'),
    'Techgnostic': (180, None, '', ''), 'Ultramystic': (184, 'We cultivate IMMORTAL', '', 'Illegal'),
    'Wukong': (188, 'Wukongs cultivate SAGE', 'Bludgeon, Polearm, Empty Hand', 'Registered'), 'Zhongkui': (192, 'The Zhongkui cultivate SPIRIT', 'Sword (against INTRA-INTs)', 'typically Registered'),
}
WRITTEN = {
    'Mendicant': ('We teach Cultivate the VAJRA FIST. Not to brag, but it is the most effective fist art, and thus the most common in the Trichiliocosm. Rolled for Empty Hand KTBs, unarmed grappling/disarming, and all Mendicant Yantra Checks.',
                  'Our barang is the Monk Bee. Swallow it. It converts all sin into holiness. The more sinful you are, the holier you are.',
                  'Hauling dock crates, bouncing night-market fights, underground prize-rings, teaching subversive street boxing · Deprived (3♄/day).'),
    # p.168 has no text layer; read from the page image.
    'Nezha': ('They cultivated the Red Gun: the art of wielding the gun in explosive ways. May be rolled for Kill The Buddhas with Handguns, Longguns, Launchers, and Polearms, trick-shooting, gunsmithing, and all Nezha Yantra Checks.',
              'Their Barang is the RED GOD DRAKE, a scaly serpent-like Barang that burrows in and turns into a magatama-like heart, emitting heat.',
              'Checkpoint grunts, armored-convoy guards, crowd-suppression firing lines · Reproduction (6♄/day). State.'),
    'Techgnostic': ('Use TECHGNOSIS for all Techgnostic Magick Casts, Akashic intrusions, Digital Devil binding, and Yantras (ordinary coding uses Cybernetic Haruspex).',
                    'Their Barang is the DIGIWORM, a reticulated worm that whizzes and whirrs as it traipses the world.',
                    'Deep-Shore thaumahacking, scraping Digital Devil malware off Devrendra nodes, jailbreaking Barang · Starved (1♄/day) + jobs.'),
}
barang = load('barang')
for item in barang['items']:
    s = item['system']
    if item['flags'][SYS]['barang21'].get('basic22'): continue
    page, start, weapons, status = JOBS[s['sect']]
    if s['sect'] in WRITTEN: art, creature, shift = WRITTEN[s['sect']]
    else:
        text = PAGES[page - 1]; at = text.index(start); block, tail = text[at:], text
        art = re.split(r"\n\n|\n(?=(?:Their|Our|The Fangshi's) Barang|The Dracontines are issued|The Metomians ingest)", block)[0]
        b = re.search(r"(?:(?:Their|Our|The Fangshi's) Barang|The Dracontines are issued|The Metomians ingest).*?(?=\n\n|\nShift & Wage)", text, re.S)
        w = re.search(r'Shift & Wage: (.*?)(?=\n\n|$)', text, re.S)
        art, creature, shift = (tidy(x.split('\n')) for x in (art, b[0], w[1]))
    s['description'] = (f'<p><em>{esc(creature)}</em></p><p><strong>Job:</strong> {s["sect"]}{f" · {status}" if status else ""} · <strong>Esoteric Cultivation:</strong> {s["cultivation"]}</p><p>{esc(art)}</p>'
        f'<p><strong>Shift &amp; Wage:</strong> {esc(shift)}</p><p>Ingesting a Job\'s Barang for the first time immediately gives one ✦ in its Cultivation (2.2 p.107).</p>')
    s.update(source=f'Rules 2.2, p.{page}', tags=f'2.2, Barang, {s["sect"]}', weapons=weapons)
    item['flags'][SYS]['barang21']['sourcePage'] = page
save('barang', barang)
print(len(removed), 'removed:', *removed, sep='\n  ')
for name in ('options', 'barang', 'consumables', 'sect-gear', 'weapons', 'armor'):
    old = [i['name'] for i in load(name)['items'] if '2.2' not in i['system']['source']]; assert not old, (name, old)
