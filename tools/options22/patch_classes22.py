"""Bring the nine Class entries of data/options-21.json in line with Rules 2.2 (pp.58-62): pages, Asset Stars, the Capital and Land a
Class starts with, starting Macca, and the Sutra 7 Job line. 2.2 prints no sector table for the Proletariat (the Basic Job is the sector).
Ids, names and the descriptive text are kept. Usage: python tools/options22/patch_classes22.py data/options-21.json"""
import json, re, sys
PATH = sys.argv[1]
STAR = '✦'
# name: (page, Asset Stars to buy, starting Macca per d6, Supply line, [(Asset, Stars) the Class starts with])
BOOK = {'Lumpenproletariat': (58, 1, 1, 'One item, randomly rolled', []), 'Semiproletariat': (59, 2, 40, '', []), 'Proletariat': (59, 2, 20, '', []),
        'Petit Bourgeoisie': (60, 3, 160, '', [('Capital', 1)]), 'Spherical Bourgeoisie': (60, 4, 200, '', [('Capital', 2)]), 'Comprador Bourgeois': (61, 5, 300, '', [('Capital', 2)]),
        'Bureaucrat Capitalists': (61, 5, 500, '', [('Capital', 4)]), 'Landlord': (62, 5, 800, '', [('Capital', 3), ('Land', 3)]), 'Heavenly Bourgeoisie': (62, 6, 1000, '', [('Capital', 5), ('Land', 3)])}
RAW = open(PATH, encoding='utf-8', newline='').read()
TAIL = '\n' if RAW.endswith('\n') else ''
data = json.loads(RAW)
done = 0
for item in data['items']:
    flags = item.get('flags', {}).get('10kswordsfoundry', {}).get('class21')
    if not flags: continue
    page, assets, mag, supply, grants = BOOK[item['name']]
    flags.update(assets=assets, gear=supply, magPerD6=mag, grants=[{'key': name.lower(), 'stars': stars} for name, stars in grants], bourgeois=bool(grants), sourcePage=page, rules='2.2')
    start = ', '.join(f'{name} {STAR * stars}' for name, stars in grants)
    job = 'Choose or roll (d66) a Basic Job and get its Yantra' + ('; also choose an Advanced Job: +✦ in its Job Cultivation and its first License' if grants else '') + ' (p.56)'
    d = item['system']['description']
    d, n1 = re.subn(r'<li><strong>Assets:</strong>.*?</li>', f'<li><strong>Assets:</strong> {start + ", then " if start else "start with "}{STAR * assets} to buy</li>', d)
    d, n2 = re.subn(r'<li><strong>Starting ♄:</strong>.*?</li>(<li><strong>Job:</strong>.*?</li>)?', f'<li><strong>Starting ♄:</strong> {mag:,} × d6</li><li><strong>Job:</strong> {job}</li>', d)
    d, n3 = re.subn(r'<p><em>Class is your relation.*?</em></p>', '<p><em>Class is your relation to the means of production — what you own, what you sell, and what owns you. It is not Alignment, and it is not a cage (Rules 2.2, p.58). '
                    'Perform the Sutras with Cultivator Discovery in the Actors tab, or drop the Class on a character to record it and assign the Stars, Assets, Supply and starting ♄ by hand.</em></p>', d)
    d, n4 = re.subn(r'<p>Roll a d6 to find out your sector:</p><ul>.*?</ul>', '<p>Roll for your Basic Job to find out your sector.</p>', d)
    assert (n1, n2, n3) == (1, 1, 1) and n4 == (1 if item['name'] == 'Proletariat' and 'Roll for your Basic Job' not in item['system']['description'] else 0), (item['name'], n1, n2, n3, n4)
    item['system']['description'] = d
    item['system']['source'] = f'Rules 2.2, p.{page}'
    item['system']['tags'] = '2.2, Class'
    done += 1
assert done == 9, done
open(PATH, 'w', encoding='utf-8', newline='').write(json.dumps(data, ensure_ascii=False, indent=1) + TAIL)
print('patched', done, 'classes')
