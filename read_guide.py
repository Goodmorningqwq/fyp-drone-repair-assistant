from docx import Document
import glob,zipfile,io,re
z=zipfile.ZipFile(glob.glob('../../2026-27 Capstone*zip')[0])
for i,n in enumerate(z.namelist()[1:7]):
 d=Document(io.BytesIO(z.read(n)))
 print(i)
 for p in d.paragraphs+[p for t in d.tables for row in t.rows for c in row.cells for p in c.paragraphs]:
  if re.search('method|font|margins?|line spacing|typeface|paper|spacing|chapter|generative|artificial|AI tools|research design|approach',p.text,re.I):print(p.text.strip()[:440])
d=Document('../../FYP_Chapter2_MSG3_IEEE.docx')
print([p.text[:80] for p in d.paragraphs if p.style.name.startswith('Heading') or p.text.startswith('2.')])
print([p.text[:180] for p in d.paragraphs[-6:]])
print([p.text[:600] for p in d.paragraphs if 'MSG-3' in p.text][-3:])
