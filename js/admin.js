// ===== ЛОГИКА АДМИН-ПАНЕЛИ СВОЯК =====
let currentSection = 'orders';
let currentFilter = 'all';
let allOrders = {};
let allBookings = {};
let allFeedback = {};

const ADMIN_PASS_HASH_FALLBACK = '1b2affe7d6105a77316671bf5535349c1398b7dc05df0b8577d79a39cff2db17';

async function sha256Hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

if (sessionStorage.getItem('admin_auth') === 'true') showAdmin();

async function checkPassword() {
    const input = document.getElementById('passwordInput').value;
    if (!input) return;
    const btn = document.querySelector('.login-box button');
    btn.disabled = true; btn.textContent = 'Проверка...';
    try {
        let hashFromDb = null;
        try {
            const snap = await db.ref('config/adminPassHash').once('value');
            hashFromDb = snap.val();
        } catch (e) { /* fallback */ }
        const expected = hashFromDb || ADMIN_PASS_HASH_FALLBACK;
        const actual = await sha256Hex(input);
        if (actual === expected) {
            sessionStorage.setItem('admin_auth', 'true');
            showAdmin();
        } else {
            const err = document.getElementById('loginError');
            err.style.display = 'block';
            setTimeout(() => err.style.display = 'none', 3000);
        }
    } finally {
        btn.disabled = false; btn.textContent = 'Войти';
    }
}

document.getElementById('passwordInput').addEventListener('keypress', (e) => { if (e.key === 'Enter') checkPassword(); });

function showAdmin() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'block';
    renderSidebar();
    renderSection('orders');
    listenToData();
}

function logout() { sessionStorage.removeItem('admin_auth'); location.reload(); }

function listenToData() {
    db.ref('orders').on('value', (snapshot) => { allOrders = snapshot.val() || {}; if (currentSection === 'orders') renderContent(); updateBadges(); });
    db.ref('menu').on('value', (snap) => { menuCache = normalizeMenu(snap.val()) || getDefaultMenu(); if (currentSection === 'menu') renderContent(); });
    db.ref('bookings').on('value', (snapshot) => { allBookings = snapshot.val() || {}; if (currentSection === 'bookings') renderContent(); updateBadges(); });
    db.ref('feedback').on('value', (snap) => {
        allFeedback = snap.val() || {};
        window._feedbackNew = Object.values(allFeedback).filter(f => f.status === 'new').length;
        if (currentSection === 'feedback') renderContent();
        updateBadges();
    });
}

function updateBadges() {
    const ordersPending = Object.values(allOrders).filter(o => o.status === 'pending').length;
    const bookingsPending = Object.values(allBookings).filter(b => b.status === 'pending').length;
    document.querySelectorAll('.admin-sidebar button').forEach(btn => {
        const section = btn.dataset.section;
        const badge = btn.querySelector('.badge');
        if (badge) badge.remove();
        let count = 0;
        if (section === 'orders') count = ordersPending;
        if (section === 'bookings') count = bookingsPending;
        if (section === 'feedback') count = window._feedbackNew || 0;
        if (count > 0) { const b = document.createElement('span'); b.className = 'badge'; b.textContent = count; btn.appendChild(b); }
    });
}

function renderSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    sidebar.innerHTML = '<div class="admin-sidebar-title">Разделы</div>';
    const sections = [
        { id: 'orders', label: '📦 Заказы' },
        { id: 'bookings', label: '🎱 Бронирования' },
        { id: 'menu', label: '📋 Меню' },
        { id: 'tariffs', label: '💰 Тарифы' },
        { id: 'feedback', label: '📮 Жалобы' }
    ];
    sections.forEach(s => {
        const btn = document.createElement('button');
        btn.textContent = s.label;
        btn.dataset.section = s.id;
        if (s.id === currentSection) btn.classList.add('active');
        btn.addEventListener('click', () => {
            currentSection = s.id; currentFilter = 'all';
            document.querySelectorAll('.admin-sidebar button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderContent();
        });
        sidebar.appendChild(btn);
    });
}

function renderSection(id) { currentSection = id; currentFilter = 'all'; renderSidebar(); renderContent(); }

function renderContent() {
    const content = document.getElementById('adminContent');
    content.innerHTML = '';
    if (currentSection === 'orders') renderOrders(content);
    else if (currentSection === 'bookings') renderBookings(content);
    else if (currentSection === 'menu') renderMenu(content);
    else if (currentSection === 'tariffs') renderTariffs(content);
    else if (currentSection === 'feedback') renderFeedback(content);
}

