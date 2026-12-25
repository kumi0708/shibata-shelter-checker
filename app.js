const $=id=>document.getElementById(id);
const hazardNames={flood:'洪水',landslide:'土砂災害',surge:'高潮',quake:'地震',tsunami:'津波',fire:'大規模火災',inland:'内水氾濫',volcano:'火山現象'};
const typeName=s=>s.kind==='shelter'?(s.welfare?'福祉避難所':'避難所'):'避難場所';
const name=s=>s.name+(s.subname?'（'+s.subname+'）':'');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v).normalize('NFKC').toLowerCase().replace(/\s+/g,'');
function distance(a,b){const r=Math.PI/180, dlat=(b.lat-a.lat)*r,dlon=(b.lon-a.lon)*r;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlon/2)**2;return 6371000*2*Math.asin(Math.min(1,Math.sqrt(h)))}
const fmt=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';
let sites=[],citySites=[],gsiIndex=null,kind='all',pos=null,selected=null,markers=new Map(),locationLayer=null,group,visibleRows=[],listLimit=120,activeArea='15206',activeSource='city',loadSeq=0;
const batches=new Map();
const SHIBATA='15206';
const map=L.map('map',{zoomControl:true,scrollWheelZoom:false}).setView([37.950,139.33],12);
const tiles=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxZoom:18,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'}).addTo(map);
let tileErrors=0;tiles.on('tileerror',()=>{if(++tileErrors>=4){$('map').setAttribute('aria-label','背景地図の取得に失敗しました。施設一覧は利用できます。');$('tile-status').hidden=false}});
group=L.layerGroup().addTo(map);
const icons={shelter:L.divIcon({className:'pin',html:'<span class="symbol">■</span>',iconSize:[23,23],iconAnchor:[11,11]}),area:L.divIcon({className:'pin area',html:'<span class="symbol">◆</span>',iconSize:[23,23],iconAnchor:[11,11]})};
function description(s){
 const hazard=s.kind==='area'?'<p><strong>災害種別（原CSVの指定）</strong></p><div class="pop-grid">'+Object.entries(hazardNames).map(([key,label])=>'<span class="'+(s.hazards[key]===true?'hazard-yes':'hazard-no')+'">'+esc(label)+' '+(s.hazards[key]===true?'○ 指定':s.hazards[key]===false?'× 対象外':'— 未記載')+'</span>').join('')+'</div>':'<p>災害種別：元データに項目なし</p>';
 return '<div><span class="chip '+s.kind+'">'+typeName(s)+'</span><span>'+esc(s.region)+'</span></div><b>'+esc(name(s))+'</b><p>'+esc(s.address)+'</p>'+(pos?'<p>直線距離：'+fmt(distance(pos,s))+'</p>':'')+'<p>想定収容人数：'+(s.capacity===null?'未記載':s.capacity.toLocaleString('ja-JP')+' 人')+'（空き人数ではありません）</p>'+(s.phone?'<p>施設電話：'+esc(s.phone)+'</p>':'')+(s.notes?'<p class="warn">⚠ '+esc(s.notes)+'</p>':'<p>特記事項：未記載</p>')+(s.welfare?'<p class="warn">福祉避難所：受入条件・開設は自治体に確認してください。</p>':'')+(s.accept?'<p>受入対象者：'+esc(s.accept)+'（原データ）</p>':'')+(s.necessary?'<p>その他：'+esc(s.necessary)+'</p>':'')+hazard+(s.kind==='area'&&s.overlap?(s.source==='gsi'?'<p>指定避難所と住所が同一（原CSV）</p>':'<p>指定避難所との重複あり（原CSV）</p>'):'')+ '<p>出典：'+esc(s.source==='gsi'?'国土地理院（DB更新 '+(gsiIndex?.cities[s.city]?.gsiUpdated||'不明')+'）':'新発田市 2024-08-01')+'</p>'+'<p><a href="https://maps.gsi.go.jp/#18/'+s.lat+'/'+s.lon+'/" target="_blank" rel="noopener">地理院地図で位置を確認 ↗</a></p><small>開設・安全性は未確認</small>';
}
function filtered(){
 const q=norm($('query').value),region=$('region').value,hz=$('hazard').value;
 let result=sites.filter(s=>(kind==='all'||kind===s.kind)&&(!region||s.region===region)&&(!q||norm(name(s)+' '+s.address).includes(q))&&(!hz||(s.kind==='area'&&s.hazards[hz]===true)));
 if(pos&&$('sort').value==='distance')result.sort((a,b)=>distance(pos,a)-distance(pos,b));
 return result;
}
function fit(rows=filtered()){
 if(rows.length===1)map.setView([rows[0].lat,rows[0].lon],16,{animate:false});
 else if(rows.length)map.fitBounds(rows.map(s=>[s.lat,s.lon]),{padding:[26,26],maxZoom:16,animate:false});
}
function select(s,fromList=false){
 selected=s.key;document.querySelectorAll('.entry').forEach(e=>e.setAttribute('aria-current',String(e.dataset.key===selected)));
 $('detail').hidden=false;$('detail').innerHTML=description(s);
 if(fromList){map.setView([s.lat,s.lon],Math.max(16,map.getZoom()),{animate:false});const m=markers.get(s.key);if(m){if(group.zoomToShowLayer)group.zoomToShowLayer(m,()=>m.openPopup());else m.openPopup()}if(matchMedia('(max-width:760px)').matches)$('detail').scrollIntoView({block:'nearest'})}
}
function renderList(){
 $('list').replaceChildren();
 for(const s of visibleRows.slice(0,listLimit)){
 const b=document.createElement('button');b.className='entry';b.dataset.key=s.key;b.setAttribute('aria-current',String(s.key===selected));
 b.innerHTML='<div class="rowtop"><span><span class="chip '+s.kind+'">'+typeName(s)+'</span><small style="display:inline">'+esc(s.region)+'</small></span>'+(pos?'<span class="distance">'+fmt(distance(pos,s))+'</span>':'')+'</div><strong>'+esc(name(s))+'</strong><small>'+esc(s.address)+'</small>'+(s.notes?'<span class="warn">⚠ '+esc(s.notes)+'</span>':'')+(s.accept?'<small>受入対象者：'+esc(s.accept)+'</small>':'');
 b.addEventListener('click',()=>select(s,true));$('list').append(b)
 }
 if(!visibleRows.length){const p=document.createElement('p');p.className='empty';p.textContent='該当する掲載データがありません。条件または自治体の公式情報をご確認ください。';$('list').append(p)}
 $('more').hidden=visibleRows.length<=listLimit;$('more').textContent='さらに表示（'+Math.min(listLimit,visibleRows.length)+' / '+visibleRows.length+'件）';
}
$('more').addEventListener('click',()=>{listLimit+=120;renderList()});
function render({zoom=true}={}){
 const rows=filtered();visibleRows=rows;listLimit=120;$('count').textContent=rows.length;
 map.removeLayer(group);markers.clear();selected=null;$('detail').hidden=true;$('detail').replaceChildren();
 const cluster=rows.length>150&&typeof L.markerClusterGroup==='function';
 group=cluster?L.markerClusterGroup({maxClusterRadius:45,disableClusteringAtZoom:16,showCoverageOnHover:false,spiderfyOnMaxZoom:true,iconCreateFunction:c=>L.divIcon({className:'cluster '+(c.getChildCount()>99?'large':''),html:'<div>'+c.getChildCount()+'</div>',iconSize:[38,38]})}):L.layerGroup();
 const layers=[];
 for(const s of rows){
 const m=L.marker([s.lat,s.lon],{icon:icons[s.kind],title:name(s),alt:name(s),keyboard:true,riseOnHover:true}).bindPopup(description(s));m.on('click',()=>select(s));m.on('add',()=>m.getElement()?.setAttribute('aria-label',name(s)+' '+typeName(s)));markers.set(s.key,m);layers.push(m)
 }
 if(cluster)group.addLayers(layers);else layers.forEach(m=>group.addLayer(m));group.addTo(map);
 renderList();
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
 const hz=$('hazard').value;$('filter-note').textContent=hz?hazardNames[hz]+'：原データの指定欄が1の避難場所のみ。特記事項と自治体の最新情報を確認してください。':'災害種別を指定すると、原データで「1」の避難場所だけを表示します。避難所の災害別情報は元データにありません。';
 if(zoom)fit(rows)
}
document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.kind;if(kind!=='area')$('hazard').value='';render()}));
$('hazard').addEventListener('change',()=>{if($('hazard').value)kind='area';render()});
for(const id of ['region','query'])$(id).addEventListener(id==='query'?'input':'change',()=>render());
$('sort').addEventListener('change',()=>render({zoom:false}));
$('fit').addEventListener('click',()=>fit());
$('reset').addEventListener('click',()=>{kind='all';$('region').value='';$('hazard').value='';$('query').value='';$('sort').value=pos?'distance':'name';render()});
$('locate').addEventListener('click',()=>{
 if(!navigator.geolocation){$('location-status').textContent='このブラウザでは現在地を取得できません。';return}
 $('locate').disabled=true;$('location-status').textContent='現在地を取得中…';
 navigator.geolocation.getCurrentPosition(p=>{
  pos={lat:p.coords.latitude,lon:p.coords.longitude};$('locate').disabled=false;$('sort').options[1].disabled=false;$('sort').value='distance';
  if(locationLayer)map.removeLayer(locationLayer);
  const within=pos.lat>36.5&&pos.lat<38.7&&pos.lon>137.3&&pos.lon<140.5;
  if(within){locationLayer=L.layerGroup([L.circle([pos.lat,pos.lon],{radius:p.coords.accuracy,color:'#2259b5',weight:1,fillOpacity:.10}),L.circleMarker([pos.lat,pos.lon],{radius:7,color:'#fff',weight:2,fillColor:'#2767d7',fillOpacity:1}).bindTooltip('端末の現在地')]).addTo(map)}
  render({zoom:false});
  if(within&&filtered().length){const nearest=filtered()[0];map.fitBounds([[pos.lat,pos.lon],[nearest.lat,nearest.lon]],{padding:[45,45],maxZoom:16,animate:false})}else fit();
  $('location-status').textContent='現在地取得済み（精度 約'+Math.round(p.coords.accuracy)+' m）。直線距離順。'+(within?'':'新潟県周辺外のため、現在地マーカーは表示しません。')
 },e=>{$('locate').disabled=false;$('location-status').textContent=({1:'位置情報が許可されませんでした。地域検索をご利用ください。',2:'現在地を取得できませんでした。地域検索をご利用ください。',3:'位置情報の取得がタイムアウトしました。再試行できます。'}[e.code]||'現在地取得失敗。地域検索をご利用ください。')},{enableHighAccuracy:false,timeout:12000,maximumAge:0});
});
async function json(url){const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
async function getIndex(){
 if(gsiIndex)return gsiIndex;
 gsiIndex=await json('data/gsi/index.json');
 const sel=$('municipality'),current=sel.value;sel.replaceChildren();
 for(const [value,label] of [['15206','新発田市'],['all','新潟県全域'],...Object.entries(gsiIndex.cities).filter(([code])=>code!==SHIBATA).map(([code,c])=>[code,c.name])]){
 const option=document.createElement('option');option.value=value;option.textContent=label;sel.append(option)
 }
 sel.value=current;return gsiIndex;
}
async function getBatch(file){if(!batches.has(file)){const promise=json('data/gsi/'+file);batches.set(file,promise);promise.catch(()=>batches.delete(file))}return batches.get(file)}
function decode(code,r){return {key:'gsi-'+r[1]+'-'+r[0],sourceId:r[0],source:'gsi',city:code,kind:r[1]?'area':'shelter',region:gsiIndex.cities[code].name,name:r[2],subname:'',address:r[3],lat:r[4],lon:r[5],notes:r[6],capacity:null,phone:'',hazards:Object.fromEntries(Object.keys(hazardNames).map((k,i)=>[k,(r[7]&(1<<i))!==0])),overlap:!!r[8],welfare:!r[1]&&r[0].slice(-2,-1)==='2',accept:r[9],necessary:r[10]}}
function stats(){
 $('shelter-count').textContent=sites.filter(s=>s.kind==='shelter').length;
 $('area-count').textContent=sites.filter(s=>s.kind==='area').length;
}
function updateSourceUI(code,source){
 const local=code===SHIBATA&&source==='city';
 $('source-control').hidden=code!==SHIBATA;$('region').disabled=!local;$('region').value='';
 $('area-title').textContent=code==='all'?'新潟県全域':(code===SHIBATA?'新発田市':gsiIndex?.cities[code]?.name||'市町村');
 const g=code==='all'?null:gsiIndex?.cities[code];
 $('coverage-note').textContent=local?'市オープンデータ・4地域':code==='all'?'30市町村 / 公開データのみ':'国土地理院登録データ / 公開データのみ';
 $('date-stamp').textContent=local?'2024.08.01':(code==='all'?'2026-12-22':g?.gsiUpdated||'—').replaceAll('-','.');
 $('source-stamp').textContent=local?'新発田市オープンデータ / 非公式':'国土地理院 DB更新日 / 非公式';
 $('emergency-link').href=code===SHIBATA?'https://www.city.shibata.lg.jp/1008718/index.html':'https://www.bousai.pref.niigata.jp/';
 $('emergency-link').textContent=code===SHIBATA?'新発田市の防災・緊急情報 ↗':'新潟県防災ポータル ↗';
 $('hazard-link').href=code===SHIBATA?'https://www.city.shibata.lg.jp/kurashi/iza/sonae/1008873/1008875.html':code==='15385'?'https://www.town.aga.niigata.jp/kurashi_tetsuzuki/anzen_anshin/shobo_bosai/654.html':'https://www.bousai.pref.niigata.jp/summary/summary.html';
 $('hazard-link').textContent=code===SHIBATA?'市ハザードマップ ↗':code==='15385'?'阿賀町ハザードマップ ↗':'県防災マップ ↗';
}
async function switchArea(code=$('municipality').value,source=$('source').value){
 const seq=++loadSeq;const local=code===SHIBATA&&source==='city';activeArea=code;activeSource=local?'city':'gsi';
 // Remove previous city's result immediately; never mislabel an old dataset.
 sites=[];kind='all';$('query').value='';$('region').value='';$('hazard').value='';$('area-status').textContent='データを読み込み中…';stats();render({zoom:false});$('locate').disabled=true;
 try {
 if(local){sites=citySites;}
 else{
 const index=await getIndex();if(seq!==loadSeq)return;const codes=code==='all'?Object.keys(index.cities):[code];
 const rows=await Promise.all(codes.map(async c=>{const batch=await getBatch(index.cities[c].file);return batch[c].map(r=>decode(c,r))}));if(seq!==loadSeq)return;sites=rows.flat()
 }
 updateSourceUI(code,source);
 let note=local?'市公式CSV 2024-08-01（取得 2026-12-25）。':(code==='all'?'県内全30市町村（避難場所は29市町村で公開）。阿賀町は国土地理院で避難所のみ公開。':'国土地理院のDB更新日は指定日と異なります。')+' 取得 2026-12-25。';
 if(!local&&code!=='15385')note+=' 避難所には福祉避難所も含みます。';
 if(code==='15385')note='阿賀町の指定緊急避難場所は国土地理院で未公開（存在しないという意味ではありません）。町のハザードマップを確認してください。';
 $('area-status').textContent=note+' 最新かつ詳細な状況は自治体に確認。';stats();render();$('locate').disabled=false;
 const url=new URL(location.href);if(code===SHIBATA&&local){url.searchParams.delete('area');url.searchParams.delete('source')}else{url.searchParams.set('area',code);if(code===SHIBATA)url.searchParams.set('source','gsi');else url.searchParams.delete('source')}history.replaceState(null,'',url);
 }catch(e){if(seq!==loadSeq)return;updateSourceUI(code,source);$('area-status').textContent='データを取得できません。再選択または市町村の公式情報をご確認ください。';$('list').innerHTML='<p class="empty">データ読み込みエラー</p>';console.error(e)}
}
$('municipality').addEventListener('change',()=>{$('source').value='city';switchArea()});
$('source').addEventListener('change',()=>switchArea());
try{
 const data=await json('data/sites.json');citySites=data.sites.map(s=>({...s,city:SHIBATA,source:'city'}));sites=citySites;
 stats();render();updateSourceUI(SHIBATA,'city');$('area-status').textContent='市公式CSV 2024-08-01（取得 2026-12-25）。最新かつ詳細な状況は自治体に確認。';
 try{
 const idx=await getIndex();const params=new URLSearchParams(location.search);const requested=params.get('area');if(requested==='all'||idx.cities[requested]){$('municipality').value=requested;$('source').value=params.get('source')==='gsi'?'gsi':'city';switchArea()}
 }catch(e){$('area-status').textContent='市CSVは表示中。県データ一覧の取得に失敗しました。再読み込みしてください。';console.error(e)}
}catch(e){$('list').innerHTML='<p class="empty">データの読み込みに失敗しました。再読み込みするか、自治体の公式情報をご確認ください。</p>';$('filter-note').textContent='データ取得エラー。';console.error(e)}
