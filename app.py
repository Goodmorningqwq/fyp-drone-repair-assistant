"""Loopback-only prototype. Explicit allowlist prevents serving credentials."""
import json, webbrowser, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'core'))
import diagnostics,base64,hosting,time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from engine import KB,GATES,TIMES
from execution import assess,PROFILES,CAAC
from conversation import turn
from photo_check import compare
from workflow import process
import v4
import questions
import dispatch
from providers import PROFILES as PROVIDERS

ROOT=Path(__file__).parent
HOST='127.0.0.1'
PORT=8765
ORIGIN=f'http://{HOST}:{PORT}'
FILES={'/':('index.html','text/html'),'/farm.js':('farm.js','text/javascript'),'/why.js':('why.js','text/javascript'),'/progress.js':('progress.js','text/javascript'),'/people.js':('people.js','text/javascript'),
       '/farm.css':('farm.css','text/css'),'/technician':('technician.html','text/html'),
       '/ui.js':('ui.js','text/javascript'),'/style.css':('style.css','text/css')}
FILES['/index.html']=FILES['/farmer.html']=FILES['/']
FILES.update({'/debug':('debug.html','text/html'),'/debug.js':('debug.js','text/javascript')})
for doc in KB['documents']:
    FILES[f'/{doc}.pdf']=(f'sources/{doc}.pdf','application/pdf')

# These requests use the paid AI service.
AI={'/v3','/v4','/ask','/dispatch','/visual','/suggest'}
# The default queue of 5 drops connections when a page asks for all its files at once.
ThreadingHTTPServer.request_queue_size=128

class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # pythonw has no stderr. Avoid retaining per-case request logs.
        if sys.stderr is not None:
            super().log_message(format,*args)

    def trusted(self):
        """The local app answers its own address only. Online, the hosting service sets the address."""
        return hosting.hosted() or self.headers.get('Host')==ORIGIN[7:]

    def visitor(self):
        # The hosting service sets this header itself, so a visitor cannot fake it.
        return self.headers.get('X-Real-Ip') or self.client_address[0]

    def same_site(self):
        here='https://'+(self.headers.get('Host') or '') if hosting.hosted() else ORIGIN
        return self.headers.get('Origin')==here

    def reply(self,data,mime='application/json',code=200,extra=()):
        if not isinstance(data,bytes):
            data=json.dumps(data).encode()
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('X-Frame-Options','SAMEORIGIN')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Robots-Tag','noindex')
        self.send_header('Referrer-Policy','same-origin')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'self'; base-uri 'none'")
        for name,value in extra:
            self.send_header(name,value)
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self.trusted():
            return self.send_error(403)
        if self.path=='/access':
            return self.reply(dict(open=hosting.unlocked(self.headers.get('Cookie'))))
        if self.path.split('?')[0]=='/ready.gif':
            return self.reply(base64.b64decode('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='),'image/gif')
        if self.path=='/events':
            case=self.headers.get('X-Case')
            if not diagnostics.valid(case) or not hosting.unlocked(self.headers.get('Cookie')):
                return self.send_error(403)
            return self.reply(diagnostics.read(case))
        if self.path=='/profiles':
            return self.reply(PROVIDERS)
        if self.path=='/technicians':
            return self.reply(dispatch.INDEX)
        if self.path=='/kb':
            return self.reply(dict(**KB,gates=GATES,times=TIMES,profiles=PROFILES,caac=CAAC))
        if self.path not in FILES:
            return self.send_error(404)
        path,mime=FILES[self.path]
        if path.startswith('sources/') and hosting.hosted():
            # Online, the manual opens from its publisher.
            return self.reply(b'',mime,302,[('Location',KB['documents'][Path(path).stem]['url'])])
        self.reply((ROOT/('' if path.startswith('sources/') else 'web')/path).read_bytes(),mime)

    def do_POST(self):
        if (not self.trusted() or not self.same_site()
            or self.headers.get_content_type()!='application/json'):
            return self.send_error(403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=6000000:
                return self.send_error(413)
            data=json.loads(self.rfile.read(size))
            if self.path=='/access':
                if hosting.WRONG.full(self.visitor()):
                    return self.reply({'open':False},code=429)
                if not hosting.accepts(data.get('code')):
                    hosting.WRONG.take(self.visitor())
                    time.sleep(1)
                    return self.reply({'open':False},code=401)
                return self.reply({'open':True},extra=[('Set-Cookie',f'{hosting.COOKIE}={hosting.token()}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict')])
            if not hosting.unlocked(self.headers.get('Cookie')):
                return self.reply({'error':'Enter the access code.'},code=401)
            if hosting.hosted() and self.path in AI and not (hosting.VISITOR.take(self.visitor()) and hosting.EVERYONE.take('all')):
                return self.reply({'error':'Too many requests. Wait a few minutes.'},code=429)
            if self.path in ('/v3','/v4') and data.get('consent') is True:
                return self.reply(diagnostics.run(self.headers.get('X-Case'),bool(data.get('image')),v4.process if self.path=='/v4' else process,data,True))
            if self.path=='/ask' and data.get('consent') is True:
                return self.reply(diagnostics.run(self.headers.get('X-Case'),False,questions.ask,data,kind='Question'))
            if self.path=='/screen':
                return self.reply(dispatch.screened(data))
            if self.path=='/dispatch' and data.get('consent') is True:
                return self.reply(diagnostics.run(self.headers.get('X-Case'),False,dispatch.choose,data,kind='Dispatch'))
            if self.path=='/visual' and data.get('consent') is True:
                return self.reply(diagnostics.run(self.headers.get('X-Case'),True,compare,data['image']))
            if self.path=='/assess':
                result=assess(data)
                diagnostics.policy_event(self.headers.get('X-Case'),result)
                return self.reply(result)
            if self.path=='/suggest' and data.get('consent') is True:
                return self.reply(diagnostics.run(self.headers.get('X-Case'),False,turn,data))
        except Exception:
            return self.reply({'error':'Request failed. Continue manually.'},code=400)
        self.send_error(403)

if __name__=='__main__':
    if '--open' in sys.argv or '--serve' in sys.argv:
        from urllib.request import urlopen
        try:
            with urlopen(ORIGIN+'/index.html',timeout=1) as existing:
                if existing.read(100000)==(ROOT/'web'/'index.html').read_bytes():
                    if '--open' in sys.argv:
                        webbrowser.open(ORIGIN)
                    sys.exit(0)
        except OSError:
            pass
    with ThreadingHTTPServer((HOST,PORT),Handler) as server:
        print(ORIGIN,flush=True)
        if '--open' in sys.argv:
            webbrowser.open(ORIGIN)
        server.serve_forever()
