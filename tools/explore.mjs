import fs from 'fs';
const sim=fs.readFileSync(new URL('../src/sim.js',import.meta.url),'utf8');
export const S=new Function(sim+';return {solved,apply,parse,invert,fmt,simp,clone,pieceSolved,crossOK,slotOK,f2lOK,topOriented,llSolved,toSlot,SLOTS,CROSS,centers,kind,eq,scramble,FACES}')();
