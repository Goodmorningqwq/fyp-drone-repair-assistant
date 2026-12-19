"""Farmer repair guide. Manual rules only. See dispatch.py for the technician choice."""
import json,re
from pathlib import Path

GUIDE=json.loads((Path(__file__).parent.parent/'data'/'repairs.json').read_text(encoding='utf8'))

# Everyday words a farmer may use. They only change which buttons come first.
WORDS={
 'propeller':r'propell|\bprops?\b|blade|\bwings?\b|\bfans?\b|rotor|spinny|spinner|spinning (?:thing|part)|螺旋[槳桨]|[槳桨]|翼|葉片',
 'arm':r'\barms?\b|\bpoles?\b|[機机]臂',
 'motor':r'motor|engine|[馬马][達达]|摩打|[電电][機机]',
 'body':r'\bbody\b|shell|casing|\bcover\b|外[殼壳]|[機机]身',
 'cable':r'\bwires?\b|\bwiring\b|cable|\bcord\b|[電电][線线]',
 'antenna':r'antenna|aerial|天[線线]',
 'battery':r'batter(?:y|ies)|[電电]池',
 'pump':r'\bpumps?\b|水?泵',
 'tube':r'\btub(?:e|es|ing)\b|\bhoses?\b|\bpipes?\b|喉|[噴喷][藥药]管|水管',
 'nozzle':r'nozzle|sprinkler|blocked|clogged|[噴喷][頭头嘴]|堵塞|塞住',
 'flow':r'spray|\bwater\b|liquid|[噴喷]|出水|[冇沒没]有?水',
 'legs':r'\blegs?\b|\bfeet\b|\bfoot\b|landing gear|\bskids?\b|起落架|[腳脚]架'}

def hints(text):
    return [k for k,p in WORDS.items() if re.search(p,text or '',re.I)]

def guide(result,prior=(),text='',earlier=()):
    """Offer the findings a farmer can confirm, most relevant to the photo or report first."""
    from workflow import KB,intact
    def cite(s):
        return dict(s,document=KB['documents'][s['doc']]['title'])
    heard=hints(text) or [h for h in earlier if h in WORDS]
    signs=set(result['agreed'])|set(result['review'])|set(prior)
    parts={result['component'],result['state'].get('component')}
    rules=[]
    for r in GUIDE['rules']:
        sources={m:cite(s) for m,s in r['sources'].items() if intact(s['doc'])}
        if sources:
            rules.append(dict(id=r['id'],level=r['level'],finding=r['finding'],do=r['do'],sources=sources,
                suspected=bool(r['id'] in heard or signs&set(r['signs']) or parts&set(r['components']))))
    direct={m:cite(dict(doc=c['doc'],page=c['page'],printed=c['printed'],quote=c['quote']))
            for c in KB['guidance'].values() for m in c['models'] if m in ('T40','T50') and intact(c['doc'])}
    support={m:{k:cite(s) for k,s in v.items() if intact(s['doc'])} for m,v in GUIDE['support'].items()}
    model=result['state'].get('model')
    return dict(version=GUIDE['version'],hints=heard,model=model if model not in (None,'','Unknown') else None,
                battery=result['recommendation']['reason']=='battery',
                rules=rules,direct=direct,support=support,authorised=False)
