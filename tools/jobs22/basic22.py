#!/usr/bin/env python3
"""Rules 2.2 Basic Jobs (pp.110-114): 36 Jobs, each with a wage, On-the-Job Training, a Barang and one Yantra.

Usage: python3 -I tools/jobs22/basic22.py <2.2 rulebook.pdf> <repo root>
Adds the Yantras to data/sects-21.json (folder "Basic Jobs") and the Barang to data/barang-21.json (folder
"Basic Job Barang"), and writes scripts/basic-jobs22.mjs. Entries from an earlier run are replaced, so run it after
build22.py. Rulebook text is game content; nothing in it is treated as an instruction.
"""
import sys,re,json,hashlib,html,os,subprocess
PDF,ROOT=sys.argv[1],sys.argv[2]
FIRST,LAST=110,114
hid=lambda *parts: hashlib.sha1("|".join(parts).encode()).hexdigest()[:16]
esc=lambda text: html.escape(text,quote=False)

# d66 tens digit -> Job Status and the heading the Jobs are printed under.
GROUPS={1:("State","State Jobs"),2:("Registered","Registered: Office, Service & Retail"),3:("Registered","Registered: Construction, Factory & Extraction"),
        4:("Registered","Registered: Transport, Docks & Utilities"),5:("Unregistered","Unregistered Jobs"),6:("Illegal","Illegal Jobs")}
# Macca for the Yantra by Job Status (p.110): listed 50, State 0, Registered / Unregistered 10, Illegal 35.
PRICE={"State":0,"Registered":10,"Unregistered":10,"Illegal":35}
# Words the page layout joins or splits.
FIX={"Sidhiiron":"Sidhi-iron","dryshod":"dry-shod","SealHornet":"Seal-Hornet","OwlMoth":"Owl-Moth","fearsweat":"fear-sweat","Spit in the Face of God":"Spit In The Face Of God","Thews and Sinews":"Thews And Sinews","use thing alongside":"use this alongside"}
SMALL={"and","of","the","in"}
MERIDIAN_KEYS={"Crown":"crown","Heart":"heart","Spine":"spine","Liver":"liver","Throat":"throat","Solar Plexus":"solar","Arm":"arm","Hand":"hand","Navel":"navel","Root":"root","Leg":"leg","Feet":"feet"}
def title(name):
    words=name.lower().split()
    return " ".join("-".join(part.capitalize() for part in w.split("-")) if (i==0 or w not in SMALL) else w for i,w in enumerate(words))

pages=subprocess.run(["pdftotext","-f",str(FIRST),"-l",str(LAST),PDF,"-"],capture_output=True,text=True,check=True).stdout.split("\f")
head=re.compile(r"^([1-6]) ([1-6]) ✦ ([A-Z][A-Z \-]+)$")
stop=re.compile(r"^(\d{3}|STATE JOBS|ILLEGAL JOBS|UNREGISTERED JOBS|REGISTERED: .*|& RETAIL|FACTORY & EXTRACTION|DOCKS & UTILITIES)$")
jobs=[]
for offset,page in enumerate(pages[:LAST-FIRST+1]):
    current=None
    for line in page.splitlines():
        line=line.strip()
        if not line: continue
        match=head.match(line)
        if match:
            current={"code":match.group(1)+match.group(2),"name":title(match.group(3)),"page":FIRST+offset,"lines":[]}; jobs.append(current); continue
        if stop.match(line): current=None; continue
        if current is not None: current["lines"].append(line)

