const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v)),sum=a=>a.reduce((x,y)=>x+y,0);
const avg=(a,fallback=0)=>a.length?sum(a)/a.length:fallback, rnd=n=>Math.floor(Math.random()*n);
const fmt=n=>Math.round(n).toLocaleString('en-US'),cash=n=>fmt(n)+' 元';
const clock=t=>[Math.floor(t/60)%24,Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':');
const peak=t=>(t>=690&&t<840)||(t>=1080&&t<1260);
const duration=t=>peak(t)?600:120;
const reasons=()=>({seat:0,order:0,serve:0,pay:0});
const stats=()=>({customers:0,groups:0,angry:0,reasons:reasons(),revenue:0,food:0,wages:0,profit:0,ratings:[],rating:0,waste:0,lost:0,rent:0,repair:0,walkers:0});
const menuItem=d=>({id:d.id,price:d.base,size:3,level:3,ratio:100,qty:0,active:false,paused:false,livePrice:null});
function newManager(layout){
 const home=layout.find(o=>o.type===1)?.port??door;
 return {...proprietor,home,pos:home,trail:[],task:null,work:0};
}
function fresh(){
 return {version:1,name:'星燈小館',phase:'title',year:1,month:1,day:1,money:5000000,star:0,total:0,finish:[0,1,0,0],
 layout:[],uid:0,crew:[],manager:newManager([]),host:null,cashier:null,cleaner:null,interval:2,
 menu:dishes.map(menuItem),yesterday:[],accents:[],learned:[],research:null,
 open:11,close:22,off:0,minute:660,weather:'晴',clean:80,wc:100,history:[],monthStats:stats(),today:stats(),debt:0,
 groups:[],walkers:[],orders:[],exits:[],reports:[],sound:true,music:false,notes:[]};
}
let g=fresh(), speed=1, paused=false, elapsed=0, lastHello=-Infinity;
function setSpeed(n){if([1,2,4,16,60].includes(+n))speed=+n;return speed}
const waiters=()=>g.crew.filter(w=>!w.chef),chefs=()=>g.crew.filter(w=>w.chef);
const servers=()=>[...waiters(),g.manager];
const serverName=w=>w.boss?'店經理':w.name;
const chefSlots=c=>Math.min(5,2+Math.floor(c.skill/32));
const kitchenLimit=6;
const teamFull=p=>p.chef?chefs().length>=2:waiters().length>=3;
const enabled=()=>g.menu.filter(m=>m.active);
const available=()=>enabled().filter(m=>!m.paused);
const salePrice=m=>m.livePrice??m.price;
const lowStock=m=>m.left<=3||m.left<=m.qty*.2;
const yesterdayFor=m=>g.yesterday.find(s=>s.id===m.id||s.name===dishes[m.id].name);
function buyLikeYesterday(){
 if(g.phase==='open')return;
 for(const m of enabled()){
  const s=yesterdayFor(m);
  // Multiply before dividing so 50 sales round to 55, not 56.
  if(s)m.qty=clamp(Math.ceil(s.sold*11/10)+(s.out?2:0),1,200);
 }
}
const dayEvent=()=>events[g.month===12&&g.day===7?'yearEnd':g.day]||{name:'',rate:1};
const weatherRate=weather=>({晴:1,陰:.9,雨:.8}[weather]);
const trafficBoost=()=>(g.day>=6?1.2:1)*dayEvent().rate;
const hasAccent=key=>g.accents.includes(key);
const accentBonus=key=>sum(accents.filter(a=>hasAccent(a.key)).map(a=>a[key]||0));
const equipmentReserve=()=>sum([0,1,2].map(i=>equip(i)?0:items[i].price))+(tables().length?0:items[3].price);
const canInvest=fee=>g.phase==='ready'&&g.money>=fee+equipmentReserve();
function buyAccent(i){
 const a=accents[i];
 if(!a||hasAccent(a.key)||!canInvest(a.price))return;
 g.money-=a.price;g.accents.push(a.key);
}
const unlocked=d=>g.star>=d.star&&(!d.study||g.learned.includes(d.id));
function startResearch(id){
 const d=dishes[id];
 if(!d?.study||g.research||d!==studies[g.learned.length]||g.star<d.star||!canInvest(d.study.fee))return;
 g.money-=d.study.fee;g.research={id,days:0};
}
function researchDay(){
 if(!g.research)return;
 const d=dishes[g.research.id];
 if(++g.research.days<d.study.days)return;
 g.learned.push(d.id);g.research=null;
 g.notes.push(d.name+' 研發完成！可到菜單登錄。');
}
const staffLevel=w=>xpSteps.filter(x=>w.xp>=x).length;
function train(w){
 const before=staffLevel(w);
 w.xp=Math.min(xpSteps.at(-1),w.xp+10);
 if(staffLevel(w)===before)return;
 w.move=clamp(w.move+1);w.skill=clamp(w.skill+1);
 g.notes.push(w.name+' 升到 Lv.'+staffLevel(w)+'！機動 '+w.move+' · '+(w.chef?'技術':'觀察')+' '+w.skill);
}
const cost=m=>Math.round(dishes[m.id].cost*(.7+.1*m.size)*[0,.6,.8,1,1.3,1.7][m.level]);
const shopping=()=>sum(enabled().map(m=>cost(m)*m.qty));
const decor=()=>g.finish.map((v,i)=>finishes[i][v]);
const decorCost=()=>sum(decor().map(f=>f[1]));
const repair=()=>12000+sum(g.layout.map(o=>items[o.type].repair));
const equip=t=>g.layout.find(o=>o.type===t),tables=()=>g.layout.filter(o=>items[o.type].seats);
const obj=id=>g.layout.find(o=>o.id===id);
// Coordinates are tile centers. Even-numbered chairs are on the far side.
function chairs(o){
 const alongX=o.w===4;
 return Array.from({length:items[o.type].seats},(_,chair)=>{
  const near=chair%2,i=Math.floor(chair/2),side=near?3:0;
  return {chair,x:o.x+.5+(alongX?side:i),y:o.y+.5+(alongX?i:side),
   dir:alongX?(near?'NW':'SE'):(near?'NE':'SW')};
 });
}
function debugSeats(){
 return g.groups.flatMap(b=>(b.seats||[]).map(s=>({...s,group:b.id,table:b.table,state:b.state})));
}
const at=(x,y)=>x+W*y,xy=p=>[p%W,Math.floor(p/W)];
function adj(p){
 const [x,y]=xy(p);
 return [x>0?p-1:-1,x<W-1?p+1:-1,y>0?p-W:-1,y<H-1?p+W:-1].filter(n=>n>=0);
}
function cells(o){
 return Array.from({length:o.w*o.h},(_,i)=>at(o.x+i%o.w,o.y+Math.floor(i/o.w)));
}
function bfs(start,blocked){
 const q=[start],prev={[start]:null};
 for(let p of q)for(let n of adj(p))if(!blocked.has(n)&&!(n in prev)){prev[n]=p;q.push(n)}
 return prev;
}
function path(from,to){
 if(from===to)return [];
 const prev=bfs(from,new Set(g.layout.flatMap(cells))),a=[];
 if(!(to in prev))return [];
 for(let n=to;n!==from;n=prev[n])a.unshift(n);
 return a;
}
function check(layout=g.layout){
 const blocked=new Set();
 for(let o of layout){
  if(o.x<0||o.y<0||o.x+o.w>W||o.y+o.h>H)return '超出店面範圍';
  for(let p of cells(o)){
   if(p===door)return '入口要保持暢通';
   if(blocked.has(p))return '這裡已經擺了物品';
   blocked.add(p);
  }
 }
 const reach=bfs(door,blocked),ports=[];
 for(let o of layout){
  if(o.type>5)continue;
  const access=cells(o).flatMap(adj).filter(n=>n in reach);
  if(!access.length)return '有地方走不到';
  const mid=[o.x+(o.w-1)/2,o.y+(o.h-1)/2];
  const dist=p=>sum(xy(p).map((v,i)=>(v-mid[i])**2));
  ports.push([o,access.sort((a,b)=>dist(a)-dist(b))[0]]);
 }
 if(waiters().some(w=>w.home!=null&&!(w.home in reach)))return '有地方走不到';
 for(let [o,n] of ports)o.port=n;
 if(layout===g.layout&&g.phase==='ready')g.manager.home=g.manager.pos=equip(1)?.port??door;
 return '';
}
function place(type,x,y,rot=false){
 const it=items[type];
 if(type<3&&equip(type))return '這項設備已有一座';
 if(g.money<it.price)return '資金不足';
 const o={type,x,y,w:rot?it.h:it.w,h:rot?it.w:it.h,id:g.uid+1,owner:waiters()[0]?.id??null};
 const err=check([...g.layout,o]);
 if(err)return err;
 g.uid++;g.layout.push(o);g.money-=it.price;
 if(g.phase==='ready')g.manager.home=g.manager.pos=equip(1)?.port??door;
 return '';
}
function hire(id){
 const p=people[id];
 if(g.crew.some(w=>w.id===id)||teamFull(p))return;
 g.crew.push({...p,wage:p.want,happy:76,low:0,home:null,xp:0});
 reassign();
}
function reassign(){
 const ids=waiters().map(w=>w.id);
 for(let key of ['host','cashier','cleaner'])if(!ids.includes(g[key]))g[key]=ids[0]??null;
 for(let o of tables())if(!ids.includes(o.owner))o.owner=ids[0]??null;
}
function wage(w,delta){
 const old=w.wage,unit=w.want%10||10;w.wage=clamp(old+delta,unit,2990+unit);
 if(old>=.6*w.want&&w.wage<.6*w.want)w.happy=clamp(w.happy-55);
}
function ready(){
 const missing=['廚房','收銀台','廁所'].filter((_,i)=>!equip(i));
 if(!tables().length)missing.push('餐桌');
 if(!waiters().length&&!g.manager)missing.push('服務生');
 if(!chefs().length)missing.push('廚師');
 if(!enabled().some(m=>m.qty))missing.push('有採買量的餐點');
 return missing.length?'尚缺'+missing.join('、'):check();
}
function autoLayout(){
 const old=g.layout,money=g.money,homes=waiters().map(w=>w.home);
 g.money+=sum(old.map(o=>items[o.type].price));g.layout=[];waiters().forEach(w=>w.home=null);
 for(const a of [[0,0,0],[1,4,9],[2,12,0],[3,4,0],[4,6,0],[5,9,0],[3,4,5],[4,6,5],[5,9,5],[3,13,5],[6,0,9],[7,12,9]]){
  const err=place(...a);
  if(err){g.layout=old;g.money=money;waiters().forEach((w,i)=>w.home=homes[i]);return err}
 }
 return '';
}
function autoMenu(){
 g.menu.forEach(m=>{
  m.qty=[13,13,12,0,15,9,0,0,0,38,0][m.id]??0;m.active=!!m.qty;
  m.price=dishes[m.id].base+(m.id===9?50:200);
 });
}
function autoSetup(){
 g=fresh();g.phase='ready';g.money-=site.deposit+decorCost();autoLayout();
 [0,1,10].forEach(hire);tables().forEach((o,i)=>o.owner=i%2);g.cashier=1;g.cleaner=1;
 g.manager=newManager(g.layout);autoMenu();paused=false;elapsed=0;return summary();
}
function appeal(){
 const pop=avg(g.history.flat(),50),parts=decor(),furn=g.layout.map(o=>items[o.type]).filter(it=>it.air);
 const grade=avg([...parts.map(f=>f[2]),avg(furn.map(it=>it.grade))]);
 const trend=avg([...parts.map(f=>f[3]),avg(furn.map(it=>it.trend))]);
 const air=clamp(sum(furn.map(it=>it.air)));
 const fit=clamp(20-Math.abs(grade-50-site.grade)/5-Math.abs(trend-50-site.trend)/5,-20,20);
 const menu=enabled(),index=sum(menu.map(m=>m.price))/(sum(menu.map(m=>dishes[m.id].base))||1);
 const price=clamp((1-index)*60+site.spend*1.5,-40,20);
 return {grade,trend,air,fit,pop,index,price,A:clamp(50+pop*.3+fit+price+air/5),
  entryBonus:accentBonus('entry'),ratingBonus:accentBonus('rating')};
}
function summary(){
 return JSON.parse(JSON.stringify({day:g.day,month:g.month,year:g.year,money:g.money,star:g.star,phase:g.phase,
 todayCustomers:g.today.customers,today:g.today,monthStats:g.monthStats,totalCustomers:g.total,
 time:clock(g.minute),minute:g.minute,weather:g.weather,clean:g.clean,wc:g.wc,queue:queue().length,
 event:dayEvent().name,trafficBoost:trafficBoost(),research:g.research,learned:g.learned,accents:g.accents,
 stock:enabled().map(m=>({id:m.id,qty:m.qty,left:g.phase==='open'?m.left:null,price:salePrice(m),paused:m.paused})),
 team:g.crew.map(w=>({id:w.id,level:staffLevel(w),xp:w.xp,move:w.move,skill:w.skill})),
 manager:g.manager,
 speed,paused,ready:!ready(),name:g.name,staff:g.crew.length,tables:tables().length,menu:enabled().length}));
}
const queue=()=>g.groups.filter(b=>b.state==='queue');
function startDay(){
 const err=ready();if(err)return err;
 const r=Math.random();
 g.weather=r<.55?'晴':r<.85?'陰':'雨';g.minute=g.open*60;g.today=stats();g.notes=[];
 g.phase='open';g.appeal=appeal();g.groups=[];g.walkers=[];g.orders=[];g.exits=[];g.nextClean=g.minute+60*g.interval;
 g.manager=newManager(g.layout);
 for(let w of g.crew)Object.assign(w,{task:null,pos:w.home??door,work:0,trail:[],motion:null,motionGroup:null,motionTable:null});
 for(let o of tables())Object.assign(o,{busy:null,dirty:false});
 paused=false;elapsed=0;lastHello=-Infinity;
 const holiday=g.day===g.off;
 for(let m of g.menu)Object.assign(m,{left:holiday||!m.active?0:m.qty,sold:0,out:null,paused:false,livePrice:null});
 if(holiday){finishDay();return ''}
 g.today.food=shopping();g.money-=g.today.food;return '';
}
function spawn(){
 const t=g.minute,h=Math.floor(t/60);
 let rate=site.traffic[h]/60*weatherRate(g.weather)*trafficBoost();
 for(;rate>0;rate--){
  if(Math.random()>=rate)continue;
  const r=Math.random(),n=r<.30?1:r<.65?2:r<.75?3:r<.93?4:5+rnd(2);
  const hunger=peak(t)?.70+Math.random()*.28:.10+Math.random()*.40;
  g.walkers.push({id:++g.uid,n,kind:rnd(5),hunger,born:t,dir:rnd(2),lane:Math.random(),greet:false});
  g.today.walkers++;
 }
}
function greet(p,now){
 if(p.greet||p.checked||now-lastHello<1500)return false;
 lastHello=now;p.greet=true;p.wave=now;return true;
}
function street(){
 for(let p of g.walkers){
  const age=g.minute-p.born;
  if(age>=6&&!p.checked){
   p.checked=true;
   const chance=clamp((.02+.10*p.hunger*g.appeal.A/100)*(queue().length>=3?0:1)*(p.greet?3:1)*(1+g.appeal.entryBonus/100),0,.35);
   if(Math.random()<chance){
    p.entered=true;
    g.groups.push({...p,state:'queue',since:g.minute,patience:100,bill:0,base:0,pos:door});
    g.today.customers+=p.n;g.today.groups++;sound('enter');
   }
  }
 }
 g.walkers=g.walkers.filter(p=>!p.entered&&g.minute-p.born<13);
}
function bestTable(n){
 return tables().filter(o=>!o.busy&&!o.dirty&&items[o.type].seats>=n)
 .sort((a,b)=>items[a.type].seats-items[b.type].seats||a.id-b.id)[0];
}
function change(b,state){
 b.state=state;b.since=g.minute;b.command=null;b.assigned=null;
}
function choose(b,drink,chair){
 const options=available().filter(m=>dishes[m.id].drink===drink);
 if(!options.length)return;
 const pref=[[0,3,8],[5,2,8],[2,4,10],[1,0,10],[5,1,9]][b.kind];
 const rank=m=>(pref.includes(dishes[m.id].drink?m.id:dishes[m.id].cat)?1.24:1)*dishes[m.id].base/salePrice(m)*(.5+Math.random());
 const sorted=options.map(m=>[rank(m),m]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
 if(!sorted[0].left)b.missed=true;
 const m=sorted.find(m=>m.left);
 if(!m)return;
 m.left--;if(!m.left)m.out=clock(g.minute);
 b.bill+=salePrice(m);b.base+=dishes[m.id].base;
 b.plates.push({id:b.id,dish:m.id,drink,chair});
 return m;
}
function order(b){
 b.plates=[];
 const mains=available().some(m=>!dishes[m.id].drink);
 for(let i=0;i<b.n;i++){
  if(mains&&!choose(b,false,i)){b.missed=true;b.patience-=10}
  if(!mains||Math.random()<.6)choose(b,true,i);
 }
 if(!b.plates.length){leave(b,true);return false}
 return true;
}
function recipe(m,c){
 const d=dishes[m.id],bonus=d.drink?0:c.good===d.cat?1:c.bad===d.cat?-1:0;
 const q=20*m.level*Math.min(1.1,.85+.15*m.ratio/100)*(1+.15*bonus);
 return {time:d.drink?1:d.time*m.ratio/100*(1.3-c.move/200)*(1-.15*bonus),
  quality:q*.5+m.size*6+(d.drink?12:c.skill*.2)};
}
function cook(){
 if(!g.orders.length)return;
 const team=chefs(),used=new Map(team.map(c=>[c.id,0]));
 let slots=kitchenLimit;
 for(let a of g.orders){
  if(a.time!=null&&a.time<=0)continue;
  // FIFO keeps running dishes ahead of waiting ones. Keep each dish with its cook.
  let c;
  if(!a.drink){
   if(!slots)continue;
   c=team.find(w=>a.chefId!=null?w.id===a.chefId:used.get(w.id)<chefSlots(w));
   if(!c)continue;
   a.chefId=c.id;slots--;
   used.set(c.id,used.get(c.id)+1);
  }
  // An absent timer means no ingredient has been used yet.
  if(a.time==null)Object.assign(a,recipe(g.menu[a.dish],c));
  a.time--;
 }
 for(let c of team)if(used.get(c.id))c.work++;
 for(let b of g.groups)if(b.state==='cook'&&b.plates.every(a=>a.time<=0))change(b,'serve');
}
function review(b){
 const v=b.bill/(b.base||1)-1;
 const penalty=Math.max(0,v*50)-Math.min(0,v)*10;
 const env=g.appeal.air/10+(g.clean+g.wc)/20+g.appeal.fit/2+g.appeal.ratingBonus;
 const service=b.patience*.4+avg(waiters().map(w=>w.charm),g.manager.charm)*.1+(b.managed?12:0);
 return clamp(avg(b.plates.map(a=>a.quality))+service+env-penalty-(b.missed?15:0),0,150);
}
function leave(b,angry){
 if(b.state==='gone')return;
 if(b.state==='pay'){
  g.today.revenue+=b.bill;g.money+=b.bill;if(!angry)sound('pay');
 }
 if(angry){
  const reason=({queue:'seat',guide:'seat',order:'order',ticket:'serve',cook:'serve',serve:'serve',pay:'pay'})[b.state];
  g.today.angry++;g.today.reasons[reason]++;sound('angry');
 }
 g.today.ratings.push(angry?0:review(b));
 for(let w of servers())if(w.task?.group===b.id)w.task=null;
 const o=obj(b.table);
 if(o){o.busy=null;o.dirty=b.state!=='guide';o.dirtySince=g.minute}
 if(!b.served)for(let a of b.plates||[]){
  if(a.time!=null)continue;
  const m=g.menu[a.dish];
  m.left++;m.out=null;
 }
 g.orders=g.orders.filter(a=>a.id!==b.id);
 const start=b.state==='pay'||b.state==='guide'||!o?b.pos:o.port;
 g.exits.push({id:b.id,kind:b.kind,angry,born:g.minute,route:[start,...path(start,door)]});
 change(b,'gone');
}
function dispatch(w,b,action,target,table=null){
 if(b)b.assigned=w.id;
 if(action==='guide'){
  table.busy=b.id;b.table=table.id;b.seats=chairs(table).slice(0,b.n);
  change(b,'guide');b.assigned=w.id;
 }
 w.task={group:b?.id,action,route:path(w.pos,target),table:table?.id};
}
const canHost=w=>!w.boss||waiters().length>0||!g.groups.some(b=>b.state!=='queue'&&b.state!=='gone');
function schedule(w){
 const tasks=['pay','serve','order','queue'],solo=w.boss&&!waiters().length;
 const jobs=g.groups.filter(b=>{
  if(!tasks.includes(b.state)||b.assigned!=null||b.state==='pay'&&b.route?.length)return false;
  if(b.command!=null)return b.command===w.id;
  const age=g.minute-b.since;
  if(w.boss)return solo||g.minute-(b.arrived??b.since)>=7;
  const owner=b.state==='pay'?g.cashier:b.state==='queue'?g.host:obj(b.table).owner;
  return owner===w.id&&age>=Math.round((100-w.skill)/20);
 });
 jobs.sort((a,b)=>Number(b.command!=null)-Number(a.command!=null)||
  (w.boss?a.patience-b.patience||a.since-b.since:tasks.indexOf(a.state)-tasks.indexOf(b.state)));
 for(const b of jobs){
  const action=b.state;
  if(action==='queue'){
   if(!canHost(w))continue;
   const table=bestTable(b.n);if(!table)continue;
   dispatch(w,b,'guide',door,table);
  }else dispatch(w,b,action,action==='pay'?equip(1).port:action==='serve'?equip(b.drinksOnly?1:0).port:obj(b.table).port);
  return;
 }
 const dirty=tables().find(o=>o.dirty&&(w.boss?solo||g.minute-(o.dirtySince??0)>=2:o.owner===w.id)&&!servers().some(s=>s.task?.table===o.id));
 if(dirty)dispatch(w,null,'tidy',dirty.port,dirty);
 else if((solo||w.id===g.cleaner)&&g.minute>=g.nextClean)dispatch(w,null,'clean',equip(2).port);
}
function move(w){
 w.trail=[w.pos];if(!w.task)schedule(w);
 let task=w.task;
 const step=w.boss?w.pace:1.5+w.move/40;
 const budget=w.boss?step:Math.floor(step)+(Math.random()<step%1?1:0);
 w.motion=task?.action;w.motionGroup=task?.group;w.motionTable=task?.table;
 if(!task){
  if(w.home!=null&&w.pos!==w.home)w.trail.push(...path(w.pos,w.home).slice(0,budget));
  w.pos=w.trail[w.trail.length-1];return;
 }
 w.work++;
 let b=g.groups.find(x=>x.id===task.group);
 w.trail.push(...task.route.splice(0,budget));w.pos=w.trail[w.trail.length-1];
 if(task.action==='seat')b.pos=w.pos;
 if(task.route.length)return;
 // Spend the unused fraction of this minute working at the destination.
 if(['order','deliver','pay','tidy'].includes(task.action)){
  task.remaining=(task.remaining??w.serviceTime??1)-(1-(w.trail.length-1)/budget);
  if(task.remaining>0)return;
 }
 w.task=null;
 if(w.boss&&['seat','order','deliver','pay'].includes(task.action)){
  b.managed=true;b.patience=clamp(b.patience+5);
 }
 switch(task.action){
  case 'guide':dispatch(w,b,'seat',obj(b.table).port);break;
  case 'seat':change(b,'order');break;
  case 'order':
   if(order(b)){
    b.drinksOnly=b.plates.every(p=>p.drink);
    change(b,'ticket');dispatch(w,b,'ticket',equip(b.drinksOnly?1:0).port);
   }
   break;
  case 'ticket':g.orders.push(...b.plates);change(b,'cook');break;
  case 'serve':dispatch(w,b,'deliver',obj(b.table).port);break;
  case 'deliver':
   for(let a of b.plates)g.menu[a.dish].sold++;
   b.served=true;change(b,'eat');b.until=g.minute+Math.round((20+rnd(21))*(1+site.stay/100));
   g.clean=clamp(g.clean-b.n*.65);g.wc=clamp(g.wc-b.n*100/items[2].cleanMax);sound('serve');break;
  case 'pay':leave(b,false);break;
  case 'tidy':obj(task.table).dirty=false;break;
  case 'clean':g.wc=100;g.nextClean=g.minute+60*g.interval;break;
 }
}
function tick(){
 const t=g.minute;
 g.exits=g.exits.filter(a=>(t-a.born)*3<a.route.length+6);
 if(t<g.close*60)spawn();
 street();cook();
 const crowded=g.groups.length>tables().length||Math.min(g.clean,g.wc)<35;
 for(let b of g.groups){
  if(b.state==='eat'&&t>=b.until){change(b,'pay');b.pos=obj(b.table).port;b.route=path(b.pos,equip(1).port)}
  if(b.state==='pay'&&b.route.length){for(let i=0;i<2&&b.route.length;i++)b.pos=b.route.shift();if(!b.route.length)b.arrived=t}
  const rate=({queue:1.5,guide:1.5,order:1.2,pay:2,eat:0,gone:0})[b.state]??.6;
  b.patience-=rate*(crowded?1.2:1);
  if(b.patience<=0)leave(b,true);
 }
 for(let w of servers())move(w);
 g.groups=g.groups.filter(b=>b.state!=='gone');
 g.minute++;
 if(g.minute>=g.close*60&&!g.groups.length&&!g.walkers.some(p=>!p.checked)&&!tables().some(o=>o.dirty))finishDay();
}
function finishDay(){
 const d=g.today,ms=g.monthStats,hours=(g.minute-g.open*60)/60;
 d.weather=g.weather;d.hours=hours;d.holiday=!hours;d.event=dayEvent().name;d.trafficBoost=trafficBoost();
 d.soldCost=d.leftover=d.leftoverCost=d.departureLoss=d.departureCost=0;
 d.sales=enabled().map(m=>{
  const unit=cost(m),leftover=m.left,waste=hours?m.qty-m.sold:0,departureLoss=waste-leftover;
  const soldCost=m.sold*unit,leftoverCost=leftover*unit,departureCost=departureLoss*unit;
  d.soldCost+=soldCost;d.leftover+=leftover;d.leftoverCost+=leftoverCost;
  d.departureLoss+=departureLoss;d.departureCost+=departureCost;
  d.waste+=waste;d.lost+=waste*unit;
  m.livePrice=null;m.paused=false;
  return {id:m.id,name:dishes[m.id].name,sold:m.sold,soldCost,out:m.out,waste,leftover,leftoverCost,departureLoss,departureCost};
 });
 g.yesterday=hours?d.sales:[];
 researchDay();
 for(let w of g.crew){
  if(hours)train(w);
  d.wages+=Math.round(w.wage*hours);
  const load=w.work/(hours*60||1),penalty=load*11*(1-w.grit/120);
  if(hours)w.happy=clamp(w.happy+(w.wage/w.want-1)*40-penalty+3);
  w.low=w.happy<15?w.low+1:0;
  if(w.low>=2)g.notes.push(w.name+' 因連續兩天不滿而辭職了。');
 }
 d.staff=g.crew.map(w=>[w.name,w.happy]);
 g.crew=g.crew.filter(w=>w.low<2);reassign();
 g.money-=d.wages;d.profit=d.revenue-d.food-d.wages;d.rating=avg(d.ratings);
 g.total+=d.customers;
 for(let k of ['customers','groups','angry','revenue','food','wages','profit','waste','lost','walkers'])ms[k]+=d[k];
 for(let k in d.reasons)ms.reasons[k]+=d.reasons[k];
 ms.ratings.push(...d.ratings);ms.rating=avg(ms.ratings);
 g.history.push(d.ratings);if(g.history.length>7)g.history.shift();
 g.reports.push(d);g.clean=80;g.phase='daily';g.walkers=[];g.exits=[];paused=false;
 save(true);
}
function settle(){
 if(g.phase!=='daily'||g.day!==7)return;
 const m=g.monthStats;m.rent=site.rent;m.repair=repair();
 m.profit-=m.rent+m.repair;g.money-=m.rent+m.repair;
 m.target=g.star+1;m.actual=[m.revenue,m.profit,m.customers,g.total,m.rating];
 m.pass=g.star<5&&goals[g.star].every((v,i)=>m.actual[i]>=v);
 if(m.pass){g.star++;sound('star')}
 g.debt=g.money<0?g.debt+1:0;
 g.phase=g.debt>=2?'over':'monthly';save(true);
}
function advanceDay(){
 if(g.phase==='monthly'){
  g.day=1;g.month++;if(g.month>12){g.month=1;g.year++}
  g.previousProfit=g.monthStats.profit;
  g.monthStats=stats();g.reports=[];
 }else if(g.phase==='daily'&&g.day<7)g.day++;else return;
 g.today=stats();g.phase='ready';g.minute=g.open*60;g.notes=[];
 save();
}
function save(auto=false){
 try{
  const json=JSON.stringify(g);
  localStorage.setItem('starlamp.main',json);
  if(auto)localStorage.setItem('starlamp.night',json);
  return true;
 }catch(e){if(typeof toast==='function')toast('無法存檔，請允許瀏覽器使用本機儲存空間。');return false}
}
function loadGame(slot='main'){
 try{
  const a=JSON.parse(localStorage.getItem('starlamp.'+slot));
  if(a?.version===1&&Array.isArray(a.layout)&&Array.isArray(a.crew)&&a.today&&Array.isArray(a.menu)&&
   a.menu.length>=11&&a.menu.length<=dishes.length&&a.menu.every((m,i)=>m.id===i)){
   a.menu=dishes.map(d=>({...menuItem(d),...a.menu[d.id]}));
   a.accents??=[];a.learned??=[];a.research??=null;
   const prev=a.reports?.at(-1);
   a.yesterday??=prev&&!prev.holiday?prev.sales||[]:[];
   for(const w of a.crew)w.xp??=0;
   a.manager={...newManager(a.layout),...a.manager,...proprietor};
   a.exits=a.exits||[];
   a.monthStats.reasons??=reasons();
   if(a.phase==='open'){
    a.appeal.entryBonus??=0;a.appeal.ratingBonus??=0;
    for(let b of a.groups){
     if(b.table!=null)b.seats=chairs(a.layout.find(o=>o.id===b.table)).slice(0,b.n);
     // JSON loses the shared references between the ticket and kitchen queue.
     if(b.state==='cook'||b.state==='serve'||b.served)b.plates=a.orders.filter(p=>p.id===b.id);
     // Legacy orders listed each main immediately before its optional drink.
     let next=0,previous;
     for(const p of b.plates||[]){
      const paired=p.drink&&previous&&!previous.drink;
      p.chair??=paired?previous.chair:Math.min(next,b.n-1);
      next=p.chair+1;previous=p;
     }
     // Older saves set the full timer at ordering, even on untouched dishes.
     if(!a.today.reasons)for(let p of b.plates||[]){
      const initial=recipe(a.menu[p.dish],a.crew.find(w=>w.chef));
      if(p.time===initial.time)delete p.time;
      else p.quality=initial.quality;
     }
    }
    a.today.reasons??=reasons();
   }
   return a;
  }
 }catch(e){}
 return null;
}
