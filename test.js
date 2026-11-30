const SIM=require('./sim.js'); const {T,DEG}=SIM;
const tr=SIM.buildCourse();
// straight test track: huge circle-free line
const line={free:true,S:[{x:0,z:0,a:0,s:0}],step:0.5,N:1,L:1,nearest:()=>0};
const R=[]; let score=0,max=0;
function check(name,val,lo,hi,unit=''){const ok=val>=lo&&val<=hi;max++;if(ok)score++;R.push(`${ok?'PASS':'FAIL'}  ${name}: ${typeof val==='number'?val.toFixed(3):val}${unit}  [${lo}..${hi}]`);return ok;}
function fresh(){const k=SIM.createKart({S:Array(20).fill({x:0,z:0,a:0,s:0}),step:0.5});k.x=0;k.z=0;k.heading=k.travel=0;return k;}
function run(k,inpFn,sec,log){const n=Math.round(sec*60);for(let f=0;f<n;f++){const i=inpFn(f/60,k);SIM.stepKart(k,i,line);if(log)log(f/60,k);}return k;}
// 1 accel
{const k=fresh();let t90=null;run(k,()=>({accel:1}),5,(t,k)=>{if(t90==null&&k.speed>=0.9*T.vmax)t90=t;});check('0-90% top speed time',t90,2.0,3.0,'s');}
// 2 grip turn radius at speed
{const k=fresh();k.speed=T.vmax;let h0;run(k,(t)=>({accel:1,steer:1,analog:true}),1,null);h0=k.travel;run(k,()=>({accel:1,steer:1,analog:true}),1);const w=(k.travel-h0);check('grip yaw rate at top speed',w,0.6,0.72,'rad/s');check('grip turn radius at top speed',k.speed/w,80,100,'m');}
// 3 drift entry step response
function driftRun(steerIn,sec){const k=fresh();k.speed=T.vmax;const log=[];run(k,(t)=>({accel:1,drift:true,analog:true,steer:t<0.2?1:steerIn}),sec,(t,k)=>log.push({t,b:k.beta/DEG,mode:k.mode,tr:k.travel,ch:k.charge,tier:k.tier,v:k.speed}));return {k,log};}
{const {log}=driftRun(1.0,3);const st0=log.find(l=>l.mode==='drift').t;const st=0;
 const at=x=>log.reduce((p,l)=>Math.abs(l.t+1/60-st-x)<Math.abs(p.t+1/60-st-x)?l:p).b;
 check('entry: body starts turning (s after hop)',st0,0,0.05,'s');
 check('beta +0.10 s after hop (share of hold angle; footage median 0.55 of 3)',at(0.10)/33,0.5,0.62);check('beta +0.20 s after hop (share; footage median 0.78)',at(0.20)/33,0.74,0.86);check('beta +0.33 s after hop (share; footage ~0.95)',at(0.33)/33,0.9,1.0);check('beta +0.50 s (tight)',at(0.5),31,33,'deg');
 const mx=Math.max(...log.map(l=>l.b));check('beta overshoot (max tight)',mx,32.5,33.2,'deg');
 const {log:ln}=driftRun(0.0,3);const a=ln.find(l=>l.t>=1.0),b=ln.find(l=>l.t>=2.0);check('neutral drift path yaw',(b.tr-a.tr)/1.0,0.72,0.84,'rad/s');
 // speed kept
 check('neutral drift speed (turning costs a little)',b.v/T.vmax,0.965,0.985);}
{const {log}=driftRun(1,3);const st=log.find(l=>l.mode==='drift').t;const a=log.find(l=>l.t>=st+1),b=log.find(l=>l.t>=st+2);
 check('tight drift path yaw',(b.tr-a.tr),1.05,1.2,'rad/s');check('tight beta',b.b,32,34,'deg');
 const tt=n=>{const l=log.find(l=>l.tier>=n);return l?l.t-st:99};const land=0.133;check('tight: blue at (from landing)',tt(1)-land,0.78,0.9,'s');check('tight: orange at (from landing) — MK8 DX Lv10 1.71 s',tt(2)-land,1.66,1.76,'s');}
{const {log}=driftRun(-1,3);const st=log.find(l=>l.mode==='drift').t;const a=log.find(l=>l.t>=st+1),b=log.find(l=>l.t>=st+2);
 check('wide drift path yaw',(b.tr-a.tr),0.38,0.48,'rad/s');check('wide beta',b.b,19,21,'deg');}
{const {log}=driftRun(1,5);const st=log.find(l=>l.mode==='drift').t;const l=log.find(l=>l.tier>=3);check('tight: purple at (from landing) — MK8 DX Lv10 2.62 s',l.t-st-0.133,2.57,2.67,'s');}
// exit snap
{const k=fresh();k.speed=T.vmax;run(k,(t)=>({accel:1,drift:t<2.5,analog:true,steer:t<0.05?1:1}),2.5);let te=null;const b0=k.beta;run(k,(t)=>({accel:1,analog:true,steer:0}),1,(t,k)=>{if(te==null&&k.beta<3*DEG)te=t;});
 check('exit: beta < 3 deg after release',te,0.12,0.26,'s');{let mn=0;const k2=fresh();k2.speed=T.vmax;run(k2,(t)=>({accel:1,drift:t<2.5,analog:true,steer:1}),2.5);run(k2,()=>({accel:1,analog:true,steer:0}),0.6,(t,k)=>{mn=Math.min(mn,k.beta/DEG);});check('exit catch: small swing past straight',-mn,1,4,'deg');}check('boost tier after 2.4 s tight',k.lastBoostTier,2,2);}
{const k=fresh();k.speed=T.vmax;run(k,(t)=>({accel:1,drift:t<2.2,analog:true,steer:1}),2.2);let bt=0;run(k,()=>({accel:1}),3,(t,k)=>{if(k.boostT>0)bt+=1/60;});check('orange boost length',bt,1.45,1.55,'s');}
// track lint
{let minR=1e9;for(const s of tr.S){if(Math.abs(s.curv)>1e-6)minR=Math.min(minR,1/Math.abs(s.curv));}check('track length',tr.L,2400,3000,'m');check('min centreline radius',minR,16,999,'m');
 let minSep=1e9;for(let i=0;i<tr.N;i+=4)for(let j=i+1;j<tr.N;j+=4){const ds=Math.min(Math.abs(tr.S[i].s-tr.S[j].s),tr.L-Math.abs(tr.S[i].s-tr.S[j].s));if(ds<60)continue;const d=Math.hypot(tr.S[i].x-tr.S[j].x,tr.S[i].z-tr.S[j].z);minSep=Math.min(minSep,d);}check('min distance between separate track parts',minSep,2*T.wallDist+6,1e9,'m');
 check('no add-on ramps (owner: no raised wedges)',tr.feat.ramps.length,0,0);check('natural jumps (crest, bridge)',tr.feat.humps.length,2,2);check('no bumpers (owner request)',tr.feat.bumpers.length,0,0);check('dash panels',tr.feat.dash.length,4,9);check('elevation range',Math.max(...tr.S.map(p=>p.h))-Math.min(...tr.S.map(p=>p.h)),20,40,'m');}
