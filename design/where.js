const SIM=require('../sim.js');const T=SIM.T;const tr=SIM.buildCourse();const M=SIM.TRACK_POINTS.marks.map(m=>m*tr.L/SIM.TRACK_POINTS.total);
const segOf=s=>{let i=0;while(i+1<M.length&&M[i+1]<=s)i++;return i};
const k=SIM.createKart(tr);const bot=SIM.createBot();const h={};const add=(e,s)=>{const key=e+'@'+segOf(s);h[key]=(h[key]||0)+1};
for(let f=0;f<60*200&&k.lap<3;f++){const i=SIM.botInput(bot,k,tr);SIM.stepKart(k,i,tr);const s=tr.S[k.idx].s;for(const e of k.events)if(['scrape','bonk','launch','splash','wave'].includes(e))add(e,s);if(k.surface==='grass')add('grass',s);}
console.log('laps',k.lapTimes.map(x=>x.toFixed(2)).join(' '));console.log(Object.entries(h).sort().map(([a,b])=>a+':'+b).join('  '));