function renderOrders(container) {
    const h2 = document.createElement('h2'); h2.textContent = 'Заказы из меню'; container.appendChild(h2);
    const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Заявки на еду и напитки'; container.appendChild(subtitle);
    const clearBtn = document.createElement('button'); clearBtn.className = 'btn-clear-all'; clearBtn.textContent = '🗑️ Очистить все заказы';
    clearBtn.onclick = () => { if (confirm('Удалить ВСЕ заказы?')) { db.ref('orders').remove().then(() => { showToast('✅ Все заказы удалены'); renderContent(); }); } };
    container.appendChild(clearBtn);
    const filters = document.createElement('div'); filters.className = 'filters';
    [{ id: 'all', label: 'Все' }, { id: 'pending', label: '⏳ Ожидают' }, { id: 'accepted', label: '✅ Принятые' }, { id: 'rejected', label: '❌ Отклонённые' }].forEach(f => {
        const btn = document.createElement('button'); btn.className = 'filter-btn' + (currentFilter === f.id ? ' active' : ''); btn.textContent = f.label;
        btn.onclick = () => { currentFilter = f.id; renderContent(); };
        filters.appendChild(btn);
    });
    container.appendChild(filters);
    const orders = Object.entries(allOrders).map(([key, o]) => ({ ...o, id: o.id || 'ORD-' + key }));
    const filtered = currentFilter === 'all' ? orders : orders.filter(o => o.status === currentFilter);
    filtered.sort((a, b) => { if (a.status === 'pending' && b.status !== 'pending') return -1; if (a.status !== 'pending' && b.status === 'pending') return 1; return new Date(b.date) - new Date(a.date); });
    if (filtered.length === 0) { container.innerHTML += `<div class="empty-state"><div>📭</div><p>Заказов ${currentFilter === 'all' ? 'пока нет' : 'в этой категории нет'}</p></div>`; return; }
    filtered.forEach(order => {
        const statusClass = order.status === 'pending' ? 'status-pending' : order.status === 'accepted' ? 'status-accepted' : 'status-rejected';
        const statusText = order.status === 'pending' ? '⏳ Ожидает' : order.status === 'accepted' ? '✅ Принят' : '❌ Отклонён';
        const date = new Date(order.date);
        const dateStr = date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        const itemsHtml = order.items.map(item => `<div class="order-item-row"><span>${item.name}</span><span>${item.qty} × ${item.price} ₽</span><span>${item.qty * item.price} ₽</span></div>`).join('');
        const card = document.createElement('div'); card.className = 'order-card';
        card.innerHTML = `<div class="order-header"><div><div class="order-id">${order.id}</div><div class="order-date">${dateStr}</div></div><div class="order-status ${statusClass}">${statusText}</div></div><div class="order-customer"><div><strong>👤 ${order.customer.name}</strong></div><div>📞 <a href="tel:${order.customer.phone}">${order.customer.phone}</a></div>${order.customer.table ? `<div>🎱 Стол: ${order.customer.table}</div>` : ''}${order.customer.comment ? `<div>💬 ${order.customer.comment}</div>` : ''}</div><div class="order-items">${itemsHtml}</div><div class="order-total"><span>Итого:</span><span>${order.total.toLocaleString('ru-RU')} ₽</span></div>${order.status === 'pending' ? `<div class="order-actions"><button class="btn-accept" onclick="updateOrderStatus('${order.id}', 'accepted')">✅ Принять</button><button class="btn-reject" onclick="updateOrderStatus('${order.id}', 'rejected')">❌ Отклонить</button></div>` : ''}<div class="order-actions"><button class="btn-delete" onclick="deleteOrder('${order.id}')">🗑️ Удалить</button></div>`;
        container.appendChild(card);
    });
}

function updateOrderStatus(orderId, status) { db.ref('orders/' + orderId + '/status').set(status).then(() => showToast(status === 'accepted' ? '✅ Заказ принят' : '❌ Заказ отклонён')).catch(() => showToast('❌ Ошибка')); }
function deleteOrder(orderId) { if (confirm('Удалить этот заказ?')) { db.ref('orders/' + orderId).remove().then(() => showToast('🗑️ Заказ удалён')).catch(() => showToast('❌ Ошибка')); } }

function formatAdminPhone(input) {
    let cursorPos = input.selectionStart;
    let oldLen = input.value.length;
    let value = input.value.replace(/\D/g, '');
    if (value.startsWith('8')) value = '7' + value.slice(1);
    if (!value.startsWith('7') && value.length > 0) value = '7' + value;
    let formatted = '';
    if (value.length > 0) {
        formatted = '+7';
        if (value.length > 1) formatted += '(' + value.slice(1, 4);
        if (value.length >= 4) formatted += ')' + value.slice(4, 7);
        if (value.length >= 7) formatted += '-' + value.slice(7, 9);
        if (value.length >= 9) formatted += '-' + value.slice(9, 11);
    }
    input.value = formatted;
    let newPos = cursorPos;
    if (oldLen > formatted.length) newPos = Math.max(0, cursorPos - (oldLen - formatted.length));
    else if (oldLen < formatted.length) newPos = cursorPos + (formatted.length - oldLen);
    input.setSelectionRange(newPos, newPos);
}

const SCHEDULE_TABLES = [
    { num: 1, name: 'Русский', tariff: 'standard', color: '#e8c15a' },
    { num: 2, name: 'Русский', tariff: 'standard', color: '#4fa3d8' },
    { num: 3, name: 'Русский', tariff: 'standard', color: '#e05b52' },
    { num: 4, name: 'VIP', tariff: 'premium', color: '#9b59b6' },
    { num: 5, name: 'Американский', tariff: 'pool', color: '#e08a3f' },
    { num: 6, name: 'Американский', tariff: 'pool', color: '#3fa464' }
];

