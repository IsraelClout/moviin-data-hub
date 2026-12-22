const icons = {
  logo:'<path d="M3 17V8l5 5 5-8 8 12"/><path d="M3 21h18"/>',
  grid:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  orders:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6m-6 4h6"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  help:'<path d="M3 13v-2a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-4"/><rect x="2" y="11" width="5" height="7" rx="2"/><rect x="17" y="11" width="5" height="7" rx="2"/>',
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
  check:'<path d="m5 12 5 5L20 7"/>',
  wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  sliders:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="white"/><circle cx="15" cy="17" r="2" fill="white"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
function icon(name, size=20){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'}
const networks=[
  {id:'mtn',name:'MTN',logo:'MTN',sizes:[1,2,5,10,15,20],prices:[5,10,23,45,65,85]},
  {id:'telecel',name:'Telecel',logo:'T',sizes:[1,2,5,10,15,20],prices:[4.5,9,21,40,60,80]},
  {id:'airtel',name:'AirtelTigo',logo:'A',sizes:[1,2,5,10,15,20],prices:[4.5,9,22,42,62,82]}
];
const defaults={orders:[],tickets:[],profile:null,prices:{}};
let data;
try{data={...defaults,...JSON.parse(localStorage.getItem('moviin-demo-v1')||'{}')}}catch{data={...defaults}}
let page='Buy data', network='mtn', plan=0, planOffset=0;
let backendCatalog=null;
let workspaceOrders=null, workspaceTickets=null;
const adminOrders=()=>workspaceOrders??data.orders;
const adminTickets=()=>workspaceTickets??data.tickets;
async function postJson(path,body){
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||'Request failed');
  return result;
}
async function loadWorkspace(){
  if(!backendCatalog)return;
  const response=await fetch('/api/workspace');
  if(!response.ok)throw new Error('Unable to load workspace');
  const result=await response.json();
  workspaceOrders=result.orders.map(o=>({
    id:o.id,network:networks.find(n=>n.id===o.network)?.name||o.network,size:o.capacity,
    amount:o.amount_pesewas/100,phone:'••••'+o.phone_suffix,status:o.status,
    subtotal:o.subtotal_pesewas/100,discount:o.discount_pesewas/100,promoCode:o.promo_code,
    review:o.review_status,createdAt:o.created_at,date:new Date(o.created_at).toLocaleDateString('en-GH')
  }));
  workspaceTickets=result.tickets;
  const s=featureSettings();
  s.whatsapp=result.settings.whatsapp??s.whatsapp;
  s.costs=result.settings.costs??s.costs;
}
async function saveWorkspaceSettings(){
  if(!backendCatalog)return;
  const s=featureSettings();
  await postJson('/api/workspace/settings',{whatsapp:s.whatsapp,costs:s.costs});
}
const save=()=>localStorage.setItem('moviin-demo-v1',JSON.stringify(data));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'GH₵ '+Number(n).toFixed(2);
const net=()=>networks.find(n=>n.id===network);
const price=(n,i)=>backendCatalog?.[n.id+'-'+i]?.price_pesewas/100 || data.prices[n.id+'-'+i] || n.prices[i];
const mark='<span class="brandmark">'+icon('logo',27)+'</span>';
const navItems=[['Buy data','grid'],['My orders','orders'],['Account','user'],['Support','help'],['Admin desk','sliders']];
const supplierNetworks={mtn:'YELLO',telecel:'TELECEL',airtel:'AT_PREMIUM'};
const supplierStatuses=['pending','waiting','processing','completed','failed','refunded','cancelled'];
function resellerLink(){
  return '<button class="btn shoplink" id="browseBundles">Browse bundles '+icon('arrow',17)+'</button>';
}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',3000)}
function go(p){page=p;closeModal();render();window.scrollTo(0,0)}
function render(){
  document.querySelector('#app').innerHTML='<div class="shell"><aside class="sidebar"><div class="brand">'+mark+'<div class="brandname">Moviin<small>DATA HUB</small></div></div><div class="navlabel">Customer portal</div><nav class="nav" aria-label="Main navigation">'+navItems.map(([p,i])=>'<button class="'+(page===p?'active':'')+'" data-go="'+p+'">'+icon(i)+'<span>'+p+'</span></button>').join('')+'</nav><div class="sidebottom"><div class="helpbox"><div class="helpicon">'+icon('help')+'</div><strong>Need a hand?</strong><p>Get help with your bundle orders.</p><button class="textlink" data-go="Support">Contact support '+icon('arrow',15)+'</button></div><div class="sidefoot">© Moviin Data Hub · Ghana</div></div></aside><main class="main"><header class="topbar"><div class="crumb">Customer portal '+icon('chevron',14)+' <b>'+page+'</b></div><div class="mobilebrand">'+mark+' Moviin</div><div class="topactions"><span class="location">'+icon('pin',16)+' Ghana</span><button class="btn outline" id="accountBtn">'+icon('user',17)+(data.profile?esc(data.profile.name.split(' ')[0]):'Sign in')+'</button></div></header><div class="content">'+(page==='Buy data'?promoBanner():'')+content()+(page==='Support'?'<div class="panel"><h3>WhatsApp support</h3>'+whatsappLink()+'</div>':'')+'</div></main></div>';
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  document.querySelector('#accountBtn').onclick=()=>data.profile?go('Account'):accountModal();
  bind();
  bindFeatures();
}
function content(){
  if(page==='Buy data')return shop();
  if(page==='My orders')return '<h2>My orders</h2><p class="sub">Your bundle purchase history on this device.</p><div class="panel">'+orderList(data.orders)+'</div>';
  if(page==='Account')return '<h2>Account</h2><p class="sub">Manage your customer profile.</p><div class="panel">'+(data.profile?'<div class="row"><strong>'+esc(data.profile.name)+'</strong><span class="badge">Demo profile</span></div><p>'+esc(data.profile.email)+'</p><button class="btn outline" id="signout">Sign out</button>':'<p>Create a local demo profile to explore the account experience.</p><button class="btn primary" id="createAccount">Create profile</button>')+'</div>';
  if(page==='Support')return '<h2>Customer support</h2><p class="sub">Tell us about an order or bundle issue.</p><div class="panel"><form id="supportForm"><label class="field">Your email<input name="email" type="email" required value="'+esc(data.profile?.email||'')+'"></label><label class="field">Message<textarea name="message" rows="4" maxlength="2000" required placeholder="How can we help?"></textarea></label><button class="btn primary">Save support request '+icon('arrow',17)+'</button></form><p class="sub">'+(backendCatalog?'Requests are saved on the local server.':'Demo requests are saved on this device.')+'</p></div>';
  return '<h2>Admin desk</h2><p class="sub">Local demonstration of price, order and support management.</p><div class="notice" style="margin-top:15px">Local workspace. This admin desk is for development use only.</div>'+featureAdmin()+'<div class="panel"><h3>DataMart network mapping</h3>'+networks.map(n=>'<div class="row"><strong>'+n.name+'</strong><span class="badge">'+supplierNetworks[n.id]+'</span></div>').join('')+'<p class="sub">Supplier connection is not active.</p></div><div class="panel"><h3>Bundle prices</h3><form id="priceForm">'+networks.map(n=>'<h4>'+n.name+'</h4><div class="netgrid">'+n.sizes.map((s,i)=>'<label class="field">'+s+' GB<input type="number" min="0.01" step="0.01" required name="'+n.id+'-'+i+'" value="'+price(n,i)+'"></label>').join('')+'</div>').join('')+'<button class="btn primary">Save prices</button></form></div><div class="panel"><h3>Orders</h3>'+orderList(adminOrders(),true)+'</div><div class="panel"><h3>Support requests</h3>'+(adminTickets().length?adminTickets().map((t,i)=>'<div class="row"><div><strong>'+esc(t.email)+'</strong><p>'+esc(t.message)+'</p></div><button class="btn outline" data-resolve="'+i+'" '+(t.status==='resolved'?'disabled':'')+'>'+(t.status==='resolved'?'Resolved':'Resolve')+'</button></div>').join(''):'<p class="sub">No requests yet.</p>')+'</div>';
}
function shop(){
  return '<section class="hero"><div class="herotext"><span class="pill">'+icon('bolt',13)+' GHANA DATA BUNDLES</span><h1>Stay connected.<br><span>Everywhere.</span></h1><p>Buy data bundles for MTN, Telecel and AirtelTigo in a few simple steps.</p><div class="herobtn">'+resellerLink()+'</div></div><img class="heroart" src="hero.svg" alt="Illustration of a connected phone"></section>'+
  '<div class="notice shopnotice">'+(backendCatalog?'Local backend connected. Orders can be recorded as awaiting payment.':'DataMart GH integration preview. Bundle prices and orders below are local demonstrations.')+' Payments and supplier delivery are not active.</div>'+
  '<section class="section"><div class="sectionhead"><div><h2>Choose your network</h2><p class="sub">Select the mobile network receiving the bundle.</p></div><span class="step">STEP 01</span></div><div class="netgrid">'+networks.map(n=>'<button class="network '+(network===n.id?'selected':'')+'" data-net="'+n.id+'" aria-pressed="'+(network===n.id)+'"><span class="netlogo '+n.id+'">'+n.logo+'</span><span><strong>'+n.name+'</strong><small>Ghana</small></span><span class="radio"></span></button>').join('')+'</div></section>'+
  '<section class="section"><div class="sectionhead"><div><h2>Select a bundle</h2><p class="sub">Pick a data size that suits your needs.</p></div><span class="step">STEP 02</span></div><div class="filters"><label class="field">Search bundles<input id="bundleSearch" placeholder="Size or network"></label><label class="field">Max price (GH₵)<input id="maxPrice" type="number" min="0" step=".01" placeholder="Any"></label></div><p class="sub" id="filterCount"></p><div class="plangrid">'+net().sizes.map((size,i)=>'<button class="plan '+(plan===i?'selected':'')+'" data-plan="'+i+'" aria-pressed="'+(plan===i)+'"><span class="radio"></span><span class="size">'+size+' GB</span><span class="valid">Data bundle</span><span class="price">'+money(price(net(),i))+'</span></button>').join('')+'</div></section>'+
  '<div class="checkout"><div class="summary"><span class="summaryicon">'+icon('layers',23)+'</span><div><small>Selected bundle</small><strong>'+net().name+' · '+net().sizes[plan]+' GB</strong></div></div><button class="btn outline" id="checkout">'+(backendCatalog?'Create pending order ':'Preview checkout ')+icon('arrow',18)+'</button></div><div class="footnote">Illustrative prices · Live payments and delivery are inactive</div>';
}
function orderList(orders,admin=false){
  if(!orders.length)return '<div class="empty">'+icon('orders',30)+'<p>No orders yet.</p><button class="textlink" data-go="Buy data">Browse bundles</button></div>';
  return orders.map((o,i)=>'<div class="row"><div><strong>'+esc(o.network)+' · '+o.size+' GB</strong><div class="sub">'+esc(o.phone)+' · '+esc(o.date)+' · '+money(o.amount)+'</div><small>'+esc(o.id)+'</small><br><button class="textlink" data-'+(admin?'admin-track':'track')+'="'+i+'">Track / receipt</button></div><div><span class="badge">'+esc(o.status)+'</span>'+(admin&&o.review?'<small>Review: '+esc(o.review)+'</small><br>':'')+(admin?'<button class="textlink" data-status="'+i+'">'+(backendCatalog?'Review':'Update')+'</button>':'')+'</div></div>').join('');
}
function modal(title,html){
  const el=document.querySelector('#overlay');el.hidden=false;
  el.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="modalhead"><h3>'+title+'</h3><button class="close" id="closeModal" aria-label="Close">'+icon('close',18)+'</button></div>'+html+'</div>';
  document.querySelector('#closeModal').onclick=closeModal;
  el.onclick=e=>{if(e.target===el)closeModal()};
  el.querySelector('input,button')?.focus();
}
function closeModal(){const el=document.querySelector('#overlay');el.hidden=true;el.innerHTML=''}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function accountModal(){
  modal('Customer profile','<p class="sub">Explore a local demo profile. Google sign-in requires a configured identity provider.</p><form id="profileForm"><label class="field">Name<input name="name" required maxlength="60" autocomplete="name"></label><label class="field">Email<input name="email" type="email" required autocomplete="email"></label><button class="btn primary wide">Save demo profile</button></form>');
  document.querySelector('#profileForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);data.profile={name:f.get('name').trim(),email:f.get('email')};if(!data.profile.name)return;save();closeModal();render();toast('Demo profile saved')};
}
function checkout(){
  if(backendCatalog)return pendingCheckout();
  modal('Review your order','<p class="sub">'+net().name+' · '+net().sizes[plan]+' GB · '+money(price(net(),plan))+'</p><form id="orderForm"><label class="field">Recipient phone number<input name="phone" type="tel" placeholder="024 000 0000" required maxlength="20"></label><label class="field">Promo code (optional)<input name="promo" placeholder="Enter code"></label><div class="notice">This demonstration does not charge you or send data. Paystack and the parent provider are not connected.</div><button class="btn primary wide">Simulate payment '+icon('arrow',17)+'</button></form>');
  document.querySelector('#orderForm').onsubmit=e=>{e.preventDefault();const phone=new FormData(e.target).get('phone').trim();const digits=phone.replace(/\D/g,'');if(digits.length!==10&&!(digits.length===12&&digits.startsWith('233'))){toast('Enter a 10-digit Ghana number or 233 followed by 9 digits');return}const code=new FormData(e.target).get('promo').trim().toUpperCase();const promo=featureSettings();if(code&&(!promo.promoActive||code!==promo.promoCode)){toast('Promo code is not available');return}const total=Number((price(net(),plan)*(code?1-promo.discount/100:1)).toFixed(2));data.orders.unshift({createdAt:new Date().toISOString(),promoCode:code,id:'DEMO-'+Date.now().toString(36).toUpperCase(),network:net().name,size:net().sizes[plan],amount:total,phone,supplierNetwork:supplierNetworks[network],date:new Date().toLocaleDateString('en-GH'),status:'Simulated'});save();go('My orders');toast('Demo order recorded')};
}
function pendingCheckout(){
  const bundleId=network+'-'+plan;
  modal('Create pending order','<p class="sub">'+net().name+' · '+net().sizes[plan]+' GB</p><form id="pendingForm"><label class="field">Recipient phone number<input name="phone" type="tel" placeholder="0241234567" required maxlength="20"></label><label class="field">Promo code (optional)<input name="promo" placeholder="Enter code"></label><p id="orderTotal" class="price"></p><div class="notice">This records an order on the local server. It will not charge you or deliver data.</div><button class="btn primary wide">Create pending order</button><p id="orderError" role="status"></p></form>');
  const form=document.querySelector('#pendingForm'), promo=featureSettings();
  const updateTotal=()=>{
    const code=form.elements.promo.value.trim().toUpperCase();
    const subtotal=Math.round(price(net(),plan)*100);
    const total=Math.round(subtotal*(code&&promo.promoActive&&code===promo.promoCode?(100-promo.discount)/100:1));
    document.querySelector('#orderTotal').textContent='Estimated total · '+money(total/100);
  };
  form.elements.promo.oninput=updateTotal;updateTotal();
  document.querySelector('#pendingForm').onsubmit=async e=>{
    e.preventDefault();
    const form=e.target, button=form.querySelector('button');
    button.disabled=true;
    try{
      const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bundleId,phone:new FormData(form).get('phone'),promoCode:new FormData(form).get('promo')})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Order could not be created.');
      const o=result.order;
      data.orders.unshift({createdAt:o.created_at,id:o.id,network:net().name,size:net().sizes[plan],amount:o.amount_pesewas/100,subtotal:result.quote.subtotalPesewas/100,discount:result.quote.discountPesewas/100,promoCode:result.quote.promoCode,phone:'••••'+o.phone.slice(-4),date:new Date(o.created_at).toLocaleDateString('en-GH'),status:'Awaiting payment'});
      save();loadWorkspace().catch(()=>{});go('My orders');toast('Pending order recorded');
    }catch(error){document.querySelector('#orderError').textContent=error.message;button.disabled=false}
  };
}
function bind(){
  const browse=document.querySelector('#browseBundles');if(browse)browse.onclick=()=>document.querySelector('.netgrid')?.scrollIntoView({behavior:'smooth',block:'center'});
  document.querySelectorAll('[data-net]').forEach(b=>b.onclick=()=>{network=b.dataset.net;plan=0;planOffset=0;render()});
  document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{plan=Number(b.dataset.plan);render()});
  const more=document.querySelector('#morePlans');if(more)more.onclick=()=>{planOffset=planOffset?0:4;plan=planOffset;render()};
  const buy=document.querySelector('#checkout');if(buy)buy.onclick=checkout;
  const create=document.querySelector('#createAccount');if(create)create.onclick=accountModal;
  const out=document.querySelector('#signout');if(out)out.onclick=()=>{data.profile=null;save();render();toast('Signed out of demo profile')};
  const support=document.querySelector('#supportForm');if(support)support.onsubmit=async e=>{
    e.preventDefault();const form=e.target,f=new FormData(form),ticket={email:f.get('email'),message:f.get('message')};
    try{
      if(backendCatalog){await postJson('/api/support',ticket);await loadWorkspace()}
      else{data.tickets.unshift(ticket);save()}
      form.reset();toast(backendCatalog?'Support request saved':'Demo support request saved');
    }catch(error){toast(error.message)}
  };
  const prices=document.querySelector('#priceForm');if(prices)prices.onsubmit=async e=>{
    e.preventDefault();const values=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Number(v)]));
    if(backendCatalog){
      try{
        const response=await fetch('/api/catalog/prices',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prices:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Math.round(v*100)]))})});
        const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to save prices');
        backendCatalog=Object.fromEntries(result.bundles.map(b=>[b.id,b]));
      }catch(error){toast(error.message);return}
    }else{Object.assign(data.prices,values);save()}
    toast('Prices saved');
  };
  document.querySelectorAll('[data-resolve]').forEach(b=>b.onclick=async()=>{
    const i=Number(b.dataset.resolve);
    try{
      if(backendCatalog){await postJson('/api/support/resolve',{id:adminTickets()[i].id});await loadWorkspace()}
      else{data.tickets.splice(i,1);save()}
      render();toast('Request resolved');
    }catch(error){toast(error.message)}
  });
  document.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{const o=adminOrders()[Number(b.dataset.status)];
    if(backendCatalog){
      modal('Order review','<p class="sub">'+esc(o.id)+'</p><form id="reviewForm"><label class="field">Review status<select name="status">'+['new','reviewing','resolved'].map(v=>'<option '+(o.review===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label><button class="btn primary wide">Save review</button></form>');
      document.querySelector('#reviewForm').onsubmit=async e=>{
        e.preventDefault();try{await postJson('/api/order-review',{id:o.id,status:new FormData(e.target).get('status')});await loadWorkspace();closeModal();render();toast('Review saved')}catch(error){toast(error.message)}
      };return;
    }
    modal('Update demo order','<form id="statusForm"><label class="field">Status<select name="status">'+['Simulated',...supplierStatuses].map(s=>'<option '+(o.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label><button class="btn primary wide">Save status</button></form>');document.querySelector('#statusForm').onsubmit=e=>{e.preventDefault();o.status=new FormData(e.target).get('status');save();closeModal();render();toast('Order updated')}})
}
featureSettings();
render();
if(location.protocol==='http:' || location.protocol==='https:'){
  fetch('/api/catalog').then(r=>r.ok?r.json():null).then(result=>{
    if(!result?.bundles)return;
    backendCatalog=Object.fromEntries(result.bundles.map(b=>[b.id,b]));
    if(result.promotion){
      const s=featureSettings();s.promoCode=result.promotion.code;s.discount=result.promotion.discount;s.promoActive=Boolean(result.promotion.active);
    }
    loadWorkspace().then(()=>render()).catch(()=>render());
    render();
  }).catch(()=>{});
}
