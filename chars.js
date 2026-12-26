// Characters: loading, animation blending, rifle handling and foot placement by inverse kinematics, simulated cloak.
import * as T from 'three';import {clone} from './lib/SkeletonUtils.js';import {charMat,patch} from './gfx.js';
const V=()=>new T.Vector3(),Q_=()=>new T.Quaternion(),UP=new T.Vector3(0,1,0);
const a=V(),b=V(),c=V(),d=V(),m_=V(),ax=V(),q1=Q_(),q2=Q_(),q3=Q_(),M=new T.Matrix4();
export const wq=(o,q)=>{o.matrixWorld.decompose(m_,q,c);return q};
export function setWQ(o,q){wq(o.parent,q3).invert();o.quaternion.copy(q3).multiply(q);o.updateMatrixWorld(true)}
export function ik(r,m,e,t,pole,w=1){if(w<=0)return;a.setFromMatrixPosition(r.matrixWorld);b.setFromMatrixPosition(m.matrixWorld);const C=V().setFromMatrixPosition(e.matrixWorld),t2=V().copy(t);if(w<1)t2.lerpVectors(C,t,w);const l1=a.distanceTo(b),l2=b.distanceTo(C);d.subVectors(t2,a);let L=Math.min(d.length(),(l1+l2)*.9985);d.normalize();t2.copy(a).addScaledVector(d,L);const cs=T.MathUtils.clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1);ax.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();const mid=V().copy(a).addScaledVector(d,l1*cs).addScaledVector(ax,l1*Math.sqrt(1-cs*cs));
 const A=V().copy(a),B=V().copy(b);const u=B.sub(A).normalize(),v=V().subVectors(mid,A).normalize();q1.setFromUnitVectors(u,v);setWQ(r,wq(r,q2.clone()).premultiply(q1));
 b.setFromMatrixPosition(m.matrixWorld);C.setFromMatrixPosition(e.matrixWorld);const u2=V().subVectors(C,b).normalize(),v2=V().subVectors(t2,b).normalize();q1.setFromUnitVectors(u2,v2);setWQ(m,wq(m,q2.clone()).premultiply(q1))}
