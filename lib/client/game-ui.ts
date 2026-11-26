// @ts-nocheck
/*
 * Pink Slip to IPO: browser client.
 * Renders the 3D world and the UI from the state the server sends, and sends player actions back.
 * The browser never decides outcomes: between server syncs it only predicts the passage of time
 * (money ticking up, buildings finishing) using the engine's no-randomness "predict" mode.
 */
import * as THREE from 'three';
import * as E from '@/lib/engine/core';
import { initAds, adsOn, rewarded, interstitial } from '@/lib/client/ads';

const {SECTORS,GROUPS,GSTR,CITYP,CITIES,B,ROLES,GOALS,UNICORN,REGS,QS,ERAS,ACH,CHAPTERS,TAXR,DISC,VERD,cast,
 RG,done,pend,rel,isDue,dueList,regCost,missingFor,unlockNeeds,sec,goods,cityP,aff,cityMul,U,bname,bglyph,rn,sum,count,hqL,st,heads,seats,payroll,hireCost,
 mrr,arr,cap,salG,opsG,burn,cost,upTime,maxL,maxN,defense,attackP,rivalP,busy:busyB,prod,fmt,money,clamp,esc,sgn,gstR,opsCost,fyOf,dstr,today,mom,yoy,pctS,cityOpts,cardById,chapter,
 str,CUR_Y,CUR_M,cityOf,parcelOf,plotOpen,parcels,landOwned,landCost,ringOf,PLOT}=E;
const busy=busyB;
const ENDN={ipo:'Listed',acq:'Acquired',broke:'Ran out of cash',burnout:'Burned out',abandoned:'Restarted',ousted:'Ousted by the board'};
const $=s=>document.querySelector(s);
const rnd=n=>Math.floor(Math.random()*n);

let S=null,LM=null,MV=null,sel='qcom',toastT=0,inflight=false,aiAvailable=false,HOF=[],skew=0;
let VC=null,ME=null,NEWS=[],CFG={},LEAGUE=null,months=0,SEASON=null,PVP=null,rewardShown=false;
const vcity=()=>S&&S.cities&&S.cities.includes(VC)?VC:S.city;
const vci=()=>Math.max(0,(S.cities||[]).indexOf(vcity()));
const isBranch=()=>S.phase==='hq'&&vcity()!==S.city;
const bn=b=>b.t==='hq'&&b.i>=PLOT?'Branch office':bname(b.t);
const wcLeft=()=>ME&&ME.wallet?ME.wallet.wildcards.left:0;
const GEO={'Bengaluru':[12.97,77.59],'Mumbai':[19.08,72.88],'Delhi NCR':[28.61,77.21],'Hyderabad':[17.39,78.49],'Pune':[18.52,73.86],'Chennai':[13.08,80.27],'Kolkata':[22.57,88.36],'Ahmedabad':[23.02,72.57],'Jaipur':[26.91,75.79],'Lucknow':[26.85,80.95],'Kochi':[9.93,76.27],'Indore':[22.72,75.86],'Chandigarh':[30.73,76.78],'Coimbatore':[11.02,76.96],'Bhubaneswar':[20.3,85.82],'Nagpur':[21.15,79.09]};
const LEFTL=['Ahmedabad','Mumbai','Bengaluru','Kochi'];
const SKIN={classic:{sky:0xbfe3ff,ground:0x5cae47,plat:0xcfc6b0,t1:0x6cc24a,t2:0x62b847},monsoon:{sky:0x9fb1bf,ground:0x3f7d3a,plat:0x8f979c,t1:0x4f9a45,t2:0x47903e,rain:1},heritage:{sky:0xf3dcb8,ground:0x9fae5a,plat:0xe2c08f,t1:0xd8b884,t2:0xcfae7a},diwali:{sky:0x2a2350,ground:0x3f7d3a,plat:0xcfc6b0,t1:0x5fae45,t2:0x56a33f,night:1,lights:1},neon:{sky:0x141a30,ground:0x1c2433,plat:0x2c3550,t1:0x2b3a5c,t2:0x314266,night:1,lights:2}};
const toast=m=>{const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2800)};
const now=()=>Date.now()+skew;

