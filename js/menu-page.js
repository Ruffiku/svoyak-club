// ===== СТРАНИЦА МЕНЮ: загрузка из Firebase, корзина, заказы =====
        let cart = JSON.parse(localStorage.getItem('svoyak_cart') || '[]');

        // ===== УТИЛИТЫ =====
        function esc(str) {
            return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        }

        // Приводим данные из БД к единому виду (Firebase может вернуть объект вместо массива)
        function normalizeMenu(raw) {
            if (!raw) return null;
            let cats = Array.isArray(raw) ? raw : Object.values(raw);
            cats = cats.filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            return cats.map(cat => {
                let items = cat.items;
                if (items && !Array.isArray(items)) items = Object.values(items);
                items = (items || []).filter(Boolean).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
                return {
                    icon: cat.icon || '🍽️',
                    name: cat.name || 'Меню',
                    items: items.map(it => ({
                        code: it.code || it.id || '',
                        name: it.name || '',
                        price: Number(it.price) || 0,
                        image: it.image || ''
                    }))
                };
            });
        }

        // ===== РЕНДЕР =====
        function renderMenu(menuData) {
            const container = document.getElementById('menuContainer');
            if (!menuData || menuData.length === 0) {
                container.innerHTML = '<p style="color:var(--c-text-dim);text-align:center;padding:60px 0;">Меню пока не загружено</p>';
                return;
            }
            container.innerHTML = menuData.map(cat => `
                <div class="menu-category">
                    <div class="menu-category-header">
                        <div class="menu-category-icon">${cat.icon}</div>
                        <h2>${cat.name}</h2>
                    </div>
                    <div class="menu-items-grid">
                        ${cat.items.map(item => `
                            <div class="menu-item">
                                <div class="menu-item-img">
                                    ${item.image
                                        ? `<img src="menu-images/${item.image}" alt="${esc(item.name)}" onerror="this.parentElement.innerHTML='<div class=\\'menu-item-placeholder\\'>🍽️</div>'">`
                                        : '<div class="menu-item-placeholder">🍽️</div>'}
                                </div>
                                <div class="menu-item-info">
                                    <div class="menu-item-name">${item.name}</div>
                                    <div class="menu-item-bottom">
                                        <div class="menu-item-price">${item.price} ₽</div>
                                        <button class="menu-item-add" onclick="addToCart('${esc(item.code)}', '${esc(item.name)}', ${item.price})">+</button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('');
        }

        // ===== ЗАГРУЗКА ИЗ FIREBASE =====
        function loadMenu() {
            db.ref('menu').once('value')
                .then(snap => {
                    const data = normalizeMenu(snap.val());
                    if (data && data.length) {
                        renderMenu(data);
                    } else {
                        // БД пуста — fallback на локальные данные
                        console.warn('Firebase: меню пусто, берём data/menu.js');
                        if (typeof MENU_DATA !== 'undefined') renderMenu(normalizeMenu(MENU_DATA));
                        else renderMenu(null);
                    }
                })
                .catch(err => {
                    console.error('Ошибка загрузки меню из БД:', err);
                    if (typeof MENU_DATA !== 'undefined') renderMenu(normalizeMenu(MENU_DATA));
                    else renderMenu(null);
                })
                .finally(() => {
                    // Live-обновления: правки в БД сразу перерисовывают меню
                    db.ref('menu').on('value', snap => {
                        const data = normalizeMenu(snap.val());
                        if (data && data.length) renderMenu(data);
                    });
                });
        }

        // ===== КОРЗИНА =====
        function addToCart(code, name, price) {
            const existing = cart.find(i => i.code === code);
            if (existing) existing.qty++;
            else cart.push({ code, name, price, qty: 1 });
            saveCart();
            showToast(`✓ ${name} добавлен`);
        }

        function saveCart() {
            localStorage.setItem('svoyak_cart', JSON.stringify(cart));
            updateCartUI();
        }

        function updateCartUI() {
            const count = cart.reduce((sum, i) => sum + i.qty, 0);
            document.getElementById('cartCount').textContent = count;
        }

        function toggleCart() {
            const modal = document.getElementById('cartModal');
            modal.classList.toggle('active');
            if (modal.classList.contains('active')) renderCart();
        }

        function renderCart() {
            const container = document.getElementById('cartItems');
            if (cart.length === 0) {
                container.innerHTML = '<p style="color:var(--c-text-dim);text-align:center;padding:40px 0;">Корзина пуста</p>';
                document.getElementById('cartTotal').textContent = '0 ₽';
                return;
            }
            container.innerHTML = cart.map(item => `
                <div class="cart-item">
                    <div>
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-price">${item.price} ₽ × ${item.qty}</div>
                    </div>
                    <div class="cart-item-controls">
                        <button class="cart-qty-btn" onclick="changeQty('${esc(item.code)}', -1)">−</button>
                        <span>${item.qty}</span>
                        <button class="cart-qty-btn" onclick="changeQty('${esc(item.code)}', 1)">+</button>
                    </div>
                </div>
            `).join('');
            const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
            document.getElementById('cartTotal').textContent = total.toLocaleString('ru-RU') + ' ₽';
        }

        function changeQty(code, delta) {
            const item = cart.find(i => i.code === code);
            if (item) {
                item.qty += delta;
                if (item.qty <= 0) cart = cart.filter(i => i.code !== code);
                saveCart();
                renderCart();
            }
        }

        function formatPhone(input) {
            let value = input.value.replace(/\D/g, '');
            if (value.startsWith('8')) value = '7' + value.slice(1);
            if (!value.startsWith('7')) value = '7' + value;
            let formatted = '+7';
            if (value.length > 1) formatted += '(' + value.slice(1, 4);
            if (value.length >= 4) formatted += ')' + value.slice(4, 7);
            if (value.length >= 7) formatted += '-' + value.slice(7, 9);
            if (value.length >= 9) formatted += '-' + value.slice(9, 11);
            input.value = formatted;
        }

        function submitOrder() {
            const name = document.getElementById('cartName').value.trim();
            const phone = document.getElementById('cartPhone').value.trim();
            const table = document.getElementById('cartTable').value.trim();
            const comment = document.getElementById('cartComment').value.trim();

            if (!name || !phone) { showToast('⚠️ Укажите имя и телефон'); return; }
            if (cart.length === 0) { showToast('⚠️ Корзина пуста'); return; }

            // Защита от ботов перед оформлением заказа
            Turnstile.verify().then(ok => {
                if (!ok) return;
                const guard = Security.guardSubmit('order', 10000);
                if (!guard.ok) { showToast(`⏳ Слишком часто. Подождите ${guard.wait} сек.`); return; }
                doSubmitOrder(name, phone, table, comment);
            });
        }

        function doSubmitOrder(name, phone, table, comment) {

            const order = {
                id: 'ORD-' + Date.now().toString(36).toUpperCase(),
                date: new Date().toISOString(),
                customer: { name, phone, table, comment },
                items: JSON.parse(JSON.stringify(cart)),
                total: cart.reduce((sum, i) => sum + i.price * i.qty, 0),
                status: 'pending'
            };

            db.ref('orders/' + order.id).set(order)
                .then(() => {
                    // Живая синхронизация: следим за статусом этого заказа
                    db.ref('orders/' + order.id + '/status').on('value', s => {
                        const st = s.val();
                        if (st === 'accepted') showToast('✅ Заказ ' + order.id + ' принят!');
                        if (st === 'rejected') showToast('❌ Заказ ' + order.id + ' отклонён');
                    });
                    cart = [];
                    saveCart();
                    document.getElementById('cartModal').classList.remove('active');
                    document.getElementById('cartName').value = '';
                    document.getElementById('cartPhone').value = '';
                    document.getElementById('cartTable').value = '';
                    document.getElementById('cartComment').value = '';
                    showToast('✅ Заказ оформлен!');
                })
                .catch(err => { console.error(err); showToast('❌ Ошибка отправки'); });
        }

        function showToast(message) {
            const toast = document.createElement('div');
            toast.style.cssText = 'position:fixed;bottom:30px;left:50%;transform:translateX(-50%);padding:16px 28px;background:var(--c-green);color:var(--c-text);border-radius:999px;font-family:var(--font-sub);font-size:14px;font-weight:600;z-index:3000;box-shadow:0 8px 20px rgba(45,74,50,0.4);';
            toast.textContent = message;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
        }

        // ===== ОЧИСТКА КОРЗИНЫ =====
function clearCart() {
    if (cart.length === 0) {
        showToast('📭 Корзина уже пуста');
        return;
    }
    if (confirm('Очистить всю корзину?')) {
        cart = [];
        saveCart();
        renderCart();
        showToast('🗑️ Корзина очищена');
    }
}

// Модифицируем функцию renderCart для добавления кнопки очистки
const originalRenderCart = renderCart;
renderCart = function() {
    const container = document.getElementById('cartItems');
    if (cart.length === 0) {
        container.innerHTML = '<p style="color:var(--c-text-dim);text-align:center;padding:40px 0;">Корзина пуста</p>';
        document.getElementById('cartTotal').textContent = '0 ₽';
        // Убираем кнопку очистки если корзина пуста
        const clearBtn = document.querySelector('.btn-clear-cart');
        if (clearBtn) clearBtn.remove();
        return;
    }
    
    // Добавляем кнопку очистки если её нет
    let clearBtn = document.querySelector('.btn-clear-cart');
    if (!clearBtn) {
        clearBtn = document.createElement('button');
        clearBtn.className = 'btn-clear-cart';
        clearBtn.textContent = '🗑️ Очистить корзину';
        clearBtn.onclick = clearCart;
        container.parentNode.insertBefore(clearBtn, container);
    }
    
    originalRenderCart();
};

        loadMenu();
        updateCartUI();
    
