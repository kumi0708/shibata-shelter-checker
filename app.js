const $=id=>document.getElementById(id);
const hazardNames={flood:'洪水',landslide:'土砂災害',surge:'高潮',quake:'地震',tsunami:'津波',fire:'大規模火災',inland:'内水氾濫',volcano:'火山現象'};
const typeName=s=>s.kind==='shelter'?'避難所':'避難場所';
const name=s=>s.name+(s.subname?'（'+s.subname+'）':'');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v).normalize('NFKC').toLowerCase().replace(/\s+/g,'');
function distance(a,b){const r=Math.PI/180, dlat=(b.lat-a.lat)*r,dlon=(b.lon-a.lon)*r;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlon/2)**2;return 6371000*2*Math.asin(Math.min(1,Math.sqrt(h)))}
const fmt=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';
let sites=[],kind='all',pos=null,selected=null,markers=new Map(),locationLayer=null,group;
const map=L.map('map',{zoomControl:true,scrollWheelZoom:false}).setView([37.950,139.33],12);
const tiles=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxZoom:18,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'}).addTo(map);
let tileErrors=0;tiles.on('tileerror',()=>{if(++tileErrors>=4){$('map').setAttribute('aria-label','背景地図の取得に失敗しました。施設一覧は利用できます。');$('tile-status').hidden=false}});
group=L.layerGroup().addTo(map);
const icons={shelter:L.divIcon({className:'pin',html:'<span class="symbol">■</span>',iconSize:[23,23],iconAnchor:[11,11]}),area:L.divIcon({className:'pin area',html:'<span class="symbol">◆</span>',iconSize:[23,23],iconAnchor:[11,11]})};
function description(s){
 const hazard=s.kind==='area'?'<p><strong>災害種別（原CSVの指定）</strong></p><div class="pop-grid">'+Object.entries(hazardNames).map(([key,label])=>'<span class="'+(s.hazards[key]===true?'hazard-yes':'hazard-no')+'">'+esc(label)+' '+(s.hazards[key]===true?'○ 指定':s.hazards[key]===false?'× 対象外':'— 未記載')+'</span>').join('')+'</div>':'<p>災害種別：元CSVに項目なし</p>';
 return '<div><span class="chip '+s.kind+'">'+typeName(s)+'</span><span>'+esc(s.region)+'</span></div><b>'+esc(name(s))+'</b><p>'+esc(s.address)+'</p>'+(pos?'<p>直線距離：'+fmt(distance(pos,s))+'</p>':'')+'<p>想定収容人数：'+(s.capacity===null?'未記載':s.capacity.toLocaleString('ja-JP')+' 人')+'（空き人数ではありません）</p>'+(s.phone?'<p>施設電話：'+esc(s.phone)+'</p>':'')+(s.notes?'<p class="warn">⚠ '+esc(s.notes)+'</p>':'<p>特記事項：未記載</p>')+hazard+(s.kind==='area'&&s.overlap?'<p>指定避難所との重複あり（原CSV）</p>':'')+'<p><a href="https://maps.gsi.go.jp/#18/'+s.lat+'/'+s.lon+'/" target="_blank" rel="noopener">地理院地図で位置を確認 ↗</a></p><small>開設・安全性は未確認</small>';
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
 if(fromList){map.setView([s.lat,s.lon],Math.max(16,map.getZoom()),{animate:false});markers.get(s.key)?.openPopup();if(matchMedia('(max-width:760px)').matches)$('detail').scrollIntoView({block:'nearest'})}
}
function render({zoom=true}={}){
 const rows=filtered();$('count').textContent=rows.length;group.clearLayers();markers.clear();selected=null;$('detail').hidden=true;$('detail').replaceChildren();
 $('list').replaceChildren();
 for(const s of rows){
  const m=L.marker([s.lat,s.lon],{icon:icons[s.kind],title:name(s),alt:name(s),keyboard:true,riseOnHover:true}).bindPopup(description(s)).addTo(group);
  m.on('click',()=>select(s));markers.set(s.key,m);
  const b=document.createElement('button');b.className='entry';b.dataset.key=s.key;b.setAttribute('aria-current','false');
  b.innerHTML='<div class="rowtop"><span><span class="chip '+s.kind+'">'+typeName(s)+'</span><small style="display:inline">'+esc(s.region)+'</small></span>'+(pos?'<span class="distance">'+fmt(distance(pos,s))+'</span>':'')+'</div><strong>'+esc(name(s))+'</strong><small>'+esc(s.address)+'</small>'+(s.notes?'<span class="warn">⚠ '+esc(s.notes)+'</span>':'');
  b.addEventListener('click',()=>select(s,true));$('list').append(b)
 }
 if(!rows.length){const p=document.createElement('p');p.className='empty';p.textContent='該当施設がありません。条件を変更してください。';$('list').append(p)}
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
 const hz=$('hazard').value;$('filter-note').textContent=hz?hazardNames[hz]+'：原CSVの指定欄が1の避難場所のみ。特記事項・市の最新情報を確認してください。':'災害種別を指定すると、市CSVで「1」の避難場所だけを表示します。避難所の災害別情報は元データにありません。';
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
  const within=pos.lat>37.7&&pos.lat<38.2&&pos.lon>139.1&&pos.lon<139.7;
  if(within){locationLayer=L.layerGroup([L.circle([pos.lat,pos.lon],{radius:p.coords.accuracy,color:'#2259b5',weight:1,fillOpacity:.10}),L.circleMarker([pos.lat,pos.lon],{radius:7,color:'#fff',weight:2,fillColor:'#2767d7',fillOpacity:1}).bindTooltip('端末の現在地')]).addTo(map)}
  render({zoom:false});
  if(within&&filtered().length){const nearest=filtered()[0];map.fitBounds([[pos.lat,pos.lon],[nearest.lat,nearest.lon]],{padding:[45,45],maxZoom:16,animate:false})}else fit();
  $('location-status').textContent='現在地取得済み（精度 約'+Math.round(p.coords.accuracy)+' m）。直線距離順。'+(within?'':'新発田市周辺外のため、現在地マーカーは表示しません。')
 },e=>{$('locate').disabled=false;$('location-status').textContent=({1:'位置情報が許可されませんでした。地域検索をご利用ください。',2:'現在地を取得できませんでした。地域検索をご利用ください。',3:'位置情報の取得がタイムアウトしました。再試行できます。'}[e.code]||'現在地取得失敗。地域検索をご利用ください。')},{enableHighAccuracy:false,timeout:12000,maximumAge:0});
});
try{
 const r=await fetch('data/sites.json');if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();sites=data.sites;
 $('shelter-count').textContent=sites.filter(s=>s.kind==='shelter').length;$('area-count').textContent=sites.filter(s=>s.kind==='area').length;
 render();
}catch(e){$('list').innerHTML='<p class="empty">データの読み込みに失敗しました。再読み込みするか、市の公式情報をご確認ください。</p>';$('filter-note').textContent='データ取得エラー。';console.error(e)}
