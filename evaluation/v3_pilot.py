"""Use the same blind observations in all three arms. Reference labels never enter inference."""
from _path import ROOT,RESULTS
import json,hashlib,base64,sys
from pathlib import Path
from workflow import process
from photo_check import CUES
from chat import ask,MODEL,EFFORT
from time import monotonic

OUT=RESULTS/'v3-results.json'
ref=json.loads((RESULTS/'photo-reference.json').read_text(encoding='utf8'))
old=json.loads((RESULTS/'paired-results.json').read_text(encoding='utf8'))
models={'6173667':'T40','5033163':'T50','5590064':'T50','6174988':'P150'}
def live():
    import io
    from PIL import Image,ImageOps
    rows=json.loads(OUT.read_text(encoding='utf8')) if OUT.exists() else []
    for item in old[len(rows):]:
        name=item['name']
        model=models[name.split('/')[0]]
        buf=io.BytesIO()
        with Image.open(ROOT/'sources'/(name+'.jpg')) as src:
            img=ImageOps.exif_transpose(src).convert('RGB')
            img.thumbnail((1400,1400))
            img.save(buf,'JPEG',quality=88)
        raw=buf.getvalue()
        sha=hashlib.sha256(raw).hexdigest()
        assert sha==item['sha256']
        calls={}
        def run(name,job):
            t=monotonic()
            calls[name]={}
            try:
                return job(lambda h:ask(h,observe=lambda **kw:calls[name].update(kw)))
            finally:
                calls[name]['seconds']=round(monotonic()-t,2)
        out=process(dict(image='data:image/jpeg;base64,'+base64.b64encode(raw).decode(),state={'model':model}),run)
        print(name,model,out['errors'],out['agreed'],out['review'],out['critique'],flush=True)
        rows.append(dict(name=name,sha256=sha,model=MODEL,effort=EFFORT,calls=calls,result=out))
        OUT.write_text(json.dumps(rows,indent=2),encoding='utf8')
def score():
    rows=json.loads(OUT.read_text(encoding='utf8'))
    for mode in ['single','dual','critique before quality gate','grounded','all flagged for inspection']:
        tp=fp=fn=exact=0
        for row,(name,labels,_) in zip(rows,ref['views']):
            assert row['name']==name
            out=row['result']
            a,b=[set(p['signs']) if p['quality']!='unusable' else set() for p in out['passes']]
            pred={'single':a,'dual':a&b,'critique before quality gate':a&b&set(out['critique']['visible']),
                  'grounded':set(out['agreed']),'all flagged for inspection':a|b}[mode]&set(CUES)
            target=set(labels)
            tp+=len(pred&target);fp+=len(pred-target);fn+=len(target-pred);exact+=pred==target
        print(mode,'matched',tp,'extra',fp,'missed',fn,'exact',exact,'of',len(rows))
if __name__=='__main__':
    if '--live' in sys.argv:live()
    score()
