'use strict';
const plants=PXCore.INDUSTRY;
const towerArt=new Image();towerArt.src='assets/tower.png?v=3';
const hallArt=new Image(),townArt=new Image(),wideArt=new Image();
hallArt.src='assets/hall.png';townArt.src='assets/towns.png';wideArt.src='assets/wide.png';
const siteWidth=type=>plants[type]?.width||4;
const deckSite=u=>({id:u.id,owner:S.me,type:'carrier',cell:u.idx,hp:u.naval.hp,maxHp:u.naval.maxHp});
const gunArt=new Image();
gunArt.src='assets/artillery.png';
const plantSheet=type=>type==='foundry'?gunArt:type==='hangar'||type==='runway'?airArt:facilityArt;
const products=PXCore.PRODUCTS;
const arsenalArt=new Image(),gunnerArt=new Image();
arsenalArt.src='assets/arsenal.png?v=alignment2';
gunnerArt.src='assets/gunner.png?v=alignment3';
let productKind=null;
function subStatus(a) {
    if(a.type!=='submarine') return '';
    const n=a.naval;
    if(n.dive) return ` · ${n.exposed?'AÇIK':n.silent?'SESSİZ':'DALIŞ'} ${Math.ceil(n.dive/1000)}s`;
    return n.cooldown?` · ${Math.ceil(n.cooldown/1000)}s`:'';
}
function updateSubMenu(a) {
    const sub=a?.type==='submarine',n=a?.naval;
    const dive=$('diveBtn'),fire=$('subFire');
    dive.style.display=sub?'':'none';
    fire.style.display=sub&&n.dive?'':'none';
    if(!sub) return;
    dive.disabled=n.cooldown>0;
    dive.textContent=n.dive?'DALIŞ · '+Math.ceil(n.dive/1000)+' sn':n.cooldown?'BEKLE · '+Math.ceil(n.cooldown/1000)+' sn':'SUYUN DİBİNE DAL · 60 sn';
    fire.textContent=n.silent?'ATEŞE İZİN VER · 3 sn görünür':'SESSİZ MOD';
}
const facilityArt=new Image(),navalArt=new Image();
facilityArt.src='assets/industry.png';
navalArt.src='assets/warship.png?v=alignment3';
const siteTimes=new WeakMap();
const sites=()=>S.you.buildings||[];
function currentSite(){
    const deck=S.you.armies?.find(u=>u.type==='carrier'&&u.id===selectedBuildingId);
    return deck?deckSite(deck):sites().find(b=>b.id===selectedBuildingId);
}

for(const [type,s] of Object.entries(plants)) {
    const button=document.createElement('button');
    button.className='industryRow';button.dataset.type=type;
    const label=s.kind?Object.values(products).filter(p=>p.plant===type).map(p=>p.unit).join(' · '):'Her tur +1 puan';
    button.innerHTML=`<b>${s.cost}</b><span class="plantIcon" style="background-position:${s.icon%4*100/3}% ${Math.floor(s.icon/4)*50}%"></span><span>${s.name}<small>${label}</small></span>`;
    if(type==='foundry') {
        button.querySelector('.plantIcon').style.cssText="background-image:url('assets/artillery.png');background-size:400% 200%;background-position:100% 100%";
        button.querySelector('small').textContent='Savaş Topu · 2 puan / adet';
    }
    if(type==='hangar'||type==='runway') {
        button.querySelector('.plantIcon').style.cssText=`background-image:url('assets/aviation.png');background-size:400% 200%;background-position:${type==='hangar'?'66.6667% 100%':'100% 0'}`;
        if(type==='runway') button.querySelector('small').textContent='İniş ve kalkış · 3 yükseltme';
    }
    if(type==='tower'){
        button.querySelector('.plantIcon').style.cssText="background:url('assets/tower.png?v=3') center / contain no-repeat";
        button.querySelector('small').textContent='15 piksel kara ve deniz görüşü';
    }
    if(type==='city'){
        button.querySelector('.plantIcon').style.cssText="background-image:url('assets/towns.png');background-size:400% 200%;background-position:33.33% 0";
        button.querySelector('small').textContent='Savaşta da +0,5–1,5 puan · Piyade desteği';
    }
    if(type==='hangar')button.querySelector('.plantIcon').style.cssText="background:url('assets/airlogo.png') center / contain no-repeat";
    button.onclick=()=>buildKind(type);
    document.getElementById('industryList').append(button);
}

