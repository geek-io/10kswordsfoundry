# Build the Rules 2.2 Advanced Job catalogs from parse22.py's raw.json.
# Usage: python3 build22.py <raw.json> <repo root>
# Writes data/sects-21.json (Technicks and Magicks), updates data/sect-gear-21.json and data/barang-21.json, and writes
# scripts/job-boards22.mjs (the twenty 3 x 3 License Boards). Prints a report of everything it could not read cleanly.
import sys,re,json,hashlib,difflib,html,os
RAW,ROOT=sys.argv[1],sys.argv[2]
jobs=json.load(open(RAW))
CULT={"Asuri":"Demon Body","Aswang":"Devil Beast","Bidadari":"Sound Law","Dracontine":"Sky Dragon","Eskatonian":"Black Sorcery","Fangshi":"Internal Elixir","Houyi":"Solar Bow",
 "Immanent":"White Sorcery","Jyotisha":"Astral","Katalonan":"Divine Communion","Luciferian":"Consummate Lie","Mendicant":"Vajra Fist","Metomian":"Black Mace","Nezha":"Red Gun",
 "Sapphire Star":"Dual Cultivation","Sword Dialectician":"Sword Dialectics","Techgnostic":"Techgnosis","Ultramystic":"Immortal Science","Wukong":"Sage Body","Zhongkui":"Spirit Binding"}
MERIDIANS={"crown":"Crown","heart":"Heart","spine":"Spine","liver":"Liver","throat":"Throat","solar":"Solar Plexus","arm":"Arm","hand":"Hand","navel":"Navel","root":"Root","leg":"Leg","feet":"Feet"}
MER_RE=re.compile(r"\b(crown|heart|spine|liver|throat|solar\s*plexus|arm|hand|navel|root|leg|feet)\b",re.I)
CORE={"MND":"mnd","HRT":"spi","FAC":"voc","PHYS":"phy","MOT":"mot","WIT":"wit"}
SMALL={"of","the","to","in","a","an","and","at","on","is","with","for","we're","from"}
report=[]
def norm(s): return re.sub(r"[^a-z0-9]+"," ",s.lower().replace("’","'").replace("'","")).strip()
def hid(*parts): return hashlib.sha1("|".join(parts).encode()).hexdigest()[:16]
def esc(s): return html.escape(s,quote=False)
def title_case(s):
    if not re.search(r"[a-z]",s):
        ws=s.lower().split(); out=[]
        for i,w in enumerate(ws):
            out.append(w if (i and w in SMALL) else re.sub(r"(^|[\-\[(/&'’:])([a-z])",lambda m:m.group(1)+m.group(2).upper(),w) if not re.fullmatch(r"(ii|iii|iv|comp)",w) else w.upper())
        s=" ".join(out); s=re.sub(r"'S\b","'s",s); s=re.sub(r"’S\b","’s",s)
    return re.sub(r"\s+"," ",s).strip()
def clean_rows(rows,job):
    out=[]
    for r in rows:
        t=r["text"]
        if job=="Mendicant":
            if re.fullmatch(r"[A-Z]{1,2}( [A-Z]{1,2})*",t.strip()) or re.search(r"THEREIS|EMPTINESS IS FORM|NO KARMA|FORM IS EMPTINESS",t): continue
            t=re.sub(r"\s+(?:[A-Z]{1,2})$","",t) if re.search(r"[a-z,.)\]✹]\s+[A-Z]{1,2}$",t) else t
            t=re.sub(r"^(SAMADHI) [A-Z]$",r"\1",t)
        out.append({**r,"text":t.strip()})
    return out
