// ===== ИНТЕРАКТИВНАЯ ТАБЛИЦА БРОНЕЙ (booking grid) =====
// По вертикали — 6 столов, по горизонтали — получасовые слоты 14:00–01:00.
// Статусы ячеек: свободно (зелёное сукно), занято (серое + время брони),
// прошло (затемнённая), выбрано пользователем (янтарный акцент).
// Клик по свободной ячейке выбирает стол+время и синхронизирует форму;
// при длительности 2ч подсвечиваются предпросмотром 4 смежные ячейки.
// Данные — тот же массив броней из Firebase ("bookings").

const SCHEDULE_TABLES = [
    { num: 1, name: 'Русский',      tariff: 'standard', color: '#e8c15a' },
    { num: 2, name: 'Русский',      tariff: 'standard', color: '#4fa3d8' },
    { num: 3, name: 'Русский',      tariff: 'standard', color: '#e05b52' },
    { num: 4, name: 'VIP',          tariff: 'premium',  color: '#9b59b6' },
    { num: 5, name: 'Американский', tariff: 'pool',     color: '#e08a3f' },
    { num: 6, name: 'Американский', tariff: 'pool',     color: '#3fa464' }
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
    const legendEl = document.getElementById('schLegend');
    const chipEl = document.getElementById('schChip');

    const OPEN_MIN = 14 * 60;   // 14:00
    const CLOSE_MIN = 25 * 60;  // 01:00 следующего дня
    const STEP = 30;            // получасовые слоты
    const SLOTS = (CLOSE_MIN - OPEN_MIN) / STEP; // 22 колонки

    const WEEKDAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

    const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const fmtHour = min => String(Math.floor(min / 60) % 24).padStart(2, '0');
    const fmtTime = min => `${fmtHour(min)}:${min % 60 === 0 ? '00' : '30'}`;
    const slotMin = s => OPEN_MIN + s * STEP;
    const toSlot = min => Math.round((min - OPEN_MIN) / STEP);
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

    // Карта занятости: occ[tableNum][slotIdx] = booking | null (шаг 30 мин)
    function buildOcc() {
        const occ = {};
        SCHEDULE_TABLES.forEach(t => occ[t.num] = new Array(SLOTS).fill(null));
        Object.values(bookingsCache).forEach(b => {
            if (!b || b.date !== currentDate || !isBlocking(b)) return;
            const start = toMin(b.time);
            const end = start + (Number(b.hours) || 1) * 60;
            for (let si = 0; si < SLOTS; si++) {
                const slotS = slotMin(si), slotE = slotS + STEP;
                if (start < slotE && end > slotS && occ[b.table]) occ[b.table][si] = b;
            }
        });
        return occ;
    }

    // Сколько слотов «уже прошло» для текущей даты (сегодня — по часам)
    function pastSlots() {
        const todayIso = toISO(new Date());
        if (currentDate === todayIso) {
            const now = new Date();
            let mins = now.getHours() * 60 + now.getMinutes();
            if (now.getHours() < 6) mins += 24 * 60; // ночной игровой день
            return Math.max(0, Math.min(SLOTS, Math.ceil((mins - OPEN_MIN) / STEP)));
        }
        return currentDate < todayIso ? SLOTS : 0;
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

    function setChip(html, cls) {
        if (!chipEl) return;
        chipEl.className = 'sch-chip' + (cls ? ' ' + cls : '');
        chipEl.innerHTML = html;
    }

    function syncFormFromCell(tableNum, slotIdx) {
        const occ = buildOcc();
        const dur = hoursSel ? Number(hoursSel.value) : 2;
        const span = Math.max(1, Math.round(dur * 60 / STEP));
        const ps = pastSlots();
        // проверка: все выбранные слоты должны быть свободны и не в прошлом
        for (let i = 0; i < span; i++) {
            const si = slotIdx + i;
            if (si >= SLOTS) { setChip('Бронь выходит за время работы клуба (до 01:00)', 'bad'); return; }
            if (occ[tableNum][si]) { setChip('Стол занят в это время', 'bad'); return; }
            if (si < ps) { setChip('Это время уже прошло', 'bad'); return; }
        }
        // синхронизация с формой
        if (dateInput) dateInput.value = currentDate;
        const wantTime = fmtTime(slotMin(slotIdx));
        if (timeSel) {
            [...timeSel.options].forEach(o => { if (o.value === wantTime) timeSel.value = wantTime; });
        }
        const selTable = document.getElementById('selectedTable');
        if (selTable) selTable.value = tableNum;
        // автовбор тарифа по столу
        const tw = SCHEDULE_TABLES.find(t => t.num === tableNum);
        if (tw) {
            const tariffEl = document.getElementById('selectedTariff');
            const priceEl = document.getElementById('selectedPrice');
            if (tariffEl && !tariffEl.value) tariffEl.value = tw.tariff;
            if (priceEl && !priceEl.value) priceEl.value = tw.tariff === 'premium' ? 650 : 550;
            document.querySelectorAll('.tariff-option').forEach(el => {
                el.classList.toggle('selected', el.onclick && el.getAttribute('onclick') &&
                    el.getAttribute('onclick').includes(`'${tw.tariff}'`));
            });
        }
        // подсветка кнопки стола в форме (если есть)
        document.querySelectorAll('.table-option').forEach(el => {
            const n = el.querySelector('.table-number');
            el.classList.toggle('selected', n && Number(n.textContent) === tableNum && !el.classList.contains('disabled'));
        });
        if (typeof window.checkAvailability === 'function') window.checkAvailability();
        setChip(`<b>№${tableNum} · ${tw ? tw.name : ''}</b> · ${fmtTime(slotMin(slotIdx))}–${fmtTime(slotMin(slotIdx) + dur * 60)}`, 'ok');
        render();
    }

    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const occ = buildOcc();
        const sel = currentSelection();
        const ps = pastSlots();

        let html = '<div class="bg-grid">';

        // Верхняя строка: угол + шкала времени (подпись на каждом часу)
        html += '<div class="bg-corner">стол ↓</div>';
        for (let si = 0; si < SLOTS; si++) {
            const label = si % 2 === 0 ? fmtHour(slotMin(si)) : '';
            const night = slotMin(si) >= 24 * 60;
            html += `<div class="bg-hour${night ? ' nd' : ''}">${label}</div>`;
        }

        // Строки столов
        SCHEDULE_TABLES.forEach(tw => {
            html += `<div class="bg-table">` +
                `<span class="bg-ball" style="--ball:${tw.color}"><i>${tw.num}</i></span>` +
                `<span class="bg-tinfo"><span class="bg-num">№${tw.num}</span><span class="bg-name">${tw.name}</span></span></div>`;
            for (let si = 0; si < SLOTS; si++) {
                const b = occ[tw.num][si];
                let cls = 'bg-cell';
                let label = '';
                if (b) {
                    cls += ' busy';
                    const bs = toMin(b.time), be = bs + (Number(b.hours) || 1) * 60;
                    if (bs >= slotMin(si) && bs < slotMin(si) + STEP) {
                        label = `<span class="bg-lbl">${fmtTime(bs)}–${fmtTime(be)}</span>`;
                    }
                } else if (si < ps) {
                    cls += ' past';
                } else if (sel && sel.table === tw.num && sel.start < slotMin(si) + STEP && sel.end > slotMin(si)) {
                    cls += ' chosen';
                } else {
                    cls += ' free';
                }
                html += `<button type="button" class="${cls}" data-t="${tw.num}" data-s="${si}" tabindex="-1" aria-label="Стол №${tw.num}, ${fmtTime(slotMin(si))}${b ? ', занято' : si < ps ? ', прошло' : ', свободно'}">${label}</button>`;
            }
        });

        html += '</div>';
        wrap.innerHTML = html;

        wrap.querySelectorAll('.bg-cell.free').forEach(cell => {
            cell.addEventListener('click', () => syncFormFromCell(Number(cell.dataset.t), Number(cell.dataset.s)));
        });
        wrap.querySelectorAll('.bg-cell.busy').forEach(cell => {
            cell.addEventListener('click', () => setChip('Этот стол занят — выберите свободный', 'bad'));
        });
    }

    // Легенда статусов
    if (legendEl) {
        legendEl.innerHTML =
            '<span><i class="sw sw-free"></i>свободно</span>' +
            '<span><i class="sw sw-busy"></i>занято</span>' +
            '<span><i class="sw sw-sel"></i>ваш выбор</span>' +
            '<span><i class="sw sw-past"></i>прошло</span>';
    }
    if (chipEl) setChip('Кликните по свободной ячейке — бронь появится здесь');

    // перерисовка при смене времени/длительности в форме
    [timeSel, hoursSel].forEach(el => el && el.addEventListener('change', render));

    render();
})();