function renderBookings(container) {
    const h2 = document.createElement('h2'); h2.textContent = 'Бронирования столов'; container.appendChild(h2);
    
    const scheduleCard = document.createElement('div'); scheduleCard.className = 'edit-form';
    scheduleCard.innerHTML = `
        <h3>📅 Интерактивный график бронирований</h3>
        <div class="admin-schedule-container">
            <div class="schedule-header">
                <button type="button" class="sch-arrow" id="adminSchPrev" aria-label="Предыдущий день">‹</button>
                <div class="sch-date" id="adminSchDate">—</div>
                <button type="button" class="sch-arrow" id="adminSchNext" aria-label="Следующий день">›</button>
            </div>
            <div class="sch-legend" id="adminSchLegend"></div>
            <div class="schedule-wrap" id="adminScheduleWrap"></div>
            <div class="sch-chip" id="adminSchChip"></div>
        </div>
    `;
    container.appendChild(scheduleCard);

    const formCard = document.createElement('div'); formCard.className = 'edit-form';
    const today = new Date().toISOString().split('T')[0];
    formCard.innerHTML = `<h3>➕ Создать бронь вручную</h3>
<div class="form-row">
<div class="form-group"><label>Телефон</label><input type="tel" id="nb-phone" placeholder="+7 (___) ___-__-__" oninput="formatAdminPhone(this)"></div>
<div class="form-group"><label>Дата</label><input type="date" id="nb-date" value="${today}"></div>
<div class="form-group"><label>Время</label>
<select id="nb-time"><option value="">Выберите время</option></select>
<input type="time" id="nb-time-manual" placeholder="Или введите вручную" style="margin-top:6px;">
</div>
<div class="form-group"><label>Длительность</label><select id="nb-hours"><option value="0.5">30 минут</option><option value="1">1 час</option><option value="1.5">1 ч 30 мин</option><option value="2" selected>2 часа</option><option value="2.5">2 ч 30 мин</option><option value="3">3 часа</option><option value="4">4 часа</option><option value="5">5 часов</option></select></div>
<div class="form-group"><label>Стол</label><select id="nb-table"><option value="1">1 (Русский)</option><option value="2">2 (Русский)</option><option value="3">3 (Русский)</option><option value="4">4 (VIP)</option><option value="5">5 (Американский)</option><option value="6">6 (Американский)</option></select></div>
<div class="form-group"><label>Комментарий</label><input type="text" id="nb-comment" placeholder="Пожелания..."></div>
</div>
<button class="btn-save" onclick="createBookingAdmin()">💾 Забронировать (сразу подтверждено)</button>`;
    container.appendChild(formCard);

    const timeSel = formCard.querySelector('#nb-time');
    if (timeSel) {
        for (let m = 14 * 60; m <= 26 * 60 - 30; m += 30) {
            const hh = String(Math.floor(m / 60) % 24).padStart(2, '0');
            const mm = m % 60 === 0 ? '00' : '30';
            const opt = document.createElement('option');
            opt.value = `${hh}:${mm}`; opt.textContent = `${hh}:${mm}`;
            timeSel.appendChild(opt);
        }
    }

    const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Заявки на бронь игрового стола'; container.appendChild(subtitle);
    const clearBtn = document.createElement('button'); clearBtn.className = 'btn-clear-all'; clearBtn.textContent = '🗑️ Очистить все бронирования';
    clearBtn.onclick = () => { if (confirm('Удалить ВСЕ бронирования?')) { db.ref('bookings').remove().then(() => { showToast('✅ Все бронирования удалены'); renderContent(); }); } };
    container.appendChild(clearBtn);
    const filters = document.createElement('div'); filters.className = 'filters';
    [{ id: 'all', label: 'Все' }, { id: 'pending', label: '⏳ Ожидают' }, { id: 'confirmed', label: '✅ Подтверждённые' }, { id: 'rejected', label: '❌ Отклонённые' }].forEach(f => {
        const btn = document.createElement('button'); btn.className = 'filter-btn' + (currentFilter === f.id ? ' active' : ''); btn.textContent = f.label;
        btn.onclick = () => { currentFilter = f.id; renderContent(); };
        filters.appendChild(btn);
    });
    container.appendChild(filters);
    const bookings = Object.entries(allBookings).map(([key, b]) => ({ ...b, id: b.id || 'BK-' + key }));
    const filtered = currentFilter === 'all' ? bookings : bookings.filter(b => b.status === currentFilter);
    filtered.sort((a, b) => { if (a.status === 'pending' && b.status !== 'pending') return -1; if (a.status !== 'pending' && b.status === 'pending') return 1; return new Date(b.date) - new Date(a.date); });
    if (filtered.length === 0) { container.innerHTML += `<div class="empty-state"><div>📭</div><p>Бронирований ${currentFilter === 'all' ? 'пока нет' : 'в этой категории нет'}</p></div>`; return; }
    filtered.forEach(b => {
        const statusClass = b.status === 'pending' ? 'status-pending' : b.status === 'confirmed' ? 'status-confirmed' : 'status-rejected';
        const statusText = b.status === 'pending' ? '⏳ Ожидает' : b.status === 'confirmed' ? '✅ Подтверждено' : '❌ Отклонено';
        const date = new Date(b.date);
        const dateStr = date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        const card = document.createElement('div'); card.className = 'order-card';
        const durText = (Number(b.hours) || 1) % 1 === 0 ? `${Number(b.hours) || 1} ч` : `${Math.floor(Number(b.hours))} ч ${Number(b.hours) % 1 * 60} мин`;
        const tblName = (SCHEDULE_TABLES.find(t => t.num == b.table)) ? SCHEDULE_TABLES.find(t => t.num == b.table).name : '';
        let endStr = '';
        if (b.time) {
            const [eh, em] = String(b.time).split(':').map(Number);
            const endMin = eh * 60 + em + Math.round((Number(b.hours) || 1) * 60);
            endStr = `–${String(Math.floor(endMin / 60) % 24).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`;
        }
        const createdStr = b.createdAt ? new Date(b.createdAt).toLocaleString('ru-RU') : '';
        card.innerHTML = `<div class="order-header"><div><div class="order-id">${b.id}</div><div class="order-date">${dateStr}${createdStr ? ` • Создано: ${createdStr}` : ''}</div></div><div class="order-status ${statusClass}">${statusText}</div></div><div class="order-customer"><div>📞 <a href="tel:${b.phone}">${b.phone}</a></div><div>📅 Дата: <strong>${b.date}</strong></div><div>🕐 Время: <strong>${b.time}${endStr}</strong> (${durText})</div><div>🎱 Стол: <strong>№${b.table}${tblName ? ' — ' + tblName : ''}</strong></div>${b.comment ? `<div>💬 ${b.comment}</div>` : ''}</div>${b.status === 'pending' ? `<div class="order-actions"><button class="btn-accept" onclick="updateBookingStatus('${b.id}', 'confirmed')">✅ Подтвердить</button><button class="btn-reject" onclick="updateBookingStatus('${b.id}', 'rejected')">❌ Отклонить</button></div>` : ''}<div class="order-actions"><button class="btn-delete" onclick="deleteBooking('${b.id}')">🗑️ Удалить</button></div>`;
        container.appendChild(card);
    });
    setTimeout(initAdminSchedule, 100);
}

