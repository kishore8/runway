// Months are zero-based, in simulation time. These are art directions, not live weather.
const seasons:Record<string,number[]>={
 Bengaluru:[4,5,6,7,8,9],Mumbai:[5,6,7,8],Hyderabad:[5,6,7,8],Chennai:[9,10,11],
 Kochi:[5,6,7,8,9],Kolkata:[5,6,7,8],Pune:[5,6,7,8],'Delhi NCR':[6,7],
 London:[0,1,9,10,11],Lagos:[4,5,6,8,9],'Marina Bay':[0,10,11],'New York':[3,4,9]
}
export function districtRain(city:string,month:number,skin:string){
 return skin==='monsoon'||(skin==='classic'&&!!seasons[city]?.includes(month%12))
}

export function shower(T:any,low:boolean){
 const n=low?220:720, p=new Float32Array(n*6)
 for(let j=0;j<n;j++){
  const i=j*6,x=(Math.random()-.5)*58,y=Math.random()*22,z=(Math.random()-.5)*58
  p.set([x,y,z,x-.065,y-.38,z+.02],i)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(p,3))
 const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({
  color:0xbad8ff,transparent:true,opacity:low?.2:.3,depthWrite:false /* 1px lines on a small screen read as noise: fainter on phones */
 }))
 lines.frustumCulled=false
 return lines
}

export function stepRain(lines:any,dt:number){
 const attr=lines.geometry.attributes.position,p=attr.array
 for(let i=0;i<p.length;i+=6){
  const y=(p[i+1]+22-dt*16)%22
  p[i+1]=y;p[i+4]=y-.38
  p[i]-=dt*2.7
  if(p[i]<-29)p[i]+=58
  p[i+3]=p[i]-.065
 }
 attr.needsUpdate=true
}

// Four strips share a single translucent surface. Reflections are stylised highlights.
export function wetBoulevard(T:any,r:number,height:number){
 const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const shader=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{night:{value:.5}},
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;uniform float night;
   void main(){
    float wav=sin(st.y*112.+cos(st.x*125.))*.018;
    float u=st.x+wav;
    float lamp=pow(abs(2.*st.x-1.),12.);
    float streak=pow(.5+.5*cos(42.*u),10.)*(.7+.3*sin(st.y*70.));
    float fade=smoothstep(0.,.13,st.y)*smoothstep(0.,.13,1.-st.y);
    vec3 c=vec3(.025,.055,.115)+vec3(.18,.37,.65)*streak+vec3(1.,.46,.13)*lamp;
    gl_FragColor=vec4(c,fade*(.25+.44*night));
    #include <colorspace_fragment>
   }`
 })
 const strips=new T.InstancedMesh(geo,shader,4)
 const o=new T.Object3D()
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2
  o.position.set(r*Math.sin(a),height,r*Math.cos(a))
  o.rotation.y=a;o.scale.set(2*r,1,1.85);o.updateMatrix()
  strips.setMatrixAt(i,o.matrix)
 }
 return strips
}

export function workProgress(now:number,finish:number,duration:number){
 return Math.min(1,Math.max(0,1-(finish-now)/Math.max(1,duration)))
}

export function deliveryPace(sales:number){
 return sales>0 ? Math.min(1.55,.5+.18*Math.log10(1+sales)) : 0
}
