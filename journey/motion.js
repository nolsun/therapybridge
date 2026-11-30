export const WALK_SPEED=165;
// Route progress is measured in landings, speed in map units per second.
export function advanceProgress(progress,target,seconds,route,speed=WALK_SPEED){
 let budget=Math.max(0,Math.min(seconds,.04))*speed;
 const direction=Math.sign(target-progress);
 while(budget>1e-8&&Math.abs(target-progress)>1e-8){
  const leg=Math.max(0,Math.min(route.length-2,direction<0?Math.ceil(progress)-1:Math.floor(progress)));
  const length=Math.hypot(route[leg+1][0]-route[leg][0],route[leg+1][1]-route[leg][1]);
  const boundary=direction>0?Math.min(target,leg+1):Math.max(target,leg);
  const distance=Math.abs(boundary-progress)*length;
  const moved=Math.min(budget,distance);
  progress+=direction*moved/length;budget-=moved;
 }
 return progress;
}

export function routeDistance(progress,target,route){
 const at=p=>{let d=0;for(let i=0;i<route.length-1;i++)d+=Math.max(0,Math.min(1,p-i))*Math.hypot(route[i+1][0]-route[i][0],route[i+1][1]-route[i][1]);return d;};
 return Math.abs(at(target)-at(progress));
}
export function facingDirection(from,to,previous=1){return Math.abs(to[0]-from[0])>.001?Math.sign(to[0]-from[0]):previous;}
export function walkingVelocity(velocity,remaining,seconds){
 const goal=Math.min(WALK_SPEED,Math.sqrt(2*500*remaining));
 const amount=500*Math.min(seconds,.04);
 return velocity+Math.sign(goal-velocity)*Math.min(amount,Math.abs(goal-velocity));
}
