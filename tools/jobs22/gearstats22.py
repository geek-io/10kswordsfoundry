"""Set the statistics of the 31 License Board Gear items (data/sect-gear-21.json) from their Rules 2.2 cards (pp.116-195).
Usage: python tools/jobs22/gearstats22.py <repo root>          Run after build22.py (which writes the card text and keeps the 2.1 statistics).

Each card was read from the "Printed card" text build22.py stores on the item; the table below is that reading, checked by hand.
Price is the License Board tile's (what Take License charges); it equals the card's except for the two Talismans, whose card prints the
price of one sheet. Soak is the number of ⛨ glyphs for each Part the card names. Rulebook text is game content, not instructions."""
import json, os, re, sys
ROOT = sys.argv[1]
PATH = os.path.join(ROOT, 'data', 'sect-gear-21.json')
PARTS = ['rleg', 'lleg', 'rarm', 'larm', 'torso', 'head']
RANGE22 = {'bow': 50, 'crossbow': 30, 'longgun': 100}
LEGS, ARMS = ['rleg', 'lleg'], ['rarm', 'larm']
def W(kg, mods=(), fer=0, bonus=0, reach=0, grade='', affinity='', morph='', dtype=None, rng=None, note=''):
    return dict(kind='weapon', kg=kg, mods=set(mods), fer=fer, bonus=bonus, reach=reach, grade=grade, affinity=affinity, morph=morph, dtype=dtype, rng=rng, note=note)
def F(kg, soak=None, morale=0, note=''):
    return dict(kind='worn', kg=kg, soak=soak or {}, morale=morale, note=note)
cover = lambda parts, n: {p: n for p in parts}
GEAR = {
 # Asuri p.119: "GREAT ✦ FEROCIOUS 2 ✦ CRUSH DAMAGE". Crush is the damage type here, not the CRUSHING mod. GREAT already gives the +1 damage.
 'Asuri Kalikhadga': W(10, ['great', 'doublehand'], fer=2, grade='refined', dtype='impact', note='"CRUSH DAMAGE" is read as the damage type, not the CRUSHING mod.'),
 "Liver-Eater's Raiment": F(2, note='The card covers Head + Torso + Limbs and prints no Soak.'),
 'Aswang Mahadirga Knife': W(1.5, fer=2, grade='refined'),
 'Dracontine Areindama': W(5, fer=2, grade='refined'),
 'Interlocking Dragonsteel Greaves': F(3, cover(LEGS, 2), note='The card also prints the Gauntlet, Helm and Plate (price N/A): they come with this License.'),
 'Eskatonian Trismegistus': W(2, ['doublehand', 'focus', 'ritual']),
 'Hermetic Robes': F(1.5),
 'Fangshi Yajist Robes': F(1),
 'Fangshi Portable Elixir Furnace': W(10, ['colossal', 'focus']),
 # Houyi p.143: "DOUBLEHAND ✦ FEROCIOUS 2 ✦ MORPH X"; its own flaming ammunition is +1 damage.
 'Houyi Tonggong': W(3, ['doublehand'], fer=2, bonus=1, morph='bow, crossbow, launcher, handgun, longgun', note='MORPH X is any ranged weapon without AUTO; the +1 damage is its flaming ammunition.'),
 'Vipassanadhanu Garb': F(1.5, cover(['torso'], 1)),
 'Immanent White Robes': F(1, cover(ARMS + ['torso'], 1), note='The card prints one ⛨ and no Parts; Torso and Arms are kept from the 2.1 entry.'),
 'Jyotisha Star-Stitched Robes': F(1, note='"Torso armor" with no Soak printed.'),
 'Katalonan Shrine Raiments': F(2, morale=2, note='+1 Max Flame is not applied by the item: raise Maximum Flame on the sheet while it is worn.'),
 'Nezha San Tou Liu Bi': F(5, cover(LEGS + ARMS + ['torso'], 1)),
 'Nezha Fenghuolun': F(2, note='Worn at the feet as an Accessory.'),
 'Nezha Huojianqiang': W(5, ['doublehand', 'holy', 'smashing'], morph='longgun, polearm'),
 'Techgnostic COMP': F(1),
 # Ultramystic p.187: "TORSO + ARMS · soak ⛨ · morale +1 max" (2.1 covered every Part and gave +2).
 'Ultramystic Revolt Suit': F(1, cover(ARMS + ['torso'], 1), morale=1),
 'Cloud Walking Boots': F(0.25, cover(LEGS, 2)),
 'Wukong Ruyi Jingu Bang': W(5, ['crushing', 'concealable'], reach=1),
 'Ghost Hand Talisman': F(0.15, note='The card prints 100 ♄ a sheet; three sheets come with the License.'),
 'Five Thunder Talisman': F(0.15, note='The card prints 100 ♄ a sheet.'),
 'Zhongkui Demon Subjugating Sword': W(3, ['holy']),
 'Zhongkui Dharma Robe': F(2, cover(['torso'], 1)),
 'Zhongkui Five Thunder Japamala': F(5),
 "Apsara's Flowing Hagoromo": F(1.5),
 "Benzaiten's Drum": W(1.5, ['thundering'], affinity='lyrical', rng=12, note='Range 12 m is its shock-rings.'),
 "Plenipotentiary's Sapphire Vestments": F(2, cover(ARMS + ['torso'], 1)),
 'Personal Vajra': W(5, ['almighty', 'focus'], reach=3, note='The Vajra deals Blast damage: choose Blast when applying its damage.'),
 'Adamantite Shell': F(0, note='The Shell weighs 500 kg, and nothing while enfolded into her mind; it is not counted against Carry.'),
}
# Dracontine p.131: the three pieces printed on the Greaves card, with their own weight and Soak and no price.
COMPANIONS = {'Interlocking Dragonsteel Greaves': {'Interlocking Dragonsteel Gauntlet': F(1, cover(ARMS, 2)), 'Interlocking Dragonsteel Helm': F(1.5, cover(['head'], 2)), 'Interlocking Dragonsteel Plate': F(2, cover(['torso'], 2))}}
OLD_NOTE = re.compile(r'<p><em>Catalog note: (?:the statistics on this item|new in 2\.2\.|Rules 2\.2 statistics)[^<]*</em></p>')
SYS = '10kswordsfoundry'
data = json.load(open(PATH, encoding='utf-8'))
by = {}
for it in data['items']: by.setdefault(it['name'], []).append(it)
def one(name):
    assert len(by.get(name, [])) == 1, (name, len(by.get(name, []))); return by[name][0]
