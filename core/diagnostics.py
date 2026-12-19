"""Short-lived case traces. Do not log inputs, headers or private reasoning."""
import re,time,threading
from collections import deque
from chat import ask, MODEL, EFFORT
from photo_check import ANGLES

_lock=threading.Lock()
_events=deque(maxlen=160)

def valid(case):
    return bool(re.fullmatch(r'[a-f0-9-]{36}',case or ''))

def read(case):
    with _lock:
        while _events and time.time()-_events[0]['start']>1800:
            _events.popleft()
        return [dict(row) for row in _events if row['case']==case]

def run(case,photo,operation,data,v3=False,kind=None):
    if not valid(case):
        return operation(data)
    row=dict(case=case,start=time.time(),kind=kind or ('Photo' if photo else 'Text'),model=MODEL,
             effort=EFFORT,status='Running',calls=[])
    with _lock:
        _events.append(row)
    def traced(history,name={'Question':'Follow-up question','Dispatch':'Technician choice'}.get(kind,'Text extraction')):
        if photo and not v3:
            name=['Whole image','Edges and wiring'][ANGLES.index(history[-1]['content'][0]['text'])]
        started=time.time()
        call=dict(name=name,start=started,status='Running')
        def update(**fields):
            nonlocal call
            with _lock:
                previous=call
                call=dict(call,**fields)
                row['calls']=[c for c in row['calls'] if c is not previous]+[call]
        update()
        try:
            answer=ask(history,observe=update)
            update(status='Received',elapsed=round(time.time()-started,2))
            return answer
        except Exception as exc:
            update(status='Failed',error=type(exc).__name__,http=getattr(exc,'code',None),
                   elapsed=round(time.time()-started,2))
            raise
    def stage(name,value):
        with _lock:
            row['steps']={**row.get('steps',{}),name:value}
    def invoke(name,job):
        try:
            return job(lambda messages:traced(messages,name))
        except Exception as exc:
            stage(name+' error',type(exc).__name__)
            raise
    try:
        if v3:
            row.update(version=4 if operation.__module__=='v4' else 3,hasText=bool(data.get('text')),steps={})
            result=operation(data,run=invoke,stage=stage)
            summary={k:result[k] for k in ['state','component','areas','agreed','review','errors','status','warning']}
            status='Partial' if result['errors'] else 'Completed'
        elif kind:
            result=operation(data,call=traced)
            summary=result
            status='Completed'
        elif photo:
            result=operation(data,call=traced)
            summary={k:result[k] for k in ['completed','agreed','review']}
            status=['Failed','Partial','Completed'][result['completed']]
        else:
            result=operation(data,call=traced)
            summary={k:result[k] for k in ['component','state','question']}
            status='Completed'
        with _lock:
            row.update(status=status,result=summary,elapsed=round(time.time()-row['start'],2))
        return result
    except Exception as exc:
        with _lock:
            row.update(status='Failed',error=type(exc).__name__,elapsed=round(time.time()-row['start'],2))
        raise

def policy_event(case,result):
    if valid(case):
        with _lock:
            _events.append(dict(case=case,start=time.time(),kind='Technician',status='Completed',
                model='Local policy engine',elapsed=0,calls=[],steps={'Regulatory check':result['policy']},
                result=result['trace']))