function toggleIndustries() {
    const opening=$('industries').hidden;
    setArmyMode();clearGroup();selectedArmyId=null;$('armyContext').hidden=true;
    $('subMenu').style.display='none';
    $('industries').hidden=!opening;
    $('industryToggle').setAttribute('aria-expanded',String(opening));
    updateIndustry();
}

function buildKind(kind) {
    const s=plants[kind];
    if(!s||S.phase!=='PLAYING'||!S.you.alive||capSelectActive()||S.gift) return;
    if(S.you.points<s.cost) return toastOnce('buildmoney','Puan yetmiyor! '+s.name+' için '+s.cost+' puan gerekli.','bad');
    setArmyMode();clearGroup();selectedArmyId=null;pendingBuildKind=kind;
    if(scale<6 && S.you.capital>=0) {
        const focus=cellFromEvent({clientX:innerWidth/2,clientY:innerHeight/2});
        scale=10;
        centerOnCell(focus>=0&&S.grid[focus]===S.me?focus:S.you.capital);
    }
    $('armyHint').textContent=s.name+' · '+(kind==='harbor'?'En az 8 kara ve 1 deniz pikseli':siteWidth(kind)+'×4 kendi karana yerleştir')+' · Esc: İptal';
}

function buildingAt(i) {
    if(i<0) return null;
    return sites().find(b=>{
        const x=i%COLS-b.cell%COLS,y=Math.floor(i/COLS)-Math.floor(b.cell/COLS);
        return x>=0 && y>=0 && x<siteWidth(b.type) && y<4;
    });
}

function previewSite(idx) {
    const x=idx%COLS-siteWidth(pendingBuildKind)/2+1,y=Math.floor(idx/COLS)-1;
    const cell=y*COLS+x;
    const cells=x>=0&&y>=0&&PXCore.siteFor(S.grid,S.me,pendingBuildKind,cell);
    return {x,y,cell,valid:cells&&!cells.some(buildingAt)};
}

function confirmSite(idx) {
    const {cell,valid}=previewSite(idx);
    if(!valid) return toastOnce('plantspot',pendingBuildKind==='harbor'?
        'Boş bir kıyı seç. En az 8 piksel kendi karan, en az 1 piksel deniz olmalı.':
        `Kendi karanda boş bir ${siteWidth(pendingBuildKind)}×4 alan seç.`,'bad');
    Net.send({t:'build',kind:pendingBuildKind,cell});
    setArmyMode();
}

function closeBuildingDetail() {
    selectedBuildingId=null;
    $('production').hidden=true;
    $('budgetBox').hidden=true;
}

function productModel(kind) {
    const cv=document.createElement('canvas');cv.width=92;cv.height=80;cv.className='productModel';
    const [img,n,tile=256,columns=4]=({
        infantry:[infantry,0,64],gunner:[gunnerArt,0,96],
        tank_light:[arsenalArt,3],tank_medium:[panzer,3,360],tank_heavy:[arsenalArt,7],
        artillery:[gunArt,3],carrier:[townArt,7],patrol:[arsenalArt,15],warship:[navalArt,2],
        battleship:[arsenalArt,19],submarine:[arsenalArt,23]
    })[kind]||[airArt,products[kind].tile];
    const paint=()=>{
        const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
        if(kind.startsWith('tank_')){
            const [size,mount,height,reach,barrel,index]={
                tank_light:[57,8,7,7,36,8],tank_medium:[68,13,7,12,68,5],tank_heavy:[82,10,10,20,68,9]
            }[kind];
            const zoom=86/(size/2+mount+reach+barrel/2);
            c.translate(3+size/2*zoom,40);c.scale(zoom,zoom);
            for(const [frame,x,y,s] of [[n,0,0,size],[index,mount+reach,-height,barrel]])
                c.drawImage(img,frame%4*tile,Math.floor(frame/4)*tile,tile,tile,x-s/2,y-s/2,s,s);
            return;
        }
        c.drawImage(img,n%columns*tile,Math.floor(n/columns)*tile,tile,tile,6,0,80,80);
    };
    if(img.naturalWidth)paint();else img.addEventListener('load',paint,{once:true});
    return cv;
}
function openBuilding(b,e) {
    isDragging=false;setArmyMode();clearGroup();selectedArmyId=null;
    $('armyContext').hidden=true;selectedBuildingId=b.id;
    const panel=$('production');
    productKind=null;
    $('budgetBox').hidden=true;
    const list=$('chooseProduct');
    list.replaceChildren();
    for(const [kind,s] of Object.entries(products)) {
        if(s.plant!==b.type) continue;
        const btn=document.createElement('button');
        btn.className='full';btn.dataset.kind=kind;
        btn.textContent=`${s.batch} ${s.unit} · ${s.price} puan`+(s.fuel?` · Yakıt ${s.fuel} sn`:'');
        btn.prepend(productModel(kind));
        btn.onclick=()=>showBudget(kind);
        list.append(btn);
    }
    panel.hidden=false;
    updateIndustry();
    panel.style.left=Math.max(4,Math.min(e.clientX,innerWidth-panel.offsetWidth-8))+'px';
    panel.style.top=Math.max(4,Math.min(e.clientY,innerHeight-panel.offsetHeight-135))+'px';
}

