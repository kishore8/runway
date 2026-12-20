// Centre each stop on the straight section of the rounded road.
type LaneCar={p:number;v:number;bus?:boolean;delivery?:boolean;pause?:number;speed?:number;step?:number;nextStop?:number}
export function arrangeLane(cars:LaneCar[]){
 const offset=cars[0]?.p||0
 for(let i=0;i<cars.length;i++){
  const car=cars[i]
  car.p=(offset+i/cars.length)%1
  car.speed=0
  car.pause=0
  delete car.nextStop
 }
}
export function driveLane(cars:LaneCar[],radius:number,dt:number,rain:boolean,dispatch:number){
 if(!cars.length||dt<=0)return
 const corner=Math.PI*1.05/2,straight=2*(radius+.4-1.05)
 const length=4*(straight+corner),stop=straight/(2*length)
 // Array order is road order. Compute every gap before moving anyone.
 for(let i=0;i<cars.length;i++){
  const car=cars[i],next=cars[(i+1)%cars.length]
  const gap=next===car?length:((1+next.p-car.p)%1)*length
  const room=Math.max(0,gap-(car.bus?.8:.62)-(next.bus?.8:.62)-.22)
  const cruise=car.v*length*(rain?.78:1)*(car.delivery?dispatch:1)
  if(car.bus&&car.nextStop==null)car.nextStop=car.p<=stop||car.p>stop+.5?stop:stop+.5
  const toStop=car.nextStop==null?Infinity:((car.nextStop-car.p+1)%1)*length
  const braking=Math.sqrt(3*toStop)
  const wanted=Math.min(cruise,room*1.35,braking)
  if((car.pause||0)>0){
   car.pause=Math.max(0,(car.pause||0)-dt)
   car.speed=car.step=0
   continue
  }
  car.speed=Math.min(wanted,(car.speed??cruise)+dt*1.1)
  let travel=Math.min(room,car.speed*dt)
  if(car.bus&&travel+1e-7>=toStop){
   travel=toStop
   car.nextStop=car.nextStop!<.5?stop+.5:stop
   car.pause=rain?2.8:2
   car.speed=0
  }
  car.step=travel/length
 }
 for(const car of cars)car.p=(car.p+(car.step||0))%1
}

// One queue per platform. Keep the commuter out of the lane until the bus has stopped.
export type Platform={boarding:number;wait:number;walk:number}
export function platformStep(s:Platform,paused:boolean,dt:number){
 if(paused){
  s.boarding=Math.min(1,s.boarding+dt/1.45)
  s.wait=2
  s.walk=0
 }else if(s.wait>0){
  s.wait=Math.max(0,s.wait-dt)
  s.boarding=1
 }else{
  s.boarding=0
  s.walk=Math.min(1,s.walk+dt/2.1)
 }
}
