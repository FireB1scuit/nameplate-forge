"""Tidies symbol names after build.py and drops three that fill in when simplified:  python tools/symbols/tidy.py"""
import json,re
p='src/art/factions.json'
raw=open(p,encoding='utf8').read();d=json.loads(raw)
DROP={'Adeptus Custodes With Aquila','Adeptus Custodes With Big I','Adeptus Custodes Misericordia'}
FIX={'Hq':'HQ','Hq 2':'HQ 2','Bolter Mkv':'Bolter Mk V','Bolter Mkv 2':'Bolter Mk V 2','Tyrant_s Legion':"Tyrant's Legion",'Forge World Gryphonne Iv':'Forge World Gryphonne IV','Collegia Titanica 7e':'Collegia Titanica 2'}
def fix(n):
    n=FIX.get(n,n)
    n=re.sub(r'\bViii\b','VIII',n)
    n=re.sub(r'^Tau Num(\d)$',r"T'au numeral \1",n)
    n=re.sub(r'^(.*) (\d) Clan$',r'\1 Clan \2',n)
    return n
ren=[]
for g in d:
    out=[]
    for n,path in d[g]:
        if n in DROP: continue
        m=fix(n)
        if m!=n: ren.append((n,m))
        out.append([m,path])
    d[g]=out
names=[n for g in d for n,_ in d[g]]
assert len(names)==len(set(names))
open(p,'w',encoding='utf8',newline='\n').write(json.dumps(d,ensure_ascii=False,separators=(',',':'))+('\n' if raw.endswith('\n') else ''))
print(ren,len(names))
