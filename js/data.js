import { client } from './supabase.js';

// Clearly labelled design previews appear only on the homepage while the live catalogue is empty.
export const previewStays = [
 {id:'preview-1',name:'A sample safari lodge',town:'Mfuwe',district:'Mambwe',province:'Eastern Province',property_type:'lodge',description:'A preview of how a local accommodation listing will appear.',image_url:'https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=1000&q=82',price_per_night:null},
 {id:'preview-2',name:'A sample garden guesthouse',town:'Mfuwe',district:'Mambwe',province:'Eastern Province',property_type:'guesthouse',description:'A preview of a welcoming guesthouse listing.',image_url:'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1000&q=82',price_per_night:null},
 {id:'preview-3',name:'A sample bush retreat',town:'South Luangwa',district:'Mambwe',province:'Eastern Province',property_type:'lodge',description:'A preview of a quiet stay surrounded by nature.',image_url:'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1000&q=82',price_per_night:null}
];

// Public visitors use the database's approved-only RPCs. Direct table reads are restricted by RLS.
export async function getApprovedProperties(){
 if(!client)return {data:[],error:new Error('Supabase is not configured.')};
 const {data,error}=await client.rpc('get_public_properties');
 if(error){console.error('Could not load approved stays:',error.message);return {data:[],error};}
 const rows=await Promise.all((data||[]).slice(0,60).map(async p=>{
  const {data:images,error:imageError}=await client.rpc('get_public_property_images',{property_uuid:p.property_id});
  if(imageError)console.warn('Property photos could not be loaded:',imageError.message);
  const sorted=[...(images||[])].sort((a,b)=>Number(b.is_cover)-Number(a.is_cover)||a.display_order-b.display_order);
  return {
   id:p.property_id,name:p.property_name,slug:p.slug,description:p.description,property_type:p.property_type,
   country:p.country,province:p.province,district:p.district,town:p.town,address:p.address,contact_phone:p.contact_phone,
   check_in_time:p.check_in_time,check_out_time:p.check_out_time,
   property_images:sorted,image_url:sorted[0]?.image_url||'',
   location:[p.town,p.district,p.province,p.country||'Zambia'].filter(Boolean).join(', '),
   price_per_night:null,currency:'ZMW'
  };
 }));
 return {data:rows,error:null};
}
export function escapeHtml(value=''){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function propertyCard(p,{preview=false}={}){
 const image=p.image_url||'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1000&q=80';
 const name=escapeHtml(p.name||'Accommodation');
 const location=escapeHtml(p.location||[p.town,p.district,p.province].filter(Boolean).join(', ')||'Zambia');
 const type=escapeHtml(p.property_type||'Stay');
 const price=p.price_per_night?'<strong>'+escapeHtml(p.currency||'ZMW')+' '+Number(p.price_per_night).toLocaleString('en-US')+'</strong> / night':'Rates on request';
 const href=preview?'stays.html':'property.html?id='+encodeURIComponent(p.id);
 return '<article class="stay-card"><div class="stay-photo"><a href="'+href+'" aria-label="View '+name+'"><img loading="lazy" src="'+escapeHtml(image)+'" alt="'+name+'"><span class="stay-tag">'+type+'</span></a><button class="stay-fav" type="button" aria-label="Save stay" data-save="'+escapeHtml(p.id)+'">♡</button></div><div class="stay-info"><div class="stay-title-row"><h3 class="stay-title">'+name+'</h3><span class="stay-rating">✦ New</span></div><p class="stay-location">'+location+'</p><p class="stay-description">'+escapeHtml(p.description||'Explore this place on LuangwaStay.')+'</p><div class="stay-price">'+price+'</div>'+(preview?'<span class="stay-preview">DESIGN PREVIEW · NOT BOOKABLE</span>':'')+'</div></article>';
}