// Запуск: node setup.js  (Node 18+, нужен интернет, один раз)
// Результат: папка dist/ — приложение, которое работает полностью офлайн.
const {execSync}=require('child_process'),fs=require('fs'),path=require('path');
const W=path.join(__dirname,'work'),D=path.join(__dirname,'dist'),L=path.join(D,'lib');
fs.mkdirSync(path.join(L,'lang'),{recursive:true});fs.mkdirSync(W,{recursive:true});
fs.writeFileSync(path.join(W,'package.json'),'{"name":"w","private":true}');
execSync('npm i tesseract.js@5.1.1 @tesseract.js-data/rus @tesseract.js-data/eng jspdf@2.5.1 pdfjs-dist@3.11.174 mammoth@1.6.0 xlsx@0.18.5 jsqr@1.4.0 pdf-lib@1.17.1 @pdf-lib/fontkit@1.1.1 dejavu-fonts-ttf@2.37.3',{cwd:W,stdio:'inherit'});
const nm=p=>path.join(W,'node_modules',p),cp=(a,b)=>fs.copyFileSync(nm(a),path.join(L,b));
const walk=(d,o=[])=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p,o):o.push(p)}return o};
cp('tesseract.js/dist/tesseract.min.js','tesseract.min.js');cp('tesseract.js/dist/worker.min.js','worker.min.js');
cp('jspdf/dist/jspdf.umd.min.js','jspdf.umd.min.js');
cp('pdfjs-dist/build/pdf.min.js','pdf.min.js');cp('pdfjs-dist/build/pdf.worker.min.js','pdf.worker.min.js');
cp('mammoth/mammoth.browser.min.js','mammoth.browser.min.js');cp('xlsx/dist/xlsx.full.min.js','xlsx.full.min.js');cp('jsqr/dist/jsQR.js','jsQR.min.js');cp('pdf-lib/dist/pdf-lib.min.js','pdf-lib.min.js');
try{cp('@pdf-lib/fontkit/dist/fontkit.umd.min.js','fontkit.umd.min.js')}catch(e){console.warn('fontkit не найден:',e.message)}
try{const ft=walk(nm('dejavu-fonts-ttf')).find(f=>/DejaVuSans\.ttf$/.test(f));fs.copyFileSync(ft,path.join(L,'DejaVuSans.ttf'))}catch(e){console.warn('шрифт DejaVuSans не найден:',e.message)}
for(const f of fs.readdirSync(nm('tesseract.js-core')))if(/^tesseract-core.*\.(js|wasm)$/.test(f))cp('tesseract.js-core/'+f,f);
for(const l of ['rus','eng']){ // берём самую точную модель, какая есть в пакете
  const a=walk(nm('@tesseract.js-data/'+l)).filter(f=>f.endsWith('.traineddata.gz'));
  fs.copyFileSync(a.find(f=>f.includes('best'))||a[0],path.join(L,'lang',l+'.traineddata.gz'))}
const BUILD=Date.now().toString(36);
let h=fs.readFileSync(path.join(__dirname,'scanner.html'),'utf8');
h=h.replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/[^"']+\/([^\/"']+)(?=["'])/g,(m,f)=>'lib/'+f)
   .replace('https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js','lib/fontkit.umd.min.js').replace('/*OFFLINE*/false','true').replace("/*BUILD*/'dev'",JSON.stringify(BUILD)).replace('</head>','<link rel="manifest" href="manifest.json"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"></head>');
fs.writeFileSync(path.join(D,'index.html'),h);
fs.writeFileSync(path.join(D,'icon.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="110" fill="#19bcaa"/><path d="M160 96h140l72 72v248H160z" fill="#fff"/><path d="M200 250h120M200 300h120M200 350h80" stroke="#19bcaa" stroke-width="18" stroke-linecap="round"/></svg>');
const zl=require('zlib');
function png(n){ // PNG-иконка без внешних библиотек
  const row=n*4+1,raw=Buffer.alloc(row*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,pg=u>.31&&u<.72&&v>.19&&v<.81,ln=pg&&u>.39&&u<.64&&[.45,.55,.65].some(c=>Math.abs(v-c)<.015);
    raw.set(pg&&!ln?[255,255,255,255]:[25,188,170,255],y*row+1+x*4)}
  const crc=b=>{let c=~0;for(const k of b){c^=k;for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xEDB88320:c>>>1}return(~c)>>>0};
  const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(4),c=Buffer.alloc(4);o.writeUInt32BE(d.length);c.writeUInt32BE(crc(b));return Buffer.concat([o,b,c])};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(n,0);ih.writeUInt32BE(n,4);ih[8]=8;ih[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zl.deflateSync(raw)),ch('IEND',Buffer.alloc(0))])}
