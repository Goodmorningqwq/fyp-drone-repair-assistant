"""Compare on the same image bytes. Run only on the screened gallery subset."""
from _path import ROOT,RESULTS
import json,sys,hashlib,base64,io
from pathlib import Path
from photo_check import compare,CUES

REF=json.loads((RESULTS/'photo-reference.json').read_text(encoding='utf8'))
OUT=RESULTS/'paired-results.json'

def run():
    from PIL import Image,ImageOps
    rows=[]
    for name,labels,note in REF['views']:
        src=ROOT/'sources'/(name+'.jpg')
        lot,n=name.split('/')
        link=(src.parent/'links.txt').read_text(encoding='utf-8-sig').splitlines()[int(n)-1]
        with Image.open(src) as orig:
            img=ImageOps.exif_transpose(orig).convert('RGB')
            img.thumbnail((1400,1400))
            buf=io.BytesIO()
            img.save(buf,'JPEG',quality=88)
        data=buf.getvalue()
        r=compare('data:image/jpeg;base64,'+base64.b64encode(data).decode())
        print(name,labels,[p.get('signs',p.get('error')) for p in r['passes']],flush=True)
        rows.append(dict(name=name,reference=labels,source=link,sha256=hashlib.sha256(data).hexdigest(),**r))
        OUT.write_text(json.dumps(rows,indent=2),encoding='utf8')

def score(rows):
    assert len(rows)==len(REF['views'])
    for mode in ['first','agreed','either']:
        tp=fp=fn=exact=0
        for row,(name,labels,_) in zip(rows,REF['views']):
            assert name==row['name'] and labels==row['reference'] and row['completed']==2
            ref=set(labels)
            a,b=[set(p['signs']) for p in row['passes']]
            pred={'first':a,'agreed':a&b,'either':a|b}[mode]
            tp+=len(ref&pred)
            fp+=len(pred-ref)
            fn+=len(ref-pred)
            exact+=int(pred==ref)
        print(mode,dict(matches=tp,extra=fp,missed=fn,exact_views=exact))

if __name__=='__main__':
    if '--live' in sys.argv:
        run()
    score(json.loads(OUT.read_text(encoding='utf8')))
