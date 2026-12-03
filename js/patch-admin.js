// ===== ПАТЧ АДМИНКИ 03.12.2026 =====
(function () {
'use strict';
const $ = id => document.getElementById(id);
const OPEN = 14 * 60, CLOSE = 27 * 60;
const WD = ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const toISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromISO = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const toMin = t => { const [h,m] = String(t).split(':').map(Number); let x=h*60+m; if (x<6*60) x+=1440; return x; };
const fmtH = m => String(Math.floor(m/60)%24).padStart(2,'0');
const fmtT = m => `${fmtH(m)}:${String(m%60).padStart(2,'0')}`;
const fmtDateRu = iso => { const d=fromISO(iso); return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()} — ${WD[d.getDay()]}`; };
const isBlocking = b => !b.status || !['rejected','cancelled','archived','completed'].includes(b.status);
const TABLES = SCHEDULE_TABLES; // из admin.js

/* ===== Маска телефона (стирается всё) ===== */
window.formatAdminPhone = function (input) {
    const prevDigits = input.dataset.digits || '';
    const prevLen = parseInt(input.dataset.len || '0', 10);
    let digits = input.value.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (digits && !digits.startsWith('7')) digits = '7' + digits;
    if (input.value.length < prevLen && digits.length === prevDigits.length && digits.length > 0) digits = digits.slice(0, -1);
    if (digits.length > 11) digits = digits.slice(0, 11);
    let out = '';
    if (digits.length) {
        const r = digits.slice(1);
        out = '+7';
        if (r.length) out += '(' + r.slice(0, 3);
        if (r.length >= 3) out += ')' + r.slice(3, 6);
        if (r.length >= 6) out += '-' + r.slice(6, 8);
        if (r.length >= 8) out += '-' + r.slice(8, 10);
    }
    input.value = out;
    input.dataset.digits = digits; input.dataset.len = String(out.length);
    try { input.setSelectionRange(out.length, out.length); } catch (e) {}
};

/* ===== Тултип с полной информацией о брони ===== */
const tip = document.createElement('div'); tip.id = 'schTip'; document.body.appendChild(tip);
function moveTip(x, y) {
    const r = tip.getBoundingClientRect();
    let L = x + 14, T = y + 14;
    if (L + r.width > innerWidth - 8) L = x - r.width - 14;
    if (T + r.height > innerHeight - 8) T = y - r.height - 14;
    tip.style.left = Math.max(8, L) + 'px'; tip.style.top = Math.max(8, T) + 'px';
}
function showTip(html, x, y) { tip.innerHTML = html; tip.style.display = 'block'; moveTip(x, y); }
function hideTip() { tip.style.display = 'none'; }

/* ===== Раздел «Бронирования»: график + форма + список ===== */
window.renderBookings = function (container) {
    const h2 = document.createElement('h2'); h2.textContent = 'Бронирования столов'; container.appendChild(h2);

    const scheduleCard = document.createElement('div'); scheduleCard.className = 'edit-form';
    scheduleCard.innerHTML = `
        <h3>📅 Интерактивный график (клик по свободному месту — заполнит форму)</h3>
        <div class="schedule-header">
            <button type="button" class="sch-arrow" id="adminSchPrev">‹</button>
            <div class="sch-date" id="adminSchDate">—</div>
            <button type="button" class="sch-arrow" id="adminSchNext">›</button>
        </div>
        <div class="sch-legend" id="adminSchLegend"></div>
        <div class="schedule-wrap" id="adminScheduleWrap"></div>
        <div class="sch-chip" id="adminSchChip"></div>`;
    container.appendChild(scheduleCard);

    const today = toISO(new Date());
    const mx = new Date(); mx.setDate(mx.getDate() + 30);
    const formCard = document.createElement('div'); formCard.className = 'edit-form';
    formCard.innerHTML = `<h3>➕ Создать бронь вручную</h3>
<div class="form-row">
<div class="form-group"><label>Телефон</label><input type="tel" id="nb-phone" placeholder="+7(___)___-__-__" oninput="formatAdminPhone(this)"></div>
<div class="form-group"><label>Дата</label>
<div class="admin-date-row">
<button type="button" class="sch-arrow" id="nbDatePrev">‹</button>
<input type="date" id="nb-date" value="${today}" min="${today}" max="${toISO(mx)}">
<button type="button" class="sch-arrow" id="nbDateNext">›</button>
</div>
<div class="admin-date-hint" id="nbDateHint"></div></div>
<div class="form-group"><label>Время (список)</label><select id="nb-time"><option value="">Выберите время</option></select>
<label style="margin-top:6px;">или вручную</label><input type="time" id="nb-time-manual"></div>
<div class="form-group"><label>Длительность</label><select id="nb-hours"><option value="0.5">30 минут</option><option value="1">1 час</option><option value="1.5">1 ч 30 мин</option><option value="2" selected>2 часа</option><option value="2.5">2 ч 30 мин</option><option value="3">3 часа</option><option value="4">4 часа</option><option value="5">5 часов</option></select></div>
<div class="form-group"><label>Стол</label><select id="nb-table"><option value="1">1 (Русский)</option><option value="2">2 (Русский)</option><option value="3">3 (Русский)</option><option value="4">4 (VIP)</option><option value="5">5 (Американский)</option><option value="6">6 (Американский)</option></select></div>
<div class="form-group"><label>Комментарий</label><input type="text" id="nb-comment" placeholder="Пожелания..."></div>
</div>
<button class="btn-save" onclick="createBookingAdmin()">💾 Забронировать (сразу подтверждено)</button>`;
    container.appendChild(formCard);

    const timeSel = formCard.querySelector('#nb-time');
    for (let m = OPEN; m <= CLOSE - 30; m += 30) {
        const o = document.createElement('option'); o.value = fmtT(m); o.textContent = fmtT(m); timeSel.appendChild(o);
    }
    // удобная дата: стрелки + подсказка «сегодня/завтра»
    const dEl = formCard.querySelector('#nb-date'), hint = formCard.querySelector('#nbDateHint');
    const updHint = () => {
        if (!dEl.value) { hint.textContent = ''; return; }
        const d = fromISO(dEl.value);
        const tom = new Date(); tom.setDate(tom.getDate() + 1);
        const label = dEl.value === today ? 'сегодня' : dEl.value === toISO(tom) ? 'завтра' : WD[d.getDay()].toLowerCase();
        hint.textContent = `${label}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
    };
    const shift = delta => {
        const d = fromISO(dEl.value || today); d.setDate(d.getDate() + delta);
        const iso = toISO(d);
        if (iso < today || iso > toISO(mx)) return;
        dEl.value = iso; updHint();
        window.__admSchDate = iso; window.initAdminSchedule();
    };
    formCard.querySelector('#nbDatePrev').onclick = () => shift(-1);
    formCard.querySelector('#nbDateNext').onclick = () => shift(1);
    dEl.addEventListener('change', () => { updHint(); if (dEl.value) { window.__admSchDate = dEl.value; window.initAdminSchedule(); } });
    updHint();

    const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Заявки на бронь игрового стола'; container.appendChild(subtitle);
    const clearBtn = document.createElement('button'); clearBtn.className = 'btn-clear-all'; clearBtn.textContent = '🗑️ Очистить все бронирования';
    clearBtn.onclick = () => { if (confirm('Удалить ВСЕ бронирования?')) db.ref('bookings').remove().then(() => showToast('✅ Все бронирования удалены')); };
    container.appendChild(clearBtn);

    const filters = document.createElement('div'); filters.className = 'filters';
    [{id:'all',label:'Все'},{id:'pending',label:'⏳ Ожидают'},{id:'confirmed',label:'✅ Подтверждённые'},{id:'rejected',label:'❌ Отклонённые'}].forEach(f => {
        const btn = document.createElement('button'); btn.className = 'filter-btn' + (currentFilter === f.id ? ' active' : ''); btn.textContent = f.label;
        btn.onclick = () => { currentFilter = f.id; renderContent(); };
        filters.appendChild(btn);
    });
    container.appendChild(filters);

    const bookings = Object.entries(allBookings).map(([key, b]) => ({ ...b, id: b.id || 'BK-' + key }));
    const filtered = currentFilter === 'all' ? bookings : bookings.filter(b => b.status === currentFilter);
    filtered.sort((a, b) => { if (a.status==='pending'&&b.status!=='pending') return -1; if (a.status!=='pending'&&b.status==='pending') return 1; return (b.createdAt||'').localeCompare(a.createdAt||''); });
    if (!filtered.length) { container.innerHTML += `<div class="empty-state"><div>📭</div><p>Бронирований нет</p></div>`; }
    filtered.forEach(b => {
        const statusClass = b.status==='pending'?'status-pending':b.status==='confirmed'?'status-confirmed':'status-rejected';
        const statusText = b.status==='pending'?'⏳ Ожидает':b.status==='confirmed'?'✅ Подтверждено':'❌ Отклонено';
        // ФИКС «03:00»: дату брони показываем БЕЗ времени (new Date('YYYY-MM-DD') давал полночь UTC = 03:00 МСК)
        const [y, mo, da] = String(b.date || '').split('-');
        const dateStr = b.date ? `${da}.${mo}.${y}` : '—';
        const dur = Number(b.hours) || 1;
        const durText = dur % 1 === 0 ? `${dur} ч` : `${Math.floor(dur)} ч ${Math.round(dur % 1 * 60)} мин`;
        const tw = TABLES.find(t => t.num == b.table);
        let endStr = '';
        if (b.time) { const e = toMin(b.time) + dur * 60; endStr = `–${fmtT(e)}`; }
        // реальное время поступления заявки
        const createdStr = b.createdAt ? new Date(b.createdAt).toLocaleString('ru-RU', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '';
        const card = document.createElement('div'); card.className = 'order-card';
        card.innerHTML = `<div class="order-header"><div><div class="order-id">${Security.esc(b.id)}</div><div class="order-date">${dateStr}${createdStr ? ` • 📥 заявка поступила: ${createdStr}` : ''}</div></div><div class="order-status ${statusClass}">${statusText}</div></div>
<div class="order-customer"><div>📞 <a href="tel:${Security.esc(b.phone||'')}">${Security.esc(b.phone||'—')}</a></div><div>🕐 Время: <strong>${Security.esc(b.time||'')}${endStr}</strong> (${durText})</div><div>🎱 Стол: <strong>№${b.table}${tw ? ' — ' + tw.name : ''}</strong></div>${b.comment ? `<div>💬 ${Security.esc(b.comment)}</div>` : ''}</div>
${b.status==='pending' ? `<div class="order-actions"><button class="btn-accept" onclick="updateBookingStatus('${b.id}','confirmed')">✅ Подтвердить</button><button class="btn-reject" onclick="updateBookingStatus('${b.id}','rejected')">❌ Отклонить</button></div>` : ''}
<div class="order-actions"><button class="btn-delete" onclick="deleteBooking('${b.id}')">🗑️ Удалить</button></div>`;
        container.appendChild(card);
    });
    setTimeout(() => window.initAdminSchedule(), 0);
};

/* ===== График админки ===== */
window.initAdminSchedule = function () {
    const wrap = $('adminScheduleWrap'); if (!wrap) return;
    const dateEl = $('adminSchDate'), chip = $('adminSchChip'), legend = $('adminSchLegend');
    if (!window.__admSchDate) window.__admSchDate = toISO(new Date());
    let cur = window.__admSchDate;
    const setD = iso => {
        const t = toISO(new Date()); const mx = new Date(); mx.setDate(mx.getDate() + 30);
        if (iso < t || iso > toISO(mx)) return;
        cur = window.__admSchDate = iso; render();
        const d = $('nb-date'); if (d) { d.value = iso; d.dispatchEvent(new Event('change')); }
    };
    const p = $('adminSchPrev'), n = $('adminSchNext');
    if (p) p.onclick = () => { const d = fromISO(cur); d.setDate(d.getDate() - 1); setD(toISO(d)); };
    if (n) n.onclick = () => { const d = fromISO(cur); d.setDate(d.getDate() + 1); setD(toISO(d)); };
    if (legend) legend.innerHTML = '<span><i class="sw sw-free"></i>свободно</span><span><i class="sw sw-busy"></i>занято (наведите — вся информация)</span>';

    function render() {
        if (dateEl) dateEl.textContent = fmtDateRu(cur);
        const range = CLOSE - OPEN, pct = m => ((m - OPEN) / range * 100).toFixed(3);
        const day = Object.values(allBookings || {})
            .filter(b => b && b.date === cur && isBlocking(b) && TABLES.some(t => t.num === Number(b.table)))
            .map(b => ({ table: Number(b.table), start: Math.max(OPEN, toMin(b.time)), end: Math.min(CLOSE, toMin(b.time) + (Number(b.hours) || 1) * 60), b }))
            .filter(x => x.end > x.start).sort((a, b) => a.table - b.table || a.start - b.start);
        const merged = []; day.forEach(x => {
            const l = merged[merged.length - 1];
            if (l && l.table === x.table && x.start <= l.end) { l.end = Math.max(l.end, x.end); l.list.push(x.b); }
            else merged.push({ table: x.table, start: x.start, end: x.end, list: [x.b] });
        });
        let bi = 0; const blocks = [];
        let html = '<div class="bg-grid"><div class="bg-corner">стол ↓</div><div class="bg-ruler">';
        for (let m = OPEN; m <= CLOSE; m += 60) html += `<span class="bg-tick${m >= 1440 ? ' nd' : ''}" style="left:${pct(m)}%">${fmtH(m)}</span>`;
        html += '</div>';
        TABLES.forEach(tw => {
            html += `<div class="bg-table"><span class="bg-tinfo"><span class="bg-num">№${tw.num}</span><span class="bg-name">${tw.name}</span></span></div><div class="bg-track" data-table="${tw.num}">`;
            merged.filter(x => x.table === tw.num).forEach(x => {
                blocks.push(x);
                html += `<span class="bg-block" data-bi="${bi++}" style="left:${pct(x.start)}%;width:${((x.end - x.start) / range * 100).toFixed(3)}%">${fmtT(x.start)}–${fmtT(x.end)}</span>`;
            });
            html += '</div>';
        });
        html += '</div>';
        wrap.innerHTML = html;

        wrap.querySelectorAll('.bg-block').forEach(el => {
            const x = blocks[+el.dataset.bi];
            const info = x.list.map(b => {
                const s = toMin(b.time), e = s + (Number(b.hours) || 1) * 60;
                const st = { pending: '⏳ ожидает', confirmed: '✅ подтверждена', rejected: '❌ отклонена' }[b.status] || b.status || '—';
                const cr = b.createdAt ? new Date(b.createdAt).toLocaleString('ru-RU', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '—';
                return `<b>${Security.esc(b.id || '')}</b> · ${st}\n📞 ${Security.esc(b.phone || '—')}\n🕐 ${fmtT(s)}–${fmtT(e)} (${b.hours} ч)\n🎱 Стол №${b.table}\n📥 Создано: ${cr}${b.byAdmin ? ' (админ)' : ''}${b.comment ? '\n💬 ' + Security.esc(b.comment) : ''}`;
            }).join('\n──────────\n');
            el.addEventListener('mouseenter', e => showTip(info, e.clientX, e.clientY));
            el.addEventListener('mousemove', e => moveTip(e.clientX, e.clientY));
            el.addEventListener('mouseleave', hideTip);
            el.addEventListener('click', e => { showTip(info, e.clientX, e.clientY); setTimeout(hideTip, 3500); });
            if (el.scrollWidth > el.clientWidth) { el.textContent = fmtT(x.start); if (el.scrollWidth > el.clientWidth) el.textContent = ''; }
        });

        wrap.querySelectorAll('.bg-track').forEach(tr => {
            tr.addEventListener('click', e => {
                if (e.target.closest('.bg-block')) return;
                const r = tr.getBoundingClientRect();
                let m = OPEN + ((e.clientX - r.left) / r.width) * range;
                m = Math.round(m / 30) * 30; m = Math.max(OPEN, Math.min(m, CLOSE - 30));
                const num = +tr.dataset.table, v = fmtT(m);
                const d = $('nb-date'); if (d) { d.value = cur; d.dispatchEvent(new Event('change')); }
                const ts = $('nb-time'), tm = $('nb-time-manual'), tb = $('nb-table');
                if (ts) ts.value = [...ts.options].some(o => o.value === v) ? v : '';
                if (tm && (!ts || ts.value !== v)) tm.value = v;
                if (tb) tb.value = num;
                if (chip) { const tw = TABLES.find(t => t.num === num); chip.className = 'sch-chip ok'; chip.innerHTML = `<b>№${num} · ${tw ? tw.name : ''}</b> · ${v} — заполните телефон и нажмите «Забронировать»`; }
            });
        });
    }
    render();
};

/* ===== Создание брони админом: с проверкой занятости (транзакция) ===== */
window.createBookingAdmin = function () {
    const g = id => ($(id) ? $(id).value.trim() : '');
    const date = g('nb-date'); if (!date) { showToast('⚠️ Укажите дату'); return; }
    const time = g('nb-time') || g('nb-time-manual'); if (!time) { showToast('⚠️ Укажите время'); return; }
    const hours = parseFloat(g('nb-hours')) || 2;
    const s = toMin(time), e = s + hours * 60;
    if (s < OPEN) { showToast('⚠️ Клуб работает с 14:00 до 03:00'); return; }
    if (e > CLOSE) { showToast('⚠️ Бронь должна заканчиваться до 03:00'); return; }
    const table = parseInt(g('nb-table')) || 1;
    const id = 'BK-' + Date.now().toString(36).toUpperCase();
    const rec = { id, status: 'confirmed', phone: g('nb-phone'), date, time, hours, table, comment: g('nb-comment'), tariff: 'manual', price: 0, createdAt: new Date().toISOString(), byAdmin: true };
    db.ref('bookings').transaction(cur => {
        const all = cur || {};
        for (const b of Object.values(all)) {
            if (!b || b.date !== date || Number(b.table) !== table || !isBlocking(b)) continue;
            const bs = toMin(b.time), be = bs + (Number(b.hours) || 1) * 60;
            if (s < be && e > bs) return; // занято — отмена
        }
        all[id] = rec; return all;
    }).then(r => {
        if (r.committed) {
            showToast('✅ Бронь создана');
            ['nb-phone', 'nb-comment', 'nb-time-manual'].forEach(i => { if ($(i)) { $(i).value = ''; $(i).dataset.digits = ''; $(i).dataset.len = '0'; } });
            if ($('nb-time')) $('nb-time').value = '';
        } else showToast('❌ Стол уже занят на это время');
    }).catch(() => showToast('❌ Ошибка сохранения'));
};
})();