// node tools/build.mjs [stages ready] [self url]  ->  dist/index.html, one self-contained page
import fs from 'fs';import path from 'path';const R=f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const ready=+process.argv[2]||7,url=process.argv[3]||(fs.existsSync(new URL('../src/url.txt',import.meta.url))?R('url.txt').trim():'');
const js=`{\nconst READY = ${ready}, SELF_URL = ${JSON.stringify(url)};\n`+['sim.js','data.js','setups.js','cross.js','content.js','cube3d.js','app.js'].map(f=>R(f)).join('\n')+'\n}';
const what=['','cross','F2L basics','all 41 F2L cases','2-look OLL and PLL','lookahead','full PLL','full OLL'].slice(1,ready+1).join(', ');
const search=`A phone app that coaches a 3x3 Rubik's cube solver from the beginner's method to CFOP, stage by stage: ${what}. It has short lessons, a 3D cube that plays each algorithm, drills with setup scrambles, quizzes, a test per stage, a daily 20-minute practice and split times. Pink mat behind a black cube, light and dark. Also: speedcubing trainer, CFOP tutor.`;
const font=fs.readFileSync(new URL('../src/rubik-latin.woff2',import.meta.url)).toString('base64');
let h=R('index.html');const put=(k,v)=>{h=h.split('@@'+k+'@@').join(v)};put('CSS',R('style.css'));put('SEARCH',search.replace(/"/g,'&quot;'));put('FONT',font);put('JS',js);
fs.mkdirSync(new URL('../dist/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('../dist/index.html',import.meta.url),h);console.log('dist/index.html',(h.length/1024).toFixed(0)+' KB, stages 1-'+ready,search.length);
