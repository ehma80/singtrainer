# Einmalig: Kandidaten frei lizenzierter Fotos von Wikimedia Commons (Kategorie, sonst Suche), 330px-Vorschau
import json,urllib.request,urllib.parse,time,re,html,os
UA={'User-Agent':'MusiktrainerSchoolApp/1.0 (https://musik-trainer.de)'}
D='tools-commons'; os.makedirs(D+'/th',exist_ok=True)
Q=dict(l.strip().split('|') for l in open(D+'/q.txt') if l.strip())
def get(u):
  for k in range(6):
    try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
    except Exception as e: print('retry',str(e)[:80],flush=True); time.sleep(20*(k+1))
  return b''
def api(p):
  try: r=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)) or b'{}')
  except Exception: r={}
  return r.get('query',{}).get('pages',{})
II={'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':'330','iiextmetadatafilter':'LicenseShortName|Artist|DateTimeOriginal|ImageDescription','format':'json','action':'query'}
def take(pages,c):
  for p in sorted(pages.values(),key=lambda p:p.get('index',0)):
    if not p['title'].lower().endswith(('.jpg','.jpeg','.png','.tif','.tiff')) or 'imageinfo' not in p: continue
    ii=p['imageinfo'][0];md=ii.get('extmetadata',{})
    mv=lambda k:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',md.get(k,{}).get('value','')))).strip()
    lic=mv('LicenseShortName')
    if not re.search(r'public domain|PD|CC0|CC BY',lic,re.I) or re.search(r'NC|ND',lic): continue
    if any(x['t']==p['title'][5:] for x in c): continue
    c.append({'t':p['title'][5:],'th':ii.get('thumburl'),'lic':lic,'art':mv('Artist')[:80],'date':mv('DateTimeOriginal')[:20],'desc':mv('ImageDescription')[:160]})
out={}
print('lauf 2')
for line in open(D+'/cats.txt'):
  key,cs=line.strip().split('|'); c=[]
  for cat in cs.split(';'):
    n=len(c); take(api(dict(II,generator='categorymembers',gcmtitle='Category:'+cat,gcmtype='file',gcmlimit=40)),c); time.sleep(2)
    if len(c)==n:
      sub=api({'action':'query','generator':'categorymembers','gcmtitle':'Category:'+cat,'gcmtype':'subcat','gcmlimit':5,'format':'json'})
      for sp in list(sub.values())[:4]:
        take(api(dict(II,generator='categorymembers',gcmtitle=sp['title'],gcmtype='file',gcmlimit=20)),c); time.sleep(2)
    if len(c)>=6: break
  if len(c)<6 and key in Q:
    take(api(dict(II,generator='search',gsrsearch=Q[key],gsrnamespace=6,gsrlimit=12)),c); time.sleep(2)
  c=c[:8]
  for i,x in enumerate(c):
    if x['th']:
      b=get(re.sub(r'\?.*$','',x['th'])); 
      if b: open(f'{D}/th/{key}-{i}.jpg','wb').write(b)
      time.sleep(1)
  out[key]=c; print(key,len(c),flush=True)
for key,q in Q.items():
  if key in out and len(out[key])>=3: continue
json.dump(out,open(D+'/cand.json','w'),ensure_ascii=False,indent=0)
