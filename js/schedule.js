// ===== ВИЗУАЛЬНЫЙ ГРАФИК БРОНЕЙ (сетка: слева столы, сверху время) =====
// Строки — столы (№ + название), колонки — часы (14:00–02:00),
// по центру — занятые интервалы (блоки «с–по»). Только визуал.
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

    // Перевод абсолютных минут (от полуночи, ночь = +24ч) в позицию внутри дня работы (0..1080)
    function dayPos(min) { return Math.max(0, Math.min(CLOSE_MIN - OPEN_MIN, min - OPEN_MIN)); }

    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const intervals = buildIntervals();
        const DAY = CLOSE_MIN - OPEN_MIN; // 720 мин = 12 часов

        let html = '<div class="sch-grid">';

        // Верхняя строка: пустой угол + шкала времени
        html += '<div class="sch-corner"></div>';
        for (let h = 14; h <= 25; h++) {
            html += `<div class="sch-time">${String(h % 24).padStart(2, '0')}</div>`;
        }

        // Строки столов
        TABLES.forEach(tw => {
            html += `<div class="sch-table"><span class="sch-num">№${tw.num}</span><span class="sch-type">${tw.name}</span></div>`;
            html += '<div class="sch-track">';
            const list = intervals[tw.num];
            if (!list.length) {
                html += '<span class="sch-free">свободно</span>';
            } else {
                list.forEach(iv => {
                    const s = dayPos(iv.from), e = dayPos(iv.to);
                    if (e <= s) return;
                    const left = (s / DAY * 100).toFixed(3);
                    const width = ((e - s) / DAY * 100).toFixed(3);
                    html += `<div class="sch-block" style="left:${left}%;width:${width}%">${fmtTime(iv.from)}–${fmtTime(iv.to)}</div>`;
                });
            }
            html += '</div>';
        });

        html += '</div>';
        wrap.innerHTML = html;
    }

    // график не интерактивен (кроме шапки со стрелками)
    wrap.style.pointerEvents = 'none';

    render();
})();
