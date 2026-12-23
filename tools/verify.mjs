// Checks every algorithm in src/data.js with the app's simulator. Exits 1 on any failure.
import fs from 'fs';
const src=['sim.js','data.js'].map(f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8')).join('\n');
export const A=new Function(src+';return {SETS,FACES,solved,apply,parse,invert,fmt,simp,clone,pieceSolved,crossOK,slotOK,f2lOK,topOriented,llSolved,toSlot,SLOTS,CROSS,centers,kind,eq,scramble,rot,MV,derotate}')();
const {SETS,solved,apply,invert,crossOK,slotOK,f2lOK,topOriented,llSolved,toSlot,centers,clone,eq,kind,FACES,parse}=A;
export const cases=[];
for(const sk in SETS)for(const [g,cs] of SETS[sk].groups)for(const [name,alg,why,x] of cs)cases.push({sk,g,name,alg,why,x:x||{},kind:SETS[sk].kind,only:SETS[sk].only});
let bad=0;const fail=(c,m)=>{bad++;console.log('FAIL',c.sk,c.name,c.alg,m)};
const upright=s=>{const c=centers(s);return eq(c.U,FACES.U)&&eq(c.F,FACES.F)};
const ori=(s)=>{const o=[];const u=centers(s).U;for(const st of s)if(st.c==='U'&&kind(st.h)>1)o.push(st.p.join()+'/'+st.n.join());return o.sort().join(' ')};
const auf=(s,f)=>{let b=null;for(let i=0;i<4;i++){const c=clone(s);if(i)apply(c,[['U',i]]);const k=f(c);if(b===null||k<b)b=k}return b};
const pair=s=>s.filter(x=>eq(x.h,[1,-1,1])||eq(x.h,[1,0,1])).map(x=>x.c+x.p+'/'+x.n).sort().join(' ');
// permutation key: colours relative, invariant under pre-AUF and post-AUF
const perm=s=>{const k=c=>{const ring=[];for(const [p,n] of [[[-1,1,1],[0,0,1]],[[0,1,1],[0,0,1]],[[1,1,1],[0,0,1]],[[1,1,1],[1,0,0]],[[1,1,0],[1,0,0]],[[1,1,-1],[1,0,0]],[[1,1,-1],[0,0,-1]],[[0,1,-1],[0,0,-1]],[[-1,1,-1],[0,0,-1]],[[-1,1,-1],[-1,0,0]],[[-1,1,0],[-1,0,0]],[[-1,1,1],[-1,0,0]]])ring.push('FRBL'.indexOf(c.find(x=>eq(x.p,p)&&eq(x.n,n)).c));const o=ring[0];return ring.map(v=>(v-o+4)%4).join('')};return auf(s,k)};
const seen={};
for(const c of cases)for(const [w,alg] of [['alg',c.alg],...(c.x.alt?[['alt',c.x.alt]]:[])]){
  let st;try{st=apply(solved(),invert(alg))}catch(e){fail(c,e.message);continue}
  const end=apply(clone(st),alg);if(!end.every(x=>eq(x.p,x.h)))fail(c,'inverse does not return');
  if(c.name!=='V'&&!upright(st))fail(c,'leaves the cube rotated');
  if(c.kind==='cross'){if(!f2lOK(apply(clone(st),alg)))fail(c,'cross');continue}
  if(c.kind==='f2l'){const slot=c.sk==='basic'?c.x:'FR';
    if(!crossOK(st))fail(c,w+' breaks cross');for(const k of ['FR','FL','BR','BL'])if(k!==slot&&!slotOK(st,k))fail(c,w+' breaks '+k);if(slotOK(st,slot))fail(c,'nothing to solve');
    if(c.sk==='f2l'){const k=auf(st,pair);if(w==='alg'){if(seen['f'+k])fail(c,'same case as '+seen['f'+k]);seen['f'+k]=c.name}else if(seen['f'+k]!==c.name)fail(c,'alt solves a different case');
      for(const sl of ['FL','BR','BL']){const m=toSlot(alg,sl),s2=apply(solved(),invert(m));if(!crossOK(s2)||['FR','FL','BR','BL'].some(q=>q!==sl&&!slotOK(s2,q))||slotOK(s2,sl))fail(c,'slot '+sl)}}
    continue}
  if(!f2lOK(st))fail(c,w+' breaks F2L');
  if(c.kind==='oll'){const k=auf(st,ori);if(c.sk==='oll'){if(w==='alg'){if(seen['o'+k])fail(c,'same as '+seen['o'+k]);seen['o'+k]=c.name}else if(seen['o'+k]!==c.name)fail(c,'alt solves '+seen['o'+k])}if(topOriented(st))fail(c,'already oriented')}
  else{if(!topOriented(st))fail(c,'pll disturbs orientation');const k=perm(st);if(c.sk==='pll'){if(w==='alg'){if(seen['p'+k])fail(c,'same as '+seen['p'+k]);seen['p'+k]=c.name}else if(seen['p'+k]!==c.name)fail(c,'alt solves '+seen['p'+k])}}
}
const n=k=>cases.filter(c=>c.sk===k).length;
export const counts=Object.fromEntries(Object.keys(SETS).map(k=>[k,n(k)]));
if(counts.f2l!==41||counts.pll!==21||counts.oll!==57||counts.eo+counts.oc!==10||counts.pc+counts.pe!==6){bad++;console.log('COUNT',counts)}
export const failures=bad;
if(process.argv[1].endsWith('verify.mjs')){console.log(JSON.stringify(counts),bad?bad+' FAILED':'all '+cases.length+' passed');process.exit(bad?1:0)}
