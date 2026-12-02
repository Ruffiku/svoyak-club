// ===== ИНТЕРАКТИВНАЯ ТАБЛИЦА БРОНЕЙ (booking grid) =====
// По вертикали — 6 столов, по горизонтали — часовые слоты 14:00–01:00.
// Статусы ячеек: свободно (зелёное сукно), занято (серое + время брони),
// выбрано пользователем (акцент). Клик по свободной ячейке выбирает стол+время;
// при длительности 2ч выделяются 2 смежные ячейки.
// Данные — тот же массив броней из Firebase ("bookings").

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
    if (!wrap || typeof db === 'undefined') return;

    const dateInput = document.getElementById('bookingDate');
    const timeSel = document.getElementById('bookingTime');
    const hoursSel = document.getElementById('bookingHours');
    const schDateEl = document.getElementById('schDate');
    const prevBtn = document.getElementById('schPrev');
    const nextBtn = document.getElementById('schNext');

    const OPEN_MIN = 14 * 60;   // 14:00
    const CLOSE_MIN = 25 * 60;  // 01:00 следующего дня
    const HOURS = (CLOSE_MIN - OPEN_MIN) / 60; // 12 часовых колонок

    const WEEKDAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

    const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const fmtHour = min => String(Math.floor(min / 60) % 24).padStart(2, '0');
    const fmtTime = min => `${fmtHour(min)}:${min % 60 === 0 ? '00' : '30'}`;
    const fmtDateRu = iso => {
        const d = fromISO(iso);
        return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} — ${WEEKDAYS_FULL[d.getDay()]}`;
    };
    const toMin = t => {
        const [h, m] = String(t).split(':').map(Number);
        let min = h * 60 + m;
        if (min < 6 * 60) min += 24 * 60; // ночное время после полуночи
        return min;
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
        if (dateInput) dateInput.value = iso;
        render();
        if (typeof window.checkAvailability === 'function' && typeof window.__dpUpdateHint === 'function') {
            window.checkAvailability();
            window.__dpUpdateHint();
        }
    }

    if (prevBtn) prevBtn.addEventListener('click', () => shiftDay(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => shiftDay(1));

    if (dateInput) {
        dateInput.addEventListener('change', () => {
            if (dateInput.value) { currentDate = dateInput.value; render(); }
        });
    }

    db.ref('bookings').on('value', snap => {
        bookingsCache = snap.val() || {};
        render();
    });

    function isBlocking(b) {
        const NON = ['rejected', 'cancelled', 'archived', 'completed'];
        return !b.status || !NON.includes(b.status);
    }

    // Карта занятости: occ[tableNum][hourIndex] = booking | null
    function buildOcc() {
        const occ = {};
        SCHEDULE_TABLES.forEach(t => occ[t.num] = new Array(HOURS).fill(null));
        Object.values(bookingsCache).forEach(b => {
            if (!b || b.date !== currentDate || !isBlocking(b)) return;
            const start = toMin(b.time);
            const end = start + (Number(b.hours) || 1) * 60;
            for (let hi = 0; hi < HOURS; hi++) {
                const slotS = OPEN_MIN + hi * 60, slotE = slotS + 60;
                if (start < slotE && end > slotS && occ[b.table]) occ[b.table][hi] = b;
            }
        });
        return occ;
    }

    // Текущий выбор пользователя (стол из скрытого поля + дата/время/длительность формы)
    function currentSelection() {
        const tableEl = document.getElementById('selectedTable');
        const table = tableEl ? Number(tableEl.value) : 0;
        const date = dateInput ? dateInput.value : '';
        const time = timeSel ? timeSel.value : '';
        const dur = hoursSel ? Number(hoursSel.value) : 2;
        if (!table || date !== currentDate || !time) return null;
        return { table, start: toMin(time), end: toMin(time) + dur * 60 };
    }

    function onCellClick(tableNum, hourIdx) {
        const occ = buildOcc();
        const dur = hoursSel ? Number(hoursSel.value) : 2;
        const span = Math.max(1, Math.ceil(dur));
        // проверка: все выбранные ячейки должны быть свободны в этот день
        for (let i = 0; i < span; i++) {
            const hi = hourIdx + i;
            if (hi >= HOURS || occ[tableNum][hi]) return;
        }
        // синхронизация с формой
        if (dateInput) dateInput.value = currentDate;
        if (timeSel) {
            const want = `${fmtHour(OPEN_MIN + hourIdx * 60)}:00`;
            [...timeSel.options].forEach(o => { if (o.value === want) timeSel.value = want; });
        }
        const selTable = document.getElementById('selectedTable');
        if (selTable) selTable.value = tableNum;
        // подсветка кнопки стола в форме (если есть)
        document.querySelectorAll('.table-option').forEach(el => {
            const n = el.querySelector('.table-number');
            el.classList.toggle('selected', n && Number(n.textContent) === tableNum && !el.classList.contains('disabled'));
        });
        if (typeof window.checkAvailability === 'function') window.checkAvailability();
        render();
    }

    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const occ = buildOcc();
        const sel = currentSelection();

        let html = '<div class="bg-grid">';

        // Верхняя строка: угол + шкала времени
        html += '<div class="bg-corner"></div>';
        for (let hi = 0; hi < HOURS; hi++) {
            html += `<div class="bg-hour">${fmtHour(OPEN_MIN + hi * 60)}</div>`;
        }

        // Строки столов
        SCHEDULE_TABLES.forEach(tw => {
            html += `<div class="bg-table"><span class="bg-num">№${tw.num}</span><span class="bg-name">${tw.name}</span></div>`;
            for (let hi = 0; hi < HOURS; hi++) {
                const b = occ[tw.num][hi];
                const slotS = OPEN_MIN + hi * 60, slotE = slotS + 60;
                let cls = 'bg-cell';
                let label = '';
                if (b) {
                    cls += ' busy';
                    // имя показываем только в первой перекрытой ячейке строки брони
                    const first = toMin(b.time) < slotE && !(toMin(b.time) < slotS);
                    label = first ? `<span class="bg-lbl">${fmtTime(toMin(b.time))}–${fmtTime(toMin(b.time) + (Number(b.hours) || 1) * 60)}</span>` : '';
                } else if (sel && sel.table === tw.num && sel.start < slotE && sel.end > slotS) {
                    cls += ' chosen';
                } else {
                    cls += ' free';
                }
                html += `<div class="${cls}" data-t="${tw.num}" data-h="${hi}">${label}</div>`;
            }
        });

        html += '</div>';
        wrap.innerHTML = html;

        wrap.querySelectorAll('.bg-cell.free, .bg-cell.busy').forEach(cell => {
            cell.addEventListener('click', () => {
                if (cell.classList.contains('busy')) return; // занятые не кликабельны
                onCellClick(Number(cell.dataset.t), Number(cell.dataset.h));
            });
        });
    }

    // перерисовка при смене времени/длительности в форме
    [timeSel, hoursSel].forEach(el => el && el.addEventListener('change', render));

    render();
})();