def join_rows(rows):
    """Rows -> paragraphs. A new paragraph starts at a bullet, at Mantra / Mudra / Effect / Cast labels, or after a wide gap."""
    paras=[]; cur="";prev=None
    for r in rows:
        t=r["text"].strip()
        if not t: continue
        new=cur=="" or re.match(r"^(✦|•|Mantra\s*:|Mudra\s*:|Effect\s*:|Cast\s*:|MANTRA\b|MUDRA\b|EFFECT\b|DEMAND \d)",t) or (prev is not None and r["y"]-prev>12.5)
        if new and cur: paras.append(cur); cur=""
        if (cur.endswith("-") and re.match(r"^[A-Za-z]",t)) or cur.endswith("/"): cur=cur+t
        elif cur.endswith("—") or t.startswith("—"): cur=cur+t
        else: cur=(cur+" "+t).strip()
        prev=r["y"]
    if cur: paras.append(cur)
    return [re.sub(r"([A-Za-z]) -([A-Z][a-z])",r"\1-\2",re.sub(r"\s+"," ",re.sub(r"\s+([,.;:)\]])",r"\1",re.sub(r"([\[(])\s+",r"\1",p)))).strip() for p in paras]
def parse_header(text,kind_hint):
    t=text.replace("·INSTALL·","[INSTALL]").replace("·ACT·","[ACT]").replace("·BURNS ON UNINSTALL·","[BURNS ON UNINSTALL]")
    t=re.sub(r"·(\d+ HOURS?|RITUAL \d+ HOURS?|\d+ DAY)·",r"[\1]",t)
    parts=[p.strip() for p in t.split("·")]
    kind=title_case(parts[0]) if parts else kind_hint
    stars=len(re.findall("✦",parts[1])) if len(parts)>1 else 0
    rest=[p for p in parts[2:]]
    mi=None
    for i in range(len(rest)-1,-1,-1):
        if MER_RE.fullmatch(re.sub(r"\s*[\[(]open[\])]","",rest[i],flags=re.I).strip()) or re.fullmatch(r"0 meridians?",rest[i],re.I): mi=i; break
    meridian=""; opened=False; cost=""; timing=""
    if mi is not None:
        m=re.sub(r"\s*[\[(]open[\])]","",rest[mi],flags=re.I).strip().lower(); opened=bool(re.search(r"open",rest[mi],re.I))
        meridian="" if m.startswith("0") else ("solar" if m.startswith("solar") else m)
        timing=" · ".join(p for p in rest[:mi] if p); cost=" · ".join(p for p in rest[mi+1:] if p)
    else:
        costi=[i for i,p in enumerate(rest) if re.search(r"[✹❂]",p)]
        if costi: timing=" · ".join(p for p in rest[:costi[0]] if p); cost=" · ".join(rest[costi[0]:])
        else: timing=" · ".join(p for p in rest if p)
    timing=title_case(timing) if timing and not re.search(r"[a-z]",timing) else timing
    timing=re.sub(r"\[ ","[",re.sub(r" \]","]",timing)); timing=re.sub(r"Kill the Buddha","Kill The Buddha",timing); timing=re.sub(r"/Act","/ Act",timing); timing=timing.replace("Onkillthebuddha","On Kill The Buddha").replace("Onsocialhit","On Social Hit").replace("Ondeath","On Death")
    if cost and not re.search(r"[a-z]",cost): cost=re.sub(r"[A-Z][A-Z' ]+",lambda m:m.group(0).lower(),cost)
    cost=re.sub(r"\s+"," ",cost).replace("partner ' s","partner's").strip()
    return {"kind":kind,"stars":stars,"timing":timing,"meridian":meridian,"open":opened,"cost":cost}
def flame(cost):
    first=re.split(r"\bor\b|/|\+\s*partner",cost,flags=re.I)[0]
    return len(re.findall("✹",first)),len(re.findall("❂",first))
old_sects=json.load(open(os.path.join(ROOT,"data/sects-21.json")))
old_gear=json.load(open(os.path.join(ROOT,"data/sect-gear-21.json")))
old_by_sect={}
fold_name={f["_id"]:f for f in old_sects["folders"]}
def sect_of_folder(fid):
    f=fold_name.get(fid)
    while f and f.get("folder"): f=fold_name.get(f["folder"])
    return f["name"] if f else ""