// bot laps
{const k=SIM.createKart(tr);const bot=SIM.createBot();let driftTime=0,boosts=[0,0,0,0],bonks=0,scrapes=0,grass=0,launches=0,dashes=0,badLand=0,glides=0;const n=60*200;
 for(let f=0;f<n&&k.lap<3;f++){const i=SIM.botInput(bot,k,tr);SIM.stepKart(k,i,tr);if(k.mode==='drift')driftTime+=1/60;if(k.surface==='grass')grass+=1/60;for(const e of k.events){if(e.startsWith('boost'))boosts[+e[5]]++;if(e==='bonk')bonks++;if(e==='scrape')scrapes++;if(e==='launch')launches++;if(e==='dash')dashes++;if(e==='jumpLand'&&k.surface!=='road')badLand++;if(e==='glideLand')glides++;}}
 const total=k.lapTimes.reduce((a,b)=>a+b,0);
 check('bot finished 3 laps',k.lap,3,3);check('bot lap time (avg) — MK8 nitro laps 40-50 s',total/3,40,50,'s');check('share of race spent drifting',driftTime/Math.max(1,total),0.25,0.6);
 check('bot hard wall hits',bonks,0,0);check('bot wall-scrape frames (3 laps)',scrapes,0,150);check('bot time on grass',grass,0,3,'s');
 check('natural jumps taken (3 laps)',launches,6,8);check('jump landings off-road',badLand,0,0);check('dash panels hit (3 laps)',dashes,6,30);check('glides landed on the beach',glides,3,3);
 R.push(`info: laps ${k.lapTimes.map(x=>x.toFixed(2)).join(' / ')}, boosts blue/orange/purple ${boosts[1]}/${boosts[2]}/${boosts[3]}`);}
