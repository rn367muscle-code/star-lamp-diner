let audioCtx, nextNote=0, beat=0;
function wake(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 try{
  if(!audioCtx)audioCtx=new Audio();
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 }catch(e){}
}
function tone(hz,delay,length,vol=.045,wave='sine'){
 if(!g.sound||!audioCtx||audioCtx.state!=='running')return;
 const start=audioCtx.currentTime+delay,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
 osc.type=wave;osc.frequency.value=hz;osc.connect(gain);gain.connect(audioCtx.destination);
 gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(vol,start+.012);
 gain.gain.exponentialRampToValueAtTime(.0001,start+length);osc.start(start);osc.stop(start+length+.02);
}
function sound(id){
 const notes={tap:[523],enter:[988,1319],pay:[1319,1760,2093],serve:[660,880],angry:[196,147,98],star:[523,659,784,988,880,1047,1319,1568]}[id];
 notes.forEach((f,i)=>tone(f,i*(id==='star'?.13:.09),id==='tap'?.075:.36,id==='tap'?.024:.053,id==='angry'?'triangle':'sine'));
}
function music(){
 if(!audioCtx||!g.music||!g.sound||g.phase!=='open'||paused||audioCtx.currentTime<nextNote)return;
 const night=g.minute>=1080;
 const line=night?[392,0,494,440,330,294,0,247,262,330,392,370,294,0,247,294]:[523,659,784,659,587,0,494,587,659,784,880,1047,784,659,0,587];
 const i=beat++%16;
 if(line[i])tone(line[i],0,night?.78:.38,.026,'triangle');
 if(i%4===0)tone((night?[98,82,87,73]:[131,147,110,98])[i/4],0,1,.036);
 nextNote=audioCtx.currentTime+(night?.53:.29);
}
