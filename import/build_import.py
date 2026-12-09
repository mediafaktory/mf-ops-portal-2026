import csv, io, re, json, hashlib, datetime, collections
U="/mnt/user-data/uploads/"
def tabs(fn):
    raw=open(U+fn,encoding="utf-8").read()
    if not raw.startswith("## Sheet name"): return {"_": raw}
    parts=re.split(r'^## Sheet name: (.*)$', raw, flags=re.M)
    return {parts[i].strip(): parts[i+1] for i in range(1,len(parts),2)}
def rows(txt): return list(csv.reader(io.StringIO(txt.lstrip("\n"))))
def hid(*a): return hashlib.sha1("|".join(map(str,a)).encode()).hexdigest()[:12]
T0=int(datetime.datetime(2026,12,8,12,0).timestamp()*1000)
warn=[]
def clean(s): return re.sub(r"[‪‬‎‏]", "", str(s or "")).strip()
def date(s, ctx=""):
    s=clean(s).replace(" ","").replace("//","/")
    if not s: return ""
    m=re.match(r"^(\d{1,2})/(\d{1,2})/?(\d{2,5})$", s) or re.match(r"^(\d{1,2})/(\d{2})(\d{4})$", s)
    if not m: warn.append(f"date? {s!r} {ctx}"); return ""
    d,mo,y=int(m.group(1)),int(m.group(2)),m.group(3)
    if len(y)==2: y="20"+y
    y=int(y)
    if y in (20226,206,2206): y=2026
    if y==2027 or y==27: y=2026
    if y==2025 and mo in (11,12) and ctx.startswith("song"): pass
    if y<2020 or y>2026: warn.append(f"year fixed {s!r}->2026 {ctx}"); y=2026
    try: return datetime.date(y,mo,d).isoformat()
    except Exception:
        try: return datetime.date(y,d,mo).isoformat()   # day and month swapped
        except Exception: warn.append(f"bad date {s!r} {ctx} (used the previous row's date)"); return ""
def dur(s):
    s=clean(s).lower()
    if not s or s in ("-",): return 0
    m=re.match(r"^(\d+)\s*min\s*(\d+)\s*sec", s)
    if m: return int(m.group(1))*60+int(m.group(2))
    m=re.match(r"^(\d+)\s*sec", s)
    if m: return int(m.group(1))
    m=re.match(r"^(\d+)\s*minutes?", s)
    if m: return int(m.group(1))*60
    p=[x for x in re.split(r"[:.]", s) if x!=""]
    try: p=[int(x) for x in p]
    except: return 0
    if len(p)==3: return p[0]*3600+p[1]*60+p[2]
    if len(p)==2: return p[0]*60+p[1]          # mm:ss (output audio)
    return 0
def hm(s):
    s=clean(s)
    p=[x for x in re.split(r"[:.]", s) if x!=""]
    try: p=[int(x) for x in p]
    except: return 0
    if len(p)>=2: return p[0]*3600+p[1]*60+(p[2] if len(p)>2 else 0)
    return 0
def amount(s):
    s=clean(s).replace("₹","").replace(",","")
    if not s or s.upper()=="NIL": return 0
    try: return round(float(s))
    except: return 0
TITLE=lambda s: " ".join(w.capitalize() for w in clean(s).split())
ARTIST={"sachna":"Sachna","sreekala":"Sreekala","sreekala santhosh":"Sreekala","ardra":"Ardra","noha":"Noha","rishi":"Rishi","sudhin":"Sudhin","sreejith":"Sreejith"}
def artist(s):
    k=clean(s).lower()
    return ARTIST.get(k, TITLE(s))
BOOK={"hissecretobsession":"His Secret Obsession","mydeadlysecretlove":"My Deadly Secret Love","deadlysecretlove":"My Deadly Secret Love","prathilipideadlysecretlove":"My Deadly Secret Love",
 "enteravanan":"Ente Ravanan","enteraavanan":"Ente Ravanan","neevaruvolam":"Nee Varuvolam","kalchilamboli":"Kalchilamboli","marichavaludethirichuvaravu":"Marichavalude Thirichuvaravu",
 "pranayavasantham":"Pranayavasantham","akaleyanekilum":"Akaleyanekilum","mazhthullikal":"Mazhathullikal","mazhathullikal":"Mazhathullikal","madhuram":"Madhuram","nizhalpole":"Nizhal Pole",
 "pranayathinapuram":"Pranayathinapuram","kashinathan":"Kashinathan","mounamegham":"Mounamegham","kanalazhi":"Kanalazhi"}
