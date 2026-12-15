const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d',{alpha:false});
const buffer=document.createElement('canvas');let c=buffer.getContext('2d');
let sw=0,sh=0,zoom=1,panX=0,panY=0,hits=[],worldScale=1,fx=0;
function setView(z,x,y){
 zoom=clamp(z,.65,2.75);
 const k=viewBox().k;
 // Keep part of the shop in the usable viewport, even in portrait orientation.
 const dx=Math.max(sw*.15,184*k-sw*.25),dy=Math.max(sh*.13,148*k-sh*.18);
 panX=clamp(x,-dx,dx);panY=clamp(y,-dy,dy);
}
const pixel=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))};
const poly=(color,...pts)=>{
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));
 c.closePath();c.fillStyle=color;c.fill();
};
const noise=i=>Math.abs(Math.sin(i*37.478)*685.88)%1;
function dotStar(x,y,col='#ffefa6',r=2){
 pixel(x-r,y,2*r+1,1,col);pixel(x,y-r,1,r*2+1,col);pixel(x,y,1,1,'#fffbe0');
}
function tree(x,y,s=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(s,s);
 pixel(-2,-28,4,28,'#48343a');pixel(-1,-23,1,21,'#93603f');
 for(let i=0;i<35;i++){
  const dx=Math.floor(noise(i)*24-12),dy=Math.floor(noise(i+19)*22-11);
  const color=['#183c3d','#245045','#387052','#689156','#92a75b'][clamp(Math.floor((-dy-dx/2+10)/5),0,4)];
  pixel(dx-3,dy-29,7,7,color);pixel(dx-5,dy-27,11,4,color);
  if(i%3===0)pixel(dx-2,dy-30,3,2,'#a8b85e');
 }c.restore();
}
function lamp(x,y){
 pixel(x-3,y-3,7,4,'#352d38');pixel(x-1,y-34,3,32,'#352d38');pixel(x,y-30,1,24,'#a5724b');
 pixel(x-4,y-43,9,12,'#3e3541');pixel(x-5,y-43,11,2,'#302e38');pixel(x-2,y-45,5,3,'#302e38');
 pixel(x-3,y-41,7,8,'#ffac57');pixel(x-2,y-40,5,6,'#fff7b7');
 const gl=c.createRadialGradient(x,y-37,1,x,y-37,18);
 gl.addColorStop(0,'#ffdc7777');gl.addColorStop(1,'#ffba4500');pixel(x-18,y-55,36,36,gl);
}
function pot(x,y,flowers=false){
 pixel(x-4,y-5,8,6,'#763e33');pixel(x-3,y-5,5,5,'#df7645');pixel(x-5,y-7,10,3,'#f09654');
 for(let i=0;i<8;i++){
  const dx=noise(i)*11-6,dy=noise(i+2)*7;
  pixel(x+dx,y-9-dy,4,4,i%2?'#275844':'#518748');
  pixel(x+dx,y-10-dy,3,2,flowers?(i%2?'#f75851':'#ffe577'):'#99b752');
 }
}
// Each illustration uses the same small integer-pixel drawing primitives as the street.
function illustrate(id,draw){
 const saved=c;c=document.getElementById(id).getContext('2d');
 try{draw()}finally{c=saved}
}
function drawAtlas(){
 illustrate('atlas',()=>{
  const land=[[76,76,50,31],[122,52,43,23],[51,55,25,22],[100,102,23,43],[143,80,17,13],[179,139,20,17],[192,150,25,17],[158,119,6,9],
   [279,64,58,30],[331,94,33,24],[286,97,20,30],[316,73,44,17],[297,155,28,17],[253,112,8,9],[220,40,9,8],[65,148,15,9]];
  const img=c.createImageData(400,200);
  const colors=['#3a6eb4','#4d84c9','#669cdc','#94cfec','#edebb2','#4a9659','#75b24c','#a1c94c','#d1d467','#edc65a','#d99b4c','#b4763b','#955633','#f5deac'];
  const palette=colors.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
  for(let y=0;y<200;y++)for(let x=0;x<400;x++){
   const u=x+4*Math.sin(y*.23)+1.4*Math.cos(x*.37+y*.51),v=y+3*Math.sin(x*.19)+2*Math.cos(x*.35+y*.4);
   let a=-10;
   for(const [cx,cy,w,h] of land)a=Math.max(a,1-((u-cx)/w)**2-((v-cy)/h)**2);
   const n=noise(x+y*400)-.5;
   a+=.085*Math.sin(x*.52+y*.22)+.07*Math.cos(y*.71-x*.42)+n*.12;
   const idx=a<0?(a>-.09?3:a>-.28?2:a>-.8?1:0):a<.075?4:clamp(Math.floor(5+a*(5+2*Math.sin(u*.095+v*.14)+1.7*Math.sin(u*.22-v*.115))),5,13);
   const off=(y*400+x)*4;
   for(let i=0;i<3;i++)img.data[off+i]=palette[idx][i]+n*28+(idx<4&&(!(x%40)||!(y%40))?46:0);
   img.data[off+3]=255;
  }
  c.putImageData(img,0,0);
  for(const [x,y] of [[176,72],[35,121],[233,153],[368,40],[139,176]]){
   for(let i=0;i<90;i++)pixel(x+noise(i)*35,y-noise(i+8)*11*Math.sin(noise(i)*Math.PI),6,3,'#ffffff26');
  }
  districts.forEach(([,x,y],i)=>{
   pixel(x-3,y-3,7,7,'#412f36');pixel(x-2,y-2,5,5,'#fff9e6');pixel(x-1,y-1,3,3,'#bd2822');
   if(i!==region)return;
   pixel(x-1,y-26,3,26,'#44252a');pixel(x,y-25,1,24,'#ffd36b');
   poly('#81151b',[x+1,y-26],[x+24,y-26],[x+18,y-18],[x+24,y-11],[x+1,y-11]);
   pixel(x+1,y-25,17,12,'#dd3024');dotStar(x+9,y-19,'#fff197',4);
  });
 });
}
function drawStreet(){
 illustrate('street',()=>{
  const i=locationIndex;
  pixel(0,0,360,108,'#91c7e8');
  for(let j=0;j<20;j++){
   const y=5+noise(i+j)*35;
   pixel(j*19,y,18,58,'#6b839f');
   for(let k=0;k<9;k++)pixel(j*19+3+k%3*5,y+4+Math.floor(k/3)*6,3,4,'#bad3dc');
  }
  pixel(0,71,360,23,'#b5afa2');pixel(0,94,360,14,'#555362');
  for(let j=0;j<13;j++)pixel(j*30,100,16,2,'#f7edc6');
  for(let j=0;j<5;j++){
   const x=j*75-5,y=15+Math.round(noise(i+j+34)*19),paint=['#ac4034','#38726a','#a46734','#364977','#9a435d'][(i+j)%5];
   pixel(x,y,74,80-y,'#553938');pixel(x+2,y+2,70,77-y,'#d9a575');pixel(x,y-2,74,4,paint);
   for(let k=0;k<4;k++){pixel(x+6+k*16,y+6,12,13,'#674139');pixel(x+7+k*16,y+7,10,11,'#93b2bf')}
   pixel(x+5,56,64,24,paint);
   for(let k=0;k<6;k++)pixel(x+8+k*10,61,9,k===2?17:13,'#ffdf98');
   for(let k=0;k<12;k++)pixel(x+k*6,52,6,9,k%2?paint:'#fff9cd');
   pot(x+7,83,true);
  }
  pixel(146,33,71,20,'#46282a');pixel(148,35,67,16,'#175249');
  c.font='bold 13px sans-serif';c.fillStyle='#fff5c5';c.textAlign='center';c.fillText(locations[i].name,181,48);
  for(let x of [22,311])tree(x,88,1.6);
  lamp(103,90);lamp(263,90);
  for(let j=0;j<5;j++)sprite(42+j*57+noise(i+j)*26,91-j%2*4,(i+j)%5,1);
 });
}
function drawPortrait(w,id='portrait'){
 illustrate(id,()=>{
  pixel(0,0,48,52,w.boss?'#26395f':w.chef?'#426492':'#327263');
  for(let i=0;i<48;i+=4)for(let j=0;j<52;j+=4)pixel(i+j%8/2,j,1,1,'#ffffff44');
  c.save();c.imageSmoothingEnabled=false;c.translate(24,w.chef?92:85);c.scale(3,3);
  sprite(0,0,w.id,0,w.boss?3:w.chef?2:1);c.restore();
  // Fine facial details stay aligned with the enlarged sprite's eyes.
  const dy=w.chef?7:0,look=costume(w.id,w.id,w.boss?3:w.chef?2:1);
  if(look[8]!==1)for(const x of [24,36]){
   pixel(x-1,25+dy,4,6,'#fff3d9');pixel(x,25+dy,3,6,ink);
   pixel(x,26+dy,2,2,'#fff');pixel(x-1,23+dy,4,1,locks[look[1]]);
  }
  pixel(31,31+dy,2,2,'#983c364f');pixel(22,32+dy,5,2,'#ff847f8c');
  pixel(27,37+dy,6,2,'#7f363d');pixel(29,39+dy,3,1,'#ef8773');
  if(w.boss)badge(6,7);
  else dotStar(5,7);
  dotStar(42,39);
 });
}
const guestId=(b,i=0)=>(b.id??0)*7+i;
function drawGuests(b){
 illustrate('guests',()=>{for(let i=0;i<b.n;i++)sprite(72+(i-(b.n-1)/2)*21,32,b.kind,0,0,'SE','',guestId(b,i))});
}
function drawPlate(d){
 illustrate('plate',()=>{
  function oval(x,y,w,h,col){
   for(let j=-h;j<=h;j++){let dx=Math.round(w*Math.sqrt(1-j*j/h/h));pixel(x-dx,y+j,2*dx+1,1,col)}
  }
  oval(29,26,24,15,'#b9b5b1');oval(27,23,24,15,'#686b7c');oval(27,22,23,14,'#f9fafb');oval(27,22,19,11,'#c9d3e0');oval(27,23,17,10,'#faf2e0');
  if(d.drink){
   const drink=['#673326','#a34b18','#f79718'][d.id===12?2:d.id-8];
   oval(38,22,6,7,'#858493');oval(38,22,4,4,'#eee');oval(27,29,10,4,'#9e9aa1');
   pixel(16,12,22,16,'#c3d5e8');pixel(18,12,13,16,'#f8fbff');oval(27,12,11,5,'#a7a6a6');oval(27,12,9,4,drink);pixel(22,11,6,1,'#ffeac7');return;
  }
  for(let i=0;i<17;i++)oval(34+noise(i)*7,15+noise(i+11)*12,3,2,['#6d9927','#b1c639','#df4224'][i%3]);
  const col=['#9c4825','#ffbf32','#c44422','#df862b','#793320','#cc7721'][d.cat];
  oval(23,24,13,8,'#833923');oval(23,22,13,8,col);
  for(let i=0;i<23;i++)pixel(14+noise(i+2)*17,17+noise(i)*10,3,1,i%2?'#ffc56e':'#9d351c');
  if(d.cat===1||d.cat===2)for(let i=0;i<16;i++)pixel(15+i,21+Math.sin(i)*2,2,2,d.cat===1?'#df431e':'#ffbe52');
 });
}
const iso=(x,y,z=0)=>[(x-y)*14,(x+y)*7-z];
function block(x,y,w,h,z,a,b,d,base=0){
 const v=(u,l,k=z)=>iso(x+u,y+l,base+k);
 poly(b,v(0,h),v(w,h),v(w,h,0),v(0,h,0));
 poly(d,v(w,0),v(w,h),v(w,h,0),v(w,0,0));
 poly(a,v(0,0),v(w,0),v(w,h),v(0,h));
}
// A small wardrobe keyed by identity, shared by street, dining room and portraits.
const coats=['#dd514d','#457bc0','#efa63b','#995baf','#66964b','#26988f','#e57194','#495579','#eb8244'];
const locks=['#382b3a','#743f34','#af5831','#d9a34b','#514259','#97867e','#803448','#263446'];
const complexions=['#ffd2a1','#e9a370','#b87250','#8e513c'];
const trousers=['#345379','#523449','#544b61','#31716a','#a94757','#837059'];
const footwear=['#372636','#993f37','#ebe2cf','#27304e'];
const ink='#271f30',spriteFrames=new Map();
function costume(kind,id,role){
 let h=Math.imul(id+571,0x9e3779b1)^Math.imul(kind+23,0x45d9f3b);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 h=Math.imul(h^(h>>>15),0x846ca68b);
 h=(h^(h>>>16))>>>0;
 const pick=n=>{const i=h%n;h=Math.floor(h/n);return i};
 if(role===3)return [2,7,0,0,0,2,3,1,0];
 const look=[pick(8),pick(8),pick(4),pick(9),pick(3),pick(6),pick(4),pick(3),pick(role?2:7)];
 if(role&&look[2]===3&&[1,2].includes(look[1]))look[1]=7;
 return look;
}
function badge(x,y){
 for(const [i,w] of [1,1,4,3,2,2,3].entries()){
  pixel(x-w,y-3+i,2*w+1,1,'#78371a');
  pixel(x-w+1,y-3+i,2*w-1,1,i<4?'#fff277':'#ffad20');
 }
 pixel(x,y-2,1,4,'#fffeda');pixel(x-2,y,5,1,'#fffeda');pixel(x-1,y+2,3,2,'#794423');
}
function sprite(x,y,kind,frame=0,role=0,dir='SE',job='',id=kind){
 const look=costume(kind,id,role),key=[...look,role,dir,job,frame].join('.');
 let tile=spriteFrames.get(key);
 if(!tile){
  tile=document.createElement('canvas');tile.width=42;tile.height=44;
  const prev=c;c=tile.getContext('2d');
  try{
   c.save();c.translate(21,39);if(dir[1]==='W')c.scale(-1,1);
   figure(look,role,dir[0]==='N',job,frame);
   c.restore();
   // Expand the opaque silhouette by a single pixel in four directions.
   const mask=document.createElement('canvas');mask.width=42;mask.height=44;
   const m=mask.getContext('2d');m.drawImage(tile,0,0);
   m.globalCompositeOperation='source-in';m.fillStyle=ink;m.fillRect(0,0,42,44);
   c.globalCompositeOperation='destination-over';
   for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]])c.drawImage(mask,u,v);
  }finally{c=prev}
  if(spriteFrames.size>=1024)spriteFrames.delete(spriteFrames.keys().next().value);
  spriteFrames.set(key,tile);
 }
 x=Math.round(x);y=Math.round(y);
 if(job!=='sit'&&job!=='eat'){
  pixel(x-6,y-1,12,2,'#39243966');
  if(role===3){
   for(const [i,w] of [5,8,10,11,10,8,5].entries()){
    for(const s of [-1,1])pixel(x+s*w-1,y+i-3,3,1,'#ffe266');
   }
   dotStar(x-9,y+2,'#fff6b2',1);
  }
 }
 c.drawImage(tile,x-21,y-39);
 if(role===3)badge(x,y-33);
}
function figure(look,role,back,job,f){
 const [style,hairId,tone,top,skirt,bottom,shoe,build,extra]=look;
 const boss=role===3,chef=role===2,sit=job==='sit'||job==='eat',angry=job==='angry';
 const hair=locks[hairId],skin=complexions[tone],shirt=boss?'#263250':chef?'#fff1d9':role?'#177364':coats[top];
 const pants=role?'#33334a':trousers[bottom],boots=role?'#382c39':footwear[shoe],w=3+build;
 const swing=[0,1,0,-1][f],lift=f%2,hem=sit?-6:-8,white='#fff6df',shade='#26172f55',light='#fff1bc60';
 // Legs attach at the hip, with the knees projecting toward the table.
 for(const side of [1,-1]){
  const u=side*2-1,v=side*(back?-1:1);
  if(sit){
   const knee=u+5,level=hem+(back?-1:1)+v;
   pixel(u,level,7,3,pants);pixel(knee,level,3,6,pants);
   pixel(knee,level+5,4,2,boots);pixel(u,level+2,5,1,shade);
   pixel(knee+1,level+4,2,1,light);
  }else{
   const dx=side*swing*2,dy=angry?(side*swing>0?-3:0):side*swing===1?-1:0;
   pixel(u,-8,3,4,pants);pixel(u+dx,-5+dy,3,4,skirt===1&&!role?skin:pants);
   pixel(u+dx,-2+dy,4,2,boots);pixel(u+dx,-1+dy,4,1,ink);
   pixel(u+dx+2,-2+dy,1,1,light);
  }
 }
 c.save();c.translate(0,hem+8-(sit?0:lift));
 pixel(-w,-14,2*w,7,shirt);pixel(-w+1,-16,2*w-2,3,shirt);
 pixel(-w,-13,2,6,shade);pixel(w-2,-14,1,6,light);
 pixel(-w,-8,2*w,2,pants);
 if(!role&&skirt===1){pixel(-w-1,-8,2*w+2,4,pants);pixel(-w,-5,2*w,1,light)}
 if(role){
  if(!back){
   pixel(-1,-16,5,3,white);pixel(0,-14,3,2,white);
   if(!boss){pixel(-w+1,-11,w*2-1,5,white);pixel(-w+2,-8,w*2-3,1,'#c79a73')}
   const bow=boss?'#ffbe24':'#c3383a';
   pixel(-1,-15,2,3,bow);pixel(2,-15,2,3,bow);pixel(1,-14,1,1,white);
   if(boss){pixel(-2,-12,3,2,'#f5c05b');pixel(-2,-12,2,1,white);pixel(1,-10,1,1,'#ffc134')}
  }else{
   pixel(-w,-10,w*2,1,boss?'#bc8948':white);pixel(-1,-10,2,2,white);
   pixel(-2,-15,5,1,boss?'#f4b638':white);
  }
 }else if(extra===4){
  pixel(-w,-15,2*w,2,'#ffd34e');pixel(-w+1,-13,2,5,'#d94a33');
 }else if(top%3===0)pixel(-w,-11,2*w,2,'#fff0cd');
 const arms=role?white:shirt;
 const working=['deliver','order','ticket','pay','tidy','clean','eat'].includes(job);
 if(job!=='seat'&&job!=='guide'){
  pixel(w,-14,2,5,arms);
  if(job!=='deliver')pixel(w+swing,-9,2,2,skin);
 }
 pixel(-w-1,-14,3,working?4:5,arms);pixel(-w-1,-13,1,working?3:4,shade);
 if(!working)pixel(-w-1-swing,-10,3,3,skin);
 if(extra===3){
  pixel(-w-2,-13,4,7,'#714636');pixel(-w-1,-12,2,3,'#d1814a');
  if(back){pixel(-w,-14,7,7,'#ab5441');pixel(-w+1,-13,5,3,'#e49253');pixel(-w+3,-11,1,2,white)}
 }
 // Hairline, ear and cheek follow the gaze. The back has a shaded nape.
 pixel(-5,-24,10,7,hair);pixel(-4,-25,8,2,hair);pixel(-3,-26,6,1,hair);
 pixel(-4,-19,8,3,hair);
 if(!back){
  pixel(-2,-22,7,6,skin);pixel(-1,-18,5,3,skin);
  pixel(-4,-20,2,3,skin);pixel(-2,-20,1,3,shade);
  pixel(0,-20,1,2,ink);pixel(4,-20,1,2,ink);
  pixel(1,-16,2,1,'#934437');pixel(-1,-18,2,1,'#ea786677');pixel(1,-20,1,2,'#fff5de');
  if(extra===1){
   pixel(-3,-21,9,1,ink);
   for(const x of [-1,3]){pixel(x,-20,3,2,'#56818c');pixel(x,-20,1,1,white);pixel(x,-18,3,1,ink)}
  }
 }else{
  pixel(-4,-20,8,4,shade);pixel(4,-20,2,3,skin);pixel(-4,-19,1,2,light);
 }
 if(style===0){pixel(-5,-22,3,7,hair);pixel(-4,-16,2,2,hair)}
 if(style===1){pixel(-4,-27,2,3,hair);pixel(0,-27,3,3,hair);pixel(4,-25,2,3,hair)}
 if(style===2){pixel(-2,-25,7,4,hair);pixel(4,-24,2,2,hair);pixel(-2,-22,2,2,hair)}
 if(style===3){pixel(-6,-27,5,5,hair);pixel(-5,-23,4,1,'#e45959')}
 if(style===4){pixel(-7,-23,4,8,hair);pixel(-8,-20,3,6,hair);pixel(-7,-22,3,2,'#49b8b4')}
 if(style===5){for(let i=0;i<4;i++)pixel(-6+i*3,-24-i%2,3,4,hair);pixel(-6,-20,3,4,hair)}
 if(style===6){pixel(-5,-23,3,9,hair);pixel(-6,-20,2,8,hair);if(back)pixel(-4,-18,7,5,hair)}
 if(style===7){pixel(-6,-24,9,3,hair);pixel(-2,-22,3,2,hair);pixel(-6,-21,3,3,hair)}
 pixel(-4,-24,4,1,light);pixel(-3,-25,2,1,light);
 if(extra===2||role===1){
  const cap=role?'#1a6356':coats[(top+3)%coats.length];
  pixel(-5,-25,10,3,cap);pixel(-3,-26,7,1,cap);pixel(-5,-23,10,1,white);
  pixel(1,-22,6,1,cap);pixel(-3,-25,3,1,light);
 }else if(chef){
  pixel(-5,-27,10,5,white);pixel(-6,-28,12,3,white);pixel(-4,-29,8,2,white);
  pixel(-5,-24,10,1,'#d5bba4');pixel(-4,-27,1,2,'#dfccbd');
 }
 // The front hand, tools and food move independently of the walking cycle.
 if(job==='deliver'){
  const y=-10-lift;
  pixel(-w,y,8,2,arms);pixel(w,y,5,2,arms);pixel(1,y,3,2,skin);pixel(8,y,3,2,skin);
  pixel(1,y-1,14,1,'#8b4c34');pixel(2,y-3,12,2,white);pixel(5,y-5,7,2,'#cd4a29');
  pixel(6,y-6,5,2,'#ffb137');pixel(11,y-5,2,2,'#7caa32');
 }else if(job==='order'||job==='ticket'){
  pixel(3,-14,6,7,'#90503c');pixel(4,-13,4,5,white);pixel(4,-12,3,1,'#7d7181');
  pixel(-2,-11,6,2,arms);pixel(2,-12+swing,3,2,skin);pixel(4,-14+swing,1,4,'#294d81');
 }else if(job==='pay'){
  pixel(-2,-12,6,3,arms);pixel(3,-12,3,2,skin);pixel(5,-14-lift,6,4,'#6ac18e');pixel(7,-13-lift,2,2,white);
  pixel(8,-10+swing,2,2,'#ffd132');
 }else if(job==='tidy'||job==='clean'){
  pixel(-2,-11,8+swing*2,3,arms);pixel(5+swing*2,-10,3,2,skin);pixel(4+3*swing,-8,8,2,'#7ee6ed');
 }else if(job==='eat'){
  const u=lift?5:9,v=lift?-14:-10;
  pixel(-w,-12,w+4,3,shirt);pixel(-w,-10,w+3,1,shade);
  pixel(1,-12,3,3,skin);pixel(2,v+1,u,2,skin);
  pixel(u,v-3,1,5,'#4d5063');pixel(u-1,v-3,3,2,'#d8dfe7');pixel(u,v-4,2,2,'#ed913b');
 }else if(job==='seat'||job==='guide'){
  pixel(w-1,-14,5,2,arms);pixel(w+4,-15-lift,2,3,skin);
 }
 if(angry){
  pixel(5,-31,5,7,'#d62826');pixel(7,-30,1,3,white);pixel(7,-26,1,1,white);
 }
 c.restore();
}
function drawChair(s,party,t){
 const {x,y,dir,chair}=s,near=dir[0]==='N',across=dir==='NW'||dir==='SE';
 const a=x-.36,b=y-.36,side=near?.59:0;
 const back=()=>{
  const u=a+(across?side:0),v=b+(across?0:side);
  for(const offset of [0,.61])block(u+(across?0:offset),v+(across?offset:0),.11,.11,8,'#f7bf73','#733025','#511f24',5);
  block(u,v,across?.13:.72,across?.72:.13,4,'#ffbf69','#96382c','#74262a',9);
  const [cx,cy]=iso(u+(across?.06:.36),v+(across?.36:.06),11);
  pixel(cx-1,cy,3,1,'#ec9a53');
 };
 for(const dx of [0,.58])for(const dy of [0,.58])block(a+dx,b+dy,.12,.12,5,'#a96837','#67252a','#481f28');
 block(a,b,.72,.72,2,'#e27143','#87282c','#612529',4);
 if(!near)back();
 const seat=party?.seats?.[chair];
 if(seat){
  const [u,v]=iso(seat.x,seat.y),eating=party.state==='eat';
  sprite(u,v,party.kind,eating?(Math.floor(t/280)+chair)%4:0,0,seat.dir,eating?'eat':'sit',guestId(party,chair));
  hits.push({x:u,y:v-13,guest:party,r:11});
 }
 if(near)back();
}
function tableLayers(draw,o,t,guides){
 const {x,y,w,h}=o,mid=x+y+(w+h)/2;
 const party=g.groups.find(b=>b.id===o.busy&&!guides.has(b.id)&&!['guide','pay'].includes(b.state));
 const seats=chairs(o);
 for(const s of seats)draw.push([s.x+s.y,()=>drawChair(s,party,t)]);
 draw.push([mid,()=>{
  const across=w===4,n=seats.length/2;
  const slab=(pad,height,top,left,right,z)=>{
   const inset=1+pad,long=n-2*pad,wide=2-2*pad;
   block(x+(across?inset:pad),y+(across?pad:inset),across?wide:long,across?long:wide,height,top,left,right,z);
  };
  for(const dx of [.15,w-.28])for(const dy of [.15,h-.28]){
   block(x+dx+(across?(dx<1?1:-1):0),y+dy+(across?0:dy<1?1:-1),.13,.13,9,'#bc7940','#84432f','#562531');
  }
  slab(.01,3,'#e1a45f','#ab613c','#823f31',7);
  const cloth=hasAccent('cloth');
  slab(.055,1,cloth?'#89c5c2':'#fff6de',cloth?'#427c80':'#e1c3a6',cloth?'#31626b':'#ac7970',10);
  if(cloth)for(let i=0;i<n*2;i++)for(let j=0;j<4;j++){
   if((i+j)%2)continue;
   block(x+(across?1.06+j*.5:.06+i*.5),y+(across?.06+i*.5:1.06+j*.5),.38,.38,0,'#d5eee0','','',11);
  }
  for(const s of seats){
   const shift=s.dir[0]==='N'?-1:1;
   const [u,v]=iso(s.x+(across?shift:0),s.y+(across?0:shift),11);
   const plates=party?.state==='eat'?party.plates.filter(p=>p.chair===s.chair):[];
   const dish=plates.find(p=>!p.drink);
   pixel(u-4,v-1,9,4,'#987564');pixel(u-3,v-2,7,5,'#9caabb');
   pixel(u-3,v-1,7,3,'#fff');pixel(u-2,v-2,5,1,'#fff');
   pixel(u-6,v-2,1,4,'#676379');pixel(u-7,v-2,3,1,'#9094ae');
   if(dish){
    pixel(u-2,v-2,5,3,['#a84d27','#f39723','#c53620','#bb632b','#7d3932','#bb692a'][dishes[dish.dish].cat]);
    pixel(u-1,v-3,3,1,'#ffbf42');pixel(u+2,v-2,2,2,'#60973a');
   }else if(o.dirty)pixel(u-2,v,4,1,'#b69766');
   if(plates.some(p=>p.drink)){
    pixel(u+4,v-5,3,5,'#5596af');pixel(u+4,v-5,3,1,'#fff');pixel(u+5,v-4,2,3,'#ab542d');
   }
  }
  const [X,Y]=iso(x+w/2,y+h/2);
  hits.push({x:X,y:Y-7,table:o,guest:party,r:17});
 }]);
}
function furniture(o,t){
 const {x,y,w,h,type}=o,[X,Y]=iso(x+w/2,y+h/2);
 const edge='#6f392b',oak='#b86e3d',gold='#e69c57',cream='#fff0c4';
 if(type===0){
  block(x,y,w,h,7,'#56606b','#505565','#373847');
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)block(x+i+.04,y+j+.04,.91,.91,1,(i+j)%2?'#bbc0c7':'#959ba4','#888888','#777777',7);
  for(let i=0;i<5;i++){
   const a=x+(w>h?i+.2:.2),b=y+(w>h?.2:i+.2);
   block(a,b,.9,.9,5,'#e0dcca','#789386','#506a60',8);
   const [u,v]=iso(a+.45,b+.45,14);
   pixel(u-5,v-2,10,5,'#344745');pixel(u-3,v-3,6,4,i%2?'#cb6440':'#ebc27e');
   if(g.orders.length)pixel(u+Math.sin(t/180+i)*2,v-8-(t/160+i)%5,2,4,'#fff8d7aa');
  }
  for(let j=0;j<3;j++){
   const u=x+(w>h?j+1:w-1),v=y+(w>h?h-1:j+1);
   block(u,v,.95,.95,6,'#ead8ac','#864833','#4d4335',8);
   const [a,b]=iso(u+.5,v+.5,14);
   pixel(a-6,b-2,11,4,'#b87a48');pixel(a-4,b-3,5,3,j===1?'#7caf4d':'#e95938');
   pixel(a+3,b-3,2,3,'#fff1cf');
  }
  chefs().forEach((person,i)=>sprite(...iso(x+w/2+(w>h?i*1.6:0),y+h/2+(w>h?0:i*1.6),8),person.id,0,2));
  block(x+w-1,y+h-1,1,1,4,'#d6c7a4','#946343','#6e4933',8);
  
 }else if(type===1){
  block(x,y,w,h,12,gold,oak,edge);block(x+.4,y+.2,.6,.55,6,'#e3dbc2','#5a655d','#384845',12);
  block(x,y,w,h,1,'#fcca88','#642e27','#551d27',12);
  block(x+.4,y+.2,.72,.62,7,'#fcf4e3','#c6b9b2','#77676a',13);
  pixel(X-6,Y-21,12,7,'#283139');pixel(X-5,Y-20,10,4,'#85e492');
  for(let j=0;j<3;j++)pixel(X-4+j*3,Y-19,1,2,'#1a4942');
 }else if(type===2){
  block(x,y,w,h,27,'#d3dacc','#638d89','#416866');block(x-.05,y-.05,w+.1,h+.1,3,'#92b5ab','#446861','#334445',27);
  block(x+.45,y+h,1,.04,22,'#d49962','#844a32',edge);
  block(x+w,y+.35,.07,1.15,7,'#f4d18d','#52645c','#b1ddd1',14);
  block(x+.22,y+.22,w-.44,h-.44,1,'#bedad5','#6e8985','#355757',30);
  block(x+.46,y+.41,.65,.68,3,'#e1ebe5','#75837d','#62746d',31);
  const [u,v]=iso(x+.95,y+h,14);
  pixel(u-4,v-5,9,10,cream);pixel(u-2,v-4,5,4,'#38746b');pixel(u-1,v,3,3,'#38746b');
 }else if(type>=6)pot(X,Y,type===7);

}
function bubble(b,x,y){
 let color=b.patience>75?'#408aec':b.patience>50?'#3d9954':b.patience>25?'#f3ba32':'#d93a31';
 const text=b.state==='queue'||b.state==='guide'?String(b.n):b.state==='pay'?'$':b.state==='order'?'點餐':b.state==='serve'?'上菜':'…';
 y-=33;
 pixel(x-13,y-9,26,18,'#452b2d');pixel(x-12,y-8,24,16,color);pixel(x-10,y-6,20,12,'#fff8df');
 poly(color,[x-4,y+7],[x+4,y+7],[x,y+12]);
 c.textAlign='center';c.fillStyle='#472c2c';c.font='bold '+Math.max(10,Math.ceil(13/worldScale))+'px sans-serif';if(b.state==='order'||b.state==='serve'){
  pixel(x-8,y+3,16,2,'#563531');pixel(x-6,y-1,12,4,'#bb5331');pixel(x-4,y-3,8,2,'#d88939');pixel(x-1,y-5,2,2,'#75442b');
  pixel(x-4,y-1,2,2,'#ffde7f');
 }else c.fillText(text,x,y+4);
 hits.push({x,y,b,r:18});
}
function wall(x,y,side,paint){
 const w=side?.12:1,h=side?1:.12;
 block(x,y,w,h,34,'#f8c580',paint,paint);
 block(x,y,w,h,10,'#a3643c','#844631','#773d30');
 block(x,y,w,h,3,'#f7c67a','#713e31','#673526',33);
 if((x+y)%3!==1){
  block(x+.1,y+.1,w*.82,h*.82,17,'#6b402c','#80442d','#6b422b',13);
  block(x+.16,y+.16,w*.7,h*.7,14,'#ffd48b','#ffda89','#ffcd72',15);
  block(x+.18,y+.18,w*.68,h*.68,1,'#b1613b','#b1613b','#b1613b',20);
 }
}
// A static city layer is redrawn only for camera or lighting changes.
const skyline=document.createElement('canvas');
let cityKey='',originX=0,originY=0;
function viewBox(){
 const build=page==='layout',mobile=sw<=760;
 const top=build?(mobile?40:144):sh<=510?108:mobile?198:180;
 const bottom=build&&mobile?($('aside')?.offsetHeight||302)+6:54;
 const width=sw-(build&&!mobile?305:0),height=Math.max(128,sh-top-bottom);
 const scale=Math.max(.46,Math.min(width/(build?385:434),height/(build?240:286)));
 return {x:width/2,y:top+height/2,k:scale*zoom};
}
function gridPoint(x,y){
 const a=(x/worldScale-originX)/28,b=(y/worldScale-originY)/14;
 return [Math.floor(b+a),Math.floor(b-a)];
}
function glowAt(x,y,r,color){
 const light=c.createRadialGradient(x,y,1,x,y,r);
 light.addColorStop(0,color);light.addColorStop(1,'#ffc96200');pixel(x-r,y-r,2*r,2*r,light);
}
function tower(x,y,w,h,z,id,night){
 const paint=['#a56650','#756681','#426579','#a19075','#435276'][Math.abs(id)%5];
 block(x,y,w,h,z,'#807f8c',paint,'#48445a');
 block(x-.12,y-.12,w+.24,h+.24,4,'#aba497','#443747','#342d42',z);
 block(x+.4,y+.4,w-.8,h-.8,1,'#71707b','#554b5a','#333147',z+4);
 block(x+1,y+1,1.4,1,7,'#d2c4ae','#a89a88','#636074',z+5);
 for(let j=0;j<2;j++){
  // Window bays follow the two receding axes of the building.
  c.save();c.translate(...iso(x+w,y+h));c.transform(j?1:-1,.5,0,1,0,0);
  const width=(j?h:w)*14;
  for(let r=30;r<z-10;r+=18){
   pixel(-width,-r-14,width,2,'#282837');
   for(let u=-width+3;u<-6;u+=11){
    const n=noise(r*17+u+id*41),lit=night?n>.33:n>.92;
    pixel(u-1,-r-11,10,13,'#242638');
    pixel(u,-r-10,8,10,lit?n>.72?'#ffcd73':'#fff1b2':night?'#1f2b46':n>.55?'#344c66':'#273752');
    pixel(u,-r-10,1,10,'#ffffff44');pixel(u+1,-r-9,6,1,'#ffffff55');
    pixel(u,-r-4,8,1,'#14162966');pixel(u-1,-r+2,10,1,'#fff2cf6b');
   }
  }
  pixel(-width,-29,width,29,'#3d3342');
  for(let u=-width+2;u<-9;u+=13){
   pixel(u,-24,11,22,night?'#ffd988':'#7995a0');pixel(u+2,-22,2,17,'#fff9ce99');
   pixel(u,-18,11,2,'#493844');
  }
  const trim=['#b42a3a','#175e74','#cd572b'][Math.abs(id)%3];
  for(let u=-width;u<0;u+=6){
   pixel(u,-32,6,10,Math.floor(u/6)%2?trim:'#fff3c2');
   pixel(u,-23,6,2,'#562d3199');
  }
  pixel(-2,-z,2,z,'#24172977');c.restore();
 }
 const [a,b]=iso(x+w-(y===-11?1:0),y+h-(x===-11?1:0),42),col=['#f65169','#36e9e3','#ffae4d'][Math.abs(id)%3];
 pixel(a-10,b-42,20,48,'#322338');pixel(a-8,b-40,16,44,col);pixel(a-7,b-39,14,42,'#331f38');
 if(night)glowAt(a,b-21,34,col+'79');
 c.font='bold 13px sans-serif';c.textAlign='center';c.fillStyle=night?'#ffffdb':col;
 [...['花茶','書店','旅宿','星座','咖啡'][Math.abs(id)%5]].forEach((ch,k)=>c.fillText(ch,a,b-25+k*14));
 dotStar(a,b-5,col);
}
function cityLayer(w,h,ox,oy,night){
 const key=[w,h,ox,oy,night].join(',');
 if(cityKey===key){c.drawImage(skyline,0,0);return}
 cityKey=key;skyline.width=w;skyline.height=h;
 pixel(0,0,w,h,'#72717a');
 c.save();c.translate(ox,oy);
 const half=Math.ceil((w+h)/20)+18;
 // Draw paving in the same projection as the placement grid.
 const ground=(x,y,a,b,col)=>poly(col,iso(x,y),iso(x+a,y),iso(x+a,y+b),iso(x,y+b));
 for(let x=-half;x<half;x+=2)for(let y=-half;y<half;y+=2){
  const u=(x-y)*14+ox,v=(x+y)*7+oy;
  if(u< -32||v< -32||u>w+32||v>h)continue;
  ground(x,y,1.98,1.98,'#d2cbc1');ground(x+.1,y+.1,1.83,1.83,['#969599','#a5a3a4','#aaa6a4','#9c9ba1'][Math.floor(noise(x*75+y)*4)]);
  pixel(u,v+13,3,1,'#ffffff38');pixel(u+3,v+9,1,1,'#40374366');
 }
 for(const side of [false,true]){
  const l=side?18:14;
  const road=(x,y,a,b,col)=>side?ground(y,x,b,a,col):ground(x,y,a,b,col);
  road(-half,l-.3,2*half,7.6,'#e8d8b2');road(-half,l,2*half,7,'#474653');
  for(let i=-half;i<half;i+=3){
   if(i>=(side?12:16)&&i<=(side?22:26))continue;
   road(i,l+3.38,1.6,.16,'#e7c97c');
   road(i,l+.28,2.95,.12,'#e8ded0');road(i,l+6.6,2.95,.12,'#e8ded0');
  }
 }
 ground(18,14,7,7,'#474653');
 for(let i=0;i<10;i++){
  ground(15,14.25+i*.67,2,.36,'#ede5d1');
  ground(18.15+i*.67,11.4,.36,1.9,'#ede5d1');
 }
 for(let i=-6;i<=7;i++){
  tower(i*6,-11,6,6,118+Math.floor(noise(i+41)*115),i+7,night);
  tower(-11,i*6,6,6,119+Math.floor(noise(31-i)*130),i+4,night);
 }
 for(let i=-7;i<32;i+=4){
  if(i<13||i>21)lamp(...iso(17.4,i+1))
  if(i<16||i>25){tree(...iso(i,22.5),1.2);lamp(...iso(i,23.7))}
 }
 for(let i=-4;i<=9;i++){
  if(i*6<15||i*6>23)tower(i*6,26,6,5,54+Math.floor(noise(i+61)*36),i+1,night);
  if(i*6<10||i*6>19)tower(29,i*6,6,5,58+Math.floor(noise(i+32)*42),i+3,night);
 }
 for(let i=-4;i<19;i+=3){
  if(i<15){tree(...iso(i,-3),1.04);pot(...iso(i+.75,-3),true)}
  if(i<12){tree(...iso(-3,i),1.1);pot(...iso(-3,i+1),true)}
 }
 for(const [x,y,paint] of [[2,15,'#bb333a'],[21.8,4,'#3171a2'],[10,18.6,'#dc9734'],[27,15,'#37776c']]){
  const vert=x>20&&x<25;
  block(x,y,vert?1.45:3,vert?3:1.45,7,paint,paint,'#3a2f39');
  block(x+.35,y+.35,vert?.95:2.05,vert?2.05:.95,6,paint,'#202d42','#223144',7);
  for(let m of [.55,2.4]){
   const [a,b]=iso(x+(vert?1.45:m),y+(vert?m:1.45));
   pixel(a-3,b-4,7,7,'#241d2c');pixel(a-1,b-2,3,3,'#99959c');
  }
 }
 for(let i=0;i<8;i++)pot(...iso(.4+i*1.8,13.6),i%2===0);
 // The foreground block closes the junction in portrait view.
 tower(25.8,22,9,9,72,5,night);
 c.restore();
 if(night)pixel(0,0,w,h,'#0d12491a');
 skyline.getContext('2d').drawImage(buffer,0,0);
}
function world(t){
 const view=viewBox(),k=view.k;
 worldScale=k;const w=Math.ceil(sw/k),h=Math.ceil(sh/k);
 if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h}
 const ox=originX=Math.round((view.x+panX)/k-28),oy=originY=Math.round((view.y+panY)/k-72);
 hits=[];cityLayer(w,h,ox,oy,g.minute>=1080);c.save();c.translate(ox,oy);
 block(0,0,W,H,7,'#ab7742','#9e5638','#723b2d',-7);
 const [facade,gate,wallColor,floor]=decor().map(f=>f[4]);
 for(let i=0;i<W;i++)for(let j=0;j<H;j++){
  block(i,j,1,1,0,(i+j)%2?floor:['#f1c687','#f0cc92','#db9a6c'][g.finish[3]],'','');
  if(i>2&&i<12&&j<9){
   block(i,j,1,1,0,(i+j)%2?'#b7253a':'#af1c31','','');
   if(i===3||i===11)block(i+.18,j,.06,1,0,'#ffbd62','','');
   pixel(...iso(i+.5,j+.5),2,1,'#ffbd6255');
  }
  if(page==='layout'){
   const tile=at(i,j),busy=g.layout.some(o=>cells(o).includes(tile));
   block(i+.04,j+.04,.92,.92,0,tile===door?'#159252':busy?'#19265077':'#e3f4ff99','','');
   const [a,b]=iso(i,j);
   poly('#1b2d5488',[a,b],[a+14,b+7],[a+14,b+8],[a,b+1]);
   poly('#1b2d5488',[a,b],[a-14,b+7],[a-14,b+8],[a,b+1]);
  }
 }
 for(let i=0;i<W;i++)wall(i,0,false,wallColor);
 for(let j=0;j<H;j++)wall(0,j,true,wallColor);
 for(let i=0;i<14;i++)if(i!==7){
  block(i,9.95,1,.14,7,facade,facade,'#7b3d29');block(i,9.95,1,.14,2,'#efb56e','#843f2c','#82462e',7);
 }
 for(let i of [2,6,10,13]){
  const [a,b]=iso(i,.2,29);pixel(a,b-10,1,13,'#513638');pixel(a-4,b,9,4,'#bc5931');pixel(a-2,b+4,5,3,'#fff9bc');
 }
 if(hasAccent('fern'))for(let j of [2,5,8]){
  const [x,y]=iso(.15,j,27);
  pot(x,y);
  for(let i=-4;i<=4;i+=2)pixel(x+i,y-6,2,10+(i+4)%5,i%4?'#4c984d':'#94cb58');
 }
 if(hasAccent('light'))for(let i of [4,8,12]){
  const [x,y]=iso(i,.2,28);
  pixel(x-4,y-7,9,14,'#903f27');pixel(x-5,y-5,11,10,'#ffae47');
  pixel(x-3,y-5,7,10,'#fff2a1');dotStar(x,y,'#fffaf2',3);
 }
 const draw=[];
 function facing(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  return Math.abs(dx)>=Math.abs(dy)?dx<0?'NW':'SE':dy<0?'NE':'SW';
 }
 function person(p,i,role,frame,dir,offset=0,job='',id=i){
  const [x,y]=p;
  draw.push([x+y+1,()=>{const [a,b]=iso(x+.5,y+.5);sprite(a+offset,b,i,frame,role,dir,job,id)}]);
 }
 const progress=clamp(elapsed/duration(g.minute),0,1),walk=Math.floor(t/105)%4;
 const guides=new Map();
 if(page!=='layout')for(const [i,wtr] of servers().entries()){
  const route=g.phase==='open'&&wtr.trail?.length?wtr.trail:[wtr.boss?equip(1)?.port??door:wtr.home??door];
  const r=progress*(route.length-1),j=Math.max(0,Math.min(Math.floor(r),route.length-2));
  const start=xy(route[j]),end=xy(route[j+1]??route[j]),pos=start.map((v,l)=>v+(end[l]-v)*(r-j));
  const job=g.phase==='open'?wtr.motion||wtr.task?.action||'':'',moving=route.length>1;
  let dir=moving?facing(start,end):'SE';
  const party=g.groups.find(b=>b.id===(wtr.motionGroup??wtr.task?.group));
  const target=job==='pay'?equip(1):obj(party?.table??wtr.motionTable??wtr.task?.table);
  if(!moving&&target)dir=facing(pos,[target.x+(target.w-1)/2,target.y+(target.h-1)/2]);
  if(job==='seat'&&party&&moving&&progress<.94)guides.set(party.id,{pos,dir});
  person(pos,wtr.id,wtr.boss?3:1,moving||job?walk:0,dir,wtr.boss?0:i*6-4,job);
 }
 else for(const w of waiters())if(w.home!=null){
  const [x,y]=xy(w.home);sprite(...iso(x+.5,y+.5),w.id,0,1);
 }
 for(const o of g.layout){
  if(items[o.type].seats)tableLayers(draw,o,t,guides);
  else draw.push([o.x+o.y+(o.w+o.h)/2,()=>furniture(o,t)]);
 }
 for(const a of g.exits){
  const j=(g.minute-a.born-1+progress)*3;
  const coords=n=>n<a.route.length?xy(a.route[Math.max(0,n)]):[7+(n-a.route.length)*.8,10+Math.min(2,n-a.route.length)];
  const curr=coords(Math.floor(j)),next=coords(Math.floor(j)+1);
  person(curr.map((v,i)=>v+(next[i]-v)*(j%1)),a.kind,0,walk,facing(curr,next),0,a.angry?'angry':'',guestId(a));
 }
 const labels=[];
 for(const b of g.groups){
  if(b.state==='queue')continue;
  if(guides.has(b.id)||['guide','pay'].includes(b.state)){
   const lead=guides.get(b.id),pos=lead?.pos??xy(b.pos),dir=lead?.dir??(b.route?.length?facing(pos,xy(b.route[0])):'NE');
   const [a,d]=iso(pos[0]+.5,pos[1]+.5),offset=dir[1]==='E'?-15:15;
   person(pos,b.kind,0,lead||b.route?.length?walk:0,dir,offset,'',guestId(b));if(!lead||b.state==='guide')labels.push([b,a+offset,d-15]);
   hits.push({x:a+offset,y:d-11,guest:b,r:12});
  }else if(b.state!=='eat'){
   const o=obj(b.table),[u,v]=iso(o.x+o.w/2,o.y+o.h/2);labels.push([b,u,v-15]);
  }
 }
 draw.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 if(page==='layout'){
  for(const o of g.layout)if(o.port!=null){
   const [x,y]=xy(o.port),[u,v]=iso(x+.5,y+.5);pixel(u-3,v-3,7,7,'#653714');pixel(u-2,v-2,5,5,'#ffef37');
  }
  if(precise){
   const it=items[tool],a=it?(rotate?it.h:it.w):1,b=it?(rotate?it.w:it.h):1;
   block(cursorX,cursorY,a,b,1,'#04d9fa97','#e9fffd','#e9fffd');
   dotStar(...iso(cursorX+.5,cursorY+.5),'#ffff99',6);
  }
 }
 if(page!=='layout')for(let i of [1.5,3.2,6.9,8])block(i,10,.17,.2,i<4?25:10,gate,gate,gate);
 const [sx,sy]=iso(2.35,10.1,29);
 c.font='bold '+Math.max(10,Math.ceil(13/k))+'px sans-serif';c.textAlign='center';
 const sign=[...g.name].length>5?[...g.name].slice(0,4).join('')+'…':g.name;
 const len=Math.max(50,c.measureText(sign).width+10);
 if(page!=='layout'){
 pixel(sx-len/2-1,sy-8,len+2,18,'#5c332e');pixel(sx-len/2,sy-7,len,16,'#f1b76a');pixel(sx-len/2+1,sy-6,len-2,14,gate);
 c.fillStyle='#fff5ce';c.fillText(sign,sx,sy+5);
 }
 for(let i of [0,11]){
  for(let j=0;j<6;j++){
   const color=j%2?'#fff0b9':facade;
   block(i+j*.5,10,.5,.54,3,color,color,'#873d30',10);
  }
 }
 for(let i of [1,5,10,13])pot(...iso(i,10.5),true);
 if(hasAccent('board')){
  const [x,y]=iso(8.9,10.55);
  for(const i of [-7,5])pixel(x+i,y-8,3,9,'#663522');
  pixel(x-8,y-23,17,20,'#ae6235');pixel(x-6,y-21,13,16,'#184939');
  dotStar(x,y-18,'#ffdf69');for(let i=0;i<3;i++)pixel(x-4,y-14+i*3,9-i,1,'#fff6ce');
 }
 if(hasAccent('flags'))for(let i of [4,11]){
  const [x,y]=iso(i,10.35);
  pixel(x,y-38,2,39,'#80412e');pixel(x,y-38,14,2,'#efb664');
  pixel(x+3,y-36,10,24,'#1a6e68');pixel(x+3,y-15,10,2,'#efb664');
  dotStar(x+8,y-26,'#ffdd83',3);
 }
 for(let i of [-3,3,12,18])lamp(...iso(i,13.4));
 for(let p of g.walkers){
  const a=(g.minute-p.born+clamp(elapsed/duration(g.minute),0,1))/12;
  const [x,y]=iso(p.dir?15-15*a:a*15,11.75+p.lane*1.5);
  sprite(x,y,p.kind,(walk+p.id)%4,0,p.dir?'NW':'SE','',guestId(p));
  if(!p.checked&&!p.greet&&g.phase==='open'){
   pixel(x-1,y-32,3,2,'#ffd95b');pixel(x,y-30,1,1,'#ffd95b');
  }
  if(p.greet){dotStar(x,y-32,'#fff56c',4);if(performance.now()-p.wave<900)dotStar(x+7,y-33, '#ffe96b',3)}
  if(!p.checked)hits.push({x,y:y-11,p,r:15});
 }
 queue().forEach((b,i)=>{
  const [x,y]=iso(7.5-i*1.35,10.95+i*.44);
  for(let j=b.n-1;j>=0;j--)sprite(x-j*11,y+j*3,b.kind,0,0,'NE','',guestId(b,j));
  labels.push([b,x-10,y+23]);
 });

 for(let j=0;j<3;j+=2)tree(...iso(16.3,2+j*4),1);
 c.restore();
 if(g.minute>=1080){
  pixel(0,0,w,h,'#25224446');
  for(let [x,y] of [[3,13.4],[12,13.4],[2,1],[6,1],[10,1],[13,1],[7.5,10]]){
   const [a,b]=iso(x,y,27),u=a+ox,v=b+oy;
   const glow=c.createRadialGradient(u,v,0,u,v,38);
   glow.addColorStop(0,'#ffed9f80');glow.addColorStop(1,'#ffb43100');pixel(u-38,v-38,76,76,glow);
  }
 }
 if(g.weather==='陰')pixel(0,0,w,h,'#36365320');
 if(g.weather==='雨'){
  pixel(0,0,w,h,'#30466e45');
  for(let i=0;i<145;i++){
   let x=(noise(i)*w+w-t*.035%w)%w,y=(noise(i+40)*h+t*.21)%h;
   pixel(x,y,1,4,'#e0f4ffaf');pixel(x-1,y+4,1,4,'#e0f4ffaa');
  }
 }
 c.save();c.translate(ox,oy);
 const boxes=[[sx,sy+33,len/2]];
 for(let [b,x,y] of labels){
  let tx=x,ty=y;
  for(let i=0;i<8&&boxes.some(([a,d,r])=>Math.abs(a-tx)<r+14&&Math.abs(d-ty)<21);i++){
   ty+=b.state==='queue'?22:-22;
  }
  if(ty!==y)pixel(x,Math.min(y,ty)-33,1,Math.abs(ty-y),'#fff3c5');
  boxes.push([tx,ty,14]);bubble(b,tx,ty);
 }c.restore();
 hits.forEach(a=>{a.x=(a.x+ox)*k;a.y=(a.y+oy)*k;a.r=Math.max(20,a.r*k)});
 ctx.drawImage(buffer,0,0,w*k,h*k);
}
function paint(t){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 if(w!==sw||h!==sh){sw=w;sh=h;setView(zoom,panX,panY);canvas.width=w;canvas.height=h;ctx.imageSmoothingEnabled=false}
 if(!['title','name','site','decor'].includes(g.phase))world(t);
}
