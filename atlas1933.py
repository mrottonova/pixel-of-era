"""Generate the independent scenario's indexed ownership grid and RGB flags.
Historical Basemaps, André Ourednik et al., GPL-3.0. See public/atlas1933.txt.
"""
import base64, collections, itertools, json, re, sys
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent/'imaging'))
from PIL import Image,ImageDraw
out=root/'public'
W,H=675,500
bits=base64.b64decode(re.search(rb'const encodedMask = "([^"]+)"',(out/'pixel_map.js').read_bytes())[1])
land=Image.frombytes('1',(W*H,1),bits).convert('L').tobytes()
def xy(x,y):
    return 346.65+(x-10)*9.6175,207.25+(50-y)*9.615
# Capital coordinates; source feature numbers >=1000 refer to the 1938 layer.
states=[
('DE','Almanya','858d97',13.405,52.52,[72,8]),
('GB','Birleşik Krallık','cc777d',-.13,51.51,[186,20,*range(22,41),116,113]),
('FR','Fransa','7197ce',2.35,48.86,[187,140,141,142,88,89,46]),
('IT','İtalya','73aa7a',12.5,41.9,[52,48,117,197,0,1,2,3,192,193]),
('SU','Sovyetler Birliği','bd5956',37.62,55.75,[1143,74,77]),
('TR','Türkiye','dc8c69',32.86,39.93,[1049,194,195]),
('PL','Polonya','df9bb2',21.01,52.23,[9]),
('CZ','Çekoslovakya','7eb9cf',14.42,50.08,[78]),
('AT','Avusturya','dfd7ad',16.37,48.2,[120]),
('HU','Macaristan','93b667',19.04,47.5,[81]),
('RO','Romanya','e8ba51',26.1,44.43,[79]),
('YU','Yugoslavya','8981b9',20.46,44.81,[96]),
('GR','Yunanistan','62a8d4',23.73,37.98,[199,4,5,6]),
('BG','Bulgaristan','89b99c',23.32,42.7,[95]),
('AL','Arnavutluk','bb5a6b',19.82,41.33,[145]),
('ES','İspanya','e0ae60',-3.7,40.42,[146,86,87,201]),
('PT','Portekiz','59a586',-9.14,38.72,[144]),
('IE','İrlanda Özgür Devleti','79ba78',-6.26,53.35,[1043]),
('NL','Hollanda','e68e4d',4.9,52.37,[121]),
('BE','Belçika','e6c456',4.35,50.85,[147]),
('LU','Lüksemburg','98c9db',6.13,49.61,[189]),
('CH','İsviçre','bf6864',7.45,46.95,[188]),
('DK','Danimarka','c87863',12.57,55.68,[18,21]),
('IS','İzlanda','8aabc4',-21.94,64.15,[152]),
('NO','Norveç','cc8275',10.75,59.91,[100]),
('SE','İsveç','77a6cd',18.07,59.33,[98,53,54]),
('FI','Finlandiya','adc6bc',24.94,60.17,[99]),
('EE','Estonya','88aaca',24.75,59.44,[151]),
('LV','Letonya','c37d77',24.1,56.95,[150]),
('LT','Litvanya','d4bf67',23.9,54.9,[149]),
('EG','Mısır','95b57d',31.24,30.04,[115]),
('IQ','Irak','ab937b',44.37,33.32,[45]),
('SA','Suudi Arabistan','8bae81',46.72,24.71,[41,42,43,44,1097]),
('DA','Danzig','cc8486',18.65,54.35,[7]),
('SR','Saar','a5c4cc',7,49.23,[]),
('MA','Fas','bc6264',-6.84,34.02,[]),
('DZ','Cezayir','81b489',3.06,36.75,[]),
('TN','Tunus','db8a74',10.18,36.81,[]),
('LY','Libya','bbae66',13.19,32.89,[]),
('SD','Sudan','be8469',32.53,15.5,[]),
('MR','Moritanya','739d90',-15.96,18.08,[]),
('ML','Mali','ce9e72',-8,12.6,[]),
('NE','Nijer','d9c183',2.12,13.51,[]),
('TD','Çad','907f9c',15.06,12.11,[]),
('EH','Batı Sahra','b29479',-13.2,27.15,[])]
src=[json.loads((root/f'world_{y}.geojson').read_text('utf8'))['features'] for y in [1930,1938]]
keys={s[0]:i for i,s in enumerate(states,1)}
grid=Image.new('L',(W*4,H*4))
d=ImageDraw.Draw(grid)
def polygon(code,points):
    d.polygon([(round(a*4),round(b*4)) for x,y,*_ in points for a,b in [xy(x,y)]],fill=keys[code])
