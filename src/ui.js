const $=s=>document.querySelector(s),hud=$('#hud'),overlay=$('#overlay');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const btn=(a,text,cls='',disabled=false)=>`<button data-a="${a}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const card=s=>'<div class="card stack">'+s+'</div>',note=s=>'<div class="note">'+s+'</div>';
const warning=s=>'<div class="warning">'+s+'</div>';
const row=(l,r)=>'<div class="row"><span>'+l+'</span><span>'+r+'</span></div>';
const tbl=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const face=h=>h>=75?'😄':h>=45?'😐':h>=15?'😞':'😡';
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
function drawIcons(){
 const patterns=[
 ['003333333300','003333333300','022112211220','022112211220','221122112211','011331133110','013333333310','013443334410','013443334410','013443333310','011111111110'],
 ['000000000000','011110222220','013331233320','013331233320','011131211120','013331233320','011131211120','013331233320','013331233320','011111222220','000001200000'],
 ['000011110000','000111111000','000122221000','000122221000','000022220000','001103301100','011132231110','011113311110','011113311110','011111111110'],
 ['011110222220','014410244420','014410244420','011110222220','000000000000','022220111110','024420144410','024420144410','024420144410','022220111110'],
 ['000001100000','001101101100','001111111100','000113311000','011130031110','011130031110','000113311000','001111111100','001101101100','000001100000'],
 ['011111111000','012222221100','012244221110','012244221110','011111111110','011333333110','011344443110','011344443110','011344443110','011111111110']
 ];
 document.querySelectorAll('.bottom canvas').forEach((el,i)=>{
  const a=el.getContext('2d');
  patterns[i].forEach((line,y)=>[...line].forEach((n,x)=>{if(n!=='0'){a.fillStyle=['','#ffedbf','#e88b4c','#fbc65a','#286054'][+n];a.fillRect(x,y+1,1,1)}}));
 });
}
function renderHud(){
 if(g.phase==='title'){
  const has=!!(loadGame()||loadGame('night'));
  hud.innerHTML='<div class="logo"><h1>星燈小館</h1><div>Starlamp Diner</div></div><div class="start">'+
   btn('continue','繼續遊戲',has?'gold':'',!has)+btn('new','新遊戲',has?'red':'gold')+'</div>'+btn('sound',g.sound?'♫ 音效開':'音效關','mute');
  return;
 }
 if(['name','site','decor'].includes(g.phase)){hud.innerHTML='';return}
 const live=g.phase==='open';
 hud.innerHTML=`<div class="top"><div class="row"><div><div id="date">${date()}</div><div id="time"></div></div>
 <div class="speed">${btn('pause',paused?'▶':'Ⅱ',paused?'chosen':'',!live)}${[1,2,4].map(v=>btn('speed:'+v,v+'×',speed===v&&!paused?'chosen':'',!live)).join('')}</div></div>
 <div class="row"><span id="money"></span><span id="count"></span><span>${stars()}</span></div></div>
 <div class="bottom">${['店鋪資料',live?'菜單庫存':'菜單','員工','擺設','設定','存檔'].map((s,i)=>btn('tab:'+['info','menu','crew','layout','config','save'][i],'<canvas width="12" height="12"></canvas>'+s,'',live&&i===3)).join('')}</div>
 ${trafficBoost()>1?'<div id="event">✦ '+eventLine(dayEvent().name,trafficBoost(),live?g.weather:null)+'</div>':''}
 <div class="zoom">${btn('zoom:-1','−')+btn('zoom:1','＋')}</div>`+
 (live?'<div id="status"></div>':'<button id="open" class="red" data-a="start">'+(g.day===g.off?'今日公休':'開店營業')+'</button>');
 drawIcons();syncHud();
}
function syncHud(){
 if(!$('#time'))return;
 const live=g.phase==='open';
 $('#time').innerHTML=clock(g.minute)+' <span style="font: bold 15px system-ui">'+(live?({晴:'☀ 晴',陰:'☁ 陰',雨:'☂ 雨'}[g.weather]):'準備中')+'</span>';
 $('#money').textContent=(g.money<0?'⚠ ':'')+cash(g.money);$('#money').className=g.money<0?'neg':'';
 $('#count').textContent='今日 '+g.today.customers+' 人';
 if($('#status'))$('#status').textContent=selected?'點空桌帶位 · 點空白處取消':g.money<0?'⚠ 資金不足':(paused?'已暫停':g.minute>=g.close*60?'最後出餐':speed+'× 營業中')+' · 排隊 '+queue().length+' 組';
}
function panel(title,body,foot='',canClose=true){
 overlay.innerHTML='<div class="shade"><section class="panel"><header><h2>'+title+'</h2>'+(canClose?btn('back','✕'):'')+'</header><div class="content">'+body+'</div>'+(foot?'<footer>'+foot+'</footer>':'')+'</section></div>';
}
function go(next){stack.push([page,$('.content')?.scrollTop||0]);page=next;render()}
function back(){
 const [prev,pos]=stack.pop()||['',0];page=prev;render();if($('.content'))$('.content').scrollTop=pos;
}
function show(next=''){page=next;stack=[];render()}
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
 const Wnext=(next,label)=>btn('next:'+next,label,'primary');
 switch(page){
 case 'name':
  panel('掛上新招牌',note('從 5,000,000 元開始，經營你的第一間小館。')+
  '<label style="display:block">店名（3～12 字）<input id="name" maxlength="12" value="'+esc(g.name)+'"></label>',btn('title','返回')+btn('name','選擇地點','primary'),false);break;
 case 'site':
  panel('選擇開店地點',locations.map((s,i)=>card(
   row('<b>'+s.name+' · '+s.size+' 坪</b>',i?'<span class="tag">需 '+s.star+' 星解鎖</span>':'<b class="good">已選擇</b>')+
   '<p>'+s.desc+'</p>'+row('押金 '+fmt(s.deposit),'月租 '+cash(s.rent))+
   '<small>消費能力 '+s.spend+'　高級感 '+s.grade+'　流行感 '+s.trend+'<br>清潔需求 '+s.clean+'　發展潛力 '+s.hope+'　滯留指數 '+s.stay+'</small>')).join(''),
   btn('rename','返回')+btn('rent','承租榕木坊','primary'),false);break;
 case 'decor':
  panel('內外裝潢',row('可用 '+cash(g.money),btn('cheap','選最省'))+note('每款依序顯示價格、高級感與流行感。每項月維修費 3,000 元。')+
   finishes.map((group,i)=>'<h3>'+kinds[i]+'</h3><div class="choices">'+group.map(([name,p,a,b,color],j)=>btn('finish:'+i+':'+j,'<span class="swatch" style="background:'+color+'"></span>'+name+'<small>'+cash(p)+'<br>'+a+' ／ '+b+'</small>',g.finish[i]===j?'chosen':'')).join('')+'</div>').join(''),
   '<small>共 '+cash(decorCost())+'<br>餘 '+cash(g.money-decorCost())+'</small>'+btn('buy','確認裝潢','primary'),false);break;
 case 'layout':{
  const it=items[tool];
  panel('店內擺設',row('設備 '+fmt(sum(g.layout.map(o=>items[o.type].price))),'餘 '+cash(g.money))+
   '<canvas id="floor" width="980" height="700"></canvas>'+
   row(it?it.name+' · '+(rotate?it.h+'×'+it.w:it.w+'×'+it.h):'點空格設待機位置',btn('rotate','↻ 旋轉 90°','',!it))+
   '<div class="tools">'+[...items,{name:'待機位置'}].map((a,i)=>btn('tool:'+i,(i<3?['廚房','收銀台','廁所'][i]:a.name)+'<small>'+(i===8?'服務生':cash(a.price))+'</small>',tool===i?'chosen':'')).join('')+'</div>'+
   row(btn('accents','小型裝潢 · '+g.accents.length+' / '+accents.length,'gold'),'<small>評價 +'+accentBonus('rating')+' · 進店 +'+accentBonus('entry')+'%</small>')+
   '<small>點空格放置，點物品移除或分工。淺黃點為通道接點，入口要留空。設備可原價退回。</small>',
   btn('preset','套用範例擺設','',!!g.layout.length)+(wizard?Wnext('crew','雇用員工'):btn('back','完成','primary')),!wizard);drawFloor();break;
 }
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
 case 'crew':{
  const staff=(w,inTeam)=>{
   const job=w.chef?'廚師 · 烹調位 '+chefSlots(w):'服務生';
   const stats=w.chef?['機動','技術','素質','穩定']:['機動','觀察','忍耐','魅力'];
   return card(row('<b>'+w.name+'</b> · '+job,inTeam?face(w.happy)+' '+Math.round(w.happy):btn('hire:'+w.id,'雇用','primary',live||teamFull(w)))+
    '<small>'+w.age+' 歲 · '+w.sex+' · 經驗 '+w.exp+' 年 · 希望時薪 '+cash(w.want)+'<br>'+[w.move,w.skill,w.grit,w.charm].map((n,i)=>stats[i]+' '+n).join('　')+
    (w.chef?'<br>擅長 '+categories[w.good]+'　不擅長 '+categories[w.bad]:'')+'</small>'+
    (inTeam?experience(w)+step('時薪','wage:'+w.id,cash(w.wage),live)+(w.wage<w.want*.6?warning('時薪過低，員工非常不滿。'):''):''));
  };
  panel('員工 · 服務生 '+waiters().length+'/3　廚師 '+chefs().length+'/2',
   note('烹調位 '+Math.min(kitchenLimit,sum(chefs().map(chefSlots)))+' / '+kitchenLimit+'　依廚師技術加總，飲料不占位。<br>出勤每天 +10 XP，升級提升機動及觀察或技術。')+
   (g.crew.length?g.crew.map(w=>staff(w,true)).join(''):note('開店需要服務生與廚師。可直接雇用兩位服務生和一位廚師。')+btn('team','雇用推薦班底','primary'))+
   (waiters().length?card(row('<h3>服務分工</h3>',!live&&waiters().length>1?btn('split','平均分桌'):'')+row('入口帶位',who('host',g.host))+row('收銀台',who('cashier',g.cashier))+row('清潔廁所',who('cleaner',g.cleaner))+step('打掃間隔','interval',g.interval+' 小時',live)+
   tables().map((o,i)=>row('第 '+(i+1)+' 桌 · '+items[o.type].name,who('table:'+o.id,o.owner))).join('')):'')+
   (live?'':['廚師','服務生'].map((job,i)=>'<h3>'+job+'候選人</h3>'+people.filter(p=>p.chef===!i&&!g.crew.some(w=>w.id===p.id)).map(w=>staff(w,false)).join('')).join('')),
   wizard?btn('next:layout','返回擺設')+Wnext('menu','設定菜單'):'',!wizard);break;
 }
 case 'menu':{
  const nextDay=g.phase==='daily',usingSales=enabled().some(yesterdayFor);
  panel(live?'即時庫存 · '+enabled().length+' 道':'菜單 · 已登錄 '+enabled().length+' 道',
  (live?note('黃色表示剩下兩成或 3 份以下。改價與停售只影響後續點餐，打烊後恢復。')+
   (available().some(m=>m.left)?'':warning('目前沒有可供應的餐點，新點餐的客人會生氣離開。'))+
   enabled().map(m=>card(row('<b>'+dishes[m.id].name+'</b>',stockLabel(m))+
   row(cash(salePrice(m))+(m.paused?' · 停售中':''),'<span class="line">'+btn('dish:'+m.id,'改價','primary')+supplyButton(m)+'</span>'))).join(''):
   row('每日採買 '+cash(shopping()),btn('research','食譜研發','gold'))+researchStatus()+
   '<div class="actions">'+btn('menuPreset','推薦六道')+btn('buyLikeYesterday','照昨天銷量','primary',!usingSales)+'</div>'+
   note((nextDay?'正在準備明日菜單，昨日指剛打烊這天。<br>':'')+(usingSales?'照昨天銷量會多備一成，售罄再加 2 份。':'有前一天的銷量才能套用建議採買量。')+'剩料當晚作廢。')+
   dishes.map(d=>{
    const m=g.menu[d.id];
    return card(row('<b>'+d.name+'</b>　'+cash(m.price),!unlocked(d)?(d.study?'待研發':d.star+' 星解鎖'):btn('dish:'+d.id,m.active?'調整':'登錄',m.active?'primary':''))+
     '<small>'+categories[d.cat]+' · 成本 '+cash(cost(m))+' · '+(d.time*m.ratio/100).toFixed(1)+' 分'+(m.active?' · 採買 '+m.qty+' 份':'')+'</small><br>'+yesterdayLine(m));
   }).join('')),wizard?btn('next:crew','返回員工')+Wnext('config','營業設定'):'',!wizard);break;
 }
 case 'research':
  panel('食譜研發',note(funds()+' · 依序研發，每次一道。<br>準備營業時可開始，立即扣款，每晚推進一天，含公休。')+
   studies.map((d,i)=>{
    const done=g.learned.includes(d.id),current=g.research?.id===d.id;
    const lock=g.star<d.star?'需 '+d.star+' 星':i>g.learned.length?'先完成前一道':g.phase!=='ready'?'準備時開放':!canInvest(d.study.fee)?'資金不足':'';
    return card(row('<b>'+(i+1)+' · '+d.name+'</b>',done?'<b class="good">已解鎖</b>':current?'<b class="good">研發中</b>':btn('study:'+d.id,lock||'開始研發','primary',!!lock||!!g.research))+
     '<small>'+cash(d.study.fee)+' · '+d.study.days+' 天　標準售價 '+cash(d.base)+'<br>成本 '+cash(d.cost)+' · '+d.time+' 分 · '+categories[d.cat]+'</small>'+(current?researchStatus():''));
   }).join(''),btn('back','返回菜單'));break;
 case 'dish':{
  const m=g.menu[focusDish],d=dishes[m.id];
  panel(d.name,note('標準售價 '+cash(d.base)+'　標準時間 '+d.time+' 分<br>目前成本 '+cash(cost(m))+'　每日 '+cash(cost(m)*m.qty))+
  step(live?'今日售價':'售價','price',cash(salePrice(m)))+step('份量','size',m.size,live)+step('材料等級','level',m.level,live)+
  (d.drink?'':step('烹飪時間','ratio',m.ratio+'%',live))+step('每日採買量','qty',m.qty+' 份',live)+
  (live?row(stockLabel(m),supplyButton(m))+note('原價 '+cash(m.price)+'。改價立即生效，已點餐的客人照原訂單付款。'):yesterdayLine(m)+'<div class="actions">'+[0,5,10,20,50,100,200].map(n=>btn('qty:'+n,n)).join('')+'</div>'),
  (!live&&m.active?btn('drop','撤下','red'):'')+btn(live?'back':'register',live?'返回':'確認登錄','primary'));break;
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
  panel('指派服務生',note(types[b.kind]+' · '+b.n+' 人 · 耐心 '+Math.ceil(b.patience))+
  waiters().map(w=>row(w.name+(w.task?' · 忙碌':' · 待命'),btn('send:'+w.id,'指派','primary'))).join(''));break;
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
  note(date()+'　'+d.weather+(d.holiday?' · 公休':' · 工時 '+d.hours.toFixed(2)+' 小時')+
   (d.trafficBoost>1?'<br><b>'+eventLine(d.event,d.trafficBoost,d.weather)+'</b>':'')+
   '<br>'+entryLine(d)+'<br>來客 '+d.customers+' 人 · 生氣離開 '+d.angry+' 組 · 評價 '+d.rating.toFixed(1))+
  (g.notes.length?note(g.notes.map(esc).join('<br>')):'')+researchStatus()+
  card(row('營業額',cash(d.revenue))+row('食材採買',cash(d.food))+row('員工薪資',cash(d.wages))+row('<b>當日盈餘</b>','<b class="'+(d.profit<0?'warn':'good')+'">'+cash(d.profit)+'</b>'))+
  (r?'<h3>生氣離開原因</h3>'+tbl(['等位太久','等點餐太久','等上菜太久','等結帳太久'],[[r.seat+' 組',r.order+' 組',r.serve+' 組',r.pay+' 組']])+
   (d.angry>sum(Object.values(r))?note('舊存檔另有 '+(d.angry-sum(Object.values(r)))+' 組未記錄原因。'):''):'')+
  '<h3>食材採買明細</h3>'+food+
  '<h3>員工滿意度</h3>'+d.staff.map(([n,h])=>row(n,face(h)+' '+Math.round(h))).join(''),
  btn('tab:menu','菜單')+btn('tab:crew','員工')+btn('tomorrow',g.day===7?'月底結算':'下一天','primary'),false);break;
 }
 case 'monthly':case 'over':{
  const m=g.monthStats,goal=goals[m.target-1],over=g.phase==='over';
  panel(over?'小館倒閉了':g.year+' 年 '+g.month+' 月 · 月底結算',
  (over?warning('連續兩次月底資金為負，小館結束營業。'):debt())+
  note('月'+entryLine(m))+
  card(row('月營業額',cash(m.revenue))+row('食材',cash(m.food))+row('薪資',cash(m.wages))+row('月租',cash(m.rent))+row('維修費',cash(m.repair))+row('<b>月盈餘</b>','<b>'+cash(m.profit)+'</b>')+row('資金餘額',cash(g.money)))+
  '<h3>'+(m.pass?'★ 恭喜升到 '+g.star+' 星！':goal?'尚未升到 '+m.target+' 星':'已達最高五星')+'</h3>'+
  tbl(['升星項目','本月結果','門檻','達成'],['月營業額','月盈餘','月顧客數','顧客總數','客人評價'].map((s,i)=>[s,i===4?m.actual[i].toFixed(1):fmt(m.actual[i]),goal?fmt(goal[i]):'—',!goal||m.actual[i]>=goal[i]?'<b class="good">✓</b>':'<b class="warn">✗</b>']))+
  (g.star?note('新地點將在之後版本開放。'):''),
  btn(over?'title':'tomorrow',over?'返回標題':'下個月','primary'),false);
  if(m.pass&&!over)overlay.insertAdjacentHTML('beforeend','<div class="burst">'+Array.from({length:34},(_,i)=>'<i style="left:'+rnd(97)+'%;animation-delay:'+rnd(1200)+'ms">'+(i%2?'★':'✦')+'</i>').join('')+'</div>');break;
 }
 }
}
function drawFloor(){
 const el=$('#floor'),a=el.getContext('2d');
 a.textAlign='center';a.textBaseline='middle';a.font='bold 29px system-ui';
 for(let p=0;p<W*H;p++){
  const [x,y]=xy(p);a.fillStyle=p===door?'#204c3c':'#fff1ce';a.fillRect(x*70+2,y*70+2,66,66);
  if(p===door){a.fillStyle='white';a.fillText('入口',525,665)}
 }
 for(let o of g.layout){
  const x=o.x*70,y=o.y*70,ww=o.w*70,hh=o.h*70;
  a.fillStyle=items[o.type].color;a.fillRect(x+3,y+3,ww-6,hh-6);a.fillStyle='#fff6d6';
  const title=['廚房','收銀','廁所','二人','四人','六人','盆栽','桌花'][o.type];
  a.fillText(title,x+ww/2,y+hh/2);
  if(o.port!=null&&o.port!==door){
   const [u,v]=xy(o.port);a.fillStyle='#d7a04e';a.fillRect(u*70+25,v*70+25,20,20);
  }
 }
 for(let w of waiters())if(w.home!=null){
  const [x,y]=xy(w.home);a.fillStyle='#214b3e';a.fillText(w.name[0],x*70+35,y*70+35);
 }
 el.onclick=e=>{
  const r=el.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*W/r.width),y=Math.floor((e.clientY-r.top)*H/r.height);
  const p=at(x,y),o=g.layout.find(o=>cells(o).includes(p));
  if(o){picked=o.id;go('item')}
  else if(tool===8){
   if(!(p in bfs(door,new Set(g.layout.flatMap(cells))))||p===door)return toast('有地方走不到');
   picked=p;go('home');
  }else{
   const err=place(tool,x,y,rotate);if(err)toast(err);else rerender();
  }
 };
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
document.addEventListener('change',e=>{
 const sel=e.target;if(!sel.dataset.key||g.phase==='open')return;
 const [key,id]=sel.dataset.key.split(':'),v=+sel.value;
 if(key==='owner'||key==='table')obj(id?+id:picked).owner=v;else g[key]=v;
 rerender();
});
document.addEventListener('pointerdown',wake,{passive:true});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 sound('tap');const [a,k,z]=b.dataset.a.split(':'),v=+k;
 switch(a){
 case 'sound':case 'music':g[a]=!g[a];rerender();break;
 case 'new':{const sound=g.sound;g=fresh();g.sound=sound;setup=true;tool=0;rotate=false;zoom=1;panX=panY=0;g.phase='name';show('name');break}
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
 case 'rotate':rotate=!rotate;rerender();break;
 case 'preset':{const err=autoLayout();if(err)toast(err);rerender();break}
 case 'accents':case 'research':go(a);break;
 case 'buyAccent':buyAccent(v);rerender();break;
 case 'study':startResearch(v);rerender();break;
 case 'home':g.crew.find(w=>w.id===v).home=picked;back();break;
 case 'remove':g.money+=items[obj(picked).type].price;g.layout=g.layout.filter(o=>o.id!==picked);check();back();break;
 case 'hire':hire(v);rerender();break;
 case 'team':[0,1,10].forEach(hire);rerender();break;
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
 case 'dish':focusDish=v;go('dish');break;
 case 'inc':case 'dec':adjust(k,+z,a==='inc'?1:-1);break;
 case 'qty':g.menu[focusDish].qty=v;rerender();break;
 case 'register':case 'drop':g.menu[focusDish].active=a==='register';back();break;
 case 'speed':setSpeed(v);paused=false;renderHud();break;
 case 'pause':paused=!paused;renderHud();break;
 case 'zoom':{
  const z=clamp(zoom+v*.25,.65,2.75),ratio=z<=1?0:z/zoom;
  setView(z,panX*ratio,panY*ratio);break;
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
   const current=waiters().find(w=>w.task?.group===b.id);
   if(current&&current.id!==v){current.task=null;b.assigned=null}
   b.command=v;toast('已交給'+people[v].name)}back();break;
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
 if(page||g.phase==='title'||e.button!==0||pointers.size>=2)return;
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
 setView(z,x-sw/2-(drag.x-sw/2-drag.px)*z/drag.z,y-sh/2-(drag.y-sh/2-drag.py)*z/drag.z);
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
 if(!releasePointer(e)||g.phase!=='open'||page)return;
 const dist=a=>Math.hypot(a.x-e.clientX,a.y-e.clientY);
 const hit=hits.filter(a=>dist(a)<a.r&&(!selected||a.table)).sort((a,b)=>dist(a)-dist(b))[0];
 if(selected){
  const b=queue().find(b=>b.id===selected),o=hit?.table;selected=null;syncHud();
  if(!b||!o)return;
  if(o.busy||o.dirty||items[o.type].seats<b.n)return toast('請選座位足夠的空桌');
  const w=waiters().filter(w=>!w.task).sort((a,b)=>path(a.pos,door).length-path(b.pos,door).length)[0];
  if(!w)return toast('目前沒有空閒的服務生');
  dispatch(w,b,'guide',door,o);toast(w.name+' 正前往帶位');return;
 }
 if(!hit)return;
 const {p,b}=hit;
 if((p&&!g.walkers.includes(p))||(b&&!g.groups.includes(b)))return;
 if(p){
  if(!greet(p,performance.now()))toast('稍等一下再招呼');
  else {sound('enter');toast('歡迎光臨！')}
 }else if(b){
  if(b.state==='queue'){selected=b.id;syncHud()}
  else if(['pay','order','serve'].includes(b.state)){manual=b.id;go('dispatch')}
  else toast(b.state==='cook'?'廚師正準備餐點':'服務生已在處理');
 }
});
function advance(ms){
 if(g.phase!=='open'||paused||page||selected)return;
 elapsed+=ms*speed;
 while(g.phase==='open'&&elapsed>=duration(g.minute)){
  elapsed-=duration(g.minute);tick();
 }
 if(g.phase!=='open')show(g.phase);else syncHud();
}
let last=performance.now(),painted=-100;
function frame(t){
 const delta=Math.max(0,Math.min(300,t-last));last=t;
 if(!document.hidden&&g.phase==='open'&&!page&&!paused&&!selected){advance(delta);music()}
 if(t-painted>(page?180:32)){painted=t;paint(t)}
 requestAnimationFrame(frame);
}
setSpeed(new URLSearchParams(location.search).get('speed'));
window.__game={getState:summary,setSpeed(n){setSpeed(n);renderHud();return speed},autoSetup(){
 clearTimeout(toastId);$('#toast').textContent='';
 setup=false;selected=null;zoom=1;panX=panY=0;const result=autoSetup();show();paint(performance.now());return result;
}};
window.advanceTime=ms=>{if(Number.isFinite(ms)&&ms>0)advance(ms);paint(performance.now())};
window.render_game_to_text=()=>JSON.stringify(summary());
show();requestAnimationFrame(frame);
