// ===== ОСНОВНАЯ ЛОГИКА ГЛАВНОЙ СТРАНИЦЫ =====
        // Firebase инициализирован в js/firebase-config.js


        const galleryContainer = document.getElementById('galleryContainer');
        for (let i = 1; i <= 40; i++) {
            const img = document.createElement('img');
            img.src = `gallery/${i}.jpg`;
            img.alt = `Фото ${i}`;
            img.loading = 'lazy';
            img.onerror = function() { this.style.display = 'none'; };
            galleryContainer.appendChild(img);
        }

        function toggleCard(el) {
            if (window.innerWidth <= 768) {
                el.classList.toggle('expanded');
            }
        }

        function openModal(name) {
            document.getElementById(name + 'Modal').classList.add('active');
            if (name === 'booking') Turnstile.init();
            document.body.style.overflow = 'hidden';
            if (name === 'contacts') {
                const v = document.getElementById('clubVideo');
                if (v) {
                    v.currentTime = 0;
                    v.play().catch(() => {});
                }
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
    
    // Умное позиционирование курсора
    let newPos = cursorPos;
    if (oldLen > formatted.length) {
        // При удалении символов
        newPos = Math.max(0, cursorPos - (oldLen - formatted.length));
        // Если курсор на скобке или тире - сдвигаем назад
        const charAtPos = formatted.charAt(newPos);
        if (charAtPos === '(' || charAtPos === ')' || charAtPos === '-' || charAtPos === '+') {
            newPos = Math.max(0, newPos - 1);
        }
    } else if (oldLen < formatted.length) {
        // При добавлении символов
        newPos = cursorPos + (formatted.length - oldLen);
    }
    
    input.setSelectionRange(newPos, newPos);
}

        // ===== ВЫБОР ТАРИФА И СТОЛА =====
        const tableConfig = {
            standard: [1, 2, 3],
            premium: [4],
            pool: [5, 6]
        };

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
                // VIP - один стол, автоматически
                document.getElementById('selectedTable').value = tables[0];
                selector.innerHTML = `<div class="table-option selected" style="cursor:default;">
                    <div class="table-number">${tables[0]}</div>
                    <div class="table-label">VIP</div>
                </div>`;
                selector.classList.add('visible');
            } else {
                // Несколько столов - показать выбор
                tables.forEach(tableNum => {
                    const tableEl = document.createElement('div');
                    tableEl.className = 'table-option';
                    tableEl.innerHTML = `
                        <div class="table-number">${tableNum}</div>
                        <div class="table-label">${tariff === 'standard' ? 'Русский' : 'Американский'}</div>
                    `;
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

        // ===== ВЫБОР ДАТЫ: стрелки ‹ › + выбор в списке =====
        (function initDatePicker() {
            const input = document.getElementById('bookingDate');
            if (!input) return;

            const toISO = d => {
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${d.getFullYear()}-${m}-${day}`;
            };
            const fromISO = s => {
                const [y, mo, d] = s.split('-').map(Number);
                return new Date(y, mo - 1, d);
            };
            const MIN_DATE = toISO(new Date());               // сегодня
            const MAX_D = new Date(); MAX_D.setDate(MAX_D.getDate() + 30);
            const MAX_DATE = toISO(MAX_D);                    // +30 дней
            input.min = MIN_DATE;
            input.max = MAX_DATE;

            const shiftDay = delta => {
                let d;
                if (input.value && !isNaN(Date.parse(input.value))) {
                    d = fromISO(input.value);
                } else {
                    d = new Date();
                }
                d.setDate(d.getDate() + delta);
                const iso = toISO(d);
                if (iso < MIN_DATE || iso > MAX_DATE) return; // не выходим за пределы бронирования
                input.value = iso;
                updateHint();
                checkAvailability();
            };

            const prevBtn = document.getElementById('dpPrev');
            const nextBtn = document.getElementById('dpNext');
            if (prevBtn) prevBtn.addEventListener('click', () => shiftDay(-1));
            if (nextBtn) nextBtn.addEventListener('click', () => shiftDay(1));

            // выбор даты через стандартный список/календарь браузера
            input.addEventListener('change', () => { updateHint(); checkAvailability(); });

            // подсказка дня недели под полем
            const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
            const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
            const hint = document.getElementById('dpWeekdays');
            function updateHint() {
                if (!hint) return;
                if (!input.value) { hint.textContent = ''; return; }
                const d = fromISO(input.value);
                const today = toISO(new Date());
                const tomorrow = (() => { const t = new Date(); t.setDate(t.getDate() + 1); return toISO(t); })();
                const label = input.value === today ? 'сегодня' : input.value === tomorrow ? 'завтра' : WEEKDAYS[d.getDay()];
                hint.textContent = `${label}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
            }
            window.__dpUpdateHint = updateHint;
            updateHint();
        })();

        // ===== ПРОВЕРКА ДОСТУПНОСТИ =====
        function timeToMinutes(time) {
            const [h, m] = String(time).split(':').map(Number);
            let min = h * 60 + m;
            if (min < 6 * 60) min += 24 * 60; // ночное время (после полуночи) — «следующий день»
            return min;
        }

        // Статусы-«заглушки» не блокируют стол (отклонённые = удалённые, можно пересоздать)
        const NON_BLOCKING_STATUSES = ['rejected', 'cancelled', 'completed', 'archived'];

        function isBookingActive(b) {
            return !b.status || !NON_BLOCKING_STATUSES.includes(b.status);
        }

        // Автогенерация списка времени: 14:00 … 23:30, 00:00 … 02:30 (шаг 30 мин)
        (function fillTimeSelect() {
            const sel = document.getElementById('bookingTime');
            if (!sel) return;
            for (let m = 14 * 60; m <= 26 * 60 - 30; m += 30) {
                const hh = String(Math.floor(m / 60) % 24).padStart(2, '0');
                const mm = m % 60 === 0 ? '00' : '30';
                const opt = document.createElement('option');
                opt.value = `${hh}:${mm}`;
                opt.textContent = `${hh}:${mm}`;
                sel.appendChild(opt);
            }
        })();

        // Статус конфликтующей брони для стола (по текущему выбранному времени)
        function bookingStatusOf(tableNum) {
            const date = document.querySelector('input[name="date"]').value;
            const time = document.querySelector('select[name="time"]').value;
            const hours = parseFloat(document.querySelector('select[name="hours"]').value);
            if (!date || !time) return null;
            const newStart = timeToMinutes(time);
            const newEnd = newStart + hours * 60;
            let st = null;
            Object.values(lastBookingsCache).forEach(booking => {
                if (booking.table === tableNum && booking.date === date && isBookingActive(booking)) {
                    const bs = timeToMinutes(booking.time);
                    const be = bs + (Number(booking.hours) || 1) * 60;
                    if (newStart < be && newEnd > bs) {
                        st = booking.status || 'pending';
                    }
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
            if (!Security.canQuery('checkAvailability', 20, 10000)) return; // троттлинг флуда
            
            const newStart = timeToMinutes(time);
            const newEnd = newStart + hours * 60;
            
            db.ref('bookings').once('value')
                .then(snap => {
                    const bookings = snap.val() || {};
                    const tables = tableConfig[tariff];
                    
                    tables.forEach(tableNum => {
                        const tableEl = document.querySelector(`.table-option:nth-child(${tables.indexOf(tableNum) + 1})`);
                        if (!tableEl) return;
                        
                        let isOccupied = false;
                        Object.values(bookings).forEach(booking => {
                            if (booking.table === tableNum && booking.date === date && isBookingActive(booking)) {
                                const bookStart = timeToMinutes(booking.time);
                                const bookEnd = bookStart + (Number(booking.hours) || 1) * 60;
                                if (newStart < bookEnd && newEnd > bookStart) {
                                    isOccupied = true;
                                }
                            }
                        });
                        
                        const isAdminBlocked = isOccupied && bookingStatusOf(tableNum) === 'confirmed';
                        const isPendingMine = isOccupied && bookingStatusOf(tableNum) === 'pending';
                        tableEl.classList.toggle('disabled', isAdminBlocked);
                        tableEl.classList.toggle('table-pending', isPendingMine && !isAdminBlocked);
                        if (isAdminBlocked) {
                            tableEl.classList.remove('selected');
                            if (parseInt(document.getElementById('selectedTable').value) === tableNum) {
                                document.getElementById('selectedTable').value = '';
                            }
                        }
                    });
                });
        }

        // ===== КЭШ БРОНЕЙ + ЖИВАЯ СИНХРОНИЗАЦИЯ С FIREBASE =====
        let lastBookingsCache = {};
        db.ref('bookings').on('value', snap => {
            lastBookingsCache = snap.val() || {};
            // при любом изменении в админке пересчитываем доступность столов
            checkAvailability();
        });

        function submitBooking(e) {
            e.preventDefault();
            const form = e.target;
            const formData = new FormData(form);

            // Защита от ботов: сначала подтверждение «не бот», потом проверка лимита
            Turnstile.verify().then(ok => {
                if (!ok) return;
                const guard = Security.guardSubmit('booking', 15000);
                if (!guard.ok) { showToast(`⏳ Слишком много заявок. Подождите ${guard.wait} сек.`); return; }
                doSubmitBooking(form, formData);
            });
        }

        function doSubmitBooking(form, formData) {
            
            if (!document.getElementById('selectedTariff').value) {
                showToast('⚠️ Выберите тариф');
                return;
            }
            if (!document.getElementById('selectedTable').value) {
                showToast('⚠️ Выберите стол');
                return;
            }
            
            // Финальная проверка доступности
            const date = formData.get('date');
            const time = formData.get('time');
            const hours = parseFloat(formData.get('hours'));
            const table = parseInt(document.getElementById('selectedTable').value);
            const newStart = timeToMinutes(time);
            const newEnd = newStart + hours * 60;
            
            db.ref('bookings').once('value')
                .then(snap => {
                    const bookings = snap.val() || {};
                    let isOccupied = false;
                    
                    Object.values(bookings).forEach(booking => {
                        if (booking.table === table && booking.date === date && isBookingActive(booking)) {
                            const bookStart = timeToMinutes(booking.time);
                            const bookEnd = bookStart + (Number(booking.hours) || 1) * 60;
                            if (newStart < bookEnd && newEnd > bookStart) {
                                isOccupied = true;
                            }
                        }
                    });
                    
                    if (isOccupied) {
                        showToast('❌ Этот стол уже занят на выбранное время');
                        return;
                    }
                    
                    const data = {
                        id: 'BK-' + Date.now().toString(36).toUpperCase(), // читаемый ID для админ-панели
                        status: 'pending', // без статуса админ не сможет принять/отклонить бронь
                        phone: formData.get('phone').trim(),
                        date: date,
                        time: time,
                        tariff: formData.get('tariff'),
                        table: table,
                        price: parseInt(formData.get('price')),
                        hours: hours,
                        comment: formData.get('comment').trim(),
                        createdAt: new Date().toISOString()
                    };
                    
                    const btn = document.getElementById('bookingSubmitBtn');
                    btn.disabled = true;
                    btn.textContent = 'Отправка...';
                    
                    return Booking.submit(data);
                })
                .then(() => {
                    form.reset();
                    document.querySelectorAll('.tariff-option').forEach(opt => opt.classList.remove('selected'));
                    document.getElementById('selectedTariff').value = '';
                    document.getElementById('selectedTable').value = '';
                    document.getElementById('tableSelector').classList.remove('visible');
                    showToast('✅ Заявка отправлена! Мы перезвоним.');
                    closeModal('booking');
                    const btn = document.getElementById('bookingSubmitBtn');
                    btn.disabled = false;
                    btn.textContent = 'Забронировать';
                })
                .catch(err => {
                    console.error(err);
                    showToast('❌ Ошибка. Попробуйте ещё раз.');
                    const btn = document.getElementById('bookingSubmitBtn');
                    btn.disabled = false;
                    btn.textContent = 'Забронировать';
                });
        }

        function showToast(message) {
            const toast = document.getElementById('toast');
            toast.textContent = message;
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 3000);
        }

        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    overlay.classList.remove('active');
                    document.body.style.overflow = '';
                    const video = document.querySelector('.modal-video video');
                    if (video) video.pause();
                }
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal-overlay.active').forEach(m => {
                    m.classList.remove('active');
                });
                document.body.style.overflow = '';
                const video = document.querySelector('.modal-video video');
                if (video) video.pause();
            }
        });

        // ===== АНИМАЦИЯ СЛОГАНА (мобильная версия) =====
        (function() {
            const sloganEl = document.querySelector('.hero-slogan');
            const words = ['ИГРАЙ', 'ПОБЕЖДАЙ', 'ОТДЫХАЙ'];
            const fullText = 'ИГРАЙ. ОТДЫХАЙ. ПОБЕЖДАЙ.';
            const mq = window.matchMedia('(max-width: 768px)');
            let currentWord = 0;
            let intervalId = null;

            function startAnimation() {
                if (intervalId) return;
                currentWord = 0;
                sloganEl.innerHTML = words[0];
                sloganEl.style.opacity = '1';
                intervalId = setInterval(() => {
                    currentWord = (currentWord + 1) % words.length;
                    sloganEl.style.opacity = '0';
                    setTimeout(() => {
                        sloganEl.innerHTML = words[currentWord];
                        sloganEl.style.opacity = '1';
                    }, 300);
                }, 1500);
            }

            function stopAnimation() {
                if (intervalId) {
                    clearInterval(intervalId);
                    intervalId = null;
                }
                sloganEl.innerHTML = fullText;
                sloganEl.style.opacity = '1';
            }

            function handleMediaChange(e) {
                if (e.matches) {
                    startAnimation();
                } else {
                    stopAnimation();
                }
            }

            mq.addEventListener('change', handleMediaChange);

            if (mq.matches) {
                startAnimation();
            } else {
                stopAnimation();
            }
        })();
    

        // ===== ПРИМЕНЕНИЕ КОНТЕНТА ИЗ FIREBASE (редактируется в админке) =====
        (function applySiteContent() {
            const setText = (sel, txt) => { const el = document.querySelector(sel); if (el && txt) el.textContent = txt; };
            const setHTML = (sel, html) => { const el = document.querySelector(sel); if (el && html) el.innerHTML = Security.clean(html); };
            db.ref('content').once('value').then(snap => {
                const c = snap.val();
                if (!c) return;
                if (c.site) {
                    setText('.hero-slogan', c.site.slogan);
                    document.title = (c.site.name ? c.site.name + ' — ' : '') + 'Бильярдный клуб';
                }
                if (c.hero) {
                    const btns = document.querySelectorAll('.hero-right .hero-btn');
                    if (c.hero.bookingBtn && btns[0]) btns[0].textContent = c.hero.bookingBtn;
                    if (c.hero.contactsBtn && btns[1]) btns[1].textContent = c.hero.contactsBtn;
                    if (c.hero.menuBtn && btns[2]) btns[2].textContent = c.hero.menuBtn;
                    if (c.hero.feedbackBtn) {
                        const fm = document.querySelector('.feedback-btn-mobile');
                        if (fm) fm.textContent = '📮 ' + c.hero.feedbackBtn;
                        setText('.feedback-btn .fb-text', c.hero.feedbackBtn);
                    }
                }
                if (c.contacts) {
                    setHTML('#contactAddress', c.contacts.address);
                    const ph = document.querySelector('#contactPhone'); if (ph && c.contacts.phone) { ph.textContent = c.contacts.phone; }
                    if (c.contacts.phoneRaw) { const a = document.querySelector('a[href^="tel:"]'); if (a) a.href = 'tel:' + c.contacts.phoneRaw; }
                    setHTML('#contactHours', c.contacts.hours);
                }
                if (c.footer) {
                    setText('.footer-copy', c.footer.copy);
                    setText('.footer-tagline', c.footer.tagline);
                }
            }).catch(() => {});
        })();

        // ===== ВХОД В АДМИНКУ: окошко с паролем (шестеренка в футере) =====
        const ADMIN_PASS_HASH = '1b2affe7d6105a77316671bf5535349c1398b7dc05df0b8577d79a39cff2db17'; // sha256('svoyak2026')
        function sha256Hex(text) {
            return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
                .then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''));
        }
        document.getElementById('adminGearBtn').addEventListener('click', () => {
            document.getElementById('adminPassModal').classList.add('active');
            document.body.style.overflow = 'hidden';
            setTimeout(() => document.getElementById('adminPassInput').focus(), 100);
        });
        function closeAdminPass() {
            document.getElementById('adminPassModal').classList.remove('active');
            document.body.style.overflow = '';
        }
        async function checkAdminPass() {
            const input = document.getElementById('adminPassInput').value;
            if (!input) return;
            const btn = document.getElementById('adminPassBtn');
            btn.disabled = true; btn.textContent = 'Проверка...';
            try {
                let expected = ADMIN_PASS_HASH;
                try {
                    const snap = await db.ref('config/adminPassHash').once('value');
                    if (snap.val()) expected = snap.val();
                } catch (e) { /* fallback на константу */ }
                if (await sha256Hex(input) === expected) {
                    sessionStorage.setItem('admin_auth', 'true');
                    location.href = 'admin.html';
                } else {
                    const err = document.getElementById('adminPassError');
                    err.style.display = 'block';
                    setTimeout(() => err.style.display = 'none', 3000);
                }
            } finally {
                btn.disabled = false; btn.textContent = 'Войти';
            }
        }
// ===== ПОЛНОЭКРАННАЯ ГАЛЕРЕЯ В КОНТАКТАХ =====
(function() {
    const gallery = document.getElementById('galleryContainer');
    if (!gallery) return;
    
    // Создаем модальное окно для полноэкранного просмотра
    const fullscreenModal = document.createElement('div');
    fullscreenModal.className = 'modal-overlay fullscreen-gallery-modal';
    fullscreenModal.innerHTML = `
        <div class="modal" style="max-width:95vw;max-height:95vh;padding:0;background:rgba(0,0,0,0.95);">
            <button class="modal-close" onclick="this.closest('.modal-overlay').classList.remove('active');document.body.style.overflow='';">✕</button>
            <img id="fullscreenImg" style="width:100%;height:auto;max-height:90vh;object-fit:contain;border-radius:12px;">
        </div>
    `;
    document.body.appendChild(fullscreenModal);
    
    // Делаем картинки кликабельными
    gallery.addEventListener('click', (e) => {
        if (e.target.tagName === 'IMG') {
            document.getElementById('fullscreenImg').src = e.target.src;
            fullscreenModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    });
})();
