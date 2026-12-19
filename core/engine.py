"""Research scenarios only. No model output enters this module."""
import json
from decimal import Decimal, InvalidOperation
from pathlib import Path

KB = json.loads((Path(__file__).parent.parent/'data'/'oem.json').read_text(encoding='utf8'))
GATES = {
    'permission':'Task classification and provider approval at this site',
    'licence':'Required qualifications and type training',
    'skills':'Knowledge, practical skills and verification ability',
    'supervision':'Required supervision',
    'tools':'Facilities, tools and technical support',
    'parts':'Approved compatible parts or confirmed supply',
}
TIMES = dict(travel='Transport', supply='Parts wait', queue='Queue after arrival',
             work='Work and verification')
REVIEW = 'Review required'
BLOCK = 'Infeasible'
READY = 'Feasible and available'
WAIT = 'Feasible but delayed'
UNKNOWN = 'Feasible but delayed (time unknown)'


def hours(raw):
    try:
        value = Decimal(str(raw))
        if value.is_finite() and 0 <= value <= 100000 and value == value.quantize(Decimal('.01')):
            return value
    except InvalidOperation:
        pass
    return None


def screen(site, case):
    gates = dict(GATES)
    if case == 'fc':
        gates['software'] = 'Target software and configuration access'
    excluded, missing = [], []
    for key, label in gates.items():
        v = site.get(key)
        if v == 'No':
            excluded.append(label)
        elif v == 'N/A' and key == 'supervision' and str(site.get('basis','')).strip():
            continue
        elif v != 'Yes':
            missing.append(label)
    result = dict(provider=site.get('provider',''), hours=None, reasons=excluded+missing)
    if not str(result['provider']).strip():
        missing.append('Provider name')
        result['reasons'].append('Provider name')
    if excluded or missing:
        return dict(result, status=BLOCK if excluded else REVIEW)
    t = {k:hours(site.get(k)) for k in TIMES}
    if t['work']==0:
        t['work']=None
    if None in t.values():
        result['reasons'] = ['Missing or invalid hours • '+TIMES[k] for k,v in t.items() if v is None]
        return dict(result, status=UNKNOWN)
    total = max(t['travel']+t['queue'],t['supply']) + t['work']
    result.update(hours=float(total),status=WAIT if any(t[k] for k in ('queue','supply')) else READY)
    return result


def decide(data):
    key = data['case']
    c = KB['cases'][key]
    facts = data.get('facts',{})
    out = dict(rule=c['rule'],version=KB['version'],action=REVIEW,sites={},ranking='No time comparison',
               reasons=[],skill=c['skill'],effect=c['effect'])
    if key == 'battery' and facts.get('damage') == 'Yes':
        out['action'] = c['action']
        if data.get('model') not in c['models']:
            out['reasons'].append('Precaution only. Confirm the applicable manual for this model.')
        return out
    if data.get('model') not in c['models']:
        out['reasons'].append('Unsupported aircraft for this clause')
    if data.get('conflict') != 'No':
        out['reasons'].append('Resolve possible evidence conflict')
    for field,question in c['questions'].items():
        if facts.get(field) != 'Yes':
            out['reasons'].append(question+'  '+str(facts.get(field,'Unknown')))
    if data.get('confirmed') is not True:
        out['reasons'].append('Confirm the evidence before allocation')
    if out['reasons'] or key == 'battery':
        return out
    out['action'] = c['action']
    if c.get('inspection'):
        out['ranking']='Inspection only. No provider ranking or repair decision.'
        return out
    for name in ('Field','Workshop'):
        out['sites'][name] = screen(data.get('sites',{}).get(name,{}),key)
    ranked = sorted((s['hours'],name) for name,s in out['sites'].items() if s['hours'] is not None)
    if len(ranked)==2:
        out['ranking'] = ('Equal times • Field preferred by scenario tie policy' if ranked[0][0]==ranked[1][0]
                          else ranked[0][1]+' has the earlier supported restoration time')
    elif ranked:
        out['ranking'] = ranked[0][1]+' is the only timed option. No comparative ranking.'
    elif any(s['status']==UNKNOWN for s in out['sites'].values()):
        out['ranking'] = 'Eligible alternatives remain unranked'
    else:
        out['ranking'] = 'No verified eligible option'
    return out
