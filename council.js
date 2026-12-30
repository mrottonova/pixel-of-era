'use strict';
let councilTab='union',ranking=null,islandCanvas=null,waves=[];
const myUnion=()=>S.council?.groups.find(g=>g.members.includes(S.me));
function syncCouncil(m){
    S.council=m.council||{groups:[]};
    S.blue=new Set(m.allies.filter(pair=>pair.includes(S.me)).flat().filter(id=>id!==S.me));
    const n=S.council.groups.reduce((sum,g)=>sum+g.requests.length+g.calls.length+Number(g.invited),0);
    $('unionBtn').textContent='ORTAK İTTİFAK'+(n?` (${n})`:'');
    if(!$('councilPanel').hidden&&councilTab==='union')renderCouncil();
}
function openCouncil(tab){
    closeAllWindows();$('subMenu').style.display='none';
    councilTab=tab;$('councilPanel').hidden=false;
    if(tab!=='union'){ranking=null;Net.send({t:'analysis'});}
    renderCouncil();
}
function showRankings(m){
    ranking=m;
    if(!$('councilPanel').hidden&&councilTab!=='union')renderCouncil();
}
function renderCouncil(){
    const panel=$('councilBody'),tabs=$('councilTabs'),draft=$('unionName')?.value||'';
    const scroll=panel.scrollTop;
    tabs.replaceChildren();panel.replaceChildren();
    function el(parent,tag,text,cls=''){
        const v=document.createElement(tag);v.className=cls;v.textContent=text;parent.append(v);return v;
    }
    function btn(parent,label,fn,disabled=false){
        const b=el(parent,'button',label);b.onclick=fn;b.disabled=disabled;return b;
    }
    function row(label,id){
        const r=el(panel,'div','','cRow');
        if(id){const img=el(r,'img','');img.src=flagFor(id).url;img.width=30;img.height=15;}
        el(r,'span',label);return r;
    }
    const title=t=>el(panel,'h3',t);
    const country=id=>pl(id)?.name||'—';
    const union=councilTab==='union';
    $('councilTitle').textContent=union?'ORTAK İTTİFAK':'OYUN ANALİZİ · İLK 10';
    if(!union){
        for(const [key,label] of [['army','EN BÜYÜK ORDULAR'],['economy','EN BÜYÜK EKONOMİLER']])
            btn(tabs,label,()=>openCouncil(key)).classList.toggle('active',councilTab===key);
        btn(tabs,'YENİLE',()=>Net.send({t:'analysis'}));
        const list=ranking?.[councilTab];
        if(!list)return;
        const army=councilTab==='army';
        title(army?'Asker + araç + gemi + uçak sayısı':'Tamamlanan şehir ve sanayi sayısı');
        list.forEach((p,i)=>{
            const value=p[councilTab],r=row(`${i+1}. ${country(p.id)}`,p.id);
            const chart=el(r,'div','','chart');
            el(chart,'div','','bar').style.width=100*value/Math.max(1,list[0][councilTab])+'%';
            el(r,'b',army?value:`${value} (${p.city} + ${p.industry})`);
            if(p.id===S.me)r.classList.add('mine');
        });
        return;
    }
    if(S.cfg?.MAP==='teams'){
        for(const team of [1,2]){
            title(pl(S.me)?.team===team?'SEN':'RAKİP');
            for(const p of S.players.values())if(p.team===team)row(p.name,p.id);
        }
        return;
    }
    if(S.phase!=='PLAYING'||!S.you.alive){title('Birlik yönetimi maç başladığında aktif olur.');return;}
    const data=S.council||{groups:[]},mine=myUnion();
    const act=(action,group,to,more={})=>Net.send({t:'union',action,group,to,...more});
    const action=(r,label,cmd,g,to,more)=>btn(r,label,()=>act(cmd,g.id,to,more));
    if(mine){
        const leader=mine.leader===S.me;
        title(`${mine.name} · ${mine.members.length}/4`);
        for(const id of mine.members)row(country(id)+(id===mine.leader?' · Başkan':''),id);
        for(const c of mine.calls){
            const r=row(`${country(c.from)} → ${country(c.enemy)} savaşına katıl? Barış kilidi kalkar.`,c.from);
            for(const accept of [true,false])action(r,accept?'KATIL':'REDDET','answer',mine,c.enemy,{from:c.from,accept});
        }
        const wars=[...S.players.values()].filter(p=>p.alive&&clientView.activeWar(S.me,p.id));
        if(wars.length)title('ORTAK SAVAŞ');
        for(const p of wars)action(row(p.name,p.id),'SAVAŞA DAVET ET','call',mine,p.id);
        if(leader){
            if(mine.requests.length)title('BAŞVURULAR');
            for(const id of mine.requests){
                const r=row(country(id),id);action(r,'KABUL ET','approve',mine,id);action(r,'REDDET','reject',mine,id);
            }
            if(mine.members.length<4){
                title('ÜLKE DAVET ET');
                for(const p of S.players.values()){
                    if(!p.alive||data.groups.some(g=>g.members.includes(p.id))||mine.requests.includes(p.id)||mine.members.some(id=>warOf(id,p.id)))continue;
                    const sent=mine.invites.includes(p.id);
                    const r=row(p.name+(p.bot?' · Bot':''),p.id);
                    action(r,sent?'DAVETİ İPTAL ET':'DAVET ET',sent?'reject':'invite',mine,p.id);
                }
            }
        }
        btn(tabs,'BİRLİKTEN AYRIL',()=>{
            if(confirm('Ayrılırsan 10 tur katılamaz, 30 tur birlik kuramazsın. Ayrılmak istiyor musun?'))act('leave',mine.id);
        });
        el(tabs,'span','Üyeler birbirinin toprağından geçebilir.');
    }else{
        const wait=Math.max(0,data.joinAfter-S.round),create=Math.max(0,data.foundAfter-S.round);
        const input=el(tabs,'input','');input.id='unionName';input.maxLength=22;input.placeholder='Birlik adı';input.value=draft;
        btn(tabs,create?`KURMAK İÇİN ${create} TUR`:'BİRLİK KUR',()=>act('create',null,null,{name:input.value}),!!create);
        if(wait)title(`Katılmak için ${wait} tur bekle.`);
        title('Kurucu dahil en fazla 4 ülke · Ayrılınca katılım 10, kurma 30 tur kilitlenir.');
        if(!data.groups.length)el(panel,'p','Henüz birlik kurulmadı.');
        for(const g of data.groups){
            const r=row(`${g.name} · ${g.members.length}/4 · ${g.members.map(country).join(', ')}`,g.leader);
            if(g.invited){action(r,'DAVETİ KABUL ET','join',g);action(r,'REDDET','decline',g);}
            else if(g.applied)action(r,'BAŞVURUYU ÇEK','decline',g);
            else if(!wait&&g.members.length<4)action(r,'BAŞVUR','apply',g);
        }
    }
    panel.scrollTop=scroll;
}

