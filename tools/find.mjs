// meet-in-the-middle search for F2L algs with chosen move faces
import {S} from './explore.mjs';
const PC=[[1,-1,1],[1,0,1],[-1,-1,1],[-1,0,1],[1,-1,-1],[1,0,-1],[-1,-1,-1],[-1,0,-1],...S.CROSS];
const col=h=>h[1]?(h[1]<0?'D':'U'):(h[0]>0?'R':h[0]<0?'L':h[2]>0?'F':'B');
// track two stickers of each piece
const track=s=>s.filter(x=>PC.some(h=>S.eq(h,x.h)));
const key=s=>s.map(x=>x.p.join('')+x.n.join('')).join('');
export function search(alg,faces,max,keep=12){
  const gens=[];for(const f of faces)for(const n of [1,3,2])gens.push([f,n]);
  const goal=track(S.solved());const start=S.apply(track(S.solved()),S.invert(alg));
  const cp=s=>s.map(x=>({p:x.p,n:x.n,c:x.c,h:x.h}));
  const lay=(root,d)=>{const m=new Map([[key(root),[[]]]]);let fr=[[root,[]]];for(let i=0;i<d;i++){const nx=[];for(const [s,p] of fr)for(const g of gens){if(p.length&&p[p.length-1][0]===g[0])continue;const t=S.apply(cp(s),[g]),q=[...p,g],k=key(t);const e=m.get(k);if(e){if(e[0].length<q.length-1||e.length>6)continue;e.push(q)}else m.set(k,[q]);nx.push([t,q]);}fr=nx;}return m};
  const h=Math.ceil(max/2);const A=lay(start,h),out=new Set();
  for(let a=0;a<4;a++){const g=S.apply(cp(goal),a?[['U',a]]:[]);const B=lay(g,max-h);for(const [k,ps] of A){const q=B.get(k);if(q)for(const p of ps)for(const r of q)out.add(S.fmt(S.simp([...p,...S.parse(S.invert(S.fmt(r)))])));}}
  return [...out].filter(x=>x&&S.f2lOK(S.apply(S.apply(S.solved(),S.invert(alg)),x))).sort((a,b)=>a.split(' ').length-b.split(' ').length||a.length-b.length).slice(0,keep);
}
if(process.argv[2])console.log(search(process.argv[2],process.argv[3],+process.argv[4]||8,+process.argv[5]||12).join('\n'));
