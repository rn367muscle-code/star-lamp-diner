const $=s=>document.querySelector(s),hud=$('#hud'),overlay=$('#overlay');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const btn=(a,text,cls='',disabled=false)=>`<button data-a="${a}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const card=s=>'<div class="card stack">'+s+'</div>',note=s=>'<div class="note">'+s+'</div>';
const warning=s=>'<div class="warning">'+s+'</div>';
const row=(l,r)=>'<div class="row"><span>'+l+'</span><span>'+r+'</span></div>';
const tbl=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const face=h=>h>=75?'滿意':h>=45?'普通':h>=15?'不滿':'低落';
const stars=()=>g.star?'★'.repeat(g.star):'☆ 0 星';
const date=()=>g.year+'年 '+g.month+'月'+g.day+'日（'+week[g.day-1]+'）';
const entryLine=d=>'進店率 '+(d.walkers?100*d.groups/d.walkers:0).toFixed(1)+'%（路過 '+d.walkers+' 組，進來 '+d.groups+' 組）';
const eventLine=(name,boost,weather)=>[g.day>=6?'週末':'',name,'客流 ×'+Number((boost*(weather?weatherRate(weather):1)).toFixed(4))].filter(Boolean).join(' · ');
const funds=()=>'可用 '+cash(g.money-equipmentReserve())+(equipmentReserve()?'（已預留基本設備款）':'');
const progress=(label,value,max)=>'<div class="progress"><small>'+label+'</small><progress aria-label="'+label+'" value="'+value+'" max="'+max+'"></progress></div>';
function experience(w){
 const lv=staffLevel(w),goal=xpSteps[lv];
 return progress('Lv.'+lv+'　'+w.xp+(goal?' / '+goal+' XP':' XP · 滿級'),w.xp,goal||w.xp);
}
function researchStatus(){
 if(!g.research)return '';
 const {id,days}=g.research,d=dishes[id];
 return progress(d.name+' · 研發 '+days+' / '+d.study.days+' 天',days,d.study.days);
}
function yesterdayLine(m){
 const s=yesterdayFor(m);
 return '<small>昨日售出 '+(s?s.sold:'—')+'／作廢 '+(s?s.waste:'—')+(s?.out?'　<b class="warn">售罄</b>':'')+'</small>';
}
const stockLabel=m=>'<span class="stock '+(lowStock(m)?'low':'')+'">'+(m.left?'剩 '+m.left:'售罄 0')+' / '+m.qty+' 份</span>';
const supplyButton=m=>btn('supply:'+m.id,m.paused?'恢復供應':'暫停供應',m.paused?'gold':'');
const debt=()=>g.money<0?warning('資金不足！連續兩次月底負債就會倒閉。'):'';
let page='',stack=[],setup=false,tool=0,rotate=false,picked=null,focusDish=0,selected=null,manual=null,toastId;
function toast(s){
 $('#toast').textContent=s;clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').textContent='',2700);
}
function panel(title,body,foot='',canClose=true){
 overlay.innerHTML='<div class="shade"><section role="dialog" aria-label="'+title+'" class="panel bevel '+page+'">'+titleBar(title,canClose===true?'back':canClose)+'<div class="content">'+body+'</div>'+(foot?'<footer>'+foot+'</footer>':'')+'</section></div>';
}
function go(next){stack.push([page,$('.content')?.scrollTop||0]);showPage(next)}
function showPage(next){
 page=next;enterEditor(next);checkpoint();render();
}
function back(){
 const [prev,pos]=stack.pop()||['',0];page=prev;render();if($('.content'))$('.content').scrollTop=pos;
}
function show(next=''){stack=[];showPage(next)}
function rerender(){
 const pos=$('.content')?.scrollTop;render();if(pos&&$('.content'))$('.content').scrollTop=pos;
}
function step(label,key,v,locked=false){
 return row(label,'<div class="step">'+(locked?'':btn('dec:'+key,'−'))+'<b>'+v+'</b>'+(locked?'':btn('inc:'+key,'＋'))+'</div>');
}
function select(key,value,options,disabled=false){
 return '<select data-key="'+key+'" '+(disabled?'disabled':'')+'>'+options.map(([v,name])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+name+'</option>').join('')+'</select>';
}
const who=(key,id)=>select(key,id,waiters().map(w=>[w.id,w.name]),g.phase==='open');
function render(){
 renderHud();overlay.innerHTML='';
 const live=g.phase==='open',wizard=setup&&stack.length===0;

 switch(page){
 case 'name':
  panel('掛上新招牌',note('從 5,000,000 元開始，經營你的第一間小館。')+
  '<label style="display:block">店名（3～12 字）<input id="name" maxlength="12" value="'+esc(g.name)+'"></label>',btn('title','返回')+btn('name','選擇地點','primary'),false);break;
 case 'site':siteWindow();break;
 case 'preview':previewWindow();break;
 case 'decor':
  panel('內外裝潢',row('可用 '+cash(g.money),btn('cheap','選最省'))+note('每款依序顯示價格、高級感與流行感。每項月維修費 3,000 元。')+
   finishes.map((group,i)=>'<h3>'+kinds[i]+'</h3><div class="choices">'+group.map(([name,p,a,b,color],j)=>btn('finish:'+i+':'+j,'<span class="swatch" style="background:'+color+'"></span>'+name+'<small>'+cash(p)+'<br>'+a+' ／ '+b+'</small>',g.finish[i]===j?'chosen':'')).join('')+'</div>').join(''),
   '<small>共 '+cash(decorCost())+'<br>餘 '+cash(g.money-decorCost())+'</small>'+btn('buy','確認裝潢','primary'),false);break;
 case 'layout':construction(wizard);break;
 case 'accents':
  panel('小型裝潢',note(funds()+'　評價 +'+accentBonus('rating')+' · 進店機率 +'+accentBonus('entry')+'%<br>直接裝在店內外，不占格、免維修。每款限購一次，無法退回。')+
   accents.map((a,i)=>card(row('<b>'+a.name+'</b>　<span class="tag">'+(a.entry?'進店 +'+a.entry+'%':'評價 +'+a.rating)+'</span>',
   hasAccent(a.key)?'<b class="good">已裝設</b>':btn('buyAccent:'+i,cash(a.price),'primary',!canInvest(a.price))))).join(''),
   btn('back','返回擺設'));break;
 case 'item':{
  const o=obj(picked),it=items[o.type];
  panel(it.name,note(o.w+' × '+o.h+' 格　月維修 '+cash(it.repair)+(o.type===2?'　清潔容量 18 人次':''))+
   (it.seats||o.type===1?waiters().length?row('負責服務生',it.seats?who('owner',o.owner):who('cashier',g.cashier)):note('雇用服務生後可以分工。'):''),
   btn('remove','退回 '+cash(it.price),'red')+btn('back','完成','primary'));break;
 }
 case 'home':
  panel('指定待機服務生',waiters().map(w=>btn('home:'+w.id,w.name)).join(' ')||note('請先雇用服務生。'));break;
 case 'crew':crewWindow(live,wizard);break;
 case 'menu':menuWindow(live,wizard);break;
 case 'guests':guestList();break;
 case 'customer':guestWindow();break;
 case 'help':
  panel('操作說明',group('營業前','從店鋪選單進入施工，擺好設備與餐桌。雇用員工、登錄餐點並設定準備量，再按開店營業。')+
  group('接待客人','點黃點行人招呼，點候位人數再選空桌。點餐盤或金額氣泡派工，點客人或有人用餐的桌子看留言。')+
  group('操作與存檔','拖曳或雙指縮放。開啟視窗自動暫停。檔案選單可儲存遊戲，打烊及換日也會自動儲存。'),btn('back','確定'));break;
 case 'lastReport':{
  const a=loadGame('night');
  if(!a){back();break}
  const m=a.monthStats,d=a.today;
  panel('最近打烊紀錄',note(esc(a.name)+'　第'+a.year+'年 '+a.month+'月'+a.day+'日')+
  tbl(['收支','當日','當月'],['customers','revenue','food','wages','profit'].map((k,i)=>[['客數','營業額','食材','薪資','盈餘'][i],fmt(d[k]),fmt(m[k])]))+note(entryLine(d)),btn('back','確定'));break;
 }
 case 'config':
  panel('營業設定',note('每天最多營業 13 小時。停止接客後仍會服務場內客人，薪資按實際工時支付。')+
  step('開店時間','open',clock(g.open*60),live)+step('打烊時間','close',clock(g.close*60),live)+
  row('每週公休',select('off',g.off,[[0,'不公休'],...[...week].map((v,i)=>[i+1,'星期'+v])],live))+
  row('音效',btn('sound',g.sound?'開啟':'關閉',g.sound?'chosen':''))+row('背景音樂',btn('music',g.music?'開啟':'關閉',g.music?'chosen':''))+
  (!live?note('每日採買 '+cash(shopping())+'<br>預估基本薪資 '+cash(sum(g.crew.map(w=>w.wage))*(g.close-g.open))+'<br>每月租金及維修 '+cash(site.rent+repair())):'')+
  (wizard&&ready()?warning(ready()):'')+(!wizard?btn('quit','返回標題'):''),
  wizard?btn('next:menu','返回菜單')+btn('done','完成設定','primary'):'',!wizard);break;
 case 'info':{
  const a=appeal(),m=g.monthStats;
  panel(esc(g.name)+' · '+site.name,debt()+note(date()+'　'+stars()+'<br>資金 '+cash(g.money)+'　月租 '+cash(site.rent))+
  tbl(['營業紀錄','今日','本月已結算'],[['來客人數',g.today.customers,m.customers],['生氣離開',g.today.angry,m.angry],['營業額',fmt(g.today.revenue),fmt(m.revenue)],['採買',fmt(g.today.food),fmt(m.food)],['評價',avg(g.today.ratings).toFixed(1),m.rating.toFixed(1)]])+
  note('店內清潔 '+Math.round(g.clean)+'　廁所清潔 '+Math.round(g.wc)+'<br>高級感 '+a.grade.toFixed(1)+'　流行感 '+a.trend.toFixed(1)+'　氣氛 '+a.air+'<br>人氣 '+a.pop.toFixed(1)+'　吸引力 '+a.A.toFixed(1)+'　裝潢符合度 '+a.fit.toFixed(1))+
  (g.reports.length?tbl(['本月','人數','營業額','日盈餘'],g.reports.map((r,i)=>[i+1+' 日',r.customers,fmt(r.revenue),fmt(r.profit)])):'')+
  note('小型裝潢 · 進店機率 +'+a.entryBonus+'%　評價 +'+a.ratingBonus)+researchStatus()+
  note('點街上行人可招呼。點排隊客人再點空桌可帶位。點呼叫氣泡可派人。拖曳移動畫面，雙指或 ＋／− 縮放。藍、綠、黃、紅代表耐心逐漸降低。'));break;
 }
 case 'save':
  panel('存讀檔',note('主存檔會在打烊時更新。讀檔會取代畫面上的進度。')+['main','night'].map(slot=>{
   const a=loadGame(slot);
   return card(row(slot==='main'?'主存檔':'打烊自動存檔',btn('load:'+slot,'讀取','',!a))+(a?esc(a.name)+' · '+a.year+'年 '+a.month+'月'+a.day+'日 · '+cash(a.money):'尚無紀錄'));
  }).join(''),btn('save','儲存目前進度','primary'));break;
 case 'quit':panel('返回標題',note('要先將目前進度存入主存檔嗎？'),btn('title','不儲存')+btn('saveQuit','存檔後返回','primary'));break;
 case 'dispatch':{
  const b=g.groups.find(x=>x.id===manual);
  if(!b){back();break}
  panel('指派外場人員',note(types[b.kind]+' · '+b.n+' 人 · 耐心 '+Math.ceil(b.patience))+
  servers().map(w=>row(serverName(w)+(w.task?' · 忙碌':' · 待命'),btn('send:'+w.id,'指派','primary'))).join(''));break;
 }
 case 'daily':{
  const d=g.today;
  const portion=(n,amount)=>n+' 份<br><small>'+cash(amount)+'</small>';
  const food=d.soldCost==null?
   row('其中作廢 '+d.waste+' 份',cash(d.lost))+tbl(['餐點','售出','作廢','售罄'],d.sales.map(s=>[s.name,s.sold,s.waste,s.out||'—'])):
   tbl(['餐點／售罄','售出成本','打烊剩料','客人離開損耗'],[
    ...d.sales.map(s=>[s.name+(s.out?'<br><small>'+s.out+' 售罄</small>':''),portion(s.sold,s.soldCost),portion(s.leftover,s.leftoverCost),portion(s.departureLoss,s.departureCost)]),
    ['<b>合計</b>',portion(sum(d.sales.map(s=>s.sold)),d.soldCost),portion(d.leftover,d.leftoverCost),portion(d.departureLoss,d.departureCost)]
   ]);
  const r=d.reasons;
  panel('打烊日報 · 第 '+g.day+' 天',debt()+
  '<div class="daygrid">'+note(date()+'　'+d.weather+(d.holiday?' · 公休':' · 工時 '+d.hours.toFixed(2)+' 小時')+
   (d.trafficBoost>1?'<br><b>'+eventLine(d.event,d.trafficBoost,d.weather)+'</b>':'')+
   '<br>'+entryLine(d)+'<br>來客 '+d.customers+' 人 · 生氣離開 '+d.angry+' 組 · 評價 '+d.rating.toFixed(1))+
  card(row('營業額',cash(d.revenue))+row('食材採買',cash(d.food))+row('員工薪資',cash(d.wages))+row('<b>當日盈餘</b>','<b class="'+(d.profit<0?'warn':'good')+'">'+cash(d.profit)+'</b>'))+
  '</div>'+(g.notes.length?note(g.notes.map(esc).join('<br>')):'')+researchStatus()+
  (r?'<h3>生氣離開原因</h3>'+tbl(['等位太久','等點餐太久','等上菜太久','等結帳太久'],[[r.seat+' 組',r.order+' 組',r.serve+' 組',r.pay+' 組']])+
   (d.angry>sum(Object.values(r))?note('舊存檔另有 '+(d.angry-sum(Object.values(r)))+' 組未記錄原因。'):''):'')+
  '<h3>食材採買明細</h3>'+food+
  '<h3>員工滿意度</h3>'+d.staff.map(([n,h])=>row(n,face(h)+' '+Math.round(h))).join(''),
  btn('tab:menu','菜單')+btn('tab:crew','員工')+btn('tomorrow',g.day===7?'月底結算':'下一天','primary'),false);break;
 }
 case 'monthly':case 'over':monthlyWindow();break;
 }
 paint(performance.now());
}
function buildAt(x,y){
 const p=at(x,y),o=g.layout.find(o=>cells(o).includes(p));
 if(o){picked=o.id;go('item')}
 else if(tool===8){
  if(!(p in bfs(door,new Set(g.layout.flatMap(cells))))||p===door)return toast('有地方走不到');
  picked=p;go('home');
 }else{
  const err=place(tool,x,y,rotate);if(err)toast(err);else rerender();
 }
}
function adjust(key,id,dir){
 const m=g.menu[focusDish];
 if(g.phase==='open'){
  if(key!=='price'||!m.active)return;
  m.livePrice=clamp(salePrice(m)+dir*50,50,99950);
 }else if(key==='wage')wage(g.crew.find(w=>w.id===id),dir*10);
 else if(key==='open')g.open=clamp(g.open+dir,Math.max(6,g.close-13),g.close-1);
 else if(key==='close')g.close=clamp(g.close+dir,g.open+1,Math.min(23,g.open+13));
 else if(key==='interval')g.interval=clamp(g.interval+dir,1,4);
 else{
  const [step,min,max]=({price:[50,50,99950],size:[1,1,5],level:[1,1,5],ratio:[5,70,150],qty:[1,0,200]})[key];
  m[key]=clamp(m[key]+dir*step,min,max);
 }
 if(key==='open'&&g.phase==='ready')g.minute=g.open*60;
 rerender();
}
function restore(a){
 if(!a)return toast('找不到可用的存檔');
 g=a;paused=g.phase==='open';elapsed=0;setup=false;selected=null;zoom=1;panX=panY=0;lastHello=-Infinity;
 show(['daily','monthly','over'].includes(g.phase)?g.phase:'');
}
document.addEventListener('input',e=>{
 const s=e.target;
 if(s.type==='range')s.nextElementSibling.textContent=s.value+(s.dataset.spin==='ratio'?'%':'');
});
function updateDish(s){
 const key=s.dataset.spin,m=g.menu[focusDish];
 if(!key||!m)return;
 const step=+s.step;
 const value=clamp(Math.round(+s.value/step)*step,+s.min,+s.max);
 if(g.phase==='open'){if(key==='price')m.livePrice=value}
 else m[key]=value;
 s.value=value;
}
document.addEventListener('change',e=>{
 if(e.target.dataset.spin){
  updateDish(e.target);
  // Keep adjacent buttons mounted during number input blur / click.
  if(e.target.type==='range')rerender();
  else if(g.phase!=='open'){
   $('.actions b').textContent='採買 '+fmt(shopping());
   const m=g.menu[focusDish];if(m.active)$('.listbox .chosen span').textContent=m.qty;
  }
  return;
 }
 if(e.target.dataset.key==='person'){worker=+e.target.value;rerender();return}
 const sel=e.target;if(!sel.dataset.key||g.phase==='open')return;
 const [key,id]=sel.dataset.key.split(':'),v=+sel.value;
 if(key==='owner'||key==='table')obj(id?+id:picked).owner=v;else g[key]=v;
 rerender();
});
document.addEventListener('pointerdown',e=>{
 wake();if(dropdown&&!e.target.closest('nav'))pull(-1);
},{passive:true});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 sound('tap');const [a,k,z]=b.dataset.a.split(':'),v=+k;
 if(dropdown&&a!=='pull')pull(-1);
 switch(a){
 case 'guest':customerId=v;go('customer');break;
 case 'pull':pull(v);break;
 case 'center':setView(1,0,0);paint(performance.now());break;
 case 'region':region=v;locationIndex=locations.findIndex((_,i)=>areaOf(i)===v);render();break;
 case 'preview':go('preview');break;
 case 'location':locationIndex=v;render();break;
 case 'crewTab':crewTab=v;worker=0;render();break;
 case 'worker':worker+=v;rerender();break;
 case 'menuTab':menuTab=v;render();break;
 case 'recipes':go('menu');menuTab=2;render();break;
 case 'lastReport':go(a);break;
 case 'apply':checkpoint();rerender();toast('已套用設定');break;
 case 'cancelEdit':
  if(baseline)Object.assign(g,baseline);
  if(setup)show(page==='menu'?'crew':'layout');else back();
  break;
 case 'sound':case 'music':g[a]=!g[a];rerender();break;
 case 'new':{const sound=g.sound;g=fresh();g.sound=sound;setup=true;tool=0;rotate=false;zoom=1;panX=panY=0;region=locationIndex=0;g.phase='name';show('name');break}
 case 'title':setup=false;paused=false;selected=null;g.phase='title';show();break;
 case 'continue':restore(loadGame()||loadGame('night'));break;
 case 'name':{
  const n=$('#name').value.trim();
  if([...n].length<3)return toast('店名至少要有 3 個字');
  g.name=n;g.phase='site';show('site');break;
 }
 case 'rename':g.phase='name';show('name');break;
 case 'rent':g.money-=site.deposit;g.phase='decor';show('decor');break;
 case 'cheap':g.finish=[0,1,0,0];rerender();break;
 case 'finish':g.finish[v]=+z;rerender();break;
 case 'buy':
  if(g.money-decorCost()<1573000)return toast('請預留 1,573,000 元購買基本設備與餐桌');
  g.money-=decorCost();g.phase='ready';show('layout');break;
 case 'next':show(k);break;
 case 'done':if(ready())return toast(ready());setup=false;g.minute=g.open*60;show();break;
 case 'tab':go(k);break;
 case 'back':back();break;
 case 'tool':tool=v;rerender();break;
 case 'precise':precise=!precise;rerender();break;
 case 'move':cursorX=clamp(cursorX+v,0,W-1);cursorY=clamp(cursorY+Number(z),0,H-1);rerender();break;
 case 'placeHere':buildAt(cursorX,cursorY);break;
 case 'dismiss':$('.notice')?.remove();break;
 case 'rotate':rotate=!rotate;rerender();break;
 case 'preset':{const err=autoLayout();if(err)toast(err);rerender();break}
 case 'accents':go(a);break;
 case 'research':menuTab=2;render();break;
 case 'buyAccent':buyAccent(v);rerender();break;
 case 'study':startResearch(v);rerender();break;
 case 'home':g.crew.find(w=>w.id===v).home=picked;back();break;
 case 'remove':g.money+=items[obj(picked).type].price;g.layout=g.layout.filter(o=>o.id!==picked);check();back();break;
 case 'hire':hire(v);rerender();toast('已選用'+people[v].name);break;
 case 'team':[0,1,10].forEach(hire);worker=0;crewTab=1;rerender();break;
 case 'split':{
  const all=waiters();tables().forEach((o,i)=>o.owner=all[i%all.length].id);
  g.host=all[0].id;g.cashier=all[1].id;g.cleaner=all[all.length-1].id;rerender();break;
 }
 case 'menuPreset':autoMenu();rerender();break;
 case 'buyLikeYesterday':buyLikeYesterday();rerender();toast('已更新採買量 · 共 '+cash(shopping()));break;
 case 'supply':{
  const m=g.menu[v];
  if(g.phase==='open'&&m.active){m.paused=!m.paused;rerender()}
  break;
 }
 case 'dish':focusDish=v;rerender();break;
 case 'inc':case 'dec':adjust(k,+z,a==='inc'?1:-1);break;
 case 'qty':g.menu[focusDish].qty=v;rerender();break;
 case 'register':case 'drop':g.menu[focusDish].active=a==='register';rerender();toast(a==='register'?'已登錄':'已撤下');break;
 case 'speed':setSpeed(v);paused=false;renderHud();break;
 case 'pause':paused=!paused;renderHud();break;
 case 'zoom':{
  const z=clamp(zoom+v*.25,.65,2.75),ratio=z<=1?0:z/zoom;
  setView(z,panX*ratio,panY*ratio);paint(performance.now());break;
 }
 case 'start':{
  const err=startDay();if(err)return toast(err);
  selected=null;show(g.phase==='daily'?'daily':'');if(g.money<0)toast('資金不足，請留意月底餘額');break;
 }
 case 'tomorrow':
  if(g.day===7&&g.phase==='daily'){settle();show(g.phase)}
  else{advanceDay();show()}
  break;
 case 'send':{
  const b=g.groups.find(x=>x.id===manual);
  if(b){
   const current=servers().find(w=>w.task?.group===b.id);
   if(current&&current.id!==v){current.task=null;b.assigned=null}
   b.command=v;toast('已交給'+serverName(servers().find(w=>w.id===v)))}back();break;
 }
 case 'save':if(save()){back();toast('已存檔')}break;
 case 'load':restore(loadGame(k));break;
 case 'quit':go('quit');break;
 case 'saveQuit':if(save()){g.phase='title';setup=false;paused=false;selected=null;show()}break;
 }
});
const pointers=new Map();
let drag;
function gesture(){
 const [a,b]=pointers.values();
 return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:a;
}
function beginDrag(moved){
 drag={...gesture(),px:panX,py:panY,z:zoom,moved};
}
canvas.addEventListener('pointerdown',e=>{
 if((page&&page!=='layout')||dropdown||g.phase==='title'||e.button!==0||pointers.size>=2)return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 canvas.setPointerCapture(e.pointerId);beginDrag(pointers.size>1);
});
canvas.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const {x,y,span}=gesture();
 if(Math.hypot(x-drag.x,y-drag.y)>5)drag.moved=true;
 if(!drag.moved)return;
 const z=span?clamp(drag.z*span/drag.span,.65,2.75):drag.z;
 // Keep the world point under the initial midpoint anchored to the moving fingers.
 const center=viewBox();
 setView(z,x-center.x-(drag.x-center.x-drag.px)*z/drag.z,y-center.y-(drag.y-center.y-drag.py)*z/drag.z);
 paint(performance.now());
});
function releasePointer(e){
 if(!pointers.delete(e.pointerId))return false;
 const tap=!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<=5;
 if(pointers.size)beginDrag(true);else drag=null;
 return tap;
}
canvas.addEventListener('pointercancel',releasePointer);
canvas.addEventListener('lostpointercapture',releasePointer);
canvas.addEventListener('pointerup',e=>{
 if(!releasePointer(e))return;
 if(page==='layout'){
  const [x,y]=gridPoint(e.clientX,e.clientY);
  if(x>=0&&y>=0&&x<W&&y<H){
   if(precise){cursorX=x;cursorY=y;rerender()}else buildAt(x,y);
  }
  return;
 }
 if(g.phase!=='open'||page)return;
 const dist=a=>Math.hypot(a.x-e.clientX,a.y-e.clientY);
 const hit=hits.filter(a=>dist(a)<a.r&&(selected?a.table:!a.table||a.guest)).sort((a,b)=>dist(a)-dist(b))[0];
 if(selected){
  const b=queue().find(b=>b.id===selected),o=hit?.table;selected=null;syncHud();
  if(!b||!o)return;
  if(o.busy||o.dirty||items[o.type].seats<b.n)return toast('請選座位足夠的空桌');
  const w=waiters().filter(w=>!w.task).sort((a,b)=>path(a.pos,door).length-path(b.pos,door).length)[0]||(!g.manager.task&&canHost(g.manager)?g.manager:null);
  if(!w)return toast('目前沒有空閒人員可帶位');
  dispatch(w,b,'guide',door,o);toast(serverName(w)+' 正前往帶位');return;
 }
 if(!hit)return;
 if(hit.guest&&g.groups.includes(hit.guest)){customerId=hit.guest.id;go('customer');return}
 const {p,b}=hit;
 if((p&&!g.walkers.includes(p))||(b&&!g.groups.includes(b)))return;
 if(p){
  if(!greet(p,performance.now()))toast('稍等一下再招呼');
  else {sound('enter');toast('歡迎光臨！')}
 }else if(b){
  if(b.state==='queue'){selected=b.id;syncHud()}
  else if(['pay','order','serve'].includes(b.state)){manual=b.id;go('dispatch')}
  else{customerId=b.id;go('customer')}
 }
});
function advance(ms){
 if(g.phase!=='open'||paused||page||dropdown||selected)return;
 elapsed+=ms*speed;
 while(g.phase==='open'&&elapsed>=duration(g.minute)){
  elapsed-=duration(g.minute);
  const first=!g.total&&!g.today.groups;
  tick();
  if(first&&g.today.groups){
   hud.insertAdjacentHTML('beforeend','<section class="notice bevel" role="status">'+titleBar('開張喜訊','dismiss')+
    '<div class="row"><i>i</i>恭喜！第一組客人上門了！'+btn('dismiss','確定','primary')+'</div></section>');
   const notice=$('.notice');setTimeout(()=>notice.remove(),speed>4?900:3800);
  }
 }
 if(g.phase!=='open')show(g.phase);else syncHud();
}
let last=performance.now(),painted=-100;
function frame(t){
 const delta=Math.max(0,Math.min(300,t-last));last=t;
 if(!document.hidden&&g.phase==='open'&&!page&&!dropdown&&!paused&&!selected){advance(delta);music()}
 if(!['title','name','site','decor'].includes(g.phase)&&t-painted>(page&&page!=='layout'?180:32)){painted=t;paint(t)}
 requestAnimationFrame(frame);
}
setSpeed(new URLSearchParams(location.search).get('speed'));
window.__game={getState:summary,debugSeats,focusOn(x,y,z=2.75){
 const [u,v]=iso(x+.5,y+.5);
 setView(z,0,0);
 const k=viewBox().k;
 setView(z,(28-u)*k,(72-v)*k);paint(performance.now());
},setSpeed(n){setSpeed(n);renderHud();return speed},autoSetup(){
 clearTimeout(toastId);$('#toast').textContent='';
 setup=false;selected=null;zoom=1;panX=panY=0;const result=autoSetup();show();paint(performance.now());return result;
}};
window.advanceTime=ms=>{if(Number.isFinite(ms)&&ms>0)advance(ms);paint(performance.now())};
window.render_game_to_text=()=>JSON.stringify(summary());
show();requestAnimationFrame(frame);
