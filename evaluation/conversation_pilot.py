"""Synthetic gateway regression checks. Never read local photographs or case exports."""
from _path import ROOT,RESULTS
from pathlib import Path
import json, time
from concurrent.futures import ThreadPoolExecutor
from conversation import turn
from verify_api import image_test, MODEL, EFFORT

scripts={
'tube':[
 ('My P100 Pro has low flow. We suspect the tubing.',{'component':'tube','model':'P100 Pro'},'shape'),
 ('Yes, inspection confirmed it is longer.',{'shape':'Yes'},'cause'),
 ('Not sure',{'cause':'Unknown'},None),
 ('Correction: the inspection found no elongation or expansion.',{'shape':'No'},None)],
'controller':[
 ('We are replacing the X4 PRO flight controller on a P100 Pro.',{'component':'fc','model':'P100 Pro'},'transfer'),
 ('Yes, it came from a different aircraft model.',{'transfer':'Yes'},'config'),
 ('Actually the donor is the same model.',{'transfer':'No'},None)],
'battery':[('The battery on my P100 is swollen.',{'component':'battery','damage':'Yes'},None)],
'ambiguous':[('My P100 Pro has low flow. I have no idea why.',{'model':'P100 Pro'},'component')],
'image':[('',{},'component')]
}

def run(item):
    name,script=item
    state={}
    rows=[]
    for text,expected,field in script:
        data=dict(state=state,text=text)
        if name=='image':
            data['image']=image_test()[0][1]['image_url']
        t=time.monotonic()
        try:
            res=turn(data)
            state=res['state']
            ok=all(state.get(k)==v for k,v in expected.items()) and res['question']==field
            if name=='battery':
                ok=ok and bool(res['warning'])
            if name in ['ambiguous','image']:
                ok=res['component']=='unknown' and all(state.get(k)==v for k,v in expected.items())
            if name=='tube' and state.get('shape')=='No':
                ok=ok and 'cause' not in state
        except Exception as e:
            res={'error':type(e).__name__}
            ok=False
        rows.append(dict(case=name,message=text or '[synthetic four-colour card]',expected=expected,
                         next_field=field,passed=ok,seconds=round(time.monotonic()-t,2),result=res))
        print(name,ok,state,res.get('question'),res.get('error',''),flush=True)
    return rows

if __name__=='__main__':
    import sys
    if '--live' not in sys.argv:
        sys.exit('Use --live to send ten synthetic requests.')
    with ThreadPoolExecutor(2) as pool:
        rows=sum(pool.map(run,scripts.items()),[])
    (RESULTS/'conversation-results.json').write_text(json.dumps(
        dict(model=MODEL,effort=EFFORT,rows=rows),indent=2),encoding='utf8')
    print(sum(r['passed'] for r in rows),'/',len(rows))
