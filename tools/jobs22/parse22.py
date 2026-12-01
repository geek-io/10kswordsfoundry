# Parse the Advanced Jobs chapter of the 2.2 rulebook (pp.116-195) into raw entries: License Boards and Yantra / Gear cards.
# Usage: python3 parse22.py <2.2 pdf> <out.json>   (needs pdfplumber)
# The twenty Jobs use twenty different typefaces, so nothing here keys on fonts except size: cards are found from their header
# line ("Technick · Cultivation ✦ · Timing · Meridian · cost") and titles are matched against the License Board's tile names.
import pdfplumber,sys,re,json,difflib,subprocess
PDF,OUT=sys.argv[1],sys.argv[2]
JOBS=[(116,"Asuri"),(120,"Aswang"),(124,"Bidadari"),(128,"Dracontine"),(132,"Eskatonian"),(136,"Fangshi"),(140,"Houyi"),(144,"Immanent"),(148,"Jyotisha"),(152,"Katalonan"),
      (156,"Luciferian"),(160,"Mendicant"),(164,"Metomian"),(168,"Nezha"),(172,"Sapphire Star"),(176,"Sword Dialectician"),(180,"Techgnostic"),(184,"Ultramystic"),(188,"Wukong"),(192,"Zhongkui")]
KIND=r"(Technick|Magick|Gear)"
GLYPH=re.compile(r"^[✦❂✹♄★·\[\]/]+$")
def norm(s): return re.sub(r"[^a-z0-9]+"," ",s.lower().replace("’","'").replace("'","")).strip()
def words_of(page):
    ws=page.extract_words(extra_attrs=["fontname","size"],x_tolerance=1.5,y_tolerance=2)
    for w in ws: w["mid"]=(w["top"]+w["bottom"])/2; w["font"]=w["fontname"].split("+")[-1]
    ws=[w for w in ws if 0<=w["x0"]<=page.width and 0<=w["mid"]<=page.height]
    # decorative watermark text: one typeface repeating a phrase over and over
    groups={}
    for w in ws: groups.setdefault((w["font"],round(w["size"],1)),[]).append(w["text"])
    def repeats(v):
        if len(v)<24 or sum(1 for t in v if re.search(r'[A-Za-z]{3}',t))/len(v)<0.6: return False
        grams=[tuple(v[i:i+3]) for i in range(len(v)-2)]; import collections
        c=collections.Counter(grams); rep=sum(n for n in c.values() if n>=3)
        return rep/len(grams)>0.5
    deco={k for k,v in groups.items() if repeats(v) and not any(re.fullmatch(r'(technick|magick|gear|samadhi)',t,re.I) for t in v)}
    for w in ws: w["key"]=(w["font"],round(w["size"],1))
    return ws,deco
def rows_of(ws,tol=3.2):
    ws=sorted(ws,key=lambda w:w["mid"]); rows=[]
    for w in ws:
        if rows and abs(w["mid"]-rows[-1]["mid"])<=tol: rows[-1]["ws"].append(w)
        else: rows.append({"mid":w["mid"],"ws":[w]})
    out=[]
    for r in rows:
        r["ws"].sort(key=lambda w:w["x0"])
        body=[w for w in r["ws"] if not GLYPH.match(w["text"])] or r["ws"]
        main=max(body,key=lambda w:len(w["text"]))
        out.append({"y":round(r["mid"],1),"x":round(min(w["x0"] for w in r["ws"]),1),"size":round(main["size"],1),"font":main["font"],"text":" ".join(w["text"] for w in r["ws"])})
    return out