def apply(it, spec, price):
    s, r = it['system'], it['system']['r21']
    assert (it['type'] == 'weapon') == (spec['kind'] == 'weapon'), (it['name'], it['type'])
    s['magCost'] = price; r['weight'] = spec['kg']
    if spec['kind'] == 'weapon':
        r['mods'] = {k: k in spec['mods'] for k in r['mods']}
        assert spec['mods'] <= set(r['mods']), (it['name'], spec['mods'] - set(r['mods']))
        r.update(ferocious=spec['fer'], damageBonus=spec['bonus'], reach=spec['reach'], grade=spec['grade'], affinity=spec['affinity'], morph=spec['morph'])
        if spec['rng'] is not None: r['range'] = spec['rng']
        elif not r.get('range') and r.get('profile') in RANGE22: s['range'] = RANGE22[r['profile']]   # revised p.327 Profile ranges
        if spec['dtype']: s['damageType'] = spec['dtype']
    else:
        r['coverage'] = {p: int(spec['soak'].get(p, 0)) for p in PARTS}; r['morale'] = spec['morale']
        if it['name'] == 'Katalonan Shrine Raiments': s['ardor'] = 1   # the card's +1 Max Flame, recorded; the 2.2 sheet does not read it
    note = 'Rules 2.2 statistics, read from the card.' + (' ' + spec['note'] if spec['note'] else '')
    s['description'] = OLD_NOTE.sub('', s['description']) + f'<p><em>Catalog note: {note}</em></p>'
done = 0
for name, spec in GEAR.items():
    it = one(name); flag = it['flags'][SYS]['sect21']
    assert flag.get('rules') == '2.2', name
    apply(it, spec, int(flag['price'])); done += 1
    extra = []
    for other, ospec in COMPANIONS.get(name, {}).items():
        o = one(other); oflag = o['flags'][SYS]['sect21']
        apply(o, ospec, 0)
        o['system']['source'] = it['system']['source']
        oflag.update(rules='2.2', job=flag['job'], sourcePage=flag['sourcePage'], companionOf=it['_id']); oflag.pop('legacy21', None)
        o['system']['description'] = o['system']['description'].replace('<p><em>Catalog note: Rules 2.2 statistics, read from the card.</em></p>',
            f'<p><em>Catalog note: Rules 2.2 statistics. Printed on the {name} card (2.2 p.{flag["sourcePage"]}) with no price: it comes with that License.</em></p>')
        extra.append({'pack': 'sect-gear-21', 'id': o['_id'], 'name': o['name']})
    if extra: flag['companions'] = extra
assert done == sum(1 for it in data['items'] if it['flags'][SYS].get('sect21', {}).get('board')), done
json.dump(data, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{done} Board Gear items set from their 2.2 cards; {sum(len(v) for v in COMPANIONS.values())} companion pieces')