for it in old_sects["items"]: old_by_sect.setdefault(it["system"].get("sect") or sect_of_folder(it.get("folder")),[]).append(it)
old_folder_ids={(f["name"],(fold_name[f["folder"]]["name"] if f.get("folder") else "")):f["_id"] for f in old_sects["folders"]}
folders=[];items=[];boards={};gear_updates=[]
def folder(name,parent_name,parent_id,sort):
    old=old_folder_ids.get((name,parent_name)) or old_folder_ids.get((name,"Imma" if parent_name=="Immanent" else parent_name)) or (old_folder_ids.get(("Imma","")) if name=="Immanent" and not parent_name else None)
    fid=old or hid("folder22",parent_name,name)
    if not any(f["_id"]==fid for f in folders): folders.append({"_id":fid,"name":name,"folder":parent_id,"type":"Item","sorting":"m","sort":sort,"color":None})
    return fid
for ji,job in enumerate(jobs):
    name=job["job"]; cult=CULT[name]; oldname="Imma" if name=="Immanent" else name
    intro=re.sub(r"\s+"," ",job.get("intro",""))
    tail=intro[intro.find("Shift"):] if "Shift" in intro else ""
    squeezed=re.sub(r"[^A-Z]","",intro.upper())
    status=re.search(r"(?:ARE|AREAN|AREA|IS|ISAN|ISA)(STATE|UNREGISTERED|REGISTERED|ILLEGAL)",squeezed)
    class _S:
        def __init__(self,v): self.v=v
        def group(self,i): return self.v
    late=re.findall(r"\b(State|Unregistered|Registered|Illegal)\b",tail)
    status=_S(late[-1]) if late else (_S(status.group(1).title()) if status else None)
    wage=re.search(r"Shift\s*&\s*Wage\s*:\s*(.+♄\s*/\s*day\)(?:\s*(?:\+|on|plus)[^.]*)?)",intro)
    sect_folder=folder(name,"",None,ji*100000)
    tiles={t["pos"]:dict(t) for t in job["tiles"]}
    if len(tiles)!=9: report.append(f"{name}: {len(tiles)} board tiles")
    if sum(1 for t in tiles.values() if t["start"])!=1: report.append(f"{name}: {sum(1 for t in tiles.values() if t['start'])} starred opening tiles")
    free=dict(tiles); board=[]
    ents=[]
    for e in job["entries"]:
        body=clean_rows(e["body"],name); flav=clean_rows(e["flavor"],name)
        # header rows: the first row and the rows that follow it closely
        h=1
        while h<len(body) and body[h]["y"]-body[h-1]["y"]<10.2 and not re.match(r"^(Licenses|SAMADHI)\b",body[h]["text"]): h+=1
        head=parse_header(" ".join(r["text"] for r in body[:h]),"")
        ents.append((e,body,flav,h,head))
    # match cards to tiles: by title, then by kind + Stars + Meridian
    assign={}
    for idx,(e,body,flav,h,head) in enumerate(ents):
        n=norm(e["title"]); best=None
        for pos,t in free.items():
            r=difflib.SequenceMatcher(None,n,norm(t["name"])).ratio()
            if (r>=0.72 or (len(n)>=6 and (norm(t["name"]) in n or n in norm(t["name"])))) and len(e["title"])<=45 and (not best or r>best[1]): best=(pos,r)
        if best: assign[idx]=best[0]; free.pop(best[0])
    for idx,(e,body,flav,h,head) in enumerate(ents):
        if idx in assign: continue
        cand=[pos for pos,t in free.items() if t["kind"].lower()==head["kind"].lower() and t["stars"]==head["stars"]]
        if len(cand)>1: cand=[p for p in cand if norm(MERIDIANS.get(head["meridian"],"x")) in norm(free[p]["spec"])] or cand
        if len(cand)>=1:
            if len(cand)>1: report.append(f"{name}: card {e['title'][:30]!r} matched to {cand[0]} out of {cand}")
            assign[idx]=cand[0]; free.pop(cand[0])
        else: report.append(f"{name}: card {e['title'][:40]!r} (p.{e['page']}) has no board tile")
    for pos in free: report.append(f"{name}: tile {pos} {free[pos]['name']!r} has no card")
    for idx,(e,body,flav,h,head) in enumerate(ents):
        pos=assign.get(idx); tile=tiles.get(pos,{})
        title=e["title"]; extra_flavor=[]
        far=bool(tile) and difflib.SequenceMatcher(None,norm(title),norm(tile.get("name",""))).ratio()<0.6 and len(title.split())>=3 and re.search(r"[a-z]{3}",title) and not norm(tile.get("name","")) in norm(title)[:len(norm(tile.get("name","")))+12]
        if len(title)>45 or not title or far or title.endswith(".") or re.search(r"[a-z]\. [A-Z]|[a-z],? [a-z]+ [a-z]+ [a-z]+",title):
            if title: extra_flavor=[{"y":-1,"text":title}]
            title=tile.get("name","") or title
        if name=="Mendicant": title=re.sub(r"\s+[A-Z]{1,2}$","",title)
        if tile and norm(tile.get("name","")).startswith(norm(title)) and len(norm(tile["name"]))>len(norm(title)): title=tile["name"]
        display=title_case(title)
        if tile and head["stars"]!=tile["stars"]: report.append(f"{name} {pos} {display}: card prints {head['stars']} Stars, board {tile['stars']}")
        tm=MER_RE.search(tile.get("spec","").split("♄")[-1]) if tile else None
        tmer=("solar" if tm.group(1).lower().startswith("solar") else tm.group(1).lower()) if tm else ""
        if tile and tile["kind"]!="Gear" and head["meridian"] and tmer and head["meridian"]!=tmer: report.append(f"{name} {pos} {display}: card Meridian {head['meridian']}, board {tmer}")
        meridian=head["meridian"] or (tmer if tile.get("kind")!="Gear" else "")
        if head["kind"] in ("Technick","Magick") and not meridian: report.append(f"{name} {pos} {display}: no Meridian read")
        rest=body[h:]
        si=next((i for i,r in enumerate(rest) if re.match(r"^SAMADHI\b",r["text"].strip()) and r.get("h",12)>=10),None)
        sam_label=re.sub(r"^SAMADHI\s*[—\-–]*\s*","",rest[si]["text"].strip()) if si is not None else ""
        effect_rows=rest[:si] if si is not None else rest; after=rest[si+1:] if si is not None else []
        ci=next((i for i,r in enumerate(after) if re.search(r"\bKG\b",r["text"]) or (r.get("h",8.5)<8 and i>0)),None)
        sam_rows=after[:ci] if ci is not None else after; card_rows=after[ci:] if ci is not None else []
        if si is None:
            ci2=next((i for i,r in enumerate(effect_rows) if re.search(r"\bKG\b",r["text"])),None)
            if ci2 is not None: card_rows=effect_rows[ci2:]; effect_rows=effect_rows[:ci2]
            report.append(f"{name} {pos} {display}: no SAMADHI block")
        effect=join_rows(effect_rows); samadhi=" ".join(join_rows(sam_rows)); card=[r["text"] for r in card_rows]
        if sam_label: samadhi=f"[{title_case(sam_label.replace(' // ',' — '))}] {samadhi}"
        flavor=join_rows(extra_flavor+flav)
        burn,install=flame(head["cost"])
        page=e["page"]
        rec={"job":name,"pos":pos,"name":display,"kind":head["kind"],"stars":{150:1,500:2,2000:3,5000:4,10000:5}.get(tile.get("price")) or tile.get("stars") or head["stars"],"cardStars":head["stars"],"price":tile.get("price"),"start":bool(tile.get("start")),"meridian":meridian,
             "open":bool(tile.get("open") or head["open"]),"timing":head["timing"],"cost":head["cost"],"page":page,"flavor":flavor,"effect":effect,"samadhi":samadhi,"card":card,"burn":burn,"install":install}
        board.append(rec)
    boards[name]={"job":name,"cultivation":cult,"status":status.group(1) if status else "","wage":re.sub(r"^(?:Typically\s+)?(?:State|Unregistered|Registered|Illegal)(?:\s+Job)?\.\s*","",re.sub(r"♄/ day","♄/day",wage.group(1).strip())) if wage else "","page":job.get("boardPage"),"tiles":board}
    if not status: report.append(f"{name}: Job Status not read from the intro")
