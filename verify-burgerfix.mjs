import {spawn} from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root=path.dirname(new URL(import.meta.url).pathname);
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.md':'text/plain','.json':'application/json'};
const server=http.createServer((req,res)=>{let u=decodeURIComponent(new URL(req.url,'http://x').pathname);if(u==='/')u='/index.html';const f=path.join(root,u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('nf')}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const port=server.address().port;
const profile='/tmp/veil-light-'+Date.now();
const chrome=spawn('/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
let wsUrl; for(let i=0;i<60;i++){try{const t=fs.readFileSync(profile+'/DevToolsActivePort','utf8').trim().split('\n');const list=await (await fetch(`http://127.0.0.1:${t[0]}/json/list`)).json();wsUrl=list[0].webSocketDebuggerUrl;break}catch{await new Promise(r=>setTimeout(r,250))}}
const ws=new WebSocket(wsUrl); await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
let id=0; const pending=new Map(); const errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)} if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
const send=(method,params={})=>new Promise(res=>{const i=++id;pending.set(i,res);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async expr=>{const m=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true}); if(m.result.exceptionDetails)throw new Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0; const check=(n,ok,x='')=>{console.log(ok?'PASS':'FAIL',n,x); ok?pass++:fail++};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
await send('Page.navigate',{url:`http://127.0.0.1:${port}/`}); await sleep(2000);
const shot=async n=>{const m=await send('Page.captureScreenshot',{format:'png'});fs.mkdirSync(path.join(root,'screenshots'),{recursive:true});fs.writeFileSync(path.join(root,'screenshots',n),Buffer.from(m.result.data,'base64'));console.log('shot',n)};
const tapXY=async(x,y)=>{await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await sleep(60);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(750)};
const tapEl=async expr=>{const pt=await ev(`(()=>{const e=${expr};if(!e)return null;const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,top:r.top}})()`); if(!pt)throw new Error('no el '+expr); await tapXY(pt.x,pt.y); return pt};
const state=()=>ev(`(()=>{const b=document.getElementById('menuBtn'),p=document.getElementById('menu'),h=document.querySelector('header');
 const br=b.getBoundingClientRect(),pr=p.getBoundingClientRect(),cs=getComputedStyle(p);
 const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
 const bodyBg=getComputedStyle(document.body).backgroundColor, navBg=getComputedStyle(h).backgroundColor;
 const heroBg=getComputedStyle(document.querySelector('.cl-hero')).backgroundImage;
 const lede=getComputedStyle(document.querySelector('.lede')).color;
 const h1=getComputedStyle(document.querySelector('h1')).color;
 return{burgerW:Math.round(br.width),burgerH:Math.round(br.height),burgerTop:Math.round(br.top),rightGap:Math.round(innerWidth-br.right),
 panelOpen:p.classList.contains('open'),menuAria:p.getAttribute('aria-hidden'),burgers:document.querySelectorAll('#menuBtn,.cl-burger').length,panels:document.querySelectorAll('#menu,.cl-panel').length,hit:(()=>{const e=document.elementFromPoint(br.left+br.width/2,br.top+br.height/2);return e===b||b.contains(e)})(),panelW:Math.round(pr.width),panelH:Math.round(pr.height),panelVis:cs.visibility,aria:b.getAttribute('aria-expanded'),label:b.getAttribute('aria-label'),
 scrollY:Math.round(scrollY),scrollW:document.documentElement.scrollWidth,hash:location.hash,bodyBg,navBg,heroBg,lede,h1,
 bodyLum:+lum(bodyBg).toFixed(3),navLum:+lum(navBg).toFixed(3),
 brand:document.querySelector('.brand').textContent.trim().replace(/\\s+/g,' '),
 emailPill:document.body.innerText.includes('Send email')}})()`);


let s=await state(); console.log('home',s);
check('light body/nav',s.bodyLum>0.7&&s.navLum>0.7);
check('one 42 burger hit closed no overflow',s.burgerW===42&&s.burgerH===42&&s.hit&&s.burgers===1&&s.panels===1&&!s.panelOpen&&s.aria==='false'&&s.menuAria==='true'&&s.scrollW===390,JSON.stringify(s));
await shot('burgerfix-home-390.png');
const links=[['Studio','#studio'],['Audiences','#audiences'],['Verify a packet','#verify'],['Proof and limits','#proof'],['Roadmap','#roadmap']];
for(const [label,hash] of links){
 await ev(`window.scrollTo(0,document.body.scrollHeight)`); await sleep(500); s=await state();
 check(label+' burger reachable scrolled hit',s.burgerTop>=0&&s.burgerTop<40&&s.hit,`top=${s.burgerTop} y=${s.scrollY}`);
 await tapEl(`document.getElementById('menuBtn')`); s=await state();
 check(label+' panel current screen X aria',s.panelOpen&&s.panelVis==='visible'&&s.panelW<=390&&s.aria==='true'&&s.label==='Close menu'&&s.menuAria==='false',JSON.stringify(s));
 if(label==='Studio')await shot('burgerfix-menu-390.png');
 await tapEl(`[...document.querySelectorAll('#menu a')].find(a=>a.textContent.includes(${JSON.stringify(label)}))`); await sleep(600); s=await state();
 const targetTop=await ev(`Math.round(document.querySelector(${JSON.stringify(hash)}).getBoundingClientRect().top)`);
 check(label+' lands closes reverts',!s.panelOpen&&s.panelVis==='hidden'&&s.aria==='false'&&s.label==='Open menu'&&s.hash===hash&&targetTop>-20&&targetTop<180,`hash=${s.hash} targetTop=${targetTop} y=${s.scrollY}`);
 await ev(`window.scrollTo(0,0)`); await sleep(500); s=await state();
 check(label+' top clean',!s.panelOpen&&s.scrollY<5);
}
// X toggle + Escape + outside
await tapEl(`document.getElementById('menuBtn')`); s=await state(); check('open for X',s.panelOpen&&s.label==='Close menu');
await tapEl(`document.getElementById('menuBtn')`); s=await state(); check('X tap closes reverts',!s.panelOpen&&s.aria==='false'&&s.label==='Open menu');
await tapEl(`document.getElementById('menuBtn')`);
await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'}); await sleep(500); s=await state(); check('Escape closes',!s.panelOpen&&s.aria==='false');
await shot('burgerfix-top-clean-390.png');
check('no page errors',errors.length===0,errors.join(';'));
console.log(`RESULT ${pass} pass ${fail} fail`);
ws.close(); chrome.kill(); server.close(); process.exit(fail?1:0);
