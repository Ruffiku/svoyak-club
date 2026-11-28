const Components = {

    navbar() {
        const nav = document.createElement('nav');
        nav.className = 'navbar';
        nav.id = 'navbar';

        const logoLink = document.createElement('a');
        logoLink.href = '#';
        logoLink.className = 'logo-link';

        const logoImg = document.createElement('img');
        logoImg.src = 'logo.png';
        logoImg.alt = 'СВОЯК';
        logoImg.className = 'logo-img';

        const logoName = document.createElement('span');
        logoName.className = 'logo-name';
        logoName.textContent = SITE_CONTENT.site.name;

        logoLink.appendChild(logoImg);
        logoLink.appendChild(logoName);

        const ul = document.createElement('ul');
        ul.className = 'nav-links';
        SITE_CONTENT.nav.forEach(item => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = `#${item.id}`;
            a.textContent = item.label;
            li.appendChild(a);
            ul.appendChild(li);
        });

        const burger = document.createElement('button');
        burger.className = 'burger';
        burger.setAttribute('aria-label', 'Меню');
        burger.innerHTML = '<span></span><span></span><span></span>';

        nav.appendChild(logoLink);
        nav.appendChild(ul);
        nav.appendChild(burger);

        return nav;
    },

    mobileMenu() {
        const menu = document.createElement('div');
        menu.className = 'mobile-menu';
        menu.id = 'mobileMenu';

        SITE_CONTENT.nav.forEach(item => {
            const a = document.createElement('a');
            a.href = `#${item.id}`;
            a.textContent = item.label;
            a.addEventListener('click', () => closeMobile());
            menu.appendChild(a);
        });

        return menu;
    },

    footer() {
        const footer = document.createElement('footer');
        footer.className = 'footer';

        const content = document.createElement('div');
        content.className = 'footer-content container';

        // Только текст, без картинки
        const logo = document.createElement('div');
        logo.className = 'footer-logo';
        const logoName = document.createElement('span');
        logoName.className = 'logo-name';
        logoName.textContent = SITE_CONTENT.site.name;
        logo.appendChild(logoName);

        const copy = document.createElement('p');
        copy.className = 'footer-copy';
        copy.textContent = SITE_CONTENT.footer.copy;

        const socials = document.createElement('div');
        socials.className = 'footer-socials';
        SITE_CONTENT.footer.socials.forEach(s => {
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

    aboutCard(card) {
        const div = document.createElement('div');
        div.className = 'about-card reveal';

        const icon = document.createElement('div');
        icon.className = 'about-icon';
        icon.textContent = card.icon;

        const h3 = document.createElement('h3');
        h3.textContent = card.title;

        const p = document.createElement('p');
        p.textContent = card.text;

        div.appendChild(icon);
        div.appendChild(h3);
        div.appendChild(p);
        return div;
    },

    tariffCard(tariff) {
        const div = document.createElement('div');
        div.className = `tariff-card reveal${tariff.featured ? ' featured' : ''}`;

        if (tariff.featured) {
            const badge = document.createElement('div');
            badge.className = 'tariff-badge';
            badge.textContent = 'ХИТ';
            div.appendChild(badge);
        }

        const name = document.createElement('div');
        name.className = 'tariff-name';
        name.textContent = tariff.name;

        const type = document.createElement('div');
        type.className = 'tariff-type';
        type.textContent = tariff.type;

        const price = document.createElement('div');
        price.className = 'tariff-price';
        price.innerHTML = `${tariff.price.toLocaleString('ru-RU')} <span>₽</span>`;

        const period = document.createElement('div');
        period.className = 'tariff-period';
        period.textContent = tariff.period;

        const features = document.createElement('ul');
        features.className = 'tariff-features';
        tariff.features.forEach(f => {
            const li = document.createElement('li');
            li.innerHTML = `<span class="check">✓</span> ${f}`;
            features.appendChild(li);
        });

        const btn = document.createElement('a');
        btn.href = `tel:${SITE_CONTENT.contacts.phoneRaw}`;
        btn.className = `btn ${tariff.featured ? 'btn--primary' : 'btn--outline'} btn--full`;
        btn.textContent = 'Позвонить';

        div.appendChild(name);
        div.appendChild(type);
        div.appendChild(price);
        div.appendChild(period);
        div.appendChild(features);
        div.appendChild(btn);

        return div;
    },

    // Карточка товара меню — с фото и кнопкой "В корзину"
    menuItem(item, categoryIcon) {
        const div = document.createElement('div');
        div.className = 'menu-item reveal';

        // Фото
        const imgWrap = document.createElement('div');
        imgWrap.className = 'menu-item-img';
        if (item.image) {
            const img = document.createElement('img');
            img.src = `menu-images/${item.image}`;
            img.alt = item.name;
            img.loading = 'lazy';
            img.onerror = () => {
                imgWrap.innerHTML = `<div class="menu-item-placeholder">${categoryIcon}</div>`;
            };
            imgWrap.appendChild(img);
        } else {
            imgWrap.innerHTML = `<div class="menu-item-placeholder">${categoryIcon}</div>`;
        }

        // Инфо
        const info = document.createElement('div');
        info.className = 'menu-item-info';

        const name = document.createElement('div');
        name.className = 'menu-item-name';
        name.textContent = item.name;

        const bottom = document.createElement('div');
        bottom.className = 'menu-item-bottom';

        const price = document.createElement('div');
        price.className = 'menu-item-price';
        price.textContent = `${item.price} ₽`;

        const addBtn = document.createElement('button');
        addBtn.className = 'menu-item-add';
        addBtn.innerHTML = '<span>+</span>';
        addBtn.title = 'Добавить в корзину';
        addBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            Cart.add(item);
        });

        bottom.appendChild(price);
        bottom.appendChild(addBtn);
        info.appendChild(name);
        info.appendChild(bottom);

        div.appendChild(imgWrap);
        div.appendChild(info);

        return div;
    },

    menuCategory(category) {
        const section = document.createElement('div');
        section.className = 'menu-category reveal';
        section.id = `menu-${category.id}`;

        const header = document.createElement('div');
        header.className = 'menu-category-header';
        const icon = document.createElement('span');
        icon.className = 'menu-category-icon';
        icon.textContent = category.icon;
        const title = document.createElement('h3');
        title.textContent = category.name;
        header.appendChild(icon);
        header.appendChild(title);
        section.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'menu-items-grid';

        category.items.forEach(item => {
            grid.appendChild(Components.menuItem(item, category.icon));
        });

        section.appendChild(grid);
        return section;
    },

    galleryItem(index) {
        const div = document.createElement('div');
        div.className = 'gallery-item reveal';

        const img = document.createElement('img');
        img.src = `gallery/${index}.jpg`;
        img.alt = `Фото клуба ${index}`;
        img.loading = 'lazy';
        img.onerror = () => {
            div.style.display = 'none';
        };

        const overlay = document.createElement('div');
        overlay.className = 'gallery-overlay';
        overlay.innerHTML = `<h4>Фото ${index}</h4><p>Бильярдный клуб СВОЯК</p>`;

        div.appendChild(img);
        div.appendChild(overlay);

        return div;
    },

    // ===== КОРЗИНА =====
    cartButton() {
        const btn = document.createElement('button');
        btn.className = 'cart-fab';
        btn.id = 'cartFab';
        btn.innerHTML = `
            <span class="cart-fab-icon">🛒</span>
            <span class="cart-fab-count" id="cartCount">0</span>
        `;
        btn.addEventListener('click', () => Cart.openModal());
        return btn;
    },

    cartModal() {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'cartModal';

        const modal = document.createElement('div');
        modal.className = 'modal cart-modal';

        const closeBtn = document.createElement('button');
        closeBtn.className = 'modal-close';
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', () => Cart.closeModal());

        const title = document.createElement('h3');
        title.textContent = 'Ваш заказ';

        const itemsList = document.createElement('div');
        itemsList.className = 'cart-items';
        itemsList.id = 'cartItemsList';

        const totalRow = document.createElement('div');
        totalRow.className = 'cart-total';
        totalRow.innerHTML = '<span>Итого:</span><span id="cartTotal">0 ₽</span>';

        const form = document.createElement('div');
        form.className = 'cart-form';
        form.innerHTML = `
            <input type="text" id="cartName" placeholder="Ваше имя" required>
            <input type="tel" id="cartPhone" placeholder="Телефон" required>
            <input type="text" id="cartTable" placeholder="Номер стола (необязательно)">
            <textarea id="cartComment" placeholder="Комментарий к заказу"></textarea>
        `;

        const submitBtn = document.createElement('button');
        submitBtn.className = 'btn btn--primary btn--full';
        submitBtn.textContent = 'Оформить заказ';
        submitBtn.id = 'cartSubmitBtn';
        submitBtn.addEventListener('click', () => Cart.submit());

        modal.appendChild(closeBtn);
        modal.appendChild(title);
        modal.appendChild(itemsList);
        modal.appendChild(totalRow);
        modal.appendChild(form);
        modal.appendChild(submitBtn);

        overlay.appendChild(modal);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) Cart.closeModal();
        });

        return overlay;
    },

    cartItemRow(item) {
        const row = document.createElement('div');
        row.className = 'cart-item-row';

        const info = document.createElement('div');
        info.className = 'cart-item-info';
        info.innerHTML = `<div class="cart-item-name">${item.name}</div><div class="cart-item-price">${item.price} ₽</div>`;

        const controls = document.createElement('div');
        controls.className = 'cart-item-controls';

        const minusBtn = document.createElement('button');
        minusBtn.className = 'cart-qty-btn';
        minusBtn.textContent = '−';
        minusBtn.addEventListener('click', () => Cart.decrease(item.code));

        const qty = document.createElement('span');
        qty.className = 'cart-qty';
        qty.textContent = item.qty;

        const plusBtn = document.createElement('button');
        plusBtn.className = 'cart-qty-btn';
        plusBtn.textContent = '+';
        plusBtn.addEventListener('click', () => Cart.increase(item.code));

        controls.appendChild(minusBtn);
        controls.appendChild(qty);
        controls.appendChild(plusBtn);

        row.appendChild(info);
        row.appendChild(controls);

        return row;
    },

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
        }, 3000);
    },
};