def book(s):
    k=re.sub(r"[^a-z]","",re.sub(r"\(.*?\)","",clean(s).lower()))
    if k in BOOK: return BOOK[k]
    warn.append(f"book? {s!r}"); return TITLE(s)

out={"kind":"mf-studio-import","version":1,"source":"Song Enquiry Details (Aparna), Daily Log 2026, Artist Recording Log 2026, PRATILIPI AUDIOBOOK DURATION 2026","stEnquiries":[],"stSessions":[],"stProjects":[],"stWorkLogs":[],"stArtistPayouts":[]}

# ---------- 1. Song enquiries (Aparna)
SERVICE=[("ai","AI song"),("cover","Cover song"),("karok","Karaoke / mixing"),("announc","Announcement / voice-over"),("voice over","Announcement / voice-over"),("voice recording","Song recording"),("spotify","Upload to Spotify / YouTube"),("upload","Upload to Spotify / YouTube"),
 ("only lyrics","Original song – lyrics only"),("only  lyrics","Original song – lyrics only"),("they have lyrics","Original song – lyrics & tune ready"),("only tune","Original song – tune only"),("they have tune","Original song – tune only"),("produce","Original song – full production"),("orginal","Original song – lyrics & tune ready"),("original","Original song – lyrics & tune ready"),("origianal","Original song – lyrics & tune ready"),("recording","Song recording")]
def service(c):
    l=c.lower()
    if "lyrics" in l and ("tune" in l) and "only" not in l: return "Original song – lyrics & tune ready"
    for k,v in SERVICE:
        if k in l: return v
    return "Other" if c else ""
OUT=[("assigned","elsewhere","Gave the work to someone else","Lost"),("not intrest","not_interested","Not interested","Lost"),("budget","budget","Budget too high","Lost"),
 ("convert","converted","Converted – work confirmed","Confirmed"),("meet","meeting","Meeting / studio visit fixed","Follow-Up"),("come to the studio","meeting","Meeting / studio visit fixed","Follow-Up"),
 ("details shared","details","Details / rates shared","Follow-Up"),("contact us","will_call","Spoke – they will contact us","Follow-Up"),("swich off","switched_off","Switched off / not reachable","Follow-Up"),
 ("not reach","switched_off","Switched off / not reachable","Follow-Up"),("not rach","switched_off","Switched off / not reachable","Follow-Up"),("not incomming","switched_off","Switched off / not reachable","Follow-Up"),
 ("not attend","no_answer","Not attended","Follow-Up"),("busy","busy","Busy – call later","Follow-Up"),("bsy","busy","Busy – call later","Follow-Up"),("call later","busy","Busy – call later","Follow-Up")]
r=rows(tabs("33808506-Song_Enquiry_Details_Aparna")["_"])
last_date=""; sales=False; seen=collections.Counter()
for n,row in enumerate(r[1:], start=2):
    row=[clean(x) for x in row]+[""]*8
    if not any(row[:8]): sales=True; continue
    if n==218-1+1 and False: pass
    d=date(row[0],f"song r{n}") or last_date
    if row[0]: last_date=d
    name,phone,loc,comment,status,cur,pay=row[1],re.sub(r"\D","",row[2]),row[3],row[4],row[5].lower(),row[6],row[7]
    if not name and not phone: continue
    if sales:
        # AI song orders: amount, who collected it, when it reached the company account
        txt=f"{cur} {pay}".lower()
        nums=[int(x) for x in re.findall(r"\d{3,5}", cur.replace(",",""))]
        amt=sum(nums) if "+" in cur else (nums[0] if nums else 0)
        rb="Sreejith" if "sreejith" in txt else ("Company account" if "media" in txt and "faktor" in txt else ("Company account" if amt else ""))
        dep=""
        m=re.search(r"(\d{1,2}/\d{1,2}/\d{4})", pay)
        if m: dep=date(m.group(1),"deposit")
        if rb=="Sreejith" and "transfer" in pay.lower() and not dep: dep=d
        if rb=="Sreejith" and pay.lower().strip() in ("closed",) and not dep: dep=""  # closed but no transfer date recorded
        pend = "pending" in txt and not amt
        sid="imp_ses_"+hid("ai",d,phone,cur,n)
        out["stSessions"].append({"id":sid,"dateIso":d,"work":"AI song" if "ai" in comment.lower() else (TITLE(comment) or "Other"),"job":comment,"client":TITLE(name),"phone":phone,"artists":"","engineers":"Sreejith" if "sreejith" in txt else "",
          "start":"","end":"","durSec":0,"amount":amt,"mode":"UPI","payStatus":"Pending" if (pend or "pending" in pay.lower()) else ("Paid" if amt else "Pending"),"paidAmount":0,
          "receivedBy":rb or "Company account","depositedOn":dep if rb=="Sreejith" else "","artistPay":0,"artistPayTo":"","comments":" · ".join(x for x in [cur, pay] if x),
          "createdBy":"Aparna","createdAt":T0,"updatedAt":T0,"source":"Song Enquiry Details"})
        continue
    lowall=(cur+" "+comment+" "+status).lower()
    o=None
    for k,oid,label,st in OUT:
        if k in lowall: o=(oid,label,st); break
    if status.startswith("clos"): st="Closed"
    elif o: st=o[2]
    elif "fol" in status: st="Follow-Up"
    else: st="New"
    if o and o[2] in ("Confirmed","Lost"): st=o[2]
    eid="imp_enq_"+hid(d,phone,name,comment)
    seen[eid]+=1
    if seen[eid]>1: continue
    e={"id":eid,"dateIso":d or "2026-10-01","client":TITLE(name) if name else "","company":"","phone":phone,"city":TITLE(loc),"email":"","workType":"music","source":"Phone call","budget":"",
       "status":st,"nextFollowUp":"","owner":"Aparna","notes":" · ".join(x for x in [comment, cur, ("Payment: "+pay) if pay else ""] if x),
       "details":{"service":service(comment),"songs":"","genre":"","artists":"","reference":""},"createdBy":"Aparna","updatedAt":T0,"source":"Song Enquiry Details"}
    if o: e["lastCall"]=o[1]; e["calls"]=[{"at":T0,"by":"Aparna","outcome":o[0],"label":o[1],"note":cur if cur.lower()!=o[1].lower() else ""}]
    out["stEnquiries"].append(e)

