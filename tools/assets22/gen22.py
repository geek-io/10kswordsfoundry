# Builds data/assets-21.json from the ASSETS chapter of the Rules 2.2 rulebook (445 pp, 2026-11-29; pp.95-102, PDF page = book page).
# Usage: python3 -I tools/assets22/gen22.py "<2.2 rulebook.pdf>" data/ [--table]   (needs poppler's pdftotext)
# 2.2 adds House [6][3] and Land [6][6], drops Wallflower and Cargo Line Slot, and renumbers the d66 from [3][5] on. Ids are kept.
# --table prints the ASSETS_21 rows for scripts/rules21.mjs. Barang are built by tools/sects21 from the Sect chapter.
# gen_book.py is the generator for the earlier player-facing book and is kept for reference only.
import hashlib, html, json, os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets21'))
from blocks import assets
PDF, OUT = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else '')
uid = lambda *parts: hashlib.sha1('|'.join(parts).encode()).hexdigest()[:16]
esc = lambda t: html.escape(t, quote=False)
ICON = 'systems/10kswordsfoundry/assets/icons/{}.svg'
SRC = 'Rules 2.2, p.{}'
# d36 code -> data key used by the system (scripts/rules21.mjs ASSETS_21).
KEYS = {'11': 'debt', '12': 'capital', '13': 'jadeComplexion', '14': 'wroughtLimb', '15': 'standing', '16': 'reputation',
        '21': 'loomAccess', '22': 'mountainFrame', '23': 'ghostEar', '24': 'patron', '25': 'intraIntBond', '26': 'hollowConscience',
        '31': 'sheerStoneHeart', '32': 'intriguist', '33': 'rawNerve', '34': 'narcissus', '35': 'ironHand', '36': 'anvilHead',
        '41': 'springTendonLegs', '42': 'pythonGrip', '43': 'beastlyClaws', '44': 'venomGlands', '45': 'hummingbirdPulse', '46': 'thirdEyeOpen',
        '51': 'spineTerminalPort', '52': 'tacticianSoul', '53': 'shadowPersonality', '54': 'adamantWill', '55': 'archivalMemory', '56': 'sleeplessSoul',
        '61': 'gutterTongue', '62': 'armory', '63': 'house', '64': 'kin', '65': 'reincarnationInsurance', '66': 'land'}
AUTOMATIC = {'mountainFrame', 'anvilHead', 'springTendonLegs', 'hummingbirdPulse', 'sleeplessSoul'}
# Printed typos and older Core names corrected in the catalog text (noted in docs/item-catalog-2.1.md).
FIXES = [('Intre-Int', 'Intra-Int'), ('Spirit + Stillness', 'Heart + Stillness'), ('Voice-based', 'Face-based')]
SMALL = {'And', 'Of', 'The', 'For', 'In'}
def title(name):
    words = [w.capitalize() if '-' not in w else '-'.join(p.capitalize() for p in w.split('-')) for w in name.split()]
    return ' '.join(w if i == 0 or w not in SMALL else w.lower() for i, w in enumerate(words))
def paragraphs(blocks):
    out = []
    for lines in blocks:
        text, bullets = [], []
        def flush_text():
            if text: out.append('<p>' + esc(' '.join(text)) + '</p>'); text.clear()
        def flush_bullets():
            if bullets: out.append('<ul>' + ''.join(f'<li>{esc(b)}</li>' for b in bullets) + '</ul>'); bullets.clear()
        for line in (l.strip() for l in lines):
            if not line: continue
            if line.startswith('✦') and not (text and not re.search(r'[.!?:]$', text[-1])): flush_text(); bullets.append(line)
            elif bullets and not re.search(r'[.!?:)]$', bullets[-1]): bullets[-1] += ' ' + line
            else: flush_bullets(); text.append(line)
        flush_text(); flush_bullets()
    s = re.sub(r'(\w)- (\w)', r'\1-\2', ''.join(out))
    for a, b in FIXES: s = s.replace(a, b)
    return s
found = assets(PDF, pages=range(95, 103), columns=(33, 219), ymax=566, book=lambda page, column: page)
assert [a['code'] for a in found] == sorted(KEYS), [a['code'] for a in found]
ROW_NAMES = {'1': 'Means & Standing', '2': 'Backing & Frame', '3': 'Temperament', '4': 'Body', '5': 'Mind & Ports', '6': 'Means & Kin'}
folders = [{'_id': uid('folder', 'assets21', row), 'name': f'[{row}] {ROW_NAMES[row]}', 'folder': None, 'type': 'Item', 'sorting': 'm', 'sort': int(row) * 100000, 'color': None} for row in '123456']
items, table = [], {}
for a in found:
    code, key, name = a['code'], KEYS[a['code']], title(a['name'])
    stars = re.findall(r'✦+', a['stars']); low, high = len(stars[0]), len(stars[-1])
    blocks = [b for b in a['blocks'] if re.search(r'[a-z]{3}', ' '.join(b))]      # all-capital blocks on p.196-197 are display art
    if code == '66' and len(blocks) > 1 and blocks[1][0].startswith('t and use'): blocks = [blocks[0][:-1] + [blocks[0][-1] + blocks[1][0]] + blocks[1][1:]] + blocks[2:]
    note = '<p><em>Applied automatically on the Ticks tracker: your first READY die is rolled twice and the lower kept.</em></p>' if key == 'hummingbirdPulse' else '<p><em>Applied automatically on the sheet.</em></p>' if key in AUTOMATIC else ''
    desc = f'<p><strong>[{code[0]}][{code[1]}] {esc(name)}</strong> · {"✦" * low}{("–" + "✦" * high) if high > low else ""}</p>' + paragraphs(blocks) + note
    items.append({'_id': uid('asset21', key), 'name': name, 'type': 'asset', 'img': ICON.format('asset'), 'folder': uid('folder', 'assets21', code[0]),
        'sort': int(code[1]) * 1000, 'effects': [],
        'system': {'description': desc, 'source': SRC.format(a['book']), 'tags': f'2.2, Asset, [{code[0]}][{code[1]}]', 'key': key, 'stars': low, 'detail': ''},
        'flags': {'10kswordsfoundry': {'asset21': {'code': code, 'minStars': low, 'maxStars': high, 'sourcePage': a['book']}}}})
    table[key] = {'code': code, 'label': name, 'min': low, 'max': high, 'page': a['book']}
json.dump({'folders': folders, 'items': items}, open(OUT + 'assets-21.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(items), 'Assets')
if '--table' in sys.argv:
    for key, row in table.items(): print(f"  {key}: {{code: \"{row['code']}\", label: \"{row['label']}\", min: {row['min']}, max: {row['max']}, page: {row['page']}}},")