const basis=(f,p)=>{const F=f.clone().normalize(),P=p.clone().addScaledVector(F,-p.dot(F)).normalize();return new T.Quaternion().setFromRotationMatrix(M.makeBasis(F,P,V().crossVectors(F,P)))};
// stride length in metres and the point in the clip where the left foot is planted
const GAIT={Walk_Loop:[1.31,.34],Rifle_Walk:[1.41,.38],Rifle_Run:[2.52,.23],Jog_Fwd_Loop:[5.5,.11],Sprint_Loop:[4.0,.12],Crouch_Fwd_Loop:[1.40,.38]};
// solid parts of the body that a rifle may not enter: from bone, to bone, radius
const BODY_=[['Head',null,.118],['neck_01','Head',.075],['spine_02','neck_01',.150],['pelvis','spine_02',.158],['thigh_l','calf_l',.088],['thigh_r','calf_r',.088]];
const UPPER=/spine|neck|Head|clavicle|arm|hand|index|middle|ring|pinky|thumb/;
const o_g=(x,z,c)=>c.gnd?c.gnd(x,z):c.g.position.y;
export class Char{
 constructor(gltf,tx,who,anims,gun){this.g=clone(gltf.scene);this.who=who;this.b={};this.g.traverse(o=>{if(o.isBone)this.b[o.name]=o;if(o.isMesh){o.material=charMat(o.material.name,tx,who);o.castShadow=!/moustache|brow|lash|eye/.test(o.material.name);o.receiveShadow=true;o.frustumCulled=false;this.mesh??=o}});
  this.g.updateMatrixWorld(true);this.mx=new T.AnimationMixer(this.g);this.A={};this.src={};for(const c of anims){this.src[c.name]=c;this.A[c.name]=this.mx.clipAction(c)}this.w={};this.cur=null;
  // palm frames measured in the T-pose give a rotation offset from "fingers/palm" axes to each hand bone
  this.bind();this.gun=gun?gun.clone():null;if(this.gun){this.g.parent?.add(this.gun);this.gun.traverse(o=>{o.castShadow=o.receiveShadow=true})}
  this.foot={l:0,r:0,p:0};this.aim=0;this.kick=0;this.rest=0;this.look=V();this.v=0;this.yaw=0;this.reload=0;this.lean=0}
 scale(c){return c}
 bind(){const t=this.A.Idle_Loop;const rd=(s)=>{const h=this.b['hand_'+s],m=this.b['middle_01_'+s],i=this.b['index_01_'+s],p=this.b['pinky_01_'+s];const P=o=>V().setFromMatrixPosition(o.matrixWorld);const f=P(m).sub(P(h)),k=P(i).sub(P(p));const n=V().crossVectors(f,k);if(s==='r')n.negate();this.hl=f.length();const bs=basis(f,n);return bs.invert().multiply(wq(h,Q_()))};this.hq={l:rd('l'),r:rd('r')}
  this.leg=V().setFromMatrixPosition(this.b.pelvis.matrixWorld).y/.967;this.ank=.0;this.hf=new T.Vector3(0,0,1).applyQuaternion(wq(this.b.Head,Q_()).invert());const f=V().setFromMatrixPosition(this.b.foot_l.matrixWorld);this.ank=f.y}
 // ---- clips: every one is also cut into legs (L) and upper body (U), so a man can run with one and hold his rifle with another
 act_(n){if(this.A[n])return this.A[n];const[c,p]=n.split('|'),src=this.src[c];if(!src)return null;src.cut??={};const k=src.cut[p]??=new T.AnimationClip(c+'|'+p,src.duration,src.tracks.filter(t=>UPPER.test(t.name)===(p==='U')));return this.A[n]=this.mx.clipAction(k)}
 once(n,ts=1,fade=.12){if(n==='Death01'){const d=['Death01','Death_B','Death_C','Death_D'].filter(k=>this.A[k]);n=this.dn=this.fixD||d[Math.random()*d.length|0]}const x=this.A[n];x.reset();x.setLoop(T.LoopOnce,1);x.clampWhenFinished=true;x.setEffectiveTimeScale(ts);x.setEffectiveWeight(1);x.fadeIn(fade).play();this.act=n;this.actT=x.getClip().duration/ts;this.t0=1;return x}
 undie(){if(this.dn)this.A[this.dn].stop();this.dn=null;this.act=null;this.dk=0;this.gd=0;this.gv=null;this.first=1;this.g.quaternion.identity()}
 // length of one full stride (two steps) for the present mix of clips, in metres; the legs turn over exactly as fast as the ground goes by
 update(dt,o){const s=o.speed,cr=o.crouch||0,k=(x,a,b)=>T.MathUtils.clamp((x-a)/(b-a),0,1),rf=!!this.gun&&!this.pistol&&this.gun.visible!==false&&this.A.Rifle_Idle,ps=!!this.gun&&!!this.pistol&&this.A.Pistol_Aim;
  const am0=this.aim=T.MathUtils.damp(this.aim,o.aim&&!(this.lunge>0)?1:0,9,dt);
  if(this.lunge>0&&!this.lg_){this.lg_=1;if(rf)this.once('Thrust',2.35,.07)}else if(!(this.lunge>0))this.lg_=0;
  if(this.act){this.actT-=dt;if(this.actT<=.15&&!o.dead){this.A[this.act].fadeOut(.2);this.act=null}}
  const base=this.act?0:1,air=o.air||0,w={},add=(n,x)=>{if(x>0)w[n]=(w[n]||0)+x*base};
  const mv=k(s,.10,.6),jg=k(s,1.9,2.9)*mv,sp=k(s,4.7,6.2)*.5,wk=mv*(1-jg),id=1-mv,st=(1-cr)*(1-air),cg=cr*(1-air);
  // legs
  add((rf?'Rifle_Idle':ps?'Pistol_Idle':this.idleN||'Idle_Loop')+'|L',id*st);add('Walk_Loop|L',wk*st*(rf?1-am0:1));if(rf)add('Rifle_Walk|L',wk*st*am0);add((rf?'Rifle_Run':'Jog_Fwd_Loop')+'|L',jg*(1-sp)*st);add('Sprint_Loop|L',jg*sp*st);add('Crouch_Idle_Loop|L',id*cg);add('Crouch_Fwd_Loop|L',mv*cg);add('Jump_Loop|L',air);
  let L=0,W=0;for(const n in GAIT)if(w[n+'|L']){L+=w[n+'|L']*GAIT[n][0];W+=w[n+'|L']}if(W>0)this.stride=L/W*this.leg;if(o.phase!==undefined)this.ph=o.phase;else this.ph=(((this.ph??Math.random())+(o.back<0?-1:1)*s*dt/(this.stride||1.4))%1+1)%1;
  // arms and back
  const rl_=this.reload>0&&rf?1:0,run=k(s,2.2,3.4);if(rf){add('Rifle_Reload|U',rl_);add('Rifle_Fire|U',am0*(1-rl_));add('Rifle_Run|U',run*(1-am0)*(1-rl_));add('Rifle_Idle|U',(1-run)*(1-am0)*(1-rl_))}else if(ps){add('Pistol_Aim|U',am0);add('Pistol_Idle|U',(1-run)*(1-am0));add('Jog_Fwd_Loop|U',run*(1-am0))}else{const q=this.idleN||(this.talk?'Idle_Talking_Loop':'Idle_Loop');add(q+'|U',id*st);add('Walk_Loop|U',wk*st);add('Jog_Fwd_Loop|U',jg*(1-sp)*st);add('Sprint_Loop|U',jg*sp*st);add('Crouch_Idle_Loop|U',id*cg);add('Crouch_Fwd_Loop|U',mv*cg);add('Jump_Loop|U',air)}
  this.ws??=new Set();for(const n in w)this.ws.add(n);for(const n of this.ws){const x=this.act_(n);if(!x)continue;if(!x.on_){x.on_=1;x.reset().play();x.setEffectiveWeight(0)}const c=x.weight,t=w[n]||0,v=this.first!==0?t:c+(t-c)*Math.min(1,dt*10);x.enabled=true;x.paused=false;x.setEffectiveWeight(v<.002&&!t?0:v);const g=n.split('|')[0];if(GAIT[g]){x.timeScale=0;x.time=((this.ph+GAIT[g][1])%1)*x.getClip().duration*.999}else if(g==='Rifle_Fire'){x.timeScale=0;x.time=.02}else if(g==='Rifle_Reload'){x.timeScale=0;x.time=T.MathUtils.clamp(1-this.reload,0,.999)*x.getClip().duration}}
  this.first=0;
  // the mixer skips bones whose animated value did not change, so hand it back the untouched pose first
  if(this.sv)for(const[b,q,p]of this.sv){b.quaternion.copy(q);b.position.copy(p)}this.mx.update(dt);this.sv??=Object.values(this.b).map(b=>[b,new T.Quaternion(),new T.Vector3()]);for(const[b,q,p]of this.sv){q.copy(b.quaternion);p.copy(b.position)}
  this.g.updateMatrixWorld(true);if(o.dead)return this.dead(dt,o);
  this.t=(this.t||Math.random()*9)+dt;
  const f=V().set(Math.sin(this.yaw),0,Math.cos(this.yaw)),r=V().set(-Math.cos(this.yaw),0,Math.sin(this.yaw)); // facing and the character's right
  // spine: lean into slopes, turn the chest to the aim, breathe
  this.th=T.MathUtils.damp(this.th||0,o.charge?1:0,8,dt);if(this.lunge>0)this.lunge-=dt;
  if(cr>.01){const up=V().setFromMatrixPosition(this.b.neck_01.matrixWorld).sub(V().setFromMatrixPosition(this.b.pelvis.matrixWorld)).normalize(),L=o.aim?.20:.30+Math.min(.25,s*.16);const to=UP.clone().multiplyScalar(Math.cos(L)).addScaledVector(f,Math.sin(L));const full=new T.Quaternion().setFromUnitVectors(up,to);[['spine_01',.5],['spine_02',.3],['spine_03',.2]].forEach(([n,k])=>{const e=this.b[n];const q=new T.Quaternion().slerp(full,k*cr);setWQ(e,wq(e,Q_()).premultiply(q))})}
  if(0){const t=1-this.lunge/.55,k=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.12)/.75)))*.13;for(const n of['spine_01','spine_02','spine_03']){const e=this.b[n];q1.setFromAxisAngle(r,-k);setWQ(e,wq(e,Q_()).premultiply(q1))}}
  // walking sideways or backwards with the sights up: hips turn into the step, the chest stays on the target
  {const d=this.sf=T.MathUtils.damp(this.sf||0,s>.2?T.MathUtils.clamp(o.strafe||0,-1.25,1.25):0,8,dt);if(Math.abs(d)>.02){const e=this.b.pelvis;q1.setFromAxisAngle(UP,d);setWQ(e,wq(e,Q_()).premultiply(q1));const g=this.b.spine_01;q1.setFromAxisAngle(UP,-d);setWQ(g,wq(g,Q_()).premultiply(q1))}}
  const am=this.aim;const pitch=o.pitch||0,br=Math.sin(this.t*1.7)*.012*(1+Math.min(1.6,s*.3));
  const tw=(o.twist||0);['spine_01','spine_02','spine_03'].forEach((n,i)=>{const e=this.b[n];q1.setFromAxisAngle(r,pitch*am*.27+br*(i===1?1:.4)-.02*am-(o.lean||0)*.33);q2.setFromAxisAngle(UP,tw*.30);setWQ(e,wq(e,Q_()).premultiply(q2).premultiply(q1))});
  {const e=this.b.Head;q1.setFromAxisAngle(r,pitch*(1-am)*.45+pitch*am*.12-.02*am+(o.lean||0)*.7);q2.setFromAxisAngle(UP,T.MathUtils.clamp((o.headYaw||0)*(1-am),-1,1));q3.identity();setWQ(e,wq(e,Q_()).premultiply(q2).premultiply(q1));if(am>.01&&!this.pistol){q1.setFromAxisAngle(f,am*.10);setWQ(e,wq(e,Q_()).premultiply(q1))}}
  if(cr>.01){const e=this.b.Head,h=wq(e,Q_()),now=this.hf.clone().applyQuaternion(h),y=this.yaw+(1-am)*T.MathUtils.clamp(o.headYaw||0,-1,1),p=pitch*(.45+.4*am)-.04,want=V().set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p));const q=new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(now,want),cr);setWQ(e,h.premultiply(q));if(am>.01){q1.setFromAxisAngle(f,am*.14*cr);setWQ(e,wq(e,Q_()).premultiply(q1))}}
  this.gnd=o.ground;if(o.ground)this.feet(dt,o,f);
  if(this.gun)this.hold(dt,o,f,r)}
 hold(dt,o,f,r){const am=this.aim,am2=am*am*(3-2*am),ch=V().setFromMatrixPosition(this.b.spine_03.matrixWorld),sR=V().setFromMatrixPosition(this.b.upperarm_r.matrixWorld),hd=V().setFromMatrixPosition(this.b.Head.matrixWorld);
  this.kick=T.MathUtils.damp(this.kick,0,11,dt);const run=T.MathUtils.clamp((o.speed-3.4)/2.6,0,1)*(1-am2);const rl=this.reload>0?Math.sin(Math.min(1,this.reload)*Math.PI):0;const pis=this.pistol;
  // two poses of the weapon: carried low across the body, and shouldered along the line of sight
  const sw=Math.sin(this.t*2+1)*.006,bob=o.speed>.4?Math.sin((this.A.Jog_Fwd_Loop.time/this.A.Jog_Fwd_Loop.getClip().duration)*Math.PI*4)*.014*Math.min(1,o.speed/3):0;
  const P0=pis?ch.clone().addScaledVector(r,.24).addScaledVector(f,.20).addScaledVector(UP,-.20):ch.clone().addScaledVector(r,.17-.05*run).addScaledVector(f,.155+.03*run).addScaledVector(UP,-.245+.05*run+bob+sw+(.13+.09*Math.min(1,o.speed))*(o.crouch||0)).addScaledVector(f,.05*(o.crouch||0));
  const D0=pis?f.clone().multiplyScalar(.9).addScaledVector(UP,-.5):f.clone().multiplyScalar(.46-.18*run).addScaledVector(r,-.80).addScaledVector(UP,.30+.35*run);D0.normalize();
  const dir=(o.dir||f).clone().normalize();const P1=pis?hd.clone().addScaledVector(dir,.40).addScaledVector(r,.05).addScaledVector(UP,.03):sR.clone().addScaledVector(dir,.455-.10*(o.crouch||0)).addScaledVector(r,-.050).addScaledVector(UP,.078);
  P1.addScaledVector(dir,-this.kick*.055);const D1=dir.clone().addScaledVector(UP,this.kick*(pis?.28:.07));P1.y+=sw*.6;
  if(!pis&&(this.th>.01||this.lunge>0)){const t=this.lunge>0?1-this.lunge/.55:0,k=this.lunge>0?(t<.22?-.35*t/.22:t<.48?-.35+1.35*(t-.22)/.26:1-(t-.48)/.52):0,w=Math.max(this.th,this.lunge>0?Math.min(1,t*9,(1-t)*6):0);const D2=(o.dir&&this.lunge>0?o.dir.clone():f.clone()).addScaledVector(UP,this.lunge>0?.02:.16).normalize();const kp=Math.max(0,k);this.sl=kp*w;const P2=ch.clone().addScaledVector(r,.19-.09*kp).addScaledVector(D2,.16+.17*k).addScaledVector(UP,-.17+.10*kp);P0.lerp(P2,w);D0.lerp(D2,w).normalize();P1.lerp(P2,w);D1.lerp(D2,w).normalize()}
  else this.sl=0;
  // carried: the rifle lies in the two hands where the animator put them
  const rg=!pis&&this.A.Rifle_Idle&&(!this.act||this.act==='Thrust');let rig=null;if(rg){const Rw=V().setFromMatrixPosition(this.b.hand_r.matrixWorld),Lw=V().setFromMatrixPosition(this.b.hand_l.matrixWorld),v=Lw.clone().sub(Rw),hq=wq(this.b.hand_r,Q_());let q;if(this.reload>0&&this.ro)q=hq.clone().multiply(this.ro);else{v.normalize();const sd=V().crossVectors(v,UP).normalize(),u=V().crossVectors(sd,v);q=new T.Quaternion().setFromRotationMatrix(M.makeBasis(v,u,sd));const a_=new T.Vector3(.375,-.016,-.069).normalize().applyQuaternion(q);q.premultiply(q1.setFromUnitVectors(a_,v));if(am>.9&&!(this.reload>0))this.ro=hq.clone().invert().multiply(q)}
   rig=q;const p0=Rw.clone().sub(new T.Vector3(-.155,-.050,.034).applyQuaternion(q)),d0=new T.Vector3(1,0,0).applyQuaternion(q),t=this.act==='Thrust'?1:(1-this.th)*(1-(this.reload>0?.55:.9)*(o.crouch||0));P0.lerp(p0,t);D0.lerp(d0,t).normalize();this.up_=new T.Vector3(0,1,0).applyQuaternion(q)}
  if(pis&&this.A.Pistol_Aim&&!this.act){const Rw=V().setFromMatrixPosition(this.b.hand_r.matrixWorld);D0.copy(f).multiplyScalar(.80).addScaledVector(UP,-.60).normalize();P0.copy(Rw).addScaledVector(D0,.075).addScaledVector(UP,.045).addScaledVector(r,-.02)}
  if(this.act==='OverhandThrow'){const Lw=V().setFromMatrixPosition(this.b.hand_l.matrixWorld);D0.copy(f).multiplyScalar(.45).addScaledVector(UP,.9).normalize();P0.copy(Lw).addScaledVector(D0,-.20)}
  const P=P0.lerp(P1,am2),D=D0.lerp(D1,am2).normalize();if(!pis)this.clear(P,D,am2,f,r);
  const up=rig&&this.up_?this.up_.clone().lerp(UP,am2*(this.reload>0?0:1)):UP.clone().addScaledVector(r,(1-am2)*(pis?0:.35));const sd=V().crossVectors(D,up).normalize(),u=V().crossVectors(sd,D).normalize();
  const G=this.gun;G.position.copy(P);G.quaternion.setFromRotationMatrix(M.makeBasis(D,u,sd));G.updateMatrixWorld(true);
  const L=(x,y,z)=>V().copy(P).addScaledVector(D,x).addScaledVector(u,y).addScaledVector(sd,z);
  // right hand round the wrist of the stock, left under the fore-end; elbows hang naturally
  const pr=r.clone().multiplyScalar(.75).addScaledVector(UP,-.8).addScaledVector(f,-.5);const pl=r.clone().multiplyScalar(-.45).addScaledVector(UP,-1).addScaledVector(f,.05);
  // the palm is laid on the wood, the wrist follows from it: c is the middle of the stock, sf the side the palm touches
  const hl=this.hl||.10,seat=(c,F,N,t)=>c.addScaledVector(N,-t).addScaledVector(F,-hl*.72);
  const nz=v=>v.normalize(),rF=pis?nz(D.clone().multiplyScalar(.80).addScaledVector(u,-.10).addScaledVector(sd,-.12)):nz(D.clone().multiplyScalar(.80).addScaledVector(u,-.18).addScaledVector(sd,-.34)),rN=pis?nz(sd.clone().multiplyScalar(-1).addScaledVector(D,-.10)):nz(sd.clone().multiplyScalar(-.86).addScaledVector(D,-.30).addScaledVector(u,.16));
  const rP=pis?seat(L(-.012,-.050,.012),rF,rN,.022):seat(L(-.112,-.034,.012),rF,rN,.024);
  if(this.act!=='OverhandThrow'){ik(this.b.upperarm_r,this.b.lowerarm_r,this.b.hand_r,rP,pr);this.wrist('r',basis(rF,rN).multiply(this.hq.r))}
  const lx=.265,lF=pis?nz(D.clone().multiplyScalar(.62).addScaledVector(sd,.50).addScaledVector(u,.10)):nz(sd.clone().multiplyScalar(.72).addScaledVector(D,.62).addScaledVector(u,.04)),lN=pis?nz(sd.clone().multiplyScalar(.7).addScaledVector(u,.55)):nz(u.clone().addScaledVector(sd,.16));
  const lT=pis?seat(L(-.012,-.062,-.012),lF,lN,.030):seat(L(lx,-.028,-.004),lF,lN,.026);
  const Lh=V().setFromMatrixPosition(this.b.hand_l.matrixWorld).distanceTo(lT),free=this.act==='OverhandThrow'||(this.reload>0&&!pis&&Lh>.10);if(this.act==='OverhandThrow'){}else if(!(pis&&run>.3)&&!free){ik(this.b.upperarm_l,this.b.lowerarm_l,this.b.hand_l,lT,pl);this.wrist('l',basis(lF,lN).multiply(this.hq.l))}
  }
 // turn the forearm half as far as the hand, as real bones do, so the sleeve does not tear at the wrist
 wrist(s,q){const h=this.b['hand_'+s],e=this.b['lowerarm_'+s],R0=Char.rest?.['hand_'+s];if(R0){const ew=wq(e,Q_()),d_=q.clone().multiply(ew.clone().multiply(R0).invert()),x=V().setFromMatrixPosition(h.matrixWorld).sub(V().setFromMatrixPosition(e.matrixWorld)).normalize();let t=2*Math.atan2(d_.x*x.x+d_.y*x.y+d_.z*x.z,d_.w);if(t>Math.PI)t-=2*Math.PI;if(t<-Math.PI)t+=2*Math.PI;setWQ(e,ew.premultiply(new T.Quaternion().setFromAxisAngle(x,t*.5)))}setWQ(h,q)}
 clear(P,D,am,f,r){const X=[-.40,-.22,.05,.30,.55,.82,1.12];const sg=BODY_.map(([a_,b_,rad])=>{const p=V().setFromMatrixPosition(this.b[a_].matrixWorld);let q;if(b_)q=V().setFromMatrixPosition(this.b[b_].matrixWorld);else{p.y+=.055;p.addScaledVector(f,.02);q=p.clone();q.y+=.10}return[p,q,rad,a_]});let worst=0;for(let it=0;it<5;it++){let hit=0;for(const x of X)for(const[a_,b_,rad,n]of sg){if(am>.5&&x<-.1&&n!=='Head'&&n!=='neck_01')continue;const g=P.clone().addScaledVector(D,x);if(x<0)g.y+=x*.16;const ab=b_.clone().sub(a_),t=T.MathUtils.clamp(g.clone().sub(a_).dot(ab)/Math.max(1e-6,ab.lengthSq()),0,1),c=a_.clone().addScaledVector(ab,t),d=g.sub(c);d.addScaledVector(ab,-d.dot(ab)/Math.max(1e-6,ab.lengthSq())*(t>0&&t<1?1:0));const l=d.length(),need=rad*(am>.5&&n==='Head'?.80:1)+.024;if(l>=need)continue;const e=need-l;if(!it)worst=Math.max(worst,e);hit=1;if(l<.01||d.dot(f)<-.02&&x>-.1)d.addScaledVector(f,.5*need);d.normalize();const m=am>.5?.25:.55;P.addScaledVector(d,e*m);D.addScaledVector(d,e*(1-m)*Math.sign(x||1)/Math.max(.35,Math.abs(x)));D.normalize()}if(!hit)break}{const g=o_g(P.x+D.x*1.2,P.z+D.z*1.2,this)+.12,y=P.y+D.y*1.2;if(y<g){D.y+=(g-y)/1.2;D.normalize()}}this.pen=worst}
 fingers(s,k,th){for(const n of['index','middle','ring','pinky'])for(let i=1;i<4;i++){const e=this.b[`${n}_0${i}_${s}`];if(!e)continue;const h=this.b['hand_'+s];const f=this.fx??={};const key=n+i+s;if(!f[key]){f[key]=1}const g=n==='index'&&s==='r'?.55:1;e.quaternion.copy(this.rq(e)).multiply(q1.setFromAxisAngle(this.fa(s),[.95,1.15,.7][i-1]*k*g))}
  for(let i=1;i<4;i++){const e=this.b[`thumb_0${i}_${s}`];if(e)e.quaternion.copy(this.rq(e)).multiply(q1.setFromAxisAngle(this.fa(s),(i===1?.10:.45)*th*2))}}
 rq(e){this.r0??={};return this.r0[e.name]??=Char.rest[e.name].clone()}
 fa(s){return Char.curl[s]}
 feet(dt,o,f){const b=this.b,G=o.ground,k=o.speed>5?.55:1;const p={};let lo=0;for(const s of'lr'){p[s]=V().setFromMatrixPosition(b['foot_'+s].matrixWorld);const g=G(p[s].x,p[s].z)-this.g.position.y;this.foot[s]=T.MathUtils.damp(this.foot[s],T.MathUtils.clamp(g,-.38,.38),16,dt);lo=Math.min(lo,this.foot[s])}
  this.foot.p=T.MathUtils.damp(this.foot.p,lo*k,14,dt);const pe=b.pelvis;pe.getWorldPosition(a);a.y+=this.foot.p;pe.parent.worldToLocal(a);pe.position.copy(a);pe.updateMatrixWorld(true);
  for(const s of'lr'){const t=p[s].clone();t.y+=this.foot[s]*k;const q0=wq(b['foot_'+s],Q_());ik(b['thigh_'+s],b['calf_'+s],b['foot_'+s],t,f);const n=o.normal(t.x,t.z,V()),lift=T.MathUtils.clamp((p[s].y-this.g.position.y-this.ank)/.12,0,1);n.lerp(UP,.15+.85*lift).normalize();q1.setFromUnitVectors(UP,n);setWQ(b['foot_'+s],q0.premultiply(q1))}}
 dead(dt,o){if(this.gun&&!this.gd){const v=this.gv??=V().set(Math.random()-.5,1.2,Math.random()-.5);const p=this.gun.position;v.y-=9.8*dt;p.addScaledVector(v,dt);this.gun.rotateX(dt*3);const g=o.ground(p.x,p.z)+.05;if(p.y<g){p.y=g;this.gd=1;const y=Math.random()*6.28;const n=o.normal(p.x,p.z,V());this.gun.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n).multiply(q1.setFromAxisAngle(new T.Vector3(0,0,1),y))}}
  // lie along the slope
  const n=o.normal(this.g.position.x,this.g.position.z,V());this.dk=Math.min(1,(this.dk||0)+dt*.8);q1.setFromUnitVectors(UP,n);q2.setFromAxisAngle(UP,this.yaw);this.g.quaternion.copy(q2).premultiply(q3.identity().slerp(q1,this.dk*this.dk))}
}
Char.measure=ch=>{Char.rest={};Char.curl={};for(const n in ch.b)Char.rest[n]=ch.b[n].quaternion.clone();
 // local axis that closes the fingers: perpendicular to finger direction, in the plane of the palm
 for(const s of'lr'){const P=o=>V().setFromMatrixPosition(o.matrixWorld);const b=ch.b,f=P(b['middle_02_'+s]).sub(P(b['middle_01_'+s])).normalize(),k=P(b['index_01_'+s]).sub(P(b['pinky_01_'+s])).normalize();const n=V().crossVectors(f,k);if(s==='l')n.negate();const w=V().crossVectors(f,n).normalize();Char.curl[s]=w.applyQuaternion(wq(b['middle_01_'+s],Q_()).invert())}};
