// Nine voices in D Kurd. The first note is the central dome.
// Each tone field has a position in eighths of a turn, and a relative radius.
export const scale = [
  ['D3', 146.832, null, .23], ['A3', 220, 4, .228], ['B♭3', 233.082, 5, .222],
  ['C4', 261.626, 3, .216], ['D4', 293.665, 6, .208], ['E4', 329.628, 2, .199],
  ['F4', 349.228, 7, .19], ['G4', 391.995, 1, .182], ['A4', 440, 0, .176]
].map(([note,hz,sector,radius])=>{
  const a=sector*Math.PI/4, dx=Math.sin(a), dy=-Math.cos(a), distance=sector===null?0:.655;
  return {note,hz,sector,radius,dx,dy,x:dx*distance,y:dy*distance};
});

// A small orthographic renderer. A height field describes the steel, including the
// tuning dimples. Its surface normals control broad and narrow light reflections.
export function renderSteel(side) {
  const data=new Uint8ClampedArray(side*side*4), stride=side+2, center=(side-1)/2;
  const field=new Float32Array(stride*stride);
  const edge=side/2-1;
  const sectors=scale.slice(1).sort((a,b)=>a.sector-b.sector);
  let grain=1928;
  function random() {
    grain=(Math.imul(grain,1664525)+1013904223) >>> 0;
    return grain/4294967296;
  }
  const bell=x=>Math.exp(-x*x);
  const slope=x=>.5-.5*Math.tanh(x);
  for(let j=-1;j<=side;j++){
    for(let i=-1;i<=side;i++){
      const x=(i-center)/edge, y=(j-center)/edge, r=Math.sqrt(x*x+y*y);
      if (r>1.025) continue;
      let z=.46*(1-r*r)-.17*r**4;
      if (r<.37){
        z+=.14*bell((r/.147)**1.82)-.034*bell((r-.172)/.058)
          +.016*bell((r-.258)/.03)-.007*bell((r-.3)/.012);
      }else if (r<.96){
        const k=(Math.round(Math.atan2(x,-y)*4/Math.PI)+8)%8, pad=sectors[k];
        const radial=(x*pad.dx+y*pad.dy-.655)/pad.radius;
        const across=(x*pad.dy-y*pad.dx)/pad.radius;
        const d=Math.sqrt(.815*radial**2+1.05*across**2);
        if(d<1.35){
          const cut=slope((d-1)/.086);
          z+=cut*(-.015-.05*(1-d*d)+.082*radial*pad.radius/.225)
            -.068*bell((d/.378)**1.92)+.004*bell((d-.45)/.075)
            -.004*bell((d-1.02)/.047);
        }
      }
      z+=.012*bell((r-.95)/.009)-.025*bell((r-.964)/.006)+.034*bell((r-.983)/.012);
      // Low spatial frequencies suggest the small imperfections of hammered metal.
      z+=.00063*(Math.sin(37*x+Math.cos(y*51))*Math.cos(48*y)+Math.sin(102*y+71*x)*Math.cos(37*y-61*x)*.35);
      field[(j+1)*stride+i+1]=z;
    }
  }
  for(let j=0;j<side;j++){
    for(let i=0;i<side;i++){
      const x=(i-center)/edge,y=(j-center)/edge,r=Math.sqrt(x*x+y*y);
      if(r>1) continue;
      const at=(j+1)*stride+i+1;
      const sx=(field[at-1]-field[at+1])*edge*.5, sy=(field[at-stride]-field[at+stride])*edge*.5;
      const iz=1/Math.sqrt(1+sx*sx+sy*sy),nx=sx*iz,ny=sy*iz;
      const light=Math.max(0,-.61*nx-.69*ny+.385*iz);
      const reflection=bell((nx*.85+ny*.55+.55)/.22)*(.68-.39*y);
      const right=bell((nx*.92+ny*.38-.737)/.11);
      const rough=(random()+random()+random()-1.5)*13;
      const brush=Math.sin(1840*r+Math.sin(y*19)*.6)*3;
      const ivory=50*light**3+49*reflection;
      const base=22+44*light+39*iz**4+rough+brush;
      const cold=26*bell((x+.45*y-.46)/.39)*(1-r);
      const copper=24*right+40*bell((r-.968)/.007)+40*bell((r-.263)/.014)
        +26*bell((r-.133)/.026)+30*bell((r-.989)/.005);
      let red=base*1.15+ivory*1.25+1.47*copper-cold*.6;
      let green=base*.99+ivory+1.03*copper;
      let blue=base*.87+ivory*.74+.48*copper+.67*cold;
      if (r>.954&&r<.968 || r>.995){red*=.44;green*=.45;blue*=.49;}
      const pixel=(j*side+i)*4;
      data[pixel]=red;data[pixel+1]=green;data[pixel+2]=blue;data[pixel+3]=Math.min(1,(1-r)*edge)*255;
    }
  }
  return data;
}

// Serve the same deterministic renderer in a dedicated worker when possible.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage=({data:side})=>{
    const pixels=renderSteel(side);
    self.postMessage(pixels,[pixels.buffer]);
    self.close();
  };
}
