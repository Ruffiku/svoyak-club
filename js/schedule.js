// ===== ВИЗУАЛЬНЫЙ ГРАФИК БРОНЕЙ («как в отеле») =====
// Список столов: номер, название и интервалы брони (с – по).
// Интерактив только в шапке: стрелки ‹ › и жирная дата.
// Синхронизирован с полем даты в форме бронирования.

const SCHEDULE_TABLES = [
    { num: 1, name: 'Русский' },
    { num: 2, name: 'Русский' },
    { num: 3, name: 'Русский' },
    { num: 4, name: 'VIP' },
    { num: 5, name: 'Американский' },
    { num: 6, name: 'Американский' }
];

(function () {
    const wrap = document.getElementById('scheduleWrap');
    if (!wrap || typeof db === 'undefined') return; // на admin.html графика нет — скрипт нужен только для SCHEDULE_TABLES

    const dateInput = document.getElementById('bookingDate');
    const schDateEl = document.getElementById('schDate');
    const prevBtn = document.getElementById('schPrev');
    const nextBtn = document.getElementById('schNext');

    const TABLES = SCHEDULE_TABLES;

    const OPEN_MIN = 14 * 60;   // 14:00
    const CLOSE_MIN = 26 * 60;  // 02:00 следующего дня

    const WEEKDAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

    const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const fmtTime = min => {
        const h = Math.floor(min / 60) % 24, m = min % 60;
        return `${String(h).padStart(2, '0')}:${m === 0 ? '00' : '30'}`;
    };
    const fmtDateRu = iso => {
        const d = fromISO(iso);
        return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} — ${WEEKDAYS_FULL[d.getDay()]}`;
    };

    let currentDate = dateInput && dateInput.value ? dateInput.value : toISO(new Date());
    let bookingsCache = {};

    function shiftDay(delta) {
        const d = fromISO(currentDate);
        d.setDate(d.getDate() + delta);
        const iso = toISO(d);
        const todayIso = toISO(new Date());
        const maxD = new Date(); maxD.setDate(maxD.getDate() + 30);
        if (iso < todayIso || iso > toISO(maxD)) return;
        currentDate = iso;
        if (dateInput) dateInput.value = iso; // синхронизация с формой
        render();
        // пересчёт доступности — только после инициализации index-main.js (иначе лишний запрос к БД)
        if (typeof window.checkAvailability === 'function' && typeof window.__dpUpdateHint === 'function') {
            window.checkAvailability();
            window.__dpUpdateHint();
        }
    }

    if (prevBtn) prevBtn.addEventListener('click', () => shiftDay(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => shiftDay(1));

    // синхронизация: выбрали дату в списке -> обновить график
    if (dateInput) {
        dateInput.addEventListener('change', () => {
            if (dateInput.value) { currentDate = dateInput.value; render(); }
        });
    }

    // живая загрузка броней из Firebase
    db.ref('bookings').on('value', snap => {
        bookingsCache = snap.val() || {};
        render();
    });

    function isBlocking(b) {
        const NON = ['rejected', 'cancelled', 'archived'];
        // completed не блокирует прошедшие, но показываем его как занятый в прошлом? — нет, только active
        return !b.status || (!NON.includes(b.status) && b.status !== 'completed');
    }

    // Для каждого стола собираем интервалы броней: [{from, to}, ...]
    function buildIntervals() {
        const res = {};
        TABLES.forEach(t => res[t.num] = []);
        Object.values(bookingsCache).forEach(b => {
            if (!b || b.date !== currentDate || !isBlocking(b)) return;
            const [h, m] = String(b.time).split(':').map(Number);
            let start = h * 60 + m;
            if (start < 6 * 60) start += 24 * 60; // ночное время (00:00–05:00) — следующий день
            const end = start + (Number(b.hours) || 1) * 60;
            if (res[b.table]) res[b.table].push({ from: start, to: end });
        });
        Object.values(res).forEach(list => list.sort((a, b) => a.from - b.from));
        return res;
    }

    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const intervals = buildIntervals();

        let html = '';
        TABLES.forEach(tw => {
            const list = intervals[tw.num];
            const times = list.map(iv => `${fmtTime(iv.from)}–${fmtTime(iv.to)}`);
            const free = times.length === 0;
            html += `<div class="hotel-row">
                <div class="hotel-table"><span class="ht-num">№${tw.num}</span><span class="ht-name">${tw.name}</span></div>
                <div class="hotel-times${free ? ' free' : ''}">${free ? 'Свободен весь день' : times.map(t => `<span class="ht-slot">${t}</span>`).join('')}</div>
            </div>`;
        });
        wrap.innerHTML = `<div class="hotel-schedule">${html}</div>`;
    }

    // график не интерактивен (кроме шапки со стрелками)
    wrap.style.pointerEvents = 'none';

    render();
})();
