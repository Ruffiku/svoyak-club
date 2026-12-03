// ===== ПАТЧ САЙТА v3 =====
(function () {
'use strict';
const $ = id => document.getElementById(id);
const toISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const toast = m => { if (typeof showToast==='function') showToast(m); else alert(m); };
const esc = s => (window.Security?Security.esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));

/* маска телефона */
function maskPhone(input){
  const pd=input.dataset.digits||'',pl=parseInt(input.dataset.len||'0',10);
  let d=input.value.replace(/\D/g,'');
  if(d.startsWith('8'))d='7'+d.slice(1);
  if(d&&!d.startsWith('7'))d='7'+d;
  if(input.value.length<pl&&d.length===pd.length&&d.length>0)d=d.slice(0,-1);
  if(d.length>11)d=d.slice(0,11);
  let o='';
  if(d.length){const r=d.slice(1);o='+7';if(r.length)o+='('+r.slice(0,3);if(r.length>=3)o+=')'+r.slice(3,6);if(r.length>=6)o+='-'+r.slice(6,8);if(r.length>=8)o+='-'+r.slice(8,10);}
  input.value=o;input.dataset.digits=d;input.dataset.len=String(o.length);
  try{input.setSelectionRange(o.length,o.length);}catch(e){}
}
window.formatPhone=maskPhone;

/* тарифы из БД */
window.__tariffMap={standard:{price:550},premium:{price:650},pool:{price:550}};
if(typeof db!=='undefined'&&$('bookingModal')){
  db.ref('tariffs').on('value',s=>{const v=s.val();if(!v)return;Object.values(v).forEach(t=>{if(t&&t.id)window.__tariffMap[t.id]=t;});
    document.querySelectorAll('.tariff-option').forEach(el=>{const m=(el.getAttribute('onclick')||'').match(/selectTariff\(this,\s*'([^']+)'/);if(!m)return;const t=window.__tariffMap[m[1]];if(!t)return;
      const n=el.querySelector('.tariff-option-name');if(n&&t.name)n.textContent=t.name;
      const ty=el.querySelector('.tariff-option-type');if(ty&&t.type)ty.textContent=t.type;
      const p=el.querySelector('.tariff-option-price');if(p&&t.price!=null)p.textContent=`${t.price} ₽/${t.period||'ч'}`;});});
  const os=window.selectTariff;
  if(typeof os==='function')window.selectTariff=function(el,tariff,price){const t=window.__tariffMap[tariff];os(el,tariff,t&&t.price!=null?Number(t.price):price);};
}

/* дата сегодня + синхронизация стрелок */
const dateInput=$('bookingDate');
if(dateInput){
  const setToday=()=>{const t=toISO(new Date());const mx=new Date();mx.setDate(mx.getDate()+30);dateInput.min=t;dateInput.max=toISO(mx);if(!dateInput.value){dateInput.value=t;dateInput.dispatchEvent(new Event('change'));}};
  setToday();
  ['dpPrev','dpNext'].forEach(id=>{const b=$(id);if(b)b.addEventListener('click',()=>setTimeout(()=>dateInput.dispatchEvent(new Event('change')),0));});
  const oo=window.openModal;
  if(typeof oo==='function')window.openModal=function(n){oo(n);if(n==='booking')setToday();};
}

/* запрет 03:00–14:00 */
function toMin(t){const[h,m]=String(t).split(':').map(Number);let x=h*60+m;if(x<6*60)x+=1440;return x;}
function hoursError(time,hours){if(!time)return null;const s=toMin(time),e=s+Math.round((Number(hours)||1)*60);if(s<14*60)return '🕒 Клуб работает с 14:00 до 03:00.';if(e>27*60)return '🕒 Бронь должна заканчиваться до 03:00.';return null;}
if(window.Booking){const ob=Booking.submit.bind(Booking);Booking.submit=function(d){const e=hoursError(d.time,d.hours);if(e)return Promise.reject(new Error(e));return ob(d);};}
if(typeof window.doSubmitBooking==='function'){const od=window.doSubmitBooking;window.doSubmitBooking=function(f,fd){const e=hoursError(fd.get('time'),fd.get('hours'));if(e){toast(e);return;}od(f,fd);};}
const timeSel=$('bookingTime'),hoursSel=$('bookingHours');
function rebuildTimes(){if(!timeSel||!hoursSel)return;const dur=Number(hoursSel.value)||2,last=27*60-dur*60,cur=timeSel.value;timeSel.innerHTML='<option value="">Выберите время</option>';for(let m=14*60;m<=last;m+=30){const v=`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;const o=document.createElement('option');o.value=v;o.textContent=v;timeSel.appendChild(o);}if(cur&&[...timeSel.options].some(o=>o.value===cur))timeSel.value=cur;}
if(timeSel&&hoursSel){rebuildTimes();hoursSel.addEventListener('change',rebuildTimes);}

/* ===== 2. КНИГА ЖАЛОБ (самовосстановление разметки) ===== */
const fm=$('feedbackModal');
if(fm&&typeof db!=='undefined'){
  const modal=fm.querySelector('.modal');
  modal.classList.add('feedback-modal-wide');
  let layout=modal.querySelector('.feedback-layout');
  if(!layout){
    layout=document.createElement('div');layout.className='feedback-layout';
    const hist=document.createElement('div');hist.className='feedback-history-col';
    hist.innerHTML='<h3>📜 История обращений</h3><div class="feedback-history-list" id="feedbackHistoryList"><p class="feedback-history-empty">Пока нет обращений</p></div>';
    const formCol=document.createElement('div');formCol.className='feedback-form-col';
    const close=modal.querySelector('.modal-close');
    [...modal.childNodes].forEach(n=>{if(n!==close)formCol.appendChild(n);});
    layout.appendChild(hist);layout.appendChild(formCol);modal.appendChild(layout);
  }
  const form=modal.querySelector('form');
  const ta=form?form.querySelector('textarea[name="message"]'):null;
  if(ta){
    ta.maxLength=500;
    let cnt=$('fbCharCounter');
    if(!cnt){cnt=document.createElement('span');cnt.id='fbCharCounter';cnt.className='char-counter';const lbl=ta.closest('.form-group')&&ta.closest('.form-group').querySelector('label');if(lbl)lbl.appendChild(cnt);else ta.parentNode.insertBefore(cnt,ta);}
    const upd=()=>{cnt.textContent=ta.value.length+'/500';cnt.classList.toggle('limit',ta.value.length>=480);};
    ta.addEventListener('input',upd);upd();
    window.updateFbCounter=upd;
    if(form)form.addEventListener('reset',()=>setTimeout(upd,0));
  }
  const list=$('feedbackHistoryList');
  if(list){
    db.ref('feedback').limitToLast(30).on('value',snap=>{
      const arr=Object.values(snap.val()||{}).filter(Boolean).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
      if(!arr.length){list.innerHTML='<p class="feedback-history-empty">Пока нет обращений</p>';return;}
      const icons={complaint:'⚠️',review:'⭐',suggestion:'💡',thanks:'🙏'};
      list.innerHTML=arr.map(f=>{const d=f.createdAt?new Date(f.createdAt).toLocaleDateString('ru-RU'):'';
        return `<div class="feedback-history-item"><div class="fb-name">${esc(f.name||'Аноним')}</div><div class="fb-meta">${icons[f.type]||'📩'} ${d}</div><div class="fb-msg">${esc(f.message||'')}</div></div>`;}).join('');
    });
  }
  const of=window.submitFeedback;
  if(typeof of==='function')window.submitFeedback=function(e){const t=e.target.elements.message;if(t&&t.value.length>500){toast('⚠️ Максимум 500 символов');return;}of(e);};
}

/* лайтбокс */
const gal=$('galleryContainer');
if(gal){
  const ov=document.createElement('div');ov.className='modal-overlay';ov.id='lightboxOverlay';
  ov.innerHTML='<div class="modal lightbox-modal"><button type="button" class="modal-close" id="lightboxClose">✕</button><img id="lightboxImg" alt=""></div>';
  document.body.appendChild(ov);
  const img=ov.querySelector('#lightboxImg');
  const close=()=>{ov.classList.remove('active');document.body.style.overflow='';};
  ov.addEventListener('click',e=>{if(e.target===ov)close();});
  ov.querySelector('#lightboxClose').addEventListener('click',close);
  gal.addEventListener('click',e=>{const t=e.target;if(t.tagName==='IMG'&&t.style.display!=='none'){img.src=t.src;ov.classList.add('active');document.body.style.overflow='hidden';}});
}

/* корзина */
if($('cartModal')){
  window.clearCart=function(){if(!cart.length){toast('Корзина уже пуста');return;}if(confirm('Очистить корзину?')){cart=[];saveCart();renderCart();toast('🗑️ Корзина очищена');}};
}

/* 3. стоп-лист на сайте */
if($('menuContainer')&&typeof window.renderMenu==='function'){
  window.__stopped=new Set();
  const on=window.normalizeMenu;
  window.normalizeMenu=function(raw){const cats=on(raw);if(!cats||!raw)return cats;let src=Array.isArray(raw)?raw:Object.values(raw);src=src.filter(Boolean).sort((a,b)=>(a.order??0)-(b.order??0));cats.forEach((c,i)=>{let it=src[i]&&src[i].items;if(it&&!Array.isArray(it))it=Object.values(it);it=(it||[]).filter(Boolean).sort((a,b)=>(a.order??0)-(b.order??0));c.items.forEach((x,j)=>{x.stopped=!!(it[j]&&it[j].stopped);});});return cats;};
  const or=window.renderMenu;
  window.renderMenu=function(data){or(data);window.__stopped=new Set();(data||[]).forEach(c=>c.items.forEach(x=>{if(x.stopped)window.__stopped.add(x.code);}));
    document.querySelectorAll('.menu-item').forEach(el=>{const btn=el.querySelector('.menu-item-add');if(!btn)return;const m=(btn.getAttribute('onclick')||'').match(/addToCart\('([^']*)'/);const code=m?m[1]:null;if(code&&window.__stopped.has(code)){el.classList.add('stopped');btn.disabled=true;btn.textContent='🚫';const b=document.createElement('div');b.className='menu-item-stop-badge';b.textContent='СТОП';el.appendChild(b);}});};
  const oa=window.addToCart;
  window.addToCart=function(code,name,price){if(window.__stopped&&window.__stopped.has(code)){toast('🚫 Позиция в стопе');return;}oa(code,name,price);};
  const osb=window.submitOrder;
  window.submitOrder=function(){const bad=cart.filter(i=>window.__stopped&&window.__stopped.has(i.code));if(bad.length){toast('🚫 В стопе: '+bad.map(i=>i.name).join(', '));return;}osb();};
}
})();