// keyboard-style driver: steering only -1/0/+1 through the key smoothing, must still lap cleanly
{const k=SIM.createKart(tr);const bot=SIM.createBot();let bonks=0,grass=0;
 for(let f=0;f<60*240&&k.lap<2;f++){const i=SIM.botInput(bot,k,tr);i.steer=i.steer>0.33?1:i.steer<-0.33?-1:0;i.analog=false;SIM.stepKart(k,i,tr);if(k.surface==='grass')grass+=1/60;for(const e of k.events)if(e==='bonk')bonks++;}
 check('keyboard-style laps',k.lap,2,2);check('keyboard-style hard wall hits',bonks,0,1);check('keyboard-style grass time',grass,0,4,'s');}
// trick: press drift just before the ramp lip -> trick + boost on landing
{const hp=tr.feat.humps[0];const i0=Math.round(((hp.s-90+tr.L)%tr.L)/tr.step);const k=SIM.createKart(tr);const p=tr.S[i0];k.x=p.x;k.z=p.z;k.heading=k.travel=p.a;k.idx=i0;k.speed=SIM.T.vmax;k.prevS=p.s;k.y=p.h;
 let ev=[],pressed=false;for(let f=0;f<240;f++){const sNow=tr.S[k.idx].s;const press=!pressed&&sNow>hp.s-hp.w*0.45&&!k.jump;SIM.stepKart(k,{accel:1,drift:press,analog:true,steer:0},tr);if(k.events.includes('launch'))pressed=true;ev.push(...k.events);}
 check('crest launches at speed',ev.includes('launch')?1:0,1,1);check('trick on the crest',ev.includes('trick')?1:0,1,1);check('trick boost on landing',ev.includes('trickBoost')?1:0,1,1);}
{const k=fresh();k.speed=T.vmax*0.4;run(k,(t)=>({accel:0,drift:true,analog:true,steer:1}),0.5);check('no drift below 55% of top speed',k.mode==='drift'?1:0,0,0);}
{const k=fresh();k.speed=T.vmax;run(k,()=>({accel:1,steer:1,analog:true}),2);check('grip turning at top speed costs speed',1-k.speed/T.vmax,0.02,0.05);}
// slow over the crest: no launch below ~42 m/s
{const hp=tr.feat.humps[0];const i0=Math.round(((hp.s-90+tr.L)%tr.L)/tr.step);const k=SIM.createKart(tr);const p=tr.S[i0];k.x=p.x;k.z=p.z;k.heading=k.travel=p.a;k.idx=i0;k.speed=30;k.prevS=p.s;k.y=p.h;let l=0;for(let f=0;f<300;f++){SIM.stepKart(k,{accel:0,analog:true,steer:0},tr);if(k.events.includes('launch'))l++;}check('slow kart rolls over the crest without launching',l,0,0);}

