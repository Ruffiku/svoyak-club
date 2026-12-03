// ===== ОСНОВНАЯ ЛОГИКА ГЛАВНОЙ СТРАНИЦЫ =====
const galleryContainer = document.getElementById('galleryContainer');
if (galleryContainer) {
    for (let i = 1; i <= 40; i++) {
        const img = document.createElement('img');
        img.src = `gallery/${i}.jpg`;
        img.alt = `Фото ${i}`;
        img.loading = 'lazy';
        img.style.cursor = 'pointer';
        img.onclick = function() { openFullscreen(this.src); };
        img.onerror = function() { this.style.display = 'none'; };
        galleryContainer.appendChild(img);
    }
}

function openFullscreen(src) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.95);z-index:9999;display:flex;align-items:center;justify-content:center;cursor:pointer;';
    overlay.onclick = () => overlay.remove();
    const img = document.createElement('img');
    img.src = src;
    img.style.cssText = 'max-width:95%;max-height:95%;object-fit:contain;border-radius:8px;';
    overlay.appendChild(img);
    document.body.appendChild(overlay);
}

function toggleCard(el) { if (window.innerWidth <= 768) el.classList.toggle('expanded'); }

function openModal(name) {
    document.getElementById(name + 'Modal').classList.add('active');
    if (name === 'booking' && typeof Turnstile !== 'undefined') Turnstile.init();
    if (name === 'feedback') loadFeedbackHistory();
    document.body.style.overflow = 'hidden';
    if (name === 'contacts') {
        const v = document.getElementById('clubVideo');
        if (v) { v.currentTime = 0; v.play().catch(() => {}); }
    }
}

function closeModal(name) {
    document.getElementById(name + 'Modal').classList.remove('active');
    document.body.style.overflow = '';
    const video = document.querySelector('.modal-video video');
    if (video) video.pause();
}

