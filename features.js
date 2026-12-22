// Local workspace features. Sales figures are based on recorded order statuses.
let bundleQuery='', bundleMax='';
let reviewFilter='all', reviewSearch='';
function reviewQueue(){
  const orders=adminOrders();
  return '<div class="panel"><div class="sectionhead"><div><h3>Order review queue</h3><p class="sub">Review decisions and notes are separate from payment and delivery.</p></div></div>'+
    '<div class="filters"><label class="field">Review status<select id="reviewFilter">'+['all','new','reviewing','resolved'].map(s=>'<option '+(reviewFilter===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+
    '<label class="field">Find order<input id="reviewSearch" placeholder="Reference or network" value="'+esc(reviewSearch)+'"></label></div><p class="sub" id="reviewCount"></p>'+
    orders.map((o,i)=>'<div class="row reviewRow" data-review-index="'+i+'"><div><strong>'+esc(o.network)+' · '+o.size+' GB</strong><div class="sub">'+esc(o.id)+' · '+money(o.amount)+'</div><small>'+esc(o.status)+'</small></div><div><span class="badge">'+esc(o.review||'new')+'</span><br><button class="textlink" data-admin-track="'+i+'">Track</button> <button class="textlink" data-status="'+i+'">Review</button></div></div>').join('')+'</div>';
}
function openReview(order){
  const events=workspaceReviews.filter(e=>e.order_id===order.id);
  modal('Order review','<p class="sub">'+esc(order.id)+'</p><form id="reviewForm"><label class="field">Review status<select name="status">'+['new','reviewing','resolved'].map(v=>'<option '+(order.review===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label class="field">Review note<textarea name="note" maxlength="1000" rows="3" placeholder="Add context for the next review"></textarea></label><button class="btn primary wide">Save review</button></form><h4>Recent review history</h4>'+
    (events.length?events.map(e=>'<div class="row"><div><strong>'+esc(e.review_status)+'</strong><div class="sub">'+esc(e.note)+'</div><small>'+esc(new Date(e.created_at).toLocaleString())+'</small></div></div>').join(''):'<p class="sub">No review changes recorded.</p>'));
  document.querySelector('#reviewForm').onsubmit=async e=>{
    e.preventDefault();const f=new FormData(e.target);
    try{await postJson('/api/order-review',{id:order.id,status:f.get('status'),note:f.get('note')});await loadWorkspace();closeModal();render();toast('Review saved')}
    catch(error){toast(error.message)}
  };
}
function featureSettings(){
  data.settings ??= { whatsapp:'', promoCode:'MOVIIN5', discount:5, promoActive:true, costs:{} };
  data.settings.costs ??= {};
  return data.settings;
}
function completedOrders(){
  return adminOrders().filter(o=>String(o.status).toLowerCase()==='completed');
}
function analyticsPanel(){
  const completed=completedOrders(), revenue=completed.reduce((s,o)=>s+Number(o.amount),0);
  const counts=new Map();
  for(const o of completed){const key=o.network+' · '+o.size+' GB';counts.set(key,(counts.get(key)||0)+1)}
  const popular=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5);
  return '<div class="panel"><div class="sectionhead"><div><h3>Sales analytics</h3><p class="sub">Local records · completed orders only</p></div></div><div class="metricgrid">'+
    [['Recorded revenue',money(revenue)],['Completed orders',completed.length],['All orders',adminOrders().length]].map(([label,value])=>'<div class="metric"><small>'+label+'</small><strong>'+value+'</strong></div>').join('')+
    '</div><h4>Popular bundles</h4>'+(popular.length?popular.map(([label,count])=>'<div class="row"><span>'+esc(label)+'</span><span class="badge">'+count+' orders</span></div>').join(''):'<p class="sub">No completed orders yet.</p>')+'</div>';
}
function featureAdmin(){
  const s=featureSettings();
  return (backendCatalog?'<div class="panel"><button class="btn outline" id="refreshWorkspace">Refresh workspace</button></div>':'')+analyticsPanel()+
    '<div class="panel"><h3>Profit calculator</h3><p class="sub">Enter supplier cost to estimate the margin before fees.</p><form id="profitForm"><label class="field">Bundle<select name="bundle">'+networks.flatMap(n=>n.sizes.map((size,i)=>'<option value="'+n.id+'-'+i+'">'+n.name+' · '+size+' GB</option>')).join('')+'</select></label><div class="metricgrid"><label class="field">Supplier cost (GH₵)<input name="cost" type="number" min="0" step=".01" required></label><div class="metric"><small>Selling price</small><strong id="sellPrice"></strong></div><div class="metric"><small>Estimated profit</small><strong id="margin"></strong></div></div><button class="btn outline">Save cost</button></form></div>'+
    '<div class="panel"><h3>Promotions</h3><form id="promoForm"><div class="metricgrid"><label class="field">Discount code<input name="code" required maxlength="24" value="'+esc(s.promoCode)+'"></label><label class="field">Discount (%)<input name="discount" type="number" min="1" max="90" required value="'+s.discount+'"></label></div><label class="inlinecheck"><input name="active" type="checkbox" '+(s.promoActive?'checked':'')+'> Show promotion</label><button class="btn outline">Save promotion</button></form><p class="sub">Codes apply to pending orders and the browser checkout preview.</p></div>'+
    '<div class="panel"><h3>WhatsApp support</h3><form id="whatsappForm"><label class="field">Business number with country code<input name="number" type="tel" placeholder="233..." value="'+esc(s.whatsapp)+'"></label><button class="btn outline">Save contact</button></form></div>'+
    '<div class="panel"><h3>Export reports</h3><form id="reportForm"><label class="field">Period<select name="period"><option value="day">Today</option><option value="month">This month</option><option value="all">All time</option></select></label><button class="btn primary">Download CSV</button></form><p class="sub">Exports local order records and their current statuses.</p></div>';
}
function promoBanner(){
  const s=featureSettings();
  return s.promoActive?'<div class="promoBanner"><span class="badge">Featured offer</span><strong>'+s.discount+'% off bundle preview</strong><span>Code '+esc(s.promoCode)+'</span></div>':'';
}
function whatsappLink(){
  const number=featureSettings().whatsapp.replace(/\D/g,'');
  return number?'<a class="btn outline" href="https://wa.me/'+number+'" target="_blank" rel="noopener noreferrer">Chat on WhatsApp '+icon('arrow',16)+'</a>':'<p class="sub">WhatsApp contact has not been configured.</p>';
}
function trackOrder(index,admin=false){
  const o=(admin?adminOrders():data.orders)[index];if(!o)return;
  const status=String(o.status).toLowerCase().replaceAll('_',' ');
  const stages=['pending','processing','completed'];
  const current=status==='completed'?2:status==='processing'?1:0;
  const terminal=['failed','refunded','cancelled'].includes(status);
  modal('Order tracking','<p class="sub">'+esc(o.network)+' · '+o.size+' GB</p><p><strong>'+esc(o.id)+'</strong></p><span class="badge">'+esc(o.status)+'</span>'+
    (terminal?'<p class="sub">This order has ended with the status shown above.</p>':'<div class="timeline">'+stages.map((stage,i)=>'<div class="'+(i<=current?'done':'')+'"><span></span>'+stage+'</div>').join('')+'</div>')+
    '<button class="btn primary wide" id="receiptDownload">Download receipt summary</button>');
  document.querySelector('#receiptDownload').onclick=()=>downloadFile('MOVIIN-'+o.id+'.txt',
    ['MOVIIN DATA HUB','Order summary', 'Reference: '+o.id,'Bundle: '+o.network+' '+o.size+' GB',
      ...(o.subtotal!=null?['Subtotal: '+money(o.subtotal),'Discount: '+money(o.discount||0),...(o.promoCode?['Promotion: '+o.promoCode]:[])]:[]),
      'Amount: '+money(o.amount),'Status: '+o.status,'Date: '+o.date,'This summary is not proof of payment.'].join('\n'),'text/plain');
}
function downloadFile(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportReport(period){
  const now=new Date();
  const rows=adminOrders().filter(o=>{
    if(period==='all')return true;
    const date=new Date(o.createdAt||o.date);
    return !Number.isNaN(date.getTime()) && date.getFullYear()===now.getFullYear() && date.getMonth()===now.getMonth() && (period==='month'||date.getDate()===now.getDate());
  });
  const csvCell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
  const csv=[['Reference','Network','GB','Subtotal GHS','Discount GHS','Promotion','Amount GHS','Order status','Review status','Date'],...rows.map(o=>[o.id,o.network,o.size,o.subtotal??o.amount,o.discount??0,o.promoCode||'',o.amount,o.status,o.review||'',o.date])].map(r=>r.map(csvCell).join(',')).join('\r\n');
  downloadFile('moviin-report-'+period+'.csv',csv,'text/csv');
}
function bindFeatures(){
  const s=featureSettings();
  const rf=document.querySelector('#reviewFilter'), rs=document.querySelector('#reviewSearch');
  if(rf&&rs){
    const filter=()=>{
      reviewFilter=rf.value;reviewSearch=rs.value;let count=0;
      document.querySelectorAll('[data-review-index]').forEach(row=>{
        const o=adminOrders()[Number(row.dataset.reviewIndex)];
        const match=(reviewFilter==='all'||(o.review||'new')===reviewFilter)&&
          (o.id+' '+o.network).toLowerCase().includes(reviewSearch.trim().toLowerCase());
        row.hidden=!match;if(match)count++;
      });
      document.querySelector('#reviewCount').textContent=count+' orders shown';
    };
    rf.onchange=filter;rs.oninput=filter;filter();
  }
  const refresh=document.querySelector('#refreshWorkspace');
  if(refresh)refresh.onclick=async()=>{
    try{await loadWorkspace();render();toast('Workspace refreshed')}catch(error){toast(error.message)}
  };
  document.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>trackOrder(Number(b.dataset.track)));
  document.querySelectorAll('[data-admin-track]').forEach(b=>b.onclick=()=>trackOrder(Number(b.dataset.adminTrack),true));
  const profit=document.querySelector('#profitForm');
  if(profit){
    const update=(loadCost)=>{
      const id=profit.elements.bundle.value;
      const [n,i]=id.split('-');const selling=price(networks.find(x=>x.id===n),Number(i));
      if(loadCost)profit.elements.cost.value=s.costs[id]??'';
      document.querySelector('#sellPrice').textContent=money(selling);
      document.querySelector('#margin').textContent=profit.elements.cost.value===''?'—':money(selling-Number(profit.elements.cost.value));
    };
    profit.elements.bundle.onchange=()=>update(true);profit.elements.cost.oninput=()=>update(false);update(true);
    profit.onsubmit=async e=>{
      e.preventDefault();s.costs[profit.elements.bundle.value]=Number(profit.elements.cost.value);
      try{await saveWorkspaceSettings();save();toast('Supplier cost saved')}catch(error){toast(error.message)}
    };
  }
  const promo=document.querySelector('#promoForm');
  if(promo)promo.onsubmit=async e=>{
    e.preventDefault();
    const code=promo.elements.code.value.trim().toUpperCase(), discount=Number(promo.elements.discount.value), active=promo.elements.active.checked;
    if(!/^[A-Z0-9_-]{1,24}$/.test(code)){toast('Use letters, numbers, underscores or hyphens');return}
    if(backendCatalog){
      try{
        const response=await fetch('/api/promotion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,discount,active})});
        const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to save promotion');
      }catch(error){toast(error.message);return}
    }
    s.promoCode=code;s.discount=discount;s.promoActive=active;save();toast('Promotion saved');
  };
  const wa=document.querySelector('#whatsappForm');
  if(wa)wa.onsubmit=async e=>{
    e.preventDefault();const n=wa.elements.number.value.replace(/\D/g,'');
    if(n&&!/^233\d{9}$/.test(n)){toast('Use 233 followed by 9 digits');return}
    s.whatsapp=n;
    try{await saveWorkspaceSettings();save();toast('Contact saved')}catch(error){toast(error.message)}
  };
  const report=document.querySelector('#reportForm');
  if(report)report.onsubmit=e=>{e.preventDefault();exportReport(report.elements.period.value)};
  const search=document.querySelector('#bundleSearch');
  const max=document.querySelector('#maxPrice');
  if(search&&max){
    search.value=bundleQuery;max.value=bundleMax;
    const filter=()=>{
      bundleQuery=search.value;bundleMax=max.value;
      let count=0;
      let selectedVisible=false;
      document.querySelectorAll('[data-plan]').forEach(b=>{
        const i=Number(b.dataset.plan), q=search.value.trim().toLowerCase();
        const match=(!q||net().name.toLowerCase().includes(q)||String(net().sizes[i]).includes(q.replace(/\s*gb$/,'')))&&(!max.value||price(net(),i)<=Number(max.value));
        b.hidden=!match;if(match){count++;if(i===plan)selectedVisible=true}
      });
      document.querySelector('#filterCount').textContent=count+' bundles shown';
      const checkout=document.querySelector('#checkout');if(checkout)checkout.disabled=!selectedVisible;
    };
    search.oninput=filter;max.oninput=filter;filter();
  }
}
