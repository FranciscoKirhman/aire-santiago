import {SOURCE,STATIONS,readStations,freshness,icapBand} from './sinca-data.mjs';
const el=id=>document.getElementById(id);
const date=new Intl.DateTimeFormat('es-CL',{dateStyle:'medium',timeStyle:'short',hourCycle:'h23',timeZone:'America/Santiago'});
const number=new Intl.NumberFormat('es-CL',{maximumFractionDigits:2});
const kv={favorites:'aire-fav',data:'aire.sinca.pm25.v2'};
const local={read(k,def){try{return JSON.parse(localStorage.getItem(k))??def}catch{return def}},write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const archive={D13:12,D12:14,D15:14,D35:14};
const archivedAt=Date.parse('2026-12-13T15:00:00-03:00'), archiveCaptured=Date.parse('2026-12-13T21:07:43.470837+00:00');
let saved=local.read(kv.favorites,[]);if(!Array.isArray(saved))saved=[];
let selected=STATIONS[0], order=STATIONS, favorites=false, index=local.read(kv.data,{checked:null,series:{}}), active=false, verifiedKeys=new Set(), attempted=false;
const sinca=s=>'https://sinca.mma.gob.cl/index.php/estacion/index/key/'+s.key;
const when=t=>Number.isFinite(t)?date.format(t):'sin dato';
function age(t,now=Date.now()){const m=Math.max(0,Math.floor((now-t)/60e3));return m<60?m+' min':m<1440?Math.floor(m/60)+' h '+m%60+' min':Math.floor(m/1440)+' d '+Math.floor(m%1440/60)+' h'}
function series(key){const rows=index?.series?.[key];return Array.isArray(rows)?rows.filter(r=>r&&Number.isFinite(r.time)&&Number.isFinite(r.icap)&&Number.isFinite(r.pm)&&r.time<=Date.now()):[]}
const latest=key=>series(key)[0];
const state=(r,key)=>freshness(r,Date.now(),navigator.onLine&&verifiedKeys.has(key));
function text(tag,t){const node=document.createElement(tag);node.textContent=t;return node}
function timeNode(t){const node=text('time',when(t));if(Number.isFinite(t))node.dateTime=new Date(t).toISOString();return node}
function clockAt(id,lab,t){el(id).replaceChildren(document.createTextNode(lab+': '),timeNode(t))}
function select(s){
 if(s.key!==selected.key){
  const map=el('waqi-map'), href=new URL(map.src);
  href.searchParams.set('lat',s.lat.toFixed(3));
  href.searchParams.set('lng',s.lon.toFixed(3));
  map.src=href.href;
  map.title='Mapa WAQI centrado en la estación pública '+s.name;
  el('waqi-title').textContent='Mapa AQI · '+s.name;
 }
 selected=s;render();el('hero').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
function render(){
 const r=latest(selected.key), status=state(r,selected.key), hero=el('hero');
 hero.dataset.state=status;
 const band=status==='recent'?icapBand(r.icap):null;
 hero.dataset.band=band?.id||'gray';
 el('hero-category').textContent=band?.label||(r?'No actual':'Sin dato');
 for(const swatch of document.querySelectorAll('#hero .scale-list li')){
  if(band?.id===swatch.dataset.band)swatch.setAttribute('aria-current','true');
  else swatch.removeAttribute('aria-current');
 }
 el('station-title').textContent=selected.name;
 el('hero-sinca').href=sinca(selected);
 el('hero-index').textContent=r?String(r.icap):'—';
 el('hero-index').dataset.digits=String(el('hero-index').textContent.length);
 el('measurement').textContent=r?'MP2,5: '+number.format(r.pm)+' µg/m³ · promedio móvil 24 h':'Todavía no hay una lectura horaria de MP2,5 verificable.';
 clockAt('observed','Hora observada',r?.time);
 clockAt('fetched','Última consulta con datos',index?.checked);
 const note=!navigator.onLine?'Sin conexión. Los registros guardados no son actuales.':active?'Consultando SINCA…':status==='recent'?'Observación de hace '+age(r.time)+'.':r?'No actual · observación de hace '+age(r.time)+'. Confirma en la fuente antes de salir.':attempted?'No hay una lectura verificable. Revisa el mapa o la ficha oficial.':'Esperando consulta.';
 el('status').textContent=note;
 el('refresh').disabled=active||!navigator.onLine;
 el('refresh').textContent=active?'Consultando…':'Actualizar';
 el('history-label').textContent='Historial de '+selected.name;
 const rows=series(selected.key).slice(0,24);
 el('history-body').replaceChildren(rows.length?historyTable(rows):text('p','Aún no hay observaciones horarias guardadas de esta estación.'));
 el('all').setAttribute('aria-pressed',String(!favorites));el('fav').setAttribute('aria-pressed',String(favorites));
 const cards=order.filter(s=>!favorites||saved.includes(s.id));
 el('list').replaceChildren(...(cards.length?cards.map(card):[text('p','Aún no tienes favoritas. Marca una estación en Todas.')]));
}
function historyTable(data){
 const table=document.createElement('table');table.className='records';
 const head=table.createTHead().insertRow();
 for(const k of ['Observado (Santiago)','ICAP','MP2,5 (24 h)'])head.append(text('th',k));
 for(const r of data){const row=table.insertRow();row.insertCell().append(timeNode(r.time));row.insertCell().textContent=r.icap;row.insertCell().textContent=number.format(r.pm)+' µg/m³'}
 return table;
}
function card(s){
 const r=latest(s.key), stateName=state(r,s.key), article=document.createElement('article');article.dataset.state=stateName;
 const top=document.createElement('div');top.className='row';
 const choose=text('button',s.name);choose.type='button';choose.className='choose';choose.setAttribute('aria-label','Mostrar estación '+s.name);
 if(s.key===selected.key)choose.setAttribute('aria-current','true');
 choose.onclick=()=>select(s);
 const star=text('button',saved.includes(s.id)?'★':'☆');star.type='button';star.id='star'+s.id;
 star.setAttribute('aria-label','Favorita: '+s.name);star.setAttribute('aria-pressed',String(saved.includes(s.id)));
 star.onclick=()=>{saved=saved.includes(s.id)?saved.filter(id=>id!==s.id):[...saved,s.id];if(!local.write(kv.favorites,saved))el('msg').textContent='Favoritas disponibles solo en esta sesión.';render();(el(star.id)||el('fav')).focus()};
 top.append(choose,star);
 const band=stateName==='recent'?icapBand(r.icap):null;
 article.dataset.band=band?.id||'gray';
 const badge=text('strong',r?'ICAP '+r.icap+' · '+(band?.label||'no actual'):'Sin lectura horaria');badge.className='tag';
 const observed=text('p',r?'Observado: '+when(r.time):'El registro anterior está en la exportación archivada.');
 const link=text('a','Ficha SINCA');link.href=sinca(s);
 article.append(top,badge,observed,link);
 return article;
}
function archives(){
 const box=el('archives-body');
 box.append(text('p','Copia histórica vía Dato Ambiental. El ICAP de esta exportación no se usa para representar el MP2,5 actual.'));
 const table=document.createElement('table');table.className='records';
 for(const s of STATIONS){const row=table.insertRow();row.insertCell().textContent=s.name;row.insertCell().textContent='ICAP '+archive[s.key]}
 const dates=text('p','Observado: '+when(archivedAt)+' · Captura del portal: '+when(archiveCaptured)+' (Santiago).');
 const origin=text('a','Consultar Dato Ambiental');origin.href='https://datoambiental.cl/aire?region=Metropolitana';
 box.append(table,dates,origin);
}
function merge(next){
 const result={};
 for(const s of STATIONS){const readings=new Map(series(s.key).map(r=>[r.time,r]));for(const r of next[s.key])readings.set(r.time,r);result[s.key]=[...readings.values()].sort((a,b)=>b.time-a.time).slice(0,48)}
 return result;
}
async function refresh(){
 if(active||!navigator.onLine)return;
 active=true;attempted=true;render();
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9500);
 try{
  const response=await fetch(SOURCE,{cache:'no-store',signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('SINCA no respondió');
  const checked=Date.now(), incoming=readStations(await response.json(),checked);
  const merged=merge(incoming);
  verifiedKeys=new Set(STATIONS.filter(s=>incoming[s.key][0]?.time===merged[s.key][0]?.time&&incoming[s.key].length).map(s=>s.key));
  index={checked,series:merged};local.write(kv.data,index);
 }catch{verifiedKeys.clear()}finally{clearTimeout(timer);active=false;render()}
}
el('refresh').onclick=refresh;
el('all').onclick=()=>{favorites=false;order=STATIONS;render()};
el('fav').onclick=()=>{favorites=true;render()};
el('near').onclick=()=>{
 if(!navigator.geolocation){el('msg').textContent='Ubicación no disponible en este navegador.';return}
 el('msg').textContent='Buscando tu ubicación…';el('near').disabled=true;
 // Coordinates never leave the device; only compare to the four public stations here.
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
  const distance=s=>Math.hypot(s.lat-c.latitude,(s.lon-c.longitude)*Math.cos(c.latitude*Math.PI/180));
  order=[...STATIONS].sort((a,b)=>distance(a)-distance(b));favorites=false;
  el('msg').textContent='Estaciones ordenadas por cercanía. Tu ubicación no se envía.';
  el('near').disabled=false;select(order[0]);
 },()=>{el('near').disabled=false;el('msg').textContent='No se pudo obtener tu ubicación. Puedes elegir una estación en la lista.'},{timeout:10000,maximumAge:60000});
};
window.addEventListener('online',refresh);
window.addEventListener('offline',()=>{verifiedKeys.clear();render()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();if(Date.now()-(index?.checked||0)>30*60*1000)refresh()}});
setInterval(()=>{if(!document.hidden)render()},60000);
const frame=el('frame'),unlock=el('unlock'),coarse=matchMedia('(pointer:coarse)');function lockMap(){unlock.hidden=!coarse.matches}unlock.onclick=()=>{unlock.hidden=true};if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{if(!e.isIntersecting)lockMap()}).observe(frame);if(coarse.addEventListener)coarse.addEventListener('change',lockMap);lockMap();
archives();render();refresh();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
