// ===== ВИЗУАЛЬНЫЙ ГРАФИК ЗАНЯТОСТИ СТОЛОВ (только просмотр) =====
// Слева — столы №1–№6, сверху — время (шаг 30 минут).
// Строки кликать нельзя (pointer-events:none), но есть стрелки ‹ › и жирная дата.
// Синхронизирован с полем даты в форме бронирования.

(function () {
    const wrap = document.getElementById('scheduleWrap');
    if (!wrap) return;

    const dateInput = document.getElementById('bookingDate');
    const schDateEl = document.getElementById('schDate');
    const prevBtn = document.getElementById('schPrev');
    const nextBtn = document.getElementById('schNext');

    // Столы: номер + тип (по тарифной сетке клуба)
    const TABLES = [
        { num: 1, type: 'Русский' },
        { num: 2, type: 'Русский' },
        { num: 3, type: 'Русский' },
        { num: 4, type: 'VIP' },
        { num: 5, type: 'Пул' },
        { num: 6, type: 'Пул' }
    ];

    const OPEN_MIN = 14 * 60;   // 14:00
    const CLOSE_MIN = 26 * 60;  // 02:00 следующего дня
    const STEP = 30;            // шаг сетки — 30 минут
    const COL_W = 2 * STEP;     // ширина колонки = 1 час (график компактный, без горизонтального скролла)
    const COLS = (CLOSE_MIN - OPEN_MIN) / COL_W;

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

    function buildGrid() {
        // map: tableNum -> массив bool по слотам
        const occ = {};
        TABLES.forEach(t => occ[t.num] = new Array(COLS).fill(false));
        Object.values(bookingsCache).forEach(b => {
            if (!b || b.date !== currentDate || !isBlocking(b)) return;
            const [h, m] = String(b.time).split(':').map(Number);
            let start = h * 60 + m;
            if (start < 6 * 60) start += 24 * 60; // ночное время (00:00–05:00) — следующий день
            const dur = (Number(b.hours) || 1) * 60;
            for (let t = start; t < start + dur; t += STEP) {
                const idx = Math.floor((t - OPEN_MIN) / COL_W);
                if (idx >= 0 && idx < COLS && occ[b.table]) occ[b.table][idx] = true;
            }
        });
        return occ;
    }

    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const occ = buildGrid();

        let html = '<div class="sch-grid">';
        // шапка времени
        html += '<div class="sch-corner"></div>';
        for (let c = 0; c < COLS; c++) {
            const min = OPEN_MIN + c * STEP;
            html += `<div class="sch-time">${min % 60 === 0 ? fmtTime(min) : ''}</div>`;
        }
        // строки столов
        TABLES.forEach(tw => {
            html += `<div class="sch-table"><span class="sch-num">№${tw.num}</span><span class="sch-type">${tw.type}</span></div>`;
            for (let c = 0; c < COLS; c++) {
                html += `<div class="sch-cell${occ[tw.num][c] ? ' busy' : ''}"></div>`;
            }
        });
        html += '</div>';
        wrap.innerHTML = html;
    }

    // график не интерактивен (кроме шапки со стрелками)
    wrap.style.pointerEvents = 'none';

    render();
})();
