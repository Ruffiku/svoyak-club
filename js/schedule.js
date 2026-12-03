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

function shiftDay(delta) {
    const d = fromISO(currentDate);
    d.setDate(d.getDate() + delta);
    const iso = toISO(d);
    const todayIso = toISO(new Date());
    const maxD = new Date(); maxD.setDate(maxD.getDate() + 30);
    if (iso < todayIso || iso > toISO(maxD)) return;
    currentDate = iso;
    if (dateInput) dateInput.value = iso; // ← Это уже есть
    render();
    // ↓ ДОБАВЬТЕ ЭТИ СТРОКИ для синхронизации
    if (typeof window.checkAvailability === 'function') {
        window.checkAvailability();
    }
    if (typeof window.__dpUpdateHint === 'function') {
        window.__dpUpdateHint();
    }
}
    
    function render() {
        if (schDateEl) schDateEl.textContent = fmtDateRu(currentDate);
        const sel = currentSelection();
        const range = CLOSE_MIN - OPEN_MIN; // общая длительность шкалы в минутах
        const pct = min => ((min - OPEN_MIN) / range * 100).toFixed(3);

        // Собираем брони на выбранный день, склеиваем смежные/пересекающиеся
        const dayBookings = Object.values(bookingsCache)
            .filter(b => b && b.date === currentDate && isBlocking(b) && SCHEDULE_TABLES.some(t => t.num === Number(b.table)))
            .map(b => {
                const s = Math.max(OPEN_MIN, toMin(b.time));
                const e = Math.min(CLOSE_MIN, toMin(b.time) + (Number(b.hours) || 1) * 60);
                return { table: Number(b.table), start: s, end: e };
            })
            .filter(b => b.end > b.start)
            .sort((a, b) => a.table - b.table || a.start - b.start);

        const merged = [];
        dayBookings.forEach(b => {
            const last = merged[merged.length - 1];
            if (last && last.table === b.table && b.start <= last.end) {
                last.end = Math.max(last.end, b.end);
            } else {
                merged.push({ ...b });
            }
        });

        let html = '<div class="bg-grid">';

        // Верхняя строка: угол + линейка часов
        html += '<div class="bg-corner">стол ↓</div>';
        html += '<div class="bg-ruler">';
        for (let m = OPEN_MIN; m <= CLOSE_MIN; m += 60) {
            const night = m >= 24 * 60;
            html += `<span class="bg-tick${night ? ' nd' : ''}" style="left:${pct(m)}%">${fmtHour(m)}</span>`;
        }
        html += '</div>';

        // Строки столов: одна сплошная шкала, поверх — блоки брони
        SCHEDULE_TABLES.forEach(tw => {
            html += `<div class="bg-table">` +
                `<span class="bg-tinfo"><span class="bg-num">№${tw.num}</span><span class="bg-name">${tw.name}</span></span></div>`;
            html += `<div class="bg-track">`;
            merged.filter(b => b.table === tw.num).forEach(b => {
                const left = pct(b.start), width = ((b.end - b.start) / range * 100).toFixed(3);
                html += `<span class="bg-block" style="left:${left}%;width:${width}%" title="Занято ${fmtTime(b.start)}–${fmtTime(b.end)}">${fmtTime(b.start)}–${fmtTime(b.end)}</span>`;
            });
            if (sel && sel.table === tw.num) {
                const s = Math.max(OPEN_MIN, sel.start), e = Math.min(CLOSE_MIN, sel.end);
                if (e > s) {
                    html += `<span class="bg-block chosen" style="left:${pct(s)}%;width:${((e - s) / range * 100).toFixed(3)}%" title="Ваша заявка ${fmtTime(s)}–${fmtTime(e)}">${fmtTime(s)}–${fmtTime(e)}</span>`;
                }
            }
            html += '</div>';
        });

        html += '</div>';
        wrap.innerHTML = html;
        // График только для визуала: кликов нет

        // ===== АВТО-ПОДГОНКА ПОДПИСЕЙ =====
        // Если текст не влезает в блок — показываем только время начала;
        // если и оно не влезает — убираем подпись совсем.
        // Полный интервал остаётся в title (тултипе при наведении).
        wrap.querySelectorAll('.bg-block').forEach(el => {
            if (el.scrollWidth <= el.clientWidth) return; // влезает — ничего не делаем
            const m = (el.getAttribute('title') || '').match(/(\d{2}:\d{2})–/);
            el.textContent = m ? m[1] : '';
            if (el.scrollWidth > el.clientWidth) el.textContent = '';
        });
    }

    // Легенда статусов
    if (legendEl) {
        legendEl.innerHTML =
            '<span><i class="sw sw-free"></i>свободно</span>' +
            '<span><i class="sw sw-busy"></i>занято</span>';
    }
    if (chipEl) setChip('');

    // перерисовка при смене времени/длительности в форме
    [timeSel, hoursSel].forEach(el => el && el.addEventListener('change', render));

    render();
})();