function formatPhone(input) {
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

const tableConfig = { standard: [1, 2, 3], premium: [4], pool: [5, 6] };

function selectTariff(el, tariff, price) {
    document.querySelectorAll('.tariff-option').forEach(opt => opt.classList.remove('selected'));
    el.classList.add('selected');
    document.getElementById('selectedTariff').value = tariff;
    document.getElementById('selectedPrice').value = price;
    document.getElementById('selectedTable').value = '';
    const selector = document.getElementById('tableSelector');
    selector.innerHTML = '';
    const tables = tableConfig[tariff];
    if (tables.length === 1) {
        document.getElementById('selectedTable').value = tables[0];
        selector.innerHTML = `<div class="table-option selected" style="cursor:default;"><div class="table-number">${tables[0]}</div><div class="table-label">VIP</div></div>`;
        selector.classList.add('visible');
    } else {
        tables.forEach(tableNum => {
            const tableEl = document.createElement('div');
            tableEl.className = 'table-option';
            tableEl.innerHTML = `<div class="table-number">${tableNum}</div><div class="table-label">${tariff === 'standard' ? 'Русский' : 'Американский'}</div>`;
            tableEl.onclick = () => selectTable(tableEl, tableNum);
            selector.appendChild(tableEl);
        });
        selector.classList.add('visible');
    }
    checkAvailability();
}

function selectTable(el, tableNum) {
    if (el.classList.contains('disabled')) return;
    document.querySelectorAll('.table-option').forEach(opt => opt.classList.remove('selected'));
    el.classList.add('selected');
    document.getElementById('selectedTable').value = tableNum;
}

(function initDatePicker() {
    const input = document.getElementById('bookingDate');
    if (!input) return;
    const toISO = d => {
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${d.getFullYear()}-${m}-${day}`;
    };
    const fromISO = s => { const [y, mo, d] = s.split('-').map(Number); return new Date(y, mo - 1, d); };
    const MIN_DATE = toISO(new Date());
    const MAX_D = new Date(); MAX_D.setDate(MAX_D.getDate() + 30);
    const MAX_DATE = toISO(MAX_D);
    input.min = MIN_DATE; input.max = MAX_DATE;
    if (!input.value) input.value = MIN_DATE;
    const shiftDay = delta => {
        let d = input.value && !isNaN(Date.parse(input.value)) ? fromISO(input.value) : new Date();
        d.setDate(d.getDate() + delta);
        const iso = toISO(d);
        if (iso < MIN_DATE || iso > MAX_DATE) return;
        input.value = iso; updateHint(); checkAvailability();
        if (typeof window.__syncScheduleDate === 'function') window.__syncScheduleDate(iso);
    };
    const prevBtn = document.getElementById('dpPrev');
    const nextBtn = document.getElementById('dpNext');
    if (prevBtn) prevBtn.addEventListener('click', () => shiftDay(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => shiftDay(1));
    input.addEventListener('change', () => {
        updateHint(); checkAvailability();
        if (typeof window.__syncScheduleDate === 'function') window.__syncScheduleDate(input.value);
    });
    const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    const hint = document.getElementById('dpWeekdays');
    function updateHint() {
        if (!hint) return; if (!input.value) { hint.textContent = ''; return; }
        const d = fromISO(input.value);
        const today = toISO(new Date());
        const tomorrow = (() => { const t = new Date(); t.setDate(t.getDate() + 1); return toISO(t); })();
        const label = input.value === today ? 'сегодня' : input.value === tomorrow ? 'завтра' : WEEKDAYS[d.getDay()];
        hint.textContent = `${label}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
    }
    window.__dpUpdateHint = updateHint;
    updateHint();
    if (typeof window.__syncScheduleDate === 'function') window.__syncScheduleDate(input.value);
})();

function timeToMinutes(time) {
    const [h, m] = String(time).split(':').map(Number);
    let min = h * 60 + m; if (min < 6 * 60) min += 24 * 60; return min;
}
const NON_BLOCKING_STATUSES = ['rejected', 'cancelled', 'completed', 'archived'];
function isBookingActive(b) { return !b.status || !NON_BLOCKING_STATUSES.includes(b.status); }

(function fillTimeSelect() {
    const sel = document.getElementById('bookingTime'); if (!sel) return;
    for (let m = 14 * 60; m <= 26 * 60 - 30; m += 30) {
        const hh = String(Math.floor(m / 60) % 24).padStart(2, '0');
        const mm = m % 60 === 0 ? '00' : '30';
        const opt = document.createElement('option'); opt.value = `${hh}:${mm}`; opt.textContent = `${hh}:${mm}`;
        sel.appendChild(opt);
    }
})();

function bookingStatusOf(tableNum) {
    const date = document.querySelector('input[name="date"]').value;
    const time = document.querySelector('select[name="time"]').value;
    const hours = parseFloat(document.querySelector('select[name="hours"]').value);
    if (!date || !time) return null;
    const newStart = timeToMinutes(time); const newEnd = newStart + hours * 60;
    let st = null;
    Object.values(lastBookingsCache).forEach(booking => {
        if (booking.table === tableNum && booking.date === date && isBookingActive(booking)) {
            const bs = timeToMinutes(booking.time); const be = bs + (Number(booking.hours) || 1) * 60;
            if (newStart < be && newEnd > bs) st = booking.status || 'pending';
        }
    });
    return st;
}

function checkAvailability() {
    const tariff = document.getElementById('selectedTariff').value;
    const date = document.querySelector('input[name="date"]').value;
    const time = document.querySelector('select[name="time"]').value;
    const hours = parseFloat(document.querySelector('select[name="hours"]').value);
    if (!tariff || !date || !time) return;
    if (!Security.canQuery('checkAvailability', 20, 10000)) return;
    const newStart = timeToMinutes(time); const newEnd = newStart + hours * 60;
    db.ref('bookings').once('value').then(snap => {
        const bookings = snap.val() || {};
        const tables = tableConfig[tariff];
        tables.forEach(tableNum => {
            const tableEl = document.querySelector(`.table-option:nth-child(${tables.indexOf(tableNum) + 1})`);
            if (!tableEl) return;
            let isOccupied = false;
            Object.values(bookings).forEach(booking => {
                if (booking.table === tableNum && booking.date === date && isBookingActive(booking)) {
                    const bookStart = timeToMinutes(booking.time); const bookEnd = bookStart + (Number(booking.hours) || 1) * 60;
                    if (newStart < bookEnd && newEnd > bookStart) isOccupied = true;
                }
            });
            const isAdminBlocked = isOccupied && bookingStatusOf(tableNum) === 'confirmed';
            const isPendingMine = isOccupied && bookingStatusOf(tableNum) === 'pending';
            tableEl.classList.toggle('disabled', isAdminBlocked);
            tableEl.classList.toggle('table-pending', isPendingMine && !isAdminBlocked);
            if (isAdminBlocked) {
                tableEl.classList.remove('selected');
                if (parseInt(document.getElementById('selectedTable').value) === tableNum) document.getElementById('selectedTable').value = '';
            }
        });
    });
}

let lastBookingsCache = {};
db.ref('bookings').on('value', snap => { lastBookingsCache = snap.val() || {}; checkAvailability(); });

function submitBooking(e) {
    e.preventDefault();
    const form = e.target; const formData = new FormData(form);
    if (typeof Turnstile !== 'undefined') {
        Turnstile.verify().then(ok => {
            if (!ok) return;
            const guard = Security.guardSubmit('booking', 15000);
            if (!guard.ok) { showToast(`⏳ Слишком много заявок. Подождите ${guard.wait} сек.`); return; }
            doSubmitBooking(form, formData);
        });
    } else { doSubmitBooking(form, formData); }
}

function doSubmitBooking(form, formData) {
    if (!document.getElementById('selectedTariff').value) { showToast('⚠️ Выберите тариф'); return; }
    if (!document.getElementById('selectedTable').value) { showToast('⚠️ Выберите стол'); return; }
    const date = formData.get('date'); const time = formData.get('time');
    const hours = parseFloat(formData.get('hours')); const table = parseInt(document.getElementById('selectedTable').value);
    
    // Блокировка 03:00 - 14:00
    const [th, tm] = time.split(':').map(Number);
    let timeMin = th * 60 + tm;
    if (timeMin < 6 * 60) timeMin += 24 * 60;
    if (timeMin >= 3 * 60 && timeMin < 14 * 60) {
        showToast('⚠️ Клуб работает с 14:00 до 03:00. Выберите другое время.');
        return;
    }

    const newStart = timeToMinutes(time); const newEnd = newStart + hours * 60;
    db.ref('bookings').once('value').then(snap => {
        const bookings = snap.val() || {}; let isOccupied = false;
        Object.values(bookings).forEach(booking => {
            if (booking.table === table && booking.date === date && isBookingActive(booking)) {
                const bookStart = timeToMinutes(booking.time); const bookEnd = bookStart + (Number(booking.hours) || 1) * 60;
                if (newStart < bookEnd && newEnd > bookStart) isOccupied = true;
            }
        });
        if (isOccupied) { showToast('❌ Этот стол уже занят на выбранное время'); return; }
        const data = {
            id: 'BK-' + Date.now().toString(36).toUpperCase(), status: 'pending', phone: formData.get('phone').trim(),
            date: date, time: time, tariff: formData.get('tariff'), table: table, price: parseInt(formData.get('price')),
            hours: hours, comment: formData.get('comment').trim(), createdAt: new Date().toISOString()
        };
        const btn = document.getElementById('bookingSubmitBtn'); btn.disabled = true; btn.textContent = 'Отправка...';
        return Booking.submit(data);
    }).then(() => {
        form.reset();
        document.querySelectorAll('.tariff-option').forEach(opt => opt.classList.remove('selected'));
        document.getElementById('selectedTariff').value = ''; document.getElementById('selectedTable').value = '';
        document.getElementById('tableSelector').classList.remove('visible');
        showToast('✅ Заявка отправлена! Мы перезвоним.'); closeModal('booking');
        const btn = document.getElementById('bookingSubmitBtn'); btn.disabled = false; btn.textContent = 'Забронировать';
    }).catch(err => {
        console.error(err); showToast('❌ Ошибка. Попробуйте ещё раз.');
        const btn = document.getElementById('bookingSubmitBtn'); btn.disabled = false; btn.textContent = 'Забронировать';
    });
}

function showToast(message) {
    const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('active'); document.body.style.overflow = '';
            const video = document.querySelector('.modal-video video'); if (video) video.pause();
        }
    });
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => { m.classList.remove('active'); });
        document.body.style.overflow = '';
        const video = document.querySelector('.modal-video video'); if (video) video.pause();
    }
});