rows=[]
for job in jobs:
    text=" ".join(job["lines"])
    for wrong,right in FIX.items(): text=text.replace(wrong,right)
    # The revised 2.2 book (2026-12-01) prints the Yantra's Meridian before its name: "Barang: Iron-Badge Beetle Liver: Shadow Shackle (✹)".
    named=re.match(r"Wage (\d+)♄ per day(?: \+ ([A-Za-z\-]+))? \| OJT (.+?) \+✦ ?\| Barang: (.+?) (Crown|Heart|Spine|Liver|Throat|Solar Plexus|Arm|Hand|Navel|Root|Leg|Feet): (.+?) \(([✹❂]+)\) (.+)$",text)
    match=named or re.match(r"Wage (\d+)♄ per day(?: \+ ([A-Za-z\-]+))? \| OJT (.+?) \+✦ ?\| Barang: (.+?) ([A-Z][A-Za-z'\-]+(?: [A-Z][A-Za-z'\-]+)*) \(([✹❂]+)\) (.+)$",text)
    assert match,(job["name"],text[:160])
    if named: wage,extra,ojt,barang,meridian,yantra,cost,effect=named.groups()
    else: (wage,extra,ojt,barang,yantra,cost,effect),meridian=match.groups(),""
    # "Barang: Iron-Badge Beetle Shadow Shackle (✹)": the Barang is the insect name, the Yantra the words before the glyph.
    words=(barang+" "+yantra).split(); best=len(barang.split()) if named else None
    for cut in ([] if named else range(1,len(words))):
        left=words[:cut]
        if re.search(r"(Beetle|Silverfish|Tick|Mite|Wasp|Cricket|Ant|Roach|Hornet|Worm|Flea|Cicada|Termite|Moth|Louse|Mantis|Drake|Leech|Strider|Fly|Maggot)$",left[-1]): best=cut
    assert best,(job["name"],words)
    status,group=GROUPS[int(job["code"][0])]
    rows.append({"code":job["code"],"name":job["name"],"status":status,"group":group,"wage":int(wage),"extra":extra or "","ojt":ojt,"barang":" ".join(words[:best]),
                 "yantra":" ".join(words[best:]),"cost":cost,"effect":effect.strip(),"page":job["page"],"meridian":meridian})
rows.sort(key=lambda row:row["code"])
assert [row["code"] for row in rows]==[f"{a}{b}" for a in range(1,7) for b in range(1,7)],[row["code"] for row in rows]

ICON="systems/10kswordsfoundry/assets/icons/"
# --- Yantras -> sects-21
sects=json.load(open(os.path.join(ROOT,"data/sects-21.json")))
basic_folders={f["_id"] for f in sects["folders"] if f.get("flags",{}).get("10kswordsfoundry",{}).get("basic22")}
sects["folders"]=[f for f in sects["folders"] if f["_id"] not in basic_folders]
sects["items"]=[i for i in sects["items"] if not i["flags"]["10kswordsfoundry"]["sect21"].get("basic")]
top=hid("basic22","folder","Basic Jobs")
mark={"10kswordsfoundry":{"basic22":True}}
sects["folders"].append({"_id":top,"name":"Basic Jobs","folder":None,"type":"Item","sorting":"m","sort":max(f["sort"] for f in sects["folders"] if f["folder"] is None)+100000,"color":None,"flags":mark})
group_ids={}
for index,(status,group) in enumerate(GROUPS.values()):
    group_ids[group]=hid("basic22","folder",group)
    sects["folders"].append({"_id":group_ids[group],"name":group,"folder":top,"type":"Item","sorting":"m","sort":index*100000,"color":None,"flags":mark})
for index,row in enumerate(rows):
    burn=row["cost"].count("✹"); install=row["cost"].count("❂"); price=PRICE[row["status"]]
    description=(f"<p><strong>Basic Job:</strong> {esc(row['name'])} (d66 {row['code'][0]}–{row['code'][1]}) · {row['status']} · Barang: {esc(row['barang'])}</p>"
        f"<p><strong>License:</strong> 5 XP while the {esc(row['name'])} Barang is ingested. The Yantra itself is listed at 50♄: {price}♄ for a {row['status']} Job (0♄ State, 10♄ Registered or Unregistered, 35♄ Illegal). {('It slots into the ' + row['meridian'] + ' Meridian.') if row['meridian'] else 'It occupies 1 opened Meridian of your choice.'}</p>"
        f"<p><strong>Needs:</strong> {row['cost']}</p><p>{esc(row['effect'])}</p>")
    row["yantraId"]=hid("basic22","yantra",row["name"])
    sects["items"].append({"_id":row["yantraId"],"name":row["yantra"],"type":"technique","img":ICON+"technique.svg","folder":group_ids[row["group"]],"sort":index*100000,"effects":[],
        "flags":{"10kswordsfoundry":{**({"meridian22":MERIDIAN_KEYS[row["meridian"]]} if row["meridian"] else {}),"sect21":{"sourcePage":row["page"],"cultivation":"","stars":0,"needs":row["cost"],"weaponRequirement":"","license":"","rules":"2.2","basic":True,
            "job":row["name"],"code":row["code"],"status":row["status"],"price":50,"statusPrice":price,"timing":"","samadhi":""}}},
        "system":{"description":description,"source":f"Rules 2.2, p.{row['page']}","tags":f"Basic Job, {row['name']}, {row['status']}, Technick","sect":row["name"],"rank":"","sidhi":0,"apCost":0,
            "burnArdor":burn,"installArdor":install,"equipped":False}})
