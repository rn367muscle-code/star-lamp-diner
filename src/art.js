const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d',{alpha:false});
const buffer=document.createElement('canvas'),c=buffer.getContext('2d');
let sw=0,sh=0,zoom=1,panX=0,panY=0,hits=[],worldScale=1,fx=0;
function setView(z,x,y){
 zoom=clamp(z,.65,2.75);
 const k=Math.min(sw/376,sh/322)*zoom;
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
function titleArt(t){
 const scale=sh/370,w=Math.ceil(sw/scale),h=370;
 if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h}
 const sky=c.createLinearGradient(0,0,0,240);
 ['#202e49','#42446a','#a66576','#f59b72','#ffd48c'].forEach((s,i)=>sky.addColorStop(i/4,s));
 pixel(0,0,w,h,sky);
 for(let i=0;i<110;i++){
  const x=noise(i+66)*w,y=noise(i+32)*160;
  pixel(x,y,1,1,'#fff3cd');if(i%9===0&&Math.sin(t/500+i)>.1)dotStar(x,y);
 }
 for(let i=0;i<14;i++){
  const x=(noise(i+22)*(w+90)+t*.002)%(w+90)-50,y=92+noise(i+1)*88;
  for(let j=0;j<7;j++)pixel(x+j*6,y-Math.floor(noise(i+j)*5),13,3+j%3,'#ffbc8b61');
 }
 for(let x=0;x<w+25;x+=18){
  const y=136+Math.floor(noise(x+75)*67);
  pixel(x,y,19,130,'#61465b');pixel(x+2,y-3,12,3,'#61465b');
  for(let k=0;k<12;k++)if(noise(x*k+12)>.3)pixel(x+3+k%3*5,y+4+Math.floor(k/3)*8,2,4,'#ee9763');
 }
 pixel(0,236,w,134,'#4a3943');
 for(let i=0;i<550;i++)pixel(noise(i+1)*w,237+Math.floor(noise(i+5)*28)*5,3+noise(i+2)*12,2,i%3?'#60434a':'#915951');
 c.save();c.translate(Math.floor(w/2),0);
 for(let side of [-1,1]){
  for(let i=0;i<w/170;i++){
   const x=side*(128+i*85);
   pixel(x-43,170,83,68,'#403546');pixel(x-43,165,82,6,'#3a2f3e');
   for(let j=0;j<5;j++)pixel(x-37+j*15,183,9,17,'#b86948');
   tree(x+side*5,240,1.8);lamp(x-side*13,246);
  }
  tree(side*91,230,2.1);
 }
 // Three-quarter corner shop
 const dark='#392c36',wood='#763731',light='#ffe9ac';
 poly('#312c38',[-104,244],[-64,218],[92,220],[112,240],[67,259],[-67,254]);
 poly('#783837',[-85,164],[-55,144],[-55,245],[-85,229]);
 pixel(-56,155,132,90,dark);pixel(-53,158,126,84,'#bf5640');
 for(let i=0;i<14;i++)for(let j=0;j<11;j++)pixel(-53+j*11+i%2*4,160+6*i,9,4,(i+j)%3?'#ce6746':'#db7750');
 pixel(44,116,17,35,wood);pixel(47,118,11,25,'#c05b45');pixel(42,114,21,5,dark);pixel(43,114,19,2,'#f19c63');
 for(let i=0;i<4;i++)pixel(49+Math.sin(t*.001+i)*4,105-i*7,6+i*2,4,'#f5d6ac55');
 poly(dark,[-94,164],[-64,124],[54,124],[85,167],[-55,168],[-85,161]);
 poly('#234647',[-89,160],[-62,127],[-46,130],[-56,165]);
 for(let j=0;j<9;j++){
  let x=-61+j,y=126+j*4;
  pixel(x,y,116+j*2,5,'#183736');
  for(let k=0;k<14;k++)pixel(x+k*(8+j*.14),y,8+j*.16,3,(k+j)%3?'#2c5a51':'#427363');
 }
 pixel(-58,163,139,6,dark);pixel(-56,163,135,2,'#f09a59');
 for(let x of [-49,-16,38]){
  const isDoor=x===-16,y=isDoor?180:186,ww=isDoor?49:30;
  pixel(x-2,y-2,ww+4,246-y,dark);pixel(x,y,ww,242-y,isDoor?'#326358':'#904536');
  pixel(x+2,y+2,ww-4,38,'#ffc25c');pixel(x+4,y+4,ww-8,29,light);
  pixel(x+2,y+12,ww-4,2,wood);pixel(x+ww/2-1,y,2,40,wood);
  if(!isDoor){
   pixel(x+3,y+28,ww-6,9,'#ed9344');pixel(x+2,y+36,ww-4,2,dark);
   pixel(x+6,y+13,1,6,wood);pixel(x+4,y+18,5,3,'#e5763a');
   pixel(x+14,y+27,10,2,wood);pixel(x+18,y+29,2,6,wood);
   pixel(x-2,y+39,ww+4,3,light);pot(x+9,239,true);
  }else{
   pixel(x+22,y,4,61,'#285149');pixel(x+18,y+34,2,6,'#ffba54');pixel(x+29,y+34,2,6,'#ffba54');
   for(let a of [4,28])pixel(x+a,223,17,14,'#193f3a');
   pixel(x-5,241,58,4,'#d48657');pixel(x-8,245,64,4,'#ebb775');
  }
 }
 for(let i=0;i<15;i++){
  const x=-59+i*9;
  poly(i%2?'#fff0b9':'#ed6a46',[x+4,168],[x+13,168],[x+9,184],[x,184]);
  pixel(x,184,9,4,i%2?'#e5b77f':'#b54336');pixel(x+1,188,7,2,i%2?'#e5b77f':'#b54336');
 }
 // Enamel star crest
 for(let [r,col] of [[20,dark],[18,'#eca556'],[16,'#204842']]){
  for(let i=-r;i<=r;i++){let a=Math.round(Math.sqrt(r*r-i*i));pixel(9-a,151+i,2*a+1,1,col)}
 }
 poly('#ffd776',...[...Array(10)].map((_,i)=>[9+Math.sin(i*Math.PI/5)*(i%2?5:12),151-Math.cos(i*Math.PI/5)*(i%2?5:12)]));
 for(let side of [-1,1]){
  for(let j=0;j<5;j++)dotStar(9+side*(25+j*8),154-j%2*2,'#ffdb74',1);
 }
 for(let i=0;i<3;i++){pixel(-82+i*8,177+i*3,7,32,'#3f3139');pixel(-81+i*8,180+i*3,5,24,'#ffd07a')}
 tree(-72,242,1.32);lamp(-87,250);lamp(82,251);pot(-52,248);pot(61,247,true);pot(71,244);
 pixel(38,226,17,24,wood);pixel(40,228,13,19,'#1e433e');dotStar(46,233);pixel(43,239,7,1,light);pixel(42,242,9,1,light);
 for(let i=0;i<36;i++)pixel(noise(i+1)*180-93,251+noise(i+36)*22,3+noise(i+5)*7,1,'#e8965577');
 c.restore();
 const shade=c.createLinearGradient(0,251,0,370);shade.addColorStop(0,'#171f2c00');shade.addColorStop(.62,'#172731db');shade.addColorStop(1,'#14262e');
 pixel(0,251,w,120,shade);ctx.drawImage(buffer,0,0,sw,sh);
}
const iso=(x,y,z=0)=>[(x-y)*14,(x+y)*7-z];
function block(x,y,w,h,z,a,b,d,base=0){
 const v=(u,l,k=z)=>iso(x+u,y+l,base+k);
 poly(b,v(0,h),v(w,h),v(w,h,0),v(0,h,0));
 poly(d,v(w,0),v(w,h),v(w,h,0),v(w,0,0));
 poly(a,v(0,0),v(w,0),v(w,h),v(0,h));
}
function sprite(x,y,kind,step=0,role=0){
 c.save();c.translate(Math.round(x),Math.round(y));
 const ink='#382836',skin=['#f8bd83','#ffcf99','#df9461'][kind%3];
 const hair=role===2?'#fcf3dc':['#4c3032','#362738','#894c32','#a95b35','#b7a397'][kind%5];
 const shirt=role===1?'#287565':role===2?'#fff5dd':['#ce5443','#55749b','#e39143','#9b5d89','#688645'][kind%5];
 pixel(-5,-1,11,2,'#4c34386b');pixel(-4,-6,3,6-step,ink);pixel(1,-6,3,6+step,ink);
 pixel(-5,-12,10,8,ink);pixel(-4,-12,8,7,shirt);
 pixel(-5,-11,2,4,shirt);pixel(4,-10,2,4,shirt);pixel(-5,-7,2,2,skin);pixel(4,-7,2,2,skin);
 if(role){pixel(-2,-10,5,5,'#fff4d0');pixel(-1,-12,3,2,'#bf3930')}
 pixel(-5,-21,10,9,ink);pixel(-6,-20,12,6,ink);pixel(-4,-19,9,7,skin);
 pixel(-5,-21,10,4,hair);pixel(-5,-20,3,6,hair);pixel(-6,-19,2,4,hair);pixel(0,-16,1,2,ink);pixel(4,-16,1,2,ink);
 pixel(0,-13,2,1,'#d47558');
 if(role===1){pixel(-5,-22,10,2,'#eee1b9');pixel(-5,-20,11,1,'#c94331')}
 if(role===2){pixel(-6,-24,12,5,'#fffceb');pixel(-4,-26,8,3,'#fffceb')}
 c.restore();
}
function furniture(o,t){
 const {x,y,w,h,type}=o,[X,Y]=iso(x+w/2,y+h/2);
 const edge='#6f392b',oak='#b86e3d',gold='#e69c57',cream='#fff0c4';
 if(type===0){
  block(x,y,w,h,7,'#bac6b3','#4f6760','#374a47');
  block(x+.12,y+.12,w-.24,h-.24,1,'#64847a','#9ab8a9','#395a50',7);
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
  sprite(X,Y-7,1,0,2);
  block(x+w-1,y+h-1,1,1,4,'#d6c7a4','#946343','#6e4933',8);
  
 }else if(type===1){
  block(x,y,w,h,12,gold,oak,edge);block(x+.4,y+.2,.6,.55,6,'#e3dbc2','#5a655d','#384845',12);
  pixel(X-4,Y-16,9,5,'#324943');pixel(X-3,Y-15,7,2,'#82cb85');
 }else if(type===2){
  block(x,y,w,h,27,'#d3dacc','#638d89','#416866');block(x-.05,y-.05,w+.1,h+.1,3,'#92b5ab','#446861','#334445',27);
  block(x+.45,y+h,1,.04,22,'#d49962','#844a32',edge);
  block(x+w,y+.35,.07,1.15,7,'#f4d18d','#52645c','#b1ddd1',14);
  const [u,v]=iso(x+.95,y+h,14);
  pixel(u-4,v-5,9,10,cream);pixel(u-2,v-4,5,4,'#38746b');pixel(u-1,v,3,3,'#38746b');
 }else if(type>=6)pot(X,Y,type===7);
 else{
  const rot=w===4,n=items[type].seats/2,party=g.groups.find(b=>b.table===o.id&&!['guide','pay'].includes(b.state));
  const front=[];
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
   const a=x+.15+(rot?j*3:i),b=y+.15+(rot?i:j*3);
   const chair=()=>{
   block(a,b,.7,.7,5,gold,oak,edge);
   block(a+(rot?j*.55:0),b+(rot?0:j*.55),rot?.15:.7,rot?.7:.15,8,oak,edge,'#803f2f',5);
   if(party&&i*2+j<party.n)sprite(...iso(a+.4,b+.4,4),party.kind);
   };if(j)front.push(chair);else chair();
  }
  block(x+(rot?.9:.05),y+(rot?.05:.9),rot?2.2:n-.1,rot?n-.1:2.2,8,'#f6d598','#b97447','#a85438');
  const cloth=hasAccent('cloth');
  block(x+(rot?1:.1),y+(rot?.1:1),rot?2:n-.2,rot?n-.2:2,1,cloth?'#89c5c2':'#fff0c9',cloth?'#427c80':'#d79364',cloth?'#31626b':'#b4784f',8);
  if(cloth)for(let i=0;i<n*2;i++)for(let j=0;j<4;j++){
   if((i+j)%2)continue;
   block(x+(rot?1+j*.5:.1+i*.5),y+(rot?.1+i*.5:1+j*.5),.4,.4,0,'#d5eee0','','',9);
  }
  for(let i=0;i<n;i++){
   const [u,v]=iso(x+(rot?2:i+.5),y+(rot?i+.5:2),10);
   pixel(u-5,v-1,10,4,'#ce8660');pixel(u-4,v-2,8,4,'#fffbee');
   if(party?.state==='eat'||o.dirty)pixel(u-3,v-1,6,2,o.dirty?'#ad926c':'#c95c29');
   pixel(u+5,v-4,2,4,'#579286');
  }
  front.forEach(fn=>fn());
  hits.push({x:X,y:Y-7,table:o,r:17});
 }
}
function bubble(b,x,y){
 let color=b.patience>75?'#408aec':b.patience>50?'#3d9954':b.patience>25?'#f3ba32':'#d93a31';
 const text=b.state==='queue'||b.state==='guide'?b.n+'人':b.state==='pay'?'$':b.state==='order'?'點餐':b.state==='serve'?'上菜':'•••';
 y-=33;
 pixel(x-13,y-9,26,18,'#452b2d');pixel(x-12,y-8,24,16,color);pixel(x-10,y-6,20,12,'#fff8df');
 poly(color,[x-4,y+7],[x+4,y+7],[x,y+12]);
 c.textAlign='center';c.fillStyle='#472c2c';c.font='bold 10px sans-serif';if(b.state==='order'||b.state==='serve'){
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
function world(t){
 const k=Math.min(sw/376,sh/322)*zoom;
 worldScale=k;const w=Math.ceil(sw/k),h=Math.ceil(sh/k);
 if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h}
 const ox=Math.round(w/2-16+panX/k),oy=Math.round(h/2-86+panY/k);
 hits=[];pixel(0,0,w,h,'#597853');c.save();c.translate(ox,oy);
 const half=Math.ceil((w+h)/26)+10;
 for(let i=0;i<700;i++){
  let x=noise(i+9)*w-ox,y=noise(i+202)*h-oy;
  pixel(x,y,2+noise(i)*4,2,i%3?'#668855':'#456744');
  if(i%19===0)pixel(x+1,y-1,2,2,'#ffd96c');
 }
 for(let i=-half;i<=half;i++){
  for(let j=0;j<4;j++)block(i,10+j,1,1,1,(i+j)%2?'#d8ad86':'#edc59e','#855740','#996744');
  block(i,14,1,5,2,'#615762','#4b4647','#595057',-3);
  block(i,19,1,2,2,'#d0a481','#96765a','#8a6143',-1);
  if(i%4===0)block(i,16,.97,.21,0,'#eecc8b','','');
  block(i,13.6,1,.4,3,'#ffe3b3','#99705a','#83675a');
 }
 for(let i=-half;i<=half;i+=3){
  if(i>-5&&i<20){
   const x=i,y=-10,z=30+noise(i)*34;
   block(x,y,3,4,z,'#8d725c','#9c654e','#744f44');
   block(x-.1,y-.1,3.2,4.2,4,'#42615d','#294745','#2b3c40',z);
   for(let j=0;j<3;j++)block(x+.3+j,y+4,.5,.1,8,'#ffd687','#ffc070','#975336',z-15);
  }
  if(i<9)tree(...iso(-3,i),1.4);
 }
 for(let i=-half;i<=half;i+=2){
  for(let j of [-4,-1.7])if(noise(i+j)>.19)tree(...iso(i,j+noise(i)),1+noise(i)*.72);
  if(i<9&&noise(i)>.5)tree(...iso(-1.2,i),1.1);
 }
 for(let i=0;i<10;i+=2)tree(...iso(17,i),1.3);
 block(0,0,W,H,7,'#ab7742','#9e5638','#723b2d',-7);
 const [facade,gate,wallColor,floor]=decor().map(f=>f[4]);
 for(let i=0;i<W;i++)for(let j=0;j<H;j++){
  block(i,j,1,1,0,(i+j)%2?floor:['#f1c687','#f0cc92','#db9a6c'][g.finish[3]],'','');
  if((i+j)%3===0)pixel(...iso(i+.5,j+.5),4,1,'#ad632d33');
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
 for(let o of g.layout)draw.push([o.x+o.y+(o.w+o.h)/2,()=>furniture(o,t)]);
 function person(p,i,role,step=0,offset=0,job=''){
  const [x,y]=p;draw.push([x+y+.8,()=>{const [a,b]=iso(x+.5,y+.5);sprite(a+offset,b,i,step,role);
   if(job==='deliver'){
    pixel(a+offset+3,b-9,12,2,'#683729');pixel(a+offset+4,b-11,10,2,'#fffcd4');pixel(a+offset+6,b-13,6,2,'#e6632d');
   }else if(job==='ticket')pixel(a+offset+4,b-11,5,6,'#fff4cb');
   else if(job==='angry'){pixel(a,b-28,2,4,'#ff4021');pixel(a,b-23,2,1,'#ff4021')}
  }]);
 }
 for(let [i,wtr] of waiters().entries()){
  const route=wtr.trail?.length?wtr.trail:[wtr.home??door],r=clamp(elapsed/duration(g.minute),0,1)*(route.length-1);
  const start=xy(route[Math.floor(r)]),end=xy(route[Math.ceil(r)]);
  person(start.map((v,l)=>v+(end[l]-v)*(r%1)),i,1,route.length>1?Math.round(Math.sin(t/75)):0,i*5-3,wtr.task?.action);
 }
 for(let a of g.exits){
  let j=(g.minute-a.born-1+clamp(elapsed/duration(g.minute),0,1))*3;
  const coords=n=>n<a.route.length?xy(a.route[Math.max(0,n)]):[7+(n-a.route.length)*.8,10+Math.min(2,n-a.route.length)];
  const curr=coords(Math.floor(j)),next=coords(Math.ceil(j));
  person(curr.map((v,i)=>v+(next[i]-v)*(j%1)),a.kind,0,Math.round(Math.sin(t/70)),0,a.angry?'angry':'');
 }
 const labels=[];
 for(let b of g.groups){
  if(b.state==='queue')continue;
  if(['guide','pay'].includes(b.state)){
   const [x,y]=xy(b.pos);person([x,y],b.kind,0,0,-6);labels.push([b,...iso(x+.5,y+.5)]);
  }else if(b.state!=='eat'){
   let o=obj(b.table);labels.push([b,...iso(o.x+o.w/2,o.y+o.h/2)]);
  }
 }
 draw.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 for(let i of [6.9,8])block(i,10,.17,.2,25,gate,gate,gate);
 let [sx,sy]=iso(7.5,10.1,29);
 c.font='bold 10px sans-serif';c.textAlign='center';
 let len=Math.max(50,c.measureText(g.name).width+14);
 pixel(sx-len/2-1,sy-8,len+2,18,'#5c332e');pixel(sx-len/2,sy-7,len,16,'#f1b76a');pixel(sx-len/2+1,sy-6,len-2,14,gate);
 c.fillStyle='#fff5ce';c.fillText(g.name,sx,sy+5);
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
 if(hasAccent('flags'))for(let i of [2,11]){
  const [x,y]=iso(i,10.35);
  pixel(x,y-38,2,39,'#80412e');pixel(x,y-38,14,2,'#efb664');
  pixel(x+3,y-36,10,24,'#1a6e68');pixel(x+3,y-15,10,2,'#efb664');
  dotStar(x+8,y-26,'#ffdd83',3);
 }
 for(let i of [-3,3,12,18])lamp(...iso(i,13.4));
 for(let p of g.walkers){
  const a=(g.minute-p.born+clamp(elapsed/duration(g.minute),0,1))/12;
  const [x,y]=iso(p.dir?15-15*a:a*15,11.75+p.lane*1.5);
  sprite(x,y,p.kind,Math.round(Math.sin(t/90+p.id)));
  if(!p.checked&&!p.greet&&g.phase==='open'){
   pixel(x-1,y-27,3,2,'#ffd95b');pixel(x,y-25,1,1,'#ffd95b');
  }
  if(p.greet){dotStar(x,y-27,'#fff56c',4);if(performance.now()-p.wave<900)dotStar(x+7,y-33, '#ffe96b',3)}
  if(!p.checked)hits.push({x,y:y-11,p,r:15});
 }
 queue().forEach((b,i)=>{
  const [x,y]=iso(7.5+i*1.1,10.9+i*.43);sprite(x,y,b.kind);labels.push([b,x-12+i*19,y+24]);
 });
 for(let i=-half;i<half;i+=3)tree(...iso(i,21),1.1+noise(i)*.6);
 c.restore();
 if(g.minute>=1080){
  pixel(0,0,w,h,'#25224455');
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
 hits.forEach(a=>{a.x=(a.x+ox)*k;a.y=(a.y+oy)*k;a.r=Math.max(19,a.r*k)});
 ctx.drawImage(buffer,0,0,w*k,h*k);
}
function paint(t){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 if(w!==sw||h!==sh){sw=w;sh=h;setView(zoom,panX,panY);canvas.width=w;canvas.height=h;ctx.imageSmoothingEnabled=false}
 if(['title','name','site','decor'].includes(g.phase))titleArt(t);
 else world(t);
}