# ---------- 2. Daily Log
dl=tabs("ebd5d5c4-Daily_Log-_2026")
seen_sess=set()
for tab,txt in dl.items():
    if tab=="Stats": continue
    R=rows(txt)
    hdr=None; last_d=""; last_job=None
    for row in R:
        row=[clean(x) for x in row]
        if row and row[0]=="DATE" and "Client name" in row: hdr=row; continue
        if not hdr: continue
        if len(row)<3 and not (row and re.match(r"\d{1,2}/\d{1,2}/", row[0] if row else "")): continue
        g=lambda h: row[hdr.index(h)] if h in hdr and hdr.index(h)<len(row) else ""
        dstr=row[0]
        if dstr in ("February",): continue
        d=date(dstr,f"daily {tab}") if dstr else last_d
        if dstr and d: last_d=d
        particulars,client,contact=g("Particulars"),g("Client name"),g("Contact")
        folder=g("Folder Name") if "Folder Name" in hdr else ""
        artist_,eng,st_,en_=g("Artist"),g("Engineer/Editor"),g("START"),g("END")
        ttl,amt,mode,pst,com,apay=g("TTL HOURS (hhmmss)"),g("AMOUNT"),g("Mode of Pay"),g("PAYMENT STATUS"),g("Comments"),g("Artist Payment")
        if not (particulars or client or folder or amt or ttl): continue
        if not (particulars or client or folder) and not (amt or ttl):
            continue
        if not (particulars or client or folder):
            if not last_job: continue
            folder,particulars,client,contact,artist_=last_job["job"],last_job["particulars"],last_job["client"],last_job["phone"],last_job["artists"]
            eng=eng or last_job["engineers"]
        else:
            last_job={"job":folder,"particulars":particulars,"client":client,"phone":contact,"artists":artist_,"engineers":eng}
        key=(d,folder.lower(),particulars.lower(),client.lower(),st_,amt)
        if key in seen_sess: continue
        seen_sess.add(key)
        # work type from particulars
        pl=(particulars+" "+folder).lower()
        wt=next((w for k,w in [("ai","AI song"),("cover","Cover song"),("dub","Dubbing"),("voice","Voice-over"),("vo","Voice-over"),("announc","Announcement"),("drama","Drama recording"),("karok","Karaoke recording"),("karaoke","Karaoke recording"),("song edit","Song edit"),("audio edit","Audio edit"),("edit","Audio edit"),("mix","Mixing"),("sound design","Sound design"),("original","Original song"),("song","Song recording"),("record","Song recording")] if re.search(r"\b"+re.escape(k), pl)), "Other")
        a=amount(amt)
        status=("Paid" if pst.lower()=="paid" else ("Pending" if pst.lower()=="pending" else ("No charge" if amt.upper()=="NIL" or (amt.strip()=="0") else ("Pending" if a else ""))))
        modev=mode if mode in ("UPI","Cash") else ("UPI" if mode.lower()=="gpay" else mode)
        rb="Company account"
        if "ashwin" in com.lower() and ("personal" in com.lower() or "account" in com.lower() or "paid to" in com.lower()): rb="Ashwin"
        sid="imp_ses_"+hid(*key)
        out["stSessions"].append({"id":sid,"dateIso":d,"work":wt,"job":TITLE(folder) if folder else TITLE(particulars),"client":TITLE(client),"phone":re.sub(r"[^\d+ ]","",contact).strip(),
          "artists":TITLE(artist_) if artist_ not in ("-",) else "","engineers":TITLE(eng.replace("&",", ").replace("/",", ")) if eng else "","start":st_,"end":en_,"durSec":hm(ttl),
          "amount":a,"mode":modev or "","payStatus":status,"paidAmount":0,"receivedBy":rb,"depositedOn":"","artistPay":amount(apay),"artistPayTo":"",
          "comments":" · ".join(x for x in [particulars if folder else "", com] if x),"createdBy":"Daily Log","createdAt":T0,"updatedAt":T0,"source":"Daily Log 2026 · "+tab})