// cave-to-finish (owner: 'after the jump is all wrong and the waves cant even be dodged')
{const S=tr.S,N=tr.N,F=tr.feat,AT=F.marks.at;
 const drive=(s0,lat,phase,secs,noGlideSteer)=>{const k=SIM.createKart(tr);const i0=Math.round(s0/tr.step)%N,p=S[i0];k.x=p.x+p.nx*lat;k.z=p.z+p.nz*lat;k.heading=k.travel=p.a;k.idx=i0;k.prevS=p.s;k.speed=T.vmax;k.y=p.h;k.t=phase;k.safeS=p.s;k.halfway=true;
  const ev=[];for(let f=0;f<secs*60;f++){const a=S[(k.idx+50)%N];const tx=a.x+a.nx*lat,tz=a.z+a.nz*lat;let st=Math.max(-1,Math.min(1,SIM.angDiff(Math.atan2(tz-k.z,tx-k.x),k.travel)*3));if(k.glide&&noGlideSteer)st=0;
   SIM.stepKart(k,{steer:st,accel:true,drift:false,analog:true},tr);for(const e of k.events)ev.push({e,t:k.t-phase,s:S[k.idx].s,lat:k.lat,y:k.y,g:k.ground});if(S[k.idx].s>AT(25,0)&&S[k.idx].s<AT(26,0))break;}return ev;};
 const ev=drive(AT(22,0),0,0,9,true);const g0=ev.find(x=>x.e==='glide'),g1=ev.find(x=>x.e==='glideLand');
 check('glide time (cave mouth to boardwalk)',g1&&g0?g1.t-g0.t:99,2.2,3.0,'s');check('glide lands on the deck (no steering)',g1&&Math.abs(g1.lat)<10&&!ev.some(x=>x.e==='splash'||x.e==='bonk')?1:0,1,1);
 check('touchdown to first wave at full speed',g1?(F.waves[0].s-g1.s)/(T.vmax*1.1):0,1.45,9,'s');
 let centreHits=0,leftHits=0,seaClean=0,n=0;for(let ph=0;ph<2.7;ph+=0.15){n++;centreHits+=drive(AT(24,0),0,ph,4).filter(x=>x.e==='wave').length;leftHits+=drive(AT(24,0),-4,ph,4).filter(x=>x.e==='wave').length;if(!drive(AT(24,0),5,ph,4).some(x=>x.e==='wave'))seaClean++;}
 check('waves never reach the centre line',centreHits,0,0);check('waves never reach the inland lane',leftHits,0,0);check('sea lane passable when timed (share of entry times)',seaClean/n,0.35,0.8);
 const evL=drive(AT(22,0),-5,0,6,false);check('both glide rings reachable (steer left)',evL.filter(x=>x.e==='ring').length,2,2);}
// harbour tram (moving hazard): a kart that ignores it in its lane gets hit; one that reacts 0.4 s after the tram is 100 m
// ahead and steers 3.5 m across always gets by; the centre of the road is never touched; lap 1 start is clear
{const S=tr.S,N=tr.N,tm=tr.feat.trams[0];
 const run2=(t0,lat0,dodge)=>{const k=SIM.createKart(tr);const i0=Math.round((tr.L-40)/tr.step)%N,p=S[i0];k.x=p.x+p.nx*lat0;k.z=p.z+p.nz*lat0;k.heading=k.travel=p.a;k.idx=i0;k.prevS=p.s;k.speed=T.vmax;k.t=t0;let hits=0,seenAt=null,tgt=lat0;
  for(let f=0;f<60*3.6;f++){let sNow=S[k.idx].s;if(sNow>tr.L/2)sNow-=tr.L;if(sNow>140)break;const ts=tr.tramAt(tm,k.t);if(dodge&&seenAt==null&&ts-sNow<100&&ts>sNow)seenAt=k.t;if(seenAt!=null&&k.t-seenAt>0.4)tgt=tm.lat-3.6;
   const a=S[(k.idx+40)%N];const tx=a.x+a.nx*tgt,tz=a.z+a.nz*tgt;const st=Math.max(-1,Math.min(1,SIM.angDiff(Math.atan2(tz-k.z,tx-k.x),k.travel)*3));SIM.stepKart(k,{steer:st,accel:true,analog:true},tr);if(k.events.includes('tram'))hits++;}return hits;};
 let lane=0,dodged=0,centre=0,n=0;for(let t0=0;t0<20.4;t0+=0.6){n++;lane+=run2(t0,tm.lat,false)?1:0;dodged+=run2(t0,tm.lat,true);centre+=run2(t0,0,false);}
 check('tram hits a kart that stays in its lane (share of times)',lane/n,0.3,1);check('tram always dodgeable with 0.4 s reaction',dodged,0,0);check('tram never touches the centre of the road',centre,0,0);check('lap 1 start: tram away from the grid',tr.tramAt(tm,0)>95?1:0,1,1);}

