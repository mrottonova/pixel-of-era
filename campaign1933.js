// Loaded only by game.html?era=1933. Keep the normal match transport and session keys separate.
(() => {
  const link=document.createElement('link');
  link.rel='stylesheet';link.href='campaign1933.css?v=1';document.head.append(link);
  document.title='1933 • Pixel of Era';
  document.body.classList.add('era33');
  const app=document.createElement('section');
  app.id='eraPick';
  app.innerHTML=`<main>
    <header><div><small>PIXEL OF ERA &nbsp; / &nbsp; II. DÜNYA SAVAŞI</small>
    <h1>1933 <span>Avrupa ve Akdeniz</span></h1></div>
    <a href="/">← ANA MENÜ</a></header>
    <div class="eraGrid"><section class="eraAtlas">
    <canvas width="675" height="500" id="eraMap"></canvas>
    <div id="eraFocus">SİYASİ HARİTA</div></section>
    <aside><div class="eraTitle"><strong id="eraTitle">Oda seç</strong><b id="eraTime">ONLINE</b></div>
    <p id="eraInfo">Harita hazırlanıyor…</p><div id="eraList"></div></aside></div>
    <footer>Alternatif tarih · Türkiye Hatay dahil bugünkü sınırlarında. Afrika devletleri bağımsız, renkler tarihî yönetimleri gösterir. <a href="/atlas1933.txt" target="_blank">Harita ve kaynaklar ↗</a></footer>
    </main>`;
  document.body.append(app);
  const tab=document.createElement('button');
  tab.id='eraTab';tab.className='pixel-btn';tab.hidden=true;
  const inbox=document.createElement('section');inbox.id='eraInbox';inbox.hidden=true;
  const bar=document.createElement('div');bar.id='eraBar';bar.hidden=true;
  document.body.append(tab,inbox,bar);
  const list=$('eraList'),info=$('eraInfo'),clock=$('eraTime'),map=$('eraMap'),focus=$('eraFocus');
  const ownership=new Uint8Array(N);
  let countries=[],socket,room,seat,selected=0,mode=null,era=null,closing=false,heartbeat;
  const send=m=>{if(socket?.readyState===1)socket.send(JSON.stringify(m));};
  const button=(text,fn,cls='')=>{
    const b=document.createElement('button');b.textContent=text;b.onclick=fn;b.className=cls;return b;
  };
  const byID=id=>countries[id-1];
  const flag=c=>{const im=new Image();im.src=c.src;im.alt='';return im;};
  const pick=id=>{if(seat&&!seat.taken.includes(id))send({t:'pick',id});};
  function preview(id){
    const c=byID(id);
    if(!c)return;
    focus.replaceChildren(flag(c),document.createTextNode(`${c.name} · ${c.size.toLocaleString('tr-TR')} piksel`));
    if(c.code==='DE')focus.append(' · 3 fabrika · Piyade +%15');
    if(c.size<50)focus.append(' · Küçük devlet');
  }
  function hit(e){
    const r=map.getBoundingClientRect();
    return ownership[Math.floor((e.clientY-r.top)*ROWS/r.height)*COLS+Math.floor((e.clientX-r.left)*COLS/r.width)];
  }
  map.onpointermove=e=>preview(hit(e));map.onclick=e=>pick(hit(e));
  map.onpointerleave=()=>{if(selected)preview(selected);};
  function paintAtlas(){
    const context=map.getContext('2d');
    context.imageSmoothingEnabled=false;
    if(terrainImage.naturalWidth)context.drawImage(terrainImage,0,0,COLS,ROWS);
    const img=context.getImageData(0,0,COLS,ROWS);
    const colors=countries.map(c=>c.color.slice(1).match(/../g).map(x=>parseInt(x,16)));
    for(let i=0;i<N;i++){
      const id=ownership[i];
      if(!id)continue;
      const edge=ownership[i-1]!==id||ownership[i-COLS]!==id;
      const shade=edge ? .52 : seat?.taken.includes(id)&&id!==selected ? .55 : 1;
      for(let k=0;k<3;k++)img.data[4*i+k]=(colors[id-1][k]*.72+img.data[4*i+k]*.28)*shade;
    }
    context.putImageData(img,0,0);
    for(const c of countries){
      const x=Math.min(COLS-10,Math.max(10,c.cap%COLS)),y=Math.min(ROWS-2,Math.floor(c.cap/COLS));
      if(c.size<50&&c.id!==selected)continue;
      context.fillStyle=c.id===selected?'#ffdb75':'#17232e';context.fillRect(x-9,y-11,18,10);
      context.drawImage(c.canvas,x-8,y-10,16,8);
      if(c.id===selected){context.strokeStyle='#fff5b6';context.strokeRect(x-11,y-13,22,14);}
    }
  }
  async function rooms(){
    seat=null;selected=0;
    $('eraTitle').textContent='Oda seç';clock.textContent='ONLINE';
    info.textContent='Aynı odada buluşun. İlk oyuncu girdiğinde 30 saniyelik ülke seçimi başlar.';
    list.replaceChildren();paintAtlas();
    for(let i=1;i<=6;i++){
      const b=button('Oda 0'+i,()=>join(i),'room33');b.disabled=true;
      const state=document.createElement('span');state.textContent='…';b.append(state);list.append(b);
      fetch('/api/1933/'+i).then(r=>r.json()).then(s=>{
        const resume=store('session','era33-'+i)&&s.phase==='PLAYING';
        state.textContent=resume?'Geri dön':s.phase!=='PICK'?'Oyunda':s.online?`${s.online} çevrimiçi · ${s.left} sn`:'Katıl →';
        b.disabled=!resume&&s.phase!=='PICK';
      }).catch(()=>state.textContent='Bağlanamadı');
    }
    list.append(button('ODALARI YENİLE',rooms,'refresh33'));
  }
  function lobby(m){
    store('session','era33-'+room,m.token);
    const changed=!seat||m.me!==seat.me||seat.taken.join()!==m.taken.join();
    seat=m;selected=m.me;
    $('eraTitle').textContent=`Oda 0${room} · Ülke seç`;clock.textContent=m.left+' sn';
    info.textContent=`${m.online} çevrimiçi · `+(selected?byID(selected).name+' seçildi. Süre bitene kadar değiştirebilirsin.':'Haritaya veya bayrağa tıkla. Seçmezsen boş bir ülke atanır.');
    if(!changed)return;
    list.replaceChildren();paintAtlas();
    if(selected)preview(selected);
    for(const c of countries){
      const b=button(c.name,()=>pick(c.id),'country33');
      b.prepend(flag(c));b.onpointerenter=()=>preview(c.id);
      b.disabled=m.taken.includes(c.id);
      const label=document.createElement('span');
      if(selected===c.id){label.textContent='SEN';b.classList.add('chosen');}
      else label.textContent=b.disabled?'DOLU':c.code==='DE'?'3 FAB.':'';
      b.append(label);list.append(b);
    }
  }
  function join(n){
    room=n;closing=false;
    list.replaceChildren();info.textContent='Odaya bağlanılıyor…';
    const ws=socket=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/api/1933/${n}`);
    ws.onopen=()=>{send({t:'join',token:store('session','era33-'+n)});heartbeat=setInterval(()=>send({t:'ping'}),18000);};
    Net.t={send,close(){closing=true;clearInterval(heartbeat);send({t:'leave'});ws.close();}};
    ws.onmessage=e=>{
      const m=JSON.parse(e.data);
      if(m.t==='busy'){store('session','era33-'+n,null);closing=true;app.hidden=false;tab.hidden=true;inbox.hidden=true;rooms();return;}
      if(m.t==='pick')return lobby(m);
      if(m.t==='welcome'){
        ui='CONNECTING';S.mode='online';app.hidden=true;tab.hidden=false;
        history.replaceState(null,'','?era=1933&room='+n);
        $('netBanner').style.display='none';
      }
      if(m.era||m.diplo?.era){era=m.era||m.diplo.era;renderInbox();}
      onNet(m);
      if(m.t==='snap'&&m.round===1&&!window.eraHelp){
        window.eraHelp=true;
        toast('1933 · Toprağa tıkla: diplomasi. Orta tuşla birlikleri seç, sağ tıkla general ata.','ok',8500);
      }
    };
    ws.onclose=ev=>{
      clearInterval(heartbeat);
      if(closing||S.phase==='ENDED')return;
      if(ev.reason==='replaced'){location.href='/';return;}
      $('netBanner').style.display='block';$('netBanner').textContent='Bağlantı kesildi. Yeniden bağlanılıyor…';
      setTimeout(()=>{if(!closing&&socket===ws)join(n);},2500);
    };
  }
  const kinds={call:'Savaşa davet',aid:'5 puan destek talebi',trade:'Ticaret · 5 tur +2 puan',border:'Yeni sınır',truce:'Ateşkes',annex:'Teslim oldu'};
  function renderInbox(){
    tab.textContent=`1933 · TEKLİFLER (${era.offers.length})`;
    tab.classList.toggle('urgent',!!era.offers.length);
    inbox.replaceChildren(button('KAPAT ×',()=>inbox.hidden=true));
    const add=text=>{const el=document.createElement('p');el.textContent=text;inbox.append(el);};
    add('İlişki 50+: ittifak · −20 ve altı: düşmanlık. Ortak ittifaklar en fazla dört ülke.');
    add('Orta tuşla kara birliklerini çerçevele. Sağ tık → General ata. Birliğe tekrar sağ tık → Hedef ata. Savaştığın ülkenin toprağını seç.');
    for(const g of S.you.generals||[])add(`General ${g.id} · ${g.members.length} birlik · ${g.target==null?'Hedef bekliyor':byID(g.enemy).name}`);
    for(const d of era.debts)add(`${byID(d.to).name} · ${d.left} puan borç · Her tur gelirin yarısı kesilir.`);
    if(!era.offers.length)add('Bekleyen özel teklif yok.');
    for(const o of era.offers){
      const note=o.enemy?' → '+byID(o.enemy).name:o.turns?` · ${o.turns} tur`:o.count?` · ${o.count} piksel`:'';
      add(`${byID(o.from).name}: ${kinds[o.kind]}${note} · Son tur ${o.exp-1}`);
      if(o.path)inbox.append(button('HARİTADA GÖR',()=>{
        inbox.hidden=true;centerOnCell(o.path[0]);startMode({preview:o.path},'Önerilen sınır · Karar için teklifleri aç');
      }));
      for(const accept of [true,false])inbox.append(button(o.kind==='annex'?(accept?'İLHAK ET':'BARIŞ YAP'):(accept?'KABUL':'REDDET'),()=>{
        cancelMode();send({t:'answer',id:o.id,accept});
      }));
    }
    inbox.append(button('ORTAK İTTİFAKLAR',()=>{inbox.hidden=true;openCouncil('union');}));
    inbox.append(button('DİPLOMASİ',()=>{inbox.hidden=true;openWindow('diplomacyWindow');}));
  }
  tab.onclick=()=>{inbox.hidden=!inbox.hidden;if(!inbox.hidden&&era)renderInbox();};
  function actions(t,box,grid){
    if(!era||!t.alive||!S.you.alive)return;
    const to=t.id,r=era.relations[to],w=warOf(S.me,to),pause=era.pause[to];
    const status=box.querySelector('.diplo-status');
    if(pause)status.textContent=`ATEŞKES · ${pause}. turda biter`;
    status.textContent+=` · İlişki ${r} ${r>=50?'• Dost':r<=-20?'• Düşman':''}`;
    if(era.trade[to])status.textContent+=` · Ticaret ${era.trade[to]}. tura kadar`;
    const push=(text,kind,cls='neutral',disabled=false,extra={})=>grid.append(mkBtn(cls,text,disabled,()=>send({t:'offer',kind,to,...extra})));
    const ally=grid.querySelector('.ally');
    if(ally&&r<50&&ally.textContent==='İTTİFAK KUR'){ally.disabled=true;ally.textContent='İTTİFAK · 50 GEREKİR';}
    if(!w){
      push('İLİŞKİ +12 · 2 P','improve','ally');
      push('KIŞKIRT −20 · 2 P','provoke','war');
      push('TİCARET · +2 P × 5 TUR','trade','peace',!!era.trade[to]||r<=-20);
      if(isAlly(S.me,to)){
        push('5 PUAN DESTEK İSTE','aid','gift');
        for(const [a,b,,active] of S.wars)if(active&&(a===S.me||b===S.me)){
          const enemy=a===S.me?b:a;
          if(!warOf(to,enemy)&&!isAlly(to,enemy))push('SAVAŞA ÇAĞIR: '+pl(enemy).name,'call','war',false,{enemy});
        }
      }
    }else{
      const peace=grid.querySelector('.peace');
      if(peace&&!peace.disabled)peace.textContent='SINIRLARI KORU · BARIŞ';
      const n=era.gains[to]||0;
      grid.append(mkBtn('peace',`SINIR ÇİZ · ${n} px`,!n,()=>startMode({to,path:[]},`En çok ${n} piksel · Köşelere tıkla`)));
      if(!pause)for(let turns=1;turns<=4;turns++)push(`ATEŞKES · ${turns} TUR`,'truce','neutral',false,{turns});
      if(era.first)grid.append(mkBtn('war','TESLİM OL',false,()=>{
        if(confirm(`Tüm savaşlar biter. ${byID(era.first).name} kalan topraklarının yaklaşık %60’ını alır. 200 puan borçlanırsın; tur gelirinin yarısı kesilir. Onaylıyor musun?`))send({t:'surrender'});
      }));
    }
  }
  function cancelMode(){mode=null;bar.hidden=true;isPainting=isDragging=false;}
  function startMode(next,text){
    closeAllWindows();clearGroup();setArmyMode();selectedArmyId=null;countryTip.hidden=true;
    mode=next;bar.hidden=false;bar.replaceChildren(document.createTextNode(text+' '));
    if(next.path){
      bar.append(button('GERİ AL',()=>next.path.pop()),button('BARIŞ ÖNER',()=>{
        if(next.path.length<3)return toast('En az üç köşe seç.','warn');
        send({t:'offer',kind:'border',to:next.to,path:next.path});cancelMode();
      }));
    }
    bar.append(button('İPTAL',cancelMode));
  }
  function intercept(e){
    if(!mode||mode.preview||e.button>0)return;
    e.preventDefault();e.stopImmediatePropagation();
    const i=cellFromEvent(e.touches?.[0]||e);
    if(i<0)return;
    if(mode.path){if(mode.path.length<160)mode.path.push(i);return;}
    if(!clientView.activeWar(S.me,S.grid[i]))return toast('Savaştığın ülkenin toprağını seç.','warn');
    send({t:'command',id:mode.id,idx:i});cancelMode();
  }
  canvas.addEventListener('mousedown',intercept,true);
  canvas.addEventListener('touchstart',intercept,{capture:true,passive:false});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){cancelMode();inbox.hidden=true;}});
  function army(menu,u){
    menu.querySelectorAll('.general33').forEach(el=>el.remove());
    const g=S.you.generals?.find(g=>g.members.includes(u.id));
    const add=(s,fn)=>menu.prepend(button(s,()=>{menu.hidden=true;fn();},'pixel-btn general33'));
    if(g){
      add('GENERALİ KOV · BU BİRLİK',()=>send({t:'dismiss',id:g.id,unit:u.id}));
      add(`GENERAL ${g.id} · HEDEF ATA`,()=>startMode({id:g.id},'Düşman toprağında hedef seç'));
    }
    if(!u.naval&&(!g||selectedGroup.size>1)){
      const ids=selectedGroup.size?[...selectedGroup]:[u.id];
      add(`GENERAL ATA · ${ids.length}`,()=>{
        send({t:'appoint',ids});clearGroup();selectedArmyId=null;
        toast('Birliğe sağ tıkla → Hedef ata.','ok');
      });
    }
  }
  function draw(){
    ctx.save();
    ctx.strokeStyle='#ffde79';ctx.lineWidth=2/scale;
    const path=mode?.path||mode?.preview;
    if(path?.length){
      traceArea(path);ctx.fillStyle='#ffe16855';ctx.fill();
      ctx.fillStyle='#fff';
      for(const i of path)ctx.fillRect(i%COLS,Math.floor(i/COLS),3/scale,3/scale);
    }
    for(const g of S.you.generals||[])if(g.target!=null){
      const x=g.target%COLS,y=Math.floor(g.target/COLS);
      ctx.beginPath();ctx.arc(x+.5,y+.5,10/scale,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#151e26';ctx.font=`bold ${13/scale}px monospace`;ctx.fillText('G'+g.id,x+11/scale,y);
    }
    ctx.restore();
  }
  window.era33={draw,actions,army};
  fetch('atlas1933.json').then(r=>r.json()).then(data=>{
    countries=data.countries;
    for(const c of countries){c.canvas=flagCanvasFromB64(c.flag);c.src=c.canvas.toDataURL();}
    let pos=0;
    for(const [id,n] of data.runs){ownership.fill(id,pos,pos+n);pos+=n;}
    if(!terrainImage.naturalWidth)terrainImage.addEventListener('load',paintAtlas,{once:true});
    const n=Number(new URLSearchParams(location.search).get('room'));
    if(Number.isInteger(n)&&n>0&&n<=6&&store('session','era33-'+n))join(n);
    else rooms();
  }).catch(err=>{console.error(err);info.textContent='Harita yüklenemedi. Sayfayı yenile.';});
})();
