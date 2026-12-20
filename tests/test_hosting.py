import json,os,sys,threading,unittest,http.client
from pathlib import Path
from unittest.mock import patch
import _path
sys.path.insert(0,str(Path(__file__).parent.parent))
import app,hosting,workflow
from http.server import ThreadingHTTPServer

ONLINE=dict(VERCEL='1',FYP_ACCESS_CODE='test-code-123')

class Hosting(unittest.TestCase):
    def setUp(self):
        self.server=ThreadingHTTPServer(('127.0.0.1',0),app.Handler)
        threading.Thread(target=self.server.serve_forever,daemon=True).start()
        self.addCleanup(self.server.server_close);self.addCleanup(self.server.shutdown)
        quiet=patch.object(app.Handler,'log_message',lambda *a:None);quiet.start();self.addCleanup(quiet.stop)
        for name,most,seconds in (('VISITOR',40,600),('EVERYONE',300,86400),('WRONG',8,600)):
            fresh=patch.object(hosting,name,hosting.Limit(most,seconds));fresh.start();self.addCleanup(fresh.stop)
        pause=patch.object(app.time,'sleep');pause.start();self.addCleanup(pause.stop)
        nofile=patch.object(hosting,'ENV',Path('missing.env'));nofile.start();self.addCleanup(nofile.stop)

    def ask(self,path,body=None,host='demo.example',origin='https://demo.example',cookie=None):
        c=http.client.HTTPConnection('127.0.0.1',self.server.server_port,timeout=5)
        head={'Host':host,**({'Cookie':cookie} if cookie else {})}
        if body is not None:head.update({'Origin':origin,'Content-Type':'application/json'})
        c.request('GET' if body is None else 'POST',path,None if body is None else json.dumps(body),head)
        r=c.getresponse();data=r.read();c.close()
        return r,data

    def test_online_ai_needs_the_code(self):
        with patch.dict(os.environ,ONLINE),patch.object(app.diagnostics,'run',return_value={'ok':1}) as run:
            self.assertEqual(self.ask('/')[0].status,200)
            self.assertEqual(json.loads(self.ask('/access')[1]),{'open':False})
            for path in ('/v4','/v3','/ask','/dispatch','/visual','/suggest','/assess','/screen'):
                self.assertEqual(self.ask(path,{'consent':True})[0].status,401,path)
            self.assertEqual(self.ask('/v4',{'consent':True},cookie='fyp_access=wrong')[0].status,401)
            self.assertEqual(self.ask('/access',{'code':'wrong-code'})[0].status,401)
            self.assertEqual(self.ask('/access',{'code':None})[0].status,401)
            run.assert_not_called()
            r,_=self.ask('/access',{'code':'test-code-123'})
            held=r.getheader('Set-Cookie')
            self.assertNotIn('test-code-123',held);self.assertIn('HttpOnly',held);self.assertIn('Secure',held)
            self.assertEqual(self.ask('/v4',{'consent':True},cookie=held.split(';')[0])[0].status,200)
            self.assertEqual(self.ask('/v4',{'consent':True},cookie=held.split(';')[0],origin='https://other.example')[0].status,403)

    def test_online_limits(self):
        with patch.dict(os.environ,ONLINE),patch.object(app.diagnostics,'run',return_value={'ok':1}) as run:
            cookie='fyp_access='+hosting.token()
            seen=[self.ask('/v4',{'consent':True},cookie=cookie)[0].status for _ in range(42)]
            self.assertEqual(seen,[200]*40+[429]*2);self.assertEqual(run.call_count,40)
            tries=[self.ask('/access',{'code':'wrong-code'})[0].status for _ in range(9)]
            self.assertEqual(tries,[401]*8+[429])
            self.assertEqual(self.ask('/access',{'code':'test-code-123'})[0].status,429)

    def test_limit_window_and_total(self):
        limit=hosting.Limit(2,10)
        with patch.object(hosting.time,'time',return_value=100):
            self.assertEqual([limit.take('a'),limit.take('a'),limit.take('a'),limit.take('b')],[True,True,False,True])
        with patch.object(hosting.time,'time',return_value=111):
            self.assertTrue(limit.take('a'))

    def test_case_trace_is_locked_too(self):
        with patch.dict(os.environ,ONLINE):
            c=http.client.HTTPConnection('127.0.0.1',self.server.server_port,timeout=5)
            c.request('GET','/events',headers={'X-Case':'0'*36});self.assertEqual(c.getresponse().status,403);c.close()

    def test_missing_or_short_code_stays_locked(self):
        for value in ('','short'):
            with patch.dict(os.environ,{**ONLINE,'FYP_ACCESS_CODE':value}):
                self.assertEqual(self.ask('/access',{'code':value})[0].status,401)
                self.assertEqual(self.ask('/v4',{'consent':True},cookie='fyp_access='+hosting.token())[0].status,401)

    def test_online_manuals_open_from_the_publisher(self):
        with patch.dict(os.environ,ONLINE):
            r,_=self.ask('/p100.pdf')
            self.assertEqual((r.status,r.getheader('Location')),(302,app.KB['documents']['p100']['url']))
            self.assertTrue(workflow.intact('pro'));self.assertFalse(workflow.intact('other'))
            self.assertEqual(self.ask('/.env')[0].status,404)

    def test_local_app_is_unchanged(self):
        with patch.dict(os.environ):
            os.environ.pop('VERCEL',None)
            self.assertEqual(self.ask('/')[0].status,403)
            self.assertEqual(json.loads(self.ask('/access',host=app.ORIGIN[7:])[1]),{'open':True})

if __name__=='__main__':unittest.main()
