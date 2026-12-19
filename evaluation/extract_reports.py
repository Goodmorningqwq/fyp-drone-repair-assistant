from _path import ROOT,RESULTS
from pathlib import Path
from pypdf import PdfReader
from PIL import Image,ImageDraw
root=ROOT/'sources'
images=[]
for code,f in [('A','AA2024-6-2-JU32367E6C22'),('B','keika20250529-JU323659D902'),('C','JTSB')]:
 for n,page in enumerate(PdfReader(root/(f+'.pdf')).pages,1):
  for j,item in enumerate(page.images):
   img=item.image.convert('RGB')
   if img.width<150:continue
   name=f'{code}{n}-{j}'
   print(name,img.size)
   img.save(root/(name+'.jpg'),quality=96)
   img.thumbnail((210,135))
   images.append((name,img))
sheet=Image.new('RGB',(660,160*((len(images)+2)//3)),'white')
for i,(name,img) in enumerate(images):
 x=i%3*220;y=i//3*160
 sheet.paste(img,(x,y))
 ImageDraw.Draw(sheet).text((x,y+136),name,fill='black')
sheet.save(root/'reports-preview.jpg')
