// ===== ГРАФИК БРОНЕЙ — основной сайт (v11) =====
// Шкала 14:00 → 03:00. Полная синхронизация с формой (дата, время, длительность).
// Клик по свободному месту графика подставляет стол и время в форму.

const SCHEDULE_TABLES = [
    { num: 1, name: 'Русский',      tariff: 'standard' },
    { num: 2, name: 'Русский',      tariff: 'standard' },
    { num: 3, name: 'Русский',      tariff: 'standard' },
    { num: 4, name: 'VIP',          tariff: 'premium'  },
    { num: 5, name: 'Американский', tariff: 'pool'     },
    { num: 6, name: 'Американский', tariff: 'pool'     }
];

(function () {
    const wrap = document.getElementById('scheduleWrap');
    if (!wrap || typeof db === 'undefined') return;

    const dateInput = document.getElementById('bookingDate');
    const timeSel   = document.getElementById('bookingTime');
    const hoursSel  = document.getElementById('bookingHours');
    const schDateEl = document.getElementById('schDate');
    const prevBtn   = document.getElementById('schPrev');
    const nextBtn   = document.getElementById('schNext');
    const legendEl  = document.getElementById('schLegend');
    const chipEl    = document.getElementById('schChip');

    const OPEN = 14 * 60, CLOSE = 27 * 60, STEP = 30; // 14:00 → 03:00 следующего дня
    const SLOTS = (CLOSE - OPEN) / STEP;
    const WD = ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];

    const toISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const fromISO = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
    const fmtH = m => String(Math.floor(m/60)%24).padStart(2,'0');
    const fmtT = m => `${fmtH(m)}:${String(m%60).padStart(2,'0')}`;
    const toMin = t => { const [h,m] = String(t).split(':').map(Number); let x=h*60+m; if (x<6*60) x+=1440; return x; };
    const fmtDateRu = iso => { const d=fromISO(iso); return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()} — ${WD[d.getDay()]}`; };
    const isBlocking = b => !b.status || !['rejected','cancelled','archived','completed'].includes(b.status);

    let currentDate = (dateInput && dateInput.value) || toISO(new Date());
    let cache = {};

    function bounds() { const mx = new Date(); mx.setDate(mx.getDate()+30); return [toISO(new Date()), toISO(mx)]; }

    function setDate(iso) {
        const [mn, mx] = bounds();
        if (!iso || iso < mn || iso > mx) { render(); return; }
        currentDate = iso;
        if (dateInput && dateInput.value !== iso) dateInput.value = iso;
        render();
        if (typeof window.__dpUpdateHint === 'function') window.__dpUpdateHint();
        if (typeof window.checkAvailability === 'function') window.checkAvailability();
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { const d=fromISO(currentDate); d.setDate(d.getDate()-1); setDate(toISO(d)); });
    if (nextBtn) nextBtn.addEventListener('click', () => { const d=fromISO(currentDate); d.setDate(d.getDate()+1); setDate(toISO(d)); });
    // синхронизация: любое изменение даты в форме (календарь ИЛИ стрелки через patch) обновляет график
    if (dateInput) dateInput.addEventListener('change', () => setDate(dateInput.value));
    [timeSel, hoursSel].forEach(el => el && el.addEventListener('change', render));
    db.ref('bookings').on('value', s => { cache = s.val() || {}; render(); });

    function occ() {
        const o = {}; SCHEDULE_TABLES.forEach(t => o[t.num] = new Array(SLOTS).fill(null));
        Object.values(cache).forEach(b => {
            if (!b || b.date !== currentDate || !isBlocking(b) || !o[b.table]) return;
            const s = toMin(b.time), e = s + (Number(b.hours)||1)*60;
            for (let i=0;i<SLOTS;i++){ const a=OPEN+i*STEP; if (s<a+STEP && e>a) o[b.table][i]=b; }
        });
        return o;
    }
    function pastSlots() {
        const t = toISO(new Date());
        if (currentDate < t) return SLOTS;
        if (currentDate > t) return 0;
        const n = new Date(); let m = n.getHours()*60+n.getMinutes(); if (n.getHours()<6) m+=1440;
        return Math.max(0, Math.min(SLOTS, Math.ceil((m-OPEN)/STEP)));
    }
    function chip(html, cls){ if(chipEl){ chipEl.className='sch-chip'+(cls?' '+cls:''); chipEl.innerHTML=html; } }

    function pick(tableNum, slotIdx) {
        const o = occ(), dur = Number(hoursSel && hoursSel.value) || 2;
        const span = Math.max(1, Math.round(dur*60/STEP)), ps = pastSlots();
        for (let i=0;i<span;i++){
            const si = slotIdx+i;
            if (si>=SLOTS){ chip('Бронь должна заканчиваться до 03:00','bad'); return; }
            if (o[tableNum][si]){ chip('Стол занят в это время','bad'); return; }
            if (si<ps){ chip('Это время уже прошло','bad'); return; }
        }
        const start = OPEN+slotIdx*STEP, tVal = fmtT(start);
        if (dateInput) dateInput.value = currentDate;
        const tw = SCHEDULE_TABLES.find(t=>t.num===tableNum);
        if (tw && typeof window.selectTariff === 'function') {
            const el = [...document.querySelectorAll('.tariff-option')].find(e => (e.getAttribute('onclick')||'').includes(`'${tw.tariff}'`));
            const tm = window.__tariffMap && window.__tariffMap[tw.tariff];
            const price = tm && tm.price != null ? Number(tm.price) : (tw.tariff==='premium'?650:550);
            if (el) window.selectTariff(el, tw.tariff, price);
        }
        if (timeSel) {
            if (![...timeSel.options].some(o2=>o2.value===tVal)) { const op=document.createElement('option'); op.value=tVal; op.textContent=tVal; timeSel.appendChild(op); }
            timeSel.value = tVal;
        }
        const st = document.getElementById('selectedTable'); if (st) st.value = tableNum;
        document.querySelectorAll('.table-option').forEach(el => {
            const n = el.querySelector('.table-number');
            el.classList.toggle('selected', n && Number(n.textContent)===tableNum && !el.classList.contains('disabled'));
        });
        if (typeof window.checkAvailability==='function') window.checkAvailability();
        chip(`<b>№${tableNum} · ${tw?tw.name:''}</b> · ${tVal}–${fmtT(start+dur*60)}`, 'ok');
        render();
    }

    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const range = CLOSE-OPEN, pct = m => ((m-OPEN)/range*100).toFixed(3);
        const day = Object.values(cache)
            .filter(b => b && b.date===currentDate && isBlocking(b) && SCHEDULE_TABLES.some(t=>t.num===Number(b.table)))
            .map(b => ({ table:Number(b.table), start:Math.max(OPEN,toMin(b.time)), end:Math.min(CLOSE,toMin(b.time)+(Number(b.hours)||1)*60) }))
            .filter(x=>x.end>x.start).sort((a,b)=>a.table-b.table||a.start-b.start);
        const merged=[]; day.forEach(x=>{ const l=merged[merged.length-1]; if(l&&l.table===x.table&&x.start<=l.end) l.end=Math.max(l.end,x.end); else merged.push({...x}); });

        let sel=null;
        const stEl=document.getElementById('selectedTable');
        if (stEl&&stEl.value&&dateInput&&dateInput.value===currentDate&&timeSel&&timeSel.value){
            const s=toMin(timeSel.value), d=Number(hoursSel&&hoursSel.value)||2;
            sel={table:Number(stEl.value),start:s,end:s+d*60};
        }

        let html='<div class="bg-grid"><div class="bg-corner">стол ↓</div><div class="bg-ruler">';
        for(let m=OPEN;m<=CLOSE;m+=60) html+=`<span class="bg-tick${m>=1440?' nd':''}" style="left:${pct(m)}%">${fmtH(m)}</span>`;
        html+='</div>';
        SCHEDULE_TABLES.forEach(tw=>{
            html+=`<div class="bg-table"><span class="bg-tinfo"><span class="bg-num">№${tw.num}</span><span class="bg-name">${tw.name}</span></span></div><div class="bg-track" data-table="${tw.num}">`;
            merged.filter(x=>x.table===tw.num).forEach(x=>{
                html+=`<span class="bg-block" style="left:${pct(x.start)}%;width:${((x.end-x.start)/range*100).toFixed(3)}%" title="Занято ${fmtT(x.start)}–${fmtT(x.end)}">${fmtT(x.start)}–${fmtT(x.end)}</span>`;
            });
            if(sel&&sel.table===tw.num){ const s=Math.max(OPEN,sel.start),e=Math.min(CLOSE,sel.end); if(e>s) html+=`<span class="bg-block chosen" style="left:${pct(s)}%;width:${((e-s)/range*100).toFixed(3)}%" title="Ваша заявка ${fmtT(s)}–${fmtT(e)}">${fmtT(s)}–${fmtT(e)}</span>`; }
            html+='</div>';
        });
        html+='</div>';
        wrap.innerHTML=html;

        wrap.querySelectorAll('.bg-block').forEach(el=>{
            if(el.scrollWidth<=el.clientWidth)return;
            const m=(el.getAttribute('title')||'').match(/(\d{2}:\d{2})–/);
            el.textContent=m?m[1]:'';
            if(el.scrollWidth>el.clientWidth)el.textContent='';
        });
        wrap.querySelectorAll('.bg-track').forEach(tr=>{
            tr.addEventListener('click',e=>{
                if(e.target.closest('.bg-block'))return;
                const r=tr.getBoundingClientRect();
                let m=OPEN+((e.clientX-r.left)/r.width)*range;
                m=Math.round(m/STEP)*STEP; m=Math.max(OPEN,Math.min(m,CLOSE-STEP));
                pick(Number(tr.dataset.table),Math.round((m-OPEN)/STEP));
            });
        });
    }

    if (legendEl) legendEl.innerHTML='<span><i class="sw sw-free"></i>свободно</span><span><i class="sw sw-busy"></i>занято</span><span><i class="sw sw-chosen"></i>ваш выбор</span>';
    chip('Кликните по свободному месту на графике — стол и время подставятся в форму');
    render();
})();