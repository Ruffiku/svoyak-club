const ADMIN_SECTIONS = [
    { id: 'orders', label: '📦 Заказы' },
    { id: 'menu', label: '📋 Меню' },
    { id: 'tariffs', label: '💰 Тарифы' },
    { id: 'content', label: '📝 Контент' },
];

let currentSection = 'orders';

document.addEventListener('DOMContentLoaded', () => {
    loadFromStorage();
    renderSidebar();
    renderSection('orders');
    // Проверяем новые заказы каждые 5 секунд
    setInterval(() => {
        if (currentSection === 'orders') renderSection('orders');
    }, 5000);
});

function renderSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    sidebar.innerHTML = '';
    ADMIN_SECTIONS.forEach(s => {
        const btn = document.createElement('button');
        btn.textContent = s.label;
        btn.dataset.section = s.id;
        if (s.id === currentSection) btn.classList.add('active');
        btn.addEventListener('click', () => {
            document.querySelectorAll('.admin-sidebar button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderSection(s.id);
        });
        sidebar.appendChild(btn);
    });
}

function renderSection(id) {
    currentSection = id;
    const content = document.getElementById('adminContent');
    content.innerHTML = '';

    switch (id) {
        case 'orders': renderOrdersSection(content); break;
        case 'menu': renderMenuSection(content); break;
        case 'tariffs': renderTariffsSection(content); break;
        case 'content': renderContentSection(content); break;
    }
}

// ===== ЗАКАЗЫ =====
function renderOrdersSection(container) {
    const h2 = document.createElement('h2');
    h2.textContent = 'Заказы';
    container.appendChild(h2);

    const orders = getOrders();

    if (orders.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'admin-card';
        empty.style.textAlign = 'center';
        empty.style.padding = '60px 20px';
        empty.innerHTML = '<div style="font-size:48px;margin-bottom:16px;">📭</div><p style="color:var(--c-text-dim);font-size:16px;">Заказов пока нет</p>';
        container.appendChild(empty);
        return;
    }

    // Фильтры
    const filters = document.createElement('div');
    filters.className = 'order-filters';
    filters.style.cssText = 'display:flex;gap:10px;margin-bottom:24px;flex-wrap:wrap;';

    const filterBtns = [
        { label: 'Все', status: 'all' },
        { label: '⏳ Ожидают', status: 'pending' },
        { label: '✅ Принятые', status: 'accepted' },
        { label: '❌ Отклонённые', status: 'rejected' },
    ];

    filterBtns.forEach(f => {
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.textContent = f.label;
        btn.dataset.status = f.status;
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderOrdersList(container, orders, f.status);
        });
        if (f.status === 'all') btn.classList.add('active');
        filters.appendChild(btn);
    });

    container.appendChild(filters);

    const listContainer = document.createElement('div');
    listContainer.id = 'ordersListContainer';
    container.appendChild(listContainer);

    renderOrdersList(container, orders, 'all');
}

function renderOrdersList(container, orders, status) {
    const listContainer = document.getElementById('ordersListContainer');
    if (!listContainer) return;
    listContainer.innerHTML = '';

    const filtered = status === 'all' ? orders : orders.filter(o => o.status === status);
    // Сначала pending, потом по дате (новые сверху)
    filtered.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return new Date(b.date) - new Date(a.date);
    });

    filtered.forEach(order => {
        const card = document.createElement('div');
        card.className = 'admin-card order-card';
        card.dataset.orderId = order.id;

        const statusClass = order.status === 'pending' ? 'status-pending' :
                           order.status === 'accepted' ? 'status-accepted' : 'status-rejected';
        const statusText = order.status === 'pending' ? '⏳ Ожидает' :
                          order.status === 'accepted' ? '✅ Принят' : '❌ Отклонён';

        const date = new Date(order.date);
        const dateStr = date.toLocaleString('ru-RU', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });

        let itemsHtml = '';
        order.items.forEach(item => {
            itemsHtml += `
                <div class="order-item-row">
                    <span>${item.name}</span>
                    <span>${item.qty} × ${item.price} ₽</span>
                    <span><strong>${item.qty * item.price} ₽</strong></span>
                </div>
            `;
        });

        card.innerHTML = `
            <div class="order-header">
                <div>
                    <div class="order-id">${order.id}</div>
                    <div class="order-date">${dateStr}</div>
                </div>
                <div class="order-status ${statusClass}">${statusText}</div>
            </div>
            <div class="order-customer">
                <div><strong>👤 ${order.customer.name}</strong></div>
                <div>📞 <a href="tel:${order.customer.phone}">${order.customer.phone}</a></div>
                ${order.customer.table ? `<div>🎱 Стол: ${order.customer.table}</div>` : ''}
                ${order.customer.comment ? `<div>💬 ${order.customer.comment}</div>` : ''}
            </div>
            <div class="order-items">
                ${itemsHtml}
            </div>
            <div class="order-total">
                <span>Итого:</span>
                <span>${order.total.toLocaleString('ru-RU')} ₽</span>
            </div>
            ${order.status === 'pending' ? `
                <div class="order-actions">
                    <button class="btn-accept" data-id="${order.id}">✅ Принять</button>
                    <button class="btn-reject" data-id="${order.id}">❌ Отклонить</button>
                </div>
            ` : ''}
        `;

        listContainer.appendChild(card);
    });

    // Обработчики кнопок
    listContainer.querySelectorAll('.btn-accept').forEach(btn => {
        btn.addEventListener('click', () => updateOrderStatus(btn.dataset.id, 'accepted'));
    });
    listContainer.querySelectorAll('.btn-reject').forEach(btn => {
        btn.addEventListener('click', () => updateOrderStatus(btn.dataset.id, 'rejected'));
    });
}