# ---------- 3. Pratilipi monthly sheet → audiobooks, monthly totals, payouts
MON={"JANUVARY":1,"JANUARY":1,"FEBRUARY":2,"MARCH":3,"APRIL":4,"MAY":5,"JUNE":6,"JULY":7,"AUGUST":8,"SEPTEMBER":9,"OCTOBER":10,"NOVEMBER":11,"DECEMBER":12}
pr=tabs("587e08ce-PRATILIPI_AUDIOBOOK_DURATION_2026")
books={}; covered=set(); paid_by=collections.defaultdict(int); pending_months=set()
def proj(title):
    if title not in books:
        books[title]={"id":"imp_book_"+hid(title),"code":"","client":"Pratilipi FM","phone":"","company":"Pratilipi FM","workType":"audio_series","title":title,"stage":"In production","engineer":"","qcBy":"",
          "startDate":"","dueDate":"","value":0,"revisions":0,"units":[],"notes":"Imported from the PRATILIPI AUDIOBOOK DURATION sheet","payBasis":"recording","artistRate":500,"createdBy":"Import","updatedAt":T0,"_months":set()}
    return books[title]
for tab,txt in pr.items():
    mo=MON[tab.strip().upper()]; mk=f"2026-{mo:02d}"; last_day=(datetime.date(2026,mo%12+1,1)-datetime.timedelta(days=1)).isoformat() if mo<12 else "2026-12-31"
    R=rows(txt); hdr=None; promo=False
    for row in R:
        row=[clean(x) for x in row]
        if row and row[0]=="AUDIO BOOK NAME": hdr=row; continue
        if not hdr or not any(row): continue
        if row[0].upper()=="PROMO": promo=True; continue
        if row[0].upper().startswith("PROMO COUNT") or row[0].upper().startswith("TOTAL PROMOS") or (len(row)>2 and "Total Promos" in row[2]): continue
        g=lambda h: row[hdr.index(h)] if h in hdr and hdr.index(h)<len(row) else ""
        name,art=row[0],g("ARTIST NAME")
        if not art: continue
        a=artist(art)
        if promo or name.lower().startswith("promo") or not name:
            cnt=re.sub(r"\D","",g("NUMBER OF EPISODES")) or re.sub(r"\D","",g("PROMOS COUNT"))
            cnt=int(cnt) if cnt else 0
            if not cnt and name.lower().startswith("promo"): cnt=int(re.sub(r"\D","",g("PROMOS COUNT")) or 0)
            ds=dur(g("DURATION (HH:MM:SS)"))
            if not cnt and not ds: continue
            out["stWorkLogs"].append({"id":"imp_rec_"+hid("promo",mk,a,cnt,ds),"kind":"recording","person":a,"dateIso":last_day,"projectId":"","unitsText":"","durSec":ds,"promo":True,"promoCount":cnt,"note":"Monthly total from the Pratilipi sheet",
              "summary":f"{cnt} promos{(' · '+str(datetime.timedelta(seconds=ds))) if ds else ''} ({tab.title()} total)","summaryRow":True,"createdBy":"Import","createdAt":T0,"updatedAt":T0})
            continue
        b=book(name); p=proj(b); p["_months"].add(mk)
        eps=g("NUMBER OF EPISODES").replace(" ","")
        ds=dur(g("DURATION (HH:MM:SS)"))
        pay=amount(g("ARTIST PAYMENT")); stt=g("STATUS").lower()
        rec={"id":"imp_rec_"+hid(mk,b,a,eps,ds),"kind":"recording","person":a,"dateIso":last_day,"projectId":p["id"],"unitsText":eps,"durSec":ds,"promo":False,"promoCount":0,
             "note":g("COMMENTS") or g("COMMENT"),"summary":f"Ep {eps} · {datetime.timedelta(seconds=ds)} output · {b} ({tab.title()} total)","summaryRow":True,"createdBy":"Import","createdAt":T0,"updatedAt":T0}
        if pay: rec["payAmount"]=pay
        out["stWorkLogs"].append(rec)
        covered.add((mk,a))
        amt=pay or round(ds/3600*500)
        if stt=="paid": paid_by[(mk,a)]+=amt
        else: pending_months.add((mk,a))
