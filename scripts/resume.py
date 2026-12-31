"""Optional: rebuild with ReportLab from the same data used on the website."""
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
import json,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
data=json.loads((root/'src/data/portfolio.json').read_text())
c=Canvas(str(root/'public/resume/Lasya-G-Priya.pdf'),pagesize=A4)
c.setTitle(data['name']+' | '+data['role'])
c.setAuthor(data['name'])
teal='#006c72'
navy='#0a2944'
ink='#18384b'
def line(text,x=39,size=10.5,font='Helvetica',col=ink,h=14.5,w=517):
 global y
 c.setFillColor(HexColor(col)); c.setFont(font,size)
 for row in simpleSplit(text,font,size,w):
  c.drawString(x,y,row);y-=h
def section(name):
 global y
 y-=10
 line(name.upper(),size=11,font='Helvetica-Bold',col=teal,h=5)
 c.setStrokeColor(HexColor('#a1c7c9'));c.line(39,y,556,y);y-=14
def item(s):
 global y
 c.setFillColor(HexColor(teal));c.circle(42,y+3,1.5,fill=1,stroke=0)
 line(s,51,w=503)
y=797
line(data['name'],size=24,font='Helvetica-Bold',col=navy,h=20)
line(data['role'],size=13,font='Helvetica-Bold',col=teal,h=17)
co=data['contact']
for x,label,url in [(39,co['email'],'mailto:'+co['email']),(179,co['phone'],'tel:'+co['phone'].replace(' ','')),(274,'LinkedIn',co['linkedin']),(331,'GitHub',co['github']),(460,co['location'],'')]:
 c.setFont('Helvetica',9.5);c.setFillColor(HexColor(ink));c.drawString(x,y,label)
 if url:c.linkURL(url,(x,y-3,x+c.stringWidth(label,'Helvetica',9.5),y+10),relative=1)
y-=14
line(data['intro'],size=10)
section('Skills')
for i in [[0,1],[2,3],[4],[5,7],[6]]:
 a=[data['skills'][j] for j in i]
 labels=['Languages and frontend','Backend and databases','Frameworks and libraries','Tools and systems','AI tools']
 names=list(dict.fromkeys(t for b in a for t in b[1:]))
 c.setFont('Helvetica-Bold',9.5);c.drawString(39,y,labels[[0,2,4,5,6].index(i[0])])
 line(', '.join(names),168,9.6,w=390)
section('Experience')
e=data['experience']
line(e['title']+'    |    '+e['company']+'    |    '+e['dates'],font='Helvetica-Bold',col=navy,h=15)
for t in e['details']:item(t)
section('Projects')
for p in data['projects']:
 line(p['title']+'    |    '+p['date'],font='Helvetica-Bold',col=navy,h=13)
 line(', '.join(p['stack']),size=9.5,col=teal,h=12)
 item(p['summary'])
 if 'publication' in p:line('Published in IRJAEM, Vol. 04, Issue 09, September 2025.',51,9.5,h=12)
 y-=3
section('Education')
for degree,field,school,date,grade in data['education']:
 line(degree+(' in ' if degree.startswith('Bachelor') else '  |  ')+field+'    |    '+grade,font='Helvetica-Bold')
 line(school+'    |    '+date,h=15)
section('Certifications')
for name,issuer in data['certifications']:item(name+('  |  '+issuer if issuer else ''))
print('Bottom margin', y);assert y>15
c.save()
