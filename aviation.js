'use strict';
const airArt=new Image();
airArt.src='assets/aviation.png';
let flightOrder=null;
const flightVisuals=new Map();
function rangeCircle(x,y,r,dashed=false) {
    ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    ctx.strokeStyle='#121516';ctx.lineWidth=1.8/scale;
    if(dashed)ctx.setLineDash([6/scale,4/scale]);
    ctx.stroke();ctx.restore();
}
function startFlight(a,mode) {
    setArmyMode();clearGroup();selectedArmyId=null;
    flightOrder={id:a.id,mode};
    const action=mode==='observe'?'Gözetlenecek noktayı':mode==='patrol'?'Korunacak noktayı':mode==='transfer'?'Pist, uçak gemisi veya uçak fabrikası':'Saldırı hedefini';
    $('armyHint').textContent=`${action} seç · ${a.range} piksel · Esc: İptal`;
}
function sendFlight(idx) {
    const a=S.you.aircraft?.find(v=>v.id===flightOrder.id);
    if(!a||a.state!=='parked')return clearGroup();
    if(flightOrder.mode==='transfer') {
        const deck=armyAt(idx);
        if(deck?.type==='carrier'&&!buildingAt(idx))idx=deck.idx;
    }
    if(flightOrder.mode!=='transfer'&&Math.hypot(a.x-idx%COLS,a.y-Math.floor(idx/COLS))>a.range)
        return toastOnce('outOfRange','Siyah çemberin içinde bir hedef seç.','warn');
    Net.send({t:'flight',...flightOrder,idx});clearGroup();
}
function updateFlightPanel(b,mine) {
    const panel=$('flightPanel');
    const active=mine&&!b.constructing&&!b.disabled&&['hangar','runway','carrier'].includes(b.type);
    const planes=active?(S.you.aircraft||[]).filter(a=>a.base===b.id):[];
    const key=JSON.stringify([active,b.id,b.level,planes.map(a=>[a.id,a.state,a.hp,Math.ceil(a.wait/1000)])]);
    if(panel.dataset.key===key)return;
    panel.dataset.key=key;panel.replaceChildren();
    if(!active)return;
    function button(text,click) {
        const btn=document.createElement('button');btn.className='full';btn.textContent=text;btn.onclick=click;
        panel.append(btn);
    }
    if(b.type==='runway'&&b.level<3)
        button('PİSTİ YÜKSELT · +5 piksel · 10 puan',()=>Net.send({t:'upgrade_runway',id:b.id}));
    if(!planes.length) {
        const note=document.createElement('footer');
        note.textContent=b.type==='hangar'?'3 uçak · Sipariş aralığı 120 sn':'Kapasite: 3 uçak · Fabrikadan NAKLET ile buraya uç.';
        panel.append(note);
    }
    for(const a of planes) {
        const note=document.createElement('footer');
        const state={out:'Uçuşta',return:'Dönüyor',orbit:a.mode==='observe'?'Gözetliyor':a.mode==='patrol'?'Devriyede':'Saldırıyor',duel:'Hava çatışması',parked:a.wait?`Yakıt ${Math.ceil(a.wait/1000)} sn`:'Hazır'};
        note.textContent=`${products[a.kind].unit} · ${a.hp} can · ${a.range} px · ${state[a.state]}`;
        panel.append(note);
        if(a.state!=='parked'||a.wait)continue;
        if(a.kind==='recon')button('GÖZETLE · 30 sn',()=>startFlight(a,'observe'));
        if(a.kind==='fighter')button('HAVA DEVRİYESİ · 30 sn',()=>startFlight(a,'patrol'));
        button('SALDIR',()=>startFlight(a,'strike'));
        button('NAKLET',()=>startFlight(a,'transfer'));
    }
}
function drawAircraft(ts) {
    const planes=S.you.aircraft||[],alive=new Set(),parking=new Map();
    for(const a of planes) {
        alive.add(a.id);
        let pos=flightVisuals.get(a.id);
        if(!pos) {
            pos={x:a.x,y:a.y,at:ts};flightVisuals.set(a.id,pos);
        }
        if(pos.packet!==a)Object.assign(pos,{packet:a,fromX:pos.x,fromY:pos.y,at:ts});
        const parked=a.state==='parked',f=parked?1:Math.min(1,(ts-pos.at)/190);
        pos.x=pos.fromX+(a.x-pos.fromX)*f;pos.y=pos.fromY+(a.y-pos.fromY)*f;
        const x=pos.x+.5,y=pos.y+.5;
        if(a.id===flightOrder?.id)rangeCircle(x,y,a.range);
        if(parked&&a.deck)continue;
        if(a.owner===S.me&&a.mode==='observe'&&!parked)rangeCircle(x,y,12,true);
        if(a.owner===S.me&&a.mode==='patrol'&&a.state==='orbit')rangeCircle(x,y,6,true);
        const spec=products[a.kind],size=[4.5,3.9,3.3][spec.tile]*(parked?1:.8);
        ctx.save();ctx.translate(x,y);
        if(parked) {
            const key=a.x+':'+a.y,slot=parking.get(key)||0;
            parking.set(key,slot+1);
            const count=planes.filter(v=>v.state==='parked'&&v.x===a.x&&v.y===a.y).length;
            ctx.translate(.5+(slot-(count-1)/2)*3.9,2.4);
        }
        ctx.save();ctx.rotate((a.angle??-Math.PI/2)+Math.PI/2);
        if(!parked) {
            ctx.fillStyle='#08131c42';ctx.beginPath();ctx.ellipse(.3,.5,size*.43,.27,0,0,Math.PI*2);ctx.fill();
        }
        spriteTile(airArt,spec.tile,-size/2,-size/2,size);
        ctx.fillStyle=safeColor(pl(a.owner)?.color);ctx.fillRect(-.25,-.1,.5,.18);ctx.restore();
        if(!parked) {
            ctx.fillStyle='#2a181c';ctx.fillRect(-1,-2,2,.2);
            ctx.fillStyle=a.owner===S.me?'#69ed95':'#ffd994';ctx.fillRect(-1,-2,2*a.hp/spec.hp,.2);
            if(a.state==='duel') {
                ctx.strokeStyle='#ffb645';ctx.lineWidth=.1;ctx.beginPath();
                ctx.moveTo(0,0);ctx.lineTo((a.aimX??pos.x)-pos.x,(a.aimY??pos.y)-pos.y);ctx.stroke();
            }
        }
        ctx.restore();
        if(a.shot) {
            const t=(a.shot.age+ts-pos.at)/900;
            if(t>=1)continue;
            const tx=a.shot.idx%COLS+.5,ty=Math.floor(a.shot.idx/COLS)+.5;
            ctx.save();ctx.globalAlpha=1-t;
            ctx.fillStyle='#ffb641';ctx.beginPath();ctx.arc(tx,ty,.5+2*t,0,Math.PI*2);ctx.fill();
            spriteTile(navalArt,11,tx-1.5,ty-1.5-t,3);ctx.restore();
        }
    }
    for(const id of flightVisuals.keys())if(!alive.has(id))flightVisuals.delete(id);
}