function updateOrderStatus(orderId, status) {
    const orders = getOrders();
    const order = orders.find(o => o.id === orderId);
    if (order) {
        order.status = status;
        saveOrders(orders);
        renderSection('orders');
        Components_toast(status === 'accepted' ? '✅ Заказ принят' : '❌ Заказ отклонён');
    }
}

function getOrders() {
    try {
        return JSON.parse(localStorage.getItem('svoyak_orders') || '[]');
    } catch (e) { return []; }
}

function saveOrders(orders) {
    localStorage.setItem('svoyak_orders', JSON.stringify(orders));
}

// Простой toast для админки
function Components_toast(msg) {
    const existing = document.getElementById('admin-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.id = 'admin-toast';
    toast.textContent = msg;
    toast.style.cssText = 'position:fixed;bottom:30px;right:30px;padding:16px 24px;background:var(--c-green);color:#fff;border-radius:var(--radius-md);font-size:14px;font-weight:600;z-index:3000;box-shadow:var(--shadow-green);animation:fadeInUp 0.4s;';
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.4s';
        setTimeout(() => toast.remove(), 400);
    }, 2500);
}

// ===== МЕНЮ (без остатков) =====
function renderMenuSection(container) {
    const h2 = document.createElement('h2');
    h2.textContent = 'Редактирование меню';
    container.appendChild(h2);

    MENU_DATA.forEach((cat, catIdx) => {
        const card = document.createElement('div');
        card.className = 'admin-card';

        const h3 = document.createElement('h3');
        h3.textContent = `${cat.icon} ${cat.name}`;
        card.appendChild(h3);

        const table = document.createElement('table');
        table.className = 'admin-table';
        table.innerHTML = `<thead><tr><th>Код</th><th>Наименование</th><th>Цена (₽)</th><th>Фото</th></tr></thead>`;
        const tbody = document.createElement('tbody');

        cat.items.forEach((item, itemIdx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><input type="text" value="${item.code}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="code"></td>
                <td><input type="text" value="${item.name}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="name"></td>
                <td><input type="number" value="${item.price}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="price"></td>
                <td><input type="text" value="${item.image || ''}" data-cat="${catIdx}" data-idx="${itemIdx}" data-field="image" placeholder="pepperoni.jpg"></td>
            `;
            tbody.appendChild(tr);
        });

        table.appendChild(tbody);
        card.appendChild(table);

        const saveBtn = document.createElement('button');
        saveBtn.className = 'btn-save';
        saveBtn.textContent = '💾 Сохранить категорию';
        saveBtn.style.marginTop = '16px';
        saveBtn.addEventListener('click', () => saveMenuCategory(catIdx));
        card.appendChild(saveBtn);

        container.appendChild(card);
    });
}

function saveMenuCategory(catIdx) {
    const inputs = document.querySelectorAll(`[data-cat="${catIdx}"]`);
    inputs.forEach(input => {
        const itemIdx = parseInt(input.dataset.idx);
        const field = input.dataset.field;
        let value = input.value;
        if (field === 'price') value = parseInt(value) || 0;
        MENU_DATA[catIdx].items[itemIdx][field] = value;
    });
    saveToStorage();
    Components_toast('✅ Категория сохранена');
}

// ===== ТАРИФЫ =====
function renderTariffsSection(container) {
    const h2 = document.createElement('h2');
    h2.textContent = 'Редактирование тарифов';
    container.appendChild(h2);

    TARIFFS_DATA.forEach((t, idx) => {
        const card = document.createElement('div');
        card.className = 'admin-card';

        const h3 = document.createElement('h3');
        h3.textContent = t.name + (t.featured ? ' ⭐' : '');
        card.appendChild(h3);

        card.innerHTML += `
            <div class="form-group"><label>Название</label><input type="text" id="t-name-${idx}" value="${t.name}"></div>
            <div class="form-group"><label>Тип</label><input type="text" id="t-type-${idx}" value="${t.type}"></div>
            <div class="form-group"><label>Цена (₽)</label><input type="number" id="t-price-${idx}" value="${t.price}"></div>
            <div class="form-group"><label>Период</label><input type="text" id="t-period-${idx}" value="${t.period}"></div>
            <div class="form-group"><label>Хит?</label><select id="t-featured-${idx}"><option value="false" ${!t.featured ? 'selected' : ''}>Нет</option><option value="true" ${t.featured ? 'selected' : ''}>Да</option></select></div>
        `;

        const saveBtn = document.createElement('button');
        saveBtn.className = 'btn-save';
        saveBtn.textContent = '💾 Сохранить тариф';
        saveBtn.addEventListener('click', () => {
            TARIFFS_DATA[idx].name = document.getElementById(`t-name-${idx}`).value;
            TARIFFS_DATA[idx].type = document.getElementById(`t-type-${idx}`).value;
            TARIFFS_DATA[idx].price = parseInt(document.getElementById(`t-price-${idx}`).value);
            TARIFFS_DATA[idx].period = document.getElementById(`t-period-${idx}`).value;
            TARIFFS_DATA[idx].featured = document.getElementById(`t-featured-${idx}`).value === 'true';
            saveToStorage();
            Components_toast('✅ Тариф сохранён');
        });
        card.appendChild(saveBtn);
        container.appendChild(card);
    });
}

// ===== КОНТЕНТ =====
function renderContentSection(container) {
    const h2 = document.createElement('h2');
    h2.textContent = 'Редактирование контента';
    container.appendChild(h2);

    const card = document.createElement('div');
    card.className = 'admin-card';
    card.innerHTML = `
        <div class="form-group"><label>Название сайта</label><input type="text" id="c-name" value="${SITE_CONTENT.site.name}"></div>
        <div class="form-group"><label>Подзаголовок</label><input type="text" id="c-tagline" value="${SITE_CONTENT.site.tagline}"></div>
        <div class="form-group"><label>Слоган</label><input type="text" id="c-slogan" value="${SITE_CONTENT.site.slogan}"></div>
        <div class="form-group"><label>Описание</label><textarea id="c-desc">${SITE_CONTENT.site.description}</textarea></div>
        <div class="form-group"><label>Адрес</label><textarea id="c-address">${SITE_CONTENT.contacts.address.replace('<br>', '\n')}</textarea></div>
        <div class="form-group"><label>Телефон (отображение)</label><input type="text" id="c-phone" value="${SITE_CONTENT.contacts.phone}"></div>
        <div class="form-group"><label>Телефон (ссылка)</label><input type="text" id="c-phone-raw" value="${SITE_CONTENT.contacts.phoneRaw}"></div>
        <div class="form-group"><label>Часы работы</label><textarea id="c-hours">${SITE_CONTENT.contacts.hours.replace('<br>', '\n')}</textarea></div>
    `;

    const saveBtn = document.createElement('button');
    saveBtn.className = 'btn-save';
    saveBtn.textContent = '💾 Сохранить контент';
    saveBtn.addEventListener('click', () => {
        SITE_CONTENT.site.name = document.getElementById('c-name').value;
        SITE_CONTENT.site.tagline = document.getElementById('c-tagline').value;
        SITE_CONTENT.site.slogan = document.getElementById('c-slogan').value;
        SITE_CONTENT.site.description = document.getElementById('c-desc').value;
        SITE_CONTENT.contacts.address = document.getElementById('c-address').value.replace(/\n/g, '<br>');
        SITE_CONTENT.contacts.phone = document.getElementById('c-phone').value;
        SITE_CONTENT.contacts.phoneRaw = document.getElementById('c-phone-raw').value;
        SITE_CONTENT.contacts.hours = document.getElementById('c-hours').value.replace(/\n/g, '<br>');
        saveToStorage();
        Components_toast('✅ Контент сохранён');
    });
    card.appendChild(saveBtn);
    container.appendChild(card);
}

function saveToStorage() {
    try {
        localStorage.setItem('svoyak_menu', JSON.stringify(MENU_DATA));
        localStorage.setItem('svoyak_tariffs', JSON.stringify(TARIFFS_DATA));
        localStorage.setItem('svoyak_content', JSON.stringify(SITE_CONTENT));
    } catch (e) { console.error(e); }
}

function loadFromStorage() {
    try {
        const menu = localStorage.getItem('svoyak_menu');
        const tariffs = localStorage.getItem('svoyak_tariffs');
        const content = localStorage.getItem('svoyak_content');
        if (menu) {
            const parsed = JSON.parse(menu);
            parsed.forEach((cat, i) => { if (MENU_DATA[i]) MENU_DATA[i] = cat; });
        }
        if (tariffs) {
            const parsed = JSON.parse(tariffs);
            parsed.forEach((t, i) => { if (TARIFFS_DATA[i]) TARIFFS_DATA[i] = t; });
        }
        if (content) Object.assign(SITE_CONTENT, JSON.parse(content));
    } catch (e) { console.error(e); }
}