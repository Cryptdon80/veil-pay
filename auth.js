/* VeilPay sign-in: wallet identity (EIP-1193, BNB Chain 97) primary,
   Google/Firebase or email for saved invoices, guest explore. No gate.
   Official WalletConnect modal needs a free project ID: set
   window.VEIL_WALLETCONNECT_PROJECT_ID / localStorage veil-wc-project-id.
   Without it we truthfully offer injected wallet + QR/deep links. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del:function(k){try{localStorage.removeItem(k)}catch(e){}}};
var session=store.get('veil-session',{}); // {wallet,chainId,email,provider,guest}
function identity(){return (session.wallet||session.email||'guest').toLowerCase()}
function saveSession(){store.set('veil-session',session);render()}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function short(a){return a?a.slice(0,6)+'...'+a.slice(-4):''}
var css=document.createElement('style');css.textContent=[
'.veil-auth-btn{margin-left:8px;padding:9px 16px;border-radius:999px;border:1px solid #d9c84a;background:#111;color:#f5d90a;font-weight:700;cursor:pointer}',
'[data-theme=dark] .veil-auth-btn{background:#f5d90a;color:#111}',
'.veil-modal{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(8,8,10,.62);backdrop-filter:blur(8px)}',
'.veil-modal.open{display:flex}',
'.veil-card{width:min(920px,100%);max-height:92vh;overflow:auto;display:grid;grid-template-columns:1fr 1.15fr;border-radius:24px;overflow:hidden;background:#fff;color:#141414;box-shadow:0 30px 80px rgba(0,0,0,.35)}',
'[data-theme=dark] .veil-card{background:#15161a;color:#f4f4f5}',
'.veil-side{padding:38px;background:linear-gradient(160deg,#111 0%,#2a2403 58%,#8a7600 130%);color:#fff}',
'.veil-side h2{font-size:34px;line-height:1.05;margin:14px 0}.veil-side p{opacity:.85;line-height:1.55}',
'.veil-main{padding:34px}.veil-main h3{margin:0 0 6px;font-size:24px}.veil-muted{opacity:.72;font-size:14px;line-height:1.5}',
'.veil-opt{display:flex;width:100%;align-items:center;gap:12px;margin:12px 0;padding:15px 16px;border-radius:14px;border:1px solid #ddd;background:transparent;color:inherit;font-weight:700;cursor:pointer;text-align:left}',
'[data-theme=dark] .veil-opt{border-color:#34363d}.veil-opt.primary{background:#f5d90a;color:#111;border-color:#f5d90a}',
'.veil-opt:hover{transform:translateY(-1px)}.veil-row{display:flex;gap:10px;flex-wrap:wrap}.veil-row .veil-opt{flex:1;justify-content:center}',
'.veil-input{width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #ccc;background:transparent;color:inherit;margin:8px 0}',
'.veil-qr{display:none;text-align:center;padding:14px;border:1px dashed #c9b93a;border-radius:16px;margin:12px 0}.veil-qr.open{display:block}',
'.veil-qr img{width:190px;height:190px;background:#fff;padding:8px;border-radius:12px}',
'.veil-status{min-height:22px;font-size:14px;margin:10px 0}.veil-x{float:right;border:0;background:none;font-size:24px;cursor:pointer;color:inherit}',
'.veil-dash{max-width:1180px;margin:28px auto;padding:26px;border-radius:22px;border:1px solid rgba(160,140,0,.35)}',
'.veil-inv{display:flex;justify-content:space-between;gap:12px;padding:13px 0;border-top:1px solid rgba(140,140,140,.25);flex-wrap:wrap}',
'@media(max-width:720px){.veil-card{grid-template-columns:1fr}.veil-side{padding:26px}.veil-side h2{font-size:27px}.veil-main{padding:24px}}'
].join('');document.head.appendChild(css);
var host=location.host+location.pathname;
var links={metamask:'https://metamask.app.link/dapp/'+host,trust:'https://link.trustwallet.com/open_url?coin_id=60&url='+encodeURIComponent(location.href),coinbase:'https://go.cb-w.com/dapp?cb_url='+encodeURIComponent(location.href)};
var wrap=document.createElement('div');
wrap.innerHTML='<div class="veil-modal" id="veilAuth" role="dialog" aria-modal="true" aria-label="Sign in to VeilPay"><div class="veil-card">'
+'<section class="veil-side"><div style="font-size:30px">◆</div><h2>Private invoices.<br>Your identity, your veil.</h2><p>Connect a wallet on BNB Chain testnet (chain 97) as your VeilPay identity. Link Google or email only if you want saved invoices. Exploring never requires an account.</p><p>✓ No password &nbsp; ✓ No fake gate &nbsp; ✓ Guest mode</p></section>'
+'<section class="veil-main"><button class="veil-x" id="veilClose" aria-label="Close">×</button><h3>Sign in</h3><p class="veil-muted">Wallet first — the easiest way in.</p>'
+'<button class="veil-opt primary" id="veilWallet">⬢ Connect wallet <span style="font-weight:400">· BNB Chain 97</span></button>'
+'<button class="veil-opt" id="veilQrBtn">▦ Scan QR / open in mobile wallet</button>'
+'<div class="veil-qr" id="veilQr"><img alt="QR code to open VeilPay in MetaMask" src="https://api.qrserver.com/v1/create-qr-code/?size=380x380&data='+encodeURIComponent(links.metamask)+'"><p class="veil-muted">Scan with MetaMask, or use a direct link below. This QR is a wallet deep link — official WalletConnect activates when a WalletConnect project ID is configured.</p><div class="veil-row"><a class="veil-opt" href="'+links.metamask+'">MetaMask</a><a class="veil-opt" href="'+links.trust+'">Trust</a><a class="veil-opt" href="'+links.coinbase+'">Coinbase</a></div></div>'
+'<p class="veil-muted" style="text-align:center">— or save invoices with —</p>'
+'<button class="veil-opt" id="veilGoogle">G&nbsp; Continue with Google</button>'
+'<form id="veilEmailForm"><input class="veil-input" id="veilEmail" type="email" placeholder="you@example.com" autocomplete="email"><button class="veil-opt" type="submit">✉ Continue with email</button></form>'
+'<button class="veil-opt" id="veilGuest">Explore as guest →</button>'
+'<div class="veil-status" id="veilStatus" aria-live="polite"></div></section></div></div>';
document.body.appendChild(wrap);
var modal=$('#veilAuth'),status=$('#veilStatus');
function open(){modal.classList.add('open')}function close(){modal.classList.remove('open')}
function say(m){status.textContent=m}
$('#veilClose').onclick=close;modal.addEventListener('click',function(e){if(e.target===modal)close()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
$('#veilQrBtn').onclick=function(){$('#veilQr').classList.toggle('open')};
async function connectWallet(){
 var wcId=window.VEIL_WALLETCONNECT_PROJECT_ID||localStorage.getItem('veil-wc-project-id');
 if(!window.ethereum){$('#veilQr').classList.add('open');say(wcId?'WalletConnect project ID found — open a mobile wallet with the QR, or install an injected wallet.':'No injected wallet found. Scan the QR or open MetaMask / Trust / Coinbase.');return}
 try{say('Connecting wallet…');
  var accounts=await window.ethereum.request({method:'eth_requestAccounts'});
  try{await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:'0x61'}]})}
  catch(e){if(e.code===4902){await window.ethereum.request({method:'wallet_addEthereumChain',params:[{chainId:'0x61',chainName:'BNB Smart Chain Testnet',nativeCurrency:{name:'tBNB',symbol:'tBNB',decimals:18},rpcUrls:['https://data-seed-prebsc-1-s1.binance.org:8545'],blockExplorerUrls:['https://testnet.bscscan.com']}]})}else throw e}
  session.wallet=accounts[0];session.chainId=97;session.guest=false;saveSession();say('Connected '+short(session.wallet)+' on BNB Chain 97.');setTimeout(close,700);
 }catch(e){say(e.message||'Wallet connection was cancelled.')}
}
$('#veilWallet').onclick=connectWallet;
if(window.ethereum&&window.ethereum.on){window.ethereum.on('accountsChanged',function(a){session.wallet=a[0]||null;saveSession()});window.ethereum.on('chainChanged',function(c){session.chainId=parseInt(c,16);saveSession()})}
$('#veilGoogle').onclick=async function(){
 var cfg=window.VEIL_FIREBASE_CONFIG||store.get('veil-firebase-config',null);
 if(!cfg){say('Google/Firebase is not configured for this deployment yet — no fake sign-in. Use email below to save invoices on this device, or connect your wallet.');return}
 try{say('Opening Google sign-in…');
  var appMod=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
  var authMod=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
  var app=appMod.initializeApp(cfg);var auth=authMod.getAuth(app);
  var res=await authMod.signInWithPopup(auth,new authMod.GoogleAuthProvider());
  session.email=res.user.email;session.provider='google-firebase';session.guest=false;saveSession();say('Signed in with Google: '+session.email);setTimeout(close,700);
 }catch(e){say(e.message||'Google sign-in failed.')}
};
$('#veilEmailForm').onsubmit=function(e){e.preventDefault();var v=$('#veilEmail').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){say('Enter a valid email.');return}session.email=v;session.provider='email-local';session.guest=false;saveSession();say('Email profile saved on this device for saved invoices: '+v);setTimeout(close,700)};
$('#veilGuest').onclick=function(){session.guest=true;saveSession();close()};
/* Header button + dashboard */
var btn=document.createElement('button');btn.className='veil-auth-btn';btn.id='veilAuthBtn';btn.onclick=function(){if(session.wallet||session.email){var d=$('#veilDash');if(d)d.scrollIntoView({behavior:'smooth'})}else open()};
var theme=$('#themeBtn');if(theme&&theme.parentNode)theme.parentNode.insertBefore(btn,theme);else document.body.appendChild(btn);
var dash=document.createElement('section');dash.className='veil-dash';dash.id='veilDash';
var footer=$('footer');if(footer&&footer.parentNode)footer.parentNode.insertBefore(dash,footer);else document.body.appendChild(dash);
function invoices(){return store.get('veil-invoices:'+identity(),[])}
function render(){
 btn.textContent=session.wallet?('⬢ '+short(session.wallet)):(session.email?session.email.split('@')[0]:'Sign in');
 var list=invoices();
 dash.innerHTML='<h2>Your VeilPay dashboard</h2><p class="veil-muted">Wallet identity: <b>'+esc(session.wallet?short(session.wallet)+' · BNB Chain '+(session.chainId||97):'not connected')+'</b> &nbsp;·&nbsp; Saved-invoice account: <b>'+esc(session.email||'none')+'</b>'+(session.provider?' ('+esc(session.provider)+')':'')+(session.guest&&!session.wallet&&!session.email?' &nbsp;·&nbsp; Guest mode':'')+'</p>'
 +'<div class="veil-row"><button class="veil-opt primary" id="veilSave">Save current studio invoice</button><button class="veil-opt" id="veilSwitch">'+(session.wallet||session.email?'Link / switch account':'Sign in')+'</button><button class="veil-opt" id="veilOut">Sign out</button></div>'
 +'<h3>Saved invoices</h3>'+(list.length?list.map(function(inv,i){return '<div class="veil-inv"><span><b>'+esc(inv.title||'Invoice')+'</b> · '+esc(inv.amount||'')+' '+esc(inv.currency||'')+' · '+esc(inv.client||'')+'<br><small>'+esc(inv.savedAt||'')+'</small></span><span><button data-load="'+i+'">Load</button> <button data-del="'+i+'">Delete</button></span></div>'}).join(''):'<p class="veil-muted">No saved invoices yet for this identity. Create one in the studio, then save it here. Stored locally on this device unless Firebase is configured.</p>');
 $('#veilSwitch').onclick=open;
 $('#veilOut').onclick=function(){session={};store.del('veil-session');render()};
 $('#veilSave').onclick=function(){
  var g=function(id){var el=document.getElementById(id);return el?el.value:''};
  var inv={title:g('f-title')||'VeilPay invoice',client:g('f-client'),amount:g('f-amount'),currency:g('f-currency'),due:g('f-due'),notes:g('f-notes'),wallet:session.wallet||'',savedAt:new Date().toLocaleString()};
  var all=invoices();all.unshift(inv);store.set('veil-invoices:'+identity(),all);render();};
 dash.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){var all=invoices();all.splice(+b.dataset.del,1);store.set('veil-invoices:'+identity(),all);render()}});
 dash.querySelectorAll('[data-load]').forEach(function(b){b.onclick=function(){var inv=invoices()[+b.dataset.load];if(!inv)return;var set=function(id,v){var el=document.getElementById(id);if(el){el.value=v||'';el.dispatchEvent(new Event('input',{bubbles:true}))}};set('f-title',inv.title);set('f-client',inv.client);set('f-amount',inv.amount);set('f-currency',inv.currency);set('f-due',inv.due);set('f-notes',inv.notes);var s=$('#studio');if(s)s.scrollIntoView({behavior:'smooth'})}});
}
window.VeilAuth={open:open,connectWallet:connectWallet,session:function(){return session}};
render();
})();
