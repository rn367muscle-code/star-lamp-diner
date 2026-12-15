// Window chrome and management menus
const titleBar=(text,action='back')=>'<header><i class="crest">★</i><h2>'+text+'</h2>'+(action?btn(action,'✕','close'):'')+'</header>';
const group=(label,body)=>'<fieldset><legend>'+label+'</legend>'+body+'</fieldset>';
const box=body=>'<div class="inset">'+body+'</div>';
let precise=false,cursorX=0,cursorY=0,dropdown='',region=0,locationIndex=0,crewTab=0,worker=0,menuTab=0,baseline=null,customerId=null;
const districts=[
 ['榕海岸',76,80,'沿著海岸鐵道，從住宅小巷到辦公商圈。'],
 ['絹月灣',126,51,'劇院散場後，街角的小館才剛熱鬧起來。'],
 ['風鈴群島',179,139,'河堤夜市與午休人潮，帶來兩種用餐節奏。'],
 ['琥光原',277,66,'手作市集和老街相連，旅人愛在此歇腳。'],
 ['霧杉嶺',329,100,'山間庭園旁有精品店，也有慢活的老街坊。'],
 ['雲冠洲',297,155,'廣場上的樂聲和露台夜景吸引週末遊客。']
];
const areaOf=i=>[0,0,0,1,1,1,2,2,2,3,3,3,4,4,5,5][i];
const clientele=['居民、上班族','學生、上班族','工坊職人','劇場觀眾','上班族','商務客','年輕族群','上班族','遊客','市集常客','居民','逛街人潮','精品街顧客','長輩','觀景遊客','街頭表演觀眾'];
function renderHud(){
 dropdown='';
 if(g.phase==='title'){
  hud.inert=false;
  const has=!!(loadGame()||loadGame('night'));
  hud.innerHTML='<div class="splash bevel">'+titleBar('星燈小館 2　 v2.1','')+
   '<div class="tartan"><div class="plaque"><div class="brass"><div class="filigree">━━　✦　★　✦　━━</div><h1>星燈小館 <em>2</em></h1><strong>～ 星光遍世界 ～</strong><div class="brand">S T A R L A M P　 D I N E R</div></div></div>'+
   '<div class="begin bevel">'+btn('new','新遊戲',has?'':'primary')+btn('continue','繼續遊戲',has?'primary':'',!has)+'</div></div>'+
   '<div class="strip"><span>★ 星燈小館　v2.1</span>'+btn('sound',g.sound?'♫ 音效開':'音效關')+'</div></div>';
  return;
 }
 if(['name','site','decor'].includes(g.phase)){hud.innerHTML='<div class="tartan"></div>';return}
 const live=g.phase==='open',building=page==='layout';
 const menus=[
 ['檔案',['tab:save','存讀檔…'],['quit','返回標題…']],
 ['經營',['tab:config','營業設定…'],live?['pause',paused?'繼續營業':'暫停營業']:['start','開店營業']],
 ['店鋪',['tab:info','店鋪資料…'],['tab:guests','用餐情況…',!live],['tab:layout','施工與擺設…',live]],
 ['員工',['tab:crew',live?'員工總覽…':'雇用與分工…']],
 ['料理',['tab:menu',live?'菜單庫存…':'料理與菜單…'],['recipes','食譜研發…',live]],
 ['報告',['tab:info','本月收支…'],['lastReport','最近打烊紀錄…',!loadGame('night')]],
 ['說明',['tab:help','操作說明…'],['sound',g.sound?'✓ 啟用音效':'啟用音效'],['music',g.music?'✓ 背景音樂':'背景音樂']]
 ];
 hud.innerHTML='<nav>'+menus.map(([s,...opts],i)=>'<div>'+btn('pull:'+i,s)+
 '<div class="popup bevel" id="pull'+i+'" hidden>'+opts.map(([a,name,off])=>btn(a,name,'',off)).join('')+'</div></div>').join('')+'</nav>'+
 '<section class="ledger bevel"><div class="caption">'+(building?'店鋪施工':'營業資訊')+'　'+stars()+'<span id="weather"></span></div>'+
 '<div class="figures"><div class="shop"><div class="flag">★</div><div>'+districts[0][0]+'<b>'+esc(g.name)+'</b></div></div>'+
 '<div class="calendar">第'+date()+'<div id="time"></div></div>'+
 '<div class="sums">'+row('總資金','<b id="money"></b>')+row('今日客人數目','<b id="count"></b>')+row('今日營業額','<b id="revenue"></b>')+'</div></div><div class="message" id="status"></div></section>'+
 '<div class="zoom bevel">'+btn('zoom:-1','−')+btn('center','置中')+btn('zoom:1','＋')+'</div>'+
 (building?'':live?'<div class="speed bevel">'+btn('pause',paused?'▶':'Ⅱ',paused?'chosen':'')+[1,2,4].map(v=>btn('speed:'+v,v+'×',speed===v&&!paused?'chosen':'')).join('')+'</div>':
 '<div class="speed bevel">'+btn('start',g.day===g.off?'今日公休':'開店營業','primary')+'</div>');
 hud.inert=!!page&&!building;
 syncHud();
}
function syncHud(){
 if(!$('#time'))return;
 const live=g.phase==='open',d=g.today;
 $('#time').textContent=clock(g.minute);
 $('#money').textContent=cash(g.money);$('#money').className=g.money<0?'warn':'';
 $('#revenue').textContent=cash(d.revenue);$('#count').textContent=d.customers+' 人';
 $('#weather').textContent=live?g.weather+'　'+(paused?'已暫停':speed+'×')+'　候位 '+queue().length+' 組':g.phase==='ready'?site.name:'已打烊';
 const low=available().find(m=>m.left&&lowStock(m));
 $('#status').textContent=page==='layout'?'施工中　點格子擺設，點設備退回或分工。':selected?'請點空桌帶位，點空白取消。':g.money<0?'資金不足，請留意月底餘額。':
 !live?(g.phase==='ready'?trafficBoost()>1?eventLine(dayEvent().name,trafficBoost()):'清潔公司正在打掃店鋪。':'今天的營業已經結束。'):
 g.minute>=g.close*60?'已停止接客，正在收尾。':d.groups===1?g.name+'，第一組客人上門了！':
 waiters().some(w=>w.task?.action==='clean')?'服務生正在打掃洗手間。':low?dishes[low.id].name+' 的材料只剩 '+low.left+' 份。':
 trafficBoost()>1?eventLine(dayEvent().name,trafficBoost(),g.weather):d.groups?'今天已有 '+d.groups+' 組客人光臨。':'已開門，歡迎光臨！';
}
function pull(i){
 const id='pull'+i;
 document.querySelectorAll('.popup').forEach(p=>{
  p.hidden=p.id!==id||dropdown===id;p.previousElementSibling.classList.toggle('chosen',!p.hidden);
 });
 dropdown=dropdown===id?'':id;
}
function siteWindow(){
 const listed=locations.filter((s,i)=>areaOf(i)===region);
 panel('開店選址　／　世界地圖','<canvas id="atlas" width="400" height="200"></canvas><div class="regions"><div class="twocol">'+
 districts.map(([s],i)=>btn('region:'+i,s,i===region?'chosen':'')).join('')+'</div>'+box('<b>'+districts[region][0]+'</b><p>'+districts[region][3]+'</p>'+listed.map(s=>s.name).join('、'))+'</div>',
 btn('preview','決定地點','primary')+btn('rename','取消'),'rename');
 drawAtlas();
}
function previewWindow(){
 const s=locations[locationIndex];
 panel('街景預覽　／　'+districts[region][0],'<canvas id="street" width="360" height="108"></canvas>'+
 '<div class="actions">'+locations.map((l,i)=>areaOf(i)===region?btn('location:'+i,l.name,i===locationIndex?'chosen':''):'').join('')+'</div>'+
 box(s.desc)+group('店鋪資料',row('客層',clientele[locationIndex])+row('面積',s.size+' 坪')+row('押金',cash(s.deposit))+row('月租',cash(s.rent))+
 tbl(['消費力','高級感','流行感','清潔','潛力','滯留'],[[s.spend,s.grade,s.trend,s.clean,s.hope,s.stay]]))+
 (s.star?warning('需 '+s.star+' 星。本版僅開放榕木坊承租。'):''),
 btn('rent','承租'+s.name,'primary',!!locationIndex)+btn('back','取消'));
 drawStreet();
}
// Preserve Apply and Cancel semantics without replacing live order objects.
function checkpoint(){
 if(page==='menu')baseline={menu:g.menu.map(m=>({...m}))};
 else if(page==='crew')baseline={crew:g.crew.map(w=>({...w})),host:g.host,cashier:g.cashier,cleaner:g.cleaner,interval:g.interval,layout:g.layout.map(o=>({...o}))};
}
function enterEditor(next){
 if(next==='layout'){precise=false;cursorX=cursorY=0}
 if(next==='crew'){crewTab=g.crew.length?1:0;worker=0}
 if(next==='menu'){menuTab=g.phase==='open'?1:0;focusDish=enabled()[0]?.id??0}
}
const actions=(wizard,prev,next,label)=> (wizard?btn('next:'+prev,'上一步'):'')+
 btn(wizard?'next:'+next:'back',wizard?label:'確定','primary')+btn('cancelEdit','取消')+btn('apply','套用');
