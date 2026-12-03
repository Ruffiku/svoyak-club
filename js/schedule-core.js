// ===== ЕДИНОЕ ЯДРО ГРАФИКА БРОНЕЙ (сайт + админка) =====
// Один рендерер на обе страницы: одинаковая разметка, стили, легенда, поведение.

window.SVOYAK_TABLES = [
    { num: 1, name: 'Русский',      tariff: 'standard' },
    { num: 2, name: 'Русский',      tariff: 'standard' },
    { num: 3, name: 'Русский',      tariff: 'standard' },
    { num: 4, name: 'VIP',          tariff: 'premium'  },
    { num: 5, name: 'Американский', tariff: 'pool'     },
    { num: 6, name: 'Американский', tariff: 'pool'     }
];

window.createSvoyakSchedule = function (cfg) {
    const $ = id => document.getElementById(id);
    const wrap = $(cfg.ids.wrap);
    if (!wrap || typeof db === 'undefined') return null;

    const dateInput  = $(cfg.ids.date);
    const timeSel    = $(cfg.ids.time);
    const hoursSel   = $(cfg.ids.hours);
    const labelEl    = $(cfg.ids.label);
    const prevBtn    = $(cfg.ids.prev);
    const nextBtn    = $(cfg.ids.next);
    const legendEl   = $(cfg.ids.legend);
    const chipEl     = $(cfg.ids.chip);
    const manualTime = cfg.ids.manualTime ? $(cfg.ids.manualTime) : null;
    const tableSel   = cfg.ids.tableSel   ? $(cfg.ids.tableSel)   : null;
    const isAdmin    = cfg.mode === 'admin';

    const host = wrap.parentElement;
    if (host) host.classList.add('svoyak-sch');

    const TABLES = window.SVOYAK_TABLES;
    const OPEN = 14 * 60, CLOSE = 27 * 60, STEP = 30; // 14:00 → 03:00
    const SLOTS = (CLOSE - OPEN) / STEP;
    const WD = ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];

    const toISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const fromISO = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
    const fmtH = m => String(Math.floor(m/60)%24).padStart(2,'0');
    const fmtT = m => `${fmtH(m)}:${String(m%60).padStart(2,'0')}`;
    const toMin = t => { const [h,m] = String(t).split(':').map(Number); let x=h*60+m; if (x<6*60) x+=1440; return x; };
    const fmtDateRu = iso => { const d=fromISO(iso); return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()} — ${WD[d.getDay()]}`; };
    const isBlocking = b => !b.status || !['rejected','cancelled','archived','completed'].includes(b.status);

    let currentDate = cfg.initialDate || (dateInput && dateInput.value) || toISO(new Date());
    let cache = {};

    function bounds() { const mx = new Date(); mx.setDate(mx.getDate()+30); return [toISO(new Date()), toISO(mx)]; }

    function setDate(iso) {
        const [mn, mx] = bounds();
        if (!iso || iso < mn || iso > mx) { render(); return; }
        currentDate = iso;
        if (dateInput && dateInput.value !== iso) dateInput.value = iso;
        if (typeof cfg.onDateChange === 'function') cfg.onDateChange(currentDate);
        render();
        if (!isAdmin) {
            if (typeof window.__dpUpdateHint === 'function') window.__dpUpdateHint();
            if (typeof window.checkAvailability === 'function') window.checkAvailability();
        }
    }

    const onPrev = () => { const d = fromISO(currentDate); d.setDate(d.getDate()-1); setDate(toISO(d)); };
    const onNext = () => { const d = fromISO(currentDate); d.setDate(d.getDate()+1); setDate(toISO(d)); };
    const onDate = () => setDate(dateInput.value);
    const onForm = () => render();
    const onSnap = s => { cache = s.val() || {}; render(); };

    if (prevBtn) prevBtn.addEventListener('click', onPrev);
    if (nextBtn) nextBtn.addEventListener('click', onNext);
    if (dateInput) dateInput.addEventListener('change', onDate);
    [timeSel, hoursSel, manualTime, tableSel].forEach(el => el && el.addEventListener('change', onForm));
    db.ref('bookings').on('value', onSnap);

    function occ() {
        const o = {}; TABLES.forEach(t => o[t.num] = new Array(SLOTS).fill(null));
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

    function currentSelection() {
        let table, time, dur = Number(hoursSel && hoursSel.value) || 2, date = dateInput ? dateInput.value : '';
        if (isAdmin) {
            table = tableSel ? Number(tableSel.value) : 0;
            time = (timeSel && timeSel.value) || (manualTime ? manualTime.value : '');
        } else {
            const st = $('selectedTable');
            table = st ? Number(st.value) : 0;
            time = timeSel ? timeSel.value : '';
        }
        if (!table || !time || date !== currentDate) return null;
        const s = toMin(time);
        return { table, start: s, end: s + dur * 60 };
    }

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
        const tw = TABLES.find(t=>t.num===tableNum);

        if (isAdmin) {
            if (timeSel) {
                if (![...timeSel.options].some(o2=>o2.value===tVal)) { const op=document.createElement('option'); op.value=tVal; op.textContent=tVal; timeSel.appendChild(op); }
                timeSel.value = tVal;
            } else if (manualTime) manualTime.value = tVal;
            if (manualTime && timeSel && timeSel.value === tVal) manualTime.value = '';
            if (tableSel) tableSel.value = tableNum;
        } else {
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
            const st = $('selectedTable'); if (st) st.value = tableNum;
            document.querySelectorAll('.table-option').forEach(el => {
                const n = el.querySelector('.table-number');
                el.classList.toggle('selected', n && Number(n.textContent)===tableNum && !el.classList.contains('disabled'));
            });
            if (typeof window.checkAvailability==='function') window.checkAvailability();
        }
        chip(`<b>№${tableNum} · ${tw?tw.name:''}</b> · ${tVal}–${fmtT(start+dur*60)}`, 'ok');
        render();
    }

    /* Тултип с полной инфой — только в админке (визуал графика не меняет) */
    let tip = null;
    if (isAdmin) {
        tip = $('schTip');
        if (!tip) { tip = document.createElement('div'); tip.id = 'schTip'; document.body.appendChild(tip); }
    }
    function moveTip(x, y) {
        const r = tip.getBoundingClientRect();
        let L = x + 14, T = y + 14;
        if (L + r.width > innerWidth - 8) L = x - r.width - 14;
        if (T + r.height > innerHeight - 8) T = y - r.height - 14;
        tip.style.left = Math.max(8, L) + 'px'; tip.style.top = Math.max(8, T) + 'px';
    }
    function showTip(html, x, y) { tip.innerHTML = html; tip.style.display = 'block'; moveTip(x, y); }
    function hideTip() { if (tip) tip.style.display = 'none'; }

    function render() {
        if (labelEl) labelEl.textContent = fmtDateRu(currentDate);
        const range = CLOSE-OPEN, pct = m => ((m-OPEN)/range*100).toFixed(3);
        const day = Object.values(cache)
            .filter(b => b && b.date===currentDate && isBlocking(b) && TABLES.some(t=>t.num===Number(b.table)))
            .map(b => ({ table:Number(b.table), start:Math.max(OPEN,toMin(b.time)), end:Math.min(CLOSE,toMin(b.time)+(Number(b.hours)||1)*60), b }))
            .filter(x=>x.end>x.start).sort((a,b)=>a.table-b.table||a.start-b.start);
        const merged=[]; day.forEach(x=>{
            const l=merged[merged.length-1];
            if(l&&l.table===x.table&&x.start<=l.end){ l.end=Math.max(l.end,x.end); l.list.push(x.b); }
            else merged.push({ table:x.table, start:x.start, end:x.end, list:[x.b] });
        });
        const sel = currentSelection();

        let bi = 0; const blocks = [];
        let html='<div class="bg-grid"><div class="bg-corner">стол ↓</div><div class="bg-ruler">';
        for(let m=OPEN;m<=CLOSE;m+=60) html+=`<span class="bg-tick${m>=1440?' nd':''}" style="left:${pct(m)}%">${fmtH(m)}</span>`;
        html+='</div>';
        TABLES.forEach(tw=>{
            html+=`<div class="bg-table"><span class="bg-tinfo"><span class="bg-num">№${tw.num}</span><span class="bg-name">${tw.name}</span></span></div><div class="bg-track" data-table="${tw.num}">`;
            merged.filter(x=>x.table===tw.num).forEach(x=>{
                blocks.push(x);
                html+=`<span class="bg-block" data-bi="${bi++}" style="left:${pct(x.start)}%;width:${((x.end-x.start)/range*100).toFixed(3)}%" title="Занято ${fmtT(x.start)}–${fmtT(x.end)}">${fmtT(x.start)}–${fmtT(x.end)}</span>`;
            });
            if(sel&&sel.table===tw.num){ const s=Math.max(OPEN,sel.start),e=Math.min(CLOSE,sel.end); if(e>s) html+=`<span class="bg-block chosen" style="left:${pct(s)}%;width:${((e-s)/range*100).toFixed(3)}%" title="Ваша заявка ${fmtT(s)}–${fmtT(e)}">${fmtT(s)}–${fmtT(e)}</span>`; }
            html+='</div>';
        });
        html+='</div>';
        wrap.innerHTML=html;

        wrap.querySelectorAll('.bg-block').forEach(el=>{
            if(el.scrollWidth<=el.clientWidth) return;
            const m=(el.getAttribute('title')||'').match(/(\d{2}:\d{2})–/);
            el.textContent=m?m[1]:'';
            if(el.scrollWidth>el.clientWidth)el.textContent='';
        });

        if (isAdmin) {
            wrap.querySelectorAll('.bg-block[data-bi]').forEach(el=>{
                const x = blocks[+el.dataset.bi];
                if (!x || el.classList.contains('chosen')) return;
                const info = x.list.map(b=>{
                    const s=toMin(b.time), e=s+(Number(b.hours)||1)*60;
                    const st={pending:'⏳ ожидает',confirmed:'✅ подтверждена',rejected:'❌ отклонена'}[b.status]||b.status||'—';
                    const cr=b.createdAt?new Date(b.createdAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
                    return `<b>${Security.esc(b.id||'')}</b> · ${st}\n📞 ${Security.esc(b.phone||'—')}\n🕐 ${fmtT(s)}–${fmtT(e)} (${b.hours} ч)\n🎱 Стол №${b.table}\n📥 Создано: ${cr}${b.byAdmin?' (админ)':''}${b.comment?'\n💬 '+Security.esc(b.comment):''}`;
                }).join('\n──────────\n');
                el.addEventListener('mouseenter', e=>showTip(info,e.clientX,e.clientY));
                el.addEventListener('mousemove', e=>moveTip(e.clientX,e.clientY));
                el.addEventListener('mouseleave', hideTip);
                el.addEventListener('click', e=>{ showTip(info,e.clientX,e.clientY); setTimeout(hideTip,3500); });
            });
        }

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

    function destroy() {
        db.ref('bookings').off('value', onSnap);
        if (prevBtn) prevBtn.removeEventListener('click', onPrev);
        if (nextBtn) nextBtn.removeEventListener('click', onNext);
        if (dateInput) dateInput.removeEventListener('change', onDate);
        [timeSel, hoursSel, manualTime, tableSel].forEach(el => el && el.removeEventListener('change', onForm));
        hideTip();
    }

    return { setDate, render, destroy, getDate: () => currentDate };
};