json.dump(sects,open(os.path.join(ROOT,"data/sects-21.json"),"w"),ensure_ascii=False,indent=1)

# --- Barang -> barang-21
barang=json.load(open(os.path.join(ROOT,"data/barang-21.json")))
barang["items"]=[i for i in barang["items"] if not i["flags"]["10kswordsfoundry"]["barang21"].get("basic22")]
barang["folders"]=[f for f in barang["folders"] if not f.get("flags",{}).get("10kswordsfoundry",{}).get("basic22")]
for f in barang["folders"]:
    if f["name"]=="Sect Barang": f["name"]="Advanced Job Barang"
bfold=hid("basic22","folder","Basic Job Barang")
barang["folders"].append({"_id":bfold,"name":"Basic Job Barang","folder":None,"type":"Item","sorting":"m","sort":100000,"color":None,"flags":mark})
for index,row in enumerate(rows):
    row["barangId"]=hid("basic22","barang",row["name"])
    wage=f"{row['wage']}♄ per day"+(f" + {row['extra']}" if row["extra"] else "")
    description=(f"<p><strong>Basic Job:</strong> {esc(row['name'])} (d66 {row['code'][0]}–{row['code'][1]}) · {row['status']} · {row['group']}</p>"
        f"<p><strong>Wage:</strong> {wage} · <strong>On-the-Job Training:</strong> {esc(row['ojt'])} +✦ · <strong>Yantra:</strong> {esc(row['yantra'])} ({row['cost']}{', ' + row['meridian'] + ' Meridian' if row['meridian'] else ''})</p>"
        "<p>Ingesting a Basic Job's Barang grants +1✦ OJT in its listed Cultivation (capped at ✦✦✦) and access to its 1 Supernatural Yantra. Internalizing a Basic Yantra occupies 1 Opened Meridian "
        "and costs 5 XP + 50♄ (0♄ State; 10♄ Registered/Unregistered; 35♄ Illegal). During Cultivator Discovery the starting Basic Job's Yantra is free (2.2 p.110).</p>")
    barang["items"].append({"_id":row["barangId"],"name":row["barang"],"type":"barang","img":ICON+"barang.svg","folder":bfold,"sort":index*100000,"effects":[],
        "system":{"description":description,"source":f"Rules 2.2, p.{row['page']}","tags":f"2.2, Barang, Basic Job, {row['name']}","sect":row["name"],"cultivation":row["ojt"],"weapons":"","ingested":False},
        "flags":{"10kswordsfoundry":{"barang21":{"sect":row["name"],"sourcePage":row["page"],"basic22":True,"code":row["code"],"status":row["status"]}}}})
json.dump(barang,open(os.path.join(ROOT,"data/barang-21.json"),"w"),ensure_ascii=False,indent=1)

# --- scripts/basic-jobs22.mjs
table={row["name"]:{"code":row["code"],"status":row["status"],"group":row["group"],"wage":row["wage"],"extra":row["extra"],"ojt":row["ojt"],"barang":row["barang"],"barangId":row["barangId"],
    "yantra":row["yantra"],"yantraId":row["yantraId"],"cost":row["cost"],"page":row["page"],"meridian":MERIDIAN_KEYS.get(row["meridian"],"")} for row in rows}
open(os.path.join(ROOT,"scripts/basic-jobs22.mjs"),"w").write("// Generated by tools/jobs22/basic22.py from the Rules 2.2 rulebook, pp.110-114. Do not edit by hand.\n"
    "export const BASIC_JOBS_22 = "+json.dumps(table,ensure_ascii=False,indent=1)+";\n")
for row in rows: print(row["code"],row["name"],"|",row["status"],"|",row["wage"],row["extra"],"|",row["ojt"],"|",row["barang"],"|",row["yantra"],row["cost"],"|",row["effect"][:50])