function initAdminSchedule() {
    const wrap = document.getElementById('adminScheduleWrap');
    const schDateEl = document.getElementById('adminSchDate');
    const prevBtn = document.getElementById('adminSchPrev');
    const nextBtn = document.getElementById('adminSchNext');
    const legendEl = document.getElementById('adminSchLegend');
    const chipEl = document.getElementById('adminSchChip');
    if (!wrap) return;
    
    const OPEN_MIN = 14 * 60; const CLOSE_MIN = 27 * 60;
    const WEEKDAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const fmtHour = min => String(Math.floor(min / 60) % 24).padStart(2, '0');
    const fmtTime = min => `${fmtHour(min)}:${min % 60 === 0 ? '00' : '30'}`;
    const fmtDateRu = iso => { const d = fromISO(iso); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} — ${WEEKDAYS_FULL[d.getDay()]}`; };
    const toMin = t => { const [h, m] = String(t).split(':').map(Number); let min = h * 60 + m; if (min < 6 * 60) min += 24 * 60; return min; };
    
    let currentDate = toISO(new Date());
    let bookingsCache = allBookings || {};
    
    function shiftDay(delta) {
        const d = fromISO(currentDate); d.setDate(d.getDate() + delta);
        const iso = toISO(d); const todayIso = toISO(new Date()); const maxD = new Date(); maxD.setDate(maxD.getDate() + 30);
        if (iso < todayIso || iso > toISO(maxD)) return;
        currentDate = iso; render();
    }
    if (prevBtn) prevBtn.addEventListener('click', () => shiftDay(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => shiftDay(1));
    db.ref('bookings').on('value', snap => { bookingsCache = snap.val() || {}; allBookings = bookingsCache; render(); });
    
    function isBlocking(b) { const NON = ['rejected', 'cancelled', 'archived', 'completed']; return !b.status || !NON.includes(b.status); }
    
    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const range = CLOSE_MIN - OPEN_MIN;
        const pct = min => ((min - OPEN_MIN) / range * 100).toFixed(3);
        const dayBookings = Object.values(bookingsCache).filter(b => b && b.date === currentDate && isBlocking(b) && SCHEDULE_TABLES.some(t => t.num === Number(b.table)))
            .map(b => { const s = Math.max(OPEN_MIN, toMin(b.time)); const e = Math.min(CLOSE_MIN, toMin(b.time) + (Number(b.hours) || 1) * 60); return { table: Number(b.table), start: s, end: e, booking: b }; })
            .filter(b => b.end > b.start).sort((a, b) => a.table - b.table || a.start - b.start);
        const merged = [];
        dayBookings.forEach(b => {
            const last = merged[merged.length - 1];
            if (last && last.table === b.table && b.start <= last.end) { last.end = Math.max(last.end, b.end); last.bookings.push(b.booking); }
            else { merged.push({ ...b, bookings: [b.booking] }); }
        });
        let html = '<div class="bg-grid"><div class="bg-corner">стол ↓</div><div class="bg-ruler">';
        for (let m = OPEN_MIN; m <= CLOSE_MIN; m += 60) {
            const night = m >= 24 * 60;
            html += `<span class="bg-tick${night ? ' nd' : ''}" style="left:${pct(m)}%">${fmtHour(m)}</span>`;
        }
        html += '</div>';
        SCHEDULE_TABLES.forEach(tw => {
            html += `<div class="bg-table"><span class="bg-tinfo"><span class="bg-num">№${tw.num}</span><span class="bg-name">${tw.name}</span></span></div><div class="bg-track" data-table="${tw.num}">`;
            merged.filter(b => b.table === tw.num).forEach(b => {
                const left = pct(b.start), width = ((b.end - b.start) / range * 100).toFixed(3);
                const bookingInfo = (b.bookings || []).map(bk => {
                    const endMin = toMin(bk.time) + (Number(bk.hours) || 1) * 60;
                    return `Телефон: ${bk.phone || '—'}\nВремя: ${bk.time}–${String(Math.floor(endMin / 60) % 24).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}\nДлительность: ${bk.hours} ч\n${bk.comment ? 'Комментарий: ' + bk.comment : ''}`;
                }).join('\n---\n');
                html += `<span class="bg-block admin-schedule-block" style="left:${left}%;width:${width}%" title="${bookingInfo.replace(/"/g, '&quot;')}">${fmtTime(b.start)}–${fmtTime(b.end)}</span>`;
            });
            html += '</div>';
        });
        html += '</div>';
        wrap.innerHTML = html;
        wrap.querySelectorAll('.admin-schedule-block').forEach(el => {
            if (el.scrollWidth <= el.clientWidth) return;
            const m = (el.getAttribute('title') || '').match(/(\d{2}:\d{2})–/);
            el.textContent = m ? m[1] : '';
            if (el.scrollWidth > el.clientWidth) el.textContent = '';
        });
        wrap.querySelectorAll('.bg-track').forEach(track => {
            track.addEventListener('click', (e) => {
                if (e.target.classList.contains('bg-block')) return;
                const rect = track.getBoundingClientRect();
                const clickPct = (e.clientX - rect.left) / rect.width;
                const clickMin = OPEN_MIN + clickPct * range;
                const snappedMin = Math.round(clickMin / 30) * 30;
                const hh = String(Math.floor(snappedMin / 60) % 24).padStart(2, '0');
                const mm = snappedMin % 60 === 0 ? '00' : '30';
                const timeVal = `${hh}:${mm}`;
                const tableNum = parseInt(track.dataset.table);
                const dateInput = document.getElementById('nb-date');
                const timeSel = document.getElementById('nb-time');
                const timeManual = document.getElementById('nb-time-manual');
                const tableSel = document.getElementById('nb-table');
                if (dateInput) dateInput.value = currentDate;
                if (timeSel) {
                    [...timeSel.options].forEach(o => { if (o.value === timeVal) timeSel.value = timeVal; });
                    if (timeSel.value !== timeVal && timeManual) timeManual.value = timeVal;
                } else if (timeManual) timeManual.value = timeVal;
                if (tableSel) tableSel.value = tableNum;
                if (chipEl) {
                    const tw = SCHEDULE_TABLES.find(t => t.num === tableNum);
                    chipEl.className = 'sch-chip ok';
                    chipEl.innerHTML = `<b>№${tableNum} · ${tw ? tw.name : ''}</b> · ${timeVal}`;
                }
            });
        });
    }
    if (legendEl) legendEl.innerHTML = '<span><i class="sw sw-free"></i>свободно</span><span><i class="sw sw-busy"></i>занято</span>';
    if (chipEl) chipEl.innerHTML = '';
    render();
}

