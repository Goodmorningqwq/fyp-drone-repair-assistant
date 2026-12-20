"""Put the app online with Vercel. The owner runs this, so the key goes straight from .env to their own account."""
import shutil,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'core'))
from hosting import ENV,SHORTEST,setting
PROJECT='fyp-drone-repair-assistant'

def vercel(*words,secret=None,must=True):
    """Secrets go in by standard input, so they never appear in a command line or on screen."""
    done=subprocess.run([shutil.which('npx'),'--yes','vercel@latest',*words],cwd=ROOT,
                        input=None if secret is None else secret.encode())
    if must and done.returncode:
        sys.exit('\nThis step did not work: vercel '+words[0]+'. Nothing after it was done.')
    return done.returncode==0

def main():
    if not shutil.which('npx'):
        sys.exit('Install Node.js first: https://nodejs.org')
    if not setting('FYP_API_KEY') or not setting('FYP_API_URL'):
        sys.exit('Fill in FYP_API_KEY and FYP_API_URL in .env first.')
    code=setting('FYP_ACCESS_CODE')
    while len(code)<SHORTEST or not code.isascii():
        code=input(f'\nChoose an access code for the website (at least {SHORTEST} letters or numbers): ').strip()
    if code!=setting('FYP_ACCESS_CODE'):
        old=ENV.read_text(encoding='utf-8-sig').splitlines()
        lines=[s for s in old if not s.startswith('FYP_ACCESS_CODE=')]
        ENV.write_text('\n'.join(lines+['FYP_ACCESS_CODE='+code])+'\n',encoding='utf8')
    print('\n1/4  Sign in to Vercel')
    if not vercel('whoami',must=False):
        vercel('login')
    print('\n2/4  Create or find the project')
    vercel('project','add',PROJECT,must=False)
    vercel('link','--yes','--project',PROJECT)
    # After this, every push to GitHub updates the website.
    vercel('git','connect','--yes',must=False)
    print('\n3/4  Save the settings as secrets')
    for name,value in (('FYP_API_KEY',setting('FYP_API_KEY')),('FYP_API_URL',setting('FYP_API_URL')),('FYP_ACCESS_CODE',code)):
        vercel('env','add',name,'--environment','production','--sensitive','--force','--yes',secret=value)
    print('\n4/4  Put the app online')
    vercel('deploy','--prod','--yes')
    print('\nDone. Open the address shown above and enter your access code.')

if __name__=='__main__':
    main()