# ---- items
STAR=lambda n:"✦"*n
def desc(rec,cult,gear_note=""):
    lic=f"<p><strong>License:</strong> {esc(cult)} {STAR(rec['stars'])} · {esc(rec['job'])} License Board {rec['pos'] or '?'}{' (★ opening tile)' if rec['start'] else ''}" + (f" · Yantra {rec['price']:,}♄" if rec['price'] and rec['kind']!='Gear' else f" · {rec['price']:,}♄" if rec['price'] else "") + "</p>"
    line=[]
    if rec["timing"]: line.append(f"<strong>Timing:</strong> {esc(rec['timing'])}")
    if rec["kind"]!="Gear": line.append(f"<strong>Meridian:</strong> {MERIDIANS.get(rec['meridian'],'?')}{' (open from the start)' if rec['open'] else ''}")
    if rec["cost"]: line.append(f"<strong>Needs:</strong> {esc(rec['cost'])}")
    out="".join(f"<p><em>{esc(p)}</em></p>" for p in rec["flavor"])+lic+(f"<p>{' · '.join(line)}</p>" if line else "")
    out+="".join(f"<p>{esc(p)}</p>" for p in rec["effect"])
    if rec["card"]: out+="<p><strong>Printed card:</strong> "+esc(" / ".join(rec["card"]))+"</p>"
    if rec["samadhi"]: out+=f"<p><strong>Samadhi:</strong> {esc(rec['samadhi'])}</p>"
    return out+gear_note
