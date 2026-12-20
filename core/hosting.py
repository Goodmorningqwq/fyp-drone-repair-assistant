"""Settings, and the access code used when the app runs online (Vercel). The local app needs no code."""
import hashlib,hmac,os,threading,time
from http.cookies import CookieError,SimpleCookie
from pathlib import Path

ENV=Path(__file__).parent.parent/'.env'
COOKIE='fyp_access'
SHORTEST=8

class Limit:
    """Allow so many requests per visitor in a time window. Counts are kept in memory, one set per running server."""
    def __init__(self,most,seconds):
        self.most,self.seconds,self.seen,self.lock=most,seconds,{},threading.Lock()

    def full(self,who):
        with self.lock:
            return len(self.recent(who))>=self.most

    def take(self,who):
        """Count one request. False means the limit is reached."""
        with self.lock:
            if len(self.seen)>5000:
                self.seen={k:v for k in list(self.seen) if (v:=self.recent(k))}
            times=self.recent(who)
            if len(times)>=self.most:
                return False
            self.seen[who]=times+[time.time()]
            return True

    def recent(self,who):
        return [t for t in self.seen.get(who,[]) if time.time()-t<self.seconds]

# One full case uses about six AI requests.
VISITOR=Limit(40,600)
EVERYONE=Limit(300,86400)
WRONG=Limit(8,600)

def setting(name):
    """Read .env first, then the environment of the hosting service."""
    lines=ENV.read_text(encoding='utf-8-sig').splitlines() if ENV.exists() else []
    found=next((s.partition('=')[2].strip() for s in lines if s.startswith(name+'=')),'')
    return found or os.environ.get(name,'').strip()

def hosted():
    return bool(os.environ.get('VERCEL'))

def code():
    """Online, a missing or short code keeps the app locked."""
    value=setting('FYP_ACCESS_CODE')
    return value if len(value)>=SHORTEST else ''

def token():
    return hmac.new(code().encode(),b'fyp-access',hashlib.sha256).hexdigest()

def accepts(attempt):
    return bool(code()) and isinstance(attempt,str) and hmac.compare_digest(attempt.strip().encode(),code().encode())

def unlocked(cookies):
    if not hosted():
        return True
    try:
        held=SimpleCookie(cookies or '').get(COOKIE)
    except CookieError:
        return False
    return bool(code()) and held is not None and hmac.compare_digest(held.value.encode(),token().encode())