/* ---------- 3D world (three.js) ---------- */
const SP=2.6,tilePos=i=>{const l=((i%100)+100)%100;return[(l%10-4.5)*SP,(Math.floor(l/10)-4.5)*SP]};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const XG=Array.from({length:11},(_,k)=>(k-5)*SP),ZG=XG;
const LMPOS={x:-24,z:-31};
const LANDS={gov:{x:-20.5,z:2,n:'Government Office'},vc:{x:20.5,z:-2,n:'VC Tower'},rival:{x:5,z:-20.5,n:'Rival HQ'},rail:{x:-4,z:20.5,n:'Railway Station'}};
const ROLECOL={founder:0xffc928,eng:0x4f8ff7,rep:0xff9f1a,mkt:0xff7ac0,sup:0x3fbf8f,law:0x34495e,cfo:0x1abc9c};
let W={on:false};
const C3=c=>new THREE.Color(c);
const mat=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
function meshAt(geo,m,x=0,y=0,z=0,cast=true){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;return o}
function box(w,h,d,c,x=0,y=0,z=0,cast=true){return meshAt(new THREE.BoxGeometry(w,h,d),c&&c.isMaterial?c:mat(c),x,y,z,cast)}
function ctex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return new THREE.CanvasTexture(c)}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function label(text,bg='#1f2a1c',fg='#ffffff',hgt=.55){const s=String(text).slice(0,30);
 const t=ctex(512,128,x=>{x.fillStyle=bg;rr(x,8,8,496,112,44);x.fill();x.fillStyle=fg;x.font='54px "Lilita One",Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s,256,68,470)});
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));sp.scale.set(hgt*4,hgt,1);sp.renderOrder=10;return sp}
function glyphTex(g,col){const k=g+col;if(W.tex[k])return W.tex[k];
 return W.tex[k]=ctex(128,128,x=>{x.fillStyle='#fff';x.beginPath();x.arc(64,64,58,0,Math.PI*2);x.fill();x.fillStyle=col;x.font=`${g.length>2?40:64}px "Lilita One",Impact,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(g,64,68)})}
function markTex(){return W.tex.mark||(W.tex.mark=ctex(128,128,x=>{x.fillStyle='#ffc928';x.beginPath();x.arc(64,64,58,0,Math.PI*2);x.fill();x.strokeStyle='#3b2600';x.lineWidth=6;x.stroke();x.fillStyle='#3b2600';x.font='84px "Lilita One",Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('!',64,70)}))}
const bh=b=>b.t==='hq'?1.6+b.lvl*.45:.7+b.lvl*.35;
function mkBld(b){const T=THREE,g=new T.Group(),[a,dk]=B[b.t].col;
 if(!b.lvl){[[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]].forEach(([x,z])=>g.add(box(.1,1.2,.1,0xc98a3e,x,.6,z)));g.add(box(1.5,.08,.08,0xc98a3e,0,1.1,-.7));g.add(box(1.5,.08,.08,0xc98a3e,0,1.1,.7));g.add(box(1.5,.1,1.5,0xd9cdb8,0,.05,0,false))}
 else{const h=bh(b);
  g.add(box(1.6,h,1.6,a,0,h/2));g.add(box(1.76,.14,1.76,C3(a).lerp(C3(0xffffff),.35),0,h+.07));g.add(box(.45,.6,.06,0x2f2a26,0,.3,.81,false));
  const rows=Math.min(b.lvl+(b.t==='hq'?1:0),6);
  for(let r=0;r<rows;r++){const y=.9+r*.42;if(y>h-.25)break;[-.45,.45].forEach(x=>{g.add(box(.3,.18,.04,W.wm,x,y,.81,false));g.add(box(.04,.18,.3,W.wm,.81,y,x,false))})}
  const sp=new T.Sprite(new T.SpriteMaterial({map:glyphTex(bglyph(b.t),dk)}));sp.scale.set(.7,.7,1);sp.position.set(0,h+.6,0);g.add(sp);
  if(b.t==='hq'){g.add(box(.06,1.5,.06,0x5a3a1a,.65,h+.75,.65));const f=new T.Group();[0xff9933,0xffffff,0x138808].forEach((c,k)=>f.add(box(.7,.16,.02,c,.35,-k*.16,0,false)));f.position.set(.68,h+1.42,.65);f.userData.flag=1;g.add(f)}
  if(b.t==='lab'){g.add(meshAt(new T.SphereGeometry(.42,16,8,0,Math.PI*2,0,Math.PI/2),mat(0xdfe9ff),.35,h+.14,-.35))}
  if(b.t==='farm'){g.add(box(.18,.7,.18,0xcfd6dc,.5,h+.45,-.5));g.add(box(.18,.5,.18,0xcfd6dc,.1,h+.35,-.5))}
  if(b.t==='mkt'){g.add(box(.06,.5,.06,0x555555,-.5,h+.35,-.5));g.add(box(.06,.5,.06,0x555555,.5,h+.35,-.5));g.add(box(1.4,.6,.08,C3(a).lerp(C3(0xffffff),.2),0,h+.85,-.5))}
  if(b.t==='cafe'){g.add(meshAt(new T.ConeGeometry(.5,.35,12),mat(0xffc928),1.15,.95,.9));g.add(box(.05,.8,.05,0x5a3a1a,1.15,.4,.9))}
  if(b.t==='shield'){g.add(box(.18,h*.9,.18,0xf4f1ea,-.35,h*.45,.85));g.add(box(.18,h*.9,.18,0xf4f1ea,.35,h*.45,.85))}}
 if(b.up){const cr=new T.Group();cr.add(box(.12,2.8,.12,0xffc928,0,1.4,0));cr.add(box(1.9,.1,.1,0xffc928,.7,2.8,0));cr.position.set(-1,0,-1);cr.userData.spin=1;g.add(cr)}
 const[x,z]=tilePos(b.i);g.position.set(x,.22,z);g.userData.i=b.i;return g}
function mkHome(){const T=THREE,g=new T.Group();g.add(box(1.9,1.2,1.6,0xf2e3c6,0,.6,0));
 const roof=meshAt(new T.ConeGeometry(1.55,.9,4),mat(0xc0583a),0,1.65,0);roof.rotation.y=Math.PI/4;g.add(roof);
 g.add(box(.4,.62,.06,0x7b4620,-.45,.31,.82,false));g.add(box(.5,.36,.05,W.wm,.4,.75,.82,false));g.add(box(.05,.36,.5,W.wm,.97,.75,0,false));
 const sc=new T.Group();sc.add(box(.6,.22,.22,0xe8504a,0,.25,0));sc.add(box(.18,.3,.18,0x333333,.25,.45,0));sc.position.set(1.4,0,.75);g.add(sc);
 g.add(box(.25,.25,.25,0xb5743f,-1.2,.12,.7));g.add(meshAt(new T.SphereGeometry(.22,8,6),mat(0x3fa34a),-1.2,.42,.7));
 const[x,z]=tilePos(44);g.position.set(x,.22,z);g.userData.land='home';return g}
function mkLand(k){const T=THREE,L=LANDS[k],g=new T.Group();let top=3;
 if(k==='gov'){g.add(box(3.4,.3,2.6,0xd9cdb8,0,.15,0));g.add(box(3,1.8,2,0xf4f1ea,0,1.2,-.1));for(let i=0;i<4;i++)g.add(meshAt(new T.CylinderGeometry(.13,.13,1.6,10),mat(0xffffff),-1.05+i*.7,1.1,1.05));
  g.add(box(3.3,.25,2.3,0xe0d6c2,0,2.2,0));g.add(meshAt(new T.SphereGeometry(.7,16,10,0,Math.PI*2,0,Math.PI/2),mat(0xf0a64a),0,2.3,0));g.add(box(.05,1.3,.05,0x5a3a1a,1.2,3,0));
  [0xff9933,0xffffff,0x138808].forEach((c,i)=>g.add(box(.6,.14,.02,c,1.52,3.55-i*.14,0,false)));top=4.4}
 if(k==='vc'){g.add(box(2.4,9,2.4,mat(0x6fb3e0,{emissive:0x0d2a40}),0,4.5,0));for(let y=1;y<9;y+=1.2)g.add(box(2.46,.08,2.46,0xdfefff,0,y,0,false));g.add(box(1.4,.6,1.4,0x2f3a44,0,9.3,0));top=10.6}
 if(k==='rival'){g.add(box(2.6,6.5,2.6,0xb8322e,0,3.25,0));g.add(box(2.8,.3,2.8,0x7a1f1c,0,6.6,0));g.add(box(1.6,1,.1,0x111111,0,5.6,1.31,false));top=7.8}
 if(k==='rail'){g.add(box(5.4,1.5,2,0xc98a3e,0,.75,0));g.add(box(5.8,.25,2.4,0x8a5a2b,0,1.62,0));const cl=meshAt(new T.CylinderGeometry(.35,.35,.08,20),mat(0xffffff),0,1.15,1.02,false);cl.rotation.x=Math.PI/2;g.add(cl);
  g.add(box(30,.06,.12,0x666666,0,.05,-1.9,false));g.add(box(30,.06,.12,0x666666,0,.05,-2.5,false));top=2.8}
 const lb=label(L.n);lb.position.set(0,top,0);g.add(lb);
 const mk=new T.Sprite(new T.SpriteMaterial({map:markTex(),depthTest:false,transparent:true}));mk.scale.set(.9,.9,1);mk.position.set(0,top+1,0);mk.visible=false;mk.renderOrder=11;mk.userData.by=top+1;g.add(mk);g.userData.mark=mk;
 g.position.set(L.x,0,L.z);g.rotation.y=Math.atan2(-L.x,-L.z);g.userData.land=k;return g}
function mkLandmark(type){const T=THREE,g=new T.Group(),stone=0xe9dcc0,red=0xb5412d;
 if(type==='charminar'){g.add(box(4,3,4,stone,0,1.5,0));[[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([a,b])=>{g.add(meshAt(new T.CylinderGeometry(.35,.45,7,10),mat(stone),a*1.9,3.5,b*1.9));g.add(meshAt(new T.SphereGeometry(.45,10,8),mat(stone),a*1.9,7.2,b*1.9))});g.add(box(4.4,.4,4.4,0xd8c9a8,0,3.2,0));[0,Math.PI/2].forEach(r=>{const a=box(1.6,2,4.1,0x6b5a45,0,1,0,false);a.rotation.y=r;g.add(a)});g.add(meshAt(new T.SphereGeometry(.9,12,8,0,Math.PI*2,0,Math.PI/2),mat(stone),0,3.4,0))}
 if(type==='dome'){g.add(box(9,2.6,3.4,0xd9d2c3,0,1.3,0));g.add(box(3.4,2,3.4,0xd9d2c3,0,3.6,0));g.add(meshAt(new T.SphereGeometry(1.4,16,10,0,Math.PI*2,0,Math.PI/2),mat(0xcfc6b0),0,4.6,0));for(let i=0;i<6;i++)g.add(meshAt(new T.CylinderGeometry(.15,.15,2.4,8),mat(0xffffff),-2.5+i,1.2,1.85))}
 if(type==='gateway'){g.add(box(1.6,5,1.8,stone,-2,2.5,0));g.add(box(1.6,5,1.8,stone,2,2.5,0));g.add(box(5.6,1.6,1.8,stone,0,5.6,0));[[-2.4],[2.4],[-.8],[.8]].forEach(([x])=>g.add(meshAt(new T.SphereGeometry(.4,10,8),mat(stone),x,6.7,0)))}
 if(type==='arch'){g.add(box(1.3,6,1.3,0xd8b48a,-1.8,3,0));g.add(box(1.3,6,1.3,0xd8b48a,1.8,3,0));g.add(box(5,1.4,1.5,0xd8b48a,0,6.6,0));g.add(box(3,.6,1.2,0xc9a57c,0,7.6,0))}
 if(type==='clock'){g.add(box(6.5,2.6,2.6,red,0,1.3,0));g.add(box(1.6,6.5,1.6,red,0,3.25,0));g.add(box(1.9,.5,1.9,0xffffff,0,6.6,0));const c=meshAt(new T.CylinderGeometry(.55,.55,.1,20),mat(0xffffff),0,5.4,.82,false);c.rotation.x=Math.PI/2;g.add(c)}
 if(type==='fort'){g.add(box(9,2.6,.9,0x8a5a2b,0,1.3,0));[-4.5,4.5].forEach(x=>g.add(meshAt(new T.CylinderGeometry(1,1.1,3.2,12),mat(0x7b4620),x,1.6,0)));g.add(box(1.6,2,1,0x3b2a1a,0,1,.1,false))}
 return g}
function setLandmark(c){if(!W.on)return;const p=CITYP[c]||{};if(W.lmCity===c)return;W.lmCity=c;if(W.lm)W.sc.remove(W.lm);W.lm=null;if(!c)return;
 const g=mkLandmark(p.lm||'arch');g.scale.set(1.5,1.5,1.5);const lb=label(c+(p.st?' · '+p.st:''),'#8a5a2b','#fff8e6',.5);lb.position.set(0,7,0);g.add(lb);g.position.set(LMPOS.x,0,LMPOS.z);g.rotation.y=Math.atan2(-LMPOS.x,-LMPOS.z);W.sc.add(g);W.lm=g}
function mkWalker(c){const T=THREE,g=new T.Group();g.add(meshAt(new T.CylinderGeometry(.11,.14,.42,8),mat(c),0,.21,0));g.add(meshAt(new T.SphereGeometry(.12,10,8),mat(0xc68642),0,.52,0));
 const xi=rnd(XG.length),zi=rnd(ZG.length);g.userData={xi,zi,nx:xi,nz:zi,t:1,spd:.7+Math.random()*.6};g.position.set(XG[xi],.22,ZG[zi]);return g}
function stepWalker(w,dt){const u=w.userData;u.t+=dt*u.spd/2.6;if(u.t>=1){u.xi=u.nx;u.zi=u.nz;u.t=0;
  if(Math.random()<.5){u.nx=Math.max(0,Math.min(XG.length-1,u.xi+(Math.random()<.5?-1:1)));u.nz=u.zi}else{u.nz=Math.max(0,Math.min(ZG.length-1,u.zi+(Math.random()<.5?-1:1)));u.nx=u.xi}}
 const x0=XG[u.xi],z0=ZG[u.zi],x1=XG[u.nx],z1=ZG[u.nz];w.position.x=x0+(x1-x0)*u.t;w.position.z=z0+(z1-z0)*u.t;if(x1!==x0||z1!==z0)w.rotation.y=Math.atan2(x1-x0,z1-z0);w.position.y=.22+Math.abs(Math.sin(u.t*Math.PI*4))*.05}
function mkCar(k){const g=new THREE.Group();if(k%3===2){g.add(box(.7,.25,.22,0xe8504a,0,.3,0));g.add(box(.2,.3,.2,0x333333,.1,.55,0))}else{g.add(box(.8,.42,.5,k%2?0xffc928:0x3fbf8f,0,.32,0));g.add(box(.6,.12,.52,0x222222,-.05,.6,0))}
 g.userData.p=Math.random();g.userData.v=.012+Math.random()*.01;return g}
function roadPt(p){const X=14.2,Z=14.2,P=2*(2*X+2*Z);let d=((p%1)+1)%1*P;
 if(d<2*X)return[-X+d,Z+.35,0];d-=2*X;if(d<2*Z)return[X+.35,Z-d,Math.PI/2];d-=2*Z;if(d<2*X)return[X-d,-Z-.35,Math.PI];d-=2*X;return[-X-.35,-Z+d,-Math.PI/2]}
function init3D(el){
 try{const T=THREE;W={on:true,el,tex:{},blds:{},bub:{},lands:{},walkers:[],wkey:'',cars:[],fx:[],yaw:.75,pitch:.8,dist:40,shake:0,tgt:{x:0,z:0},goal:{x:0,z:0},last:0,celeb:0};
  const r=new T.WebGLRenderer({antialias:true});r.setPixelRatio(Math.min(2,devicePixelRatio||1));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;el.appendChild(r.domElement);W.r=r;
  const sc=new T.Scene();W.skyD=C3(0xbfe3ff);W.skyN=C3(0x0d1a33);sc.background=C3(0xbfe3ff);sc.fog=new T.Fog(0xbfe3ff,75,160);W.sc=sc;
  W.winD=C3(0x3a3320);W.winN=C3(0xffcf6a);W.wm=new T.MeshLambertMaterial({color:0xfff6d8,emissive:0x3a3320});
  W.cam=new T.PerspectiveCamera(40,1,.1,300);
  W.hemi=new T.HemisphereLight(0xffffff,0x5a8a4a,.75);sc.add(W.hemi);
  const sun=new T.DirectionalLight(0xfff3dd,.85);sun.position.set(14,26,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:100});sc.add(sun);W.sun=sun;
  const gr=new T.Mesh(new T.PlaneGeometry(300,300),mat(0x5cae47));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;sc.add(gr);W.ground=gr;
  W.plat=box(27,.18,27,0xcfc6b0,0,.09,0,false);sc.add(W.plat);
  [[0,14.2,30,1.6],[0,-14.2,30,1.6],[14.2,0,1.6,28.4],[-14.2,0,1.6,28.4]].forEach(([x,z,w,d])=>sc.add(box(w,.06,d,0x4a4f55,x,.03,z,false)));
  W.tiles=[];for(let i=0;i<100;i++){const[x,z]=tilePos(i),m=box(2.2,.1,2.2,(i+Math.floor(i/10))%2?0x6cc24a:0x62b847,x,.2,z,false);m.userData.i=i;m.userData.k=i;W.tiles.push(m);sc.add(m)}
  W.signs=[];W.deco=new T.Group();sc.add(W.deco);
  for(let k=0;k<46;k++){const ang=k/46*Math.PI*2+.05,rad=27+(k%3)*1.8,x=Math.cos(ang)*rad*1.1,z=Math.sin(ang)*rad;
   const t=new T.Group();t.add(box(.2,.7,.2,0x7b4620,0,.35,0));t.add(meshAt(new T.ConeGeometry(.6+(k%2)*.2,1.6,8),mat(k%4?0x2f8a3a:0x3fa34a),0,1.35,0));t.position.set(x,0,z);sc.add(t)}
  for(let k=0;k<28;k++){const ang=k/28*Math.PI*2+.1,rad=66+(k%4)*4,h=5+((k*7)%9)*1.8;sc.add(box(3+(k%3),h,3,[0x9fb3c8,0xb7c4d4,0x8ea3ba][k%3],Math.cos(ang)*rad,h/2,Math.sin(ang)*rad,false))}
  W.clouds=[];for(let k=0;k<7;k++){const c=new T.Group();for(let j=0;j<3;j++)c.add(meshAt(new T.SphereGeometry(1.2+j*.3,12,8),new T.MeshLambertMaterial({color:0xffffff}),j*1.4-1.4,0,0,false));c.scale.set(1,.55,.8);c.position.set(-40+k*13,14+(k%3)*2,-20+(k*17)%40);sc.add(c);W.clouds.push(c)}
  Object.keys(LANDS).forEach(k=>{const g=mkLand(k);sc.add(g);W.lands[k]=g});
  W.home=mkHome();sc.add(W.home);
  W.ray=new T.Raycaster();W.mouse=new T.Vector2();
  const cv=r.domElement,pts=new Map();let down=null,pinch=0;
  cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);down={x:e.clientX,y:e.clientY,m:0};W.drag=1;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);
   if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)W.dist=Math.min(70,Math.max(12,W.dist*(pinch/d)));pinch=d;if(down)down.m=99;return}
   if(down){const dx=e.clientX-down.x,dy=e.clientY-down.y;down.m+=Math.abs(dx)+Math.abs(dy);W.yaw-=dx*.008;W.pitch=Math.min(1.3,Math.max(.32,W.pitch+dy*.006));down.x=e.clientX;down.y=e.clientY}
   else{const d=pick3D(e);hover3D(d&&d.i!==undefined?d.i:-1);cv.style.cursor=d?'pointer':'grab'}});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=0;const m=down?down.m:99;down=null;W.drag=0;if(e.type==='pointerup'&&m<8)onPick(pick3D(e))};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();W.dist=Math.min(70,Math.max(12,W.dist+e.deltaY*.02))},{passive:false});
  const ctl=document.createElement('div');ctl.className='wctl';ctl.innerHTML='<button class="btn alt" data-act="rot" data-v="-1" aria-label="Rotate left">⟲</button><button class="btn alt" data-act="rot" data-v="1" aria-label="Rotate right">⟳</button><button class="btn alt" data-act="zoom" data-v="-1" aria-label="Zoom in">+</button><button class="btn alt" data-act="zoom" data-v="1" aria-label="Zoom out">−</button><button class="btn alt" data-act="view" aria-label="Reset view">⌂</button>';el.appendChild(ctl);
  W.ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h);W.cam.aspect=w/h;W.cam.updateProjectionMatrix()});W.ro.observe(el);
  requestAnimationFrame(loop3D);return true}
 catch(err){console.warn('3D unavailable',err);W={on:false};return false}}
function pick3D(e){const rc=W.r.domElement.getBoundingClientRect();W.mouse.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1);W.ray.setFromCamera(W.mouse,W.cam);
 const objs=[...Object.values(W.bub).map(b=>b.m),...Object.values(W.blds).map(b=>b.g),...Object.values(W.lands),...W.tiles];if(W.home.visible)objs.push(W.home);
 const hits=W.ray.intersectObjects(objs,true);for(const h of hits){let o=h.object;while(o&&o.userData.i===undefined&&o.userData.collect===undefined&&o.userData.land===undefined)o=o.parent;if(o&&(o.visible!==false))return o.userData}return null}
function hover3D(i){if(W.hov===i)return;W.hov=i;W.tiles.forEach(t=>t.material.emissive.setHex(t.userData.i===i?0x334411:0))}
function focus(x,z){if(W.on){W.goal.x=x;W.goal.z=z}}
function onPick(d){if(!d)return;snd('click');
 if(d.collect!==undefined)return collect(d.collect);
 if(d.land){const L=LANDS[d.land];if(L)focus(L.x*.4,L.z*.4);return landAct(d.land)}
 if(d.i!==undefined){const[x,z]=tilePos(d.i);focus(x*.5,z*.5);if(S.phase==='hq'){if(!plotOpen(d.i)&&!S.b.some(b=>b.i===d.i)){LM={k:'land',c:cityOf(d.i),p:parcelOf(d.i)};return renderModal()}return A.tile(String(d.i))}
  toast(S.phase==='intro'?'Pick what you will build below, then start your company.':S.phase==='over'?'Start a new game to build again.':'Campus plots unlock at ₹1 crore ARR. For now you work from home.')}}
function landAct(k){const ph=S.phase;if(ph==='intro')return toast('Start your company first. It all begins in the little house.');if(ph==='over')return toast('Start a new game to play again.');
 if(k==='home'){const b=$('#below');if(b)b.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});return}
 if(k==='gov')return A.playbook();
 if(ph!=='hq')return toast({vc:'Investors take meetings once you cross ₹1 crore ARR and finish your paperwork.',rival:'Rivals will notice you once you have a campus.',rail:'Expand to new cities once you have a campus.'}[k]);
 if(k==='vc')return send({type:'pitch'});
 if(S.clock<S.cd)return toast(`Your team needs ${Math.ceil(S.cd-S.clock)}s before the next big move`);
 if(k==='rival')return A.attackMenu();
 if(k==='rail')return A.cityMenu()}
function roster(){const r=['founder'];if(S.phase==='hq'||S.phase==='over'&&S.b.length){Object.keys(ROLES).forEach(k=>{for(let i=0;i<st(k);i++)r.push(k)})}else for(let i=0;i<S.team;i++)r.push('eng');return r.slice(0,28)}
function applySkin(id){const k=SKIN[id]?id:'classic';if(W.skin===k)return;W.skin=k;const P=SKIN[k];W.skinP=P;W.skyD=C3(P.sky);W.ground.material.color.setHex(P.ground);W.plat.material.color.setHex(P.plat);W.tkey='';
 while(W.deco.children.length)W.deco.remove(W.deco.children[0]);
 if(P.lights){const cols=P.lights===2?[0x00e5ff,0xff3df2,0x7c4dff]:[0xffc928,0xff9933,0xff5e5e,0xfff3a0];for(let k=0;k<96;k++){const a=k/96*Math.PI*2,r=13.9,x=Math.max(-13.6,Math.min(13.6,Math.cos(a)*r*1.4)),z=Math.max(-13.6,Math.min(13.6,Math.sin(a)*r*1.4));W.deco.add(meshAt(new THREE.SphereGeometry(.11,8,6),new THREE.MeshBasicMaterial({color:cols[k%cols.length]}),x,.45,z,false))}}
 if(P.rain){const g=new THREE.BufferGeometry(),n=1400,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*70;pos[i*3+1]=Math.random()*30;pos[i*3+2]=(Math.random()-.5)*70}g.setAttribute('position',new THREE.BufferAttribute(pos,3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xcfe3ff,size:.12,transparent:true,opacity:.7}));pts.userData.rain=1;W.deco.add(pts)}}
function syncLand(campus){const c=vcity(),key=vci()+'|'+campus+'|'+JSON.stringify(S.land||{})+'|'+W.skin;if(W.tkey===key)return;W.tkey=key;const P=W.skinP||SKIN.classic,has=(S.cities||[]).length>0;
 W.tiles.forEach(t=>{const k=t.userData.k,i=vci()*PLOT+k,open=has?plotOpen(i):ringOf(k)<=2;t.userData.i=i;t.userData.locked=!open;t.material.color.setHex(open?((k+Math.floor(k/10))%2?P.t1:P.t2):((k+Math.floor(k/10))%2?0x9a8762:0x8e7b57));t.position.y=open?.2:.16});
 W.signs.forEach(s=>W.sc.remove(s));W.signs=[];if(!campus)return;
 parcels(c).filter(p=>!landOwned(c).includes(p)).forEach(p=>{let x=0,z=0,n=0;for(let k=0;k<100;k++){const i=vci()*PLOT+k;if(parcelOf(i)===p){const[a,b]=tilePos(k);x+=a;z+=b;n++}}if(!n)return;
  const g=new THREE.Group();g.add(box(.08,1.1,.08,0x5a3a1a,0,.55,0));const lb=label('For sale','#8a5a2b','#fff8e6',.42);lb.position.set(0,1.35,0);g.add(lb);g.position.set(x/n,.2,z/n);W.sc.add(g);W.signs.push(g)})}
function sync3D(){if(!W.on)return;const T=THREE,ph=S.phase,campus=ph==='hq'||(ph==='over'&&S.b.length>0);
 applySkin(ME&&ME.wallet?ME.wallet.skin:'classic');syncLand(campus);
 W.home.visible=!campus;setLandmark(ph==='intro'?(($('#ct')||{}).value||'Bengaluru'):campus?vcity():S.city);
 const want=done('incorp')&&!campus&&ph!=='intro'?S.co:'';if(W.homeTxt!==want){if(W.homeSign){W.home.remove(W.homeSign);W.homeSign=null}if(want){W.homeSign=label(want,'#8a5a2b','#fff8e6',.45);W.homeSign.position.set(0,2.6,0);W.home.add(W.homeSign)}W.homeTxt=want}
 const seen={};(campus?S.b.filter(b=>Math.floor(b.i/PLOT)===vci()):[]).forEach(b=>{seen[b.i]=1;const key=b.t+'|'+b.lvl+'|'+(b.up?1:0)+'|'+goods(),cur=W.blds[b.i];
  if(!cur||cur.key!==key){if(cur)W.sc.remove(cur.g);const g=mkBld(b);if(W.synced&&!RM){g.userData.pop=0;g.scale.set(.6,.6,.6)}W.sc.add(g);W.blds[b.i]={g,key}}
  const p=ph==='hq'&&b.lvl&&!b.up?prod(b):null,full=p&&b.s>=p.c*.2,bb=W.bub[b.i];
  if(full&&!bb){const m=p.u==='₹'?meshAt(new T.CylinderGeometry(.34,.34,.09,24),mat(0xffc928,{emissive:0x664400}),0,0,0):meshAt(new T.SphereGeometry(.3,16,12),mat(0xff7ac0,{emissive:0x551133}),0,0,0);
   const[x,z]=tilePos(b.i),y=bh(b)+1.6;m.position.set(x,y,z);m.userData={collect:b.i,y,coin:p.u==='₹'};W.sc.add(m);W.bub[b.i]={m}}
  else if(!full&&bb){W.sc.remove(bb.m);delete W.bub[b.i]}});
 Object.keys(W.blds).forEach(i=>{if(!seen[i]){W.sc.remove(W.blds[i].g);delete W.blds[i]}});
 Object.keys(W.bub).forEach(i=>{if(!seen[i]){W.sc.remove(W.bub[i].m);delete W.bub[i]}});
 const ro=roster(),rk=ro.join(',');if(rk!==W.wkey){W.walkers.forEach(w=>W.sc.remove(w));W.walkers=ro.map(r=>{const w=mkWalker(ROLECOL[r]);W.sc.add(w);return w});W.wkey=rk}
 const nc=ph==='intro'?3:3+Math.min(12,Math.floor(Math.log10(S.users+1)*2.6));while(W.cars.length<nc){const c=mkCar(W.cars.length);W.sc.add(c);W.cars.push(c)}while(W.cars.length>nc)W.sc.remove(W.cars.pop());
 const g=GOALS[S.goal];const mk={gov:(ph==='garage'||ph==='hq')&&dueList().length>0,vc:ph==='hq'&&!!g&&mrr()>=g.at&&(!g.hq||hqL()>=g.hq),rival:ph==='hq'&&S.clock>=S.cd,rail:ph==='hq'&&S.clock>=S.cd&&cityOpts().length>0};
 Object.keys(mk).forEach(k=>{W.lands[k].userData.mark.visible=mk[k]});
 W.night=ph==='over'&&(S.end==='broke'||S.end==='burnout');W.auto=ph==='intro'||ph==='over';W.celeb=ph==='over'&&(S.end==='ipo'||S.end==='acq');W.synced=true}
function confetti(x=0,z=0,n=110){if(!W.on||RM)return;const T=THREE,cols=[0xff9933,0xffffff,0x138808,0xffc928,0xff7ac0,0x4f8ff7],geo=new T.BoxGeometry(.14,.14,.04),ps=[];
 for(let i=0;i<n;i++){const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:cols[i%cols.length]}));m.position.set(x+(Math.random()-.5)*2,2+Math.random()*2,z+(Math.random()-.5)*2);m.userData.v=[(Math.random()-.5)*7,5+Math.random()*7,(Math.random()-.5)*7];W.sc.add(m);ps.push(m)}
 let life=4.5;W.fx.push(dt=>{life-=dt;ps.forEach(m=>{const v=m.userData.v;v[1]-=9*dt;m.position.x+=v[0]*dt;m.position.y=Math.max(.25,m.position.y+v[1]*dt);m.position.z+=v[2]*dt;m.rotation.x+=dt*5;m.rotation.y+=dt*3});if(life<=0){ps.forEach(m=>W.sc.remove(m));return false}return true})}
function raidFx(ok,name){if(!W.on)return;const T=THREE,g=new T.Group(),b=meshAt(new T.SphereGeometry(1,20,14),mat(0xe8504a),0,0,0);b.scale.set(2.6,1,1);g.add(b);g.add(box(1.2,.35,.5,0x333333,0,-1.1,0));
 const lb=label(name+': cashback!','#e8504a','#ffffff',.6);lb.position.set(0,1.7,0);g.add(lb);g.position.set(-34,9,-4);W.sc.add(g);
 let t=0,dome=null,fl=false;W.fx.push(dt=>{t+=dt;g.position.x=-34+t*(RM?20:11);g.position.y=9+Math.sin(t*2)*.3;
  if(!fl&&t>2.9){fl=true;dome=meshAt(new T.SphereGeometry(11,32,16,0,Math.PI*2,0,Math.PI/2),new T.MeshBasicMaterial({color:ok?0x4fb3ff:0xff4d4d,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide}),0,0,0,false);W.sc.add(dome);if(!ok&&!RM)W.shake=1}
  if(dome){dome.material.opacity-=dt*.25;if(dome.material.opacity<=0){W.sc.remove(dome);dome=null}}
  if(t>6.5){W.sc.remove(g);if(dome)W.sc.remove(dome);return false}return true})}
function loop3D(t){if(!W.on)return;if(!W.el.isConnected){W.on=false;try{W.ro.disconnect();W.r.dispose()}catch(e){}return}requestAnimationFrame(loop3D);
 const dt=Math.min(.1,W.last?(t-W.last)/1000:.016);W.last=t;
 const ph=(t/1000%120)/120,a=ph*Math.PI*2;let d=Math.max(0,Math.min(1,Math.sin(a)*1.6+.45));if(W.skinP&&W.skinP.night)d=Math.min(d,.22);if(W.night)d=.08;
 W.sun.intensity=.15+.75*d;W.hemi.intensity=.3+.5*d;W.sun.position.set(Math.cos(a)*24,6+Math.max(0,Math.sin(a))*22,10);
 W.sc.background.copy(W.skyN).lerp(W.skyD,d);W.sc.fog.color.copy(W.sc.background);W.wm.emissive.copy(W.winD).lerp(W.winN,1-d);
 if(W.auto&&!W.drag&&!RM)W.yaw+=dt*.07;
 W.tgt.x+=(W.goal.x-W.tgt.x)*Math.min(1,dt*3);W.tgt.z+=(W.goal.z-W.tgt.z)*Math.min(1,dt*3);
 Object.values(W.bub).forEach(({m})=>{m.position.y=m.userData.y+(RM?0:Math.sin(t/330+m.userData.collect)*.15);if(m.userData.coin)m.rotation.set(Math.PI/2,0,RM?0:t/400)});
 Object.values(W.blds).forEach(({g})=>{const u=g.userData;if(u.pop!==undefined&&u.pop<1){u.pop=Math.min(1,u.pop+dt*2.5);const p=u.pop,s=.6+.4*(1+2.7*Math.pow(p-1,3)+1.7*Math.pow(p-1,2));g.scale.set(s,s,s)}
  if(!RM)g.children.forEach(c=>{if(c.userData.spin)c.rotation.y=t/1250;if(c.userData.flag)c.rotation.y=Math.sin(t/450)*.25})});
 Object.values(W.lands).forEach(g=>{const mk=g.userData.mark;if(mk.visible)mk.position.y=mk.userData.by+(RM?0:Math.sin(t/250)*.25)});
 if(!RM){W.walkers.forEach(w=>stepWalker(w,dt));W.cars.forEach(c=>{c.userData.p+=c.userData.v*dt;const[x,z,an]=roadPt(c.userData.p);c.position.set(x,0,z);c.rotation.y=-an});W.clouds.forEach(c=>{c.position.x+=dt*.6;if(c.position.x>60)c.position.x=-60})}
 if(W.celeb){W.celeb+=dt;if(W.celeb>3.5){W.celeb=1;confetti((Math.random()-.5)*8,(Math.random()-.5)*6,60)}}
 W.fx=W.fx.filter(f=>f(dt));
 if(W.skinP&&W.skinP.rain&&!RM)W.deco.children.forEach(o=>{if(o.userData.rain){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*22;if(y<0)y=30;a.setY(i,y)}a.needsUpdate=true}});
 const sh=W.shake>0?(W.shake=Math.max(0,W.shake-dt*1.4),(Math.random()-.5)*W.shake):0;
 W.cam.position.set(W.tgt.x+W.dist*Math.cos(W.pitch)*Math.sin(W.yaw)+sh,W.dist*Math.sin(W.pitch),W.tgt.z+W.dist*Math.cos(W.pitch)*Math.cos(W.yaw)+sh);W.cam.lookAt(W.tgt.x,0,W.tgt.z);
 W.r.render(W.sc,W.cam)}


/* ---------- drawing ---------- */
function sprite(t,l){const[a,b]=B[t].col,h=t==='hq'?44+l*4:26+Math.min(l,7)*5,top=80-h,lt=Math.max(l,1);
 let w='';for(let r=0;r<Math.min(lt,5);r++){const y=top+6+r*7;if(y>70)break;w+=`<rect x="24" y="${y}" width="8" height="4" rx="1" fill="#fff" opacity=".55"/><rect x="48" y="${y}" width="8" height="4" rx="1" fill="#fff" opacity=".55"/>`}
 const flag=t==='hq'?`<path d="M40 ${top-8}v-20" stroke="#5a3a1a" stroke-width="2"/><path d="M40 ${top-28}h14v4h-14z" fill="#ff9933"/><path d="M40 ${top-24}h14v4h-14z" fill="#fff"/><path d="M40 ${top-20}h14v4h-14z" fill="#138808"/>`:'';
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="52" cy="84" rx="38" ry="9" fill="#000" opacity=".2"/>${l===0?'<path d="M20 80h60M26 80V50M74 80V50M20 56h60" stroke="#c98a3e" stroke-width="4" fill="none"/>':`
 <path d="M62 ${top}L80 ${top-8}V72L62 80Z" fill="${b}"/><rect x="18" y="${top}" width="44" height="${h}" rx="2" fill="${a}"/>
 <path d="M18 ${top}L36 ${top-8}H80L62 ${top}Z" fill="${a}"/><path d="M18 ${top}L36 ${top-8}H80L62 ${top}Z" fill="#fff" opacity=".35"/>
 <rect x="18" y="${top}" width="44" height="2" fill="#fff" opacity=".5"/>${w}<rect x="34" y="68" width="12" height="12" rx="2" fill="#000" opacity=".3"/>
 <circle cx="71" cy="${top+14}" r="8" fill="#fff" opacity=".9"/><text x="71" y="${top+17.5}" font-family="Lilita One,sans-serif" font-size="${bglyph(t).length>2?6:10}" text-anchor="middle" fill="${b}">${esc(bglyph(t))}</text>${flag}`}</svg>`}

/* ---------- sound ---------- */
const SND={on:true,ctx:null};try{SND.on=localStorage.getItem('pinkslip-sound')!=='off'}catch(e){}
function snd(kind){if(!SND.on)return;try{SND.ctx=SND.ctx||new(window.AudioContext||window.webkitAudioContext)();const c=SND.ctx,seq={click:[[660,.04]],coin:[[988,.07],[1319,.12]],build:[[523,.08],[659,.08],[784,.14]],bad:[[220,.16],[165,.22]],raid:[[330,.12],[247,.12],[330,.12],[247,.2]],win:[[523,.1],[659,.1],[784,.1],[1047,.3]],ok:[[784,.08],[1047,.12]]}[kind]||[];
 let t=c.currentTime;seq.forEach(([f,d])=>{const o=c.createOscillator(),g=c.createGain();o.type=kind==='raid'||kind==='bad'?'sawtooth':'triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(kind==='click'?.05:.12,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.02);t+=d*.9})}catch(e){}}


function fxChips(fx){const L={cash:v=>(v>0?'+':'')+money(v),users:v=>sgn(fmt(v))+' '+U(),usersPct:v=>sgn(v)+'% '+U(),cashPct:v=>sgn(v)+'% cash',hype:v=>sgn(v)+' hype',morale:v=>sgn(v)+' morale',team:v=>'+'+v+' teammate',own:v=>v+'% ownership',llp:()=>'Registered as LLP',layoff:()=>'10% of staff let go'};
 return '<div class="fx">'+Object.keys(fx).map(k=>`<span class="${fx[k]<0||k==='layoff'?'neg':''}">${L[k](fx[k])}</span>`).join('')+'</div>'}

function pxChart(){const h=(S.pxHist||[]).slice(-60);if(h.length<2)return '';const W2=300,H2=60,mx=Math.max(...h),mn=Math.min(...h),rg=Math.max(1e-6,mx-mn),pts=h.map((v,i)=>`${(i/(h.length-1)*W2).toFixed(1)},${(H2-4-(v-mn)/rg*(H2-10)).toFixed(1)}`).join(' '),up=h[h.length-1]>=h[0];
 return `<svg class="spark" viewBox="0 0 ${W2} ${H2}" preserveAspectRatio="none" role="img" aria-label="Share price trend"><polyline points="${pts}" fill="none" stroke="${up?'#2e9e5b':'#e8504a'}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`}
function spark(){const h=(S.hist||[]).slice(-24).map(v=>v*12);if(h.length<2)return '<p class="muted">Your growth chart starts after month one.</p>';
 const W2=300,H2=70,mx=Math.max(...h,1),pts=h.map((v,i)=>`${(i/(h.length-1)*W2).toFixed(1)},${(H2-4-v/mx*(H2-10)).toFixed(1)}`).join(' ');
 return `<svg class="spark" viewBox="0 0 ${W2} ${H2}" preserveAspectRatio="none" role="img" aria-label="ARR over the last ${h.length} months"><polyline points="${pts}" fill="none" stroke="#e8504a" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
 <div class="stat2"><div><span class="muted">MoM growth</span><b>${pctS(mom())}</b></div><div><span class="muted">YoY growth</span><b>${pctS(yoy())}</b></div></div>`}


function hofHTML(){const l=HOF||[];
 if(!l.length)return `<h3>Hall of fame</h3><p class="muted">No finished runs yet. Yours could be the first.</p>`;
 return `<h3>Hall of fame</h3><table class="hof"><thead><tr><th>Founder</th><th>Result</th><th class="num">Stake value</th><th class="num">Peak ARR</th></tr></thead><tbody>${l.slice(0,10).map(r=>`<tr><td><b>${esc(str(r.display_name,24))}</b><br><span class="muted">${esc(str(r.company,24))} · ${esc(str(r.city,20))}</span></td><td>${esc(ENDN[r.ending]||'')}</td><td class="num">${money(+r.worth||0)}</td><td class="num">${money(+r.peak_arr||0)}</td></tr>`).join('')}</tbody></table>`}
function badgesHTML(own){const all=new Set(S.ach||[]);return `<div class="badges">${ACH.map(a=>{const got=own?(S.ach||[]).includes(a.id):all.has(a.id);return `<div class="badge ${got?'got':''}"><b>${esc(a.n)}</b><span>${esc(a.d)}</span></div>`}).join('')}</div>`}

/* ---------- cities ---------- */
function cityInfoHTML(c){const p=CITYP[c]||{},pc=v=>(v>=1?'+':'−')+Math.round(Math.abs(v-1)*100)+'%',af=Object.entries(p.aff||{}).map(([k,v])=>`${(SECTORS.find(x=>x.id===k)||{}).name} +${Math.round(v*100)}% growth`);
 return `<b class="lil" style="font-size:18px">${esc(c)}, ${esc(p.st||'')}</b><p>${esc(p.note||'')}</p><div class="fx">${p.sal?`<span class="${p.sal>1?'neg':''}">Salaries ${pc(p.sal)}</span><span class="${p.ops>1?'neg':''}">Rent and operations ${pc(p.ops)}</span><span class="${p.arpu<1?'neg':''}">Customer spend ${pc(p.arpu)}</span>${p.pitch?`<span>Investor access +${p.pitch}</span>`:''}`:''}<span>Language: ${esc(p.lang||'')}</span><span>Professional tax: ${p.pt?'yes':'no'}</span>${af.map(a=>`<span>${esc(a)}</span>`).join('')}</div>${p.prog?`<p class="muted">State support: ${esc(p.prog)}</p>`:''}`}
/* ---------- finances ---------- */
const lastRec=()=>S.fin.months[S.fin.months.length-1];
const nm=v=>`<span class="${v<0?'neg':''}">${money(v)}</span>`;
function liveRec(){const c=S.fin.cur,o=Math.round(S.cash-c.start-c.raised-(c.rev-c.sal-c.ops)),rev=Math.round(c.rev),sal=Math.round(c.sal),ops=Math.round(c.ops);return{m:today()+' so far',rev,sal,ops,other:o,ebitda:rev-sal-ops,pbt:rev-sal-ops+o,tax:0,net:rev-sal-ops+o}}
function plTable(r){const rows=[['Revenue',r.rev],['Salaries',-r.sal],['Operations (rent, servers, delivery, tools)',-r.ops],['Operating profit (EBITDA)',r.ebitda,1],['One-off items (events, buildings, hiring, filings, fines)',r.other],['Profit before tax',r.pbt,1],['Income tax',-r.tax],['Net profit',r.net,2]];
 return `<table class="pl"><caption>${esc(r.m)}</caption><tbody>${rows.map(([k,v,b])=>`<tr class="${b===2?'tot':b?'sub':''}"><td>${k}</td><td class="num">${nm(v)}</td></tr>`).join('')}</tbody></table>`}
function finMini(){const r=lastRec();if(!r)return '';return `<div class="finmini"><div><span class="muted">${esc(r.m)} revenue</span><b>${money(r.rev)}</b></div><div><span class="muted">Net profit</span><b class="${r.net<0?'neg':''}">${money(r.net)}</b></div><button class="btn alt sm" data-act="fin">Finances</button></div>`}
function finHTML(){const f=S.fin,ms=f.months.slice(-12).reverse(),r=S.phase==='hq'?liveRec():lastRec(),last=lastRec(),[gr,gn]=GSTR[S.sector]||[18,''],
 burn=last&&last.net<0?-last.net:0,run=burn?S.cash/burn:null,fys=Object.keys(f.fys).sort().reverse(),curFy=fyOf(S.mi),fyc=f.fys[curFy]||{rev:0,pbt:0,gst:0},inputCr=Math.round((fyc.gst||0)*.35);
 return `<h2>Finances</h2><p class="muted">${esc(S.co)} · founded ${esc(dstr(0))} · India's financial year runs April to March.</p>
 <div class="stat2"><div><span class="muted">Cash in bank</span><b>${money(S.cash)}</b></div><div><span class="muted">${burn?'Monthly burn':'Last month'}</span><b class="${burn?'neg':''}">${burn?money(burn):last?money(last.net)+' profit':'—'}</b></div>
  <div><span class="muted">Runway</span><b>${run==null?(last?'Profitable':'—'):run>=99?'99+ months':run.toFixed(1)+' months'}</b></div><div><span class="muted">Losses carried forward</span><b>${money(f.loss)}</b></div></div>
 ${r?plTable(r):'<p>Your first month is still running. The P&amp;L appears after month one.</p>'}
 ${ms.length?`<h3 style="margin-top:14px">Last ${ms.length} months</h3><div class="scroll"><table class="pl wide"><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Costs</th><th class="num">Net profit</th><th class="num">Margin</th></tr></thead><tbody>${ms.map(x=>`<tr><td>${esc(x.m)}</td><td class="num">${money(x.rev)}</td><td class="num">${money(x.sal+x.ops)}</td><td class="num">${nm(x.net)}</td><td class="num">${x.rev>0?Math.round(x.net/x.rev*100)+'%':'—'}</td></tr>`).join('')}</tbody></table></div>`:''}
 ${fys.length?`<h3 style="margin-top:14px">By financial year</h3><div class="scroll"><table class="pl wide"><thead><tr><th>Year</th><th class="num">Revenue</th><th class="num">Profit before tax</th><th class="num">Income tax</th><th class="num">GST collected</th></tr></thead><tbody>${fys.map(k=>{const y=f.fys[k];return `<tr><td>${k}${y.closed?'':' <span class="muted">(so far)</span>'}</td><td class="num">${money(y.rev)}</td><td class="num">${nm(y.pbt)}</td><td class="num">${y.closed?money(y.tax):'—'}</td><td class="num">${money(y.gst)}</td></tr>`}).join('')}</tbody></table></div>`:''}
 <h3 style="margin-top:14px">How tax works here</h3>
 <dl class="reg"><dt>GST: ${gr}% on your sales</dt><dd>${esc(gn)} You add GST to customer bills and pay it to the government in your GST returns, minus the input tax credit on GST you paid to suppliers. It passes through you, so it is not your revenue. This ${esc(curFy)}: about ${money(fyc.gst||0)} collected; if roughly ${money(inputCr)} comes back as input credit, about ${money((fyc.gst||0)-inputCr)} goes to the government.</dd>
 <dt>Income tax: about 25.17% of profit</dt><dd>Most companies choose the 22% regime: section 200 of the Income-tax Act, 2025, which replaced section 115BAA from 1 April 2026. Add the 10% surcharge and 4% cess, and the effective rate is about 25.17%. The game charges it when each financial year closes in March, after setting off losses carried forward from earlier years. In real life companies also pay advance tax in instalments during the year.</dd>
 <dt>Startup tax holiday</dt><dd>A DPIIT-recognised startup with an Inter-Ministerial Board certificate can claim the Section 80-IAC deduction: 100% of profits for 3 consecutive years out of its first 10. That deduction isn't available under the 22% regime, so founders compare the two with their CA.</dd></dl>
 <p class="muted">Simplified for the game: rates as of November 2026 apply to every year you play, and GST is shown as pass-through. Check with a CA before relying on any figure.</p>
 <button class="btn alt" data-act="close">Close</button>`}
/* ---------- page ---------- */
function setHTML(el,h){if(!el||el._h===h)return;const keep={};el.querySelectorAll('input[id],select[id]').forEach(i=>keep[i.id]=i.value);el.innerHTML=h;el._h=h;for(const id in keep){const i=el.querySelector('#'+id);if(i&&keep[id]&&i.value!==keep[id])i.value=keep[id]}}
const chip=(k,v,cls='')=>`<span class="chip ${cls}"><small>${k}</small><span class="v">${v}</span></span>`;
function renderBar(){let h='<span class="logo">Pink Slip to IPO</span>';const ph=S.phase;
 if(ph==='garage'||ph==='hq'){const mo=mom(),yo=yoy();
  h+=chip('Cash',money(S.cash))+chip('ARR',money(arr()))+chip('MoM',pctS(mo),mo==null?'':mo>=0?'up':'down')+chip('YoY',pctS(yo),yo==null?'':yo>=0?'up':'down')+chip(goods()?'Customers':'Users',fmt(S.users)+(ph==='hq'?'<small> / '+fmt(cap())+'</small>':''))
  +`<span class="chip"><small>Morale</small><span class="meter"><i style="width:${Math.round(S.morale)}%"></i></span></span><span class="chip"><small>Hype</small><span class="meter"><i style="width:${Math.round(S.hype)}%"></i></span></span>`+(lastRec()?chip('Net profit',money(lastRec().net),lastRec().net>=0?'up':'down'):'')+chip('Date',today());
  const d=dueList().length;h+=`<span class="bbtns"><button class="btn ${d?'':'alt'} sm" data-act="playbook">Playbook${d?' · '+d+' due':''}</button><button class="btn alt sm" data-act="fin">Finances</button><button class="btn alt sm" data-act="badges">Badges ${(S.ach||[]).length}/${ACH.length}</button>`}
 else h+='<span class="bbtns">';
 if(ME&&S.phase!=='intro'){const cl=(ME.missions||[]).filter(m=>m.done&&!m.claimed).length;h+=`${ME.founder?`<span class="chip"><small>Founder</small><span class="v">Lv ${ME.founder.level}</span></span>`:''}<button class="btn ${cl?'':'alt'} sm" data-act="missions">Missions${cl?' · '+cl+' ready':''}</button><button class="btn alt sm" data-act="shop">${ME.wallet.gems} gems</button>`;if(aiAvailable&&S.aiOn)h+=`<span class="chip"><small>Wildcards</small><span class="v">${wcLeft()}</span></span>`}
 if(aiAvailable&&S.phase!=='intro')h+=`<button class="btn alt sm" data-act="aitoggle" aria-pressed="${!!S.aiOn}">AI game master: ${S.aiOn?'on':'off'}</button>`;
 h+=`<button class="btn alt sm" data-act="mute" aria-pressed="${SND.on}" aria-label="Sound">${SND.on?'Sound on':'Sound off'}</button>`;
 if(ph!=='intro')h+='<button class="btn alt sm" data-act="askReset">New game</button>';h+='</span>';
 setHTML($('#bar'),h)}
const feed=()=>`<ul class="feed">${S.log.map(l=>`<li class="${l.k}">${esc(l.m)}</li>`).join('')||'<li>Your story starts here.</li>'}</ul>`;
function shell(){if($('#shell'))return;$('#app').innerHTML=`<div class="ticker" id="ticker" aria-live="polite"></div><div id="shell" class="shell"><div class="main"><div id="sh" class="sh"></div><div class="world" id="world"><div class="hud" id="hud"></div><div class="hud2" id="hud2"></div><button class="coach" id="coach" data-act="coach" hidden></button></div><div id="below"></div></div><aside class="panel side" id="side"></aside></div>`;
 if(!init3D($('#world')))$('#world').classList.add('no3d')}
function nextStep(){const ph=S.phase;if(ph!=='garage'&&ph!=='hq')return null;const due=dueList();
 if(ph==='garage'){if(S.card==='ai_wait'||S.mv)return null;if(S.out)return['Tap "Next month" below to keep going','scroll'];if(due.length)return['Tap the Government Office: '+due[0].name+' is due','reg:'+due[0].id];return["Make this month's decision below",'scroll']}
 const ready=S.b.filter(b=>b.lvl&&!b.up&&prod(b)&&b.s>=prod(b).c*.2).length;
 if(count('shield')===0&&S.b.length<5)return['Raids are coming: tap an empty plot and build a Legal Cell','build'];
 if(ready)return['Tap the floating coins to collect','collectAll'];
 if(due.length)return['Government Office: '+due[0].name+' is due','reg:'+due[0].id];
 if(heads()===0&&!S.pend.length)return['Hire your first engineer','team'];
 const g=GOALS[S.goal];if(g&&mrr()>=g.at&&(!g.hq||hqL()>=g.hq))return[g.ipo?'Tap the VC Tower to file for your IPO':'Tap the VC Tower to pitch your '+g.n,'pitch'];
 if(S.users>=cap()*.9)return['Almost full: build or upgrade a '+bname('farm'),'build'];
 if(S.clock>=S.cd&&cityOpts().length)return['Tap the Railway Station to launch in a new city','cityMenu'];
 return['Upgrade your HQ to unlock more buildings and desks','hqup']}
function hudHTML(){const ph=S.phase;
 if(ph==='intro')return `<div class="hero"><h1>Pink Slip to IPO</h1><p>Laid off on Monday. Founder by Friday.</p></div>`;
 if(ph==='over')return '';
 const chp=chapter(),vc=ph==='hq'?vcity():S.city,vp=CITYP[vc]||{};return `${chp?`<span class="pill gold">Ch ${(S.ch||0)+1}: ${esc(chp.goal)}</span>`:''}<span class="pill">${esc(vc)}${vp.st?', '+esc(vp.st):''}${ph==='hq'?(vc===S.city?' · HQ':' · branch'):''}</span><span class="pill">${esc(today())}</span><span class="pill">Founded ${esc(dstr(0))}</span>${ph==='hq'?`<span class="pill">Trophies ${S.trophies}</span>`:''}`}
function cardPanel(){const o=S.out;
 if(S.card==='ai_wait')return `<div class="panel"><span class="tag pend">The game master is writing</span><h2 style="margin-top:6px">Something is brewing…</h2><p class="muted">This month's event is being written from your company's situation, your city and your past decisions.</p><div class="dots"><i></i><i></i><i></i></div></div>`;
 if(S.mv)return `<div class="panel"><span class="tag pend">Your move</span><h2 style="margin-top:6px">Playing it out…</h2><p>"${esc(S.mv)}"</p><div class="dots"><i></i><i></i><i></i></div></div>`;
 if(o)return `<div class="panel"><h2>${esc(dstr(S.mi-1))} report</h2><p class="muted">You chose: ${esc(o.pick)}. ${esc(o.luck||'')}</p><p style="font-size:17px">${esc(o.t)}</p>${fxChips(o.fx)}
   <div class="stat2"><div><span class="muted">New ${U()}</span><b>+${fmt(o.rep.nu)}${o.rep.churn?` <small class="muted">−${fmt(o.rep.churn)} churn</small>`:''}</b></div><div><span class="muted">Revenue</span><b>${money(o.rep.rev)}</b></div><div><span class="muted">Net profit</span><b class="${(lastRec()||{}).net<0?'neg':''}">${money((lastRec()||{}).net||0)}</b></div><div><span class="muted">MoM growth</span><b>${pctS(mom())}</b></div><div><span class="muted">YoY growth</span><b>${pctS(yoy())}</b></div></div>
   ${o.rep.pen&&o.rep.pen.length?`<div class="story warn"><b>Compliance trouble</b>${o.rep.pen.map(p=>`<p>${esc(p)}</p>`).join('')}</div>`:''}
   ${S.cash<0?'<p class="red">You are out of money.</p>':S.morale<=0?'<p class="red">You have nothing left in the tank.</p>':''}
   <button class="btn" data-act="next">${S.cash<0||S.morale<=0?'See what happened':mrr()>=GOALS[0].at&&!unlockNeeds().length?'Unlock your campus':'Next month'}</button></div>`;
 const card=cardById(S.card);if(!card)return '';
 return `<div class="panel"><span class="muted">${esc(today())} · ${esc(S.co)}, ${esc(S.city)}</span>${card.live?' <span class="tag live">Live this week</span>':card.ai?' <span class="tag pend">Written for your company</span>':card.y?' <span class="tag">Real event</span>':''}${card.live&&card.headline?`<p class="muted">In the news: ${esc(card.headline)}</p>`:''}<h2>${esc(card.title)}</h2><p style="font-size:17px">${esc(card.text)}</p>
  <div class="choices">${card.c.map((c,i)=>{const lock=c.need&&!done(c.need),first=card.c.findIndex(x=>!(x.need&&!done(x.need)));return lock?`<button class="btn locked" data-act="reg" data-v="${esc(firstMissing(c.need))}">🔒 ${esc(c.l)}<small>Locked: needs ${esc(RG(c.need).name)}. Tap to see how to get it, or pick another option.</small></button>`:`<button class="btn ${i===first?'':'alt'}" data-act="choose" data-v="${i}">${esc(c.l)}${lock?'':c.odds?`<small>Risky: about ${Math.round(c.odds*100)}% chance it works</small>`:''}</button>`}).join('')}</div>
  ${(aiAvailable&&S.aiOn)?wildcardBox('mv','move','e.g. Partner with a college fest for free sampling'):''}</div>`}
function wildcardBox(id,act,ph){const n=wcLeft();
 if(ME&&n<=0)return `<div class="mymove"><b>Wildcards</b><p class="muted">You've played all your Wildcards today. They refill tomorrow.</p><div class="row">${adsOn()&&ME.wallet.ads.wildcard>0?`<button class="btn alt" data-act="ad" data-v="wildcard">Watch an ad for a Wildcard</button>`:''}${ME.wallet.gems>=ME.prices.wildcard?`<button class="btn alt" data-act="buyWc">Buy one · ${ME.prices.wildcard} gems</button>`:''}</div></div>`;
 return `<div class="mymove"><label for="${id}">Play a Wildcard: write your own move${ME?` <span class="tag pend">${n} left today</span>`:''}</label><div class="row"><input id="${id}" type="text" maxlength="200" placeholder="${esc(ph)}"><button class="btn alt" data-act="${act}">Play Wildcard</button></div><p class="muted">The AI game master judges it against your company, your city and how you have played so far.</p></div>`}
function tickerHTML(){if(!NEWS.length)return '';return `<b>Live</b>${NEWS.slice(0,6).map(n=>`<span>${esc(n.text)}</span>`).join('')}`}
function cityTabs(){const cs=S.cities||[];return `<div class="cities maps" role="tablist" aria-label="Your city maps">${cs.map(c=>`<button class="ctab ${c===vcity()?'on':''}" role="tab" aria-selected="${c===vcity()}" data-act="goCity" data-v="${esc(c)}">${esc(c)}${c===S.city?' · HQ':''}</button>`).join('')}<button class="btn alt sm" data-act="world">India map</button><button class="btn alt sm" data-act="league">${esc(vcity())} league</button></div>`}
function worldHTML(){const W2=360,H2=400,pt=c=>{const g=GEO[c]||[20,78];return[30+(g[1]-68)/(90-68)*(W2-60),20+(32-g[0])/(32-8)*(H2-40)]},hq=pt(S.city),live=S.cities||[];
 return `<h2>Your cities</h2><p class="muted">Tap a city you're live in to travel to its map. Launch new cities from the Railway Station.</p>
 <svg viewBox="0 0 ${W2} ${H2}" class="world-map" role="img" aria-label="Your cities, by rough location"><rect x="0" y="0" width="${W2}" height="${H2}" rx="18" fill="#e8f3e2"/>
 ${live.filter(c=>c!==S.city).map(c=>{const[x,y]=pt(c);return `<path d="M${hq[0]} ${hq[1]} Q ${(hq[0]+x)/2} ${Math.min(hq[1],y)-30} ${x} ${y}" stroke="#e8504a" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`}).join('')}
 ${CITIES.map(c=>{const[x,y]=pt(c),on=live.includes(c),me=c===S.city;return `<g ${on?`data-act="goCity" data-v="${esc(c)}" style="cursor:pointer"`:''}><circle cx="${x}" cy="${y}" r="${me?10:on?8:5}" fill="${me?'#ffc928':on?'#e8504a':'#b9c6b1'}" stroke="#2f2a26" stroke-width="${on?2:1}"/><text x="${LEFTL.includes(c)?x-12:x+12}" y="${y+4}" text-anchor="${LEFTL.includes(c)?'end':'start'}" font-size="${on?13:11}" font-weight="${on?800:500}" fill="${on?'#2f2a26':'#6b7a66'}">${esc(c)}${me?' (HQ)':''}</text></g>`}).join('')}</svg>
 <p class="muted">Positions are approximate. Each city you launch gets its own map, office and land to build on.</p><button class="btn alt" data-act="close">Close</button>`}
function seasonHTML(){const c=vcity(),b=SEASON&&SEASON.city===c?SEASON:null;if(!b)return '<p>Loading this week\'s season…</p>';const hrs=Math.floor(b.endsIn/3600),d=Math.floor(hrs/24);
 const me=ME&&ME.season&&ME.season.rank&&ME.season.rank.city===c?ME.season.rank:null;
 return `<h2>${esc(c)} season · ${esc(b.season)}</h2><p class="muted">Ends in ${d?d+'d ':''}${hrs%24}h. Points come from months played, raids, rounds, city launches and quarterly beats. The top 10 in each city win gems: 100 for 1st, 60 for 2nd, 40 for 3rd, 15 for 4th to 10th.</p>${me?`<p><b>You: #${me.rank} with ${me.points} points</b></p>`:''}
 ${b.board.length?`<table class="hof"><thead><tr><th>#</th><th>Founder</th><th class="num">Points</th></tr></thead><tbody>${b.board.map((r,i)=>`<tr><td>${i+1}</td><td><b>${esc(str(r.display_name,24))}</b><br><span class="muted">${esc(str(r.company,24))}</span></td><td class="num">${r.points}</td></tr>`).join('')}</tbody></table>`:'<p>No points yet this week. Be first.</p>'}`}
function leagueHTML(){const c=vcity(),l=LEAGUE&&LEAGUE.city===c?LEAGUE.rows:null;
 return `${seasonHTML()}<h2 style="margin-top:16px">Biggest live companies in ${esc(c)}</h2>${l==null?'<p>Loading…</p>':l.length?`<table class="hof"><thead><tr><th>#</th><th>Founder</th><th class="num">Peak ARR</th></tr></thead><tbody>${l.map((r,i)=>`<tr><td>${i+1}</td><td><b>${esc(str(r.display_name,24))}</b><br><span class="muted">${esc(str(r.company,24))} · ${esc(((SECTORS.find(x=>x.id===r.sector)||{}).name)||'')}</span></td><td class="num">${money(+r.peak_arr||0)}</td></tr>`).join('')}</tbody></table>`:'<p>No one else is here yet. Claim the city.</p>'}
 ${S.mkt?`<p class="muted">${S.mkt.same} other ${esc(sec().name.toLowerCase())} ${S.mkt.same===1?'company is':'companies are'} live in ${esc(S.city)}. ${S.mkt.crowd>=.3?'The market is crowded: rivals raid harder and growth is slower.':'The market is still open.'}</p>`:''}<button class="btn alt" data-act="close">Close</button>`}
function missionsHTML(){if(!ME)return '<h2>Daily missions</h2><p>Loading…</p>';const ms=ME.missions||[];
 return `<h2>Daily missions</h2><p class="muted">New missions every day at midnight (India time). Gems buy campus skins and extra Wildcards.</p><div class="blist">${ms.map(m=>`<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(m.label)}</b><div class="prog"><i style="width:${Math.round(m.progress/m.goal*100)}%"></i></div><span class="muted">${m.progress} / ${m.goal} · ${m.gems} gems</span></div>${m.claimed?'<span class="tag ok">Claimed</span>':`<button class="btn" data-act="claim" data-v="${esc(m.id)}" ${m.done?'':'disabled'}>Claim</button>`}</div>`).join('')||'<p>Start a company to get missions.</p>'}</div>
 <p class="muted">Streak: ${ME.wallet.streak} day${ME.wallet.streak===1?'':'s'}. Come back tomorrow to keep it going.</p><button class="btn alt" data-act="close">Close</button>`}
function shopHTML(){if(!ME)return '<h2>Shop</h2><p>Loading…</p>';const w=ME.wallet;
 return `<h2>Shop</h2><p>You have <b>${w.gems} gems</b>.</p><h3>Campus skins</h3><div class="blist">${ME.skins.map(k=>{const own=w.skins.includes(k.id),on=w.skin===k.id;return `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b class="lil" style="font-size:17px">${esc(k.name)}</b><div class="muted">${esc(k.note)}</div></div>${on?'<span class="tag ok">Equipped</span>':own?`<button class="btn alt" data-act="equip" data-v="${k.id}">Use</button>`:`<button class="btn" data-act="buySkin" data-v="${k.id}" ${w.gems<k.gems?'disabled':''}>${k.gems} gems</button>`}</div>`}).join('')}</div>
 <h3 style="margin-top:12px">Wildcards</h3><div class="row"><button class="btn alt" data-act="buyWc" ${w.gems<ME.prices.wildcard?'disabled':''}>+1 Wildcard · ${ME.prices.wildcard} gems</button>${adsOn()&&w.ads.wildcard>0?`<button class="btn alt" data-act="ad" data-v="wildcard">Free Wildcard · watch an ad</button>`:''}</div>
 <h3 style="margin-top:12px">Free gems</h3><div class="row">${adsOn()?`<button class="btn alt" data-act="ad" data-v="gems" ${w.ads.gems>0?'':'disabled'}>Watch an ad · +3 gems (${Math.max(0,w.ads.gems)} left today)</button>`:''}<button class="btn alt" data-act="missions">Daily missions</button></div>
 <h3 style="margin-top:12px">Gem packs</h3><p class="muted">${w.payments?'Coming soon.':'Gem packs are coming soon.'}</p><button class="btn alt" data-act="close">Close</button>`}
function pvpHTML(){if(!PVP)return '<h2>Raid a real founder</h2><p class="muted">Finding founders near your trophy count…</p>';
 const a=attackP(),row=(t,act,v)=>{const def=Math.max(5,t.defense||0),pc=Math.round(Math.max(.15,Math.min(.85,a/(a+def)))*100),cost=100000+def*4000;return `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b class="lil" style="font-size:17px">${esc(t.co)}</b> <span class="muted">${esc(t.name)}${t.city?' · '+esc(t.city):''}</span><div class="muted">${t.trophies!=null?t.trophies+' trophies · ':''}defence ${def} · about ${pc}% to win</div></div><button class="btn" data-act="${act}" data-v="${esc(String(v))}" ${S.cash<cost?'disabled':''}>${money(cost)}</button></div>`};
 return `<h2>Raid a real founder</h2><p class="muted">Win to take a slice of their cash and trophies. They'll see it next time they play, and can take revenge.</p>
 ${PVP.revenge.length?`<h3>Revenge</h3><div class="blist">${PVP.revenge.map(r=>row({co:r.co,name:r.name,defense:50},'revenge',r.id)).join('')}</div>`:''}
 <div class="blist">${PVP.targets.map(t=>row(t,'pvp',t.k)).join('')||'<p>No founders with a campus are near your level right now. Check back soon.</p>'}</div>`}
function landHTML(){const c=LM.c,p=LM.p,cost=landCost(c,p),n=Array.from({length:100},(_,k)=>k).filter(k=>parcelOf(vci()*PLOT+k)===p).length;
 return `<h2>Land for sale in ${esc(c)}</h2><p>A ${n}-plot parcel on the ${{N:'north',S:'south',E:'east',W:'west'}[p[1]]} side of your ${c===S.city?'campus':'branch'}.</p><p class="muted">Each parcel you buy makes the next one pricier. Land near the edge costs more.</p><div class="row"><button class="btn" data-act="landBuy" ${S.cash<cost?'disabled':''}>Buy for ${money(cost)}</button><button class="btn alt" data-act="close">Not now</button></div>`}
const founderLvl=()=>ME&&ME.founder?ME.founder.level:1;
function founderHTML(){const f=ME&&ME.founder;if(!f)return '';
 return `<div class="story"><b class="lil" style="font-size:18px">Founder level ${f.level}${f.runs?` · ${f.runs} compan${f.runs===1?'y':'ies'} so far`:''}</b><p>${f.runs?'Every company you finish earns reputation, and your next one starts stronger.':'Finish a company (any ending) to earn reputation. Higher levels start with more money, more hype and more cities.'}${f.next?` ${f.next-f.rep} reputation to level ${f.level+1}.`:''}</p><div class="fx">${f.perks.map(p=>`<span class="${p.on?'':'neg'}" title="${esc(p.d)}">${p.on?'✓':'Lv '+p.lvl}: ${esc(p.n)}</span>`).join('')}</div></div>`}
function introHTML(){const sc=SECTORS.find(x=>x.id===sel),yrs=[];for(let y=CUR_Y;y>=2017;y--)yrs.push(y);
 return `<div class="panel"><p style="font-size:17px;margin-top:0">9:02 am: a 15-minute invite called "Quick sync". By 9:17 your badge stops working. Six years at a fintech, gone in one video call. You have ₹10 lakh from severance and savings, a laptop, and one idea you can't stop thinking about.</p>
  <p class="muted">Grow month by month to <b>₹1 crore ARR</b>, then build your campus, hire a team, raise Seed to Series C, expand city by city and list on the NSE and BSE. The <b>Founder's Playbook</b> teaches the real registrations (DSC, SPICe+, GST, FSSAI, trademarks, EPF and ESI) along the way.</p>
  <h2 style="margin-top:14px">What will you start?</h2>
  ${GROUPS.map(([g,t])=>`<h3 style="margin-top:12px">${t}</h3><div class="ideas">${SECTORS.filter(i=>i.grp===g).map(i=>`<button class="idea" data-act="idea" data-v="${i.id}" aria-pressed="${sel===i.id}"><b>${i.name}</b><span class="like">Like ${i.like}</span>${i.pitch}<div class="muted">${i.tag}</div></button>`).join('')}</div>`).join('')}
  <div class="story" id="story"><b class="lil" style="font-size:18px">Your backstory</b><p id="storyt">${esc(sc.story)}</p></div>
  <div class="form3"><div><label for="nm">Your name</label><input id="nm" type="text" maxlength="20" placeholder="Arjun"></div>
  <div><label for="co">Company name</label><input id="co" type="text" maxlength="24" placeholder="${esc(sc.co)}"></div>
  <div><label for="ct">Home city</label><select id="ct">${CITIES.map((c,i)=>`<option ${i>=6&&founderLvl()<3?'disabled':''}>${c}${i>=6&&founderLvl()<3?' (founder level 3)':''}</option>`).join('')}</select></div>
  <div><label for="yr">Founding year</label><select id="yr">${yrs.map(y=>`<option value="${y}">${y}${y===CUR_Y?' (today)':''}</option>`).join('')}</select></div></div>
  <div class="story" id="cityinfo"></div>
  <div id="founderbox"></div>
  <p class="muted">Start in an earlier year to live through real events like the GST rollout (2017), the COVID lockdown (2020), the 2021 funding boom and the 2022 funding winter. The Playbook always uses today's rules.</p>
  <div id="aiopt"></div>
  <div class="row" style="margin-top:14px"><button class="btn" data-act="start">Start from day one</button><button class="btn alt" data-act="demo">Skip to the 3D campus</button></div></div>
  <div class="panel" id="hof" style="margin-top:16px"></div>`}
function render(){if(!S)return;E.bindView(S);renderBar();shell();const ph=S.phase;$('#shell').className='shell ph-'+ph;setHTML($('#ticker'),tickerHTML());
 if(W.on){try{sync3D()}catch(e){console.warn(e)}}else setHTML($('#hud2'),'<p class="no3d-msg">3D needs WebGL, which this browser does not offer. You can still play with the buttons and lists.</p>');
 setHTML($('#hud'),hudHTML());const st=nextStep(),cb=$('#coach');if(st){cb.hidden=false;if(cb.textContent!==st[0])cb.textContent=st[0];cb.dataset.v=st[1]}else cb.hidden=true;
 if(ph==='intro'){setHTML($('#sh'),'');setHTML($('#below'),introHTML());setHTML($('#side'),'');
  {const ct=$('#ct');setHTML($('#cityinfo'),cityInfoHTML(ct?ct.value:'Bengaluru'))}setHTML($('#founderbox'),founderHTML());setHTML($('#aiopt'),aiAvailable?`<label class="toggle"><input type="checkbox" id="aion" checked> Turn on the AI game master: events react to your city and decisions, and you can play Wildcards (your own moves)</label>`:'');setHTML($('#hof'),hofHTML())}
 else if(ph==='garage'){setHTML($('#sh'),`<h2>${esc(S.co)}</h2><span class="muted">${esc(sec().name)} · ${esc(S.city)}, ${esc(cityP().st)} · founded ${esc(dstr(0))}</span><button class="btn alt sm" data-act="cityinfo">City profile</button>`);
  setHTML($('#below'),cardPanel());
  setHTML($('#side'),`${checklist()}${finMini()}<h3 style="margin-top:16px">Road to ₹1 crore ARR</h3><div class="prog"><i style="width:${Math.round(clamp(mrr()/GOALS[0].at*100))}%"></i></div><p class="muted">${money(arr())} of ₹1Cr ARR · costs ${money(burn())} a month · team of ${S.team+1} · you own ${S.own}%</p>${spark()}
   <div class="story" style="margin-top:12px"><b>Why you started</b><p>${esc(sec().story)}</p></div><h3 style="margin-top:14px">Founder's journal</h3>${feed()}`)}
 else if(ph==='hq'&&S.listed){const cd=S.clock<S.cd,ready=S.b.filter(b=>b.lvl&&!b.up&&prod(b)&&b.s>=1).length,chg=S.ipoPx?(S.px/S.ipoPx-1):0,qin=Math.max(0,Math.ceil((S.qtrAt||0)-S.clock));
  setHTML($('#sh'),`<h2>${esc(S.co)} ${isBranch()?'branch':'HQ'}, ${esc(vcity())}</h2><span class="muted">Listed on the NSE and BSE · ${esc(sec().name)} · founded ${esc(dstr(0))}</span><button class="btn alt sm" data-act="cityinfo">City profile</button>`);
  setHTML($('#hud2'),`<div class="speed" role="group" aria-label="Game speed">${[1,2,3].map(x=>`<button class="btn ${S.speed===x?'':'alt'} sm" data-act="speed" data-v="${x}" aria-pressed="${S.speed===x}">${x}×</button>`).join('')}</div>${adsOn()&&ME&&ME.wallet.ads.boost>0?`<button class="btn sm boost" data-act="ad" data-v="boost">5-min boost · ad</button>`:''}`);
  setHTML($('#below'),`${cityTabs()}<div class="cities"><span class="muted">Live in ${S.cities.length} ${S.cities.length===1?'city':'cities'}</span><span class="grow"></span>${ready?`<button class="btn sm" data-act="collectAll">Collect all · ${ready}</button>`:''}<button class="btn alt sm" data-act="bldList">Buildings</button><button class="btn alt sm" data-act="team">Hire team</button></div>`);
  setHTML($('#side'),`<h3>${esc(S.co)} on the stock exchange</h3><div class="stat2"><div><span class="muted">Share price</span><b>₹${(S.px||0).toFixed(2)}</b></div><div><span class="muted">Since IPO</span><b class="${chg<0?'neg':''}">${chg>=0?'+':''}${Math.round(chg*100)}%</b></div><div><span class="muted">Market cap</span><b>${money(S.mcap||0)}</b></div><div><span class="muted">Your stake</span><b>${money((S.mcap||0)*S.own/100)}</b></div></div>
   ${pxChart()}<p class="muted">Q${(S.qn||0)+1} results in ${qin}s · guidance ${Math.round((S.guide||0)*100)}% growth · ${S.beats||0} beat${S.beats===1?'':'s'} in a row${S.weak?' · <b style="color:var(--red)">the board is worried</b>':''}</p>
   <div class="row" style="margin-bottom:8px"><button class="btn alt" data-act="buyback">Buy back shares</button><button class="btn alt" data-act="cityMenu" ${cd?'disabled':''}>New city</button><button class="btn alt" data-act="attackMenu" ${cd?'disabled':''}>Take on a rival</button><button class="btn alt" data-act="askRetire">Retire</button></div>
   <div class="stat2"><div><span class="muted">Defence${S.cities.length>1?' in '+esc(vcity()):''}</span><b>${defense(vcity())}</b></div><div><span class="muted">Attack power</span><b>${attackP()}</b></div><div><span class="muted">Next rival raid</span><b id="rt"></b></div><div><span class="muted">${cd?'Next big move':'Builders free'}</span><b id="cdt"></b></div></div>
   ${spark()}${finMini()}<h3 style="margin-top:12px">Company feed</h3>${feed()}`);
  $('#rt').textContent=Math.max(0,Math.ceil(S.nextRaid-S.clock))+'s';$('#cdt').textContent=cd?Math.ceil(S.cd-S.clock)+'s':`${S.builders-busy()} / ${S.builders}`}
 else if(ph==='hq'){const g=GOALS[Math.min(S.goal,GOALS.length-1)],m=mrr(),pend=S.pend.length,ready=S.b.filter(b=>b.lvl&&!b.up&&prod(b)&&b.s>=1).length,cd=S.clock<S.cd;
  setHTML($('#sh'),`<h2>${esc(S.co)} ${isBranch()?'branch':'HQ'}, ${esc(vcity())}</h2><span class="muted">${esc(sec().name)} · founded ${esc(dstr(0))} · drag to look around, tap anything, tap a For sale sign to buy land</span><button class="btn alt sm" data-act="cityinfo">City profile</button>`);
  setHTML($('#hud2'),`<div class="speed" role="group" aria-label="Game speed">${[1,2,3].map(x=>`<button class="btn ${S.speed===x?'':'alt'} sm" data-act="speed" data-v="${x}" aria-pressed="${S.speed===x}">${x}×</button>`).join('')}</div>${adsOn()&&ME&&ME.wallet.ads.boost>0?`<button class="btn sm boost" data-act="ad" data-v="boost">5-min boost · ad</button>`:''}`);
  setHTML($('#below'),`${cityTabs()}<div class="cities"><span class="muted">Live in ${S.cities.length} ${S.cities.length===1?'city':'cities'}</span><span class="grow"></span>${ready?`<button class="btn sm" data-act="collectAll">Collect all · ${ready}</button>`:''}<button class="btn alt sm" data-act="bldList">Buildings</button><button class="btn alt sm" data-act="team">Hire team</button></div>`);
  setHTML($('#side'),`<h3>Next: ${g.n} at ${money(g.at*12)} ARR${g.hq?' + HQ level '+g.hq:''}</h3><div class="prog"><i style="width:${Math.round(clamp(m/g.at*100))}%"></i></div>
   <p class="muted">You own ${S.own}%${S.val?' · last valued at '+money(S.val):''}${S.uni?' · unicorn':''} · payroll ${money(payroll())}/month · ${heads()} of ${seats()} desks filled${pend?` · ${pend} serving notice`:''}</p>
   <div class="row" style="margin-bottom:8px"><button class="btn" data-act="pitch" ${m<g.at||(g.hq&&hqL()<g.hq)?'disabled':''}>${g.ipo?'File for IPO':'Pitch investors'}</button><button class="btn alt" data-act="cityMenu" ${cd?'disabled':''}>New city</button><button class="btn alt" data-act="attackMenu" ${cd?'disabled':''}>Take on a rival</button>${S.builders<3?`<button class="btn alt" data-act="builder">Builder · ${money(S.builders===1?1600000:7200000)}</button>`:''}</div>
   <div class="stat2"><div><span class="muted">Defence${S.cities.length>1?' in '+esc(vcity()):''}</span><b>${defense(vcity())}</b></div><div><span class="muted">Attack power</span><b>${attackP()}</b></div><div><span class="muted">Next rival raid</span><b id="rt"></b></div><div><span class="muted">${cd?'Next big move':'Builders free'}</span><b id="cdt"></b></div></div>
   ${spark()}${finMini()}${checklist()}<h3 style="margin-top:12px">Company feed</h3>${feed()}`);
  $('#rt').textContent=Math.max(0,Math.ceil(S.nextRaid-S.clock))+'s';$('#cdt').textContent=cd?Math.ceil(S.cd-S.clock)+'s':`${S.builders-busy()} / ${S.builders}`}
 else{const k=S.end,mc=S.mcap||0,uni=mc>=UNICORN,T={broke:['Out of runway',`The bank balance hit zero in ${today()}. Most first startups end here, and most second ones are better for it.`],
  burnout:['Burned out','You ran yourself into the ground. The idea was good; the pace was not. Rest, then go again.'],
  ipo:[S.listed?'Retired as a listed CEO':'Listed on the NSE and BSE',S.listed?`You stepped down in ${today()} after ${S.qn||0} quarter${S.qn===1?'':'s'} as a public company. Market cap: ${money(mc)}${uni?', a unicorn':''}. Your ${S.own}% stake is worth ${money(mc*S.own/100)}. Not bad for someone whose badge stopped working one Monday morning.`:`${S.co} listed at a ${S.pop>=0?S.pop+'% premium':(-S.pop)+'% discount'} in ${today()}. Market cap: ${money(mc)}${uni?', a unicorn':''}. Your ${S.own}% stake is worth ${money(mc*S.own/100)}. Not bad for someone whose badge stopped working one Monday morning.`],
  ousted:['Ousted by the board',`After two bad quarters the board voted you out of ${S.co}. Your ${S.own}% stake is still worth ${money((S.mcap||0)*S.own/100)}. Founders come back from this.`],
  acq:['Acquired!',`You sold ${S.co} for ${money(S.sold||0)} in ${today()}. Your ${S.own}% stake pays out ${money((S.sold||0)*S.own/100)}. The layoff email is now a great story at family functions.`]}[k];
  setHTML($('#hud2'),'');setHTML($('#sh'),`<h1>${T[0]}</h1>`);
  setHTML($('#below'),`<div class="panel"><p style="font-size:17px;margin-top:0">${esc(S.name)}: ${esc(T[1])}</p>${(S.epilogue||[]).length?`<div class="story"><b>Epilogue</b>${S.epilogue.map(l=>`<p>${esc(l)}</p>`).join('')}</div>`:''}
   <div class="stat2"><div><span class="muted">Founded</span><b>${esc(dstr(0))}</b></div><div><span class="muted">Peak ARR</span><b>${money(S.peak*12)}</b></div><div><span class="muted">${goods()?'Customers':'Users'}</span><b>${fmt(S.users)}</b></div><div><span class="muted">Cities</span><b>${Math.max(1,S.cities.length)}</b></div><div><span class="muted">Your ownership</span><b>${S.own}%</b></div><div><span class="muted">Registrations done</span><b>${REGS.filter(r=>rel(r)&&done(r.id)).length} / ${REGS.filter(rel).length}</b></div><div><span class="muted">Playbook quiz</span><b>${(S.quiz||[0,0])[0]} / ${(S.quiz||[0,0])[1]}</b></div><div><span class="muted">Badges this run</span><b>${(S.ach||[]).length}</b></div></div>
   ${ME&&ME.founder?`<div class="story"><b>Serial founder</b><p>You are a level ${ME.founder.level} founder with ${ME.founder.rep} reputation. Your next company starts stronger.${ME.founder.next?` ${ME.founder.next-ME.founder.rep} more reputation to reach level ${ME.founder.level+1}.`:''}</p></div>`:''}<div class="row"><button class="btn" data-act="reset">Start your next company</button><button class="btn alt" data-act="playbook">Review the Playbook</button><button class="btn alt" data-act="fin">Finances</button><button class="btn alt" data-act="badges">Badges</button></div></div>`);
  setHTML($('#side'),`<div id="hof">${hofHTML()}</div>`)}
 renderModal()}

function checklist(){const all=REGS.filter(rel),dn=all.filter(r=>done(r.id)).length,due=dueList(),next=[...due,...all.filter(r=>!done(r.id)&&!pend(r.id)&&!isDue(r))].slice(0,S.phase==='hq'?3:5);
 return `<h3>Setup checklist</h3><div class="prog"><i style="width:${dn/all.length*100}%"></i></div><p class="muted">${dn} of ${all.length} done${due.length?` · <b style="color:var(--red)">${due.length} due now</b>`:''}${all.some(r=>pend(r.id))?' · '+all.filter(r=>pend(r.id)).length+' processing':''}</p>
 <div class="clist">${next.map(r=>`<button class="citem ${isDue(r)?'due':''}" data-act="reg" data-v="${r.id}"><b>${esc(r.name)}</b><span>${isDue(r)?'Due now':esc(r.stage)}</span></button>`).join('')}</div>
 <button class="btn alt" data-act="playbook" style="margin-top:8px;font-size:16px">Open the Founder's Playbook</button>`}
function firstMissing(id,seen={}){const r=RG(id);if(!r||seen[id])return id;seen[id]=1;const m=(r.req||[]).find(x=>!done(x));if(!m)return id;if(pend(m))return m;return firstMissing(m,seen)}
function regStatus(r){return done(r.id)?['Done','ok']:pend(r.id)?[`Processing · ready ${S.reg[r.id].hq?'in '+Math.max(0,Math.ceil(S.reg[r.id].at-S.clock))+'s':'by '+dstr(S.reg[r.id].at-1)}`,'pend']:isDue(r)?['Due now','due']:['Not yet needed','']}
function renderModal(){const md=$('#modal'),sh=$('#sheet'),M=(S&&S.pending)||LM;if(!M){md.classList.remove('on');sh._h='';return}md.classList.add('on');let h='';
 if(M.k==='unlock')h=`<h2>₹1 crore ARR. Welcome to your campus.</h2><p>${esc(S.co)} has moved into a real office in ${esc(S.city)}. Now build it up like a base:</p><ul><li><b>Sales Offices</b> and <b>Marketing Towers</b> fill up over time. Tap their bubbles to collect.</li><li><b>Server Farms</b> cap how many users you can hold.</li><li>Rivals raid with cashback wars every minute or so. Build <b>Legal Cells</b>.</li><li>Upgrade <b>HQ</b> to raise every building's cap and add desks.</li><li><b>Hire a team</b>: engineers, sales, marketing, support, lawyers and a CFO. New hires serve a short notice period. Salaries come out every month.</li><li><b>Pitch investors</b> for Seed to Series C. Good answers raise your valuation; every round dilutes you.</li><li><b>Launch in new cities</b> to grow faster everywhere.</li><li>Tap the landmarks: the <b>Government Office</b> (Playbook), <b>VC Tower</b> (pitch), <b>Rival HQ</b> (take on rivals) and <b>Railway Station</b> (new cities). A gold <b>!</b> means something is waiting.</li></ul><p class="muted">Goal: ₹100 crore ARR and HQ level 5, then file for your IPO. A valuation above about ₹8,300 crore ($1 billion) makes you a unicorn.</p><button class="btn" data-act="close">Let's build</button>`;
 else if(M.k==='goal')h=`<h2>${M.g.n} closed!</h2><p>Investors wired ${money(M.raise)} at a ${money(M.v)} valuation. You now own ${S.own}%.</p>${M.v>=UNICORN?'<p><b>You are officially a unicorn.</b></p>':''}<p class="muted">Spend it on people, cities, capacity and defence. Bigger rivals are coming.</p><button class="btn" data-act="close">Back to campus</button>`;
 else if(M.k==='pitch'){const q=M.qs[M.step];h=`<span class="muted">${M.g.ipo?'IPO: DRHP and roadshow':M.g.n+' pitch'} · question ${M.step+1} of ${M.qs.length}</span><h2>${esc(q.q)}</h2><p class="muted">${M.g.ipo?'Market':'Investor'} confidence</p><div class="prog"><i style="width:${M.conf}%"></i></div>${M.notes.length?`<p class="muted">${M.notes.join(' · ')}</p>`:''}
  <div class="choices">${q.a.map((a,i)=>`<button class="btn ${i?'alt':''}" data-act="pa" data-v="${i}">${esc(a[0])}${a[2]&&a[2]!=='team'&&a[2]!=='hype'?'<small>A gamble</small>':''}</button>`).join('')}</div>`}
 else if(M.k==='pitchfail')h=`<h2>No term sheet</h2><p>Confidence ended at ${M.conf}. They liked you, but "it's a bit early for us". Grow, then try again in a minute.</p><button class="btn" data-act="close">Back to work</button>`;
 else if(M.k==='term'){const v=M.val;h=M.g.ipo?`<h2>SEBI approved. The price band is set.</h2><p>Confidence ${M.conf}. ${esc(S.co)} is valued at <b>${money(v)}</b> at the issue price. Listing day decides the rest.</p><div class="choices">${[10,20].map(p=>`<button class="btn ${p===20?'alt':''}" data-act="term" data-v="${p}">Offer ${p}% to the public<small>Raises ${money(v*p/100)}</small></button>`).join('')}</div>`
  :`<h2>Term sheet: ${money(v)} valuation</h2><p>Confidence ${M.conf}. How much of the company will you sell?</p><div class="choices">${[12,20,30].map(p=>`<button class="btn ${p===12?'':'alt'}" data-act="term" data-v="${p}">Sell ${p}%<small>Raise ${money(v*p/(100-p))} · you keep ${Math.round(S.own*(1-p/100)*10)/10}%</small></button>`).join('')}</div><button class="btn alt" style="margin-top:10px" data-act="walk">Walk away</button>`}
 else if(M.k==='team'){const full=heads()+S.pend.length>=seats();h=`<h2>Hire your team</h2><p class="muted">${heads()} of ${seats()} desks filled${S.pend.length?`, ${S.pend.length} serving notice`:''} · payroll ${money(payroll())}/month. The hiring fee covers the recruiter and a laptop. New hires join after a 30-second notice period (about 90 days in real life).</p><div class="blist">${Object.keys(ROLES).map(r=>{const R2=ROLES[r],c=hireCost(r),np=S.pend.filter(p=>p.r===r).length,dis=S.cash<c||full||(R2.max&&st(r)+np>=R2.max);
  return `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto auto"><div><b class="lil" style="font-size:17px">${rn(r)}</b> <span class="muted">×${st(r)}${np?` (+${np} joining)`:''} · ${money(R2.sal)}/mo</span><div class="muted">${R2.d}</div></div>${st(r)?`<button class="btn alt" data-act="fire" data-v="${r}" aria-label="Let one ${rn(r)} go" style="padding:6px 12px">−</button>`:'<span></span>'}<button class="btn" data-act="hire1" data-v="${r}" ${dis?'disabled':''}>${money(c)}</button></div>`}).join('')}</div><button class="btn alt" style="margin-top:12px" data-act="close">Done</button>`}
 else if(M.k==='event')h=MV?`<span class="tag pend">Your move</span><h2 style="margin-top:6px">Playing it out…</h2><p>"${esc(MV)}"</p><div class="dots"><i></i><i></i><i></i></div>`:`<span class="muted">${esc(today())}</span>${M.e.live?' <span class="tag live">Live this week</span>':M.e.ai?' <span class="tag pend">Written for your company</span>':M.e.y?' <span class="tag">Real event</span>':''}${M.e.live&&M.e.headline?`<p class="muted">In the news: ${esc(M.e.headline)}</p>`:''}<h2>${esc(M.e.title)}</h2><p style="font-size:17px">${esc(M.e.text)}</p><div class="choices">${M.e.c.map((c,i)=>`<button class="btn ${i?'alt':''}" data-act="ev" data-v="${i}">${esc(c.l)}${c.odds?`<small>Risky: about ${Math.round(c.odds*100)}% chance it works</small>`:''}</button>`).join('')}</div>${(aiAvailable&&S.aiOn)&&!M.e.c.some(c=>c.sell)?wildcardBox('emv','emove','What will you do?'):''}`;
 else if(M.k==='evout')h=`<p style="font-size:17px">${esc(M.r.luck?M.r.luck+' ':'')}${esc(M.r.t)}</p>${fxChips(M.r.fx||{})}<div class="row">${M.r.city?`<button class="btn" data-act="goCity" data-v="${esc(M.r.city)}">Travel to ${esc(M.r.city)}</button>`:''}<button class="btn ${M.r.city?'alt':''}" data-act="close">OK</button></div>`;
 else if(M.k==='build'){const bc=cityOf(M.i);h=`<h2>Build on this plot</h2><p class="muted">${esc(bc)} · builders free: ${S.builders-busy()} of ${S.builders}</p><div class="blist">${Object.keys(B).filter(t=>t!=='hq').map(t=>{const c=cost(t,1),ok=count(t,bc)<maxN(t,bc);
  return `<div class="bitem">${sprite(t,1)}<div><b class="lil" style="font-size:17px">${bname(t)}</b> <span class="muted">${count(t,bc)}/${maxN(t,bc)}</span><div class="muted">${B[t].d}</div></div><button class="btn" data-act="build" data-v="${t}" ${!ok||S.cash<c?'disabled':''}>${ok?money(c):'Max'}</button></div>`}).join('')}</div><button class="btn alt" style="margin-top:12px" data-act="close">Cancel</button>`}
 else if(M.k==='bld'){const b=S.b.find(x=>x.i===M.i);if(!b){LM=null;return renderModal()}const bc=cityOf(b.i),br=b.t==='hq'&&bc!==S.city,n=b.lvl+1,c=cost(b.t,n),p=b.lvl&&!b.up?prod(b):null,mx=n>maxL(b.t,bc);
  h=`<div class="bitem" style="border:0;padding:0">${sprite(b.t,b.lvl)}<div><h2>${bn(b)}</h2><span class="muted">${esc(bc)} · level ${b.lvl} of ${maxL(b.t,bc)}</span></div><span></span></div><p>${br?'Your office in '+esc(bc)+'. Upgrade it to build more here and defend this city from raids. It can never be bigger than your main HQ.':B[b.t].d}</p>
  ${p?`<p class="muted">Holding ${p.u==='₹'?money(b.s):fmt(b.s)+' leads'} of ${p.u==='₹'?money(p.c):fmt(p.c)} · ${p.u==='₹'?money(p.r*60)+'/min':fmt(p.r*60)+' leads/min'}</p>`:''}
  ${b.up?`<p><b>${b.lvl?'Upgrading':'Building'}…</b> ${Math.ceil(b.up-S.clock)}s left</p>`:''}
  <div class="row">${p?`<button class="btn" data-act="collect" data-v="${b.i}" ${b.s<1?'disabled':''}>Collect</button>`:''}
  ${b.up?'':`<button class="btn ${p?'alt':''}" data-act="upgrade" data-v="${b.i}" ${mx||S.cash<c?'disabled':''}>${mx?(br?'Upgrade main HQ first':b.t==='hq'?'Max level':bc!==S.city?'Upgrade the office first':'Upgrade HQ first'):`Upgrade · ${money(c)} · ${upTime(n)}s`}</button>`}
  <button class="btn alt" data-act="close">Close</button></div>`}
 else if(M.k==='attack')h=`${pvpHTML()}<h2 style="margin-top:14px">Take on a rival brand</h2><p class="muted">Your attack power is ${attackP()}. Win to pull their users and trophies. Marketers and Marketing Towers add the most power.</p><div class="blist">${M.rv.map((r,i)=>{const pc=Math.round(attackP()/(attackP()+r.p)*100);
  return `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b class="lil" style="font-size:18px">${esc(r.n)}</b><div class="muted">Power ${r.p} · about ${pc}% to win</div></div><button class="btn" data-act="attack" data-v="${i}" ${S.cash<r.cost?'disabled':''}>${money(r.cost)}</button></div>`}).join('')}</div><button class="btn alt" style="margin-top:12px" data-act="close">Not now</button>`;
 else if(M.k==='city')h=`<h2>Launch in a new city</h2><p class="muted">Every new city adds users now and speeds up growth everywhere. Strong local rivals can make a launch flop. Your attack power: ${attackP()}.</p><div class="blist">${M.rv.length?M.rv.map((r,i)=>{const a=attackP(),pc=Math.round(Math.min(.9,Math.max(.3,a/(a+r.diff)))*100);
  return `<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b class="lil" style="font-size:18px">${esc(r.n)}</b><div class="muted">${esc(r.st||'')} · Tier ${r.tier||2} · ${esc(r.lang||'')}</div><div class="muted">About +${fmt(r.gain)} ${U()}${r.vern?' (your local-language support helps)':''} · ${pc}% chance it works</div></div><button class="btn" data-act="expand" data-v="${i}" ${S.cash<r.cost?'disabled':''}>${money(r.cost)}</button></div>`}).join(''):'<p>You are live everywhere on the map.</p>'}</div><button class="btn alt" style="margin-top:12px" data-act="close">Not now</button>`;
 else if(M.k==='blist'){const ci=vci(),mine=S.b.filter(b=>Math.floor(b.i/PLOT)===ci),free=Array.from({length:100},(_,k)=>ci*PLOT+k).filter(i=>plotOpen(i)&&!S.b.some(b=>b.i===i));
  h=`<h2>Your buildings in ${esc(vcity())}</h2><div class="blist">${mine.map(b=>`<div class="bitem">${sprite(b.t,b.lvl)}<div><b class="lil" style="font-size:17px">${bn(b)}</b><div class="muted">${b.lvl?'Level '+b.lvl:'Under construction'}${b.up?' · working…':''}</div></div><button class="btn alt" data-act="tile" data-v="${b.i}">Open</button></div>`).join('')}</div>
  <p class="muted">Free plots here: ${free.length}. Buy land to get more.</p>${free.length?`<button class="btn" data-act="tile" data-v="${free[0]}">Build on a free plot</button>`:''} <button class="btn alt" data-act="close">Close</button>`}
 else if(M.k==='playbook'){const groups=[...new Set(REGS.map(r=>r.stage))];
  h=`<h2>The Founder's Playbook</h2><p>How to set up a ${esc(sec().name.toLowerCase())} business in India, in the order most founders do it. Tap any step to see the portal, the documents and the cost.</p>
  ${groups.map(g=>{const rs=REGS.filter(r=>r.stage===g&&rel(r));return rs.length?`<h3 style="margin-top:14px">${esc(g)}</h3><div class="clist">${rs.map(r=>{const[t,c]=regStatus(r);return `<button class="citem ${c}" data-act="reg" data-v="${r.id}"><b>${esc(r.name)}</b><span>${esc(t)}</span></button>`}).join('')}</div>`:''}).join('')}
  ${REGS.some(r=>!rel(r))?`<p class="muted" style="margin-top:12px">Not needed for your business: ${REGS.filter(r=>!rel(r)).map(r=>esc(r.name)).join(', ')}.</p>`:''}
  <p class="muted">${DISC}</p><button class="btn alt" data-act="close">Close</button>`}
 else if(M.k==='reg'){const r=RG(M.id),[t,c]=regStatus(r),miss=(r.req||[]).filter(x=>!done(x)),cost=regCost(r),inc=r.id==='incorp';
  h=`<span class="tag ${c}">${esc(t)}</span><h2 style="margin-top:6px">${esc(r.name)}</h2>
  <dl class="reg"><dt>What it is</dt><dd>${esc(r.what)}</dd><dt>When you need it</dt><dd>${esc(r.when)}</dd><dt>Where to apply</dt><dd>${esc(r.where)}</dd>
  <dt>What to submit</dt><dd><ul>${r.docs.map(d=>`<li>${esc(d)}</li>`).join('')}</ul></dd><dt>Real-world cost and time</dt><dd>${esc(r.real)}</dd><dt>In the game</dt><dd>${esc(r.game)}</dd></dl>
  <div class="row">${done(r.id)||pend(r.id)?'':miss.length?`<button class="btn" data-act="reg" data-v="${esc(firstMissing(r.id))}">Do this first: ${esc(RG(firstMissing(r.id)).name)} →</button>`:
   inc?`<button class="btn" data-act="file" data-v="incorp|pvt" ${S.cash<15000?'disabled':''}>Private limited · ₹15k</button><button class="btn alt" data-act="file" data-v="incorp|llp" ${S.cash<8000?'disabled':''}>LLP · ₹8k</button>`
   :`<button class="btn" data-act="file" data-v="${r.id}" ${S.cash<cost?'disabled':''}>${r.mo?'Apply':'Complete'}${cost?' · '+money(cost):' · free'}</button>`}
  <button class="btn alt" data-act="playbook">Back to Playbook</button><button class="btn alt" data-act="close">Close</button></div><p class="muted">${DISC}</p>`}
 else if(M.k==='quiz'){const r=RG(M.id);h=`<span class="tag ok">${pend(r.id)?'Filed':'Done'}</span><h2 style="margin-top:6px">Quick check</h2><p style="font-size:17px">${esc(r.q[0])}</p><div class="choices">${r.q[1].map((o,i)=>`<button class="btn alt" data-act="ans" data-v="${i}">${esc(o)}</button>`).join('')}</div><p class="muted">Get it right for +3 hype and +4 morale.</p>`}
 else if(M.k==='qres'){const r=RG(M.id);h=`<h2>${M.ok?'Correct!':'Not quite.'}</h2><p style="font-size:17px">The answer is <b>${esc(r.q[1][r.q[2]])}</b>.</p><p>${esc(r.when)}</p>${pend(r.id)?`<p class="muted">Your application is processing.</p>`:''}<div class="row"><button class="btn" data-act="playbook">Back to Playbook</button><button class="btn alt" data-act="close">Back to work</button></div>`}
 else if(M.k==='dd')h=`<h2>Investors' due diligence</h2><p>${M.g.ipo?'Before SEBI and the bankers will take your IPO forward':'Before investors will send a term sheet'}, they check your paperwork. These items are missing:</p><div class="clist">${M.need.map(id=>`<button class="citem due" data-act="reg" data-v="${id}"><b>${esc(RG(id).name)}</b><span>Missing</span></button>`).join('')}</div><button class="btn alt" style="margin-top:10px" data-act="close">Back to work</button>`;
 else if(M.k==='fin')h=finHTML();
 else if(M.k==='cityp'){const pc=S.phase==='hq'?vcity():S.city;h=`<h2>${esc(pc)} profile</h2>${cityInfoHTML(pc)}<p class="muted">Simplified game multipliers based on each city's general reputation, not measured data.${pc!==S.city?' Your costs and customer spend follow your HQ city.':''}</p><button class="btn alt" data-act="close">Close</button>`}
 else if(M.k==='daily')h=`<h2>Daily stand-up</h2><p style="font-size:17px">Day ${M.n} streak. The team is fired up: <b>+${money(M.bonus)}</b> and +5 hype.</p><p class="muted">Come back tomorrow to grow the streak. The bonus grows for 7 days.</p><button class="btn" data-act="close">Let's go</button>`;
 else if(M.k==='badges')h=`<h2>Badges</h2><p class="muted">${(S.ach||[]).length} of ${ACH.length} earned this run.</p>${badgesHTML(true)}<button class="btn alt" style="margin-top:12px" data-act="close">Close</button>`;
 else if(M.k==='scene'){const ln=M.lines||[];h=`${M.title?`<span class="muted">${esc(M.title)}</span>`:''}<div class="dlg">${ln.map(([w,t])=>{const c=cast[w]||cast.you;return `<div class="line ${w==='you'?'me':''}"><span class="av" style="background:${c.c}">${esc((w==='you'?(S.name||'You'):c.n).slice(0,1))}</span><div><b>${esc(w==='you'?(S.name||'You'):c.n)}</b>${w==='you'?'':` <span class="muted">${esc(c.r)}</span>`}<p>${esc(t)}</p></div></div>`}).join('')}</div>
  ${M.choices?`<div class="choices">${M.choices.map((c,i)=>`<button class="btn ${i?'alt':''}" data-act="scene" data-v="${i}">${esc(c.l)}</button>`).join('')}</div>`:`<button class="btn" data-act="close">Continue</button>`}`}
 else if(M.k==='land')h=landHTML();
 else if(M.k==='listed')h=`<h2>Ding ding! ${esc(S.co)} is listed.</h2><p>Your shares opened at ₹${(S.ipoPx||0).toFixed(2)} and closed day one ${(S.pop||0)>=0?'up '+(S.pop||0):'down '+(-S.pop)}%. Market cap: <b>${money(S.mcap||0)}</b>. Your ${S.own}% stake is worth ${money((S.mcap||0)*S.own/100)}.</p><p>The game doesn't end here. Every 3 months you report results against the growth you promised. Beat it and the stock rises; miss twice with the price far below your IPO and the board can vote you out. Retire whenever you like to lock in your result.</p><button class="btn" data-act="close">Back to work</button>`;
 else if(M.k==='qtr')h=`<span class="muted">Quarterly results · Q${S.qn}</span><h2>${M.beat?'You beat expectations':'You missed expectations'}</h2><p style="font-size:17px">Revenue ${M.g>=0?'grew':'fell'} ${Math.abs(Math.round(M.g*100))}% against the ${Math.round(M.guide*100)}% you promised. The stock ${M.move>=0?'rose':'fell'} ${Math.abs(Math.round(M.move*100))}% to ₹${(S.px||0).toFixed(2)}.</p>${M.warn?'<p class="red">The share price is far below your IPO price. One more bad quarter and the board may replace you.</p>':''}<h3>What growth will you promise for next quarter?</h3><div class="choices"><button class="btn alt" data-act="guide" data-v="0">Play it safe: 3%<small>Easy to beat, the market yawns</small></button><button class="btn" data-act="guide" data-v="1">Steady: 6%</button><button class="btn alt" data-act="guide" data-v="2">Ambitious: 10%<small>+hype now, painful if you miss</small></button></div>`;
 else if(M.k==='retire')h=`<h2>Retire as CEO?</h2><p>This ends your run with ${esc(S.co)} at a ${money(S.mcap||0)} market cap. Your ${S.own}% stake is worth ${money((S.mcap||0)*S.own/100)}, and you earn reputation for your next company.</p><div class="row"><button class="btn red" data-act="retire">Yes, ring the last bell</button><button class="btn alt" data-act="close">Keep going</button></div>`;
 else if(M.k==='raided')h=`<h2>Your campus was raided</h2><p>${M.lost?`You lost ${money(M.lost)} while you were away.`:'Your defences held every time.'}</p><div class="blist">${M.list.map(x=>`<div class="bitem" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${esc(x.co)}</b> <span class="muted">${esc(x.name)}</span><div class="muted">${x.won?'Got through · took '+money(x.loot):'Blocked · +5 trophies for you'}</div></div>${x.won?`<button class="btn" data-act="revenge" data-v="${esc(x.id)}">Revenge</button>`:'<span></span>'}</div>`).join('')}</div><p class="muted">Legal Cells in each city raise your defence. Revenge is open for 24 hours.</p><button class="btn alt" data-act="close">OK</button>`;
 else if(M.k==='world')h=worldHTML();
 else if(M.k==='league')h=leagueHTML();
 else if(M.k==='missions')h=missionsHTML();
 else if(M.k==='shop')h=shopHTML();
 else if(M.k==='reset')h=`<h2>Start over?</h2><p>This wipes your current company.</p><div class="row"><button class="btn red" data-act="reset">Yes, new game</button><button class="btn alt" data-act="close">Keep playing</button></div>`;
 if(M===LM||['evout','goal','unlock','pitchfail','dd','daily','listed','raided','attack','city'].includes(M.k))h=`<button class="xclose" data-act="close" aria-label="Close">×</button>`+h;
 setHTML(sh,h)}


/* ---------- talking to the server ---------- */
function setState(x){S=x;E.bindView(S)}
function play(evs){(evs||[]).forEach(e=>{
 if(e.t==='toast')toast(e.m);else if(e.t==='snd')snd(e.k);else if(e.t==='confetti'){if(!e.c||e.c===vcity())confetti(e.x,e.z,e.n)}else if(e.t==='raid'){if(!e.c||e.c===vcity())raidFx(e.ok,e.name)}
 else if(e.t==='badge'){toast(`Badge unlocked: ${e.n}`);snd('win');confetti(0,0,60)}else if(e.t==='chapter'){toast(`Chapter ${e.n}: ${e.title}`);snd('win')}
 else if(e.t==='away')toast(`While you were away: ${e.cash>=0?'+':''}${money(e.cash)}`);else if(e.t==='ended'){snd(e.kind==='ipo'||e.kind==='acq'?'win':'bad');if(e.kind==='ipo'||e.kind==='acq')confetti(0,0,200)}})}
async function api(path,body){
 try{const r=await fetch(path,{method:body?'POST':'GET',headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  if(r.status===401){location.href='/login';return null}
  const j=await r.json().catch(()=>({}));if(j.now)skew=j.now-Date.now();
  if(r.status===409){await sync();return null}
  if(!r.ok){toast(j.error||'Something went wrong. Try again.');return null}
  return j}catch(e){toast('You seem to be offline. Retrying shortly.');return null}}
async function send(a){if(inflight)return;inflight=true;
 try{const j=await api('/api/game/action',a);if(j&&j.state){setState(j.state);play(j.events)}}finally{inflight=false;render()}}
async function sync(){if(inflight)return;inflight=true;
 try{const j=await api('/api/game');if(j){aiAvailable=!!j.aiAvailable;if(j.state){setState(j.state);play(j.events)}else if(!S||S.phase!=='intro')setState(E.introState())}}finally{inflight=false;render()}}
async function loadMe(){try{const r=await fetch('/api/me',{cache:'no-store'});if(!r.ok)return;ME=await r.json();if(ME.season&&ME.season.reward&&!rewardShown){rewardShown=true;const w=ME.season.reward;toast(`Season ${w.season}: you finished #${w.rank} in ${w.city}. +${w.gems} gems!`);snd('win')}render()}catch(e){}}
async function watchAd(kind){if(inflight)return;const t=await api('/api/ads/ticket',{kind});if(!t||!t.ticket)return;const t0=Date.now();
 const ok=await rewarded(kind);if(!ok){toast('No reward: the ad was skipped or unavailable');return}
 const wait=10500-(Date.now()-t0);if(wait>0)await new Promise(r=>setTimeout(r,wait));
 const j=await api('/api/ads/redeem',{ticket:t.ticket});if(!j||!j.ok)return;
 if(j.state){setState(j.state);play(j.events)}toast(kind==='wildcard'?'+1 Wildcard':kind==='gems'?'+3 gems':'Boost applied');snd('win');await loadMe()}
async function loadPvp(){try{const r=await fetch('/api/raid/targets',{cache:'no-store'});PVP=r.ok?await r.json():{targets:[],revenge:[]}}catch(e){PVP={targets:[],revenge:[]}}renderModal()}
async function raidPlayer(body){if(inflight)return;const P=S.pending;if(P&&(P.k==='attack'||P.k==='raided'))await send({type:'dismiss'});if(inflight)return;inflight=true;try{const j=await api('/api/raid/attack',body);if(j&&j.state){setState(j.state);play(j.events)}}finally{inflight=false;PVP=null;render()}}
async function loadNews(){try{const r=await fetch('/api/news');const j=await r.json();NEWS=j.news||[];setHTML($('#ticker'),tickerHTML())}catch(e){}}
async function loadHof(){try{const r=await fetch('/api/leaderboard');const j=await r.json();HOF=j.rows||[];const el=$('#hof');if(el)setHTML(el,hofHTML())}catch(e){}}
async function myMove(inputId){const inp=$('#'+inputId),txt=(inp&&inp.value||'').trim();if(txt.length<3)return toast('Write your move first');if(inflight)return;
 inflight=true;MV=txt;if(inputId==='mv')S.mv=txt;render();
 try{const j=await api('/api/game/move',{text:txt});if(j&&j.state){setState(j.state);play(j.events)}}finally{inflight=false;MV=null;if(S)S.mv=null;render();loadMe()}}

/* ---------- actions ---------- */
const SERVER_INFO=['unlock','goal','evout','pitchfail','dd','daily','qres','attack','city','scene','listed','raided'];
const A={
 idea:v=>{sel=v;const sc=SECTORS.find(x=>x.id===v);document.querySelectorAll('.idea').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));const co=$('#co');if(co)co.placeholder=sc.co;const t=$('#storyt');if(t)t.textContent=sc.story},
 start:()=>startGame(false),demo:()=>startGame(true),
 choose:v=>send({type:'choose',i:+v}),next:()=>{months++;if(months%4===0)interstitial('next-month');send({type:'next'})},
 tile:v=>{const i=+v,b=S.b.find(x=>x.i===i);LM=b?{k:'bld',i}:{k:'build',i};renderModal()},
 build:v=>{const i=LM&&LM.i;LM=null;send({type:'build',t:v,i})},upgrade:v=>send({type:'upgrade',i:+v}),collect:v=>{snd('coin');send({type:'collect',i:+v})},
 collectAll:()=>{snd('coin');send({type:'collectAll'})},
 close:()=>{const P=S&&S.pending;if(P&&(SERVER_INFO.includes(P.k)&&!(P.k==='scene'&&P.choices)))send({type:'dismiss'});else{LM=null;renderModal()}},
 ev:v=>send({type:'ev',i:+v}),attack:v=>send({type:'attack',k:+v}),expand:v=>send({type:'expand',k:+v}),
 attackMenu:async()=>{PVP=null;await send({type:'attackMenu'});loadPvp()},cityMenu:()=>send({type:'cityMenu'}),
 pitch:()=>send({type:'pitch'}),pa:v=>send({type:'pa',i:+v}),term:v=>send({type:'term',p:+v}),walk:()=>send({type:'walk'}),
 team:()=>{LM={k:'team'};renderModal()},hire1:v=>send({type:'hire',r:v}),fire:v=>send({type:'fire',r:v}),builder:()=>send({type:'builder'}),
 bldList:()=>{LM={k:'blist'};renderModal()},
 rot:v=>{if(W.on)W.yaw+=(+v)*Math.PI/4},zoom:v=>{if(W.on)W.dist=Math.min(70,Math.max(12,W.dist+(+v)*4))},view:()=>{if(W.on){W.goal={x:0,z:0};W.dist=40;W.pitch=.8}},
 playbook:()=>{LM={k:'playbook'};renderModal()},reg:v=>{LM={k:'reg',id:v};renderModal()},
 file:v=>{const[a,b]=String(v).split('|');LM=null;send({type:'file',id:a,...(b?{v:b}:{})})},ans:v=>send({type:'ans',i:+v}),
 scene:v=>send({type:'scene',i:+v}),
 move:()=>myMove('mv'),emove:()=>myMove('emv'),speed:v=>send({type:'speed',v:+v}),
 badges:()=>{LM={k:'badges'};renderModal()},fin:()=>{LM={k:'fin'};renderModal()},cityinfo:()=>{LM={k:'cityp'};renderModal()},
 mute:()=>{SND.on=!SND.on;try{localStorage.setItem('pinkslip-sound',SND.on?'on':'off')}catch(e){}renderBar();if(SND.on)snd('ok')},
 aitoggle:()=>send({type:'ai',on:!S.aiOn}),
 coach:v=>{v=v||$('#coach').dataset.v;if(!v)return;if(v==='scroll'){const b=$('#below');if(b)b.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});return}
  if(v.startsWith('reg:'))return A.reg(v.slice(4));if(v==='build'){const i=Array.from({length:100},(_,k)=>vci()*PLOT+k).find(k=>plotOpen(k)&&!S.b.some(b=>b.i===k));if(i!=null){LM={k:'build',i};renderModal()}return}
  if(v==='hqup'){const h=S.b.find(b=>b.t==='hq'&&b.i<PLOT);if(h){LM={k:'bld',i:h.i};renderModal()}return}if(A[v])A[v]()},
 askReset:()=>{LM={k:'reset'};renderModal()},
 askRetire:()=>{LM={k:'retire'};renderModal()},retire:()=>{LM=null;send({type:'retire'})},
 guide:v=>send({type:'guide',i:+v}),buyback:()=>send({type:'buyback'}),
 pvp:v=>raidPlayer({k:+v}),revenge:v=>raidPlayer({revenge:v}),
 goCity:v=>{if(!S.cities.includes(v))return;const P=S.pending;VC=v;LM=null;if(P&&SERVER_INFO.includes(P.k))send({type:'dismiss'});if(W.on){W.goal={x:0,z:0};W.dist=40;W.tkey=''}toast(v===S.city?`Back at HQ in ${v}`:`Travelled to your ${v} branch`);render()},
 world:()=>{LM={k:'world'};renderModal()},
 league:async()=>{LM={k:'league'};renderModal();const c=vcity();try{const[r,q]=await Promise.all([fetch('/api/league/city?city='+encodeURIComponent(c)),fetch('/api/season?city='+encodeURIComponent(c))]);const j=await r.json(),k=await q.json();LEAGUE={city:c,rows:j.league||[]};SEASON={city:c,season:k.season,endsIn:k.endsIn||0,board:k.board||[]}}catch(e){LEAGUE={city:c,rows:[]};SEASON={city:c,season:'',endsIn:0,board:[]}}if(LM&&LM.k==='league')renderModal()},
 missions:()=>{LM={k:'missions'};renderModal();loadMe()},
 shop:()=>{LM={k:'shop'};renderModal();loadMe()},
 claim:async v=>{const j=await api('/api/missions/claim',{id:v});if(j&&j.ok){toast('Mission complete: gems added');snd('coin')}await loadMe()},
 buySkin:async v=>{const j=await api('/api/shop',{op:'buySkin',id:v});if(j&&j.ok){toast('New campus skin unlocked');snd('win')}await loadMe()},
 equip:async v=>{await api('/api/shop',{op:'equip',id:v});await loadMe()},
 buyWc:async()=>{const j=await api('/api/shop',{op:'wildcard'});if(j&&j.ok){toast('+1 Wildcard');snd('coin')}await loadMe()},
 ad:v=>watchAd(v),
 landBuy:()=>{const c=LM&&LM.c,p=LM&&LM.p;LM=null;send({type:'land',k:S.cities.indexOf(c),id:p})},
 reset:()=>{LM=null;VC=null;setState(E.introState());render();loadHof();if(W.on){W.goal={x:0,z:0};W.dist=40}},
 signout:async()=>{await fetch('/auth/signout',{method:'POST'});location.href='/'}};
async function startGame(demo){if(inflight)return;const yr=+(($('#yr')||{}).value)||CUR_Y,body={name:($('#nm').value||'').trim()||'Arjun',co:($('#co').value||'').trim(),city:$('#ct').value,sector:sel,year:yr,demo,aiOn:!!(($('#aion')||{checked:true}).checked)};
 inflight=true;try{const j=await api('/api/game',body);if(j&&j.state){setState(j.state);play(j.events);snd('ok')}}finally{inflight=false;render()}}

/* ---------- mount ---------- */
export function mountGame(root,opts={}){CFG=opts||{};initAds(CFG.adsMode||'off',CFG.adClient);
 root.innerHTML='<header class="bar" id="bar"></header><main class="wrap" id="app"></main><div class="modal" id="modal" role="dialog" aria-modal="true"><div class="sheet" id="sheet"></div></div><div class="toast" id="toast" role="status"></div>';
 setState(E.introState());
 const onClick=e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;e.stopPropagation();const f=A[b.dataset.act];if(f){if(b.dataset.act!=='mute')snd('click');f(b.dataset.v)}};
 const onChange=e=>{if(e.target.id==='ct'){setHTML($('#cityinfo'),cityInfoHTML(e.target.value));if(W.on)setLandmark(e.target.value)}};
 const onKey=e=>{if(e.key==='Enter'&&(e.target.id==='mv'||e.target.id==='emv')){e.preventDefault();myMove(e.target.id)}
  if(e.key==='Escape'){const P=S&&S.pending;if(!P&&LM){LM=null;renderModal()}}};
 root.addEventListener('click',onClick);document.addEventListener('change',onChange);document.addEventListener('keydown',onKey);
 render();sync();loadHof();loadMe();loadNews();
 let unsub=null;if(CFG.subscribeNews)try{unsub=CFG.subscribeNews(n=>{NEWS=[n,...NEWS].slice(0,20);setHTML($('#ticker'),tickerHTML())})}catch(e){}
 let n=0;const iv=setInterval(()=>{if(!S||inflight)return;n++;
  if(S.phase==='hq'){setState(E.advance(S,now(),'predict').state);render()}
  if(n%15===0&&(S.phase==='hq'||S.phase==='garage'))sync();if(n%60===0)loadMe();if(n%120===0&&!CFG.subscribeNews)loadNews()},1000);
 const vis=()=>{if(document.visibilityState==='visible')sync()};document.addEventListener('visibilitychange',vis);
 return()=>{clearInterval(iv);root.removeEventListener('click',onClick);document.removeEventListener('change',onChange);document.removeEventListener('keydown',onKey);document.removeEventListener('visibilitychange',vis);if(unsub)try{unsub()}catch(e){}W.on=false}}