kept=new=0; used=set()
for ji,(name,b) in enumerate(boards.items()):
    cult=b["cultivation"]; oldname="Imma" if name=="Immanent" else name; olds=old_by_sect.get(oldname,[])+(old_by_sect.get(name,[]) if oldname!=name else [])  # a re-run finds the Job under its 2.2 name
    sect_folder=[f for f in folders if f["name"]==name and f["folder"] is None][0]["_id"]
    for rec in sorted(b["tiles"],key=lambda r:(r["stars"],r["pos"] or "")):
        if rec["kind"]=="Gear": continue
        typ="magick" if rec["kind"]=="Magick" else "technique"
        m=[o for o in olds if o["_id"] not in used and (norm(o["name"])==norm(rec["name"]) or difflib.SequenceMatcher(None,norm(o["name"]),norm(rec["name"])).ratio()>=0.86)]
        m.sort(key=lambda o:-difflib.SequenceMatcher(None,norm(o["name"]),norm(rec["name"])).ratio())
        if m: _id=m[0]["_id"]; used.add(_id); kept+=1
        else: _id=hid("yantra22",name,rec["name"]); new+=1
        fid=folder(f"{cult} {STAR(rec['stars'])}",name,sect_folder,rec["stars"]*100000)
        system={"description":desc(rec,cult),"source":f"Rules 2.2, p.{rec['page']}","tags":f"{name}, {cult}, {STAR(rec['stars'])}, {rec['kind']}","sect":name,"rank":"","sidhi":0,"apCost":0,
                "burnArdor":rec["burn"],"installArdor":rec["install"],"equipped":False}
        if typ=="magick":
            text=" ".join(rec["effect"])
            mantra=re.search(r"Mantra\s*:?\s*([A-Z][A-Z' \-]+?)(?=\s*(?:·|Mudra|Effect|$))",text); mudra=re.search(r"Mudra\s*:\s*(.+?)(?=\s*(?:Effect\s*:|·\s*Effect|$))",text)
            core=re.search(r"\b(MND|HRT|FAC|PHYS|MOT|WIT)(?:/(?:MND|HRT|FAC|PHYS|MOT|WIT))?\s*\+",text); cast=re.search(r"Cast (\d+)",rec["timing"],re.I)
            mud=mudra.group(1).strip(" ·") if mudra else ""
            system.update({"mantra":mantra.group(1).strip() if mantra else "","mudra":mud,"mudraHands":1,"attackPool":"spi","defensePool":"grc",
                "r21":{"potency":int(cast.group(1)) if cast else 1,"castTime":cast.group(1) if cast else "","core":CORE.get(core.group(1),"spi") if core else "spi","skill":cult,"bonus":0}})
            if not core: report.append(f"{name} {rec['pos']} {rec['name']}: Magick with no Core read")
        flags={"10kswordsfoundry":{"meridian22":rec["meridian"],"sect21":{"sourcePage":rec["page"],"cultivation":cult,"stars":rec["stars"],"needs":rec["cost"],"weaponRequirement":"","license":cult,
               "rules":"2.2","job":name,"board":rec["pos"] or "","start":rec["start"],"price":rec["price"],"meridian":rec["meridian"],"open":rec["open"],"timing":rec["timing"],"samadhi":rec["samadhi"]}}}
        items.append({"_id":_id,"name":rec["name"],"type":typ,"img":f"systems/10kswordsfoundry/assets/icons/{typ}.svg","system":system,"folder":fid,"sort":len(items)*1000,"effects":[],"flags":flags})
        rec["id"]=_id; rec["pack"]="sects-21"
