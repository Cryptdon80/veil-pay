/* VeilPay sign-in: WalletConnect/wallet primary, Firebase Google + email/password, guest. Firebase project veilpay-fb2a6 (Spark free). Saved invoices sync to Firestore users/{uid}/invoices. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del:function(k){try{localStorage.removeItem(k)}catch(e){}}};
var session=store.get('veil-session',{});
var FIREBASE_CONFIG=window.VEIL_FIREBASE_CONFIG||store.get('veil-firebase-config',null)||{apiKey:'AIzaSyDQiQ2UCvST4iMTUUA9uObpEWNHq_l7kyc',authDomain:'veilpay-fb2a6.firebaseapp.com',projectId:'veilpay-fb2a6',storageBucket:'veilpay-fb2a6.firebasestorage.app',messagingSenderId:'440697635544',appId:'1:440697635544:web:0207e66a4603b158454dad'};
function identity(){return (session.wallet||session.email||'guest').toLowerCase()}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function short(a){return a?a.slice(0,6)+'...'+a.slice(-4):''}
var css=document.createElement('style');css.textContent=[
'header.topbar,.topbar{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:10px}',
'.topbar .brand{flex:0 1 auto;min-width:0;white-space:nowrap}.topbar .spacer{flex:1 1 auto}',
'body.veil-signed-out #menuBtn,body.veil-signed-out #statusPill,body.veil-signed-out .topbar a[href="#proof"]{display:none!important}',
'body.veil-signed-in .veil-auth-btn{display:none!important}',
'.veil-auth-btn{margin-left:2px;padding:9px 18px;border-radius:999px;border:1px solid #d9c84a;background:#111;color:#f5d90a;font-weight:700;cursor:pointer;white-space:nowrap;flex:0 0 auto}',
'[data-theme=dark] .veil-auth-btn{background:#f5d90a;color:#111}',
'#themeBtn{flex:0 0 auto}#menuBtn{flex:0 0 auto;white-space:nowrap}',
'.veil-modal{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(8,8,10,.62);backdrop-filter:blur(8px);overflow:auto}',
'.veil-modal.open{display:flex}',
'.veil-card{width:min(980px,100%);max-height:94vh;overflow:auto;display:grid;grid-template-columns:1.05fr .95fr;border-radius:24px;overflow:hidden;background:#fff;color:#141414;box-shadow:0 30px 80px rgba(0,0,0,.35)}',
'[data-theme=dark] .veil-card{background:#15161a;color:#f4f4f5}',
'.veil-main{padding:36px}.veil-main h2{margin:0 0 6px;font-size:30px;line-height:1.1}.veil-muted{opacity:.72;font-size:14px;line-height:1.5}',
'.veil-visual{padding:34px;background:linear-gradient(160deg,#17181d,#2a2403 62%,#8a7600 135%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center}',
'.veil-phone{width:min(250px,78vw);background:#101114;border:3px solid #3a3b42;border-radius:34px;padding:16px;box-shadow:0 24px 50px rgba(0,0,0,.45);text-align:left}',
'.veil-phone .notch{width:70px;height:5px;border-radius:99px;background:#3a3b42;margin:0 auto 14px}',
'.veil-phone .amt{font-size:30px;font-weight:800;color:#f5d90a}.veil-phone .line{display:flex;justify-content:space-between;font-size:12px;opacity:.9;padding:7px 0;border-top:1px solid #2c2d33}',
'.veil-phone img{width:132px;height:132px;display:block;margin:12px auto 6px;background:#fff;padding:7px;border-radius:14px}',
'.veil-opt{display:flex;width:100%;align-items:center;justify-content:center;gap:10px;margin:11px 0;padding:15px 16px;border-radius:14px;border:1px solid #ddd;background:transparent;color:inherit;font-weight:700;cursor:pointer;font-size:15px}',
'[data-theme=dark] .veil-opt{border-color:#34363d}.veil-opt.primary{background:#f5d90a;color:#111;border-color:#f5d90a}',
'.veil-row{display:flex;gap:10px;flex-wrap:wrap}.veil-row .veil-opt{flex:1;justify-content:center}',
'.veil-input{width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #ccc;background:transparent;color:inherit;margin:7px 0;font-size:15px}',
'.veil-pw{position:relative}.veil-pw button{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:inherit;font-weight:700;cursor:pointer;padding:8px}',
'.veil-links{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:4px 0 8px}.veil-links button{border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;font-weight:600;padding:4px 0}',
'.veil-qr{display:none;text-align:center;padding:14px;border:1px dashed #c9b93a;border-radius:16px;margin:10px 0}.veil-qr.open{display:block}.veil-qr img{width:190px;height:190px;background:#fff;padding:8px;border-radius:12px}',
'.veil-status{min-height:22px;font-size:14px;margin:10px 0}.veil-x{float:right;border:0;background:none;font-size:26px;color:inherit;cursor:pointer;line-height:1}',
'.veil-dash{max-width:1180px;margin:28px auto;padding:26px;border-radius:22px;border:1px solid rgba(160,140,0,.35);background:rgba(245,217,10,.06)}',
'.veil-inv{display:flex;justify-content:space-between;gap:12px;padding:13px 0;border-top:1px solid rgba(128,128,128,.25);flex-wrap:wrap}',
'@media(max-width:720px){.veil-modal{padding:10px;align-items:flex-start}.veil-card{grid-template-columns:1fr}.veil-main{padding:24px}.veil-visual{padding:24px}.veil-main h2{font-size:25px}.topbar{gap:7px}.veil-auth-btn{padding:8px 13px}}'
].join('');document.head.appendChild(css);
var host=location.host+location.pathname;
var links={metamask:'https://metamask.app.link/dapp/'+host,trust:'https://link.trustwallet.com/open_url?coin_id=20000714&url='+encodeURIComponent(location.href)};
var qrSite='https://api.qrserver.com/v1/create-qr-code/?size=240x240&data='+encodeURIComponent(links.metamask);
var wrap=document.createElement('div');
wrap.innerHTML='<div class="veil-modal" id="veilAuth" role="dialog" aria-modal="true" aria-label="Sign in to VeilPay"><div class="veil-card">'
+'<section class="veil-main"><button class="veil-x" id="veilClose" aria-label="Close">×</button><h2>Sign in to VeilPay</h2><p class="veil-muted">Connect a wallet, or use Google / email so your saved invoices follow you.</p>'
+'<button class="veil-opt primary" id="veilWallet">⬢ Connect with WalletConnect</button>'
+'<button class="veil-opt" id="veilQrBtn">▦ Scan QR / open in mobile wallet</button>'
+'<div class="veil-qr" id="veilQr"><img alt="QR code to open VeilPay in a mobile wallet" src="'+qrSite+'"><p class="veil-muted">Scan to open VeilPay in MetaMask. This QR opens the app; it is not a WalletConnect pairing QR unless a WalletConnect project ID is configured.</p><div class="veil-row"><a class="veil-opt" href="'+links.metamask+'">MetaMask</a><a class="veil-opt" href="'+links.trust+'">Trust Wallet</a></div></div>'
+'<button class="veil-opt" id="veilGoogle"><b>G</b>&nbsp; Continue with Google</button>'
+'<p class="veil-muted" style="text-align:center">— or with email —</p>'
+'<form id="veilEmailForm"><input class="veil-input" id="veilEmail" type="email" autocomplete="email" placeholder="you@example.com" required>'
+'<div class="veil-pw"><input class="veil-input" id="veilPassword" type="password" autocomplete="current-password" placeholder="Password" required minlength="6"><button type="button" id="veilShow">Show</button></div>'
+'<div class="veil-links"><button type="button" id="veilForgot">Forgot password?</button><button type="button" id="veilToggleMode">Create account</button></div>'
+'<button class="veil-opt primary" id="veilEmailSubmit" type="submit">Sign in with email</button></form>'
+'<button class="veil-opt" id="veilEmailLink">Email me a sign-in link</button>'
+'<button class="veil-opt" id="veilGuest">Explore as guest →</button>'
+'<div class="veil-status" id="veilStatus" aria-live="polite"></div></section>'
+'<aside class="veil-visual" aria-label="VeilPay invoice preview"><div class="veil-phone"><div class="notch"></div><div style="font-size:12px;opacity:.75">VEILPAY INVOICE</div><div class="amt">0.25 BNB</div><div class="line"><span>Invoice</span><b>#VP-1042</b></div><div class="line"><span>Network</span><b>BNB Chain</b></div><div class="line"><span>Status</span><b>Ready to pay</b></div><img alt="QR proof to open VeilPay" src="'+qrSite+'"><div style="text-align:center;font-size:12px;opacity:.8">Scan to open VeilPay</div></div><p class="veil-muted" style="color:#fff">Confidential invoices, saved to your account and ready on any device.</p></aside>'
+'</div></div>';
document.body.appendChild(wrap);
var modal=$('#veilAuth'),status=$('#veilStatus'),mode='signin';
function open(){modal.classList.add('open')}function close(){modal.classList.remove('open')}
function say(m){status.textContent=m}
$('#veilClose').onclick=close;modal.addEventListener('click',function(e){if(e.target===modal)close()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
$('#veilQrBtn').onclick=function(){$('#veilQr').classList.toggle('open')};
$('#veilShow').onclick=function(){var p=$('#veilPassword');p.type=p.type==='password'?'text':'password';this.textContent=p.type==='password'?'Show':'Hide'};
$('#veilToggleMode').onclick=function(){mode=mode==='signin'?'create':'signin';$('#veilEmailSubmit').textContent=mode==='create'?'Create account':'Sign in with email';this.textContent=mode==='create'?'Already have an account? Sign in':'Create account';$('#veilPassword').autocomplete=mode==='create'?'new-password':'current-password'};
async function connectWallet(){
 var wcId=window.VEIL_WALLETCONNECT_PROJECT_ID||localStorage.getItem('veil-wc-project-id');
 if(wcId){try{say('Opening WalletConnect QR…');var m=await import('https://esm.sh/@walletconnect/ethereum-provider@2');var provider=await m.EthereumProvider.init({projectId:wcId,chains:[97],optionalChains:[56],showQrModal:true,metadata:{name:'VeilPay',description:'Confidential invoices for BNB Chain',url:location.origin,icons:[location.origin+'/logo.svg']}});await provider.enable();var accts=await provider.request({method:'eth_accounts'});session={wallet:accts[0],chainId:97,provider:'walletconnect'};saveSession();close();say('');return}catch(e){say('WalletConnect: '+(e.message||e))}}
 if(!window.ethereum){$('#veilQr').classList.add('open');say('No browser wallet found. Scan the QR to open VeilPay in a mobile wallet, or add a free WalletConnect project ID for a pairing QR.');return}
 try{say('Connecting wallet…');var accounts=await window.ethereum.request({method:'eth_requestAccounts'});try{await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:'0x61'}]})}catch(e){}
 session={wallet:accounts[0],chainId:97,provider:'wallet'};saveSession();close();}catch(e){say('Wallet: '+(e.message||e))}
}
$('#veilWallet').onclick=connectWallet;
var fb=null,fbUser=null,cloudTimer=null,lastCloudHash='';
async function firebase(){
 if(fb)return fb;
 var appMod=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
 var authMod=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
 var fsMod=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
 var app=appMod.initializeApp(FIREBASE_CONFIG);
 fb={app:app,auth:authMod.getAuth(app),db:fsMod.getFirestore(app),authMod:authMod,fsMod:fsMod};
 authMod.onAuthStateChanged(fb.auth,function(user){fbUser=user;if(user){session={email:user.email||'',uid:user.uid,provider:(user.providerData[0]&&user.providerData[0].providerId)||'firebase'};saveSession();syncInvoicesFromCloud();}});
 return fb;
}
function friendly(e){var c=(e&&e.code)||'';if(c.indexOf('popup-closed')>-1)return 'Google sign-in was closed before finishing.';if(c.indexOf('unauthorized-domain')>-1)return 'This domain is not yet authorized in Firebase Authentication.';if(c.indexOf('invalid-credential')>-1||c.indexOf('wrong-password')>-1)return 'Email or password is incorrect.';if(c.indexOf('email-already-in-use')>-1)return 'That email already has an account — sign in instead.';if(c.indexOf('weak-password')>-1)return 'Use a password of at least 6 characters.';return (e&&e.message)||String(e)}
$('#veilGoogle').onclick=async function(){try{say('Opening Google sign-in…');var f=await firebase();var provider=new f.authMod.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});var r=await f.authMod.signInWithPopup(f.auth,provider);session={email:r.user.email,uid:r.user.uid,provider:'google'};saveSession();close();}catch(e){say('Google: '+friendly(e))}};
$('#veilEmailForm').addEventListener('submit',async function(ev){ev.preventDefault();var email=$('#veilEmail').value.trim(),pw=$('#veilPassword').value;try{say(mode==='create'?'Creating account…':'Signing in…');var f=await firebase();var r=mode==='create'?await f.authMod.createUserWithEmailAndPassword(f.auth,email,pw):await f.authMod.signInWithEmailAndPassword(f.auth,email,pw);session={email:r.user.email,uid:r.user.uid,provider:'email'};saveSession();close();}catch(e){say(friendly(e))}});
$('#veilForgot').onclick=async function(){var email=$('#veilEmail').value.trim();if(!email){say('Enter your email first, then tap Forgot password.');return}try{var f=await firebase();await f.authMod.sendPasswordResetEmail(f.auth,email);say('Password reset email sent to '+email)}catch(e){say(friendly(e))}};
$('#veilEmailLink').onclick=async function(){var email=$('#veilEmail').value.trim();if(!email){say('Enter your email first.');return}try{var f=await firebase();await f.authMod.sendSignInLinkToEmail(f.auth,email,{url:location.href.split('#')[0],handleCodeInApp:true});localStorage.setItem('veil-email-link',email);say('Sign-in link sent to '+email)}catch(e){say(friendly(e))}};
$('#veilGuest').onclick=function(){session={guest:true,provider:'guest'};saveSession();close();showDashboard()};
function myInvoices(){var all=store.get('veil-invoices',[]);var me=identity();return all.filter(function(i){return !i.owner||i.owner===me})}
async function syncInvoicesFromCloud(){if(!fbUser)return;try{var f=await firebase();var col=f.fsMod.collection(f.db,'users',fbUser.uid,'invoices');var snap=await f.fsMod.getDocs(col);var cloud=[];snap.forEach(function(d){cloud.push(Object.assign({id:d.id},d.data()))});
 var local=store.get('veil-invoices',[]),byId={};local.concat(cloud).forEach(function(i){if(i&&i.id)byId[i.id]=Object.assign({},byId[i.id]||{},i,{owner:identity()})});
 var merged=Object.keys(byId).map(function(k){return byId[k]});store.set('veil-invoices',merged);lastCloudHash=JSON.stringify(merged);await pushInvoicesToCloud(merged,true);renderDashboard();}catch(e){console.warn('VeilPay cloud sync',e)}}
async function pushInvoicesToCloud(list,force){if(!fbUser)return;var invoices=list||myInvoices();var hash=JSON.stringify(invoices);if(!force&&hash===lastCloudHash)return;lastCloudHash=hash;try{var f=await firebase();for(var n=0;n<invoices.length;n++){var inv=invoices[n];if(!inv.id)continue;await f.fsMod.setDoc(f.fsMod.doc(f.db,'users',fbUser.uid,'invoices',String(inv.id)),Object.assign({},inv,{owner:identity(),updatedAt:Date.now()}),{merge:true})}}catch(e){console.warn('VeilPay cloud save',e)}}
setInterval(function(){if(fbUser)pushInvoicesToCloud()},8000);
document.addEventListener('veil:invoices-changed',function(){pushInvoicesToCloud()});
function signedIn(){return !!(session.wallet||session.email||session.guest)}
function saveSession(){store.set('veil-session',session);render()}
var authBtn=document.createElement('button');authBtn.className='veil-auth-btn';authBtn.id='veilAuthBtn';authBtn.textContent='Sign in';authBtn.onclick=open;
function placeAuthBtn(){var bar=$('.topbar')||$('header');if(!bar)return;var menu=$('#menuBtn'),theme=$('#themeBtn');if(menu&&authBtn.parentNode!==bar)bar.insertBefore(authBtn,menu);else if(theme&&authBtn.parentNode!==bar)theme.after(authBtn);else if(authBtn.parentNode!==bar)bar.appendChild(authBtn)}
function menuExtras(){var panel=$('#menuPanel');if(!panel||$('#veilMenuDash'))return;var d=document.createElement('button');d.id='veilMenuDash';d.className='veil-opt';d.textContent='Dashboard — saved invoices';d.onclick=function(){showDashboard()};var o=document.createElement('button');o.id='veilMenuOut';o.className='veil-opt';o.textContent='Sign out';o.onclick=signOut;panel.appendChild(d);panel.appendChild(o)}
async function signOut(){try{if(fb)await fb.authMod.signOut(fb.auth)}catch(e){}fbUser=null;session={};store.del('veil-session');render();var dash=$('#veilDash');if(dash)dash.remove()}
function render(){placeAuthBtn();menuExtras();var inn=signedIn();document.body.classList.toggle('veil-signed-in',inn);document.body.classList.toggle('veil-signed-out',!inn);authBtn.textContent='Sign in';var dashBtn=$('#veilMenuDash'),outBtn=$('#veilMenuOut');if(dashBtn)dashBtn.style.display=inn?'':'none';if(outBtn)outBtn.style.display=inn?'':'none';renderDashboard()}
function renderDashboard(){var old=$('#veilDash');if(!signedIn()){if(old)old.remove();return}if(!old){old=document.createElement('section');old.id='veilDash';old.className='veil-dash';var main=$('main')||document.body;main.insertBefore(old,main.children[1]||null)}
 var inv=myInvoices();var who=session.wallet?short(session.wallet):(session.email||'Guest');var cloud=fbUser?'Saved invoices sync to Firebase (veilpay-fb2a6).':(session.guest?'Guest invoices stay on this device. Sign in with Google/email to sync.':'Invoices are saved on this device.');
 old.innerHTML='<h2 style="margin:0 0 4px">Dashboard</h2><p class="veil-muted">Signed in as <b>'+esc(who)+'</b>'+(session.provider?' · '+esc(session.provider):'')+'. '+cloud+'</p>'
 +(inv.length?inv.map(function(i){return '<div class="veil-inv"><span><b>'+esc(i.title||i.id||'Invoice')+'</b><br><small>'+esc(i.status||'saved')+'</small></span><b>'+esc(i.amount||'')+' '+esc(i.token||i.currency||'')+'</b></div>'}).join(''):'<p class="veil-muted">No saved invoices yet. Create one below and it will appear here.</p>')
 +'<div class="veil-row"><a class="veil-opt primary" href="#create">Create invoice</a><button class="veil-opt" id="veilDashOut">Sign out</button></div>';
 var out=$('#veilDashOut');if(out)out.onclick=signOut;}
function showDashboard(){renderDashboard();var d=$('#veilDash');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})}
window.VeilAuth={open:open,close:close,session:function(){return session},dashboard:showDashboard,signOut:signOut,firebaseConfig:FIREBASE_CONFIG};
render();setTimeout(render,600);setTimeout(render,1800);
firebase().then(async function(f){try{if(f.authMod.isSignInWithEmailLink(f.auth,location.href)){var email=localStorage.getItem('veil-email-link')||prompt('Confirm your email to finish signing in');if(email){var r=await f.authMod.signInWithEmailLink(f.auth,email,location.href);session={email:r.user.email,uid:r.user.uid,provider:'email-link'};saveSession();history.replaceState({},'',location.pathname)}} }catch(e){say(friendly(e))}}).catch(function(e){console.warn('Firebase init',e)});
})();

/* Header patch for veil-bar markup: single row; signed-out logo left, moon then Sign in rightmost; signed-in moon then Menu rightmost. */
(function(){var s=document.createElement('style');s.textContent='.veil-bar{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:10px}.veil-bar .veil-logo{flex:0 1 auto;min-width:0;white-space:nowrap}.veil-bar .veil-spacer{flex:1 1 auto}body.veil-signed-out #menuBtn,body.veil-signed-out .veil-status,body.veil-signed-out .veil-cta-cell{display:none!important}#themeBtn{flex:0 0 auto;order:90}.veil-auth-btn{order:91}#menuBtn{order:92;flex:0 0 auto}@media(max-width:720px){.veil-bar{gap:7px;padding-left:12px;padding-right:12px}.veil-bar .veil-logo{font-size:19px}}';document.head.appendChild(s);
function extras(){var panel=document.querySelector('#menu');if(!panel)return;var inn=document.body.classList.contains('veil-signed-in');var d=document.querySelector('#veilMenuDash2');if(!d){d=document.createElement('button');d.id='veilMenuDash2';d.className='veil-opt';d.textContent='Dashboard — saved invoices';d.onclick=function(){window.VeilAuth&&window.VeilAuth.dashboard()};panel.appendChild(d);var o=document.createElement('button');o.id='veilMenuOut2';o.className='veil-opt';o.textContent='Sign out';o.onclick=function(){window.VeilAuth&&window.VeilAuth.signOut()};panel.appendChild(o)}d.style.display=inn?'':'none';var o2=document.querySelector('#veilMenuOut2');if(o2)o2.style.display=inn?'':'none'}
setInterval(extras,1000);extras();})();

(function(){function fix(){var inn=document.body.classList.contains('veil-signed-in');var m=document.querySelector('#menuBtn');if(m)m.style.setProperty('display',inn?'':'none','important');document.querySelectorAll('.veil-status,.veil-cta-cell').forEach(function(el){el.style.setProperty('display',inn?'':'none','important')})}setInterval(fix,500);fix();})();