(function() {
    const sloganEl = document.querySelector('.hero-slogan'); if (!sloganEl) return;
    const words = ['ИГРАЙ', 'ПОБЕЖДАЙ', 'ОТДЫХАЙ']; const fullText = 'ИГРАЙ. ОТДЫХАЙ. ПОБЕЖДАЙ.';
    const mq = window.matchMedia('(max-width: 768px)'); let currentWord = 0; let intervalId = null;
    function startAnimation() {
        if (intervalId) return; currentWord = 0; sloganEl.innerHTML = words[0]; sloganEl.style.opacity = '1';
        intervalId = setInterval(() => {
            currentWord = (currentWord + 1) % words.length; sloganEl.style.opacity = '0';
            setTimeout(() => { sloganEl.innerHTML = words[currentWord]; sloganEl.style.opacity = '1'; }, 300);
        }, 1500);
    }
    function stopAnimation() {
        if (intervalId) { clearInterval(intervalId); intervalId = null; }
        sloganEl.innerHTML = fullText; sloganEl.style.opacity = '1';
    }
    function handleMediaChange(e) { if (e.matches) startAnimation(); else stopAnimation(); }
    mq.addEventListener('change', handleMediaChange);
    if (mq.matches) startAnimation(); else stopAnimation();
})();

(function applySiteContent() {
    const setText = (sel, txt) => { const el = document.querySelector(sel); if (el && txt) el.textContent = txt; };
    const setHTML = (sel, html) => { const el = document.querySelector(sel); if (el && html) el.innerHTML = Security.clean(html); };
    db.ref('content').once('value').then(snap => {
        const c = snap.val(); if (!c) return;
        if (c.site) { setText('.hero-slogan', c.site.slogan); document.title = (c.site.name ? c.site.name + ' — ' : '') + 'Бильярдный клуб'; }
        if (c.hero) {
            const btns = document.querySelectorAll('.hero-right .hero-btn');
            if (c.hero.bookingBtn && btns[0]) btns[0].textContent = c.hero.bookingBtn;
            if (c.hero.contactsBtn && btns[1]) btns[1].textContent = c.hero.contactsBtn;
            if (c.hero.menuBtn && btns[2]) btns[2].textContent = c.hero.menuBtn;
            if (c.hero.feedbackBtn) {
                const fm = document.querySelector('.feedback-btn-mobile'); if (fm) fm.textContent = '📮 ' + c.hero.feedbackBtn;
                setText('.feedback-btn .fb-text', c.hero.feedbackBtn);
            }
        }
        if (c.contacts) {
            setHTML('#contactAddress', c.contacts.address);
            const ph = document.querySelector('#contactPhone'); if (ph && c.contacts.phone) ph.textContent = c.contacts.phone;
            if (c.contacts.phoneRaw) { const a = document.querySelector('a[href^="tel:"]'); if (a) a.href = 'tel:' + c.contacts.phoneRaw; }
            setHTML('#contactHours', c.contacts.hours);
        }
        if (c.footer) { setText('.footer-copy', c.footer.copy); setText('.footer-tagline', c.footer.tagline); }
    }).catch(() => {});
})();

