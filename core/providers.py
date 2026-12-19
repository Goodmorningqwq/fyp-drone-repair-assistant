"""Preliminary planning only. Never create real approvals from example data."""
import json
from pathlib import Path
from engine import KB, screen

PROFILES=json.loads((Path(__file__).parent.parent/'data'/'providers.json').read_text(encoding='utf8'))

def recommend(result,previous=(),hazard=False):
    key=result['component']
    case=KB['cases'].get(key)
    state=result['state']
    model=state.get('model')
    signs=set(previous)|set(result['agreed'])|set(result['review'])
    out=dict(route='inspection',task=key,reason='unconfirmed',profiles=PROFILES,
             comparison={},sourceIds=[s['rule'] for s in result['sources']],authorised=False)
    if hazard or result['warning'] or signs & {'leak','swelling'}:
        return dict(out,route='support',reason='battery')
    if model in ('T40','T50') and out['sourceIds']:
        return dict(out,route='support',reason='dji')
    if result['errors'] or result['critique']['conflict']:
        return dict(out,reason='conflict')
    if signs & {'frame','cover','motor','blade','wires','sensor','skid'}:
        return dict(out,route='specialist',reason='damage')
    if result['review'] or not result['quality'] or previous:
        return dict(out,reason='uncertain')
    if not case or model not in case['models'] or case['rule'] not in out['sourceIds']:
        return dict(out,reason='scope')
    if case.get('inspection') or key=='battery':
        return dict(out,reason='inspection')
    if case['rule'] not in result['critique']['relevant'] or any(
        state.get(k)!='Yes' for k in case['questions'] if k!='scope'):
        return out
    for name,p in PROFILES['profiles'].items():
        if name=='support':
            continue
        site=dict(p)
        if key not in site['capabilities']:
            site['skills']='No'
        out['comparison'][name]=screen(site,key)
    ranked=sorted((s['hours'],n) for n,s in out['comparison'].items() if s['hours'] is not None)
    if not ranked:
        return dict(out,reason='uncertain')
    return dict(out,route=ranked[0][1],reason='scenario',hours=ranked[0][0])
