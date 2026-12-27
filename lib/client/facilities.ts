// Buildings use local plot coordinates. Geometry stays within the plot's 2.15-unit slab.
const plans:Record<string,[number,string[],string]>={
 insure:[0x186974,['Adviser desk','Claims branch','Policy centre','Regional exchange','National trust centre'],'COVER'],
 aiglobal:[0x5760c7,['Test rack','Agent cluster','Inference lab','Compute hall','AI cloud region'],'AI'],
 gaming:[0xda486e,['Recording booth','Game studio','Motion stage','Live arena','Creator district'],'PLAY'],
 deeptech:[0xe78228,['Prototype bay','Test hangar','Flight lab','Assembly hangar','Flight campus'],'AERO'],
 health:[0x259ca6,['Consult room','Video clinic','Diagnostic centre','Specialist clinic','Care network HQ'],'CARE'],
 ev:[0x2768cf,['Scooter bay','Battery workshop','Assembly line','EV factory','Electric mobility park'],'VOLT'],
 skincare:[0xd47d96,['Sample bench','Formulation lab','Mixing room','Bottling plant','Cosmetics campus'],'LAB'],
 coffee:[0x985635,['Tasting room','Micro roastery','Drum roastery','Blending hall','Coffee works'],'ROAST'],
 shoes:[0xd56f34,['Fit studio','Pattern room','Stitching line','Footwear factory','Performance campus'],'SOLE'],
 razor:[0x607f9d,['Blade shop','Tool room','Steel mill','Precision plant','Grooming works'],'EDGE'],
 logistics:[0xff9c33,['Parcel counter','Courier depot','Sorting hall','Freight hub','Automated terminal'],'CARGO'],
 agri:[0x849847,['Farm gate','Collection centre','Grading shed','Cold store','Produce exchange'],'HARVEST'],
 prop:[0x9371be,['Listing office','Model suite','Sales gallery','Property centre','Realty exchange'],'HOMES'],
 solar:[0x307ec5,['Panel store','Crew depot','Inverter workshop','Solar yard','Energy park'],'SOLAR'],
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
 if(sector==='insure'){
  // A colonnaded hall with a stepped copper crown.
  for(const side of [-1,1]){
   add(cyl(.065,.085,h,stone,side*(w/2-.12),h/2+.12,.78,10))
   if(n>=3)add(cyl(.05,.06,h,stone,side*.32,h/2+.12,.78,10))
  }
  slab(w+.06,.085,.55,accent,0,top,.68)
  slab(w,.09,.42,night,0,.145,.77)
  for(let i=1;i<n;i++)add(cyl(.5-i*.085,.59-i*.085,.14,i===n-1?0xe9b859:accent,0,top+.04+(i-.5)*.14,-.16,12))
  if(n>=4)for(const x of [-.65,.65])slab(.12,.28,.14,0xe9b859,x,top+.17,-.16)
 }else if(sector==='aiglobal'){
  // A blue-lit cooling gallery. Each upgrade powers another rack.
  for(let j=0;j<n;j++){
   const x=(j-(n-1)/2)*.35
   slab(.295,.36,.7,night,x,top+.21,-.19)
   slab(.21,.2,.03,0x42dfef,x,top+.22,.172)
   add(cyl(.125,.125,.06,0x65718a,x,top+.415,-.24,12))
   slab(.215,.022,.055,0xb2f6ff,x,top+.46,-.24).userData.spin=true
  }
  if(n>=3)for(let i=0;i<n-2;i++)slab(w+.02,.055,1.26,0x414d89,0,.55+i*.18,-.17)
 }else if(sector==='gaming'){
  // A rooftop equaliser with a lit stage and side speakers.
  for(let j=-n;j<=n;j++){
   const bar=.13+((j+6)*7%5)*.095
   slab(.115,bar,.16,j%2?0x652ea3:accent,j*.16,top+.035+bar/2,-.2)
  }
  for(const x of [-1,1]){
   if(n>=2)slab(.18,.32,.21,night,x*.46,.28,.8)
   if(n>=3)slab(.12,.11,.04,0xffc854,x*.46,.35,.916)
   if(n>=4)slab(.06,.51,.08,night,x*.76,top+.28,-.48)
   if(n===5)slab(.2,.13,.14,0x80f5ff,x*.76,top+.59,-.48).userData.blink=true
  }
 }else if(sector==='deeptech'){
  // Landing pad, test rig and a four-rotor prototype.
  add(cyl(.5,.5,.06,night,0,top+.062,-.14,20))
  for(const x of [-.12,.12])slab(.055,.015,.36,stone,x,top+.1,-.14)
  slab(.24,.015,.05,stone,0,top+.1,-.14)
  if(n>=2){
   for(const x of [-.13,.13])slab(.035,.14,.28,night,x,top+.18,-.14)
   slab(.35,.14,.24,accent,0,top+.31,-.14)
   for(const x of [-1,1])slab(.92,.055,.06,night,0,top+.32,-.14).rotateY(x*.68)
   for(const x of [-.35,.35])for(const z of [-.43,.15]){
    add(cyl(.065,.065,.09,stone,x,top+.38,z))
    slab(.44,.028,.062,night,x,top+.44,z).userData.spin=true
   }
  }
  if(n>=3)for(const x of [-.68,.68])slab(.08,.46,.08,accent,x,top+.26,-.63)
  if(n>=4)for(const x of [-.68,.68])slab(.12,.1,.12,0xff5943,x,top+.54,-.63).userData.blink=true
  if(n===5)slab(1.5,.08,.24,night,0,top+.65,-.63)
 }else if(sector==='health'){
  slab(.12,.46,.08,accent,0,top+.27,0)
  slab(.46,.12,.08,accent,0,top+.27,0)
  if(n>=2)slab(w,.05,.39,0xc4eff5,0,.56,.7)
  if(n>=3)scooter(g,.46,.88,accent,.1)
  if(n>=4)for(const x of [-.57,.57])slab(.32,.32,.36,0xa5c7d6,x,top+.19,-.32)
  if(n===5)slab(.1,.11,.1,0xff8459,.57,top+.4,-.32).userData.blink=true
 }else if(sector==='ev'||sector==='solar'){
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*.35
   slab(.05,.23,.05,night,x,top+.14,-.13)
   for(let j=-1;j<=1;j++)slab(.32,.035,.26,0x174783,x,top+.25-j*.083,-.13+j*.26).rotateX(.32)
  }
  if(sector==='ev')scooter(g,.35,.83,accent,-.12)
  for(const x of n>3?[-.72,-.42]:[-.45]){
   slab(.15,.34,.16,night,x,.29,.82)
   slab(.11,.09,.02,0x66ffee,x,.38,.91).userData.blink=true
  }
 }else if(sector==='coffee'||sector==='skincare'||sector==='agri'){
  const farm=sector==='agri',roast=sector==='coffee'
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*.35
   add(cyl(.15,.15,.36,roast?0xb97442:0xc6d5de,x,top+.21,-.33,12))
   add(cyl(farm?.018:.085,.16,.13,accent,x,top+.45,-.33,12))
   if(roast)add(cyl(.045,.045,.21,night,x,top+.6,-.33))
   if(farm||roast){
    slab(.27,.16,.24,0xc98a46,x,.2,.8)
    slab(.23,.05,.2,farm?(i%2?0xe36743:0x8bab34):0x523228,x,.3,.8)
   }else{
    add(cyl(.072,.072,.19,accent,x,.22,.81))
    slab(.07,.06,.07,stone,x,.345,.81)
   }
  }
 }else if(sector==='prop'){
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*.34
   slab(.31,.24,.38,stone,x,top+.16,-.14)
   for(const side of [-1,1])slab(.23,.038,.42,accent,x+side*.08,top+.34,-.14).rotateZ(-side*.54)
   slab(.085,.14,.02,night,x,top+.115,.06)
  }
 }else if(sector==='shoes'||sector==='razor'||sector==='logistics'){
  slab(w,.085,.36,night,0,.2,.8)
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*.35
   if(sector==='shoes'){
    slab(.27,.06,.14,stone,x,.28,.8)
    slab(.16,.09,.14,accent,x-.05,.35,.8)
    add(cyl(.11,.11,.31,i%2?night:accent,x,top+.21,0))
   }else if(sector==='razor'){
    add(cyl(.15,.15,.04,0x869bac,x,top+.19,0,12).rotateX(Math.PI/2))
    slab(.28,.04,.15,0xd2e7ec,x,.27,.8)
   }else{
    slab(.24,.18,.2,0xd19655,x,.34,.8)
    slab(.05,.19,.21,stone,x,.34,.8)
    slab(.24,.11,.72,0x6796ad,x,top+.085,-.18).rotateX(.12)
   }
  }
 }else if(sector==='chips'||sector==='food'){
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

