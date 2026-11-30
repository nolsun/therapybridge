// Landing dimensions are those of the diamond-shaped top surface, in world units.
const materials = {
  oak:    {top:'#dec29b', face:'#ae8056', side:'#916d50', light:'#f7dfb7', ink:'#85684f', depth:14},
  stone:  {top:'#e8dec9', face:'#bdad96', side:'#a99b88', light:'#fbf3dc', ink:'#948875', depth:32},
  steel:  {top:'#c4c5b6', face:'#7c8c89', side:'#556b6e', light:'#e8e6cf', ink:'#657976', depth:4},
  garden: {top:'#dcb9a1', face:'#b58069', side:'#9c7966', light:'#f6d7c0', ink:'#946f5d', depth:22},
  arcade: {top:'#e9d7ba', face:'#bea78c', side:'#b19980', light:'#fff0d9', ink:'#967d65', depth:37},
};
const decimal = n => Number(n.toFixed(2));
const point = ([x,y]) => decimal(x)+' '+decimal(y);
const down = ([x,y], n) => [x,y+n];
const outline = (points, close=false) => 'M'+points.map(point).join('L')+(close?'Z':'');
const line = (points, color, width=1) => '<path d="'+outline(points)+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>';
const face = (points, fill, stroke='none', width=.8) => '<path d="'+outline(points,true)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';

export function stairGeometry(from, to, variant='oak') {
  const dx=to.x-from.x, dy=to.y-from.y;
  // Intersect the actual walking line with each landing edge.
  const edgeFraction = landing => 1/(2*Math.abs(dx)/landing.width+2*Math.abs(dy)/landing.height);
  const enter=edgeFraction(from), leave=1-edgeFraction(to);
  const flightX=dx*(leave-enter), flightY=dy*(leave-enter);
  const direction=Math.sign(dx);
  const fromSlope=from.height/from.width, toSlope=to.height/to.width;
  const slopeAt=t=>fromSlope+(toSlope-fromSlope)*t;
  const horizontalRun=Math.abs(flightX);
  const verticalDrop=flightY-horizontalRun*slopeAt(.5);
  const nominalRun=variant==='garden'?32:variant==='stone'?28:23;
  const count=Math.max(3,Math.ceil(verticalDrop/9),
    Math.min(Math.round(horizontalRun/nominalRun),Math.round(verticalDrop/6)));
  const rise=verticalDrop/count;
  // Width follows the isometric landing edge, which faces the other way on the return flight.
  const clearance = (landing, run) => Math.min(run, landing.width/2-run);
  const halfWidth=Math.min(variant==='garden'?43:35,
    clearance(from,Math.abs(dx*enter))-.6,clearance(to,Math.abs(dx*(1-leave)))-.6);
  const at = (step, edge=0) => {
    const t=step/count, slope=slopeAt(t);
    return [from.x+dx*enter+flightX*t-direction*halfWidth*edge,
      from.y+dy*enter+flightY*t+slope*halfWidth*edge];
  };
  // Extend the tread along the horizontal axis of the local landing plane.
  // What remains between its nose and the next tread is a strictly vertical face.
  const nose=(step,edge=0)=>{
    const [x,y]=at(step,edge);
    return [x+flightX/count,y+horizontalRun/count*slopeAt((step+.5)/count)];
  };
  return {at,nose,count,rise,direction};
}

function handrail(flight, material, metal) {
  const {at,count}=flight, height=metal?33:37, parts=[];
  const railColor=metal?'#596d70':'#856347';
  const spanCount=Math.ceil(count/(metal?5:4));
  for (let i=0;i<=spanCount;i++) {
    const base=at(Math.round(i*count/spanCount),-.94);
    parts.push(line([base,down(base,-height)],railColor,metal?2:3.6));
    if (!metal) parts.push(face([[base[0]-3,base[1]],[base[0],base[1]-1.5],[base[0]+3,base[1]],[base[0],base[1]+1.5]],'#846b51'));
    if (!metal) parts.push(line([down(base,-height+7),down(base,-height+11)],material.light,1.1));
  }
  const start=at(0,-.94), end=at(count,-.94);
  for(const offset of metal?[13,23]:[14]) parts.push(line([down(start,-offset),down(end,-offset)],railColor,metal?.9:1.8));
  parts.push(line([down(start,-height),down(end,-height)],railColor,metal?2.5:5));
  parts.push(line([down(start,-height-1),down(end,-height-1)],material.light,1.2));
  return parts.join('');
}