for code in 'SU SA IQ GB FR DE IT TR DK ES EG PL CZ AT HU RO YU GR BG AL PT IE NL BE LU CH IS NO SE FI EE LV LT DA'.split():
    for n in states[keys[code]-1][-1]:
        g=src[n//1000][n%1000]['geometry']
        for p in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
            if any(-27<x<45 and 18<y<73 for x,y,*_ in p[0]):polygon(code,p[0])
# Saar mandate, Memel, Vilnius, southern Dobruja, Hatay mandate, Transjordan,
# Italian Dodecanese and British Malta. Tiny enclaves are necessarily approximate.
for code,poly in [
 ('SR',[(6.35,49.54),(6.9,49.62),(7.39,49.41),(7.28,49.13),(6.78,49.15)]),
 ('LT',[(20.9,55.29),(21.6,55.1),(21.9,55.4),(21.4,55.93),(20.8,55.91)]),
 ('PL',[(25,54.55),(25.1,54.96),(26.3,55.47),(26.9,54.4),(25.5,54.1)]),
 ('RO',[(26.6,44.03),(27.28,43.69),(27.8,43.46),(28.6,43.35),(29,44.31),(27.45,44.31)]),
 ('FR',[(35.75,36.94),(36.23,36.85),(36.68,36.4),(36.32,35.82),(35.6,35.87)]),
 ('GB',[(35.55,32.7),(36.8,32.33),(39,33.36),(39.25,32.35),(37,31.5),(38,30.5),(35.1,29.4),(34.95,29.5)]),
 ('IT',[(27.69,36.5),(28.28,36.49),(28.3,35.83),(27.7,35.84)]),
 ('GB',[(13.9,35.6),(14.8,35.6),(14.8,36.2),(13.9,36.2)]),
 ('GB',[(-5.41,36.1),(-5.28,36.1),(-5.28,36.21),(-5.41,36.21)])]:polygon(code,poly)
# Requested alternate-history exception: replace the entire Turkish outline,
# including Hatay and the northeastern border, with Natural Earth 1:50m.
modern=json.loads((root/'modern.geojson').read_text('utf8'))['features']
overrides=dict(TUR='TR',MAR='MA',DZA='DZ',TUN='TN',LBY='LY',SDN='SD',MRT='MR',MLI='ML',NER='NE',TCD='TD',SAH='EH')
for f in modern:
    code=overrides.get(f['properties']['ADM0_A3'])
    if not code:continue
    g=f['geometry']
    for p in g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]:
        polygon(code,p[0])
ids=bytearray(a if b else 0 for a,b in zip(grid.resize((W,H),0).tobytes(),land))
todo=collections.deque(i for i,v in enumerate(ids) if v)
while todo:
    i=todo.popleft()
    for j in [i-1,i+1,i-W,i+W]:
        if 0<=j<len(ids) and abs(j%W-i%W)<=1 and land[j] and not ids[j]:
            ids[j]=ids[i];todo.append(j)
for i,l in enumerate(land):
    if l and not ids[i]:
        x,y=i%W,i//W
        for r in range(1,200):
            found=[ids[b*W+a] for b in range(max(0,y-r),min(H,y+r+1)) for a in range(max(0,x-r),min(W,x+r+1)) if ids[b*W+a]]
            if found:ids[i]=collections.Counter(found).most_common()[0][0];break