function updateIndustry() {
    if(!$('armyContext').hidden) updateSubMenu(S.you.armies?.find(a=>a.id===selectedArmyId));
    const active=ui==='GAME'&&S.phase==='PLAYING'&&S.you.alive&&!capSelectActive()&&!S.gift;
    $('industryToggle').hidden=!active;
    if(!active) {
        $('industries').hidden=true;
        if(selectedBuildingId) closeBuildingDetail();
        return;
    }
    const points=S.you.points||0;
    $('industryPoints').textContent=points+' PUAN';
    for(const el of $('industryList').children)
        el.classList.toggle('insufficient',points<plants[el.dataset.type].cost);
    const income=sites().filter(b=>b.owner===S.me && b.type==='factory'&&!b.constructing&&!b.disabled).length;
    $('industryIncome').textContent=(S.you.atWar?'Savaşta zar geliri yok. ':'')+`Fabrika +${income} · Şehir +${S.you.city?.income||0} / tur · Piyade hasarı +%${S.you.city?.bonus||0}`+(window.era33&&S.me===1?' (Almanya +%15 dahil)':' (en fazla %12)');
    if(!selectedBuildingId) return;
    const b=currentSite();
    if(!b) return closeBuildingDetail();
    const s=b.type==='carrier'?{name:'Uçak Gemisi'}:plants[b.type],mine=b.owner===S.me;
    const allied=!mine&&isAlly(S.me,b.owner);
    $('plantTitle').textContent=s.name.toLocaleUpperCase('tr-TR')+(allied?` · ${pl(b.owner)?.name||'Müttefik'}`:'');
    const state=b.constructing?`İnşaat · ${Math.ceil(b.constructionMs/1000)} sn`:b.disabled?'Toprak kontrolü eksik':b.type==='runway'?`Pist · ${b.level}/3 · +${5*b.level} piksel`:b.training?`Eğitim · ${Math.ceil(b.training/1000)} sn`:
        !mine&&!allied?'Yabancı tesis':s.kind?'Üretime hazır':'Her tur +1 puan';
    const burning=b.type!=='carrier'&&b.hp<=b.maxHp/2;
    const status=b.repair?`Onarılıyor · ${Math.ceil(b.repair/1000)} sn`:burning?'Hasarlı · Onarım gerekli':
        b.type==='tower'&&!b.constructing&&!b.disabled?'Gözetleme · 15 piksel':
        b.type==='carrier'?'Uçuş güvertesi':b.type==='city'&&!b.constructing&&!b.disabled?
        `Şehir ${b.level}/3 · +${b.level/2} puan/tur · Piyade +%${2*b.level}`:b.type==='hangar'?state.replace('Eğitim','Yeni sipariş'):state;
    $('plantState').textContent=`${b.training?`Yeni sipariş: ${Math.ceil(b.training/1000)} sn`:status} · ${Math.ceil(b.hp)}/${b.maxHp} can`;
    $('fixSite').hidden=!mine||!burning||!!b.repair||b.disabled;
    $('growCity').hidden=!mine||b.type!=='city'||b.level>=3||b.constructing||b.disabled||burning;
    $('growCity').textContent=`ŞEHRİ GELİŞTİR · ${b.level===1?6:10} puan`;
    updateFlightPanel(b,mine);
    $('plantProduct').hidden=!mine||!s.kind||b.constructing||b.disabled||!!b.training;
    if(s.kind) {
        if(!$('budgetBox').hidden) refreshBudget();
    }
}