function plantedBorder(flight) {
  const {at,count}=flight, parts=[];
  for(let i=1;i<count-1;i+=3){
    const a=at(i,-.88), b=at(i+1.6,-.88), c=at(i+1.6,-1.36), d=at(i,-1.36);
    parts.push(face([a,b,down(b,-6),down(a,-6)],'#ad8270','#927a64'),
      face([down(a,-6),down(b,-6),down(c,-6),down(d,-6)],'#8a9172','#927a64'));
    for(let j=0;j<5;j++){
      const stem=at(i+j*.3,-1.12), [x,y]=down(stem,-6), h=7+(j*7+i)%11, bend=j%2?4:-3;
      parts.push('<path d="M'+point([x,y])+'q'+bend+' -2 '+bend+' -'+h+'q8 6 '+(-bend)+' '+h+'Z" fill="'+['#839077','#6c8070','#b39b77'][j%3]+'"/>');
    }
  }
  return parts.join('');
}

export function staircaseMarkup(from, to, variant='oak') {
  const m=materials[variant] || materials.oak;
  const flight=stairGeometry(from,to,variant);
  const {at,nose,count,rise}=flight, parts=[];
  if(variant==='oak'||variant==='steel') parts.push(handrail(flight,m,variant==='steel'));
  if(variant==='garden') parts.push(plantedBorder(flight));
  if(variant==='steel'){
    // The folded plates sit on a central spine, visible between consecutive treads.
    const a=at(0,-.08), b=at(count,-.08);
    parts.push(face([down(a,7),down(b,7),down(b,20),down(a,20)],m.side,m.ink));
  }
  const cheek=[at(0,1)];
  for(let i=0;i<count;i++){
    const backFar=at(i,-1), backNear=at(i,1), nextFar=at(i+1,-1), nextNear=at(i+1,1);
    const noseFar=nose(i,-1), noseNear=nose(i,1);
    const faceHeight=variant==='steel'?Math.min(rise,3.4):rise;
    parts.push(face([backFar,backNear,noseNear,noseFar],m.top,m.ink,.75));
    const lowerNear=variant==='steel'?down(noseNear,faceHeight):nextNear;
    const lowerFar=variant==='steel'?down(noseFar,faceHeight):nextFar;
    parts.push(face([noseFar,noseNear,lowerNear,lowerFar],m.face,m.ink,.65));
    if (variant === 'oak') {
      // A projecting timber lip casts a narrow shadow on the vertical riser.
      parts.push(line([down(noseFar,2.1),down(noseNear,2.1)],'#886547',1.2));
      parts.push(line([down(noseFar,.7),down(noseNear,.7)],'#ebcda3',1.6));
    }
    const insetNear=nose(i,.94), insetFar=nose(i,-.95);
    parts.push(line([insetNear,insetFar],m.light,1.3));
    if(variant==='garden'||variant==='stone'){
      const t=i%2?.39:-.35;
      parts.push(line([at(i,t),nose(i,t)],m.face,.8));
    }
    if(variant==='oak' && i%2===0){
      const start=down(at(i+.4,-.66),-rise*.4),end=down(at(i+.4,-.25),-rise*.4);
      parts.push(line([start,end],'#b99b78',.65));
    }
    if(variant==='steel') parts.push(face([backNear,noseNear,down(noseNear,faceHeight),down(backNear,faceHeight)],m.side,m.ink,.6));
    cheek.push(noseNear,nextNear);
  }
  if(variant!=='steel'){
    cheek.push(down(at(count,1),m.depth),down(at(0,1),m.depth));
    parts.push(face(cheek,m.side,m.ink,.9));
    if(variant==='oak'){
      parts.push(line([down(at(0,1),m.depth-3),down(at(count,1),m.depth-3)],'#c5a07a',1.2));
    }
    if(variant==='stone'||variant==='garden'){
      for(let i=1;i<count;i+=variant==='garden'?2:3) parts.push(line([at(i,1),down(at(i,1),m.depth)],m.ink,.9));
    }
  }
  if(variant==='arcade'){
    // A plaster parapet on the far edge; arched reveals expose the run behind it.
    const start=at(0,-1), end=at(count,-1), countArches=Math.max(2,Math.round(count/2));
    let contour=outline([down(start,-35),down(end,-35),down(end,3),down(start,3)],true);
    for(let i=0;i<countArches;i++){
      const a=at(count*(i+.14)/countArches,-1), b=at(count*(i+.85)/countArches,-1);
      const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2-36];
      contour+='M'+point(down(a,.5))+'L'+point(down(a,-13))+'Q'+point(mid)+' '+point(down(b,-13))+'L'+point(down(b,.5))+'Z';
    }
    parts.unshift('<path d="'+contour+'" fill="#d9c3a7" fill-rule="evenodd" stroke="#9a846c" stroke-width="1.1"/>',
      line([down(start,-35),down(end,-35)],'#af957b',4),line([down(start,-37),down(end,-37)],'#f3e0c2',2));
  }
  return '<g class="stair-flight" stroke-linecap="round" stroke-linejoin="round">'+parts.join('')+'</g>';
}