def flag(c):
    colors={'r':'#ce2639','w':'#ffffff','k':'#171924','b':'#173e94','y':'#ffd047','g':'#00814d','a':'#62a9db','o':'#ef842c','p':'#712778','m':'#93263a'}
    im=Image.new('RGB',(30,15),colors['r']);f=ImageDraw.Draw(im)
    def rect(x,y,u,v,h):f.rectangle((x,y,u,v),colors[h])
    def line(points,h,n=1):f.line(points,colors[h],n)
    def cross(x,y,h,n,w=30,t=15):
        rect(x-n//2,0,x+n//2,t-1,h);rect(0,y-n//2,w-1,y+n//2,h)
    def moon(x,y,r,h):
        f.ellipse((x-r,y-r,x+r,y+r),'white');f.ellipse((x-r+2,y-r+1,x+r+1,y+r-1),colors[h])
    bands=dict(DE='kwr',PL='wr',AT='rwr',HU='rwg',BG='wgr',YU='bwr',ES='ryp',NL='rwb',LU='rwa',EE='akw',LT='ygr',LV='mmwmm',CZ='wr',IQ='kwg',SR='bwk')
    for i,h in enumerate(bands.get(c,'')):
        n=len(bands[c]);rect(0,15*i//n,29,15*(i+1)//n-1,h)
    for i,h in enumerate(dict(FR='bwr',IT='gwr',RO='byr',IE='gwo',BE='kyr',ML='gyr',TD='byr').get(c,'')):rect(i*10,0,i*10+9,14,h)
    if c=='MA':line([(15,2),(19,12),(9,6),(21,6),(11,12),(15,2)],'g')
    if c=='DZ':rect(0,0,14,14,'g');rect(15,0,29,14,'w');f.arc((10,3,19,11),55,305,colors['r'],2);rect(16,7,17,8,'r')
    if c=='TN':f.ellipse((10,2,20,12),'white');f.arc((12,4,18,10),60,300,colors['r'],2);rect(16,7,16,7,'r')
    if c=='LY':rect(0,4,29,10,'k');rect(0,11,29,14,'g');moon(14,7,3,'k');rect(17,7,17,7,'w')
    if c=='MR':rect(0,0,29,14,'g');f.arc((9,1,21,11),0,180,colors['y'],2);rect(14,4,16,6,'y')
    if c=='NE':rect(0,0,29,4,'o');rect(0,5,29,9,'w');rect(0,10,29,14,'g');f.ellipse((13,5,17,9),colors['o'])
    if c in ('SD','EH'):
        rect(0,0,29,4,'k' if c=='EH' else 'r');rect(0,5,29,9,'w');rect(0,10,29,14,'g' if c=='EH' else 'k')
        f.polygon([(0,0),(10,7),(0,14)],colors['r' if c=='EH' else 'g'])
        if c=='EH':f.arc((14,5,18,9),50,310,colors['r'])
    if c in ('NO','DK','FI','SE','IS'):
        a,b,z=dict(NO='rwb',DK='rww',FI='wbb',SE='byy',IS='bwr')[c]
        rect(0,0,29,14,a);cross(10,7,b,5 if b!=z else 3);cross(10,7,z,3)
    if c=='GB':
        rect(0,0,29,14,'b')
        for n,h in [(3,'w'),(1,'r')]:
            for y in [0,14]:line([(0,y),(29,14-y)],h,n)
        cross(14,7,'w',5);cross(14,7,'r',3)
    if c=='CZ':f.polygon([(0,0),(14,7),(0,14)],colors['b'])
    if c=='IT':rect(12,4,17,10,'b');rect(13,5,16,9,'r');rect(14,5,15,9,'w');rect(13,7,16,7,'w')
    if c=='CH':rect(13,2,16,12,'w');rect(9,6,20,8,'w')
    if c=='TR':moon(11,7,5,'r');f.text((17,3),'*','white')
    if c=='EG':
        rect(0,0,29,14,'g');moon(13,7,5,'g')
        for i,j in [(15,5),(15,9),(18,7)]:rect(i,j,i,j,'w')
    if c=='SU':
        line([(3,4),(8,9)],'y');line([(2,6),(5,3)],'y');f.arc((1,2,9,9),280,155,colors['y']);rect(5,1,5,1,'y')
    if c=='GR':rect(0,0,29,14,'b');cross(14,7,'w',3)
    if c=='PT':rect(0,0,11,14,'g');f.ellipse((9,4,15,10),colors['y']);rect(11,5,13,8,'w')
    if c=='AL':
        for x in [1,-1]:
            for y in range(4,10,2):line([(14,8),(14+6*x,y)],'k',2)
            line([(14,7),(14+2*x,3),(14+4*x,3)],'k',2)
        rect(13,7,15,12,'k')
    if c=='IQ':
        f.polygon([(0,0),(8,4),(8,10),(0,14)],colors['r'])
        for y in [5,9]:rect(4,y,5,y,'w')
    if c=='SA':
        rect(0,0,29,14,'g');rect(0,0,3,14,'w');rect(9,9,23,9,'w')
        for x in range(9,24,2):rect(x,3+x%3,x,6,'w')
        rect(9,6,23,6,'w')
    if c=='DA':
        for y in (5,11):rect(6,y-2,6,y+2,'w');rect(4,y,8,y,'w')
        rect(4,0,8,1,'y')
    return base64.b64encode(im.tobytes()).decode()
countries=[]
administrations={'MA':'FR','DZ':'FR','TN':'FR','LY':'IT','SD':'GB','EG':'GB',
                 'MR':'FR','ML':'FR','NE':'FR','TD':'FR','EH':'ES'}
for i,(code,name,color,lon,lat,_) in enumerate(states,1):
    if code in administrations:color=states[keys[administrations[code]]-1][2]
    x,y=xy(lon,lat)
    cells=[k for k,v in enumerate(ids) if v==i]
    cap=min(cells,key=lambda k:(k%W-x)**2+(k//W-y)**2)
    countries.append(dict(id=i,code=code,name=name,color='#'+color,cap=cap,flag=flag(code),size=len(cells)))
    print(code,len(cells),cap%W,cap//W)
runs=[[key,len(list(run))] for key,run in itertools.groupby(ids)]
(out/'atlas1933.json').write_text(json.dumps(dict(countries=countries,runs=runs),ensure_ascii=False,separators=(',',':')),encoding='utf8')
preview=Image.frombytes('P',(W,H),bytes(ids))
preview.putpalette(bytes.fromhex('1f3f55'+''.join(s[2] for s in states)))
preview.save(root/'atlas-preview.png')