function showBudget(kind) {
    const s=products[kind];
    if(S.you.points<s.price) return toastOnce('orderpoints',`Puan yetmiyor. En az ${s.price} puan gerekli.`,'bad');
    productKind=kind;
    for(const btn of $('chooseProduct').children) btn.setAttribute('aria-pressed',btn.dataset.kind===kind);
    $('budgetBox').hidden=false;
    refreshBudget(s.price);
}

function refreshBudget(initial) {
    const spec=products[productKind],slider=$('budget');
    const limit=spec.plant==='hangar'||spec.type==='carrier'?1:Infinity;
    const max=Math.max(0,Math.min(limit,Math.floor(S.you.points/spec.price))*spec.price);
    const amount=Math.min(max,initial??Number(slider.value));
    slider.min=0;slider.max=max;slider.step=spec.price;slider.value=amount;
    $('budgetTicks').style.setProperty('--interval',100/Math.max(1,max/spec.price)+'%');
    const count=(amount/spec.price*spec.batch).toLocaleString('tr-TR');
    $('orderSummary').textContent=`${amount} / ${S.you.points} puan · Bekleme 10 sn`;
    $('produceNow').textContent=`${count} ${spec.unit.toLocaleUpperCase('tr-TR')} ÜRET`;
    $('produceNow').disabled=amount<spec.price;
}

function placeOrder() {
    const b=currentSite();
    if(!b||$('produceNow').disabled) return;
    Net.send({t:'produce',kind:productKind,buildingId:b.id,amount:Number($('budget').value)});
    closeBuildingDetail();
}

function spriteTile(sheet,n,x,y,size) {
    if(sheet.naturalWidth) ctx.drawImage(sheet,(n%4)*256,Math.floor(n/4)*256,256,256,x,y,size,size);
}

function drawStructure(type,x,y,stage,level=1) {
    if(type==='tower'){
        if(stage===2&&towerArt.naturalWidth)ctx.drawImage(towerArt,x+.2,y-2.1,3.6,6.1);
        else spriteTile(facilityArt,0,x,y,4);
    } else if(type==='hangar') {
        if(wideArt.naturalWidth)ctx.drawImage(wideArt,0,stage===2?181:0,1086,181,x,y+1,12,2);
    } else if(type==='city')spriteTile(townArt,stage===2?level:0,x,y,4);
    else if(type==='runway'&&!stage)spriteTile(airArt,4,x,y,4);
    else spriteTile(plantSheet(type),plants[type].tile+stage,x,y,4);
}
function drawSmoke(x,y,width,ts) {
    ctx.save();
    for(let j=0;j<Math.ceil(width/2);j++)for(let k=0;k<13;k++){
        const t=(ts/3400+k/13+j*.37)%1,r=.16+t*.66;
        const px=x+1+j*1.8+t*t*1.5+Math.sin(9*t+j*3)*.24;
        const py=y+1.6-4.1*t+.23*Math.cos(j*5);
        ctx.globalAlpha=.68*(1-t);
        ctx.fillStyle=['#14151a','#26272a','#37383a'][k%3];
        ctx.beginPath();
        for(let l=0;l<4;l++){
            const u=px+Math.sin(k*7+l*4)*r*.52,v=py+Math.cos(k*3+l*4)*r*.47;
            ctx.moveTo(u+r*.73,v);ctx.arc(u,v,r*.73,0,Math.PI*2);
        }
        ctx.fill();
    }
    ctx.restore();
}
function drawPlacement() {
    if(!pendingBuildKind || hoverIdx<0) return;
    const {x,y,valid}=previewSite(hoverIdx);
    ctx.save();ctx.globalAlpha=.67;
    const width=siteWidth(pendingBuildKind);
    drawStructure(pendingBuildKind,x,y,2);
    ctx.globalAlpha=1;ctx.lineWidth=1.5/scale;
    ctx.strokeStyle=valid?'#85ff9a':'#ff4738';
    ctx.fillStyle=valid?'#2dde5425':'#ff42364f';
    ctx.fillRect(x,y,width,4);ctx.strokeRect(x,y,width,4);ctx.restore();
}

