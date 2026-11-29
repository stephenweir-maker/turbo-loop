const SIM=require('../sim.js');const T=SIM.T;const tr=SIM.buildCourse();const F=tr.feat;
const k=SIM.createKart(tr);const bot=SIM.createBot();const ev={};let drift=0,grass=0,log=[];
const seen=new Set();
for(let f=0;f<60*200&&k.lap<3;f++){const i=SIM.botInput(bot,k,tr);SIM.stepKart(k,i,tr);if(k.mode==='drift')drift+=1/60;if(k.surface==='grass')grass+=1/60;
 for(const e of k.events){ev[e]=(ev[e]||0)+1; if(['bonk','splash','wave','glide','glideLand','bump','ring','dash','launch','jumpLand','respawn'].includes(e)&&k.lap===0)log.push(`${k.t.toFixed(2)} s=${tr.S[k.idx].s.toFixed(0)} lat=${k.lat.toFixed(1)} ${e} y=${k.y.toFixed(1)} v=${k.speed.toFixed(1)}`);}
 if(process.argv[2]==='trace'&&f%30===0&&k.lap===0)console.log(k.t.toFixed(1),tr.S[k.idx].s.toFixed(0),k.lat.toFixed(1),k.speed.toFixed(1),k.mode,k.y.toFixed(1),k.surface);}
console.log('laps',k.lapTimes.map(x=>x.toFixed(2)).join(' '),'drift share',(drift/k.t).toFixed(2),'grass',grass.toFixed(1),'events',JSON.stringify(ev));
console.log(log.join('\n'));
