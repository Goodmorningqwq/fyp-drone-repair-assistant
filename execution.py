"""Local policy gate for the technician workflow. Model output has no authority."""
from engine import decide, KB
from workflow import intact
import re

CAAC='https://xxgk.mot.gov.cn/2020/gz/202401/t20240103_3980656.html'
PROFILES={
 'small':('92.619(c)(2)–(3)','Small civil UAV. Check maintenance knowledge and type training or the licence provision.'),
 'standard':('92.619(c)(1),(3)','Medium or large, non-complex. Check type training or the licence provision.'),
 'complex':('92.619(c)(4)','Medium or large, complex. Verify relevant CCAR-145 organisational approval for each provider.'),
}

def assess(data):
    case=KB['cases'][data['case']]
    profile=data.get('reviewProfile','')
    evidence=data.get('reviewEvidence','')
    if not isinstance(evidence,str):
        raise ValueError('evidence')
    evidence=evidence.strip()
    source,note=PROFILES.get(profile,('',''))
    check=data.get('verification',{})
    if not isinstance(check,dict):
        raise ValueError('verification')
    record=dict(profile=profile,reference=evidence,clause=source,source=CAAC if source else '',
                document=case['doc'],rule=case['rule'],digest=KB['documents'][case['doc']]['sha256'],
                intact=intact(case['doc']),verification=check,
                note=note,scenario=data.get('sample') is True)
    issues=[]
    if not record['intact']:
        issues.append('The reviewed manual is missing or has changed. Verify the edition.')
    if data.get('handoffReview') and check.get('resolved') is not True:
        issues.append('Independently check the flagged or missing evidence before proceeding.')
    if not case.get('inspection') and data['case']!='battery':
        if profile not in PROFILES and profile!='external':
            issues.append('Identify the governing maintenance basis and task classification.')
        if check.get('rule')!=case['rule'] or check.get('revision')!=KB['version']:
            issues.append('Missing or stale rule reference. Reload the current register.')
        if not re.fullmatch(r'(?=.*[0-9])(?=.*[a-zA-Z])[A-Za-z0-9._/-]{5,80}',str(check.get('record',''))):
            issues.append('Supply a review record ID with letters and digits.')
        if check.get('verified') is not True or len(re.findall(r'\w',evidence))<12:
            issues.append('Verify the governing clause and document its applicability.')
        if profile in PROFILES and '92.619' not in evidence:
            issues.append('Reference the applicable provision of 92.619.')
        if not record['scenario'] and (str(check.get('record','')).upper().startswith('DEMO') or 'illustrative assumptions' in evidence.lower()):
            issues.append('Demonstration references cannot support a real case.')
    checked=dict(data)
    if issues:
        checked['confirmed']=False
    if profile=='complex':
        checked['sites']={}
        for name,site in data.get('sites',{}).items():
            item=dict(site)
            approval=item.get('organisation')
            if approval!='Yes':
                if item.get('permission')!='No':
                    item['permission']='No' if approval=='No' else 'Unknown'
            checked['sites'][name]=item
    result=decide(checked)
    if issues:
        result['reasons']=[r for r in result['reasons'] if not (
            r=='Confirm the evidence before allocation' and data.get('confirmed') is True)]
        result['reasons'].extend(issues)
    record['issues']=issues
    result['policy']=record
    result['trace']=[dict(stage='Source',value=case['rule'],page=case['printed'],verified=record['intact']),
                     dict(stage='Applicability',profile=profile,issues=issues),
                     dict(stage='Reported and checked facts',values=data.get('facts',{}),confirmed=data.get('confirmed') is True),
                     dict(stage='Task',value=result['action']),
                     dict(stage='Provider gates',values=result['sites']),
                     dict(stage='Elapsed time',value=result['ranking'])]
    for name,s in result['sites'].items():
        if profile=='complex' and checked['sites'].get(name,{}).get('organisation')!='Yes':
            s['reasons'].append('CCAR-145 approval excluded or unresolved')
    return result