const tabs=(arr,active)=>'<div class="tabs">'+arr.map(([key,name,off],i)=>btn(key,name,active===i?'active':'',off)).join('')+'</div>';
const intros=['午餐時間我走得快，靠窗那排就交給我吧！','我記得熟客愛坐哪桌，也能幫忙收銀。','跑腿我最拿手，熱湯可不能放涼。','我想讓客人每次推門都有回家的感覺。','再忙我也會記得替客人添水。','只要客人抬頭，我就知道哪桌需要幫忙。','尖峰時段我很沉得住氣。','這是我第一份工作，我會用心記住每張臉。','讓我試試從帶位到結帳的工作吧！','我喜歡整理桌面，讓下一組客人坐得舒服。'];
function crewWindow(live,wizard){
 let body=tabs([['crewTab:0','雇用新員工',live],['crewTab:1','員工總覽'],['crewTab:2','服務分工']],crewTab);
 body+=row('服務生 '+waiters().length+'/3　廚師 '+chefs().length+'/2','烹調位 '+Math.min(kitchenLimit,sum(chefs().map(chefSlots)))+' / '+kitchenLimit);
 body+='<div class="manager inset"><canvas id="ownerPortrait" width="48" height="52"></canvas><div><b>店經理（老闆）　'+g.manager.name+'</b><br>速度 '+g.manager.pace+' 格／分　魅力 '+g.manager.charm+'　不領薪<br><small>等候滿 7 分鐘會支援，獨自帶位限一組。</small></div></div>';
 let portrait;
 if(crewTab===2){
  body+=!waiters().length?note('店經理兼任外場。雇用服務生後可分桌。'):group('當班人員',row('入口帶位',who('host',g.host))+row('收銀台',who('cashier',g.cashier))+row('清潔廁所',who('cleaner',g.cleaner))+step('打掃間隔','interval',g.interval+' 小時',live))+
  group('餐桌',(!live&&waiters().length>1?btn('split','平均分桌'):'')+tables().map((o,i)=>row('第 '+(i+1)+' 桌 · '+items[o.type].name,who('table:'+o.id,o.owner))).join(''));
 }else{
  const team=crewTab===1,list=team?g.crew:people.filter(p=>!g.crew.some(w=>w.id===p.id));
  worker=clamp(worker,0,Math.max(0,list.length-1));
  const w=portrait=list[worker];
  if(!g.crew.length&&!live)body+=btn('team','雇用推薦班底','recommend');
  if(w){
   const stats=w.chef?['機動','技術','素質','穩定']:['機動','觀察','忍耐','魅力'];
   body+='<div class="employee"><div><canvas id="portrait" width="48" height="52"></canvas><div class="arrows">'+btn('worker:-1','◀','',worker===0)+'<b>'+w.name+'</b>'+btn('worker:1','▶','',worker===list.length-1)+'</div></div>'+
    group(w.chef?'廚師 · 烹調位 '+chefSlots(w):'服務生',row('年齡',w.age+' 歲 · '+w.sex)+row('經驗',w.exp+' 年')+row('希望時薪',cash(w.want))+
    tbl(stats,[[w.move,w.skill,w.grit,w.charm]]))+'</div>'+
    select('person',worker,list.map((p,i)=>[i,(p.chef?'廚師':'服務生')+'　'+p.name+'　'+cash(p.want)]))+
    box(w.chef?'我是'+w.name+'，最擅長做'+categories[w.good]+'。'+categories[w.bad]+'就請搭檔多指教了。':intros[w.id])+
    (team?experience(w)+step('時薪','wage:'+w.id,cash(w.wage),live)+row('滿意度',Math.round(w.happy)+' / 100')+(w.wage<w.want*.6?warning('時薪過低，員工非常不滿。'):''):
    row('第 '+(worker+1)+' / '+list.length+' 位',btn('hire:'+w.id,teamFull(w)?'名額已滿':'決定雇用','primary',teamFull(w))));
  }else body+=note('尚未雇用員工。');
 }
 panel('員工',body,actions(wizard,'layout','menu','確定・菜單'),'cancelEdit');
 drawPortrait(g.manager,'ownerPortrait');
 if(portrait)drawPortrait(portrait);
}