# top-level folders keep the order the Barang compendium lists the Jobs in
order=[("Immanent" if f["name"]=="Imma" else f["name"]) for f in old_sects["folders"] if not f.get("folder")]
folders.sort(key=lambda f:(0,order.index(f["name"]) if f["name"] in order else 99) if f["folder"] is None else (1,0))
for i,f in enumerate([f for f in folders if f["folder"] is None]): f["sort"]=i*100000
json.dump({"folders":folders,"items":items},open(os.path.join(ROOT,"data/sects-21.json"),"w"),ensure_ascii=False,indent=1)
# ---- Gear: keep the 2.1 item's statistics, replace its text and License with the 2.2 card
gitems=old_gear["items"]; gused=set(); gnew=0
gfold={f["_id"]:f for f in old_gear["folders"]}
def gsect(it):
    f=gfold.get(it.get("folder"))
    while f and f.get("folder"): f=gfold.get(f["folder"])
    return (f or {}).get("name","")
for name,b in boards.items():
    cult=b["cultivation"]
    for rec in b["tiles"]:
        if rec["kind"]!="Gear": continue
        target=re.sub(r"^Licenses\s+(?:the\s+|an?\s+)?","",rec["effect"][0],flags=re.I).rstrip(".") if rec["effect"] else rec["name"]
        keys=[norm(rec["name"]),norm(target)]+[norm(c) for c in rec["card"][:3]]
        best=None
        for it in gitems:
            if it["_id"] in gused: continue
            if gsect(it) not in (name,"Imma" if name=="Immanent" else name) and it["system"].get("sect") not in (name,"Imma"): pass
            n=norm(it["name"]); n2=norm(re.sub(r"^(Asuri|Aswang|Bidadari|Dracontine|Eskatonian|Fangshi|Houyi|Immanent|Jyotisha|Katalonan|Luciferian|Mendicant|Metomian|Nezha|Sapphire Star|Sword Dialectician|Techgnostic|Ultramystic|Wukong|Zhongkui)\s+","",it["name"]))
            r=max(max(difflib.SequenceMatcher(None,k,n).ratio(),difflib.SequenceMatcher(None,k,n2).ratio()) for k in keys if k)
            if r>=0.8 and (not best or r>best[1]): best=(it,r)
        note="<p><em>Catalog note: the statistics on this item (profile, Soak, weight, Mods) are still the 2.1 entry's; the text above is the 2.2 card. The Gear step re-reads the cards.</em></p>"
        fl={"sourcePage":rec["page"],"cultivation":cult,"stars":rec["stars"],"license":f"{cult} {STAR(rec['stars'])}","rules":"2.2","job":name,"board":rec["pos"] or "","start":rec["start"],"price":rec["price"],"timing":rec["timing"],"samadhi":rec["samadhi"]}
        if best:
            it=best[0]; gused.add(it["_id"])
            it["system"]["description"]=desc(rec,cult,note); it["system"]["source"]=f"Rules 2.2, p.{rec['page']}"
            it.setdefault("flags",{}).setdefault("10kswordsfoundry",{}); it["flags"]["10kswordsfoundry"]["sect21"]={**it["flags"]["10kswordsfoundry"].get("sect21",{}),**fl}
            rec["id"]=it["_id"]; rec["itemName"]=it["name"]
        else:
            gnew+=1; _id=hid("gear22",name,rec["name"])
            parent=[f for f in old_gear["folders"] if f["name"] in (name,"Imma" if name=="Immanent" else name) and not f.get("folder")]
            it={"_id":_id,"name":f"{name} {title_case(target)}" if not norm(target).startswith(norm(name)) else title_case(target),"type":"accessory","img":"systems/10kswordsfoundry/assets/icons/accessory.svg",
                "system":{"description":desc(rec,cult,"<p><em>Catalog note: new in 2.2. Only the card text is recorded; its statistics are not set on the item yet (Gear step).</em></p>"),"source":f"Rules 2.2, p.{rec['page']}","tags":f"{name}, {cult}, {STAR(rec['stars'])}, Gear"},
                "folder":parent[0]["_id"] if parent else None,"sort":900000+gnew*1000,"effects":[],"flags":{"10kswordsfoundry":{"sect21":fl}}}
            gitems.append(it); rec["id"]=_id; rec["itemName"]=it["name"]
            report.append(f"{name} {rec['pos']} {rec['name']}: new Gear item {it['name']!r} (no 2.1 item matched)")
        rec["pack"]="sect-gear-21"
