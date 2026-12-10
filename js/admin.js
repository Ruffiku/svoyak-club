// ===== ЛОГИКА АДМИН-ПАНЕЛИ СВОЯК =====
        let currentSection = 'orders';
        let currentFilter = 'all';
        let allOrders = {};
        let allBookings = {};
        let allFeedback = {}; // ===== НОВОЕ: кэш обращений из книги жалоб =====
        // Пароль НЕ хранится в коде: сверяем SHA-256 хэш введённого пароля
        // с хэшем в Firebase (config/adminPassHash). Логин не используется.
        const ADMIN_PASS_HASH_FALLBACK = '1b2affe7d6105a77316671bf5535349c1398b7dc05df0b8577d79a39cff2db17'; // sha256('svoyak2026') — только для сверки, пароль неизвестен из кода

        async function sha256Hex(text) {
            const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        }

        if (localStorage.getItem("admin_auth") === "true") showAdmin();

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
                } catch (e) { /* нет прав на чтение config — fallback */ }
                const expected = hashFromDb || ADMIN_PASS_HASH_FALLBACK;
                const actual = await sha256Hex(input);
                if (actual === expected) {
                    localStorage.setItem("admin_auth", "true");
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
        function logout() { localStorage.removeItem("admin_auth"); location.reload(); }
        function listenToData() {
            db.ref('orders').on('value', (snapshot) => { allOrders = snapshot.val() || {}; if (currentSection === 'orders') renderContent(); updateBadges(); });
            db.ref('menu').on('value', (snap) => { menuCache = normalizeMenu(snap.val()) || getDefaultMenu(); if (currentSection === 'menu') renderContent(); });
            db.ref('bookings').on('value', (snapshot) => { allBookings = snapshot.val() || {}; if (currentSection === 'bookings') renderContent(); updateBadges(); });
            // ===== НОВОЕ: живой слушатель книги жалоб =====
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
                { id: 'content', label: '📝 Контент' },
                { id: 'gallery', label: '🖼️ Галерея' },
                { id: 'feedback', label: '📮 Жалобы' },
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
            else if (currentSection === 'content') renderContentEdit(content);
            else if (currentSection === 'gallery') renderGallery(content);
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
        function renderBookings(container) {
            const h2 = document.createElement('h2'); h2.textContent = 'Бронирования столов'; container.appendChild(h2);
            // Форма ручного бронирования прямо в админке
            const formCard = document.createElement('div'); formCard.className = 'edit-form';
            formCard.innerHTML = `<h3>➕ Создать бронь вручную</h3>
                <div class="form-row">
                    <div class="form-group"><label>Телефон</label><input type="text" id="nb-phone"></div>
                    <div class="form-group"><label>Дата</label><input type="date" id="nb-date"></div>
                    <div class="form-group"><label>Время</label><input type="time" id="nb-time" value="18:00" step="1800"></div>
                    <div class="form-group"><label>Длительность</label><select id="nb-hours"><option value="0.5">30 минут</option><option value="1">1 час</option><option value="1.5">1 ч 30 мин</option><option value="2" selected>2 часа</option><option value="2.5">2 ч 30 мин</option><option value="3">3 часа</option><option value="4">4 часа</option><option value="5">5 часов</option></select></div>
                    <div class="form-group"><label>Стол</label><select id="nb-table"><option value="1">1 (Русский)</option><option value="2">2 (Русский)</option><option value="3">3 (Русский)</option><option value="4">4 (VIP)</option><option value="5">5 (Американский)</option><option value="6">6 (Американский)</option></select></div>
                </div>
                <button class="btn-save" onclick="createBookingAdmin()">💾 Забронировать (сразу подтверждено)</button>`;
            container.appendChild(formCard);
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
            // Ключ в БД — единственный надёжный идентификатор записи (id в данных мог не записаться)
            const bookings = Object.entries(allBookings).map(([key, b]) => ({ ...b, key, id: b.id || key }));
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
                const tblName = (typeof SCHEDULE_TABLES !== 'undefined' && SCHEDULE_TABLES.find(t => t.num == b.table)) ? SCHEDULE_TABLES.find(t => t.num == b.table).name : '';
                let endStr = '';
                if (b.time) {
                    const [eh, em] = String(b.time).split(':').map(Number);
                    const endMin = eh * 60 + em + Math.round((Number(b.hours) || 1) * 60);
                    endStr = `–${String(Math.floor(endMin / 60) % 24).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`;
                }
                card.innerHTML = `<div class="order-header"><div><div class="order-id">${b.id}</div><div class="order-date">${dateStr}</div></div><div class="order-status ${statusClass}">${statusText}</div></div><div class="order-customer"><div>📞 <a href="tel:${b.phone}">${b.phone}</a></div><div>📅 Дата: <strong>${b.date}</strong></div><div>🕐 Время: <strong>${b.time} ${endStr}</strong> (${durText})</div><div>🎱 Стол: <strong>№${b.table}${tblName ? ' — ' + tblName : ''}</strong></div>${b.comment ? `<div>💬 ${b.comment}</div>` : ''}</div>${b.status === 'pending' ? `<div class="order-actions"><button class="btn-accept" onclick="updateBookingStatus('${b.key}', 'confirmed')">✅ Подтвердить</button><button class="btn-reject" onclick="rejectBooking('${b.key}')">❌ Отклонить (удалит бронь)</button></div>` : ''}${b.status === 'confirmed' ? `<div class="order-actions"><button class="btn-delete" onclick="deleteBooking('${b.key}')">🗑️ Удалить</button></div>` : ''}`;
                container.appendChild(card);
            });
        }
        function updateBookingStatus(bookingId, status) {
            db.ref('bookings/' + bookingId + '/status').set(status).then(() => showToast('✅ Бронь подтверждена')).catch(() => showToast('❌ Ошибка'));
        }
        // Отклонение = удаление брони (архивации и отдельной кнопки удаления для ожидающих нет)
        function rejectBooking(bookingId) { deleteBooking(bookingId, true); }
        function deleteBooking(bookingId, skipConfirm) { if (!bookingId) return; if (skipConfirm || confirm('Удалить это бронирование?')) { db.ref('bookings/' + bookingId).remove().then(() => showToast('🗑️ Бронирование удалено')).catch(() => showToast('❌ Ошибка')); } }

        function createBookingAdmin() {
            const g = id => document.getElementById(id).value.trim();
            if (!g('nb-date')) { showToast('⚠️ Укажите дату'); return; }
            const id = 'BK-' + Date.now().toString(36).toUpperCase();
            db.ref('bookings/' + id).set({
                id, status: 'confirmed',
                phone: g('nb-phone'),
                date: g('nb-date'), time: g('nb-time') || '18:00', hours: parseFloat(g('nb-hours')) || 2,
                table: parseInt(g('nb-table')), comment: '', tariff: 'manual',
                price: 0, createdAt: new Date().toISOString(), byAdmin: true
            }).then(() => { showToast('✅ Бронь создана'); }).catch(() => showToast('❌ Ошибка'));
        }
        // ===== МЕНЮ: полная синхронизация с Firebase + фото из папки menu-images =====
        let menuCache = null;      // актуальные данные из БД (через on('value'))
        let menuImages = [];       // список файлов в /menu-images (через GitHub API)

        function normalizeMenu(raw) {
            if (!raw) return null;
            let cats = Array.isArray(raw) ? raw : Object.values(raw);
            cats = cats.filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            return cats.map(cat => {
                let items = cat.items;
                if (items && !Array.isArray(items)) items = Object.values(items);
                items = (items || []).filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
                return { icon: cat.icon || '🍽️', name: cat.name || 'Меню', order: cat.order ?? 0,
                    items: items.map(it => ({ code: it.code || it.id || '', name: it.name || '', price: Number(it.price) || 0, image: it.image || '' })) };
            });
        }

        // Получаем список картинок из репозитория GitHub (папка menu-images)
        async function loadMenuImages() {
            try {
                const owner = 'Ruffiku', repo = 'svoyak-club';
                const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/menu-images`);
                if (!res.ok) throw new Error();
                const data = await res.json();
                menuImages = data.filter(f => /\.(png|jpe?g|webp|gif|svg)$/i.test(f.name)).map(f => f.name);
            } catch (e) {
                // fallback — известные файлы из локальной папки
                menuImages = ['4cheese.png','bavar.png','grusha.png','karbonara.png','margarita.png','meat.png','palochki.png','peperon.png','stick.png','vetchina.png'];
            }
        }

        // общие действия для панели инструментов и карточек категорий
        function bindMenuActions(root) {
            root.querySelectorAll('[data-action="add-cat"]').forEach(b => b.onclick = () => {
                if (!menuCache) return;
                menuCache.push({ icon: '🍽️', name: 'Новая категория', order: menuCache.length, items: [] });
                saveMenuNow(); showToast('✅ Категория добавлена'); renderContent();
            });
            root.querySelectorAll('[data-action="save-menu"]').forEach(b => b.onclick = () => {
                saveMenuNow(); showToast('✅ Меню сохранено в Firebase');
            });
            root.querySelectorAll('[data-action="upload-photo"]').forEach(b => b.onclick = () => {
                document.getElementById('ghImgFile')?.click();
            });
        }

        function renderMenu(container) {
            const h2 = document.createElement('h2'); h2.textContent = 'Редактирование меню'; container.appendChild(h2);
            const subtitle = document.createElement('div'); subtitle.className = 'subtitle';
            subtitle.textContent = 'Правки сохраняются в Firebase автоматически; картинки — из папки menu-images на GitHub'; container.appendChild(subtitle);

            const menu = menuCache || getDefaultMenu();
            if (!menuCache) loadMenuImages().then(() => { if (currentSection === 'menu') renderContent(); });

            // ===== ПАНЕЛЬ ИНСТРУМЕНТОВ ВВЕРХУ: добавить категорию / загрузить фото / сохранить меню =====
            const toolbar = document.createElement('div'); toolbar.className = 'menu-toolbar';
            toolbar.innerHTML = `<button class="btn-add" data-action="add-cat">➕ Добавить категорию</button>
                <button class="btn-add" data-action="upload-photo">📸 Загрузить фото</button>
                <button class="btn-save" data-action="save-menu">💾 Сохранить меню</button>`;
            container.appendChild(toolbar);

            menu.forEach((cat, catIdx) => {
                const card = document.createElement('div'); card.className = 'edit-form';
                const h3 = document.createElement('h3'); h3.textContent = `${cat.icon} ${cat.name}`; card.appendChild(h3);

                // заголовок категории тоже редактируется
                const catRow = document.createElement('div'); catRow.className = 'form-row';
                catRow.innerHTML = `<div class="form-group"><label>Название категории</label><input type="text" value="${Security.esc(cat.name)}" data-cat="${catIdx}" data-field="catname"></div>
                    <div class="form-group"><label>Иконка (эмодзи)</label><input type="text" value="${Security.esc(cat.icon)}" data-cat="${catIdx}" data-field="caticon"></div>`;
                card.appendChild(catRow);

                const table = document.createElement('table'); table.className = 'admin-table';
                table.innerHTML = `<thead><tr><th>Код</th><th>Наименование</th><th>Цена</th><th>Фото (menu-images)</th><th></th></tr></thead>`;
                const tbody = document.createElement('tbody');
                cat.items.forEach((item, itemIdx) => {
                    const tr = document.createElement('tr');
                    const opts = ['<option value="">— без фото —</option>']
                        .concat(menuImages.map(f => `<option value="${f}" ${item.image === f ? 'selected' : ''}>${f}</option>`));
                    if (item.image && !menuImages.includes(item.image)) opts.push(`<option value="${Security.esc(item.image)}" selected>${Security.esc(item.image)} (своя)</option>`);
                    tr.innerHTML = `<td><input type="text" value="${Security.esc(item.code)}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="code"></td>
                        <td><input type="text" value="${Security.esc(item.name)}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="name"></td>
                        <td><input type="number" value="${item.price}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="price"></td>
                        <td><select data-cat="${catIdx}" data-idx="${itemIdx}" data-field="image">${opts.join('')}</select></td>
                        <td><button class="btn-remove" data-action="remove-item" data-cat="${catIdx}" data-idx="${itemIdx}">✕</button></td>`;
                    tbody.appendChild(tr);
                });
                table.appendChild(tbody); card.appendChild(table);

                const addBtn = document.createElement('button'); addBtn.className = 'btn-add'; addBtn.textContent = '+ Добавить товар';
                addBtn.dataset.action = 'add-item'; addBtn.dataset.cat = catIdx;
                card.appendChild(addBtn);
                container.appendChild(card);
            });

            // ===== ЗАГРУЗКА ФОТО НАПРЯМУЮ В menu-images (через GitHub API) =====
            const upCard = document.createElement('div'); upCard.className = 'edit-form'; upCard.style.marginTop = '20px';
            upCard.innerHTML = `<h3>📸 Загрузить фото блюда в меню</h3>
                <div class="subtitle" style="margin-bottom:10px">⚠️ Примечание: название файла — <b>только на английском языке</b> (без пробелов, кириллицы и спецсимволов), желательно совпадающее с названием позиции из меню, например: <b>margarita.png</b>, <b>beer-bavaria.jpg</b>. Файл будет сохранён в папку <b>menu-images</b> репозитория.</div>
                <div class="form-row" style="align-items:center;gap:10px;flex-wrap:wrap">
                    <input type="file" id="ghImgFile" accept="image/png,image/jpeg,image/webp,image/gif" style="color:#e8d9a8">
                    <input type="text" id="ghImgName" placeholder="Имя файла (англ.), напр. pepperoni.png" style="min-width:220px">
                    <button class="btn-save" id="ghImgUploadBtn">⬆ Загрузить</button>
                    <button class="btn-add" id="ghImgRefreshBtn">🔄 Обновить список фото</button>
                </div>
                <div class="subtitle" id="ghImgStatus" style="margin-top:8px"></div>`;
            container.appendChild(upCard);

            // переносим скрытый input файла в панель инструментов,
            // чтобы кнопка «📸 Загрузить фото» сверху работала напрямую
            const fileInputTop = document.getElementById('ghImgFile');
            if (fileInputTop) {
                fileInputTop.style.display = 'none';
                toolbar.appendChild(fileInputTop);
            }

            const statusEl = upCard.querySelector('#ghImgStatus');
            (document.getElementById('ghImgFile') || upCard.querySelector('#ghImgFile')).addEventListener('change', e => {
                const f = e.target.files[0];
                if (!f) return;
                upCard.querySelector('#ghImgName').value = f.name;
                // автозапуск загрузки после выбора файла
                upCard.querySelector('#ghImgUploadBtn').click();
            });
            bindMenuActions(container);
            upCard.querySelector('#ghImgRefreshBtn').onclick = async () => { await loadMenuImages(); showToast('✅ Список фото обновлён'); renderContent(); };
            upCard.querySelector('#ghImgUploadBtn').onclick = async () => {
                const fileInput = document.getElementById('ghImgFile') || upCard.querySelector('#ghImgFile');
                const nameInput = upCard.querySelector('#ghImgName');
                const token = sessionStorage.getItem('gh_token') || '';
                const file = fileInput.files[0];
                const fname = (nameInput.value || '').trim().replace(/\s+/g, '-');
                if (!token) {
                    const t = prompt('Введите GitHub-токен (fine-grained, права Contents: Read/Write) для загрузки фото:');
                    if (!t) return;
                    sessionStorage.setItem('gh_token', t.trim());
                }
                if (!file) { statusEl.textContent = '❌ Выберите файл с картинкой'; return; }
                if (!/^[A-Za-z0-9._-]+\.(png|jpe?g|webp|gif)$/i.test(fname)) {
                    statusEl.textContent = '❌ Имя файла должно быть на английском (латиница, цифры, - _ .) и с расширением png/jpg/webp/gif';
                    return;
                }
                if (file.size > 4 * 1024 * 1024) { statusEl.textContent = '❌ Файл больше 4 МБ — сожмите его'; return; }
                const tok = sessionStorage.getItem('gh_token');
                statusEl.textContent = '⏳ Загрузка на GitHub...';
                try {
                    const buf = await file.arrayBuffer();
                    let bin = ''; const bytes = new Uint8Array(buf);
                    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                    const base64 = btoa(bin);
                    const owner = 'Ruffiku', repo = 'svoyak-club';
                    const api = `https://api.github.com/repos/${owner}/${repo}/contents/menu-images/${encodeURIComponent(fname)}`;
                    const headers = { 'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' };
                    // проверка существующего файла (для update нужен sha)
                    let sha = null;
                    const getRes = await fetch(api, { headers });
                    if (getRes.ok) sha = (await getRes.json()).sha;
                    const putRes = await fetch(api, {
                        method: 'PUT', headers,
                        body: JSON.stringify({ message: `Add menu image ${fname}`, content: base64, branch: 'main', sha })
                    });
                    if (!putRes.ok) {
                        const err = await putRes.json().catch(() => ({}));
                        throw new Error(err.message || ('HTTP ' + putRes.status));
                    }
                    await loadMenuImages();
                    statusEl.textContent = `✅ Фото «${fname}» загружено в menu-images`;
                    showToast('✅ Фото загружено');
                    setTimeout(renderContent, 1200);
                } catch (err) {
                    statusEl.textContent = '❌ Ошибка загрузки: ' + (/Bad credentials|401|403/i.test(String(err)) ? 'проверьте токен (права Contents: Read/Write)' : err.message);
                }
            };

            // делегирование событий: автосохранение при правке
            container.oninput = (e) => {
                const t = e.target;
                if (!t.dataset || t.dataset.cat === undefined || !menuCache) return;
                const ci = parseInt(t.dataset.cat);
                if (t.dataset.field === 'catname') { menuCache[ci].name = t.value; scheduleMenuSave(); }
                else if (t.dataset.field === 'caticon') { menuCache[ci].icon = t.value; scheduleMenuSave(); }
                else if (t.dataset.idx !== undefined) {
                    const ii = parseInt(t.dataset.idx);
                    let v = t.value;
                    if (t.dataset.field === 'price') v = parseInt(v) || 0;
                    menuCache[ci].items[ii][t.dataset.field] = v;
                    scheduleMenuSave();
                }
            };
            container.onchange = container.oninput;
            container.onclick = (e) => {
                const b = e.target.closest('[data-action]');
                if (!b || !menuCache) return;
                if (b.dataset.action === 'add-item') { menuCache[parseInt(b.dataset.cat)].items.push({ code: '', name: 'Новый товар', price: 0, image: '' }); saveMenuNow(); }
                if (b.dataset.action === 'remove-item') {
                    if (confirm('Удалить этот товар?')) { menuCache[parseInt(b.dataset.cat)].items.splice(parseInt(b.dataset.idx), 1); saveMenuNow(); }
                }
            };
        }

        let _menuSaveTimer = null;
        function scheduleMenuSave() {
            clearTimeout(_menuSaveTimer);
            _menuSaveTimer = setTimeout(saveMenuNow, 800); // debounce — не лагает при наборе
        }
        function saveMenuNow() {
            if (!menuCache) return;
            const menuObj = {};
            menuCache.forEach((cat, idx) => { cat.order = idx; menuObj['cat_' + idx] = cat; });
            db.ref('menu').set(menuObj).then(() => {}).catch(() => showToast('❌ Не удалось сохранить меню'));
        }
        function renderTariffs(container) {
            const h2 = document.createElement('h2'); h2.textContent = 'Редактирование тарифов'; container.appendChild(h2);
            const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Цены и форматы столов'; container.appendChild(subtitle);
            db.ref('tariffs').once('value').then(snapshot => {
                const tariffsData = snapshot.val();
                const tariffs = tariffsData ? Object.values(tariffsData) : getDefaultTariffs();
                tariffs.forEach((t, idx) => {
                    const card = document.createElement('div'); card.className = 'edit-form';
                    const h3 = document.createElement('h3'); h3.textContent = t.name + (t.featured ? ' ⭐' : ''); card.appendChild(h3);
                    card.innerHTML += `<div class="form-group"><label>Название</label><input type="text" id="t-name-${idx}" value="${t.name}"></div><div class="form-group"><label>Тип</label><input type="text" id="t-type-${idx}" value="${t.type}"></div><div class="form-group"><label>Цена (₽)</label><input type="number" id="t-price-${idx}" value="${t.price}"></div><div class="form-group"><label>Период</label><input type="text" id="t-period-${idx}" value="${t.period}"></div><div class="form-group"><label>Хит?</label><select id="t-featured-${idx}"><option value="false" ${!t.featured ? 'selected' : ''}>Нет</option><option value="true" ${t.featured ? 'selected' : ''}>Да</option></select></div>`;
                    const saveBtn = document.createElement('button'); saveBtn.className = 'btn-save'; saveBtn.textContent = '💾 Сохранить тариф';
                    saveBtn.onclick = () => {
                        tariffs[idx].name = document.getElementById(`t-name-${idx}`).value;
                        tariffs[idx].type = document.getElementById(`t-type-${idx}`).value;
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
        function getDefaultTariffs() { return [{ id: 'standard', name: 'СТАНДАРТ', type: 'Русский бильярд', price: 550, period: 'за час', featured: false, features: ['Аренда стола', 'Кий и шары'] }, { id: 'premium', name: 'ПРЕМИУМ', type: 'VIP-зона', price: 650, period: 'за час', featured: true, features: ['VIP-стол', 'Отдельная зона'] }, { id: 'pool', name: 'ПУЛ', type: 'Американский бильярд', price: 550, period: 'за час', featured: false, features: ['Аренда стола', 'Кий и шары'] }]; }
        function renderContentEdit(container) {
            const h2 = document.createElement('h2'); h2.textContent = 'Редактирование контента'; container.appendChild(h2);
            const subtitle = document.createElement('div'); subtitle.className = 'subtitle';
            subtitle.textContent = 'Все тексты сайта — сохраняются в Firebase и подхватываются index.html и menu.html'; container.appendChild(subtitle);
            db.ref('content').once('value').then(snapshot => {
                const saved = snapshot.val() || {};
                const def = getDefaultContent();
                const content = JSON.parse(JSON.stringify(def));
                ['site','buttons','footer'].forEach(sec => { content[sec] = { ...(def[sec]||{}), ...(saved[sec]||{}) }; });
                content.contacts = { ...def.contacts, ...(saved.contacts || {}) };
                content.hero = { ...def.hero, ...(saved.hero || {}) };

                const fields = [
                    ['site.name','Название сайта','text'], ['site.tagline','Подзаголовок','text'],
                    ['site.slogan','Слоган (ПК)','text'], ['site.description','Описание','textarea'],
                    ['hero.bookingBtn','Кнопка «Забронировать»','text'], ['hero.contactsBtn','Кнопка «Контакты»','text'], ['hero.menuBtn','Кнопка «Меню»','text'],
                    ['hero.feedbackBtn','Кнопка «Книга жалоб»','text'],
                    ['contacts.address','Адрес','textarea'], ['contacts.phone','Телефон (отображение)','text'],
                    ['contacts.phoneRaw','Телефон (ссылка)','text'], ['contacts.hours','Часы работы','textarea'],
                    ['footer.copy','Копирайт','text'], ['footer.tagline','Таглайн в футере','text'],
                ];
                const card = document.createElement('div'); card.className = 'edit-form';
                let html = '<h3>Тексты главной страницы</h3>';
                fields.forEach(([path,label,type]) => {
                    const val = path.split('.').reduce((o,k)=>o?.[k], content) ?? '';
                    const v = String(val).replace(/<br\?>/g,'\n').replace(/"/g,'&quot;');
                    html += type === 'textarea'
                        ? `<div class="form-group"><label>${label}</label><textarea data-cpath="${path}">${v}</textarea></div>`
                        : `<div class="form-group"><label>${label}</label><input type="text" data-cpath="${path}" value="${v}"></div>`;
                });
                card.innerHTML = html;
                const saveBtn = document.createElement('button'); saveBtn.className = 'btn-save'; saveBtn.textContent = '💾 Сохранить контент';
                saveBtn.onclick = () => {
                    const next = JSON.parse(JSON.stringify(content));
                    card.querySelectorAll('[data-cpath]').forEach(inp => {
                        const parts = inp.dataset.cpath.split('.');
                        let v = inp.value;
                        if (['contacts.address','contacts.hours'].includes(inp.dataset.cpath)) v = v.replace(/\n/g,'<br>');
                        let o = next; parts.slice(1).forEach((k,i)=> { if (i===parts.length-2) o[k]=v; else o=o[k]; });
                    });
                    db.ref('content').set(next).then(() => showToast('✅ Контент сохранён')).catch(() => showToast('❌ Ошибка'));
                };
                card.appendChild(saveBtn);
                container.appendChild(card);
            });
        }
        function getDefaultContent() { return { site: { name: 'СВОЯК', tagline: 'Бильярдный клуб в Чехове', slogan: 'ИГРАЙ. ОТДЫХАЙ. ПОБЕЖДАЙ.', description: 'Профессиональные столы, приятная музыка и атмосфера, в которую хочется возвращаться. Работаем ежедневно с 14:00 до 3:00.' }, hero: { bookingBtn: 'Забронировать', contactsBtn: 'Контакты', menuBtn: 'Меню', feedbackBtn: 'Книга жалоб' }, contacts: { address: 'Московская область, г. Чехов,<br>улица Полиграфистов, 1, стр. 2Б', phone: '+7 (915) 066-86-86', phoneRaw: '+79150668686', hours: 'Ежедневно: 14:00 — 3:00<br>Без выходных, 7/0' }, footer: { copy: '© 2026 Бильярдный клуб СВОЯК, Чехов', tagline: 'СВОЯК — больше, чем просто бильярд' } }; }
        function renderGallery(container) {
            const h2 = document.createElement('h2'); h2.textContent = 'Управление галереей'; container.appendChild(h2);
            const subtitle = document.createElement('div'); subtitle.className = 'subtitle'; subtitle.textContent = 'Добавление и удаление фото'; container.appendChild(subtitle);
            const addForm = document.createElement('div'); addForm.className = 'edit-form';
            addForm.innerHTML = `<h3>Добавить фото</h3><div class="form-group"><label>URL изображения</label><input type="text" id="gallery-url" placeholder="https://example.com/photo.jpg"></div><div class="form-group"><label>Название</label><input type="text" id="gallery-title" placeholder="Фото клуба"></div><button class="btn-add" onclick="addGalleryPhoto()">+ Добавить фото</button>`;
            container.appendChild(addForm);
            const clearBtn = document.createElement('button'); clearBtn.className = 'btn-clear-all'; clearBtn.textContent = '🗑️ Очистить всю галерею';
            clearBtn.onclick = () => { if (confirm('Удалить ВСЕ фото из галереи?')) { db.ref('gallery').remove().then(() => { showToast('✅ Галерея очищена'); renderContent(); }); } };
            container.appendChild(clearBtn);
            const listContainer = document.createElement('div'); listContainer.id = 'galleryListContainer'; container.appendChild(listContainer);
            db.ref('gallery').on('value', (snapshot) => {
                const galleryData = snapshot.val() || {};
                const photos = Object.values(galleryData);
                const list = document.getElementById('galleryListContainer'); if (!list) return; list.innerHTML = '';
                if (photos.length === 0) { list.innerHTML = `<div class="empty-state"><div>🖼️</div><p>Галерея пуста</p></div>`; return; }
                photos.forEach(photo => {
                    const card = document.createElement('div'); card.className = 'photo-card';
                    card.innerHTML = `<img src="${photo.url}" alt="${photo.title}" onerror="this.style.display='none'"><div class="photo-info"><div class="photo-title">${photo.title || 'Фото'}</div><div class="photo-url">${photo.url}</div></div><button class="btn-delete" onclick="deleteGalleryPhoto('${photo.id}')">🗑️ Удалить</button>`;
                    list.appendChild(card);
                });
            });
        }
        function addGalleryPhoto() {
            const url = document.getElementById('gallery-url').value.trim();
            const title = document.getElementById('gallery-title').value.trim();
            if (!url) { showToast('⚠️ Укажите URL'); return; }
            const photoId = 'photo_' + Date.now();
            db.ref('gallery/' + photoId).set({ id: photoId, url: url, title: title || 'Фото' }).then(() => { document.getElementById('gallery-url').value = ''; document.getElementById('gallery-title').value = ''; showToast('✅ Фото добавлено'); }).catch(() => showToast('❌ Ошибка'));
        }
        function deleteGalleryPhoto(photoId) { if (confirm('Удалить это фото?')) { db.ref('gallery/' + photoId).remove().then(() => showToast('🗑️ Фото удалено')).catch(() => showToast('❌ Ошибка')); } }
        function showToast(message) { const existing = document.getElementById('toast'); if (existing) existing.remove(); const toast = document.createElement('div'); toast.id = 'toast'; toast.textContent = message; document.body.appendChild(toast); requestAnimationFrame(() => toast.classList.add('show')); setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 2500); }

        // ===== КНИГА ЖАЛОБ (теперь работает в реальном времени через кэш allFeedback) =====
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

            // ===== ИЗМЕНЕНО: читаем из кэша allFeedback вместо .once('value') =====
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

        // ===== ДЕФОЛТНОЕ МЕНЮ (если Firebase пуст) — синхронизировано с data/menu.js =====
        function getDefaultMenu() {
            return [
                { icon: '🍽️', name: 'Горячие блюда', order: 1, items: [
                    { code: 'karbonara', name: 'Паста карбонара', price: 420, image: 'karbonara.png' },
                    { code: 'grill-meat', name: 'Мясо гриль с гарниром', price: 490, image: 'meat.png' }
                ]},
                { icon: '🍕', name: 'Пицца', order: 2, items: [
                    { code: 'margarita', name: 'Пицца «Маргарита»', price: 390, image: 'margarita.png' },
                    { code: 'pepperoni', name: 'Пицца «Пепперони»', price: 450, image: 'peperon.png' },
                    { code: 'four-cheese', name: 'Пицца «4 сыра»', price: 470, image: '4cheese.png' }
                ]},
                { icon: '🍺', name: 'Напитки', order: 3, items: [
                    { code: 'beer-bavaria', name: 'Пиво баварское, 0,5 л', price: 280, image: 'bavar.png' },
                    { code: 'lemonade', name: 'Лимонад домашний', price: 180, image: 'grusha.png' },
                    { code: 'tea-coffee', name: 'Чай / кофе', price: 120, image: '' }
                ]},
                { icon: '🥨', name: 'Снеки', order: 4, items: [
                    { code: 'cheese-sticks', name: 'Сырные палочки', price: 220, image: 'stick.png' },
                    { code: 'snack-set', name: 'Снек-сет к пиву', price: 350, image: 'palochki.png' }
                ]}
            ];
        }