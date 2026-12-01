import { signIn, signUp, signOut, getSession } from './auth.js';
import { getApprovedProperties, previewStays, propertyCard, escapeHtml } from './data.js';

const path=location.pathname;
const prefix=/\/(owner|admin|account)\//.test(path)?'../':'';
const header='<header class="site-header"><div class="container nav-row"><a class="brand" href="'+prefix+'index.html"><span class="brand-mark">L</span>Luangwa<span>Stay</span></a><button class="mobile-toggle" id="mobile-toggle" aria-label="Toggle navigation">☰</button><nav class="nav-links" id="nav-links"><a href="'+prefix+'index.html">Home</a><a href="'+prefix+'stays.html">Explore stays</a><a href="'+prefix+'destinations.html">Destinations</a><a href="'+prefix+'about.html">About</a></nav><div class="nav-actions"><a class="nav-host" href="'+prefix+'list-property.html">Become a host</a><a class="nav-user" href="'+prefix+'login.html">Sign in</a></div></div></header>';
const footer='<footer class="footer"><div class="container"><div class="footer-grid"><div><a class="brand" href="'+prefix+'index.html">LuangwaStay</a><p>Discover welcoming accommodation across South Luangwa and Zambia. Stay local, travel thoughtfully.</p></div><div><h4>DISCOVER</h4><p><a href="'+prefix+'stays.html">Explore stays</a></p><p><a href="'+prefix+'destinations.html">Destinations</a></p><p><a href="'+prefix+'about.html">About us</a></p></div><div><h4>PARTNER WITH US</h4><p><a href="'+prefix+'list-property.html">List your property</a></p><p><a href="'+prefix+'login.html">Host sign in</a></p><p><a href="'+prefix+'contact.html">Contact</a></p></div></div><div class="footer-bottom">© '+new Date().getFullYear()+' LuangwaStay. All rights reserved.</div></div></footer>';
document.getElementById('site-header')?.insertAdjacentHTML('afterbegin',header);
document.getElementById('site-footer')?.insertAdjacentHTML('afterbegin',footer);
document.getElementById('mobile-toggle')?.addEventListener('click',()=>document.body.classList.toggle('mobile-menu-open'));