// ---- expert review 29 Nov: boost punch, touch fast-charge parity, drift hold floor
{for (const [n, hold] of [[1, 1.0], [2, 2.0], [3, 2.9]]) { const k = fresh(); k.speed = T.vmax; run(k, (t) => ({ accel: 1, drift: t < hold, analog: true, steer: 1 }), hold); let f0 = null, reach = null, f = 0;
  run(k, () => ({ accel: 1 }), 1, (t, k) => { f++; if (f0 == null && k.events.includes('boost' + n)) f0 = f; if (f0 != null && reach == null && k.speed >= 1.09 * T.vmax) reach = f - f0; k.events.length = 0; });
  if (f0 == null) { const k2 = fresh(); f0 = 0; } check(`tier ${n} boost reaches x1.09 top speed (frames after release)`, reach == null ? 99 : reach, 0, 12, 'f'); } }
{const touch = steerIn => { const k = fresh(); k.speed = T.vmax; let st = null, o = null; run(k, (t) => ({ accel: 1, drift: true, analog: true, steer: t < 0.2 ? 1 : steerIn, fastCharge: Math.abs(t < 0.2 ? 1 : steerIn) > T.touchFast }), 5, (t, k) => { if (st == null && k.mode === 'drift') st = t; if (o == null && k.tier >= 2) o = t; }); return o == null ? 99 : o - st; };
  check('touch: slider at 0.20 charges slowly (orange late)', touch(0.2), 4.0, 99, 's'); check('touch: slider at 0.35 charges fast (orange)', touch(0.35), 1.6, 1.9, 's'); }
{const k = fresh(); k.speed = T.vmax; run(k, (t) => ({ accel: 1, drift: true, analog: true, steer: 1 }), 0.8); let cut = null; run(k, () => ({ brake: 1, drift: true, analog: true, steer: 1 }), 3, (t, k) => { if (cut == null && k.events.includes('driftCancel')) cut = k.speed; k.events.length = 0; });
  check('braking mid-drift ends it below 50 % of top speed', cut == null ? 0 : cut / T.vmax, 0.45, 0.5); }
