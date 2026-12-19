"""Run with pypdfium2 installed. Offline edition and page verification."""
from _path import ROOT,RESULTS
import hashlib, json, re
from pathlib import Path
import pypdfium2 as pdf

base = ROOT
kb = json.loads((base/'data'/'oem.json').read_text(encoding='utf8'))
def normal(s):
    return re.sub(r'\s+', '', s).lower()

guide = json.loads((base/'data'/'repairs.json').read_text(encoding='utf8'))
repairs = [s for group in [*(r['sources'] for r in guide['rules']),*guide['support'].values()] for s in group.values()]
for case in [*kb['cases'].values(),*kb['guidance'].values(),*repairs]:
    doc = case['doc']
    path = base/'sources'/(doc+'.pdf')
    with path.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest().upper() != kb['documents'][doc]['sha256']:
            raise ValueError(path)
    with pdf.PdfDocument(str(path)) as pages:
        for item in [case]+([case['guard']] if 'guard' in case else []):
            p = pages[item['page']-1]
            if normal(item['quote']) not in normal(p.get_textpage().get_text_range()):
                raise ValueError(item)
            print(doc, item['page'], 'verified')
