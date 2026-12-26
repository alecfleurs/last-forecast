// Scripted players on every level: wins, time, losses, ore. Run: npm run balance
import {Battle,BEACON,STORM,dist} from '../src/sim.js';
const over={x:360,y:330,z:-250}, park={x:BEACON.x-170,y:BEACON.y,z:BEACON.z+110};
const pol={
 idle:()=>{},
 rush(b){if(b.t<.05)b.move(4,park)},                                  // flagship alone, straight through the storm
 guard(b){if(b.t<.05){b.move(4,over);b.move(4,park,true);[0,1,2,3].forEach(i=>b.guard(i))}},
 build(b){pol.active(b);for(const k of['lance','ward','dart'])if(b.room(k)>0){if(b.ore>=({lance:240,ward:110,dart:45})[k]&&!(k!=='dart'&&b.squads[0].ships.length<3&&b.ore<200))b.build(k)}}, // lazy but sensible
 active(b){if(b.t<.05){b.move(4,over);b.move(4,park,true);[0,1,2,3].forEach(i=>b.guard(i))}
  if(Math.round(b.t*30)%60===0){const E=b.alive(1).filter(q=>!q.sentry&&dist(q.c,b.flag)<650);const w={0:['sable','cutter','needle'],1:['needle','sable'],2:['needle','lurch'],3:['lurch','cutter','sable']};
   for(const i of[0,1,2,3]){let t=null;for(const k of w[i]){t=E.find(q=>q.type===k);if(t)break}if(t)b.attack(i,t.id);else b.guard(i)}}}
};
for(const level of['calm','normal','hard'])for(const p in pol){let w=0,M=0,N=0,T=0,L=0,H=0,n=20;for(let s=1;s<=n;s++){const b=new Battle({seed:s,level});while(!b.over&&b.t<600){pol[p](b);b.step();b.events.length=0}
 w+=b.over==='won';T+=b.t;M+=b.mined;N+=b.built;L+=b.lost;H+=Math.max(0,b.flag.hp/b.flag.max)}console.log(level.padEnd(7),p.padEnd(7),'won',w+'/'+n,'time',(T/n).toFixed(0),'lost',(L/n).toFixed(1),'ore',(M/n).toFixed(0),'built',(N/n).toFixed(1),'flag',(H/n*100).toFixed(0)+'%')}
