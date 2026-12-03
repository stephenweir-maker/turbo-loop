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
// ---- items (round 50): odds rules, every item's effect, two slots, shields, immunity, coins, CPU use, a full race with items
{const ITEMS = require('./items.js'), C = require('./coins.js'), IT = ITEMS.IT, S = tr.S, N = S.length, dt = T.dt;
 const place = (s0, lat, v) => { const k = SIM.createKart(tr), i = Math.round((((s0 % tr.L) + tr.L) % tr.L) / tr.step) % N, p = S[i]; Object.assign(k, { x: p.x + p.nx * lat, z: p.z + p.nz * lat, y: tr.groundAt(i, lat, p.s), heading: p.a, travel: p.a, idx: i, prevS: p.s, safeS: p.s, lat, speed: v == null ? 40 : v, vmaxMul: 1, coins: 0, halfway: true }); return k; };
 const drive = (k, lat) => { const j = (k.idx + Math.round(15 / tr.step)) % N, P = S[j], tx = P.x + P.nx * lat, tz = P.z + P.nz * lat; return { accel: true, analog: true, steer: Math.max(-1, Math.min(1, SIM.angDiff(Math.atan2(tz - k.z, tx - k.x), k.travel) * 2.5)) }; };
 // a small race: karts on given lap metres / lanes at 40 m/s (vmaxMul keeps them there), no boxes unless asked, past the 20 s lock
 const scen = (defs, opts = {}) => { const K = defs.map(d => { const k = place(d.s, d.lat, d.v); k.vmaxMul = d.vm || 40 / 60; return k; }); const st = ITEMS.create(tr, K.length, { laps: 3, cpu: defs.map(d => !!d.cpu) });
   if (!opts.boxes) { st.boxes.length = 0; st.rows.length = 0; } st.t = opts.t == null ? 30 : opts.t; const R = ITEMS.rng(opts.seed || 11), inp = K.map(() => false), ev = [];
   const tick = () => { K.forEach((k, i) => SIM.stepKart(k, drive(k, defs[i].lat), tr, dt)); for (const e of ITEMS.step(st, K, tr, dt, R, inp)) ev.push(e); K.forEach(k => k.events.length = 0); };
   const run = (sec, f) => { for (let q = 0; q < Math.round(sec * 60); q++) { tick(); if (f && f(q)) return q; } return -1; };
   const tap = j => { inp[j] = true; tick(); inp[j] = false; tick(); };
   return { K, st, R, inp, ev, tick, run, tap }; };
 const sum = w => Object.values(w).reduce((a, b) => a + b, 0);
 // odds table
 let bad = 0; for (const t of ['player', 'cpu']) for (const r of ITEMS.ODDS[t]) { for (const [id, w] of Object.entries(r.w)) if (!ITEMS.IDS.includes(id) || !Number.isInteger(w) || w < 0) bad++; if (sum(r.w) !== 100) bad++; }
 check('items: odds rows are integer weights of real items, each row sums to 100 (player + CPU tables)', bad, 0, 0);
 const lead = ITEMS.ODDS.player[0].w, leadC = ITEMS.ODDS.cpu[0].w; check('items: the leader mostly gets Tar Pit, Boulder or Crest Call (share of the lead row)', Math.min((lead.donut + lead.tumble + lead.gong) / sum(lead), (leadC.donut + leadC.tumble + leadC.gong) / sum(leadC)), 0.75, 1);
 check('items: nothing strong for the leader', ['title', 'charge', 'nitro3', 'supply'].reduce((a, id) => a + (lead[id] || 0) + (leadC[id] || 0), 0), 0, 0);
 { let outside = 0, rarest = 1; for (const t of ['player', 'cpu']) ITEMS.ODDS[t].forEach(r => { const tw = r.w.title || 0; if (tw && !(r.max === 1711)) outside++; if (tw && Object.values(r.w).some(w => w > 0 && w < tw)) rarest = 0; });
   const tot = id => ITEMS.ODDS.player.reduce((a, r) => a + (r.w[id] || 0), 0); check('items: Meteor only in the 724-1711 m band (MK8 5,500-13,000 units x 0.1316 m)', outside, 0, 0);
   check('items: Meteor is the rarest item (its row and the whole table)', rarest && ITEMS.IDS.every(id => id === 'title' || tot(id) > tot('title')) ? 1 : 0, 1, 1); }
 { const P = ITEMS.ODDS.player, r = (g, pl) => P[ITEMS.oddsRow(P, g, pl, 8)].row;
   check('items: odds rows by gap (lead / front / title band / catch-all)', [r(0, 1), r(10, 3), r(900, 8), r(2000, 8)].join() === 'lead,front,title band,catch-all' ? 1 : 0, 1, 1);
   check('items: race position breaks ties at a row edge (24 m: back half -> middle; 27 m: front half -> front)', r(24, 7) === 'middle' && r(27, 2) === 'front' && r(24, 2) === 'front' && r(27, 7) === 'middle' ? 1 : 0, 1, 1); }
 { const st = ITEMS.create(tr, 2, {}), R = ITEMS.rng(5); st.prog = [5000, 4000]; st.place = [1, 2]; st.lead = 0; let strong = 0, title = 0, weakBad = 0;
   st.t = 5; for (let q = 0; q < 1500; q++) if (ITEMS.STRONG[ITEMS.rollFor(st, 1, R, -1, false)]) strong++; check('items: no Meteor, Stampede, Triple Lava Nitro or Nest Drop in the first 20 s (1500 rolls 1000 m back)', strong, 0, 0);
   st.t = 30; strong = 0; for (let q = 0; q < 1500; q++) { const id = ITEMS.rollFor(st, 1, R, -1, false); if (ITEMS.STRONG[id]) strong++; if (id === 'title') title++; } check('items: after 20 s a racer 1000 m back gets strong items, Meteors now and then', strong > 300 && title > 10 && title < 150 ? 1 : 0, 1, 1);
   st.proj.push({ kind: 'title', x: 0, y: 0, z: 0, dead: false }); title = 0; for (let q = 0; q < 1500; q++) if (ITEMS.rollFor(st, 1, R, -1, false) === 'title') title++; st.proj.length = 0; check('items: at most one Meteor at a time', title, 0, 0);
   st.prog = [5000, 4500]; title = 0; for (let q = 0; q < 1500; q++) if (ITEMS.rollFor(st, 1, R, -1, false) === 'title') title++; st.prog = [5000, 2900]; for (let q = 0; q < 1500; q++) if (ITEMS.rollFor(st, 1, R, -1, false) === 'title') title++; check('items: no Meteor 500 m or 2100 m behind the leader', title, 0, 0);
   st.prog = [5000, 4000]; st.rows[0].strong = [st.t - 1, st.t - 2]; strong = 0; for (let q = 0; q < 800; q++) { st.rows[0].strong.length = 2; if (ITEMS.STRONG[ITEMS.rollFor(st, 1, R, 0, false)]) strong++; } check('items: per-row strong cap (2 strong taken at this row in the last 6 s: no more)', strong, 0, 0);
   st.rows[0].strong = [st.t - 7, st.t - 8]; strong = 0; for (let q = 0; q < 200; q++) { if (ITEMS.STRONG[ITEMS.rollFor(st, 1, R, 0, false)]) strong++; st.rows[0].strong.length = 0; } check('items: ...and the cap clears after 6 s', strong > 0 ? 1 : 0, 1, 1);
   for (let q = 0; q < 1500; q++) if (!ITEMS.WEAK[ITEMS.rollFor(st, 1, R, -1, true)]) weakBad++; check('items: a sandbagger gets only Tar Pit, Boulder or Lava Nitro (1500 rolls 1000 m back)', weakBad, 0, 0); }
 // anti-sandbag at a real box: slowed hard, stopped, reversing, the same box again
 { const row = ITEMS.create(tr, 1, {}).rows[1], b0 = row.boxes[2]; const pick = (setup, seed) => { const st = ITEMS.create(tr, 2, { laps: 3 }), k = place(b0.s - 1.2, b0.lat, 30), ahead = place(b0.s + 400, 0, 30); st.t = 40; setup(st, k);
     const R = ITEMS.rng(seed); ITEMS.step(st, [k, ahead], tr, dt, R, [false, false]); return st.ks[0].slots[0] && st.ks[0].slots[0].id; };
   const ids = cond => { const out = []; for (let q = 0; q < 40; q++) out.push(pick(cond, 100 + q)); return out; };
   const normal = ids((st, k) => { st.ks[0].hist.fill(30); }), slowed = ids((st, k) => { st.ks[0].hist.fill(50); }), stopped = ids((st, k) => { k.speed = 3; st.ks[0].hist.fill(3); }), rev = ids((st, k) => { k.travel += Math.PI; k.heading += Math.PI; st.ks[0].hist.fill(30); }),
     same = ids((st, k) => { st.ks[0].hist.fill(30); st.ks[0].lastBox = b0.uid; st.ks[0].lastBoxT = 35; });
   const allWeak = a => a.every(id => id && ITEMS.WEAK[id]); check('items: a normal pass at 400 m back gets strong items sometimes (control)', normal.filter(id => !ITEMS.WEAK[id]).length, 5, 40);
   check('items: anti-sandbag: slowing hard (50 -> 30 m/s in 0.6 s), stopping, reversing, the same box again: weak items only', [slowed, stopped, rev, same].every(allWeak) ? 1 : 0, 1, 1); }
 // two slots: pickup fills slot 1 then slot 2, roulette 1.1 s, using fires slot 1 and slot 2 moves up, full slots get nothing (the box still breaks)
 { const sc = scen([{ s: 240, lat: -5.4 }], { boxes: true, t: 40 }); const k = sc.K[0]; let pickT = null, readyT = null; sc.run(2, q => { for (const e of sc.ev) { if (e.type === 'pickup' && pickT == null) pickT = q; if (e.type === 'ready' && readyT == null) readyT = q; } sc.ev.length = 0; return readyT != null; });
   check('items: a box fills slot 1, roulette (s)', pickT != null && readyT != null ? (readyT - pickT) / 60 : 0, 1.0, 1.2, 's'); const s1 = sc.st.ks[0].slots[0];
   ITEMS.give(sc.st, 0, 'nitro'); check('items: a second item goes to slot 2', sc.st.ks[0].slots[1] && sc.st.ks[0].slots[1].id === 'nitro' && sc.st.ks[0].slots[0] === s1 ? 1 : 0, 1, 1);
   sc.st.ks[0].slots[0] = { id: 'glove', n: 1, roll: 0, uid: 999 }; sc.tap(0); check('items: using fires slot 1, slot 2 moves up', sc.st.proj.some(P => P.kind === 'glove') && sc.st.ks[0].slots[0].id === 'nitro' && !sc.st.ks[0].slots[1] ? 1 : 0, 1, 1);
   ITEMS.give(sc.st, 0, 'donut'); const before = JSON.stringify(sc.st.ks[0].slots.map(q => q.id)), row = sc.st.rows[1]; Object.assign(k, place(row.s - 30, row.boxes[1].lat, 40)); let broke = false;
   sc.run(1.5, () => { if (sc.ev.some(e => e.type === 'box' && !e.got)) broke = true; sc.ev.length = 0; }); check('items: both slots full: a box gives nothing but still breaks', broke && JSON.stringify(sc.st.ks[0].slots.map(q => q.id)) === before && sc.st.stats.full >= 1 ? 1 : 0, 1, 1); }
 // Supply Drop fills both slots with two rolls from the back-of-pack table, never another Supply Drop
 { let ok = 1; for (let q = 0; q < 30; q++) { const sc = scen([{ s: 2430, lat: -3 }, { s: 2700, lat: -3 }], { seed: 40 + q }); ITEMS.give(sc.st, 0, 'supply'); sc.tap(0); const sl = sc.st.ks[0].slots; if (!sl[0] || !sl[1] || sl[0].id === 'supply' || sl[1].id === 'supply') ok = 0; }
   check('items: Nest Drop fills both slots (two rolls, never another Nest Drop; 30 tries)', ok, 1, 1); }
 // Nitro / Triple Nitro
 { const sc = scen([{ s: 2430, lat: -3, vm: 1 }]), k = sc.K[0]; ITEMS.give(sc.st, 0, 'nitro'); sc.tap(0); check('items: Lava Nitro = one big boost (1.2 s at x1.25)', Math.abs(k.boostT + 2 * dt - IT.nitro.t) < 0.05 && k.boostMul === 1.25 ? 1 : 0, 1, 1);
   ITEMS.give(sc.st, 0, 'nitro3'); let n = 0; for (let q = 0; q < 3; q++) { sc.run(1.3); const had = sc.st.ks[0].slots[0]; sc.tap(0); if (had && had.id === 'nitro3') n++; } check('items: Triple Lava Nitro = three Lava Nitros from one slot, one tap each', n === 3 && !sc.st.ks[0].slots[0] && sc.st.stats.uses.nitro3 === 3 ? 1 : 0, 1, 1); }
 // Homing Glove: chases the racer just ahead, spins them out (stopped ~1.5 s, ~1.5 s invincible), 3 coins drop
 { const sc = scen([{ s: 2425, lat: -4 }, { s: 2470, lat: -1.5 }]), A = sc.K[1]; A.coins = 5; ITEMS.give(sc.st, 0, 'glove'); sc.tap(0); const P = sc.st.proj.find(q => q.kind === 'glove'); const target = P && P.target;
   const hitAt = sc.run(4, () => A.spinT > 0); check('items: Ptero-Punch targets the racer just ahead and hits them (s)', target === 1 && hitAt >= 0 ? hitAt / 60 : 99, 0.3, 3, 's');
   check('items: a hit drops 3 coins', A.coins, 2, 2); const s0 = SIM.createKart(tr); void s0; const p0 = A.lap * tr.L + S[A.idx].s; sc.run(1.4); const p1 = A.lap * tr.L + S[A.idx].s;
   check('items: a hit stops the kart\'s progress (m moved in the next 1.4 s)', p1 - p0, 0, 8, 'm'); sc.run(0.5, () => !(A.spinT > 0)); check('items: hit = 1.5 s spin then 1.5 s invincible (s of invincibility left when the spin ends)', sc.st.ks[1].inv, 1.4, 1.55, 's'); }
 // Title Shot: flies to the leader and flattens them, spinning karts right next to them; Gong Blast destroys it
 { const sc = scen([{ s: 2300, lat: 0, v: 71, vm: 40 / 60 }, { s: 2480, lat: -2 }, { s: 2477, lat: -5.5 }, { s: 2455, lat: -2 }]); sc.K[0].glide = true; sc.K[0].jump = true; sc.K[0].y = tr.glideY(2300);
   ITEMS.give(sc.st, 0, 'title'); sc.tap(0); const tgt = sc.st.proj.length && sc.st.proj[0].target; sc.run(5, () => sc.st.stats.titleHits > 0);
   check('items: Meteor goes to 1st and flattens them, spins the kart next to them, not one 25 m back', tgt === 1 && sc.K[1].spinT > 0 && sc.K[2].spinT > 0 && !(sc.K[3].spinT > 0) ? 1 : 0, 1, 1); }
 { const sc = scen([{ s: 2300, lat: 0, v: 71 }, { s: 2480, lat: -2 }]); sc.K[0].glide = true; sc.K[0].jump = true; sc.K[0].y = tr.glideY(2300); ITEMS.give(sc.st, 0, 'title'); ITEMS.give(sc.st, 1, 'gong'); sc.tap(0);
   sc.run(5, () => sc.st.proj.some(P => P.phase === 'hover')); sc.tap(1); sc.run(2);
   check('items: Crest Call destroys a Meteor hovering over the leader (no hit)', sc.st.proj.length === 0 && sc.st.stats.titleHits === 0 && !(sc.K[1].spinT > 0) && sc.ev.some(e => e.type === 'pop' && e.what === 'title') ? 1 : 0, 1, 1); }
 // Gong Blast radius 12 m; Donut dropped behind spins whoever hits it
 { const sc = scen([{ s: 2430, lat: -3 }, { s: 2440, lat: -3 }, { s: 2447, lat: -3 }]); ITEMS.give(sc.st, 0, 'gong'); sc.tap(0); check('items: Crest Call spins a kart 10 m away, not one 17 m away', sc.K[1].spinT > 0 && !(sc.K[2].spinT > 0) ? 1 : 0, 1, 1); }
 { const sc = scen([{ s: 2440, lat: -3, vm: 0.5 }, { s: 2425, lat: -3, vm: 0.9 }]); ITEMS.give(sc.st, 0, 'donut'); sc.tap(0); const D = sc.st.traps[0]; const behind = D && ((D.x - sc.K[0].x) * Math.cos(sc.K[0].heading) + (D.z - sc.K[0].z) * Math.sin(sc.K[0].heading));
   const hitAt = sc.run(4, () => sc.K[1].spinT > 0); check('items: a Tar Pit drops behind (m) and the kart behind skids into a spin', D && hitAt >= 0 ? -behind : 0, 1.5, 3.5, 'm'); }
 // Tumbleweed: rolled ahead, bounces off a wall, hits a kart; times out after 8 s
 { const sc = scen([{ s: 2425, lat: -3 }]); sc.K[0].heading += 0.35; ITEMS.give(sc.st, 0, 'tumble'); sc.tap(0); let bounced = false, life = 0; sc.run(9, q => { if (sc.ev.some(e => e.type === 'bounce')) bounced = true; sc.ev.length = 0; if (sc.st.proj.length) life = q / 60; return !sc.st.proj.length; });
   check('items: Boulder bounces off walls and times out (s)', bounced ? life : 0, 7.8, 8.1, 's'); }
 { const sc = scen([{ s: 2425, lat: -3 }, { s: 2465, lat: -3, vm: 0.4 }]); ITEMS.give(sc.st, 0, 'tumble'); sc.tap(0); check('items: Boulder hits a kart ahead in line', sc.run(3, () => sc.K[1].spinT > 0) >= 0 ? 1 : 0, 1, 1); }
 // held shields: a Donut held behind blocks one glove from behind; the next one hits
 { const sc = scen([{ s: 2470, lat: -2 }, { s: 2425, lat: -2 }]); ITEMS.give(sc.st, 0, 'donut'); ITEMS.give(sc.st, 1, 'glove'); ITEMS.give(sc.st, 1, 'glove'); sc.inp[0] = true; sc.tick(); const held = sc.st.ks[0].held;
   sc.tap(1); sc.run(3, () => sc.ev.some(e => e.type === 'block')); const blocked = sc.ev.some(e => e.type === 'block') && !(sc.K[0].spinT > 0) && !sc.st.ks[0].slots[0];
   sc.tap(1); const hit2 = sc.run(4, () => sc.K[0].spinT > 0) >= 0; check('items: a held Tar Pit blocks one Ptero-Punch from behind; the next Ptero-Punch hits', held && blocked && hit2 ? 1 : 0, 1, 1); }
 { const sc = scen([{ s: 2470, lat: -2 }, { s: 2425, lat: -2 }]); ITEMS.give(sc.st, 0, 'tumble'); ITEMS.give(sc.st, 1, 'glove'); sc.inp[0] = true; sc.tick(); sc.tap(1); sc.run(3);
   check('items: a held Boulder blocks a Ptero-Punch from behind too', sc.st.stats.blocks === 1 && !(sc.K[0].spinT > 0) ? 1 : 0, 1, 1); }
 // Spy Cloak: 4 s invisible, items / traps / bumps pass through, steals from a racer ahead (a Nitro if nobody ahead has one)
 { const sc = scen([{ s: 2425, lat: -2 }, { s: 2470, lat: -2 }]); ITEMS.give(sc.st, 0, 'cloak'); ITEMS.give(sc.st, 1, 'gong'); sc.tap(0); sc.run(0.8);
   check('items: Camo Scales steals an item from a racer ahead', sc.st.ks[0].slots[0] && sc.st.ks[0].slots[0].id === 'gong' && !sc.st.ks[1].slots[0] ? 1 : 0, 1, 1);
   const k = sc.K[0]; sc.st.traps.push({ kind: 'donut', uid: 77, owner: 1, x: k.x + Math.cos(k.heading) * 3, y: k.y, z: k.z + Math.sin(k.heading) * 3, t: 5, spin: 0 }); sc.run(0.5);
   const b = SIM.createKart(tr); Object.assign(b, { x: k.x + 0.5, z: k.z, y: k.y, speed: 10, travel: k.travel, respawnT: 0 }); const x0 = k.x, hits = SIM.bumpKarts([{ k, m: 1, r: 0.9 }, { k: b, m: 1, r: 0.9 }]);
   check('items: camouflaged, a tar pit and a bump pass through', !(k.spinT > 0) && sc.st.traps.length === 1 && hits.length === 0 && k.x === x0 && k.ghost ? 1 : 0, 1, 1); sc.run(3.5); check('items: Camo Scales lasts 4 s', k.ghost ? 0 : 1, 1, 1);
   const sc2 = scen([{ s: 2425, lat: -2 }, { s: 2470, lat: -2 }]); ITEMS.give(sc2.st, 0, 'cloak'); sc2.tap(0); sc2.run(0.8); check('items: nobody ahead holds anything: Camo Scales gives a Lava Nitro', sc2.st.ks[0].slots[0] && sc2.st.ks[0].slots[0].id === 'nitro' ? 1 : 0, 1, 1);
   const sc3 = scen([{ s: 2470, lat: -2 }, { s: 2425, lat: -2 }]); ITEMS.give(sc3.st, 0, 'cloak'); ITEMS.give(sc3.st, 1, 'glove'); sc3.tap(0); sc3.tap(1); sc3.run(3); check('items: a camouflaged racer is not hit by a Ptero-Punch', !(sc3.K[0].spinT > 0) ? 1 : 0, 1, 1); }
 // Full Charge: 6 s armour at x1.15, immune to items and hazards, ignores grass, karts it hits spin out
 { const sc = scen([{ s: 2425, lat: -2, vm: 1, v: 58 }, { s: 2380, lat: -2 }]); ITEMS.give(sc.st, 0, 'charge'); ITEMS.give(sc.st, 1, 'glove'); sc.tap(0); let vmax = 0; sc.run(2.5, () => { vmax = Math.max(vmax, sc.K[0].speed); });
   check('items: Stampede top speed (x vmax)', vmax / T.vmax, 1.13, 1.16); sc.tap(1); sc.run(2); check('items: Stampede is immune to a Ptero-Punch', !(sc.K[0].spinT > 0) ? 1 : 0, 1, 1); sc.run(2); check('items: Stampede ends after 6 s', sc.st.ks[0].armor, 0, 0);
   const g = [scen([{ s: 1860, lat: 28, vm: 1, v: 60 }]), scen([{ s: 1860, lat: 28, vm: 1, v: 60 }])]; /* the headland's open grass, wide of its dash pads */ ITEMS.give(g[0].st, 0, 'charge'); g[0].tap(0); g[1].tick(); g[1].tick(); g.forEach(q => q.run(1.2));
   check('items: Stampede ignores grass (speed after 1.2 s on grass vs without)', g[0].K[0].surface === 'grass' && g[0].K[0].speed > 62 && g[1].K[0].speed < 40 ? 1 : 0, 1, 1);
   const r = scen([{ s: 2425, lat: -2, vm: 1, v: 60 }, { s: 2440, lat: -2, vm: 0.5, v: 30 }]); ITEMS.give(r.st, 0, 'charge'); r.tap(0); check('items: a kart Stampede runs into spins out', r.run(3, () => r.K[1].spinT > 0) >= 0 && !(r.K[0].spinT > 0) ? 1 : 0, 1, 1); }
 // CPUs pick up and use items; an 8-kart, 3-lap race with items (design/r50_race.js, the game's race loop)
 { const { race } = require('./design/r50_race.js'); const rs = [1, 2, 3, 4].map(q => race(q * 7919, 'line', true)); const m = rs.reduce((a, r) => a + r.hitsMean, 0) / rs.length;
   const cpuUse = rs.every(r => r.allFinished) && rs[0].hits.length === 8; let cpuItems = true; { const st = ITEMS.create(tr, 8, { cpu: [0, 1, 1, 1, 1, 1, 1, 1].map(Boolean) }); void st; }
   check('items race: no errors, every racer finishes (4 races)', rs.every(r => r.errors === 0 && r.allFinished) ? 1 : 0, 1, 1);
   check('items race: hits per racer per race (mean of 4 races)', m, 2, 5); check('items race: Meteors per race (max of 4)', Math.max(...rs.map(r => r.titles)), 0, 2);
   check('items race: no stuck karts, no respawn storms (respawns per race, max)', rs.every(r => r.stuck === 0) ? Math.max(...rs.map(r => r.resp)) : 99, 0, 2);
   check('items race: CPUs pick up and use items (boxes broken, items used per race, min)', Math.min(...rs.map(r => Object.values(r.uses).reduce((a, b) => a + b, 0))), 25, 200); void cpuUse; void cpuItems;
   R.push(`info: items race hits/racer ${rs.map(r => r.hitsMean.toFixed(2)).join(' ')}, titles ${rs.map(r => r.titles).join(' ')}, rival in view % ${rs.map(r => r.inView).join(' ')}`); }
}
require('./test_anim.js')(check, R); // round 51: kart and driver animation
require('./test_items53.js')(check, R); // round 53: the dinosaur re-skin of the items (names, callouts, art; rules unchanged)
console.log(R.join('\n'));console.log(`SCORE ${score}/${max}`);
