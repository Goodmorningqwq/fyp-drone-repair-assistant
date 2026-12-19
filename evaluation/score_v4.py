"""Reproduce the matched comparison without calling the API."""
from _path import ROOT,RESULTS
from pathlib import Path
from statistics import median
import json

# Frozen V3 denominator. V4 landing gear is deliberately outside this set.
TARGET={'A1-0':{'blade','sensor'},'B2-1':{'frame','blade'}}

def read(name):
    rows=json.loads((RESULTS/name).read_text(encoding='utf8'))
    data={r['file']:r for r in rows}
    assert len(data)==len(rows)
    return data

def findings(row,include_review):
    data=row['data']
    return set(data['agreed']) | (set(data['review']) if include_review else set())

def compare(repeat=False):
    suffix='repeat' if repeat else 'results'
    old,new=[read(f'blind-{prefix}{suffix}.json') for prefix in ('','v4-')]
    assert old.keys()==new.keys() and len(old)==(2 if repeat else 8)
    print(suffix)
    for k in old:
        assert old[k]['sha']==new[k]['sha']
        print(k,*[(r[k]['data']['agreed'],r[k]['data']['review']) for r in [old,new]])
    for v,rows in [(3,old),(4,new)]:
        elapsed=[]
        tokens=0
        for r in rows.values():
            d=r['data']
            assert r['model']=='gpt-6-luna' and r['effort']=='medium'
            assert not d['state'] and not d['sources'] 
            assert not d['recommendation']['authorised']
            if d['errors']:
                print('Partial result',r['file'],d['errors'])
            if v==4:
                assert d['version']==4 and d['recommendation']['lora']['repair'] is None
            calls=r['calls']
            assert len(calls)==v and all(c['status']=='Received' for c in calls)
            elapsed.append(max(c['start']+c['elapsed'] for c in calls)-min(c['start'] for c in calls))
            tokens+=sum(c['total'] for c in calls)
        print('V',v,'calls',len(rows)*v,'tokens',tokens,'median model span',round(median(elapsed),1))
        for include in (False,True):
            matches=[TARGET[k]&findings(rows[k],include) for k in TARGET]
            flags=sum(bool(findings(r,include)) for r in rows.values())
            print('all flags' if include else 'accepted only',sum(map(len,matches)),'/4',
                  sum(map(bool,matches)),'/2 cases','any flag across all photos',flags,'/',len(rows))

if __name__=='__main__':
    compare()
    compare(True)