function drawIndustry(ts) {
    ctx.save();
    for(const b of sites()) {
        const [x,y]=cellXY(b.cell);
        if(!siteTimes.has(b)) siteTimes.set(b,ts);
        const progress=Math.min(1,1-(b.constructionMs-ts+siteTimes.get(b))/15000);
        const stage=!b.constructing?2:b.type==='barracks'&&progress>.5?1:0;
        const width=siteWidth(b.type);
        drawStructure(b.type,x,y,b.hp<b.maxHp*.45?0:stage,b.level);
        if(b.hp<=b.maxHp/2)drawSmoke(x,y,width,ts);
        else if(b.type==='tower'&&b.id===selectedBuildingId&&!b.constructing)rangeCircle(x+1.5,y+1.5,15,true);
        ctx.fillStyle=safeColor(pl(b.owner)?.color);
        ctx.fillRect(x+width/2-.55,y+3.72,1.1,.17);
        if(b.constructing) {
            for(let k=0;k<9;k++) {
                const t=(ts/1550+k*.371)%1,r=.15+t*.25;
                ctx.globalAlpha=(1-t)*.75;
                ctx.fillStyle=k%2?'#abb0b2':'#666966';
                ctx.fillRect(x+.3+(k*1.31)%3+.2*Math.sin(t*5+k),y+2.8-t*2.7,r,r);
            }
            ctx.globalAlpha=1;
            ctx.fillStyle='#201c14';ctx.fillRect(x,y-.21,width,.43);
            ctx.save();ctx.beginPath();ctx.rect(x+.06,y-.15,(width-.12)*progress,.31);ctx.clip();
            ctx.fillStyle='#ffcf37';ctx.fillRect(x,y-.2,width,.41);
            ctx.lineWidth=.19;ctx.strokeStyle='#ec7e21';ctx.beginPath();
            for(let k=-1;k<width*2.5;k++) {
                const a=x+k*.48+(ts%700)/700*.48;
                ctx.moveTo(a,y+.17);ctx.lineTo(a+.23,y-.16);
            }
            ctx.stroke();ctx.restore();
        }
        if(b.hp<b.maxHp) {
            ctx.fillStyle='#341413';ctx.fillRect(x,y+.27,width,.24);
            ctx.fillStyle='#ff5743';ctx.fillRect(x,y+.3,width*b.hp/b.maxHp,.18);
            if(b.repair){ctx.fillStyle='#64efc4';ctx.fillRect(x,y-.14,width*(1-b.repair/5000),.2);}
        }
    }
    ctx.restore();
}

function reloadLeft(u,ts) {
    return Math.max(0,(u.army.naval||u.army.artillery).ms-Math.max(0,ts-(u.pos.synced??ts)));
}
function drawArtillery(u,ts) {
    const shot=u.army.artillery,age=shot.reload-reloadLeft(u,ts);
    const dx=shot.to%COLS-u.pos.x,dy=Math.floor(shot.to/COLS)-u.pos.y;
    const dir=age<1650&&shot.to!=null?(Math.abs(dx)>=Math.abs(dy)?(dx<0?2:3):(dy<0?1:0)):u.pos.dir??3;
    const [sx,sy]=[[0,1],[0,-1],[-1,0],[1,0]][dir];
    const kick=age<280?5*(1-age/280):0;
    const size=dir<2?56:72;
    ctx.save();ctx.translate(-sx*kick,-sy*kick);
    spriteTile(gunArt,dir,-size/2,-size/2,size);
    ctx.fillStyle=safeColor(pl(u.owner)?.color);ctx.fillRect(-4,1,8,3);
    ctx.restore();
    u.muzzle=[sx*41,sy*32-(sx?9:0)];
}
function drawReload(u,ts,x,y) {
    const ms=reloadLeft(u,ts);
    const {hp,maxHp}=u.army.naval;
    ctx.fillStyle='#32161d';ctx.fillRect(x-32,y+15,64,8);
    ctx.fillStyle=hp>maxHp*.5?'#82df95':hp>maxHp*.25?'#ffbc58':'#ff5543';
    ctx.fillRect(x-31,y+16,62*hp/maxHp,6);
    if(ms>0) {
        ctx.fillStyle='#19272d';ctx.fillRect(x-32,y+23,64,6);
        ctx.fillStyle='#ffbb4c';ctx.fillRect(x-31,y+24,62*(1-ms/u.army.naval.reload),4);
    } else if(u.army.naval.aimMs) {
        ctx.fillStyle='#fe8655';ctx.fillRect(x-31,y+24,62*(1-u.army.naval.aimMs/5000),4);
    }
}