// ---------- cloak: a small position-based cloth pinned at the shoulders
export class Cloak{
 constructor(ch,scene,tx){this.c=ch;const W=this.W=17,H=this.H=16,n=W*H;this.p=new Float32Array(n*3);this.o=new Float32Array(n*3);this.first=1;const g=new T.BufferGeometry(),uv=[],ix=[],col=[];for(let j=0;j<H;j++)for(let i=0;i<W;i++){uv.push(i/(W-1)*1.3,j/(H-1)*1.0);col.push(1,1,1)}for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const a=j*W+i;ix.push(a,a+W,a+1,a+1,a+W,a+W+1)}
  g.setAttribute('position',new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();this.g=g;this.m=new T.Mesh(g,charMat('cloak',tx));this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true;scene.add(this.m);
  const L=.80;this.sy=L/(H-1);this.rest=[];for(let j=0;j<H;j++)this.rest.push((.50+.42*j/(H-1))/(W-1)*1.0)}
 step(dt,wind){const b=this.c.b,W=this.W,H=this.H,p=this.p,o=this.o,P=n=>V().setFromMatrixPosition(b[n].matrixWorld);const y=this.c.yaw,f=V().set(Math.sin(y),0,Math.cos(y));const sl=P('upperarm_l'),sr=P('upperarm_r'),nk=P('neck_01'),s3=P('spine_03'),s2=P('spine_02'),s1=P('spine_01'),pe=P('pelvis'),kl=P('calf_l'),kr=P('calf_r'),tl=P('thigh_l'),tr=P('thigh_r'),el=P('lowerarm_l'),er=P('lowerarm_r');
  const up=nk.clone().sub(s3).normalize();const pin=i=>{const t=i/(W-1)*2-1,q=Math.abs(t),s=t<0?sl:sr;const v=nk.clone().lerp(s,q*1.13).addScaledVector(f,-.155+.145*q*q*q+.02*q).addScaledVector(up,.034+.015*(1-q)*(1-q)+.085*q*(1.55-q));return v};
  const mid=(a,b,t)=>a.clone().lerp(b,t);const S=[[s3,.185],[mid(s3,s2,.6),.18],[s2,.18],[s1,.19],[pe,.20],[mid(tl,kl,.25),.125],[mid(tr,kr,.25),.125],[mid(tl,kl,.6),.11],[mid(tr,kr,.6),.11],[kl,.09],[kr,.09],[mid(sl,el,.15),.09],[mid(sr,er,.15),.09],[mid(sl,el,.55),.078],[mid(sr,er,.55),.078],[nk,.10]];
  for(const s of S.slice(0,5))s[0].addScaledVector(f,-.028);
  {const u=this.lp??=nk.clone();if(u.distanceTo(nk)>1.2)this.first=1;u.copy(nk)}
  if(this.first){this.first=0;for(let i=0;i<W;i++){const v=pin(i);for(let j=0;j<H;j++){const k=(j*W+i)*3;p[k]=o[k]=v.x-f.x*j*.012;p[k+1]=o[k+1]=v.y-j*this.sy;p[k+2]=o[k+2]=v.z-f.z*j*.012}}}
  const n=Math.max(1,Math.min(3,Math.round(dt*90))),h=dt/n,t=performance.now()*.001;for(let q=0;q<n;q++){const dm=Math.pow(.935,h*60),gz=-15*h*h;for(let k=W*3;k<p.length;k+=3){const x=p[k],y=p[k+1],z=p[k+2],wv=wind*(.6+.6*Math.sin(t*1.3+x*.7)+.35*Math.sin(t*4.1+y*3+z*2))*h*h*1.5;p[k]+=(x-o[k])*dm+.9*wv;p[k+1]+=(y-o[k+1])*dm+gz;p[k+2]+=(z-o[k+2])*dm+.45*wv;o[k]=x;o[k+1]=y;o[k+2]=z}
   for(let i=0;i<W;i++){const v=pin(i),k=i*3;p[k]=o[k]=v.x;p[k+1]=o[k+1]=v.y;p[k+2]=o[k+2]=v.z}
   const con=(a,b,L,pa,s=1)=>{const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9;let e=(l-L)/l*s;if(e<0)e*=.35;const wa=pa?0:.5,wb=pa?1:.5;p[a]+=dx*e*wa;p[a+1]+=dy*e*wa;p[a+2]+=dz*e*wa;p[b]-=dx*e*wb;p[b+1]-=dy*e*wb;p[b+2]-=dz*e*wb};
   for(let it=0;it<7;it++){for(let j=1;j<H;j++)for(let i=0;i<W;i++){const k=(j*W+i)*3;con(k-W*3,k,this.sy,j===1);if(i)con(k-3,k,this.rest[j],0,.8);if(i>1)con(k-6,k,this.rest[j]*1.93,0,.12);if(j>1)con(k-W*6,k,this.sy*1.97,j===2,.12)}
    for(let k=W*3;k<p.length;k+=3){const e=(p[k]-nk.x)*f.x+(p[k+2]-nk.z)*f.z+.015;if(e>0){p[k]-=f.x*e;p[k+2]-=f.z*e}}
    for(const[c,r]of S)for(let k=W*3;k<p.length;k+=3){const dx=p[k]-c.x,dy=p[k+1]-c.y,dz=p[k+2]-c.z,l=dx*dx+dy*dy+dz*dz;if(l<r*r){const e=r/Math.sqrt(l+1e-9)-1;p[k]+=dx*e;p[k+1]+=dy*e;p[k+2]+=dz*e;o[k]+=(p[k]-o[k])*.25;o[k+2]+=(p[k+2]-o[k+2])*.25}}}}
  for(let k=0;k<p.length;k++)if(!Number.isFinite(p[k])){this.first=1;return}
  this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals()}
}