const ADMIN_PASS_HASH = '1b2affe7d6105a77316671bf5535349c1398b7dc05df0b8577d79a39cff2db17';
function sha256Hex(text) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')); }
document.getElementById('adminGearBtn').addEventListener('click', () => { document.getElementById('adminPassModal').classList.add('active'); document.body.style.overflow = 'hidden'; setTimeout(() => document.getElementById('adminPassInput').focus(), 100); });
function closeAdminPass() { document.getElementById('adminPassModal').classList.remove('active'); document.body.style.overflow = ''; }
async function checkAdminPass() {
    const input = document.getElementById('adminPassInput').value; if (!input) return;
    const btn = document.getElementById('adminPassBtn'); btn.disabled = true; btn.textContent = 'Проверка...';
    try {
        let expected = ADMIN_PASS_HASH;
        try { const snap = await db.ref('config/adminPassHash').once('value'); if (snap.val()) expected = snap.val(); } catch (e) {}
        if (await sha256Hex(input) === expected) { sessionStorage.setItem('admin_auth', 'true'); location.href = 'admin.html'; }
        else { const err = document.getElementById('adminPassError'); err.style.display = 'block'; setTimeout(() => err.style.display = 'none', 3000); }
    } finally { btn.disabled = false; btn.textContent = 'Войти'; }
}

// ===== КНИГА ЖАЛОБ: история и счетчик =====
function updateFbCounter(textarea) {
    const counter = document.getElementById('fbCharCounter');
    if (counter) counter.textContent = textarea.value.length + '/500';
}

function loadFeedbackHistory() {
    db.ref('feedback').orderByChild('createdAt').limitToLast(20).once('value', snap => {
        const list = document.getElementById('feedbackHistoryList'); if (!list) return;
        const items = Object.values(snap.val() || {}).reverse();
        if (!items.length) { list.innerHTML = '<p class="feedback-history-empty">Пока нет обращений</p>'; return; }
        list.innerHTML = items.map(fb => `
            <div class="feedback-history-item">
                <div class="fb-name">${Security.esc(fb.name || 'Аноним')}</div>
                <div class="fb-msg">${Security.esc(fb.message)}</div>
            </div>
        `).join('');
    });
}