function updateBookingStatus(bookingId, status) {
    if (status === 'rejected') { deleteBooking(bookingId, true); return; }
    db.ref('bookings/' + bookingId + '/status').set(status).then(() => showToast('✅ Бронь подтверждена')).catch(() => showToast('❌ Ошибка'));
}
function deleteBooking(bookingId, skipConfirm) { if (skipConfirm || confirm('Удалить это бронирование?')) { db.ref('bookings/' + bookingId).remove().then(() => showToast('🗑️ Бронирование удалено')).catch(() => showToast('❌ Ошибка')); } }

function createBookingAdmin() {
    const g = id => document.getElementById(id).value.trim();
    if (!g('nb-date')) { showToast('⚠️ Укажите дату'); return; }
    const timeVal = g('nb-time') || g('nb-time-manual');
    if (!timeVal) { showToast('⚠️ Укажите время'); return; }
    const [th, tm] = timeVal.split(':').map(Number);
    let timeMin = th * 60 + tm;
    if (timeMin < 6 * 60) timeMin += 24 * 60;
    if (timeMin >= 3 * 60 && timeMin < 14 * 60) { showToast('⚠️ Клуб работает с 14:00 до 03:00. Выберите другое время.'); return; }
    const id = 'BK-' + Date.now().toString(36).toUpperCase();
    db.ref('bookings/' + id).set({
        id, status: 'confirmed', phone: g('nb-phone'), date: g('nb-date'), time: timeVal, hours: parseFloat(g('nb-hours')) || 2,
        table: parseInt(g('nb-table')), comment: g('nb-comment') || '', tariff: 'manual', price: 0, createdAt: new Date().toISOString(), byAdmin: true
    }).then(() => { showToast('✅ Бронь создана'); }).catch(() => showToast('❌ Ошибка'));
}