for f in old_gear["folders"]:
    if f["name"]=="Imma": f["name"]="Immanent"
for it in gitems:
    if it["_id"] not in gused and it.get("flags",{}).get("10kswordsfoundry",{}).get("sect21",{}).get("rules")!="2.2":
        it.setdefault("flags",{}).setdefault("10kswordsfoundry",{}).setdefault("sect21",{})["legacy21"]=True
for it in old_gear["items"]: it["system"]["tags"]=re.sub(r"\bImma\b","Immanent",it["system"].get("tags",""))
json.dump(old_gear,open(os.path.join(ROOT,"data/sect-gear-21.json"),"w"),ensure_ascii=False,indent=1)
bar=json.load(open(os.path.join(ROOT,"data/barang-21.json")))
s=json.dumps(bar,ensure_ascii=False,indent=1)
s=s.replace('"Imma"','"Immanent"').replace("<strong>Sect:</strong> Imma ","<strong>Sect:</strong> Immanent ").replace("Imma, ","Immanent, ").replace('Barang, Imma"','Barang, Immanent"')
json.loads(s)
open(os.path.join(ROOT,"data/barang-21.json"),"w").write(s)
# ---- boards module
out={}
for name,b in boards.items():
    out[name]={"cultivation":b["cultivation"],"status":b["status"],"wage":b["wage"],"page":b["page"],
        "tiles":[{k:v for k,v in {"pos":r["pos"],"name":r["name"],"item":r.get("itemName") if r.get("itemName") and r.get("itemName")!=r["name"] else None,"id":r.get("id",""),"pack":r.get("pack",""),"kind":r["kind"],"stars":r["stars"],"price":r["price"],"meridian":r["meridian"] or None,"open":r["open"] or None,"start":r["start"] or None}.items() if v is not None} for r in sorted(b["tiles"],key=lambda r:((r["pos"] or "Z9")[1],(r["pos"] or "Z9")[0]))]}
# 0.3.10: the Board prints "C3. Ruyi Jingu Bang"; the card's own title runs into its text.
for t in out["Wukong"]["tiles"]:
    if t["pos"]=="C3": t["name"]="Ruyi Jingu Bang"
open(os.path.join(ROOT,"scripts/job-boards22.mjs"),"w").write("// Generated by tools/jobs22/build22.py from the Rules 2.2 rulebook, pp.116-195. Do not edit by hand.\n// Twenty Advanced Jobs, each a 3 x 3 License Board (p.115): the starred tile opens it, then only tiles orthogonally adjacent to one already licensed.\nexport const JOB_BOARDS_22 = Object.freeze({\n"+",\n".join(" "+json.dumps(k,ensure_ascii=False)+": "+json.dumps(v,ensure_ascii=False,separators=(",",":")) for k,v in out.items())+"\n});\n")
json.dump(boards,open(os.path.join(os.path.dirname(RAW),"boards22.json"),"w"),ensure_ascii=False,indent=1)
print(f"Yantras: {len(items)} ({kept} ids kept, {new} new); removed 2.1 ids: {len(old_sects['items'])-kept}; Gear tiles: {sum(1 for b in boards.values() for r in b['tiles'] if r['kind']=='Gear')} ({gnew} new items)")
print("\n".join(report))
