// one full demo lap of the real game script against stubbed THREE / Web Audio: catches runtime errors in every zone,
// including ones the game swallows (an exception in the audio update silently kills the engine sound)
const vm=require('vm');const fs=require('fs');
function deep(name){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>1;if(p==='toString')return()=>name;if(p==='then')return undefined;if(p==='length')return 4;if(!(p in t))t[p]=deep(name+'.'+String(p));return t[p];},set(t,p,v){t[p]=v;return true},apply(){return deep(name+'()')},construct(){return deep('new '+name)}});}
const html=fs.readFileSync('dist/index.html','utf8').replace('const AU = { ctx: null };','const AU = { ctx: null }; window.__AU = AU;');const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
let rafs=[];
const ctx={THREE:deep('THREE'),console,Math,JSON,Object,Array,Float32Array,Symbol,Number,String,Promise,setTimeout:(f)=>0,performance:{now:()=>0},location:{hash:'#demo'},innerWidth:900,innerHeight:500,devicePixelRatio:2,navigator:{getGamepads:()=>[]},addEventListener(){},requestAnimationFrame:f=>rafs.push(f),document:deep('document'),window:{}};
ctx.AudioContext=deep('AC');ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
try { for(const s of scripts)vm.runInContext(s,ctx);ctx.__game.audioInit();let t=0;
for(let i=0;i<3200;i++){const f=rafs.shift();if(!f)break;t+=16.7;f(t);}
const ok = !!ctx.__AU.eng && !!ctx.__AU.road && ctx.__game.kart.lapTimes.length >= 1;
console.log((ok ? 'LAP OK' : 'LAP FAILED') + ' audio engine ' + !!ctx.__AU.eng + ', road ' + !!ctx.__AU.road + ', laps ' + JSON.stringify(ctx.__game.kart.lapTimes)); process.exit(ok ? 0 : 1);
} catch (e) { console.log('LAP FAILED', e.stack.split('\n').slice(0, 4).join('\n')); process.exit(1); }
