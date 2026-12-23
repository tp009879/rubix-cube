import fs from 'fs';const src=['sim.js','data.js','cross.js'].map(f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8')).join('\n');
const A=new Function(src+';return {SETS,solved,apply,invert,CrossSolver,eq,FACES,clone,llSolved,kind,centers}')();
const {SETS,solved,apply,invert,CrossSolver:C,eq,FACES,clone,llSolved,kind}=A;
console.time('bfs');const c=C.counts();console.timeEnd('bfs');const t=c.reduce((a,b)=>a+b);console.log(c.join(),t,'<=6:',c.slice(0,7).reduce((a,b)=>a+b)/t,'mean',c.reduce((a,b,i)=>a+b*i,0)/t);
const nm=n=>Object.keys(FACES).find(f=>eq(FACES[f],n));const pos=p=>(p[1]>0?'U':p[1]<0?'D':'')+(p[2]>0?'F':p[2]<0?'B':'')+(p[0]>0?'R':p[0]<0?'L':'');
for(const [g,cs] of SETS.cross.groups)for(const [n,a] of cs){const s=apply(solved(),invert(a));const w=[[0,-1,1],[1,-1,0],[0,-1,-1],[-1,-1,0]].map(h=>{const x=s.find(q=>q.c==='D'&&eq(q.h,h));return pos(h)+'@'+pos(x.p)+nm(x.n)}).join(' ');console.log(n,'|',a,a.split(' ').length,'| best',C.length(s),C.solve(s),'|',w)}
for(const a of ["D R' D'","D' L D","D R D'","D' L' D"]){const s=apply(solved(),invert(a));console.log(a,C.length(s),[[0,-1,1],[1,-1,0],[0,-1,-1],[-1,-1,0]].map(h=>{const x=s.find(q=>q.c==='D'&&eq(q.h,h));return pos(h)+'@'+pos(x.p)+nm(x.n)}).join(' '))}
console.time('solve');for(let i=0;i<50;i++)C.solve(apply(solved(),"R U F D L B R2 U F' D2 L "+'RUFDLB'[i%6]));console.timeEnd('solve');
// LL claims
const side=(s,f)=>{const n=FACES[f],r=s.filter(x=>x.p[1]===1&&eq(x.n,n));r.sort((a,b)=>f==='F'?a.p[0]-b.p[0]:f==='B'?b.p[0]-a.p[0]:f==='R'?b.p[2]-a.p[2]:a.p[2]-b.p[2]);return r.map(x=>x.c).join('')};
for(const k of ['pc','pe','pll'])for(const [g,cs] of SETS[k].groups)for(const [n,a] of cs){let s=apply(solved(),invert(a));if(n==='V')s=apply(s,"y");console.log(k,n,['F','R','B','L'].map(f=>f+':'+side(s,f)).join(' '))}
for(const [n,a] of [['Y',SETS.pc.groups[0][1][1][1]],['H',SETS.pe.groups[0][1][2][1]],['Z',SETS.pe.groups[0][1][3][1]]])for(let i=0;i<4;i++){const s=apply(solved(),invert(a)+' U'.repeat(i));console.log(n,i,llSolved(apply(s,a),n==='Y'?3:0))}
