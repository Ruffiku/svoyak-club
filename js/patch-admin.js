// ===== ПАТЧ АДМИНКИ v2 03.12.2026 =====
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
const TABLES = window.SVOYAK_TABLES || SCHEDULE_TABLES;

/* ===== Маска телефона ===== */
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

/* ===== Раздел «Бронирования» ===== */
window.renderBookings = function (container) {
    const h2 = document.createElement('h2'); h2.textContent = 'Бронирования столов'; container.appendChild(h2);

    const startDate = window.__admSchDate || toISO(new Date());
    const mx = new Date(); mx.setDate(mx.getDate() + 30);

    // График — та же структура, что на сайте
    const scheduleCard = document.createElement('div'); scheduleCard.className = 'edit-form';
    scheduleCard.innerHTML = `
        <h3>📅 Интерактивный график бронирований</h3>
        <div class="admin-sch-host">
            <div class="schedule-header">
                <button type="button" class="sch-arrow" id="adminSchPrev" aria-label="Предыдущий день">‹</button>
                <div class="sch-date" id="adminSchDate">—</div>
                <button type="button" class="sch-arrow" id="adminSchNext" aria-label="Следующий день">›</button>
            </div>
            <div class="sch-legend" id="adminSchLegend"></div>
            <div class="schedule-wrap" id="adminScheduleWrap"></div>
            <div class="sch-chip" id="adminSchChip"></div>
        </div>`;
    container.appendChild(scheduleCard);

    // Форма ручного создания
    const formCard = document.createElement('div'); formCard.className = 'edit-form';
    formCard.innerHTML = `<h3>➕ Создать бронь вручную</h3>
<div class="form-row">
<div class="form-group"><label>Телефон</label><input type="tel" id="nb-phone" placeholder="+7(___)___-__-__" oninput="formatAdminPhone(this)"></div>
<div class="form-group"><label>Дата</label>
<div class="admin-date-row">
<button type="button" class="sch-arrow" id="nbDatePrev">‹</button>
<input type="date" id="nb-date" value="${startDate}" min="${toISO(new Date())}" max="${toISO(mx)}">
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

    const dEl = formCard.querySelector('#nb-date'), hint = formCard.querySelector('#nbDateHint');
    const updHint = () => {
        if (!dEl.value) { hint.textContent = ''; return; }
        const d = fromISO(dEl.value);
        const today = toISO(new Date());
        const tom = new Date(); tom.setDate(tom.getDate() + 1);
        const label = dEl.value === today ? 'сегодня' : dEl.value === toISO(tom) ? 'завтра' : WD[d.getDay()].toLowerCase();
        hint.textContent = `${label}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
    };
    updHint();

    // ТОТ ЖЕ график, что на сайте (единое ядро)
    if (window.__admSchedule) { window.__admSchedule.destroy(); window.__admSchedule = null; }
    window.__admSchedule = window.createSvoyakSchedule({
        mode: 'admin',
        initialDate: startDate,
        onDateChange: iso => { window.__admSchDate = iso; updHint(); },
        ids: {
            wrap: 'adminScheduleWrap', date: 'nb-date', time: 'nb-time', hours: 'nb-hours',
            label: 'adminSchDate', prev: 'adminSchPrev', next: 'adminSchNext',
            legend: 'adminSchLegend', chip: 'adminSchChip',
            manualTime: 'nb-time-manual', tableSel: 'nb-table'
        }
    });
    formCard.querySelector('#nbDatePrev').onclick = () => { const d = fromISO(dEl.value || startDate); d.setDate(d.getDate() - 1); if (window.__admSchedule) window.__admSchedule.setDate(toISO(d)); };
    formCard.querySelector('#nbDateNext').onclick = () => { const d = fromISO(dEl.value || startDate); d.setDate(d.getDate() + 1); if (window.__admSchedule) window.__admSchedule.setDate(toISO(d)); };

    // Список броней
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
        const [y, mo, da] = String(b.date || '').split('-');
        const dateStr = b.date ? `${da}.${mo}.${y}` : '—';
        const dur = Number(b.hours) || 1;
        const durText = dur % 1 === 0 ? `${dur} ч` : `${Math.floor(dur)} ч ${Math.round(dur % 1 * 60)} мин`;
        const tw = TABLES.find(t => t.num == b.table);
        let endStr = '';
        if (b.time) { const e = toMin(b.time) + dur * 60; endStr = `–${fmtT(e)}`; }
        const createdStr = b.createdAt ? new Date(b.createdAt).toLocaleString('ru-RU', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '';
        const card = document.createElement('div'); card.className = 'order-card';
        card.innerHTML = `<div class="order-header"><div><div class="order-id">${Security.esc(b.id)}</div><div class="order-date">${dateStr}${createdStr ? ` • 📥 заявка поступила: ${createdStr}` : ''}</div></div><div class="order-status ${statusClass}">${statusText}</div></div>
<div class="order-customer"><div>📞 <a href="tel:${Security.esc(b.phone||'')}">${Security.esc(b.phone||'—')}</a></div><div>🕐 Время: <strong>${Security.esc(b.time||'')}${endStr}</strong> (${durText})</div><div>🎱 Стол: <strong>№${b.table}${tw ? ' — ' + tw.name : ''}</strong></div>${b.comment ? `<div>💬 ${Security.esc(b.comment)}</div>` : ''}</div>
${b.status==='pending' ? `<div class="order-actions"><button class="btn-accept" onclick="updateBookingStatus('${b.id}','confirmed')">✅ Подтвердить</button><button class="btn-reject" onclick="updateBookingStatus('${b.id}','rejected')">❌ Отклонить</button></div>` : ''}
<div class="order-actions"><button class="btn-delete" onclick="deleteBooking('${b.id}')">🗑️ Удалить</button></div>`;
        container.appendChild(card);
    });
};

/* ===== Создание брони админом (транзакция, без двойных броней) ===== */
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
            if (s < be && e > bs) return;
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