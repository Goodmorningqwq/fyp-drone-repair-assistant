"""Isolated compatibility check. Only a synthetic chart and two claims go to the gateway."""
import os
os.environ['RAGAS_DO_NOT_TRACK']='true'
import asyncio, json, sys, random
from pathlib import Path
import httpx, instructor, ragas
from openai import AsyncOpenAI
from ragas.llms import llm_factory
from ragas.metrics.collections import MultiModalFaithfulness
from verify_api import URL, MODEL, EFFORT, image_test

base=URL.rsplit('/',1)[0]
class Gateway(httpx.AsyncHTTPTransport):
    async def handle_async_request(self, req):
        if str(req.url)!=base+'/chat/completions':
            raise RuntimeError('Unexpected route')
        data=json.loads(req.content)
        if data['model']!=MODEL or 'data:image/png;base64,' not in str(data['messages']):
            raise RuntimeError('Missing image or model mismatch')
        for k in ('temperature','top_p','max_tokens'):
            data.pop(k,None)
        data.update(reasoning_effort=EFFORT,store=False)
        headers=dict(req.headers)
        headers.pop('content-length',None)
        safe=httpx.Request('POST',req.url,headers=headers,json=data,extensions=req.extensions)
        return await super().handle_async_request(safe)

async def check():
    key=next(s.split('=',1)[1].strip() for s in Path(__file__).with_name('.env').read_text(
        encoding='utf-8-sig').splitlines() if s.startswith('FYP_API_KEY='))
    random.seed(21)
    card=image_test()[0][1]['image_url']
    async with httpx.AsyncClient(transport=Gateway(),follow_redirects=False,timeout=60) as http:
        client=AsyncOpenAI(api_key=key,base_url=base,max_retries=0,http_client=http,
                           default_headers={'x-openai-actor-authorization':'local-image-extension'})
        judge=llm_factory(MODEL,client=client,mode=instructor.Mode.JSON)
        scorer=MultiModalFaithfulness(llm=judge)
        rows=[]
        for claim,expected in [('The image contains four vertical coloured bars.',1),
                               ('The photo shows a cracked UAV propeller.',0)]:
            r=await scorer.ascore(response=claim,retrieved_contexts=[card])
            rows.append(dict(claim=claim,expected=expected,score=r.value,reason=r.reason))
            print(expected,r.value,flush=True)
        Path(__file__).with_name('ragas-results.json').write_text(json.dumps(
            dict(version=ragas.__version__,model=MODEL,effort=EFFORT,results=rows),indent=2),encoding='utf8')

if __name__=='__main__':
    if '--live' not in sys.argv:
        sys.exit('Use --live for gateway evaluation.')
    try:
        asyncio.run(check())
    except Exception as exc:
        import traceback
        print(type(exc).__name__,[(t.name,t.lineno) for t in traceback.extract_tb(exc.__traceback__)[-5:]])
        sys.exit(1)
