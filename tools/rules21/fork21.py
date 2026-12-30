"""One-off (0.3.28): lays the Rules 2.1 files of version 0.2.50 beside the 2.2 ones, in scripts/r21/.
Usage: python3 -I tools/rules21/fork21.py <unpacked 0.2.50 folder> <version>. The result was then edited by hand (bug fixes made since)."""
import os,re,sys
OLD,VER=sys.argv[1:3]
FORK='rules21 roll21 swords21 sheet21 technick21 assets21 chat21 discovery-rules21 discovery21 import21 options21 scorch21 social-rules21 social21 worldbeing-import21 exchange21'.split()
os.makedirs('scripts/r21',exist_ok=True)
for name in FORK:
    s=open(f'{OLD}/scripts/{name}.mjs',encoding='utf-8').read().replace('\r\n','\n')
    s=re.sub(r'\?v=[\d.]+','?v='+VER,s)
    s=re.sub(r'(["\'])\./([\w.-]+)\.mjs',lambda m:f'{m[1]}./{m[2]}.mjs' if m[2] in FORK else f'{m[1]}../{m[2]}.mjs',s)
    # 2.0.3 Items are hidden from 2.1 worlds as from 2.2 ones (0.3.27).
    s,n=re.subn(r'\((\w+)\.items\?\.contents \?\? \[\]\)',r'rulesItems(\1)',s)
    if n:
        if '../rules-version.mjs' in s: s=re.sub(r'import \{usesRules21\} from',r'import {usesRules21, rulesItems} from',s)
        else:
            i=s.index('import '); s=s[:i]+f'import {{rulesItems}} from "../rules-version.mjs?v={VER}";\n'+s[i:]
    # Tall dialogs scroll instead of running off the screen (0.3.25).
    s=re.sub(r'(\.(?:prompt|confirm|wait)\(\{\s*)(window:)',r'\1classes: ["swords-fit-dialog"], \2',s)
    s=s.replace('templates/discovery-21.hbs','templates/discovery-r21.hbs')
    open(f'scripts/r21/{name}.mjs','w',encoding='utf-8',newline='\n').write(s); print(name,n)
# The character sheet is shared by both rulebooks since 0.3.29 (templates/sheet).
for t in ('discovery',):
    open(f'templates/{t}-r21.hbs','w',encoding='utf-8',newline='\n').write(open(f'{OLD}/templates/{t}-21.hbs',encoding='utf-8').read().replace('\r\n','\n'))