def parse_board(page,ws):
    head=[w for w in ws if re.fullmatch(r"board",w["text"],re.I) and w["size"]>=14]
    if not head: return None,0
    small=[w for w in ws if w["size"]<=8.6 and w["mid"]>head[0]["mid"]+8 and not w["deco"]]
    # the board ends at the first big gap or the first line larger than the tile text
    marks=sorted([w for w in ws if re.fullmatch(r"[123]",w["text"]) and w["x0"]<45 and w["mid"]<200],key=lambda w:w["mid"])
    big=sorted([w["mid"] for w in ws if w["size"]>=9.5 and w["mid"]>head[0]["mid"]+40 and not re.fullmatch(r"[ABC123]",w["text"])])
    bottom=big[0]-4 if big else 200
    tiles_ws=[w for w in small if w["mid"]<bottom and not re.fullmatch(r"[ABC]",w["text"])]
    if len(marks)>=3:
        ys=[m["mid"] for m in marks[:3]]; cuts=[(ys[0]+ys[1])/2,(ys[1]+ys[2])/2]
    else:
        allr=rows_of(tiles_ws); top,bot=allr[0]["y"],allr[-1]["y"]; cuts=[top+(bot-top)/3,top+2*(bot-top)/3]
    W=page.width; xc=[W*0.37,W*0.68]
    grid={}
    for w in tiles_ws:
        if re.fullmatch(r"[123]",w["text"]) and w["x0"]<45: continue
        r=0 if w["mid"]<cuts[0] else 1 if w["mid"]<cuts[1] else 2
        cx=(w["x0"]+w["x1"])/2; c=0 if cx<xc[0] else 1 if cx<xc[1] else 2
        grid.setdefault((r,c),[]).append(w)
    tiles=[]
    for (r,c),cell in sorted(grid.items()):
        flat=" ".join(row["text"] for row in rows_of(cell))
        flat=re.sub(r"\s+"," ",flat)
        m=re.search(KIND+r" ?·",flat)
        name=flat[:m.start()] if m else flat; spec=flat[m.start():] if m else ""
        start="★" in flat; name=name.replace("★","").strip(); name=re.sub(r"^[ABC][123]\.\s*","",name).strip()
        stars=len(re.findall("✦",spec)); price=re.search(r"([\d,]+) ?♄|♄ ?([\d,]+)",spec)
        tiles.append({"pos":"ABC"[c]+str(r+1),"name":name,"kind":(m.group(1) if m else ""),"stars":stars,"price":int((price.group(1) or price.group(2)).replace(",","")) if price else None,
                      "open":"(Open)" in spec or "[Open]" in spec,"start":start,"spec":spec})
    return tiles,bottom
import subprocess,html,collections
def poppler_lines(pn,width):
    xml=subprocess.run(["pdftotext","-bbox-layout","-f",str(pn),"-l",str(pn),PDF,"-"],capture_output=True,text=True).stdout
    out=[]
    for bi,b in enumerate(re.finditer(r'<block [^>]*>(.*?)</block>',xml,re.S)):
        for l in re.finditer(r'<line xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</line>',b.group(1),re.S):
            x0,y0,x1,y1=map(float,l.groups()[:4])
            text=html.unescape(" ".join(re.findall(r'<word[^>]*>(.*?)</word>',l.group(5)))).replace("\ufffd","·")
            text=re.sub(r"\[ (\w)",r"[\1",text); text=re.sub(r"(\w) \]",r"\1]",text)
            if text.strip(): out.append({"x":round(x0,1),"y":round(y0,1),"x1":round(x1,1),"h":round(y1-y0,1),"text":text.strip(),"block":bi})
    # decorative watermark lines: huge type, or a phrase repeated across the page
    c=collections.Counter(re.sub(r"\W+","",l["text"]).upper()[:26] for l in out if len(l["text"])>30)
    keep=[]
    for l in out:
        key=re.sub(r"\W+","",l["text"]).upper()[:26]; ws=l["text"].split()
        if re.match(r"^(Technick|Magick|Gear)\s*·",l["text"],re.I): keep.append(l); continue
        grams=collections.Counter(tuple(ws[i:i+3]) for i in range(len(ws)-2))
        if l["h"]>=36 or (len(l["text"])>30 and c[key]>=3) or (grams and max(grams.values())>=2 and len(ws)>=8): continue
        keep.append(l)
    return keep
