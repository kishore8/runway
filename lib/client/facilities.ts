// Buildings use local plot coordinates. Geometry stays within the plot's 2.15-unit slab.
const plans:Record<string,[number,string[],string]>={
 food:[0xe36743,['Tiffin counter','Neighbourhood kitchen','Dispatch kitchen','Dining hall','City food exchange'],'TIFFIN'],
 chips:[0xe9a539,['Co-packer','Snack kitchen','Packing line','Regional factory','Automated snack plant'],'SNACKS'],
 saas:[0x4198e6,['Server room','Cloud cluster','Data centre','Cloud campus','Regional cloud hub'],'CLOUD'],
 upi:[0x9c73d8,['Payment desk','Merchant centre','Settlement hub','Payments exchange','National clearing house'],'PAY'],
 edtech:[0x159fa7,['Tutoring room','Learning studio','Classroom block','Lecture hall','Digital university'],'LEARN']
}
export function siteName(sector:string,level:number){
 const p=plans[sector]
 return p&&level>0?p[1][Math.min(4,level-1)]+(level>5?' '+level:''):''
}
export function facility(g:any,sector:string,level:number,kit:any){
 const plan=plans[sector]
 if(!plan)return false
 const {box,cyl,signBoard,scooter,T}=kit
 const [accent,,label]=plan
 const n=Math.min(5,level),w=1.05+.17*n,tech=sector==='saas'||sector==='upi'
 const h=.5+(level-1)*(tech?.33:.19),top=h+.14
 const add=(m:any)=>{g.add(m);return m}
 const slab=(a:number,b:number,c:number,color:number,x:number,y:number,z:number)=>add(box(a,b,c,color,x,y,z))
 const night=0x20364e,stone=0xffedd4
 slab(w,h,1.24,tech?night:stone,0,h/2+.13,-.17)
 slab(w+.07,.075,1.3,accent,0,top,-.17)
 slab(.31,.39,.06,night,0,.32,.47)
 for(const x of [-1,1]){
  slab(.24,.21,.04,0x80cfe3,x*w*.32,.36,.47)
  if(n>=2)slab(.08,h,.08,accent,x*(w/2-.05),h/2+.12,.47)
 }
 const sign=signBoard(label,tech?'#152540':'#733e32','#fff',.8,.19)
 sign.position.set(0,top-.065,.545);add(sign)
 if(sector==='chips'||sector==='food'){
  if(sector==='food'){
   for(let i=0;i<7;i++)slab(w/7,.045,.4,i%2?stone:accent,(i-3)*w/7,top-.2,.69).rotateX(.16)
   scooter(g,-.52,.88,accent,.1)
   if(n>=2)scooter(g,.4,.88,0x43aac0,-.1)
  }else{
   slab(w,.09,.38,night,0,.19,.83)
   for(let j=0;j<Math.min(3,n);j++){
    const pack=slab(.16,.21,.14,j===1?0xc95341:accent,-.42+j*.43,.34,.83)
    if(n>=3)Object.assign(pack.userData,{belt:j/3,period:4700-460*n})
   }
  }
  if(n>=2)add(cyl(.115,.145,.39,0x63778a,-.42,top+.2,-.49))
  if(n>=3)slab(.58,.31,.67,0x86a8bc,.25,top+.19,-.25)
  if(n>=4)for(const x of [-.52,.52])slab(.44,.07,.44,0x364d72,x,top+.44,.06).rotateX(-.2)
  if(n>=5){
   const vent=add(cyl(.24,.24,.18,night,.3,top+.45,-.49))
   const fan=slab(.41,.03,.065,stone,vent.position.x,top+.56,-.49)
   fan.userData.spin=true
  }
 }else if(tech){
  for(let i=1;i<n;i++)slab(w+.025,.065,1.26,i%2?0x7ce1fa:accent,0,.36+.27*i,-.17)
  if(sector==='saas'){
   for(let j=0;j<Math.min(n,3);j++){
    const x=(j-(Math.min(n,3)-1)/2)*.44
    add(cyl(.19,.19,.15,0x0e2336,x,top+.115,-.29))
    slab(.33,.026,.08,0x95dfff,x,top+.21,-.29).userData.spin=true
   }
  }else{
   for(const x of [-.37,.37])slab(.14,.25,.12,accent,x,.24,.82)
   if(n>=2)add(cyl(.24,.24,.1,0xffc04d,0,top+.32,0,12).rotateX(Math.PI/2)).userData.flag=true
  }
  if(n>=4)slab(.14,.63,.14,stone,-.69,top+.3,-.58)
  if(n>=5)slab(.17,.11,.17,0xff6454,-.69,top+.65,-.58).userData.blink=true
 }else{
  for(let i=0;i<3;i++)slab(.96-i*.14,.05,.14,0x947c68,0,.14+.05*i,.95-i*.14)
  if(n>=2)for(const x of [-.55,.55])add(cyl(.06,.075,h,stone,x,h/2+.12,.68))
  if(n>=3)for(let i=-1;i<=1;i++)slab(.34,.25,.08,0x75bfcc,.39*i,top-.36,.48)
  if(n>=4)slab(1.45,.07,.44,accent,0,top,.63)
  if(n>=5){
   add(cyl(.025,.03,.72,night,0,top+.39,0))
   const mast=add(new T.Group());mast.position.y=top+.65
   mast.add(box(.44,.21,.03,accent,.22,0,0));mast.userData.flag=true
  }
 }
 g.userData.roof=top+.98
 return true
}
