// ===== КОМПОНЕНТЫ САЙТА =====
const Components = {

    // ===== NAVBAR =====
    navbar() {
        const nav = document.createElement('nav');
        nav.className = 'navbar';
        nav.id = 'navbar';

        const logoLink = document.createElement('a');
        logoLink.href = '#hero';
        logoLink.className = 'logo-link';
        logoLink.innerHTML = `
            <img src="logo.png" alt="СВОЯК" class="logo-img">
            <span class="logo-name">СВОЯК</span>
        `;

        const navLinks = document.createElement('div');
        navLinks.className = 'nav-links';

        const navItems = SITE_CONTENT.nav || [
            { id: 'about', label: 'О клубе' },
            { id: 'menu', label: 'Меню' },
            { id: 'tariffs', label: 'Тарифы' },
            { id: 'gallery', label: 'Галерея' },
            { id: 'booking', label: 'Бронирование' },
            { id: 'contacts', label: 'Контакты' },
        ];

        navItems.forEach(item => {
            const a = document.createElement('a');
            a.href = `#${item.id}`;
            a.textContent = item.label;
            a.addEventListener('click', () => {
                const burger = document.querySelector('.burger');
                const mobileMenu = document.getElementById('mobileMenu');
                if (burger) burger.classList.remove('active');
                if (mobileMenu) mobileMenu.classList.remove('active');
                document.body.style.overflow = '';
            });
            navLinks.appendChild(a);
        });

        const burger = document.createElement('button');
        burger.className = 'burger';
        burger.innerHTML = '<span></span><span></span><span></span>';
        burger.addEventListener('click', () => {
            burger.classList.toggle('active');
            const mobileMenu = document.getElementById('mobileMenu');
            if (mobileMenu) mobileMenu.classList.toggle('active');
            document.body.style.overflow = burger.classList.contains('active') ? 'hidden' : '';
        });

        nav.appendChild(logoLink);
        nav.appendChild(navLinks);
        nav.appendChild(burger);
        return nav;
    },

    // ===== MOBILE MENU =====
    mobileMenu() {
        const menu = document.createElement('div');
        menu.className = 'mobile-menu';
        menu.id = 'mobileMenu';

        const navItems = SITE_CONTENT.nav || [
            { id: 'about', label: 'О клубе' },
            { id: 'menu', label: 'Меню' },
            { id: 'tariffs', label: 'Тарифы' },
            { id: 'gallery', label: 'Галерея' },
            { id: 'booking', label: 'Бронирование' },
            { id: 'contacts', label: 'Контакты' },
        ];

        navItems.forEach(item => {
            const a = document.createElement('a');
            a.href = `#${item.id}`;
            a.textContent = item.label;
            a.addEventListener('click', () => {
                const burger = document.querySelector('.burger');
                if (burger) burger.classList.remove('active');
                menu.classList.remove('active');
                document.body.style.overflow = '';
            });
            menu.appendChild(a);
        });

        return menu;
    },

    // ===== ABOUT CARD =====
    aboutCard(card) {
        const el = document.createElement('div');
        el.className = 'about-card';
        el.innerHTML = `
            <div class="about-icon">${card.icon}</div>
            <h3>${card.title}</h3>
            <p>${card.text}</p>
        `;
        return el;
    },

    // ===== MENU CATEGORY =====
    menuCategory(cat) {
        const el = document.createElement('div');
        el.className = 'menu-category';
        el.id = `menu-${cat.id}`;

        const header = document.createElement('div');
        header.className = 'menu-category-header';
        header.innerHTML = `
            <div class="menu-category-icon">${cat.icon}</div>
            <h3>${cat.name}</h3>
        `;
        el.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'menu-items-grid';

        (cat.items || []).forEach(item => {
            const itemEl = document.createElement('div');
            itemEl.className = 'menu-item';

            const imgDiv = document.createElement('div');
            imgDiv.className = 'menu-item-img';
            if (item.image) {
                imgDiv.innerHTML = `<img src="menu-images/${item.image}" alt="${item.name}" onerror="this.parentElement.innerHTML='<div class=\\'menu-item-placeholder\\'>🍽️</div>'">`;
            } else {
                imgDiv.innerHTML = '<div class="menu-item-placeholder">🍽️</div>';
            }

            const info = document.createElement('div');
            info.className = 'menu-item-info';
            info.innerHTML = `
                <div class="menu-item-name">${item.name}</div>
                <div class="menu-item-bottom">
                    <div class="menu-item-price">${item.price} ₽</div>
                    <button class="menu-item-add" data-code="${item.code}" data-name="${item.name}" data-price="${item.price}">+</button>
                </div>
            `;

            itemEl.appendChild(imgDiv);
            itemEl.appendChild(info);
            grid.appendChild(itemEl);
        });

        el.appendChild(grid);

        // Обработчики кнопок "+"
        setTimeout(() => {
            el.querySelectorAll('.menu-item-add').forEach(btn => {
                btn.addEventListener('click', () => {
                    Cart.add({
                        code: btn.dataset.code,
                        name: btn.dataset.name,
                        price: parseInt(btn.dataset.price)
                    });
                });
            });
        }, 0);

        return el;
    },

    // ===== TARIFF CARD =====
    tariffCard(t) {
        const el = document.createElement('div');
        el.className = 'tariff-card' + (t.featured ? ' featured' : '');

        const featuresHtml = (t.features || []).map(f => `
            <li><span class="check">✓</span> ${f}</li>
        `).join('');

        el.innerHTML = `
            <div class="tariff-name">${t.name}</div>
            <div class="tariff-type">${t.type}</div>
            <div class="tariff-price">${t.price} <span>₽</span></div>
            <div class="tariff-period">${t.period}</div>
            <ul class="tariff-features">${featuresHtml}</ul>
            <a href="tel:${SITE_CONTENT.contacts.phoneRaw}" class="btn btn--${t.featured ? 'primary' : 'outline'} btn--full">Позвонить</a>
        `;
        return el;
    },

    // ===== FOOTER =====
    footer() {
        const footer = document.createElement('footer');
        footer.className = 'footer';

        const content = document.createElement('div');
        content.className = 'footer-content';

        const logo = document.createElement('div');
        logo.className = 'footer-logo';
        logo.innerHTML = `
            <img src="logo.png" alt="СВОЯК" class="logo-img">
            <span class="logo-name">СВОЯК</span>
        `;

        const copy = document.createElement('div');
        copy.className = 'footer-copy';
        copy.textContent = SITE_CONTENT.footer?.copy || '© 2026 Бильярдный клуб СВОЯК, Чехов';

        const socials = document.createElement('div');
        socials.className = 'footer-socials';
        (SITE_CONTENT.footer?.socials || []).forEach(s => {
            const a = document.createElement('a');
            a.href = s.href;
            a.title = s.title;
            a.textContent = s.icon;
            socials.appendChild(a);
        });

        content.appendChild(logo);
        content.appendChild(copy);
        content.appendChild(socials);
        footer.appendChild(content);
        return footer;
    },

    // ===== CART FAB =====
    cartButton() {
        const btn = document.createElement('button');
        btn.className = 'cart-fab';
        btn.id = 'cartFab';
        btn.innerHTML = '<span class="cart-fab-icon">🛒</span><span class="cart-fab-count" id="cartCount">0</span>';
        btn.addEventListener('click', () => Cart.openModal());
        return btn;
    },

    // ===== CART MODAL =====
    cartModal() {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'cartModal';

        overlay.innerHTML = `
            <div class="cart-modal">
                <button class="modal-close" id="cartModalClose">✕</button>
                <h3>🛒 Ваш заказ</h3>
                <div class="cart-items" id="cartItemsList">
                    <div class="cart-empty">Корзина пуста 🍽️</div>
                </div>
                <div class="cart-total">
                    <span>Итого:</span>
                    <span id="cartTotal">0 ₽</span>
                </div>
                <div class="cart-form">
                    <input type="text" id="cartName" placeholder="Ваше имя *" required>
                    <input type="tel" id="cartPhone" placeholder="Телефон *" required>
                    <input type="text" id="cartTable" placeholder="Номер стола (необязательно)">
                    <textarea id="cartComment" placeholder="Комментарий к заказу"></textarea>
                </div>
                <button class="btn btn--primary btn--full" id="cartSubmitBtn">Оформить заказ</button>
            </div>
        `;

        // Закрытие по крестику
        setTimeout(() => {
            const closeBtn = document.getElementById('cartModalClose');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => Cart.closeModal());
            }
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) Cart.closeModal();
            });

            const submitBtn = document.getElementById('cartSubmitBtn');
            if (submitBtn) {
                submitBtn.addEventListener('click', () => Cart.submit());
            }
        }, 0);

        return overlay;
    },

    // ===== CART ITEM ROW =====
    cartItemRow(item) {
        const row = document.createElement('div');
        row.className = 'cart-item-row';
        row.innerHTML = `
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${item.price} ₽ × ${item.qty} = ${item.price * item.qty} ₽</div>
            </div>
            <div class="cart-item-controls">
                <button class="cart-qty-btn" data-action="decrease" data-code="${item.code}">−</button>
                <span class="cart-qty">${item.qty}</span>
                <button class="cart-qty-btn" data-action="increase" data-code="${item.code}">+</button>
            </div>
        `;

        setTimeout(() => {
            row.querySelectorAll('.cart-qty-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (btn.dataset.action === 'increase') Cart.increase(btn.dataset.code);
                    else Cart.decrease(btn.dataset.code);
                });
            });
        }, 0);

        return row;
    },

    // ===== TOAST =====
    toast(message) {
        const existing = document.getElementById('toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'toast';
        toast.textContent = message;
        document.body.appendChild(toast);

        requestAnimationFrame(() => toast.classList.add('show'));
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }, 2500);
    }
};