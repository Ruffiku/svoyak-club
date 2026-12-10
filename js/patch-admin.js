// ===== js/patch-admin.js — ЗАМЕНИТЬ ЦЕЛИКОМ (v4: меню с добавлением и порядком) =====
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
const move = (arr,from,to) => { const [x]=arr.splice(from,1); arr.splice(to,0,x); };

/* ===== маска телефона ===== */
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

/* ===== САЙДБАР: без «Контент» и «Галерея» ===== */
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

/* ===== ТАРИФЫ ===== */
function defaultTariffs(){return[
 {id:'standard',name:'СТАНДАРТ',type:'Русский бильярд',price:550,period:'час',description:'Стандартный стол для русского бильярда',featured:false},
 {id:'premium',name:'ПРЕМИУМ',type:'VIP-зона',price:650,period:'час',description:'VIP-стол с повышенным комфортом',featured:true},
 {id:'pool',name:'ПУЛ',type:'Американский',price:550,period:'час',description:'Стол для американского пула',featured:false}];}
function myTariffs(container){
  container.innerHTML='<h2>Редактирование тарифов</h2><div class="subtitle">Цена, название и описание. Сохраняется в Firebase и применяется на сайте.</div>';
  const wrap=document.createElement('div');container.appendChild(wrap);
  db.ref('tariffs').once('value').then(snap=>{
    let arr=snap.val()?Object.values(snap.val()).filter(Boolean):defaultTariffs();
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
        card.querySelectorAll('[data-i]').forEach(inp=>{const f=inp.dataset.f;let v=inp.value;if(f==='price')v=parseInt(v)||0;if(f==='featured')v=(v==='true');arr[i][f]=v;});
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

/* ===== МЕНЮ: общая нормализация и запись ===== */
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
function buildMenuObj(menu){
  const obj={};
  menu.forEach((c,ci)=>{obj['cat_'+ci]={icon:c.icon||'🍽️',name:c.name||'Категория',order:ci,
    items:c.items.map((it,ii)=>({code:it.code||('item-'+Date.now().toString(36)+'-'+ii),name:it.name||'',price:Number(it.price)||0,image:it.image||'',stopped:!!it.stopped,order:ii}))};});
  return obj;
}
function writeMenu(menu){ return db.ref('menu').set(buildMenuObj(menu)); }

/* ===== Стили и undo-панель редактора меню (один раз) ===== */
function ensureMenuUi(){
  if(document.getElementById('mx-style'))return;
  const st=document.createElement('style');st.id='mx-style';
  st.textContent=`
  .mx-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;position:sticky;top:0;z-index:20;background:rgba(10,14,11,.94);backdrop-filter:blur(6px);padding:10px 12px;border:1px solid rgba(96,140,106,.35);border-radius:12px;margin:0 0 16px;}
  .mx-hint{font-size:11px;color:rgba(188,211,189,.6);}
  .mx-dirty{box-shadow:0 0 0 2px rgba(232,193,90,.55);}
  .mx-cat-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;}
  .mx-grip{cursor:grab;user-select:none;color:rgba(188,211,189,.55);font-size:14px;padding:2px 5px;border-radius:6px;}
  .mx-grip:hover{color:#e8c15a;background:rgba(232,193,90,.12);}
  .mx-grip:active{cursor:grabbing;}
  .mx-pos{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:rgba(188,211,189,.6);}
  .mx-pos input,.mx-td-pos input{width:52px;padding:4px 6px;text-align:center;}
  .mx-icon{width:52px;text-align:center;font-size:16px;}
  .mx-catname{flex:1;min-width:160px;font-weight:700;}
  .mx-count{font-size:11px;color:rgba(188,211,189,.55);white-space:nowrap;}
  .mx-mv{display:inline-flex;gap:4px;}
  .mx-mv button,.mx-td-mv button{padding:3px 8px;border:1px solid rgba(96,140,106,.45);background:rgba(45,74,50,.3);color:#bcd3bd;border-radius:6px;cursor:pointer;font-size:11px;line-height:1;}
  .mx-mv button:hover:not(:disabled),.mx-td-mv button:hover:not(:disabled){background:#2f5d3a;color:#fff;}
  .mx-mv button:disabled,.mx-td-mv button:disabled{opacity:.3;cursor:default;}
  .mx-td-pos,.mx-td-mv{white-space:nowrap;}
  .mx-card.mx-over,.mx-table tr.mx-over{outline:2px dashed rgba(232,193,90,.7);outline-offset:-2px;}
  .mx-dragging{opacity:.45;}
  .mx-empty{padding:14px;text-align:center;color:rgba(188,211,189,.55);font-size:12px;font-style:italic;}
  .mx-table input{width:100%;box-sizing:border-box;}
  .mx-imgcell{display:flex;align-items:center;gap:6px;min-width:150px;}
  .mx-thumb{flex:none;width:34px;height:34px;border-radius:8px;background:#1a241b center/cover no-repeat;border:1px solid rgba(96,140,106,.4);}
  .mx-imgsel{width:100%;box-sizing:border-box;padding:5px 6px;font-size:12px;background:#141c15;color:#dfe8dd;border:1px solid rgba(96,140,106,.45);border-radius:8px;}
  .mx-table .mx-td-pos input{width:52px;}
  .mx-undo{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);display:flex;gap:12px;align-items:center;background:rgba(12,16,12,.97);border:1px solid rgba(96,140,106,.6);color:#dfe8dd;padding:10px 16px;border-radius:12px;font-size:13px;z-index:6000;opacity:0;pointer-events:none;transition:.25s;box-shadow:0 10px 30px rgba(0,0,0,.5);}
  .mx-undo.show{opacity:1;transform:translateX(-50%) translateY(0);pointer-events:auto;}
  .mx-undo button{border:1px solid rgba(232,193,90,.6);background:rgba(232,193,90,.15);color:#e8c15a;padding:5px 12px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;}
  .mx-undo button:hover{background:rgba(232,193,90,.3);}`;
  document.head.appendChild(st);
  const bar=document.createElement('div');bar.className='mx-undo';bar.id='mxUndo';
  bar.innerHTML='<span id="mxUndoText"></span><button type="button" id="mxUndoBtn">↩ Вернуть</button>';
  document.body.appendChild(bar);
}
let undoTimer=null;
function offerUndo(text,restore){
  ensureMenuUi();
  const bar=$('mxUndo');$('mxUndoText').textContent=text;bar.classList.add('show');
  clearTimeout(undoTimer);undoTimer=setTimeout(()=>bar.classList.remove('show'),6000);
  $('mxUndoBtn').onclick=()=>{bar.classList.remove('show');clearTimeout(undoTimer);restore();};
}

/* ===== Список фото для выбора (GitHub API + локальный список) ===== */
window.__menuImages = (window.MENU_IMAGES || []).slice();
(function loadImgList(){
  const api='https://api.github.com/repos/Ruffiku/svoyak-club/contents/menu-images';
  fetch(api,{headers:{'Accept':'application/vnd.github+json'}}).then(r=>{if(!r.ok)throw 0;return r.json();})
   .then(d=>{const arr=d.filter(f=>/\.(png|jpe?g|webp|gif|svg)$/i.test(f.name)).map(f=>f.name);
     if(arr.length)window.__menuImages=arr.sort((a,b)=>a.localeCompare(b,'ru'));})
   .catch(()=>{});
})();

/* ===== МЕНЮ: редактор с добавлением категорий/товаров и порядком ===== */
function imgPickerCell(c,i,it){
  const cur=it.image||'';
  const known=window.__menuImages.includes(cur);
  const opts=['<option value="">— без фото —</option>']
    .concat(window.__menuImages.map(f=>`<option value="${esc(f)}" ${cur===f?'selected':''}>${esc(f)}</option>`));
  if(cur&&!known)opts.splice(1,0,`<option value="${esc(cur)}" selected>${esc(cur)} (своя)</option>`);
  return `<div class="mx-imgcell">
    <span class="mx-thumb" style="background-image:url('menu-images/${esc(cur)}')"></span>
    <select class="mx-imgsel" data-c="${c}" data-i="${i}" data-f="image">${opts.join('')}</select>
  </div>`;
}
function myMenu(container){
  ensureMenuUi();
  container.innerHTML=`<h2>Редактирование меню</h2>
  <div class="subtitle">«Стоп» скрывает позицию из продажи без удаления. Порядок категорий и товаров меняется стрелками, полем «№» или перетаскиванием за ⠿.</div>
  <div class="mx-bar">
    <button type="button" class="btn-add" id="mxAddCat">＋ Добавить категорию</button>
    <button type="button" class="btn-add" id="mxUploadPhoto">📸 Загрузить фото</button>
    <button type="button" class="btn-save" id="mxSave">💾 Сохранить меню</button>
    <span class="mx-hint">Изменения порядка сохраняются сразу</span>
  </div>
  <input type="file" id="mxPhotoFile" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none">
  <div class="mx-hint" id="mxUploadStatus" style="margin:-8px 0 14px">⚠️ Примечание: называйте фото на английском (без пробелов и кириллицы), желательно по имени позиции из меню — например, margarita.png. Файлы загружаются в папку menu-images.</div>
  <div id="mxRoot"><div class="empty-state"><div>⏳</div><p>Загрузка меню…</p></div></div>`;
  const root=container.querySelector('#mxRoot');
  const saveBtn=container.querySelector('#mxSave');
  let menu=[], drag=null;

  /* ===== ЗАГРУЗКА ФОТО В menu-images (GitHub Contents API) ===== */
  const uploadBtn=container.querySelector('#mxUploadPhoto');
  const fileInput=container.querySelector('#mxPhotoFile');
  const statusEl=container.querySelector('#mxUploadStatus');
  const doUpload=async()=>{
    const f=fileInput.files&&fileInput.files[0];
    if(!f)return;
    const name=(f.name||'').trim();
    if(!/^[A-Za-z0-9._-]+\.(png|jpe?g|webp|gif)$/i.test(name)){
      statusEl.textContent='❌ Название файла должно быть на английском (без пробелов и кириллицы), напр. pepperoni.png';
      fileInput.value='';return;
    }
    if(f.size>4*1024*1024){statusEl.textContent='❌ Файл больше 4 МБ — сожмите изображение';fileInput.value='';return;}
    let token=sessionStorage.getItem('gh_token')||'';
    if(!token){
      token=prompt('Введите GitHub токен (fine-grained, права Contents: Read/Write) для загрузки фото:');
      if(!token||!token.trim()){statusEl.textContent='❌ Токен не введён — загрузка отменена';fileInput.value='';return;}
      token=token.trim();sessionStorage.setItem('gh_token',token);
    }
    statusEl.textContent='⏳ Загружаем «'+name+'» в menu-images...';
    try{
      const buf=await f.arrayBuffer();
      const bytes=new Uint8Array(buf);let bin='';
      for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);
      const b64=btoa(bin);
      const api='https://api.github.com/repos/Ruffiku/svoyak-club/contents/menu-images/'+encodeURIComponent(name);
      const headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json'};
      let sha=null;
      const exists=await fetch(api,{headers});
      if(exists.ok)sha=(await exists.json()).sha;
      const res=await fetch(api,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},
        body:JSON.stringify({message:'Add menu photo '+name,content:b64,branch:'main',sha})});
      if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.message||('HTTP '+res.status));}
      window.__menuImages=[...new Set(window.__menuImages.concat([name]))].sort((a,b)=>a.localeCompare(b,'ru'));
      statusEl.textContent='✅ Фото «'+name+'» загружено в menu-images';
      toast('✅ Фото загружено');
      setTimeout(()=>myMenu(root.closest('#adminContent')||root.parentElement),1200);
    }catch(err){
      statusEl.textContent='❌ Ошибка загрузки: '+(/Bad credentials|401|403/i.test(String(err))?'проверьте токен (права Contents: Read/Write)':err.message);
    }finally{fileInput.value='';}
  };
  uploadBtn.onclick=()=>fileInput.click();
  fileInput.onchange=doUpload;

  db.ref('menu').once('value').then(s=>{menu=normMenu(s.val());draw();}).catch(()=>{menu=[];draw();});

  function collect(){
    root.querySelectorAll('[data-catf]').forEach(inp=>{const c=+inp.dataset.cat;if(menu[c])menu[c][inp.dataset.catf]=inp.value;});
    root.querySelectorAll('[data-c][data-i][data-f]').forEach(inp=>{const c=+inp.dataset.c,i=+inp.dataset.i,f=inp.dataset.f;
      if(menu[c]&&menu[c].items[i])menu[c].items[i][f]= f==='price'?(parseInt(inp.value)||0):inp.value;});
  }
  function markDirty(){saveBtn.classList.add('mx-dirty');saveBtn.textContent='💾 Сохранить меню •';}
  function clearDirty(){saveBtn.classList.remove('mx-dirty');saveBtn.textContent='💾 Сохранить меню';}
  function save(silent){
    collect();
    return writeMenu(menu).then(()=>{clearDirty();if(!silent)toast('✅ Меню сохранено');}).catch(()=>toast('❌ Ошибка сохранения'));
  }
  function focusSel(sel){window.__mxFocus=sel;}
  function applyFocus(){
    if(!window.__mxFocus)return;
    const el=root.querySelector(window.__mxFocus);window.__mxFocus=null;
    if(el){el.focus();if(el.select)el.select();el.scrollIntoView({block:'center',behavior:'smooth'});}
  }

  function draw(){
    if(!menu.length){root.innerHTML='<div class="empty-state"><div>📭</div><p>Меню пусто — добавьте первую категорию</p></div>';return;}
    root.innerHTML=menu.map((cat,ci)=>`
    <div class="edit-form mx-card" data-card data-cat="${ci}">
      <div class="mx-cat-head">
        <span class="mx-grip" draggable="true" data-drag="cat" data-cat="${ci}" title="Перетащить категорию">⠿</span>
        <span class="mx-pos">№<input type="number" min="1" max="${menu.length}" value="${ci+1}" data-pos="cat" data-cat="${ci}"></span>
        <input class="mx-icon" type="text" value="${esc(cat.icon)}" data-catf="icon" data-cat="${ci}" title="Иконка">
        <input class="mx-catname" type="text" value="${esc(cat.name)}" data-catf="name" data-cat="${ci}" placeholder="Название категории">
        <span class="mx-count">${cat.items.length} поз.</span>
        <span class="mx-mv">
          <button type="button" data-act="cat-up" data-cat="${ci}" ${ci===0?'disabled':''} title="Выше">▲</button>
          <button type="button" data-act="cat-down" data-cat="${ci}" ${ci===menu.length-1?'disabled':''} title="Ниже">▼</button>
        </span>
        <button type="button" class="btn-remove" data-act="cat-del" data-cat="${ci}" title="Удалить категорию">🗑️</button>
      </div>
      ${cat.items.length?`<table class="admin-table mx-table"><thead><tr><th>№</th><th>Наименование</th><th>Цена</th><th>Фото</th><th>Стоп</th><th></th><th></th></tr></thead><tbody>
      ${cat.items.map((it,ii)=>`<tr data-row data-c="${ci}" data-i="${ii}">
        <td class="mx-td-pos"><span class="mx-grip" draggable="true" data-drag="item" data-c="${ci}" data-i="${ii}" title="Перетащить товар">⠿</span><input type="number" min="1" max="${cat.items.length}" value="${ii+1}" data-pos="item" data-c="${ci}" data-i="${ii}"></td>
        <td><input type="text" value="${esc(it.name)}" data-c="${ci}" data-i="${ii}" data-f="name"></td>
        <td><input type="number" value="${it.price}" data-c="${ci}" data-i="${ii}" data-f="price"></td>
        <td>${imgPickerCell(ci,ii,it)}</td>
        <td><button type="button" class="btn-stop ${it.stopped?'stopped':''}" data-act="stop" data-c="${ci}" data-i="${ii}">${it.stopped?'🚫 В стопе':'✓ Доступно'}</button></td>
        <td class="mx-td-mv"><button type="button" data-act="item-up" data-c="${ci}" data-i="${ii}" ${ii===0?'disabled':''}>▲</button><button type="button" data-act="item-down" data-c="${ci}" data-i="${ii}" ${ii===cat.items.length-1?'disabled':''}>▼</button></td>
        <td><button type="button" class="btn-remove" data-act="item-del" data-c="${ci}" data-i="${ii}">✕</button></td>
      </tr>`).join('')}</tbody></table>`:'<div class="mx-empty">В категории пока нет товаров</div>'}
      <button type="button" class="btn-add" data-act="item-add" data-cat="${ci}">＋ Добавить товар</button>
    </div>`).join('');
    applyFocus();
  }

  /* --- действия --- */
  saveBtn.onclick=()=>save(false);
  container.querySelector('#mxAddCat').onclick=()=>{
    collect();menu.push({icon:'🍽️',name:'Новая категория',items:[]});
    focusSel(`[data-cat="${menu.length-1}"][data-catf="name"]`);
    draw();save(true);toast('✅ Категория добавлена');
  };
  root.addEventListener('input',e=>{if(e.target.matches('[data-catf],[data-f]'))markDirty();});
  root.addEventListener('change',e=>{
    if(e.target.matches('.mx-imgsel')){collect();markDirty();
      const th=e.target.closest('.mx-imgcell')?.querySelector('.mx-thumb');
      if(th)th.style.backgroundImage=`url('menu-images/${e.target.value}')`;
      return;}
    const p=e.target.dataset.pos;if(!p)return;
    const v=parseInt(e.target.value,10);if(isNaN(v))return;
    collect();
    if(p==='cat'){const from=+e.target.dataset.cat;const to=Math.max(0,Math.min(menu.length-1,v-1));if(from!==to){move(menu,from,to);draw();save(true);toast('✅ Порядок категорий обновлён');}}
    else{const c=+e.target.dataset.c,from=+e.target.dataset.i;const arr=menu[c].items;const to=Math.max(0,Math.min(arr.length-1,v-1));if(from!==to){move(arr,from,to);draw();save(true);toast('✅ Порядок товаров обновлён');}}
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');if(!b)return;
    const act=b.dataset.act;collect();
    if(act==='item-add'){const c=+b.dataset.cat;menu[c].items.push({code:'item-'+Date.now().toString(36),name:'Новый товар',price:0,image:'',stopped:false});
      focusSel(`[data-c="${c}"][data-i="${menu[c].items.length-1}"][data-f="name"]`);draw();save(true);toast('✅ Товар добавлен');}
    else if(act==='stop'){const c=+b.dataset.c,i=+b.dataset.i;menu[c].items[i].stopped=!menu[c].items[i].stopped;draw();save(true);toast(menu[c].items[i].stopped?'🚫 Позиция в стопе':'✅ Позиция в продаже');}
    else if(act==='cat-up'){const c=+b.dataset.cat;if(c>0){move(menu,c,c-1);draw();save(true);}}
    else if(act==='cat-down'){const c=+b.dataset.cat;if(c<menu.length-1){move(menu,c,c+1);draw();save(true);}}
    else if(act==='item-up'){const c=+b.dataset.c,i=+b.dataset.i;if(i>0){move(menu[c].items,i,i-1);draw();save(true);}}
    else if(act==='item-down'){const c=+b.dataset.c,i=+b.dataset.i;if(i<menu[c].items.length-1){move(menu[c].items,i,i+1);draw();save(true);}}
    else if(act==='item-del'){const c=+b.dataset.c,i=+b.dataset.i;const removed=menu[c].items.splice(i,1)[0];draw();save(true);
      offerUndo(`Товар «${removed.name||'без названия'}» удалён`,()=>{
        db.ref('menu').once('value').then(s=>{const m=normMenu(s.val());if(!m[c])m[c]={icon:'🍽️',name:'Категория',items:[]};m[c].items.splice(Math.min(i,m[c].items.length),0,removed);writeMenu(m).then(()=>{toast('↩ Товар возвращён');rerender();});});
      });}
    else if(act==='cat-del'){const c=+b.dataset.cat;const removed=menu[c];
      if(!confirm(`Удалить категорию «${removed.name}» и все её товары (${removed.items.length})?`))return;
      menu.splice(c,1);draw();save(true);
      offerUndo(`Категория «${removed.name}» удалена`,()=>{
        db.ref('menu').once('value').then(s=>{const m=normMenu(s.val());m.splice(Math.min(c,m.length),0,removed);writeMenu(m).then(()=>{toast('↩ Категория возвращена');rerender();});});
      });}
  });

  /* --- drag & drop --- */
  root.addEventListener('dragstart',e=>{
    const g=e.target.closest('.mx-grip');if(!g)return;
    drag={type:g.dataset.drag,c:g.dataset.drag==='cat'?+g.dataset.cat:+g.dataset.c,i:g.dataset.drag==='item'?+g.dataset.i:-1};
    e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','mx');}catch(err){}
    const holder=g.closest('[data-card],[data-row]');if(holder)holder.classList.add('mx-dragging');
  });
  root.addEventListener('dragend',()=>{drag=null;root.querySelectorAll('.mx-dragging,.mx-over').forEach(x=>x.classList.remove('mx-dragging','mx-over'));});
  root.addEventListener('dragover',e=>{
    if(!drag)return;
    const target=drag.type==='cat'?e.target.closest('[data-card]'):e.target.closest('[data-row]');
    root.querySelectorAll('.mx-over').forEach(x=>x.classList.remove('mx-over'));
    if(!target)return;
    if(drag.type==='item'&&+target.dataset.c!==drag.c)return;
    e.preventDefault();e.dataTransfer.dropEffect='move';target.classList.add('mx-over');
  });
  root.addEventListener('drop',e=>{
    if(!drag)return;
    const target=drag.type==='cat'?e.target.closest('[data-card]'):e.target.closest('[data-row]');
    if(!target)return;
    if(drag.type==='item'&&+target.dataset.c!==drag.c)return;
    e.preventDefault();collect();
    if(drag.type==='cat'){const to=+target.dataset.cat;if(to!==drag.c)move(menu,drag.c,to);}
    else{const to=+target.dataset.i;if(to!==drag.i)move(menu[drag.c].items,drag.i,to);}
    drag=null;draw();save(true);toast('✅ Порядок обновлён');
  });
}

