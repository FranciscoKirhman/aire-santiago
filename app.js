const issued={"La Florida": ["14", "Bueno", "2026-12-13T15:00-03:00", "2026-12-13T21:07:43.470837+00:00"], "Las Condes": ["12", "Bueno", "2026-12-13T15:00-03:00", "2026-12-13T21:07:43.470837+00:00"], "Pudahuel": ["14", "Bueno", "2026-12-13T15:00-03:00", "2026-12-13T21:07:43.470837+00:00"], "Cerrillos II": ["14", "Bueno", "2026-12-13T15:00-03:00", "2026-12-13T21:07:43.470837+00:00"]};
const stations=[
 {id:239,name:'Las Condes',e:358305,n:6305906,lat:-33.38,lon:-70.52},
 {id:262,name:'La Florida',e:352504,n:6290304,lat:-33.52,lon:-70.59},
 {id:190,name:'Pudahuel',e:337311,n:6298809,lat:-33.44,lon:-70.75},
 {id:290,name:'Cerrillos II',e:342703,n:6292596,lat:-33.50,lon:-70.69}
];
const el=id=>document.getElementById(id);
const format=new Intl.DateTimeFormat('es-CL',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Santiago'});
el('checked').textContent=format.format(new Date('2026-12-13T21:26:23Z'));
let saved=[];try{let value=JSON.parse(localStorage.getItem('aire-fav')||'[]');if(Array.isArray(value))saved=value}catch{}
let favorites=false,order=stations;
function render(){
 el('all').setAttribute('aria-pressed',String(!favorites));el('fav').setAttribute('aria-pressed',String(favorites));
 let rows=order.filter(s=>!favorites||saved.includes(s.id));
 el('list').replaceChildren();el('map').replaceChildren();
 if(!rows.length)el('list').textContent='Aún no tienes favoritas. En Todas, toca la estrella de una estación.';
 for(const s of rows){
 let card=document.createElement('article');card.tabIndex=-1;card.innerHTML='<div class="row"><h3></h3><button></button></div><strong class="tag">Sin lectura disponible</strong><p>MP2,5 · MP10 · Ozono<br>Sin concentración, categoría ICAP ni hora de observación verificadas.</p><a>Ver ficha SINCA</a>';card.querySelector('h3').textContent=s.name;
 const [index,category,observed,captured]=issued[s.name];card.querySelector('.tag').textContent='Último registro exportado · ICAP '+index+' ('+category+')';card.querySelector('p').textContent='Observado: '+format.format(new Date(observed))+'\nCaptura del portal: '+format.format(new Date(captured))+'\nHoras de Santiago · Registro preliminar';
 const star=card.querySelector('button');star.textContent=saved.includes(s.id)?'★':'☆';star.setAttribute('aria-label','Favorita: '+s.name);star.setAttribute('aria-pressed',String(saved.includes(s.id)));star.onclick=()=>{saved=saved.includes(s.id)?saved.filter(id=>id!==s.id):[...saved,s.id];try{localStorage.setItem('aire-fav',JSON.stringify(saved))}catch{el('msg').textContent='Favoritas disponibles solo en esta sesión.'}render();(document.getElementById('star'+s.id)||el('fav')).focus()};star.id='star'+s.id;
 card.querySelector('a').href='https://sinca.mma.gob.cl/index.php/estacion/index/id/'+s.id;el('list').append(card);
 let pin=document.createElement('button');pin.textContent=s.name;pin.style.left=(18+64*(s.e-337311)/20994)+'%';pin.style.top=(15+70*(6305906-s.n)/15602)+'%';pin.onclick=()=>{card.focus({preventScroll:true});card.scrollIntoView({block:'center'})};el('map').append(pin);
 }}
el('all').onclick=()=>{favorites=false;render()};el('fav').onclick=()=>{favorites=true;render()};
el('near').onclick=()=>{if(!navigator.geolocation){el('msg').textContent='Ubicación no disponible.';return}el('msg').textContent='Buscando tu ubicación…';navigator.geolocation.getCurrentPosition(({coords:c})=>{const distance=s=>Math.hypot(s.lat-c.latitude,(s.lon-c.longitude)*Math.cos(c.latitude*Math.PI/180));order=[...stations].sort((a,b)=>distance(a)-distance(b));favorites=false;render();el('msg').textContent='Orden aproximado por cercanía. Tu ubicación solo se usa en este dispositivo.'},()=>{el('msg').textContent='No se pudo obtener tu ubicación. Puedes elegir una estación en el mapa.'},{timeout:10000})};
function connection(){el('status').textContent=navigator.onLine?'Sin mediciones en directo':'Sin conexión · Copia guardada, sin datos actuales'}window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();render();
const frame=el('frame'),unlock=el('unlock'),coarse=matchMedia('(pointer:coarse)');function lockMap(){unlock.hidden=!coarse.matches}unlock.onclick=()=>{unlock.hidden=true};if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{if(!e.isIntersecting)lockMap()}).observe(frame);if(coarse.addEventListener)coarse.addEventListener('change',lockMap);lockMap();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