// ---- rival racers 29 Nov: CPU line followers, governor, kart bumps
{const { RACING_LINE } = require('./racingline.js'); const S = tr.S, N = S.length; const LANE = [-3.0, 2.4, -1.1, 3.5, 0.8, -2.2, 1.35], TGT = [55, 40, 26, 13, 0, -14, -30], MS = [2.2, 1, 2.2, 1, 1.4, 1, 2.2]; // bump masses of the default grid (round 47 cast): moss heavy, nova light, dunkley heavy, fennec light, bristle medium, thistle light, dusty heavy
 const mk = (s0, lat) => { const k = SIM.createKart(tr), i = Math.round(s0 / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, heading: p.a, travel: p.a, idx: i, prevS: p.s, safeS: p.s, lat, vmaxMul: 1 }); return k; };
 const P = mk(4, 0), pc = SIM.createCPU({ off: 0, wob: 0.4, ph: 9 }), Rv = LANE.map((off, n) => ({ k: mk(8 + (3 - Math.floor(n / 2)) * 7 + (n % 2) * 2.5, n % 2 ? 2.6 : -2.6), c: SIM.createCPU({ off, wob: 0.8, ph: n * 1.7 }), fin: null }));
 const prog = k => k.lap * tr.L + S[k.idx].s, AV = [{ k: P, c: null }, ...Rv.map(q => ({ k: q.k, c: q.c }))]; let hard = 0, resp = 0, maxMul = 0, minMul = 9, pFin = null, worstLap = 0;
 for (let f = 0; f < 60 * 200; f++) { SIM.cpuAvoid(AV, tr); SIM.stepKart(P, SIM.cpuInput(pc, P, tr, RACING_LINE), tr, T.dt); P.events.length = 0; if (P.lap >= 3 && pFin == null) pFin = P.t;
   for (const [n, q] of Rv.entries()) { const k = q.k; k.vmaxMul += ((pFin == null ? SIM.formationMul(prog(k) - prog(P), TGT[n]) : 1) - k.vmaxMul) * 0.02; maxMul = Math.max(maxMul, k.vmaxMul); minMul = Math.min(minMul, k.vmaxMul);
     const was = k.respawnT > 0; SIM.stepKart(k, SIM.cpuInput(q.c, k, tr, RACING_LINE), tr, T.dt); if (k.wallHit === 2) hard++; if (!was && k.respawnT > 0) resp++; k.events.length = 0; if (k.lap >= 3 && q.fin == null) { q.fin = k.t; worstLap = Math.max(worstLap, ...k.lapTimes); } }
   SIM.bumpKarts([{ k: P, m: 1.4, r: 0.9 }, ...Rv.map((q, n) => ({ k: q.k, m: MS[n], r: MS[n] > 2 ? 1.05 : MS[n] > 1 ? 0.9 : 0.82 }))]); if (pFin != null && Rv.every(q => q.fin != null)) break; }
 check('rivals: all 7 CPUs finish 3 laps', Rv.filter(q => q.fin != null).length, 7, 7); check('rivals: hard wall hits in a full 8-kart race', hard, 0, 1); check('rivals: respawns', resp, 0, 0);
 check('rivals: slowest CPU lap (s)', worstLap, 40, 52, 's'); check('governor never speeds a CPU up', maxMul, 0, 1.0000001); check('governor never holds below x0.86', minMul, 0.86, 1);
 { const k = SIM.createKart(tr), c = SIM.createCPU({ off: 0, wob: 0.4, ph: 9 }); let la = 0, tk = 0; for (let f = 0; f < 60 * 120 && k.lap < 1; f++) { SIM.stepKart(k, SIM.cpuInput(c, k, tr, RACING_LINE), tr, T.dt); for (const e of k.events) { if (e === 'launch' || e === 'glide') la++; if (e === 'trickBoost') tk++; } k.events.length = 0; }
   check('rivals: CPUs trick off every jump (trick boosts per jump, one lap)', la ? tk / la : 0, 0.99, 1.01); }
 check('governor: CPU 120 m past its slot is held', SIM.formationMul(120, 0), 0.86, 0.95); check('governor: CPU level with the player eases off a touch', SIM.formationMul(5, 0), 0.98, 0.99);
 const a = SIM.createKart(tr), b = SIM.createKart(tr); a.x = 0; a.z = 0; b.x = 1.2; b.z = 0; a.travel = b.travel = 0; a.speed = 30; b.speed = 25; a.y = b.y = 0; a.respawnT = b.respawnT = 0;
 const hh = SIM.bumpKarts([{ k: a, m: 1, r: 0.9 }, { k: b, m: 1, r: 0.9 }]);
 check('bump: overlapping karts pushed apart (m)', Math.hypot(b.x - a.x, b.z - a.z), 1.79, 1.81, 'm'); check('bump: rear kart loses speed', a.speed, 0, 29.9); check('bump: front kart gets a shove', b.speed, 25.1, 30); check('bump reported once', hh.length, 1, 1);
 a.x = 1.2; b.x = 0; a.speed = 25; b.speed = 30; SIM.bumpKarts([{ k: a, m: 1, r: 0.9 }, { k: b, m: 1, r: 0.9 }]); check('bump the other way round: rear kart (b) loses speed', b.speed, 0, 29.9); check('...and front kart (a) is shoved', a.speed, 25.1, 30); }
