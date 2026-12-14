// Public measurements used by the official SINCA map. No key, proxy or user location.
export const SOURCE='https://sinca.mma.gob.cl/index.php/json/listadomapa2k19/';
export const STATIONS=[
 {id:239,key:'D13',name:'Las Condes',lat:-33.3767735,lon:-70.5233268},
 {id:262,key:'D12',name:'La Florida',lat:-33.5166304,lon:-70.5881240},
 {id:190,key:'D15',name:'Pudahuel',lat:-33.4378114,lon:-70.7501712},
 {id:290,key:'D35',name:'Cerrillos II',lat:-33.4946275,lon:-70.6932985}
];
// SINCA environmental monitoring uses fixed winter time (UTC−04) throughout
// the year. This is the observation label, not the row's publication timestamp.
// Decreto 61 art. 2(t) and SMA Res. Ex. 1449: https://www.bcn.cl/leychile/navegar?idNorma=281728
export function parseSincaTime(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s))return null;
 const raw=s.replace(' ','T')+':00';
 const check=Date.parse(raw+'Z');
 if(!Number.isFinite(check)||new Date(check).toISOString().slice(0,19)!==raw)return null;
 return Date.parse(raw+'-04:00');
}
export function readStations(data,now=Date.now()){
 if(!Array.isArray(data))throw Error('Respuesta SINCA no reconocida');
 const series={};
 for(const s of STATIONS){
  const block=data.find(x=>x?.key===s.key);
  const feed=block?.realtime?.find(x=>x.code==='PM25');
  const rows=feed?.info?.rows;
  const byTime=new Map();
  for(const {c} of Array.isArray(rows)?rows:[]){
   const time=parseSincaTime(c?.[0]?.v), raw=c?.[3]?.v;
   if(time===null||time>now||typeof raw!=='string')continue;
   // c[1] is an offset for drawing the graph, not the PM concentration or index.
   // Use the two labeled numbers from the source; never inject its HTML.
   const m=/<strong>\s*(\d+(?:[.,]\d+)?)\s*(?:&micro;|µ|μ)g(?:&#8260;|\/|⁄)m<sup>3<\/sup>\s*<\/strong>\s*(\d{1,4})\s+ICAP\b/i.exec(raw);
   if(!m)continue;
   const pm=Number(m[1].replace(',','.')), icap=Number(m[2]);
   if(!Number.isFinite(pm)||pm<0||icap<0)continue;
   byTime.set(time,{time,pm,icap});
  }
  // Prefer the provider's structured 24-hour moving-average values for latest.
  const row=feed?.tableRow, time=parseSincaTime(row?.datetime);
  if(time!==null&&time<=now&&row?.icapText==='ICAP'&&Number.isFinite(row.value)&&row.value>=0&&Number.isFinite(row.icap)&&row.icap>=0){
   byTime.set(time,{time,pm:row.value,icap:row.icap});
  }
  series[s.key]=[...byTime.values()].sort((a,b)=>b.time-a.time).slice(0,48);
 }
 if(!Object.values(series).some(a=>a.length))throw Error('SINCA no devolvió observaciones utilizables');
 return series;
}
export function freshness(reading,now=Date.now(),verified=true){
 if(!reading||!Number.isFinite(reading.time)||reading.time>now)return 'empty';
 return verified && now-reading.time<=120*60*1000 ? 'recent' : 'stale';
}


// Official Chilean ICAP categories (MMA Región Metropolitana). The UI palette
// is a separate visual encoding, not an official Chilean color designation.
export function icapBand(i){
 if(!Number.isFinite(i)||i<0)return null;
 if(i<100)return {id:'green',label:'Bueno'};
 if(i<200)return {id:'yellow',label:'Regular'};
 if(i<300)return {id:'orange',label:'Alerta'};
 if(i<500)return {id:'red',label:'Preemergencia'};
 return {id:'purple',label:'Emergencia'};
}
