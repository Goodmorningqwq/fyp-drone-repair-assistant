"""Offline incident-level comparison. Do not use report labels for inference."""
from _path import ROOT,RESULTS
from pathlib import Path
import json
root=RESULTS
def read(name):
    return {r['file']:r for r in json.loads((root/name).read_text(encoding='utf8'))}
first=read('blind-results.json')
repeat=read('blind-repeat.json')
# Broad external damage classes represented in workflow.SIGNS. See BLIND-STUDY.md.
reported={'A1-0':{'blade','sensor'},'B2-1':{'frame','blade'}}
assert len(first)==8 and set(repeat)==set(reported)
for key in repeat:
    assert first[key]['sha']==repeat[key]['sha']
for group in (first,repeat):
    for key,r in group.items():
        d=r['data']
        assert r['model']=='gpt-6-luna' and r['effort']=='medium'
        assert not d['state'] and not d['sources'] and not d['errors']
        assert len(r['calls'])==3 and all(c['status']=='Received' for c in r['calls'])
        assert not d['recommendation']['authorised']
        print(key,'shared after checks',d['agreed'],'review',d['review'],d['recommendation']['route'])
    for keys in [('agreed',),('agreed','review')]:
        hits=cases=0
        for name,target in reported.items():
            flags=set().union(*(group[name]['data'][k] for k in keys))
            hits+=len(flags & target)
            cases+=bool(flags & target)
        print(keys,'matched report categories',hits,'of',sum(map(len,reported.values())),'cases with a match',cases,'of',len(reported))
