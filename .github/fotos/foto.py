#!/usr/bin/env python3
# Usage: foto.py fotos.js SECTION(mg|th) key "File name.jpg" "Bildunterschrift" [maxpx]
import sys,json,urllib.request,urllib.parse,re,io,base64,html
from PIL import Image
js,sec,key,fn,cap=sys.argv[1:6]; mx=int(sys.argv[6]) if len(sys.argv)>6 else 480
UA={'User-Agent':'MusikSchulApp/1.0'}
import time
def get(u):
    for k in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code!=429 or k==4: raise
            time.sleep(4*(k+1))
fn=fn.replace('File:','')
q=urllib.parse.urlencode({'action':'query','titles':'File:'+fn,'prop':'imageinfo','iiprop':'url|extmetadata|size','iiurlwidth':str(mx*2),'format':'json'})
d=json.loads(get('https://commons.wikimedia.org/w/api.php?'+q))
pg=next(iter(d['query']['pages'].values()))
if 'imageinfo' not in pg: sys.exit('NOTFOUND '+fn)
ii=pg['imageinfo'][0]; md=ii.get('extmetadata',{})
def mv(k): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',md.get(k,{}).get('value','')))).strip()
art=mv('Artist') or 'unbekannt'; art=art[:80]
lic=mv('LicenseShortName') or mv('License')
if not re.search(r'public domain|pd|cc0|cc by|cc-by|gemeinfrei',lic,re.I): sys.exit('LICENSE? '+lic+' '+fn)
im=Image.open(io.BytesIO(get(re.sub(r'\?.*$','',(ii.get('thumburl') or ii['url']).replace('thumb.wikimedia.org','upload.wikimedia.org'))))).convert('RGB')
im.thumbnail((mx,mx),Image.LANCZOS)
b=io.BytesIO(); im.save(b,'WEBP',quality=70,method=6); data='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
line='  %s: %s,\n'%(json.dumps(key),json.dumps([data,cap,art,lic,fn],ensure_ascii=False))
s=open(js,encoding='utf-8').read()
mark='/* ===== MUSIKGESCHICHTE' if sec=='mg' else '/* ===== THEORIE'
i=s.index(mark); j=s.index('});',i)
# replace existing key
s2=re.sub(r'\n  %s: \[.*?\],(?=\n)'%re.escape(json.dumps(key)),'',s[i:j],flags=re.S)
s=s[:i]+s2+line+s[j:]
open(js,'w',encoding='utf-8').write(s)
print('OK',key,len(b.getvalue())//1024,'KB',im.size,lic,'|',art[:40])
