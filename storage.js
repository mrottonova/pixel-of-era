'use strict';
window.pxPrefs=(()=>{
  const optional=['px_layout','px_lang','px_tab','px_menu_volume','px_country','px_flag','px_server'];
  const key='px_preferences_v1',temp={};
  function choice(){try{return localStorage.getItem(key)}catch{return null}}
  function get(k){
    try{
      if(optional.includes(k)&&choice()!=='yes'){
        return ['px_country','px_flag','px_server'].includes(k)?sessionStorage.getItem(k):temp[k]??null;
      }
      return localStorage.getItem(k);
    }catch{return null}
  }
  function set(k,v){
    try{
      if(optional.includes(k)&&choice()!=='yes'){
        if(['px_country','px_flag','px_server'].includes(k))sessionStorage.setItem(k,v);
        else temp[k]=v;
      }else localStorage.setItem(k,v);
    }catch{}
  }
  let panel;
  function save(allow){
    try{
      const values=optional.map(get);
      localStorage.setItem(key,allow?'yes':'no');
      optional.forEach((k,i)=>{
        if(!allow)localStorage.removeItem(k);
        if(values[i]!=null)set(k,values[i]);
        if(allow)sessionStorage.removeItem(k);
      });
    }catch{}
    panel.hidden=true;
  }
  function open(){
    if(!panel){
      panel=document.createElement('section');panel.id='pxChoice';
      panel.setAttribute('aria-label','Tarayıcı depolama tercihleri');
      panel.innerHTML=`<div><strong>Tercihlerin bu cihazda hatırlansın mı?</strong>
        <p>İzin verirsen ülke adını, bayrağını, sunucuyu, dil, görünüm, ses ve mod tercihlerini sonraki ziyaretlere saklarız. Reddetsen de oynayabilirsin. Oyun kaydı ve oturum için gerekli depolama devam eder. Kararını alt menüden değiştirebilirsin. <a href="cerezler.html">Çerezler</a> · <a href="kvkk.html">KVKK</a></p></div>
        <div><button type="button">Reddet</button><button type="button">İzin ver</button></div>`;
      const [no,yes]=panel.querySelectorAll('button');
      no.onclick=()=>save(false);yes.onclick=()=>save(true);
      document.body.append(panel);
    }
    panel.hidden=false;
    panel.querySelector('strong').textContent='Tercihlerin bu cihazda hatırlansın mı?'+(choice()?` (${choice()==='yes'?'Açık':'Kapalı'})`:'');
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if(document.getElementById('siteFooter')&&!choice())open();
  });
  return {get,set,open};
})();