let properties=[],loadError=null;
try{const result=await getApprovedProperties();properties=result.data;loadError=result.error;}catch(error){loadError=error;}
const featured=document.getElementById('featured-properties');
const all=document.getElementById('all-properties');
const premium=document.getElementById('premium-properties');
const isPreview=properties.length===0;
const params=new URLSearchParams(location.search);
if(featured)featured.innerHTML=isPreview?previewStays.map(p=>propertyCard(p,{preview:true})).join(''):properties.slice(0,6).map(p=>propertyCard(p)).join('');
if(premium)premium.innerHTML=properties.length?properties.slice(0,12).map(p=>propertyCard(p)).join(''):'<div class="empty-state">Featured stays will appear here as approved properties join LuangwaStay.</div>';
if(all){
 const search=document.getElementById('stay-search');
 const dest=search?.elements.destination;
 const checkin=search?.elements.checkin;
 const checkout=search?.elements.checkout;
 const guests=search?.elements.guests;
 if(dest)dest.value=params.get('destination')||'';
 if(checkin)checkin.value=params.get('checkin')||'';
 if(checkout)checkout.value=params.get('checkout')||'';
 if(guests)guests.value=params.get('guests')||'2';
 let activeType=(params.get('type')||'').toLowerCase();
 const sort=document.getElementById('sort-stays');
 const count=document.getElementById('results-count');
 const chips=[...document.querySelectorAll('[data-type]')];
 const render=()=>{
  const term=(dest?.value||'').trim().toLowerCase();
  let rows=properties.filter(p=>(!term||[p.name,p.town,p.district,p.province,p.description].join(' ').toLowerCase().includes(term))&&(!activeType||String(p.property_type).toLowerCase()===activeType));
  const order=sort?.value||'recommended';
  rows.sort((a,b)=>order==='name'?a.name.localeCompare(b.name):order==='price-low'?(a.price_per_night||Infinity)-(b.price_per_night||Infinity):order==='price-high'?(b.price_per_night||0)-(a.price_per_night||0):0);
  if(count)count.textContent=loadError?'Live stays could not be loaded. Please try again later.':isPreview?'No approved properties are published yet · Design previews are on the homepage':'Showing '+rows.length+' '+(rows.length===1?'stay':'stays');
  all.innerHTML=rows.length?rows.map(p=>propertyCard(p)).join(''):(loadError?'<div class="empty-state">We could not connect to the live property catalogue. Please refresh in a moment.</div>':'<div class="empty-state">No approved stays are listed yet. Check back soon as local hosts join LuangwaStay.</div>');
  chips.forEach(c=>c.classList.toggle('active',c.dataset.type===activeType));
 };
 search?.addEventListener('submit',e=>{e.preventDefault();if(checkin?.value&&checkout?.value&&checkout.value<=checkin.value){alert('Check-out must be after check-in.');return;}render();});
 chips.forEach(c=>c.addEventListener('click',()=>{activeType=c.dataset.type;render();}));
 sort?.addEventListener('change',render);
 render();
}
document.getElementById('home-search')?.addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget;const p=new URLSearchParams();['destination','checkin','checkout','guests'].forEach(k=>{if(f.elements[k]?.value)p.set(k,f.elements[k].value);});if(p.get('checkin')&&p.get('checkout')&&p.get('checkout')<=p.get('checkin')){alert('Check-out must be after check-in.');return;}location.href='stays.html'+(p.size?'?'+p.toString():'');});
document.addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(b){e.preventDefault();alert('Sign in to save your favourite stays.');location.href=prefix+'login.html';}});
const detail=document.getElementById('property-detail');
if(detail){
 const id=params.get('id');
 const p=properties.find(x=>x.id===id);
 if(!p){detail.innerHTML=loadError?'<div class="empty-state">We could not load this stay right now. Please try again later.</div>':'<div class="empty-state">This stay is not available. It may be awaiting approval or the link may be incorrect.<br><a class="plain-link" href="stays.html">Browse all stays</a></div>';}
 else{
  const imgs=(p.property_images||[]).map(x=>x.image_url).filter(Boolean);
  while(imgs.length<3)imgs.push(imgs[0]||'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1000&q=80');
  detail.innerHTML='<div class="property-heading"><div><h1>'+escapeHtml(p.name)+'</h1><div class="property-location">'+escapeHtml(p.location)+'</div></div><a class="plain-link" href="stays.html">← Back to stays</a></div><div class="gallery-grid">'+imgs.slice(0,3).map(src=>'<img src="'+escapeHtml(src)+'" alt="'+escapeHtml(p.name)+' accommodation photo">').join('')+'</div><div class="property-content"><section class="property-main"><h2>About this stay</h2><p>'+escapeHtml(p.description||'Contact the property for more information.')+'</p><h2>Location</h2><p>'+escapeHtml(p.location)+'</p><h2>Contact and check-in</h2><p>'+(p.contact_phone?'Phone: '+escapeHtml(p.contact_phone):'Contact details will be provided by the host.')+'</p><p>'+(p.check_in_time?'Check-in: '+escapeHtml(p.check_in_time):'')+(p.check_out_time?' · Check-out: '+escapeHtml(p.check_out_time):'')+'</p></section><aside class="booking-card"><strong>Rates on request</strong><p>Contact the host to ask about room options and current rates.</p>'+(p.contact_phone?'<a class="btn" href="tel:'+escapeHtml(p.contact_phone)+'">Contact property</a>':'<a class="btn" href="login.html">Sign in to continue</a>')+'<p class="form-note">Online availability checks and booking confirmation are not active yet.</p></aside></div>';
 }
}
document.getElementById('login-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,m=document.getElementById('auth-message');m.textContent='Signing in…';try{await signIn(f.email.value,f.password.value);location.href=new URLSearchParams(location.search).get('next')||'account/dashboard.html';}catch(err){m.textContent=err.message;}});
document.getElementById('register-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,m=document.getElementById('auth-message');m.textContent='Creating account…';try{const result=await signUp({email:f.email.value,password:f.password.value,fullName:f.full_name.value,accountType:f.account_type.value});m.textContent=result.session?(f.account_type.value==='owner'?'Account created. Complete host setup after signing in.':'Account created.'):'Check your email to confirm your account, then sign in.';}catch(err){m.textContent=err.message;}});
document.querySelectorAll('[data-signout]').forEach(b=>b.addEventListener('click',async()=>{await signOut();location.href=prefix+'index.html';}));
if(document.body.dataset.page==='protected'){
 const session=await getSession();
 if(!session){location.href=prefix+'login.html?next='+encodeURIComponent(location.pathname+location.search);}
 else{const box=document.getElementById('dashboard-data')||document.getElementById('owner-data')||document.getElementById('admin-data');if(box)box.innerHTML='<p>Signed in as <strong>'+escapeHtml(session.user.email)+'</strong>.</p><p class="form-note">Your access is controlled by the database security policies. Dashboard tools are being connected in the next build stage.</p>';}
}
document.getElementById('property-form')?.addEventListener('submit',e=>{e.preventDefault();document.getElementById('owner-message').textContent='Property submission is not active yet. We are connecting the form to the approved owner workflow.';});
document.getElementById('contact-form')?.addEventListener('submit',e=>{e.preventDefault();document.getElementById('contact-status').textContent='Thank you. The contact form is not connected to message delivery yet.';});
const accountType=params.get('type');if(accountType==='owner'&&document.getElementById('account-type'))document.getElementById('account-type').value='owner';
