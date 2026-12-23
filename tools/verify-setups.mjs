import fs from 'fs';import {A,cases,failures} from './verify.mjs';
const {solved,apply,clone,f2lOK,crossOK,slotOK,topOriented,llSolved,toSlot,invert,kind,centers,eq,pieceSolved}=A;
const {SETUPS,XCROSS,TWOPAIR}=new Function(fs.readFileSync(new URL('../src/setups.js',import.meta.url),'utf8')+';return {SETUPS,XCROSS,TWOPAIR}')();
let bad=failures,n=0;
export const works=(c,setup,slot='FR')=>{ // does the taught alg solve this setup from some turn of the top?
  for(let i=0;i<4;i++){const s=apply(solved(),setup);if(i)apply(s,[['U',i]]);const alg=c.kind==='f2l'&&c.sk==='f2l'?toSlot(c.alg,slot):c.alg;apply(s,alg);
    const ok=c.kind==='f2l'?f2lOK(s):f2lOK(s)&&(c.sk==='eo'?topOriented(s,2):c.kind==='oll'?topOriented(s):c.sk==='pc'?topOriented(s)&&llSolved(s,3):llSolved(s));if(ok)return true}return false};
for(const c of cases){if(c.sk==='cross')continue;const L=SETUPS[c.sk+':'+c.name];if(!L){if(c.sk==='basic'&&c.x!=='FR')continue;bad++;console.log('NO SETUP',c.name);continue}
  for(const s of L){n++;const st=apply(solved(),s);if(c.kind==='f2l'?f2lOK(st):c.kind==='oll'?topOriented(st):llSolved(st)){bad++;console.log('TRIVIAL',c.name,s)}
    if(!works(c,s)){bad++;console.log('BAD',c.sk,c.name,s)}
    if(c.sk==='f2l')for(const sl of ['FL','BR','BL']){n++;if(!works(c,toSlot(s,sl),sl)){bad++;console.log('BAD slot',sl,c.name)}}}}
// the picture shown for a case must match the way the alg is held: no turn of the top beforehand
for(const c of cases)if(c.kind==='oll'||c.kind==='pll'){n++;const s=apply(solved(),A.derotate(invert(c.alg))),ct=centers(s);if(!eq(ct.F,A.FACES.F)||!eq(ct.U,A.FACES.U)){bad++;console.log('HOLD',c.sk,c.name)}apply(s,c.alg);if(!s.every(x=>pieceSolved(s,x.h))){bad++;console.log('HOLD',c.sk,c.name)}}
// short setups the app builds itself
for(const c of cases)if(c.kind==='oll'||c.kind==='pll')for(const a of ['','U',"U'",'U2']){n++;const q=A.fmt(A.simp(A.parse(A.derotate(invert(c.alg))+' '+a)));if(/[xyz]/.test(q)||!works(c,q)){bad++;console.log('BAD short',c.sk,c.name,q)}}
for(const s of XCROSS){n++;const st=apply(solved(),s);if(!crossOK(st)||['FR','FL','BR','BL'].filter(k=>slotOK(st,k)).length>1){bad++;console.log('X',s)}}
for(const s of TWOPAIR){n++;const st=apply(solved(),s);if(!crossOK(st)||!slotOK(st,'BR')||!slotOK(st,'BL')||slotOK(st,'FR')||slotOK(st,'FL')){bad++;console.log('2',s)}}
console.log(n+' setups checked,',bad?bad+' FAILED':'all good');process.exit(bad?1:0);
