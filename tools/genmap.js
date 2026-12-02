// Offline map generator for Island Conquest (dev only). Run: node tools/genmap.js > map.json
// The generated polygons/adjacency are already baked into index.html as `const MAP`.
// Produces a 4-fold rotationally symmetric province layout (fairness), clipped to an
// irregular coastline, with roughened internal borders. Output is baked into index.html.
const C = 500;
function rng(seed){ let s = seed>>>0; return ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; }
const rot = (p,k)=>{ const a=k*Math.PI/2, x=p[0]-C, y=p[1]-C; return [C+x*Math.cos(a)-y*Math.sin(a), C+x*Math.sin(a)+y*Math.cos(a)]; };
const polar = (r,deg)=>[C+r*Math.cos(deg*Math.PI/180), C+r*Math.sin(deg*Math.PI/180)];

// Coastline (deliberately NOT symmetric, so the island looks natural)
const coast = [];
for(let i=0;i<220;i++){
  const t = i/220*Math.PI*2;
  const r = 452 + 18*Math.sin(3*t+0.7) + 12*Math.sin(5*t+2.1) + 7*Math.sin(11*t+0.3) + 4*Math.sin(19*t+1.3);
  coast.push([C + r*Math.cos(t), C + r*0.98*Math.sin(t)]);
}

// Canonical sector seeds (east sector), rotated 4x, plus the centre
// D4 symmetry: each quadrant is mirror-symmetric about its own axis -> no chirality.
// canonical: [start(on axis), outer(+), middle(+), inner(on axis)]
let canon = [ polar(392,0), polar(385,31), polar(245,22.5), polar(125,0) ];
const mir = p=>[p[0], 2*C-p[1]];
const sectorOf = ()=>[ mir(canon[1]), canon[0], canon[1], mir(canon[2]), canon[2], canon[3] ];
function allSeeds(){ const s=[[C,C]]; const sec=sectorOf(); for(let k=0;k<4;k++) for(const p of sec) s.push(rot(p,k)); return s; }

function clipHalf(poly, a, b){ // keep points closer to a than to b
  const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2, nx=b[0]-a[0], ny=b[1]-a[1];
  const f = p => (p[0]-mx)*nx + (p[1]-my)*ny; // <=0 inside
  const out=[];
  for(let i=0;i<poly.length;i++){
    const P=poly[i], Q=poly[(i+1)%poly.length], fp=f(P), fq=f(Q);
    if(fp<=0) out.push(P);
    if((fp<=0)!==(fq<=0)){ const t=fp/(fp-fq); out.push([P[0]+(Q[0]-P[0])*t, P[1]+(Q[1]-P[1])*t]); }
  }
  return out;
}
function cells(seeds){
  return seeds.map((s,i)=>{
    let poly = coast.slice();
    seeds.forEach((o,j)=>{ if(i!==j) poly = clipHalf(poly, s, o); });
    return poly;
  });
}
function centroid(poly){
  let a=0,x=0,y=0;
  for(let i=0;i<poly.length;i++){ const p=poly[i], q=poly[(i+1)%poly.length], c=p[0]*q[1]-q[0]*p[1]; a+=c; x+=(p[0]+q[0])*c; y+=(p[1]+q[1])*c; }
  a/=2; return [x/(6*a), y/(6*a), Math.abs(a)];
}
// Symmetric Lloyd relaxation: move sector seeds to centroids, re-derive rotated copies.
for(let it=0; it<6; it++){
  const cs = cells(allSeeds());
  const slot=[2,3,5,6]; // cell index (1-based) of canonical seeds in sector 0
  canon = canon.map((p,i)=>{ const c=centroid(cs[slot[i]]); const q=[p[0]*0.5+c[0]*0.5, p[1]*0.5+c[1]*0.5]; if(i===0||i===3) q[1]=C; return q; });
}
const seeds = allSeeds();
let polys = cells(seeds);

// Snap vertices globally so shared edges match exactly
const verts=[];
function snap(p){ for(const v of verts) if(Math.hypot(v[0]-p[0],v[1]-p[1])<0.6) return v; const v=[p[0],p[1]]; verts.push(v); return v; }
polys = polys.map(poly=>{ const out=[]; for(const p of poly){ const v=snap(p); if(!out.length || out[out.length-1]!==v) out.push(v);} if(out[0]===out[out.length-1]) out.pop(); return out; });
const vid = v=>verts.indexOf(v);
const edgeOwners = new Map();
polys.forEach((poly,i)=>poly.forEach((p,k)=>{ const q=poly[(k+1)%poly.length]; const a=vid(p),b=vid(q); const key=a<b?a+'_'+b:b+'_'+a; if(!edgeOwners.has(key)) edgeOwners.set(key,[]); edgeOwners.get(key).push(i); }));

// Adjacency = shared border length > threshold
const adj = polys.map(()=>new Map());
for(const [key,own] of edgeOwners){ if(own.length!==2) continue; const [a,b]=key.split('_').map(Number); const L=Math.hypot(verts[a][0]-verts[b][0],verts[a][1]-verts[b][1]); const [i,j]=own; adj[i].set(j,(adj[i].get(j)||0)+L); adj[j].set(i,(adj[j].get(i)||0)+L); }
const adjList = adj.map(m=>[...m].filter(([,L])=>L>14).map(([j])=>j).sort((a,b)=>a-b));

// Roughen shared edges with midpoint displacement (deterministic per edge)
const noisy = new Map();
function displace(a,b,depth,r){
  if(depth===0) return [];
  const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2, dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy);
  const off=(r()-0.5)*L*0.32; const m=[mx-dy/L*off, my+dx/L*off];
  return [...displace(a,m,depth-1,r), m, ...displace(m,b,depth-1,r)];
}
function edgePts(a,b){ // returns interior points from a to b
  const ia=vid(a), ib=vid(b), key=ia<ib?ia+'_'+ib:ib+'_'+ia;
  if(edgeOwners.get(key).length!==2) return [];
  if(!noisy.has(key)){ const lo=ia<ib?a:b, hi=ia<ib?b:a; const L=Math.hypot(a[0]-b[0],a[1]-b[1]); noisy.set(key, displace(lo,hi, L>90?3:L>35?2:1, rng(ia*7919+ib*104729))); }
  const pts=noisy.get(key); return ia<ib?pts:pts.slice().reverse();
}
const f1 = n=>Math.round(n*10)/10;
const out = polys.map((poly,i)=>{
  const pts=[]; poly.forEach((p,k)=>{ pts.push(p, ...edgePts(p, poly[(k+1)%poly.length])); });
  const d = 'M'+pts.map(p=>f1(p[0])+' '+f1(p[1])).join('L')+'Z';
  const c = centroid(poly);
  return { i, d, cx: f1(c[0]), cy: f1(c[1]), area: Math.round(c[2]), adj: adjList[i] };
});
const coastD = 'M'+coast.map(p=>f1(p[0])+' '+f1(p[1])).join('L')+'Z';
// Report symmetry check to stderr
const deg = out.map(o=>o.adj.length);
console.error('degrees', JSON.stringify(deg));
for(let s=0;s<6;s++){ const ds=[0,1,2,3].map(k=>deg[1+k*6+s]); console.error('sector seed',s,'degrees',ds.join(','), 'areas', [0,1,2,3].map(k=>out[1+k*6+s].area).join(',')); }
console.log(JSON.stringify({regions:out, coast:coastD}));