function menuWindow(live,wizard){
 const usingSales=enabled().some(yesterdayFor),m=g.menu[focusDish],d=dishes[m.id];
 let body=tabs([['menuTab:0','選擇菜色',live],['menuTab:1','菜單設定'],['research','食譜研發']],menuTab);
 if(menuTab===2){
  body+=note(funds()+' · 依序研發，每次一道。<br>準備營業時可開始，立即扣款，每晚推進一天，含公休。')+
   studies.map((d,i)=>{
    const done=g.learned.includes(d.id),current=g.research?.id===d.id;
    const lock=g.star<d.star?'需 '+d.star+' 星':i>g.learned.length?'先完成前一道':g.phase!=='ready'?'準備時開放':!canInvest(d.study.fee)?'資金不足':'';
    return card(row('<b>'+(i+1)+' · '+d.name+'</b>',done?'<b class="good">已解鎖</b>':current?'<b class="good">研發中</b>':btn('study:'+d.id,lock||'開始研發','primary',!!lock||!!g.research))+
     '<small>'+cash(d.study.fee)+' · '+d.study.days+' 天　標準售價 '+cash(d.base)+'<br>成本 '+cash(d.cost)+' · '+d.time+' 分 · '+categories[d.cat]+'</small>'+(current?researchStatus():''));
   }).join('');
 }else{
  const spin=(label,key,value,step,min,max)=>row(label,'<div class="step">'+btn('dec:'+key,'▼')+'<input type="number" inputmode="numeric" aria-label="'+label+'" data-spin="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'">'+btn('inc:'+key,'▲')+'</div>');
  const range=(label,key,min,max,step)=>'<div class="slider">'+label+btn('dec:'+key,'−')+'<input type="range" aria-label="'+label+'" data-spin="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+m[key]+'"><output>'+m[key]+(key==='ratio'?'%':'')+'</output>'+btn('inc:'+key,'＋')+'</div>';
  body+=live?note('黃底為低庫存。改價和停售只影響新訂單，打烊重設。')+(available().some(x=>x.left)?'':warning('沒有可供應的餐點。')):
   '<div class="actions">'+btn('menuPreset','推薦六道')+btn('buyLikeYesterday','照昨天銷量','',!usingSales)+'<b>採買 '+fmt(shopping())+'</b></div>';
  body+='<div class="dishGrid"><div><div class="dishTitle"><canvas id="plate" width="56" height="44"></canvas><div><b>'+d.name+'</b><br>'+categories[d.cat]+'　成本 '+fmt(cost(m))+'<br>標準價 '+fmt(d.base)+'　'+(d.time*m.ratio/100).toFixed(1)+' 分</div></div>'+
   spin(live?'今日售價':'設定價格','price',salePrice(m),50,50,99950)+
   (live?row('目前庫存',stockLabel(m))+row('原價 '+cash(m.price),supplyButton(m)):
   spin('準備數量','qty',m.qty,1,0,200)+yesterdayLine(m)+
   (menuTab===1?range('份量','size',1,5,1)+range('材料等級','level',1,5,1)+(d.drink?'':range('烹調時間','ratio',70,150,5)):
    '<div class="quantities">'+[0,5,10,20,50,100,200].map(n=>btn('qty:'+n,n)).join('')+'</div>')+
    row(m.active?'已登錄':'未登錄',btn('register',m.active?'確認登錄':'登錄菜色','primary')))+
   '</div><div class="listing"><div class="listHead">'+(live?'菜名　／　庫存':'菜名　／　準備量')+'</div><div class="listbox">'+
   (live?enabled():g.menu).map(x=>{
    const dish=dishes[x.id];
    return btn('dish:'+x.id,dish.name+'<span>'+(!unlocked(dish)?dish.study?'待研發':dish.star+'★':live?x.paused?'停售':x.left+'/'+x.qty:x.active?x.qty:'—')+'</span>',focusDish===x.id?'chosen':live&&lowStock(x)?'low':'',!unlocked(dish));
   }).join('')+'</div></div></div>';
  if(!live)body+=note((g.phase==='daily'?'明日備料。':'')+'登錄 '+enabled().length+' 道，打烊剩料作廢。'+(usingSales?'照昨天銷量多備一成，售罄加 2 份。':''));
 }
 panel(live?'料理・即時庫存':'料理・菜單',body,(!live&&menuTab!==2?btn('drop','刪除','',!m.active):'')+actions(wizard,'crew','config','確定・設定'),'cancelEdit');
 if($('#plate')){
  drawPlate(d);
  const list=$('.listbox'),choice=$('.listbox .chosen');
  if(choice)list.scrollTop=choice.offsetTop-list.clientHeight/2+choice.offsetHeight/2;
 }
}
const guestState=b=>({queue:'門外候位',guide:'帶位中',order:'等候點餐',ticket:'已點餐',cook:'廚房製作中',serve:'等候上菜',eat:'正在用餐',pay:'準備結帳'})[b.state];
function guestList(){
 panel('店內與候位客人',g.groups.map(b=>row(types[b.kind]+' '+b.n+' 人　'+guestState(b),btn('guest:'+b.id,'查看留言'))).join('')||note('目前沒有客人。'),btn('back','確定'));
}
function guestWindow(){
 const b=g.groups.find(x=>x.id===customerId);
 if(!b)return back();
 const state=guestState(b);
 const rating=b.served?Math.round(review(b)):null;
 const meter=rating==null?progress('滿足度待上菜評估 · 耐心 '+Math.ceil(b.patience),b.patience,100):progress('預估滿足度 '+rating+' / 150',rating,150);
 const plates=b.plates||[],names=[...new Set(plates.map(p=>p.dish))];
 const comments=[b.patience<50?'我們等了好久，能幫忙催一下嗎？':'',b.missed?'可惜想吃的那道賣完了。':'',g.clean<35?'桌邊好像有點髒。':'',
  b.served?avg(plates.map(a=>a.quality))>65?'這道菜的味道真好！':'吃飽了，坐一下再走吧。':b.state==='order'?'我們想點餐了！':'肚子餓了，好期待今天的餐點。'];
 panel('客人用餐情況','<canvas id="guests" width="144" height="34"></canvas><div class="guestGrid"><div>'+row('人數',types[b.kind]+' '+b.n+' 人')+row('狀態',state)+meter+(b.managed?'<small>★ 店經理服務 · 評價 +12</small>':'')+row('帳單',cash(b.bill))+'</div>'+
  group('所點菜餚',box(names.map(id=>row(dishes[id].name,'× '+plates.filter(p=>p.dish===id).length)).join('')||'尚未點餐'))+'</div>'+group('客人留言',box(comments.filter(Boolean).join('<br>'))),btn('back','確定','primary'));
 drawGuests(b);
}
function monthlyWindow(){
 const m=g.monthStats,goal=goals[m.target-1],over=g.phase==='over';
 const totals=new Map();
 for(const report of g.reports)for(const s of report.sales||[])if(s.sold)totals.set(s.name,(totals.get(s.name)||0)+s.sold);
 const ranking=[...totals].sort((a,b)=>b[1]-a[1]).slice(0,10);
 const amount=n=>'<b>'+fmt(n)+'</b>',moneyRow=(l,n)=>row(l,amount(n));
 const expenses=[['食材費',m.food],['人事費',m.wages],['房租',m.rent],['水電費',0],['消耗品',0],['維修費',m.repair],['廣告費',0],['其他',0]];
 const gain=g.previousProfit==null?'—':fmt(m.profit-g.previousProfit);
 panel('月次報告　／　第 '+g.year+' 年 '+g.month+' 月'+(over?' · 結束營業':''),
 (over?warning('連續兩次月底資金為負，小館結束營業。'):debt())+
 '<div class="accounts"><div>'+group('收入',moneyRow('營業額',m.revenue)+moneyRow('其他收入',0)+moneyRow('合計',m.revenue))+
 group('支出',expenses.map(p=>moneyRow(...p)).join('')+moneyRow('合計',sum(expenses.map(p=>p[1]))))+'</div><div class="balances">'+
 group('營業利益',amount(m.profit))+group('銀行利息',amount(0))+group('純利益',amount(m.profit))+group('比上個月增加',gain)+group('總資金',amount(g.money))+
 '</div><div class="ranking">'+group('來客總數',amount(m.customers)+' 人')+group('最受歡迎料理前 10 名',ranking.map(([s,n])=>row(esc(s),n+' 份')).join('')||'本月無銷售')+'</div></div>'+
 note('月'+entryLine(m))+group(m.pass?'★ 恭喜升到 '+g.star+' 星！':goal?'尚未升到 '+m.target+' 星':'已達最高五星',
 tbl(['升星項目','本月結果','門檻','達成'],['月營業額','月盈餘','月顧客數','顧客總數','客人評價'].map((s,i)=>[s,i===4?m.actual[i].toFixed(1):fmt(m.actual[i]),goal?fmt(goal[i]):'—',!goal||m.actual[i]>=goal[i]?'<b class="good">✓</b>':'<b class="warn">✗</b>']))),
 btn(over?'title':'tomorrow',over?'OK · 返回標題':'OK · 下個月','primary'),false);
}
function construction(wizard){
 const it=items[tool];
 overlay.innerHTML='<aside class="bevel">'+titleBar('店鋪擺設　／　'+(it?it.name:'待機位置'),wizard?'':'back')+
 '<div class="content">'+row(it?(rotate?it.h+'×'+it.w:it.w+'×'+it.h)+' 格　'+cash(it.price):'指定服務生',btn('rotate','↻ 旋轉','',!it))+
 '<div class="tools">'+[...items,{name:'待機位置'}].map((a,i)=>btn('tool:'+i,(i<3?['廚房','收銀台','廁所'][i]:a.name)+'<small>'+(i===8?'服務生':fmt(a.price))+'</small>',tool===i?'chosen':'')).join('')+'</div>'+
 row(btn('accents','小型裝潢 '+g.accents.length+'/'+accents.length),btn('preset','套用範例擺設','',!!g.layout.length))+
 note('黃點為服務接點。可放大拖曳，點設備可原價退回。')+'</div><footer>'+btn('precise',precise?'直接點選':'精準定位')+btn(wizard?'next:crew':'back',wizard?'雇用員工':'完成','primary')+'</footer></aside>'+
 (precise?'<div class="cursorPad bevel">'+btn('move:-1:0','↖')+btn('move:0:-1','↗')+btn('move:0:1','↙')+btn('move:1:0','↘')+btn('placeHere','確認 ('+(cursorX+1)+','+(cursorY+1)+')')+'</div>':'');
}
