// How the soldiers of chapter 1 think in a fight: cover, flanking, falling back, searching.
import * as T from 'three';const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),R=Math.random,cl=T.MathUtils.clamp;
export function makeBrain({E,G,GN,trace,FO,bark,push}){
 const free=(x,z)=>{const q=V(x,G(x,z),z);push(q,.36);return Math.hypot(q.x-x,q.z-z)<.06};
 const o=V(),te=V(),n=V();
 const taken=(x,z,e)=>E.some(q=>q!==e&&q.hp>0&&q.pl&&Math.hypot(q.pl.x-x,q.pl.z-z)<2);
 const clear=(x,y,z,t)=>{o.set(x,y,z);n.copy(t).sub(o);const l=n.length();n.divideScalar(l);const d=trace(o,n,l-.4);return d>=l-.45?1e9:d};
 // a place with something solid in front, from which the target can still be shot
 function cover(e,tp,cx,cz,rad,ideal,k=14){te.copy(tp.p);te.y+=1.3;let b=null,bv=2;const S=[];FO.each(cx,cz,rad,i=>{const j=i*6,t=FO.trees;if(t[j+3]!==5&&S.length<9){const a=Math.atan2(t[j]-tp.p.x,t[j+2]-tp.p.z),r=.30*t[j+4]+.42;S.push([t[j]+Math.sin(a)*r,t[j+2]+Math.cos(a)*r])}});const a0=R()*6.28;for(let i=0;i<k-S.length*.6;i++){const a=a0+i*2.4,r=rad*Math.sqrt((i+.5)/k);S.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r])}
  for(const[x,z]of S){if(GN(x,z,V()).y<.74||taken(x,z,e)||!free(x,z))continue;const g=G(x,z),d=Math.hypot(x-tp.p.x,z-tp.p.z);if(d<9)continue;const lo=clear(x,g+.72,z,te),hi=clear(x,g+1.42,z,te);let v=-Math.hypot(x-e.p.x,z-e.p.z)*.07-Math.abs(d-ideal)*.06,pk=null,low=0;if(lo<4.5&&hi>1e8){v+=5.5;low=1}else if(hi<3.5){const a=Math.atan2(te.x-x,te.z-z);for(const s of e.str>0?[1,-1]:[-1,1]){const px=x+Math.cos(a)*s*1.0,pz=z-Math.sin(a)*s*1.0;if(clear(px,G(px,pz)+1.42,pz,te)>1e8){pk=[px,pz];break}}if(!pk)continue;v+=5}else continue;if(v>bv){bv=v;b={x,z,pk,low}}}
  return b}
 function plan(e,tp,L){const M=E.filter(q=>q.grp===e.grp&&q.hp>0),i=M.indexOf(e),max=e.kd.hp;let k='cover',cx=e.p.x,cz=e.p.z,rad=10,ideal=e.kind==='officer'?36:e.kind==='marksman'?Math.max(40,L):21;const a=Math.atan2(e.p.x-tp.p.x,e.p.z-tp.p.z);
  if(e.hp<max*.45&&!e.fled&&M.length>1&&e.kind!=='bayonet'){e.fled=1;k='back';cx=e.p.x+Math.sin(a)*15;cz=e.p.z+Math.cos(a)*15;ideal=L+16;bark('tr_back',e.p,14)}
  else if(!e.flk&&e.kind!=='officer'&&e.kind!=='marksman'&&(i%3===1||e.kind==='bayonet')&&L>13&&L<70){e.flk=1;k='flank';const s=i%2?1:-1,b=a+s*(1.0+R()*.5),r=cl(L*.75,13,24);cx=tp.p.x+Math.sin(b)*r;cz=tp.p.z+Math.cos(b)*r;rad=9;ideal=r;bark('tr_flank',e.p,18)}
  else if(L>ideal+8){const q=Math.min(12,L-ideal);cx-=Math.sin(a)*q;cz-=Math.cos(a)*q;if(R()<.4)bark('tr_covme',e.p,20)}
  const c=cover(e,tp,cx,cz,rad,ideal);if(!c)return k==='flank'&&free(cx,cz)?{k,x:cx,z:cz,t:9,open:1,ph:'go',n:0}:{k:'open',x:e.p.x,z:e.p.z,t:2.5+R()*2.5,open:1,ph:'open',n:0};return{...c,k,t:9,ph:'go',n:0}}
 // 0: no plan, stand and fight as before. 1: moving or hidden, see e.o. 2: up and shooting from cover
 return function brain(e,dt,L,tp){const q=e.o??={};q.sp=0;q.mv=undefined;if(e.kind==='courier'||tp.bear_)return 0;e.nov=e.vis?0:(e.nov||0)+dt;if(e.kind==='bayonet'&&e.vis&&L<26&&e.flk)return 0;if(L<7.5&&e.vis){e.pl=null;return 0}if(e.nov>(e.pl?.k==='flank'&&e.pl.ph==='go'?11:6.5)){e.pl=null;return 0}
  if(e.hp<e.kd.hp*.45&&!e.fled&&e.pl)e.pl=null;if(!e.pl){if((e.pw=(e.pw??R()*.5)-dt)>0)return 0;e.pw=.35;e.pl=plan(e,tp,L)}const p=e.pl;p.t-=dt;const tf=Math.atan2(tp.p.x-e.p.x,tp.p.z-e.p.z);
  if(p.ph==='open'){if(p.t<0)e.pl=null;return 0}
  if(p.ph==='go'){const dx=p.x-e.p.x,dz=p.z-e.p.z,l=Math.hypot(dx,dz);if(l<.55){if(p.open){e.pl=null;return 0}p.ph='hide';p.t=.4+R()*.8}else if(p.t<0){e.pl=null;return 0}q.sp=l<1.6?2.2:4.7;q.mv=q.face=Math.atan2(dx,dz);q.cr=0;return 1}
  if(p.ph==='hide'){q.face=tf;q.cr=p.low?1:0;if(p.pk){const dx=p.x-e.p.x,dz=p.z-e.p.z;if(Math.hypot(dx,dz)>.25){q.sp=1.6;q.mv=Math.atan2(dx,dz)}}if(p.t<0){p.ph='peek';p.t=3.6;p.sh=0;if(p.n++>2+(e.kind==='marksman'?4:0)||(p.miss||0)>1){e.pl=null;return 1}}return 1}
  q.face=tf;q.cr=0;if(p.pk){const dx=p.pk[0]-e.p.x,dz=p.pk[1]-e.p.z;if(Math.hypot(dx,dz)>.25){q.sp=1.6;q.mv=Math.atan2(dx,dz)}}if(e.vis)p.saw=1;if((p.sh||0)>=(e.kind==='officer'?2:1)||p.t<0){if(!p.saw)p.miss=(p.miss||0)+1;p.saw=0;p.ph='hide';p.t=.9+R()*1.6}return 2}
}
// after losing sight: walk to the last place, then look behind the trees around it
export function search(e,dt,FO,bark){const l=e.last;if(!l)return null;if(!e.sr){e.sr=[[l.x,l.z]];FO.each(l.x,l.z,14,i=>{if(e.sr.length<4&&R()<.5)e.sr.push([FO.trees[i*6]+1.2,FO.trees[i*6+2]+1.2])});while(e.sr.length<4){const a=R()*6.28;e.sr.push([l.x+Math.cos(a)*9,l.z+Math.sin(a)*9])}e.st_=0}
 const q=e.sr[e.st_];if(!q)return null;const dx=q[0]-e.p.x,dz=q[1]-e.p.z,d=Math.hypot(dx,dz);e.sT=(e.sT||0)+dt;if(d<1.6||e.sT>9){e.lk=(e.lk||0)+dt;if(e.st_===0&&!e.sb){e.sb=1;bark('tr_search',e.p,16)}if(e.lk>1.6){e.lk=0;e.sT=0;e.st_++}return{sp:0,face:e.yaw+Math.sin(e.t*1.6)*dt*2.2}}return{sp:e.st_?2.0:3.3,face:Math.atan2(dx,dz)}}
