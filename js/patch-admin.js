// ===== ПАТЧ АДМИНКИ v3 (автономный) =====
(function () {
'use strict';
const $ = id => document.getElementById(id);
const OPEN = 14 * 60, CLOSE = 27 * 60;
const WD = ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromISO = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const toMin = t => { const [h,m] = String(t).split(':').map(Number); let x=h*60+m; if (x<6*60) x+=1440; return x; };
const fmtT = m => `${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const isBlocking = b => !b.status || !['rejected','cancelled','archived','completed'].includes(b.status);
const TABLES = window.SVOYAK_TABLES || (typeof SCHEDULE_TABLES!=='undefined'?SCHEDULE_TABLES:[
  {num:1,name:'Русский',tariff:'standard'},{num:2,name:'Русский',tariff:'standard'},{num:3,name:'Русский',tariff:'standard'},
  {num:4,name:'VIP',tariff:'premium'},{num:5,name:'Американский',tariff:'pool'},{num:6,name:'Американский',tariff:'pool'}]);
const esc = s => (window.Security?Security.esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const toast = m => { if (typeof showToast==='function') showToast(m); else alert(m); };
const getBookings = () => (typeof allBookings!=='undefined'?allBookings:{});
const getFilter = () => (typeof currentFilter!=='undefined'?currentFilter:'all');
const setFilter = v => { if (typeof currentFilter!=='undefined') currentFilter=v; };
const getSec = () => (typeof currentSection!=='undefined'?currentSection:(window.__sec||'orders'));
const setSec = v => { window.__sec=v; if (typeof currentSection!=='undefined') currentSection=v; };
const rerender = () => { if (typeof renderContent==='function') renderContent(); else myContent(); };

/* маска телефона */
function mask(input){
  const pd=input.dataset.digits||'', pl=parseInt(input.dataset.len||'0',10);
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
window.formatAdminPhone=mask;

/* ===== 4. САЙДБАР: без «Контент» и «Галерея» ===== */
function mySidebar(){
  const sb=$('adminSidebar'); if(!sb)return;
  sb.innerHTML='<div class="admin-sidebar-title">Разделы</div>';
  [{id:'orders',label:'📦 Заказы'},{id:'bookings',label:'🎱 Бронирования'},{id:'menu',label:'📋 Меню'},{id:'tariffs',label:'💰 Тарифы'},{id:'feedback',label:'📮 Жалобы'}].forEach(s=>{
    const b=document.createElement('button');b.textContent=s.label;b.dataset.section=s.id;
    if(s.id===getSec())b.classList.add('active');
    b.addEventListener('click',()=>{setSec(s.id);setFilter('all');
      sb.querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active');myContent();});
    sb.appendChild(b);
  });
  if(typeof updateBadges==='function')updateBadges();
}

/* ===== 5. ТАРИФЫ: рабочий раздел ===== */
function defaultTariffs(){return[
 {id:'standard',name:'СТАНДАРТ',type:'Русский бильярд',price:550,period:'час',description:'Стандартный стол для русского бильярда',featured:false},
 {id:'premium',name:'ПРЕМИУМ',type:'VIP-зона',price:650,period:'час',description:'VIP-стол с повышенным комфортом',featured:true},
 {id:'pool',name:'ПУЛ',type:'Американский',price:550,period:'час',description:'Стол для американского пула',featured:false}];}
function myTariffs(container){
  container.innerHTML='<h2>Редактирование тарифов</h2><div class="subtitle">Цена, название и описание. Сохраняется в Firebase и применяется на сайте.</div>';
  const wrap=document.createElement('div');container.appendChild(wrap);
  db.ref('tariffs').once('value').then(snap=>{
    let t=snap.val();
    let arr=t?Object.values(t):defaultTariffs();
    arr=arr.filter(Boolean);
    if(!arr.length)arr=defaultTariffs();
    draw(arr);
  }).catch(()=>draw(defaultTariffs()));
  function draw(arr){
    wrap.innerHTML='';
    arr.forEach((t,i)=>{
      const card=document.createElement('div');card.className='edit-form';
      card.innerHTML=`<h3>${esc(t.name||'Тариф')}${t.featured?' ⭐':''}</h3>
      <div class="form-group"><label>Название</label><input type="text" data-i="${i}" data-f="name" value="${esc(t.name||'')}"></div>
      <div class="form-group"><label>Тип</label><input type="text" data-i="${i}" data-f="type" value="${esc(t.type||'')}"></div>
      <div class="form-group"><label>Описание</label><textarea data-i="${i}" data-f="description" style="min-height:60px">${esc(t.description||'')}</textarea></div>
      <div class="form-group"><label>Цена (₽)</label><input type="number" data-i="${i}" data-f="price" value="${Number(t.price)||0}"></div>
      <div class="form-group"><label>Период</label><input type="text" data-i="${i}" data-f="period" value="${esc(t.period||'час')}"></div>
      <div class="form-group"><label>Хит?</label><select data-i="${i}" data-f="featured"><option value="false" ${!t.featured?'selected':''}>Нет</option><option value="true" ${t.featured?'selected':''}>Да</option></select></div>`;
      const save=document.createElement('button');save.className='btn-save';save.textContent='💾 Сохранить тариф';
      save.onclick=()=>{
        card.querySelectorAll('[data-i]').forEach(inp=>{
          const f=inp.dataset.f;let v=inp.value;
          if(f==='price')v=parseInt(v)||0;
          if(f==='featured')v=(v==='true');
          arr[i][f]=v;
        });
        if(!arr[i].id)arr[i].id='tariff_'+Date.now().toString(36);
        const obj={};arr.forEach(x=>{obj[x.id]=x;});
        db.ref('tariffs').set(obj).then(()=>toast('✅ Тариф сохранён')).catch(()=>toast('❌ Ошибка'));
      };
      const del=document.createElement('button');del.className='btn-delete';del.textContent='🗑️ Удалить';del.style.marginLeft='8px';
      del.onclick=()=>{if(confirm('Удалить тариф?')){arr.splice(i,1);const obj={};arr.forEach(x=>{obj[x.id]=x;});db.ref('tariffs').set(obj).then(()=>draw(arr));}};
      card.appendChild(save);card.appendChild(del);wrap.appendChild(card);
    });
    const add=document.createElement('button');add.className='btn-add';add.textContent='+ Добавить тариф';
    add.onclick=()=>{arr.push({id:'tariff_'+Date.now().toString(36),name:'НОВЫЙ',type:'',price:0,period:'час',description:'',featured:false});draw(arr);};
    wrap.appendChild(add);
  }
}

/* ===== 3. МЕНЮ: кнопка «Стоп» ===== */
function normMenu(raw){
  if(!raw)return[];
  let cats=Array.isArray(raw)?raw:Object.values(raw);
  cats=cats.filter(Boolean).sort((a,b)=>(a.order??0)-(b.order??0));
  return cats.map(c=>{
    let it=c.items;if(it&&!Array.isArray(it))it=Object.values(it);
    it=(it||[]).filter(Boolean).sort((a,b)=>(a.order??0)-(b.order??0));
    return{icon:c.icon||'🍽️',name:c.name||'Меню',items:it.map(x=>({code:x.code||'',name:x.name||'',price:Number(x.price)||0,image:x.image||'',stopped:!!x.stopped}))};
  });
}
function myMenu(container){
  container.innerHTML='<h2>Редактирование меню</h2><div class="subtitle">«Стоп» временно скрывает позицию из продажи (без удаления).</div>';
  db.ref('menu').once('value').then(snap=>{
    const menu=normMenu(snap.val());
    if(!menu.length){container.innerHTML+='<div class="empty-state"><div>📭</div><p>Меню пусто</p></div>';return;}
    menu.forEach((cat,ci)=>{
      const card=document.createElement('div');card.className='edit-form';
      card.innerHTML=`<h3>${esc(cat.icon)} ${esc(cat.name)}</h3>`;
      const table=document.createElement('table');table.className='admin-table';
      table.innerHTML='<thead><tr><th>Наименование</th><th>Цена</th><th>Фото</th><th>Стоп</th><th></th></tr></thead>';
      const tb=document.createElement('tbody');
      cat.items.forEach((item,ii)=>{
        const tr=document.createElement('tr');
        tr.innerHTML=`<td><input type="text" value="${esc(item.name)}" data-c="${ci}" data-i="${ii}" data-f="name"></td>
        <td><input type="number" value="${item.price}" data-c="${ci}" data-i="${ii}" data-f="price"></td>
        <td><input type="text" value="${esc(item.image)}" data-c="${ci}" data-i="${ii}" data-f="image" placeholder="file.png"></td>
        <td><button class="btn-stop ${item.stopped?'stopped':''}" data-stop="${ci}:${ii}">${item.stopped?'🚫 В стопе':'✓ Доступно'}</button></td>
        <td><button class="btn-remove" data-del="${ci}:${ii}">✕</button></td>`;
        tb.appendChild(tr);
      });
      table.appendChild(tb);card.appendChild(table);
      const save=document.createElement('button');save.className='btn-save';save.textContent='💾 Сохранить категорию';
      save.onclick=()=>{
        card.querySelectorAll('[data-c]').forEach(inp=>{
          const c=+inp.dataset.c,i=+inp.dataset.i,f=inp.dataset.f;
          menu[c].items[i][f]= f==='price'?(parseInt(inp.value)||0):inp.value;
        });
        saveMenu(menu);
      };
      card.appendChild(save);container.appendChild(card);
    });
    container.onclick=e=>{
      const st=e.target.closest('[data-stop]');
      if(st){const[c,i]=st.dataset.stop.split(':').map(Number);menu[c].items[i].stopped=!menu[c].items[i].stopped;saveMenu(menu);return;}
      const dl=e.target.closest('[data-del]');
      if(dl){const[c,i]=dl.dataset.del.split(':').map(Number);if(confirm('Удалить позицию?')){menu[c].items.splice(i,1);saveMenu(menu);}}
    };
  });
  function saveMenu(menu){
    const obj={};menu.forEach((c,idx)=>{obj['cat_'+idx]={icon:c.icon,name:c.name,order:idx,items:c.items};});
    db.ref('menu').set(obj).then(()=>{toast('✅ Меню сохранено');myMenu(container);}).catch(()=>toast('❌ Ошибка'));
  }
}

/* ===== Роутинг разделов ===== */
function myContent(){
  const c=$('adminContent');if(!c)return;c.innerHTML='';
  const s=getSec();
  if(s==='orders'){ if(typeof renderOrders==='function')renderOrders(c); else c.innerHTML='<div class="empty-state"><p>Раздел заказов</p></div>'; }
  else if(s==='bookings'){ myBookings(c); }
  else if(s==='menu'){ myMenu(c); }
  else if(s==='tariffs'){ myTariffs(c); }
  else if(s==='feedback'){ if(typeof renderFeedback==='function')renderFeedback(c); else c.innerHTML='<div class="empty-state"><p>Раздел жалоб</p></div>'; }
}

/* ===== Бронирования (график + форма + список) ===== */
function myBookings(container){
  const h2=document.createElement('h2');h2.textContent='Бронирования столов';container.appendChild(h2);
  const startDate=window.__admSchDate||toISO(new Date());
  const mx=new Date();mx.setDate(mx.getDate()+30);
  const sc=document.createElement('div');sc.className='edit-form';
  sc.innerHTML=`<h3>📅 Интерактивный график бронирований</h3>
  <div class="admin-sch-host"><div class="schedule-header">
  <button type="button" class="sch-arrow" id="adminSchPrev">‹</button><div class="sch-date" id="adminSchDate">—</div><button type="button" class="sch-arrow" id="adminSchNext">›</button>
  </div><div class="sch-legend" id="adminSchLegend"></div><div class="schedule-wrap" id="adminScheduleWrap"></div><div class="sch-chip" id="adminSchChip"></div></div>`;
  container.appendChild(sc);
  const fc=document.createElement('div');fc.className='edit-form';
  fc.innerHTML=`<h3>➕ Создать бронь вручную</h3><div class="form-row">
  <div class="form-group"><label>Телефон</label><input type="tel" id="nb-phone" placeholder="+7(___)___-__-__" oninput="formatAdminPhone(this)"></div>
  <div class="form-group"><label>Дата</label><div class="admin-date-row"><button type="button" class="sch-arrow" id="nbDatePrev">‹</button><input type="date" id="nb-date" value="${startDate}" min="${toISO(new Date())}" max="${toISO(mx)}"><button type="button" class="sch-arrow" id="nbDateNext">›</button></div><div class="admin-date-hint" id="nbDateHint"></div></div>
  <div class="form-group"><label>Время (список)</label><select id="nb-time"><option value="">Выберите время</option></select><label style="margin-top:6px;">или вручную</label><input type="time" id="nb-time-manual"></div>
  <div class="form-group"><label>Длительность</label><select id="nb-hours"><option value="0.5">30 минут</option><option value="1">1 час</option><option value="1.5">1 ч 30 мин</option><option value="2" selected>2 часа</option><option value="2.5">2 ч 30 мин</option><option value="3">3 часа</option><option value="4">4 часа</option><option value="5">5 часов</option></select></div>
  <div class="form-group"><label>Стол</label><select id="nb-table"><option value="1">1 (Русский)</option><option value="2">2 (Русский)</option><option value="3">3 (Русский)</option><option value="4">4 (VIP)</option><option value="5">5 (Американский)</option><option value="6">6 (Американский)</option></select></div>
  <div class="form-group"><label>Комментарий</label><input type="text" id="nb-comment" placeholder="Пожелания..."></div>
  </div><button class="btn-save" onclick="createBookingAdmin()">💾 Забронировать (сразу подтверждено)</button>`;
  container.appendChild(fc);
  const ts=fc.querySelector('#nb-time');
  for(let m=OPEN;m<=CLOSE-30;m+=30){const o=document.createElement('option');o.value=fmtT(m);o.textContent=fmtT(m);ts.appendChild(o);}
  const dEl=fc.querySelector('#nb-date'),hint=fc.querySelector('#nbDateHint');
  const updHint=()=>{if(!dEl.value){hint.textContent='';return;}const d=fromISO(dEl.value);const today=toISO(new Date());const tom=new Date();tom.setDate(tom.getDate()+1);const l=dEl.value===today?'сегодня':dEl.value===toISO(tom)?'завтра':WD[d.getDay()].toLowerCase();hint.textContent=`${l}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;};
  updHint();
  if(window.__admSchedule){window.__admSchedule.destroy();window.__admSchedule=null;}
  if(typeof window.createSvoyakSchedule==='function'){
    window.__admSchedule=window.createSvoyakSchedule({mode:'admin',initialDate:startDate,onDateChange:iso=>{window.__admSchDate=iso;updHint();},
      ids:{wrap:'adminScheduleWrap',date:'nb-date',time:'nb-time',hours:'nb-hours',label:'adminSchDate',prev:'adminSchPrev',next:'adminSchNext',legend:'adminSchLegend',chip:'adminSchChip',manualTime:'nb-time-manual',tableSel:'nb-table'}});
  }
  fc.querySelector('#nbDatePrev').onclick=()=>{const d=fromISO(dEl.value||startDate);d.setDate(d.getDate()-1);if(window.__admSchedule)window.__admSchedule.setDate(toISO(d));};
  fc.querySelector('#nbDateNext').onclick=()=>{const d=fromISO(dEl.value||startDate);d.setDate(d.getDate()+1);if(window.__admSchedule)window.__admSchedule.setDate(toISO(d));};

  const sub=document.createElement('div');sub.className='subtitle';sub.textContent='Заявки на бронь';container.appendChild(sub);
  const clr=document.createElement('button');clr.className='btn-clear-all';clr.textContent='🗑️ Очистить все бронирования';
  clr.onclick=()=>{if(confirm('Удалить ВСЕ бронирования?'))db.ref('bookings').remove().then(()=>toast('✅ Удалено'));};
  container.appendChild(clr);
  const filters=document.createElement('div');filters.className='filters';
  [{id:'all',label:'Все'},{id:'pending',label:'⏳ Ожидают'},{id:'confirmed',label:'✅ Подтверждённые'},{id:'rejected',label:'❌ Отклонённые'}].forEach(f=>{
    const b=document.createElement('button');b.className='filter-btn'+(getFilter()===f.id?' active':'');b.textContent=f.label;
    b.onclick=()=>{setFilter(f.id);rerender();};filters.appendChild(b);
  });
  container.appendChild(filters);
  const bookings=Object.entries(getBookings()).map(([k,b])=>({...b,id:b.id||'BK-'+k}));
  const filtered=getFilter()==='all'?bookings:bookings.filter(b=>b.status===getFilter());
  filtered.sort((a,b)=>{if(a.status==='pending'&&b.status!=='pending')return -1;if(a.status!=='pending'&&b.status==='pending')return 1;return (b.createdAt||'').localeCompare(a.createdAt||'');});
  if(!filtered.length)container.innerHTML+='<div class="empty-state"><div>📭</div><p>Бронирований нет</p></div>';
  filtered.forEach(b=>{
    const sc2=b.status==='pending'?'status-pending':b.status==='confirmed'?'status-confirmed':'status-rejected';
    const st=b.status==='pending'?'⏳ Ожидает':b.status==='confirmed'?'✅ Подтверждено':'❌ Отклонено';
    const[y,mo,da]=String(b.date||'').split('-');const dateStr=b.date?`${da}.${mo}.${y}`:'—';
    const dur=Number(b.hours)||1;const durText=dur%1===0?`${dur} ч`:`${Math.floor(dur)} ч ${Math.round(dur%1*60)} мин`;
    const tw=TABLES.find(t=>t.num==b.table);let endStr='';
    if(b.time){const e=toMin(b.time)+dur*60;endStr=`–${fmtT(e)}`;}
    const cr=b.createdAt?new Date(b.createdAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
    const card=document.createElement('div');card.className='order-card';
    card.innerHTML=`<div class="order-header"><div><div class="order-id">${esc(b.id)}</div><div class="order-date">${dateStr}${cr?` • 📥 ${cr}`:''}</div></div><div class="order-status ${sc2}">${st}</div></div>
    <div class="order-customer"><div>📞 <a href="tel:${esc(b.phone||'')}">${esc(b.phone||'—')}</a></div><div>🕐 <strong>${esc(b.time||'')}${endStr}</strong> (${durText})</div><div>🎱 Стол №${b.table}${tw?' — '+tw.name:''}</div>${b.comment?`<div>💬 ${esc(b.comment)}</div>`:''}</div>
    ${b.status==='pending'?`<div class="order-actions"><button class="btn-accept" onclick="updateBookingStatus('${b.id}','confirmed')">✅ Подтвердить</button><button class="btn-reject" onclick="updateBookingStatus('${b.id}','rejected')">❌ Отклонить</button></div>`:''}
    <div class="order-actions"><button class="btn-delete" onclick="deleteBooking('${b.id}')">🗑️ Удалить</button></div>`;
    container.appendChild(card);
  });
}

window.createBookingAdmin=function(){
  const g=id=>($(id)?$(id).value.trim():'');
  const date=g('nb-date');if(!date){toast('⚠️ Укажите дату');return;}
  const time=g('nb-time')||g('nb-time-manual');if(!time){toast('⚠️ Укажите время');return;}
  const hours=parseFloat(g('nb-hours'))||2;const s=toMin(time),e=s+hours*60;
  if(s<OPEN){toast('⚠️ Клуб работает с 14:00 до 03:00');return;}
  if(e>CLOSE){toast('⚠️ Бронь должна заканчиваться до 03:00');return;}
  const table=parseInt(g('nb-table'))||1;
  const id='BK-'+Date.now().toString(36).toUpperCase();
  const rec={id,status:'confirmed',phone:g('nb-phone'),date,time,hours,table,comment:g('nb-comment'),tariff:'manual',price:0,createdAt:new Date().toISOString(),byAdmin:true};
  db.ref('bookings').transaction(cur=>{
    const all=cur||{};
    for(const b of Object.values(all)){if(!b||b.date!==date||Number(b.table)!==table||!isBlocking(b))continue;const bs=toMin(b.time),be=bs+(Number(b.hours)||1)*60;if(s<be&&e>bs)return;}
    all[id]=rec;return all;
  }).then(r=>{if(r.committed){toast('✅ Бронь создана');['nb-phone','nb-comment','nb-time-manual'].forEach(i=>{if($(i)){$(i).value='';$(i).dataset.digits='';$(i).dataset.len='0';}});if($('nb-time'))$('nb-time').value='';}else toast('❌ Стол занят');}).catch(()=>toast('❌ Ошибка'));
};

/* ===== Переопределение (работает и для function, и для let-объявлений) ===== */
function override(name,fn){ window[name]=fn; try{ (0,eval)(name+' = window["'+name+'"]'); }catch(e){} }
override('renderSidebar',mySidebar);
override('renderContent',myContent);
override('renderBookings',myBookings);
override('renderTariffs',myTariffs);
override('renderMenu',myMenu);

/* Если админка уже открыта (авто-вход) — перерисовать сразу */
const panel=$('adminPanel');
if(panel&&panel.style.display!=='none'){ mySidebar(); myContent(); }
})();