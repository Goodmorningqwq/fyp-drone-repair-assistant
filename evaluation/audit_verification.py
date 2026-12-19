"""Replay fixed inputs with different rules. No API requests or production changes."""
from _path import ROOT,RESULTS
from pathlib import Path
from collections import Counter
import json
root=RESULTS
def rows(name):
    return json.loads((root/name).read_text(encoding='utf8'))
targets={'A1-0':{'blade','sensor'},'B2-1':{'blade','frame'}}
for filename in ['blind-v4-results.json','blind-v4-repeat.json']:
    print(filename)
    counts=Counter()
    for row in rows(filename):
        d=row['data']
        ref=targets.get(row['file'],set())
        c=d['critique']
        votes=Counter(s for p in d['passes'] if p['quality']=='clear' for s in p['signs'])
        usable=Counter(s for p in d['passes'] if p['quality']!='unusable' for s in p['signs'])
        if ref:
            print(row['file'],'clear votes',dict(votes),'usable',dict(usable),'critique',c['visible'],'conflict',c['conflict'],'errors',d['errors'])
        for rule,v,n,critique in [('current',votes,2,True),('allow limited',usable,2,True),('one vote',usable,1,True),('two usable votes alone',usable,2,False)]:
            hits={k for k,num in v.items() if num>=n}
            if critique:
                hits=hits.intersection(c['visible']) if not (c['conflict'] or d['errors']) else set()
            if rule=='current':
                assert hits==set(d['agreed'])
            counts[rule,'report category matches']+=len(hits & ref)
            counts[rule,'photos with accepted findings']+=bool(hits)
    for k,v in counts.items(): print(*k,v)
print('Geometry probe. Exact position, visible condition and part. No fracture inferred from detachment.')
hashes={r['file']:r['sha'] for r in rows('blind-v4-results.json')}
for r in rows('geometry-results.json'):
    assert r['sha']==hashes[r['file']]
    votes=Counter()
    for call in r['calls']:
        votes.update({(f['part'],f['position'],f['condition']) for f in call['output']['findings']
                      if f['condition']!='unclear' and f['visibility']=='clear' and f['position']!='unknown'})
    print(r['file'],dict(votes))