// ---- owner playtest 29 Nov: "no penalties for hitting the walls", "the track feels narrow"
{const S = tr.S, N = S.length; const hit = deg => { const i0 = Math.round(900 / tr.step), p = S[i0], k = SIM.createKart(tr), lim = (p.wr || T.wallDist) - T.kartHalfW, lat = lim - 1.2;
   Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, idx: i0, prevS: p.s, safeS: p.s, lat, speed: T.vmax }); k.heading = k.travel = p.a + deg * DEG; let v = null;
   for (let f = 0; f < 40 && v == null; f++) { const v0 = k.speed; SIM.stepKart(k, { accel: true, steer: 0, analog: true }, tr, T.dt); if (k.events.includes('scrape') || k.events.includes('bonk')) v = k.speed / v0; k.events.length = 0; } return v == null ? 1 : v; };
 check('wall: 10 deg glancing hit keeps (speed share)', hit(10), 0.85, 0.92); check('wall: 30 deg hit keeps', hit(30), 0.78, 0.86); check('wall: head-on (60 deg) keeps', hit(60), 0.25, 0.35);
 const lap = ride => { const k = SIM.createKart(tr); for (let f = 0; f < 60 * 120 && k.lap < 1; f++) { const j = (k.idx + Math.round(18 / tr.step)) % N, P = S[j], cv = SIM.angDiff(S[(j + 20) % N].a, S[(j - 20 + N) % N].a), wl = (P.wl || T.wallDist) - T.kartHalfW, wr = (P.wr || T.wallDist) - T.kartHalfW;
     let lt = ride ? (cv > 0.02 ? -wl - 1 : cv < -0.02 ? wr + 1 : 0) : Math.max(-wl + 2, Math.min(wr - 2, 0)); if (P.air) lt = 0; const tx = P.x + P.nx * lt, tz = P.z + P.nz * lt;
     SIM.stepKart(k, { steer: Math.max(-1, Math.min(1, SIM.angDiff(Math.atan2(tz - k.z, tx - k.x), k.travel) * 2.5)), accel: true, analog: true }, tr, T.dt); k.events.length = 0; } return k.lapTimes[0] || 999; };
 check('wall-riding round every corner is slower than a clean line (s per lap)', lap(true) - lap(false), 3, 60, 's');
 let minW = 1e9; for (const p of S) if (!p.air) minW = Math.min(minW, (p.wl || T.wallDist) + (p.wr || T.wallDist)); check('narrowest road, wall to wall (m)', minW, 21, 99, 'm');
 check('narrowest road in time at top speed (s to cross)', minW / T.vmax, 0.35, 9, 's'); }
// ---- coins (29 Nov): MK8-style pickup, +0.66 %/coin to 10, lose 3 on a hit, respawn after 10 s
{const C = require('./coins.js'), tr2 = SIM.buildCourse(); const S2 = tr2.S; tr2.feat = Object.assign({}, tr2.feat, { coins: [{ s: 300, lat: 0, n: 12, ds: 3, dl: 0 }] });
 const cs = C.buildCoins(tr2); check('coins: a line of 12 builds 12 coins', cs.length, 12, 12);
 const k = SIM.createKart(tr2); let got = 0; for (const c of cs) { const i = c.i, p = S2[i]; Object.assign(k, { x: c.x, z: c.z, y: c.y - C.COIN.height, idx: i, lat: c.lat, respawnT: 0 }); got += C.coinStep(cs, [{ k }], tr2, T.dt).length; }
 check('coins: driving over 12 picks up 12', got, 12, 12); check('coins: the count stops at 10', k.coins, 10, 10); check('coins: 10 coins = +6.6 % top speed', C.coinMul(k), 1.0659, 1.0661);
 check('coins: a hit drops 3', C.coinLose(k), 3, 3); check('coins: 7 left', k.coins, 7, 7);
 const c0 = cs[0]; Object.assign(k, { x: c0.x, z: c0.z, y: c0.y - C.COIN.height, idx: c0.i, lat: c0.lat }); check('coins: a taken coin cannot be taken again straight away', C.coinStep(cs, [{ k }], tr2, T.dt).length, 0, 0);
 for (let f = 0; f < 60 * 10.1; f++) C.coinStep(cs, [], tr2, T.dt); check('coins: it is back after 10 s', C.coinStep(cs, [{ k }], tr2, T.dt).length, 1, 1);
 const far = SIM.createKart(tr2); Object.assign(far, { x: c0.x + S2[c0.i].nx * 4, z: c0.z + S2[c0.i].nz * 4, y: c0.y - 1.1, idx: c0.i, lat: 4 }); for (let f = 0; f < 60 * 10.1; f++) C.coinStep(cs, [], tr2, T.dt);
 check('coins: 4 m to the side misses', C.coinStep(cs, [{ k: far }], tr2, T.dt).length, 0, 0);
 const crs = (SIM.buildCourse().feat.coins || []).reduce((a, c) => a + (c.n || 1), 0); check('coins on Knockout Cove per lap (course data)', crs, 25, 60); }
console.log(R.join('\n'));console.log(`SCORE ${score}/${max}`);