/* ===== Роутинг ===== */
function myContent(){
  const c=$('adminContent');if(!c)return;c.innerHTML='';
  const s=getSec();
  if(s==='orders'){ if(typeof renderOrders==='function')renderOrders(c); else c.innerHTML='<div class="empty-state"><p>Раздел заказов</p></div>'; }
  else if(s==='bookings'){ myBookings(c); }
  else if(s==='menu'){ myMenu(c); }
  else if(s==='tariffs'){ myTariffs(c); }
  else if(s==='feedback'){ if(typeof renderFeedback==='function')renderFeedback(c); else c.innerHTML='<div class="empty-state"><p>Раздел жалоб</p></div>'; }
}

/* ===== БРОНИРОВАНИЯ ===== */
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
  const bookings=Object.entries(getBookings()).map(([k,b])=>({...b,key:k,id:b.id||k}));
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
    ${b.status==='pending'?`<div class="order-actions"><button class="btn-accept" onclick="updateBookingStatus('${b.key}','confirmed')">✅ Подтвердить</button><button class="btn-reject" onclick="rejectBooking('${b.key}')">❌ Отклонить (удалит бронь)</button></div>`:''}
    ${b.status==='confirmed'?`<div class="order-actions"><button class="btn-delete" onclick="deleteBooking('${b.key}')">🗑️ Удалить</button></div>`:''}`;
    container.appendChild(card);
  });
}

/* ===== Управление бронями: ключ БД = идентификатор, отклонение = удаление ===== */
window.updateBookingStatus=function(key,status){
  if(!key){toast('❌ Не найден ID брони');return;}
  db.ref('bookings/'+key+'/status').set(status).then(()=>toast('✅ Бронь подтверждена')).catch(()=>toast('❌ Ошибка записи в базу'));
};
window.rejectBooking=function(key){ window.deleteBooking(key,true); }; // отклонение = удаление
window.deleteBooking=function(key,skipConfirm){
  if(!key){toast('❌ Не найден ID брони');return;}
  if(skipConfirm||confirm('Удалить это бронирование?')){
    db.ref('bookings/'+key).remove().then(()=>toast('🗑️ Бронирование удалено')).catch(()=>toast('❌ Ошибка удаления'));
  }
};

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

/* ===== Переопределение ===== */
function override(name,fn){ window[name]=fn; try{ (0,eval)(name+' = window["'+name+'"]'); }catch(e){} }
override('renderSidebar',mySidebar);
override('renderContent',myContent);
override('renderBookings',myBookings);
override('renderTariffs',myTariffs);
override('renderMenu',myMenu);

const panel=$('adminPanel');
if(panel&&panel.style.display!=='none'){ mySidebar(); myContent(); }
})();