function prepareSea(mode){
    islandCanvas=null;waves=[];
    const rng=PXCore.mulberry32(357);
    let context,pixels;
    if(mode){
        islandCanvas=document.createElement('canvas');
        islandCanvas.width=COLS;islandCanvas.height=ROWS;
        context=islandCanvas.getContext('2d');pixels=context.createImageData(COLS,ROWS);
    }
    for(let i=0;i<N;i++){
        const x=i%COLS,y=Math.floor(i/COLS),land=LAND_MASK[i];
        if(!land&&x>3&&x<COLS-4&&!LAND_MASK[i-2]&&!LAND_MASK[i+2]&&rng()<.008)
            waves.push({x,y,a:rng()*6.28});
        if(!pixels)continue;
        const coast=[1,-1,COLS,-COLS].some(d=>LAND_MASK[i+d]===1-land);
        const shallows=!land&&!coast&&[3,-3,3*COLS,-3*COLS].some(d=>LAND_MASK[i+d]);
        const noise=Math.round(3*Math.sin(y*.14+x*.04)+3*Math.cos(x*.13)+rng()*6);
        const color=land?(coast?[223,202,150]:[178,186,133]):coast?[122,184,185]:shallows?[88,157,174]:[56,111,147];
        for(let c=0;c<3;c++)pixels.data[i*4+c]=color[c]+noise;
        pixels.data[i*4+3]=255;
    }
    if(context){
        context.putImageData(pixels,0,0);
        // Small stands of trees and rocky outcrops, painted only once.
        for(let k=0;k<1300;k++){
            const x=Math.floor(rng()*COLS),y=Math.floor(rng()*ROWS);
            if(!LAND_MASK[y*COLS+x])continue;
            const rock=rng()<.2;
            for(let j=0;j<8;j++){
                const a=x+Math.round(9*rng()-4),b=y+Math.round(7*rng()-3);
                if(!LAND_MASK[b*COLS+a]||!LAND_MASK[(b-2)*COLS+a]||!LAND_MASK[b*COLS+a+1])continue;
                context.fillStyle=rock?'#927f62':'#75865b';context.fillRect(a,b-1,2,2);
                context.fillStyle=rock?'#e2d6af':'#98ab69';context.fillRect(a,b-2,1,2);
            }
        }
    }
}
function drawSea(ts){
    const left=-offsetX/scale-4,right=left+canvas.width/scale+8,top=-offsetY/scale-2,bottom=top+canvas.height/scale+4;
    ctx.save();ctx.fillStyle='#dcf7ff';
    for(const w of waves){
        if(w.x<left||w.x>right||w.y<top||w.y>bottom)continue;
        const t=ts*.0014+w.a,alpha=Math.sin(t);
        if(alpha<0)continue;
        const x=w.x+Math.cos(t)*.55,y=w.y+.15*Math.sin(t*2);
        ctx.globalAlpha=.34*alpha;ctx.fillRect(x-.8,y,1.6,.16);ctx.fillRect(x+.8,y-.16,.66,.16);
        ctx.globalAlpha*=.6;ctx.fillRect(x-.4,y+.35,.9,.13);
    }
    ctx.restore();
}
function drawWakes(units,ts){
    ctx.save();ctx.fillStyle='#e1faff';
    for(const {pos,army,progress} of units){
        if(LAND_MASK[army.idx]||army.naval?.dive||progress>=1)continue;
        const dx=pos.toX-pos.fromX,dy=pos.toY-pos.fromY,d=Math.hypot(dx,dy);
        if(!d)continue;
        for(let k=0;k<26;k++){
            const t=(k/26+ts*.00055)%1;
            for(const side of [-1,1]){
                const trail=1+5*t,width=side*(.36+t*1.32+.12*Math.sin(k*33));
                const x=pos.x+.5-(dx*trail+dy*width)/d,y=pos.y+.5-(dy*trail-dx*width)/d;
                if(x<0||x>=COLS||y<0||y>=ROWS||LAND_MASK[Math.floor(y)*COLS+Math.floor(x)])continue;
                ctx.globalAlpha=(1-t)*.65;ctx.fillRect(x,y,.21,.19);
            }
        }
    }
    ctx.restore();
}