['icon-192.png','icon-512.png','icon-192-maskable.png','icon-512-maskable.png'].forEach(f=>fs.copyFileSync(path.join(__dirname,'icons',f),path.join(D,f)));
const ACC=['application/pdf','image/*','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel','text/csv','text/plain','text/markdown','text/html','application/json','application/xml','application/rtf','.pdf','.docx','.xlsx','.xls','.csv','.txt','.md','.json','.xml','.html','.rtf'];
const SHARE={action:'./share-target',method:'POST',enctype:'multipart/form-data',params:{files:[{name:'files',accept:ACC}]}};
const FH=[{action:'./index.html',name:'PDF Scanner offline',accept:{'application/pdf':['.pdf'],'image/*':['.jpg','.jpeg','.png','.webp','.gif','.bmp'],'application/vnd.openxmlformats-officedocument.wordprocessingml.document':['.docx'],'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx'],'application/vnd.ms-excel':['.xls'],'text/csv':['.csv'],'text/plain':['.txt','.md'],'text/html':['.html'],'application/json':['.json'],'application/xml':['.xml'],'application/rtf':['.rtf']}}];
fs.writeFileSync(path.join(D,'manifest.json'),JSON.stringify({id:'./',name:'PDF Scanner offline',short_name:'PDF Scanner',lang:'ru',start_url:'./index.html',scope:'./',display:'standalone',orientation:'portrait',background_color:'#f3f6f7',theme_color:'#19bcaa',categories:['productivity','business'],share_target:SHARE,file_handlers:FH,icons:[192,512].flatMap(n=>['any','maskable'].map(p=>({src:p==='any'?`icon-${n}.png`:`icon-${n}-maskable.png`,sizes:`${n}x${n}`,type:'image/png',purpose:p})))}));
fs.writeFileSync(path.join(D,'privacy.html'),`<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Политика конфиденциальности</title></head><body style="font:16px/1.5 system-ui;max-width:720px;margin:auto;padding:16px"><h1>Политика конфиденциальности: PDF Scanner offline</h1><p>Приложение не собирает и не передаёт ваши данные на серверы. Фото, документы, подписи и распознанный текст обрабатываются и хранятся только на вашем устройстве.</p><p>Камера используется только для сканирования документов. Читаются только те файлы, которые вы выбрали сами. Рекламы и аналитики в приложении нет.</p><p>Когда вы нажимаете «Поделиться», файл передаётся приложению, которое вы выбрали сами, например мессенджеру или Google Диску. Дальше действуют правила этого приложения.</p><p>Контакт для вопросов: <b>natasausik99@gmail.com</b></p></body></html>`);
fs.writeFileSync(path.join(D,'.nojekyll'),'');
const wk=path.join(__dirname,'.well-known');
if(fs.existsSync(wk)){fs.mkdirSync(path.join(D,'.well-known'),{recursive:true});for(const f of fs.readdirSync(wk))fs.copyFileSync(path.join(wk,f),path.join(D,'.well-known',f))}
const files=walk(D).map(f=>path.relative(D,f).split(path.sep).join('/'));
fs.writeFileSync(path.join(D,'sw.js'),`const C='scan-${BUILD}',F=${JSON.stringify(['./',...files])};
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(C),cs=await self.clients.matchAll({includeUncontrolled:true});let i=0;
for(const u of F){await c.add(new Request(u,{cache:'no-cache'}));i++;cs.forEach(x=>x.postMessage({t:'dl',i:i,n:F.length,u:u}))}
self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='shared').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,p=new URL(q.url).pathname;
if(q.method==='POST'&&p.endsWith('/share-target')){e.respondWith((async()=>{const fd=await q.formData(),fs=fd.getAll('files'),c=await caches.open('shared');
for(const k of await c.keys())await c.delete(k);
let i=0;for(const f of fs){if(!f||!f.name)continue;await c.put('/shared-'+i,new Response(f,{headers:{'Content-Type':f.type||'application/octet-stream','X-Name':encodeURIComponent(f.name)}}));i++}
return Response.redirect(new URL('./index.html?shared='+i,self.registration.scope).href,303)})());return}
if(p.endsWith('/version.json')||p.endsWith('/sw.js'))return;
e.respondWith(caches.match(q,{ignoreSearch:true}).then(r=>r||fetch(q)))});`);
fs.writeFileSync(path.join(D,'version.json'),JSON.stringify({build:BUILD,date:new Date().toISOString().slice(0,16).replace('T',' ')+' UTC',files:files.filter(f=>f!=='.nojekyll')}));
console.log('Готово: папка dist/. Загрузите её на https-хостинг один раз и откройте на телефоне.');