for (mk,a),amt in sorted(paid_by.items()):
    if (mk,a) in pending_months: continue
    y,m=map(int,mk.split("-")); paid_on=(datetime.date(y,m%12+1,1) if m<12 else datetime.date(2027,1,1)).isoformat()
    out["stArtistPayouts"].append({"id":"imp_pay_"+hid(mk,a),"artist":a,"amount":amt,"dateIso":paid_on,"forMonth":mk,"mode":"Bank transfer","ref":"","note":f"Marked Paid in the Pratilipi sheet ({mk})","paidBy":"Import","updatedAt":T0})

# ---------- 4. Artist Recording Log → daily recordings (history; pay comes from the monthly totals above)
ar=tabs("2f4f1e21-Artist_Recording_Log_2026")
for tab,txt in ar.items():
    a=artist(tab); R=rows(txt); last_d=""
    for row in R[1:]:
        row=[clean(x) for x in row]
        if not any(row) or (len(row)==1 and row[0].isalpha()): continue
        d=date(row[0],f"rec {tab}") if row[0] else last_d
        if row[0] and d: last_d=d
        if len(row)<3: continue
        story,ds,eps=row[1],dur(row[2]),(row[3] if len(row)>3 else "")
        if not story and not ds: continue
        if "promo" in story.lower() or "prom " in story.lower()+" ":
            out["stWorkLogs"].append({"id":"imp_rec_"+hid("dp",a,d,story,ds),"kind":"recording","person":a,"dateIso":d,"projectId":"","unitsText":"","durSec":ds,"promo":True,"promoCount":1,"note":story,"summary":f"Promo · {story}","noPay":True,"createdBy":"Import","createdAt":T0,"updatedAt":T0})
            continue
        b=book(story); p=proj(b)
        mk=(d or "")[:7]
        out["stWorkLogs"].append({"id":"imp_rec_"+hid("d",a,d,b,eps,ds),"kind":"recording","person":a,"dateIso":d,"projectId":p["id"],"unitsText":eps.replace(" ",""),"durSec":ds,"promo":False,"promoCount":0,"note":"",
            "summary":f"Ep {eps.replace(' ','')} · {datetime.timedelta(seconds=ds)} output","noPay": True,"createdBy":"Import","createdAt":T0,"updatedAt":T0})

# books: stage + codes
for i,(t,p) in enumerate(sorted(books.items(), key=lambda x: min(x[1]["_months"]) if x[1]["_months"] else "9999")):
    months=sorted(p.pop("_months"))
    p["code"]=f"MFS-AB-{i+1:03d}"
    p["startDate"]=(months[0]+"-01") if months else ""
    p["stage"]="In production" if months and months[-1]>="2026-10" else ("Delivered" if months else "In production")
    out["stProjects"].append(p)

out["artists"]=sorted({w["person"] for w in out["stWorkLogs"]})
eng=set()
for s in out["stSessions"]:
    for e in re.split(r"[,&/]", s.get("engineers","")):
        e=e.strip().title()
        if e in ("Sj",): e="Sreejith"
        if e in ("Abhijtih","Abhijih"): e="Abhijith"
        if e and len(e)>2: eng.add(e)
for s in out["stSessions"]:
    s["engineers"]=re.sub(r"\bSj\b","Sreejith",re.sub(r"Abhijtih|Abhijih","Abhijith",s.get("engineers","")))
out["engineers"]=sorted(eng)
out["counts"]={k:len(out[k]) for k in ["stEnquiries","stSessions","stProjects","stWorkLogs","stArtistPayouts"]}
json.dump(out,open("studio-import-2026.json","w"),ensure_ascii=False,indent=0)
print(json.dumps(out["counts"]), "artists", out["artists"], "engineers", out["engineers"])
print("books:", [(p["code"],p["title"],p["stage"]) for p in out["stProjects"]])
print("warnings:", len(warn)); [print("  ",w) for w in warn[:30]]