function drawWarship(u,ts) {
    const dir=u.seaDir??u.pos.dir??3,vertical=dir<2;
    const type=u.army.type,size=type==='battleship'?133:type==='warship'?112:86;
    const side=dir===2?-1:1;
    if(u.army.id===selectedArmyId||selectedGroup.has(u.army.id)) {
        ctx.strokeStyle='#f6d571';ctx.lineWidth=1.5;
        if(vertical) ctx.strokeRect(-18,-57,36,114);
        else ctx.strokeRect(-57,-20,114,40);
    }
    ctx.save();
    if(u.army.naval.dive) ctx.globalAlpha=.42;
    if(type==='carrier') {
        spriteTile(townArt,4+dir,-81,-81,162);
        const deck=(S.you.aircraft||[]).filter(a=>a.deck===u.army.id);
        deck.forEach((a,j)=>{
            const d=(j-(deck.length-1)/2)*36;
            ctx.save();ctx.translate(vertical?0:d,vertical?d:-6);
            ctx.rotate([Math.PI,0,-Math.PI/2,Math.PI/2][dir]);
            spriteTile(airArt,products[a.kind].tile,-15,-15,30);ctx.restore();
        });
    } else if(type==='warship') {
        if(!vertical) ctx.scale(side,1);
        spriteTile(navalArt,vertical?1-dir:2,-56,-56,112);
    } else {
        const base=type==='patrol'?12:type==='battleship'?16:20;
        if(vertical && type==='battleship' && dir===0) ctx.scale(1,-1);
        spriteTile(arsenalArt,base+(vertical&&type==='battleship'?0:dir),-size/2,-size/2,size);
    }
    ctx.restore();
    ctx.fillStyle=safeColor(pl(u.owner)?.color);ctx.fillRect(-4,-2,8,3);
}

// Render above both hulls, including when their display positions are separated.
function drawSalvos(units,ts) {
    for(const u of units) {
        const weapon=u.army.naval||u.army.artillery;
        if(!weapon) continue;
        const {to,target,reload,rounds}=weapon,age=reload-reloadLeft(u,ts);
        if(to==null || age>2100) continue;
        const enemy=units.find(v=>v.army.id===target);
        const tx=enemy?enemy.x+(enemy.shift||0):(to%COLS+.5)*armyArtPixelsPerCell;
        const ty=enemy?enemy.y:(Math.floor(to/COLS)+.5)*armyArtPixelsPerCell;
        const x=u.x+(u.shift||0)+(u.muzzle?.[0]||0),y=u.y+(u.muzzle?.[1]??-5);
        for(let k=0;k<rounds;k++) {
            const elapsed=age-130*k;
            if(elapsed<0 || elapsed>1100) continue;
            const t=Math.min(1,elapsed/680),offset=(k-(rounds-1)/2)*9;
            ctx.save();
            if(elapsed<155) spriteTile(navalArt,10,x+offset-13,y-14,26);
            if(t<1) {
                const sx=x+offset+(tx-x)*t,sy=y+(ty-y)*t-(165+30*k)*t*(1-t);
                ctx.fillStyle='#f78328';ctx.fillRect(sx-3,sy-3,6,6);
                ctx.fillStyle='#fff9b9';ctx.fillRect(sx-2,sy-2,4,4);
            } else {
                const r=(elapsed-680)/420;
                ctx.globalAlpha=1-r;ctx.fillStyle='#ff9c31';
                ctx.beginPath();ctx.arc(tx+offset,ty,5+13*r,0,Math.PI*2);ctx.fill();
                spriteTile(navalArt,11,tx+offset-21,ty-21-r*13,42);
            }
            ctx.restore();
        }
    }
}
