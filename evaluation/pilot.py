"""Offline development scenarios. Optional --live uses six synthetic gateway requests."""
from _path import ROOT,RESULTS
import csv,sys,time,json
from pathlib import Path
from test_engine import scenario
from engine import decide,KB
from triage import suggest

root=RESULTS
cases=[
 ('tube','Base',{},'Field'),
 ('tube','Slow delivery',{'Field.supply':5},'Workshop'),
 ('tube','Tie',{'Field.supply':3},'Equal'),
 ('tube','No ETA',{'Field.supply':''},'Workshop is the only'),
 ('tube','No permission',{'Field.permission':'No'},'Workshop is the only'),
 ('tube','Low flow only',{'facts.shape':'Unknown','facts.cause':'Unknown'},'Review required'),
 ('tube','Conflicting evidence',{'conflict':'Yes'},'Review required'),
 ('tube','No times',{'Field.supply':'','Workshop.travel':''},'Eligible alternatives'),
 ('fc','Missing software',{'Field.software':'No'},'Workshop is the only'),
 ('fc','Missing qualification',{'Field.licence':'Unknown'},'Workshop is the only'),
 ('fc','Unknown transfer',{'facts.transfer':'Unknown'},'Review required'),
 ('fc','Neither eligible',{'Field.permission':'No','Workshop.permission':'No'},'No verified'),
 ('fc','Parallel wait',{'Workshop.supply':2,'Field.supply':6},'Workshop'),
 ('battery','Reported damage',{},'Stop using'),
 ('battery','Unclear evidence',{'facts.damage':'Unknown'},'Review required')]
rows=[]
for case,name,changes,expected in cases:
    d=scenario(case)
    for key,v in changes.items():
        group,_,field=key.partition('.')
        if not field:
            d[group]=v
        elif group=='facts':
            d[group][field]=v
        else:
            d['sites'][group][field]=v
    r=decide(d)
    actual=r['ranking'] if r['sites'] else r['action']
    rows.append([case,name,expected,actual,*[r['sites'].get(k,{}).get('hours') for k in ('Field','Workshop')],actual.startswith(expected)])
with (root/'development.csv').open('w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f)
    w.writerow(['case','variation','expected prefix','actual','field h','workshop h','pass'])
    w.writerows(rows)
print(sum(r[-1] for r in rows),'/',len(rows),'development expectations matched')
if not all(r[-1] for r in rows):
    sys.exit(1)

if '--live' in sys.argv:
    inputs=[('tube','The delivery tube looks longer than before. Cause unknown.'),
            ('fc','We are transferring an X4 PRO flight controller between models.'),
            ('battery','The removable flight battery looks swollen.')]
    results=[]
    for label,text in inputs:
        reports=[]
        for _ in range(2):
            start=time.monotonic()
            try:
                s=suggest({'text':text})
            except Exception as e:
                s={'component':'error','error':type(e).__name__}
            reports.append(dict(s,seconds=round(time.monotonic()-start,2)))
        a,b=[x['component'] for x in reports]
        results.append(dict(expected=label,input=text,passes=reports,single_match=a==label,
                            agreement=a==b and a!='error',both_match=a==b==label))
    (root/'intake-pilot.json').write_text(json.dumps(results,indent=2),encoding='utf8')
    print('Single and paired matches',[(r['single_match'],r['both_match']) for r in results])
