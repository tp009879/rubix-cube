import {A,cases} from './verify.mjs';const {solved,apply,invert,toSlot,eq,clone,kind}=A;
const ori=(s)=>{const o=[];for(const st of s)if(st.c==='U'&&kind(st.h)>1)o.push(st.p.join()+'/'+st.n.join());return o.sort().join(' ')};
const auf=(s)=>{let b=null;for(let i=0;i<4;i++){const c=clone(s);if(i)apply(c,[['U',i]]);const k=ori(c);if(b===null||k<b)b=k}return b};
const m={};for(const c of cases.filter(c=>c.sk==='oll'))m[c.name]=auf(apply(solved(),invert(c.alg)));
for(const c of cases.filter(c=>c.sk==='oll')){const k=auf(apply(solved(),invert(toSlot(c.alg,'FL'))));const t=Object.keys(m).find(n=>m[n]===k);if(/mirror/.test(c.why)&&!c.why.includes('mirror of '+t))console.log('WRONG',c.name,c.why,'real mirror',t);if(t!==c.name&&+t.slice(4)<+c.name.slice(4))console.log(c.name,'<->',t)}
// exact inverse of Aa/Ab, F2L mirror claims
const pk=s=>s.filter(x=>eq(x.h,[1,-1,1])||eq(x.h,[1,0,1])).map(x=>x.c+x.p+'/'+x.n).sort().join(' ');
const pa=(s)=>{let b=null;for(let i=0;i<4;i++){const c=clone(s);if(i)apply(c,[['U',i]]);const k=pk(c);if(b===null||k<b)b=k}return b};
const f={};for(const c of cases.filter(c=>c.sk==='f2l'))f[pa(apply(solved(),invert(c.alg)))]=c.name;
// front-face mirror for FR slot = reflect across the R/F diagonal
const di={R:'F',F:'R',L:'B',B:'L',r:'f',f:'r'};
for(const c of cases.filter(c=>c.sk==='f2l')){const a=A.fmt(A.parse(c.alg).map(([k,n])=>[di[k]||k,(4-n)%4]));const st=apply(solved(),invert(a));const t=f[pa(st)];console.log(c.name,'~',t,/mirror/.test(c.why)?c.why.match(/F2L \d+/)?.[0]:'')}
