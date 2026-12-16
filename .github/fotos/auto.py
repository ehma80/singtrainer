import sys,json,urllib.request,urllib.parse,time,subprocess,re
UA={'User-Agent':'MusikSchulApp/1.0'}
import os; F=os.environ.get('FOTOS','fotos.js')
def api(q):
  u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','generator':'search','gsrsearch':q,'gsrnamespace':6,'gsrlimit':8,'prop':'imageinfo','iiprop':'extmetadata|size','iiextmetadatafilter':'LicenseShortName','format':'json'})
  for k in range(5):
    try: return json.loads(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read())
    except Exception as e: print('api retry',e,flush=True); time.sleep(60*(k+1))
  return {}
for line in open(sys.argv[1]):
  if not line.strip(): continue
  key,q,cap=line.rstrip('\n').split('|')
  if f'"{key}"' in open(F).read(): continue
  if q.startswith('File:'): cands=[q[5:]]
  else:
    d=api(q); cands=[]
    for p in sorted(d.get('query',{}).get('pages',{}).values(),key=lambda p:p.get('index',0)):
      ii=p['imageinfo'][0]; lic=ii.get('extmetadata',{}).get('LicenseShortName',{}).get('value','')
      if re.search(r'CC|Public domain|PD|No restrictions',lic,re.I) and not re.search(r'NC|ND',lic) and p['title'].lower().endswith(('.jpg','.jpeg','.png')):
        cands.append(p['title'][5:])
    print(key,'->',cands[:3],flush=True)
    time.sleep(12)
  for c in cands[:2]:
    ok=False
    for k in range(3):
      r=subprocess.run(['python3',os.path.join(os.path.dirname(os.path.abspath(__file__)),'foto.py'),F,'mg',key,c,cap],capture_output=True,text=True)
      print(r.stdout.strip()[-200:],r.stderr.strip()[-120:],flush=True)
      if r.returncode==0: ok=True; break
      time.sleep(120)
    time.sleep(15)
    if ok: break