let menuCache = null; let menuImages = [];
function normalizeMenu(raw) {
    if (!raw) return null;
    let cats = Array.isArray(raw) ? raw : Object.values(raw);
    cats = cats.filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return cats.map(cat => {
        let items = cat.items;
        if (items && !Array.isArray(items)) items = Object.values(items);
        items = (items || []).filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        return { icon: cat.icon || '🍽️', name: cat.name || 'Меню', order: cat.order ?? 0, items: items.map(it => ({ code: it.code || it.id || '', name: it.name || '', price: Number(it.price) || 0, image: it.image || '', stopped: it.stopped || false })) };
    });
}
async function loadMenuImages() {
    try {
        const res = await fetch(`https://api.github.com/repos/Ruffiku/svoyak-club/contents/menu-images`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        menuImages = data.filter(f => /\.(png|jpe?g|webp|gif|svg)$/i.test(f.name)).map(f => f.name);
    } catch (e) { menuImages = ['4cheese.png', 'bavar.png', 'grusha.png', 'karbonara.png', 'margarita.png', 'meat.png', 'palochki.png', 'peperon.png', 'stick.png', 'vetchina.png']; }
}
function renderMenu(container) {
    const h2 = document.createElement('h2'); h2.textContent = 'Редактирование меню'; container.appendChild(h2);
    const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Правки сохраняются в Firebase автоматически'; container.appendChild(subtitle);
    const menu = menuCache || getDefaultMenu();
    if (!menuCache) loadMenuImages().then(() => { if (currentSection === 'menu') renderContent(); });
    menu.forEach((cat, catIdx) => {
        const card = document.createElement('div'); card.className = 'edit-form';
        const h3 = document.createElement('h3'); h3.textContent = `${cat.icon} ${cat.name}`; card.appendChild(h3);
        const catRow = document.createElement('div'); catRow.className = 'form-row';
        catRow.innerHTML = `<div class="form-group"><label>Название категории</label><input type="text" value="${Security.esc(cat.name)}" data-cat="${catIdx}" data-field="catname"></div><div class="form-group"><label>Иконка (эмодзи)</label><input type="text" value="${Security.esc(cat.icon)}" data-cat="${catIdx}" data-field="caticon"></div>`;
        card.appendChild(catRow);
        const table = document.createElement('table'); table.className = 'admin-table';
        table.innerHTML = `<thead><tr><th>Код</th><th>Наименование</th><th>Цена</th><th>Фото</th><th>Стоп</th><th></th></tr></thead>`;
        const tbody = document.createElement('tbody');
        cat.items.forEach((item, itemIdx) => {
            const tr = document.createElement('tr');
            const opts = ['<option value="">— без фото —</option>'].concat(menuImages.map(f => `<option value="${f}" ${item.image === f ? 'selected' : ''}>${f}</option>`));
            if (item.image && !menuImages.includes(item.image)) opts.push(`<option value="${Security.esc(item.image)}" selected>${Security.esc(item.image)} (своя)</option>`);
            const isStopped = item.stopped || false;
            tr.innerHTML = `<td><input type="text" value="${Security.esc(item.code)}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="code"></td>
<td><input type="text" value="${Security.esc(item.name)}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="name"></td>
<td><input type="number" value="${item.price}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="price"></td>
<td><select data-cat="${catIdx}" data-idx="${itemIdx}" data-field="image">${opts.join('')}</select></td>
<td><button class="btn-stop ${isStopped ? 'stopped' : ''}" data-action="toggle-stop" data-cat="${catIdx}" data-idx="${itemIdx}">${isStopped ? '🚫 В стопе' : '✓ Доступно'}</button></td>
<td><button class="btn-remove" data-action="remove-item" data-cat="${catIdx}" data-idx="${itemIdx}">✕</button></td>`;
            tbody.appendChild(tr);
        });
        table.appendChild(tbody); card.appendChild(table);
        const addBtn = document.createElement('button'); addBtn.className = 'btn-add'; addBtn.textContent = '+ Добавить товар'; addBtn.dataset.action = 'add-item'; addBtn.dataset.cat = catIdx;
        card.appendChild(addBtn); container.appendChild(card);
    });
    const hint = document.createElement('div'); hint.className = 'subtitle'; hint.style.marginTop = '20px'; hint.innerHTML = '💡 Чтобы добавить новое фото: залейте файл в папку <b>menu-images</b> в репозитории GitHub и нажмите «Обновить список фото».'; container.appendChild(hint);
    const refreshBtn = document.createElement('button'); refreshBtn.className = 'btn-add'; refreshBtn.textContent = '🔄 Обновить список фото'; refreshBtn.onclick = async () => { await loadMenuImages(); showToast('✅ Список фото обновлён'); renderContent(); }; container.appendChild(refreshBtn);
    container.oninput = (e) => {
        const t = e.target; if (!t.dataset || t.dataset.cat === undefined || !menuCache) return;
        const ci = parseInt(t.dataset.cat);
        if (t.dataset.field === 'catname') { menuCache[ci].name = t.value; scheduleMenuSave(); }
        else if (t.dataset.field === 'caticon') { menuCache[ci].icon = t.value; scheduleMenuSave(); }
        else if (t.dataset.idx !== undefined) {
            const ii = parseInt(t.dataset.idx); let v = t.value; if (t.dataset.field === 'price') v = parseInt(v) || 0;
            menuCache[ci].items[ii][t.dataset.field] = v; scheduleMenuSave();
        }
    };
    container.onchange = container.oninput;
    container.onclick = (e) => {
        const b = e.target.closest('[data-action]'); if (!b || !menuCache) return;
        if (b.dataset.action === 'add-item') { menuCache[parseInt(b.dataset.cat)].items.push({ code: '', name: 'Новый товар', price: 0, image: '', stopped: false }); saveMenuNow(); }
        if (b.dataset.action === 'remove-item') { if (confirm('Удалить этот товар?')) { menuCache[parseInt(b.dataset.cat)].items.splice(parseInt(b.dataset.idx), 1); saveMenuNow(); } }
        if (b.dataset.action === 'toggle-stop') { const ci = parseInt(b.dataset.cat); const ii = parseInt(b.dataset.idx); menuCache[ci].items[ii].stopped = !menuCache[ci].items[ii].stopped; saveMenuNow(); renderContent(); }
    };
}
let _menuSaveTimer = null;
function scheduleMenuSave() { clearTimeout(_menuSaveTimer); _menuSaveTimer = setTimeout(saveMenuNow, 800); }
function saveMenuNow() {
    if (!menuCache) return;
    const menuObj = {}; menuCache.forEach((cat, idx) => { cat.order = idx; menuObj['cat_' + idx] = cat; });
    db.ref('menu').set(menuObj).then(() => { }).catch(() => showToast('❌ Не удалось сохранить меню'));
}

function renderTariffs(container) {
    const h2 = document.createElement('h2'); h2.textContent = 'Редактирование тарифов'; container.appendChild(h2);
    const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Цены, названия и описания тарифов'; container.appendChild(subtitle);
    db.ref('tariffs').once('value').then(snapshot => {
        const tariffsData = snapshot.val();
        const tariffs = tariffsData ? Object.values(tariffsData) : getDefaultTariffs();
        tariffs.forEach((t, idx) => {
            const card = document.createElement('div'); card.className = 'edit-form';
            const h3 = document.createElement('h3'); h3.textContent = t.name + (t.featured ? ' ⭐' : ''); card.appendChild(h3);
            card.innerHTML += `<div class="form-group"><label>Название</label><input type="text" id="t-name-${idx}" value="${Security.esc(t.name)}"></div>
<div class="form-group"><label>Тип</label><input type="text" id="t-type-${idx}" value="${Security.esc(t.type)}"></div>
<div class="form-group"><label>Описание</label><textarea id="t-desc-${idx}" style="min-height:60px">${Security.esc(t.description || '')}</textarea></div>
<div class="form-group"><label>Цена (₽)</label><input type="number" id="t-price-${idx}" value="${t.price}"></div>
<div class="form-group"><label>Период</label><input type="text" id="t-period-${idx}" value="${Security.esc(t.period || 'час')}"></div>
<div class="form-group"><label>Хит?</label><select id="t-featured-${idx}"><option value="false" ${!t.featured ? 'selected' : ''}>Нет</option><option value="true" ${t.featured ? 'selected' : ''}>Да</option></select></div>`;
            const saveBtn = document.createElement('button'); saveBtn.className = 'btn-save'; saveBtn.textContent = '💾 Сохранить тариф';
            saveBtn.onclick = () => {
                tariffs[idx].name = document.getElementById(`t-name-${idx}`).value;
                tariffs[idx].type = document.getElementById(`t-type-${idx}`).value;
                tariffs[idx].description = document.getElementById(`t-desc-${idx}`).value;
                tariffs[idx].price = parseInt(document.getElementById(`t-price-${idx}`).value);
                tariffs[idx].period = document.getElementById(`t-period-${idx}`).value;
                tariffs[idx].featured = document.getElementById(`t-featured-${idx}`).value === 'true';
                const tariffsObj = {}; tariffs.forEach((t, i) => tariffsObj['tariff_' + i] = t);
                db.ref('tariffs').set(tariffsObj); showToast('✅ Тариф сохранён');
            };
            card.appendChild(saveBtn); container.appendChild(card);
        });
    });
}
function getDefaultTariffs() { return [{ id: 'standard', name: 'СТАНДАРТ', type: 'Русский бильярд', price: 550, period: 'час', description: 'Стандартный стол для русского бильярда', featured: false }, { id: 'premium', name: 'ПРЕМИУМ', type: 'VIP-зона', price: 650, period: 'час', description: 'VIP-стол с повышенным комфортом', featured: true }, { id: 'pool', name: 'ПУЛ', type: 'Американский', price: 550, period: 'час', description: 'Стол для американского пула', featured: false }]; }

function renderFeedback(container) {
    const h2 = document.createElement('h2'); h2.textContent = 'Книга жалоб и отзывов'; container.appendChild(h2);
    const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Обращения гостей с сайта'; container.appendChild(subtitle);
    const filters = document.createElement('div'); filters.className = 'filters';
    [{ id: 'all', label: 'Все' }, { id: 'new', label: '🆕 Новые' }, { id: 'read', label: '👁 Прочитанные' }, { id: 'answered', label: '✅ Отвеченные' }].forEach(f => {
        const btn = document.createElement('button'); btn.className = 'filter-btn' + (currentFilter === f.id ? ' active' : ''); btn.textContent = f.label;
        btn.onclick = () => { currentFilter = f.id; renderContent(); };
        filters.appendChild(btn);
    });
    container.appendChild(filters);
    const all = Object.values(allFeedback || {}).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const list = currentFilter === 'all' ? all : all.filter(f => f.status === currentFilter);
    if (!list.length) { container.innerHTML += '<div class="empty-state"><div>📭</div><p>Обращений нет</p></div>'; return; }
    list.forEach(fb => {
        const card = document.createElement('div'); card.className = 'order-card';
        const typeLabel = { complaint: '⚠️ Жалоба', review: '⭐ Отзыв', suggestion: '💡 Предложение', thanks: '🙏 Благодарность' }[fb.type] || '📩 Обращение';
        const date = fb.createdAt ? new Date(fb.createdAt).toLocaleString('ru-RU') : '';
        card.innerHTML = `<div class="order-header"><div><div class="order-id">${Security.esc(fb.name || 'Аноним')}</div><div class="order-date">${date} • ${typeLabel}</div></div><div class="order-status status-pending">${fb.status || 'new'}</div></div>
<div class="order-customer">${fb.contact ? `<div>📞 ${Security.esc(fb.contact)}</div>` : ''}<div>💬 ${Security.esc(fb.message)}</div></div>
<div class="order-actions">
<button class="btn-accept" onclick="setFeedbackStatus('${fb.id}','read')">👁 Прочитано</button>
<button class="btn-accept" onclick="setFeedbackStatus('${fb.id}','answered')">✅ Отвечено</button>
<button class="btn-delete" onclick="deleteFeedback('${fb.id}')">🗑️ Удалить</button>
</div>`;
        container.appendChild(card);
    });
}
function setFeedbackStatus(id, status) { db.ref('feedback/' + id + '/status').set(status).then(() => showToast('✅ Обновлено')).catch(() => showToast('❌ Ошибка')); }
function deleteFeedback(id) { if (confirm('Удалить обращение?')) db.ref('feedback/' + id).remove().then(() => showToast('🗑️ Удалено')); }

function getDefaultMenu() {
    return [
        { icon: '🍽️', name: 'Горячие блюда', order: 1, items: [{ code: 'karbonara', name: 'Паста карбонара', price: 420, image: 'karbonara.png', stopped: false }, { code: 'grill-meat', name: 'Мясо гриль с гарниром', price: 490, image: 'meat.png', stopped: false }] },
        { icon: '🍕', name: 'Пицца', order: 2, items: [{ code: 'margarita', name: 'Пицца «Маргарита»', price: 390, image: 'margarita.png', stopped: false }, { code: 'pepperoni', name: 'Пицца «Пепперони»', price: 450, image: 'peperon.png', stopped: false }, { code: 'four-cheese', name: 'Пицца «4 сыра»', price: 470, image: '4cheese.png', stopped: false }] },
        { icon: '🍺', name: 'Напитки', order: 3, items: [{ code: 'beer-bavaria', name: 'Пиво баварское, 0,5 л', price: 280, image: 'bavar.png', stopped: false }, { code: 'lemonade', name: 'Лимонад домашний', price: 180, image: 'grusha.png', stopped: false }, { code: 'tea-coffee', name: 'Чай / кофе', price: 120, image: '', stopped: false }] },
        { icon: '🥨', name: 'Снеки', order: 4, items: [{ code: 'cheese-sticks', name: 'Сырные палочки', price: 220, image: 'stick.png', stopped: false }, { code: 'snack-set', name: 'Снек-сет к пиву', price: 350, image: 'palochki.png', stopped: false }] }
    ];
}
function showToast(message) { const existing = document.getElementById('toast'); if (existing) existing.remove(); const toast = document.createElement('div'); toast.id = 'toast'; toast.textContent = message; document.body.appendChild(toast); requestAnimationFrame(() => toast.classList.add('show')); setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 2500); }