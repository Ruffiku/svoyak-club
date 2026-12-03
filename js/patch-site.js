// ===== ПАТЧ САЙТА 03.12.2026 (index.html + menu.html) =====
(function () {
'use strict';
const $ = id => document.getElementById(id);
const toISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

/* ===== 1. МАСКА ТЕЛЕФОНА: стирается всё, включая скобки и тире ===== */
function maskPhone(input) {
    const prevDigits = input.dataset.digits || '';
    const prevLen = parseInt(input.dataset.len || '0', 10);
    let digits = input.value.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (digits && !digits.startsWith('7')) digits = '7' + digits;
    // если стёрли символ formatting (цифр столько же, а строка короче) — убираем последнюю цифру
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
    input.dataset.digits = digits;
    input.dataset.len = String(out.length);
    try { input.setSelectionRange(out.length, out.length); } catch (e) {}
}
window.formatPhone = maskPhone;

/* ===== 2. ТАРИФЫ ИЗ FIREBASE (цены/названия из админки действуют на сайт) ===== */
window.__tariffMap = { standard:{price:550}, premium:{price:650}, pool:{price:550} };
if (typeof db !== 'undefined' && $('bookingModal')) {
    db.ref('tariffs').on('value', snap => {
        const v = snap.val(); if (!v) return;
        Object.values(v).forEach(t => { if (t && t.id) window.__tariffMap[t.id] = t; });
        document.querySelectorAll('.tariff-option').forEach(el => {
            const m = (el.getAttribute('onclick') || '').match(/selectTariff\(this,\s*'([^']+)'/);
            if (!m) return;
            const t = window.__tariffMap[m[1]]; if (!t) return;
            const n = el.querySelector('.tariff-option-name');  if (n && t.name) n.textContent = t.name;
            const ty = el.querySelector('.tariff-option-type'); if (ty && t.type) ty.textContent = t.type;
            const p = el.querySelector('.tariff-option-price'); if (p && t.price != null) p.textContent = `${t.price} ₽/${t.period || 'ч'}`;
        });
    });
    const origSelectTariff = window.selectTariff;
    if (typeof origSelectTariff === 'function') {
        window.selectTariff = function (el, tariff, price) {
            const t = window.__tariffMap[tariff];
            origSelectTariff(el, tariff, t && t.price != null ? Number(t.price) : price);
        };
    }
}

/* ===== 3. ДАТА: сегодня по умолчанию + синхронизация стрелок с графиком ===== */
const dateInput = $('bookingDate');
if (dateInput) {
    const setToday = () => {
        const t = toISO(new Date());
        const mx = new Date(); mx.setDate(mx.getDate() + 30);
        dateInput.min = t; dateInput.max = toISO(mx);
        if (!dateInput.value) { dateInput.value = t; dateInput.dispatchEvent(new Event('change')); }
    };
    setToday();
    // стрелки формы меняют value, но не шлют change — досылаем событие графику
    ['dpPrev', 'dpNext'].forEach(id => {
        const b = $(id);
        if (b) b.addEventListener('click', () => setTimeout(() => dateInput.dispatchEvent(new Event('change')), 0));
    });
    const origOpen = window.openModal;
    if (typeof origOpen === 'function') {
        window.openModal = function (name) { origOpen(name); if (name === 'booking') setToday(); };
    }
}

/* ===== 4. ЗАПРЕТ БРОНИ 03:00–14:00 (и конец брони не позже 03:00) ===== */
function toMin(t) { const [h, m] = String(t).split(':').map(Number); let x = h * 60 + m; if (x < 6 * 60) x += 1440; return x; }
function hoursError(time, hours) {
    if (!time) return null;
    const s = toMin(time), e = s + Math.round((Number(hours) || 1) * 60);
    if (s < 14 * 60) return '🕒 Клуб работает с 14:00 до 03:00. Выберите время после 14:00.';
    if (e > 27 * 60) return '🕒 Бронь должна заканчиваться не позже 03:00. Уменьшите длительность или выберите время раньше.';
    return null;
}
if (window.Booking) {
    const origSubmit = Booking.submit.bind(Booking);
    Booking.submit = function (data) {
        const err = hoursError(data.time, data.hours);
        if (err) return Promise.reject(new Error(err));
        return origSubmit(data);
    };
}
if (typeof window.doSubmitBooking === 'function') {
    const origDo = window.doSubmitBooking;
    window.doSubmitBooking = function (form, formData) {
        const err = hoursError(formData.get('time'), formData.get('hours'));
        if (err) { showToast(err); return; }
        origDo(form, formData);
    };
}
// список времени: последний доступный старт = 03:00 минус длительность
const timeSel = $('bookingTime'), hoursSel = $('bookingHours');
function rebuildTimes() {
    if (!timeSel || !hoursSel) return;
    const dur = Number(hoursSel.value) || 2, last = 27 * 60 - dur * 60, cur = timeSel.value;
    timeSel.innerHTML = '<option value="">Выберите время</option>';
    for (let m = 14 * 60; m <= last; m += 30) {
        const v = `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
        const o = document.createElement('option'); o.value = v; o.textContent = v; timeSel.appendChild(o);
    }
    if (cur && [...timeSel.options].some(o => o.value === cur)) timeSel.value = cur;
}
if (timeSel && hoursSel) { rebuildTimes(); hoursSel.addEventListener('change', rebuildTimes); }

/* ===== 5. КНИГА ЖАЛОБ: счётчик 500, история слева (без контактов) ===== */
window.updateFbCounter = function (ta) {
    const c = $('fbCharCounter'); if (!c) return;
    const n = ta.value.length;
    c.textContent = n + '/500';
    c.classList.toggle('limit', n >= 480);
};
const fbList = $('feedbackHistoryList');
if (fbList && typeof db !== 'undefined') {
    db.ref('feedback').limitToLast(30).on('value', snap => {
        const arr = Object.values(snap.val() || {}).filter(Boolean)
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        if (!arr.length) { fbList.innerHTML = '<p class="feedback-history-empty">Пока нет обращений</p>'; return; }
        const icons = { complaint: '⚠️', review: '⭐', suggestion: '💡', thanks: '🙏' };
        fbList.innerHTML = arr.map(f => {
            const d = f.createdAt ? new Date(f.createdAt).toLocaleDateString('ru-RU') : '';
            // только имя и текст — телефон/почта НЕ выводятся
            return `<div class="feedback-history-item"><div class="fb-name">${Security.esc(f.name || 'Аноним')}</div><div class="fb-meta">${icons[f.type] || '📩'} ${d}</div><div class="fb-msg">${Security.esc(f.message || '')}</div></div>`;
        }).join('');
    });
    const origFb = window.submitFeedback;
    if (typeof origFb === 'function') {
        window.submitFeedback = function (e) {
            const ta = e.target.elements.message;
            if (ta && ta.value.length > 500) { showToast('⚠️ Максимум 500 символов'); return; }
            origFb(e);
        };
    }
    const fbForm = document.querySelector('#feedbackModal form');
    if (fbForm) fbForm.addEventListener('reset', () => setTimeout(() => {
        const ta = fbForm.elements.message; if (ta) window.updateFbCounter(ta);
    }, 0));
}

/* ===== 6. ЛАЙТБОКС: фото в контактах на весь экран ===== */
const gal = $('galleryContainer');
if (gal) {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay'; ov.id = 'lightboxOverlay';
    ov.innerHTML = '<div class="modal lightbox-modal"><button type="button" class="modal-close" id="lightboxClose">✕</button><img id="lightboxImg" alt=""></div>';
    document.body.appendChild(ov);
    const img = ov.querySelector('#lightboxImg');
    const close = () => { ov.classList.remove('active'); document.body.style.overflow = ''; };
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    ov.querySelector('#lightboxClose').addEventListener('click', close);
    gal.addEventListener('click', e => {
        const t = e.target;
        if (t.tagName === 'IMG' && t.style.display !== 'none') {
            img.src = t.src; ov.classList.add('active'); document.body.style.overflow = 'hidden';
        }
    });
}

/* ===== 7. КОРЗИНА: очистка (крестик добавлен в menu.html) ===== */
if ($('cartModal')) {
    window.clearCart = function () {
        if (!cart.length) { showToast('Корзина уже пуста'); return; }
        if (confirm('Очистить корзину?')) { cart = []; saveCart(); renderCart(); showToast('🗑️ Корзина очищена'); }
    };
}

/* ===== 8. СТОП-ЛИСТ: позиции из стопа нельзя заказать на сайте ===== */
if ($('menuContainer') && typeof window.renderMenu === 'function') {
    window.__stopped = new Set();
    const origNorm = window.normalizeMenu;
    window.normalizeMenu = function (raw) {
        const cats = origNorm(raw);
        if (!cats || !raw) return cats;
        let src = Array.isArray(raw) ? raw : Object.values(raw);
        src = src.filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        cats.forEach((c, i) => {
            let items = src[i] && src[i].items;
            if (items && !Array.isArray(items)) items = Object.values(items);
            items = (items || []).filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            c.items.forEach((it, j) => { it.stopped = !!(items[j] && items[j].stopped); });
        });
        return cats;
    };
    const origRender = window.renderMenu;
    window.renderMenu = function (data) {
        origRender(data);
        window.__stopped = new Set();
        (data || []).forEach(c => c.items.forEach(it => { if (it.stopped) window.__stopped.add(it.code); }));
        document.querySelectorAll('.menu-item').forEach(el => {
            const btn = el.querySelector('.menu-item-add'); if (!btn) return;
            const m = (btn.getAttribute('onclick') || '').match(/addToCart\('([^']*)'/);
            const code = m ? m[1] : null;
            if (code && window.__stopped.has(code)) {
                el.classList.add('stopped');
                btn.disabled = true; btn.textContent = '🚫';
                const badge = document.createElement('div');
                badge.className = 'menu-item-stop-badge'; badge.textContent = 'СТОП';
                el.appendChild(badge);
            }
        });
    };
    const origAdd = window.addToCart;
    window.addToCart = function (code, name, price) {
        if (window.__stopped && window.__stopped.has(code)) { showToast('🚫 Позиция временно в стопе'); return; }
        origAdd(code, name, price);
    };
    const origSubmitOrder = window.submitOrder;
    window.submitOrder = function () {
        const bad = cart.filter(i => window.__stopped && window.__stopped.has(i.code));
        if (bad.length) { showToast('🚫 В стопе: ' + bad.map(i => i.name).join(', ') + '. Уберите из корзины.'); return; }
        origSubmitOrder();
    };
}
})();