HEAD=re.compile(r"^"+KIND+r"\s*·",re.I)
jobs=[]
with pdfplumber.open(PDF) as pdf:
    for ji,(first,name) in enumerate(JOBS):
        last=JOBS[ji+1][0]-1 if ji+1<len(JOBS) else 195
        job={"job":name,"pages":[first,last],"tiles":[],"entries":[],"intro":subprocess.run(["pdftotext","-f",str(first),"-l",str(first),PDF,"-"],capture_output=True,text=True).stdout}
        cols=[]; pw={}; jobdeco=set()
        for pn in range(first+1,last+1):
            pw[pn],d=words_of(pdf.pages[pn-1]); jobdeco|=d
        for pn in range(first+1,last+1):
            page=pdf.pages[pn-1]; ws=pw[pn]; bottom=0
            for w in ws: w["deco"]=w["key"] in jobdeco or w["size"]>=30
            tiles,b=parse_board(page,ws)
            if tiles is not None: job["tiles"]=tiles; job["boardPage"]=pn; bottom=b
            mid=page.width/2
            for col in (0,1):
                cw=[w for w in ws if (w["x0"]<mid-8)==(col==0) and w["mid"]>bottom-2 and w["mid"]<page.height-30 and not w["deco"]]
                rows=[{"x":r["x"],"y":r["y"],"h":r["size"],"font":r["font"],"text":r["text"].replace("\ufffd","·")} for r in rows_of(cw)]
                cols.append((pn,col,rows))
        if name=="Nezha" and not job["tiles"]:
            job["boardPage"]=169; job["boardRead"]="by eye from the page image"
            job["tiles"]=[{"pos":p,"name":n,"kind":k,"stars":st,"price":pr,"open":o,"start":sta,"spec":f"{k} · {'✦'*st} · {pr:,} ♄ · {m}{' (Open)' if o else ''}"} for p,n,k,st,pr,m,o,sta in [
                ("A1","Hell Ripped with Exit Wounds","Technick",4,5000,"Hand",False,False),("B1","Beelzebub Fire","Technick",2,500,"Liver",True,False),("C1","Lotus Reincarnation","Technick",5,10000,"Root",False,False),
                ("A2","Gun Devil Witch Dance","Technick",2,500,"Spine",True,False),("B2","Devil Coin","Technick",1,150,"Crown",True,True),("C2","Crimson Petal Conflagration","Technick",2,500,"Arm",False,False),
                ("A3","San Tou Liu Bi","Gear",3,2000,"0 Meridians",False,False),("B3","Feng Huo Lun","Gear",4,5000,"0 Meridians",False,False),("C3","Huo Jian Qiang","Gear",5,10000,"0 Meridians",False,False)]]
        names=[t["name"] for t in job["tiles"]]
        def title_match(text):
            n=norm(text)
            if not n or len(n)<4: return None
            best=None
            for t in names:
                tn=norm(t); r=difflib.SequenceMatcher(None,n,tn).ratio()
                if tn and (n==tn or r>=0.8 or (len(n)>=8 and (n in tn or tn in n) and r>=0.55)):
                    if not best or r>best[1]: best=(t,r)
            return best[0] if best else None
        for pn,col,rows in cols:
            heads=[i for i,r in enumerate(rows) if HEAD.match(r["text"].lstrip("✦❂✹ "))]
            starts=[]
            for hi,h in enumerate(heads):
                lo=heads[hi-1]+1 if hi else 0; t=None; span=1
                for k in range(h-1,lo-1,-1):
                    hit=False
                    for n in (3,2,1):
                        if k-n+1<lo: continue
                        seg=rows[k-n+1:k+1]
                        if n>1 and any(seg[i+1]["y"]-seg[i]["y"]>30 or abs(seg[i+1]["h"]-seg[i]["h"])>0.6 for i in range(n-1)): continue
                        if title_match(" ".join(r["text"] for r in seg)): t=k-n+1; span=n; hit=True; break
                    if hit: break
                if t is None:
                    big=[k for k in range(lo,h) if rows[k]["h"]>=9.5 and rows[k]["text"].strip().upper()!="SAMADHI"]
                    if big:
                        t=big[-1]
                        while t-1>=lo and (t-1) in big and rows[t]["y"]-rows[t-1]["y"]<30: t-=1
                        span=len([k for k in big if k>=t])
                starts.append((t,span))
            for hi,h in enumerate(heads):
                t,span=starts[hi]
                nxt=starts[hi+1][0] if hi+1<len(heads) else None
                end=nxt if nxt is not None else (heads[hi+1] if hi+1<len(heads) else len(rows))
                title=" ".join(rows[k]["text"] for k in range(t,t+span)) if t is not None else ""
                fl=rows[(t+span if t is not None else (heads[hi-1]+1 if hi else 0)):h]
                job["entries"].append({"title":title,"page":pn,"col":col,"flavor":fl,"body":rows[h:end]})
        jobs.append(job)
json.dump(jobs,open(OUT,"w"),ensure_ascii=False,indent=1)
for j in jobs:
    print(j["job"],"tiles",len(j["tiles"]),"entries",len(j["entries"]))
    tn=[norm(t["name"]) for t in j["tiles"]]
    for e in j["entries"]:
        m=difflib.get_close_matches(norm(e["title"]),tn,1,0.5)
        if not m: print("   ?? title:",repr(e["title"]),"p",e["page"])
    for t in j["tiles"]:
        if not difflib.get_close_matches(norm(t["name"]),[norm(e["title"]) for e in j["entries"]],1,0.5): print("   -- tile without card:",t["pos"],t["name"],"|",t["spec"][:50])
