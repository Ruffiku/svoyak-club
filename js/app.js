document.addEventListener('DOMContentLoaded', async () => {
    await loadSiteData();
    Cart.init();
    buildPage();
    initInteractions();
    initScrollReveal();
});

function buildPage() {
    const app = document.getElementById('app');
    app.appendChild(Components.navbar());
    app.appendChild(Components.mobileMenu());
    app.appendChild(buildHero());
    app.appendChild(buildAbout());
    app.appendChild(buildMenu());
    app.appendChild(buildTariffs());
    app.appendChild(buildGallery());
    app.appendChild(buildBooking());    // ← ДОБАВИТЬ ЭТУ СТРОКУ
    app.appendChild(buildContacts());
    app.appendChild(Components.footer());
    app.appendChild(Components.cartButton());
    app.appendChild(Components.cartModal());
}

function buildHero() {
    const section = document.createElement('section');
    section.className = 'hero section';
    section.id = 'hero';

    const content = document.createElement('div');
    content.className = 'hero-content';

    // Верхняя строка — только бейдж справа
    const top = document.createElement('div');
    top.className = 'hero-top';
    top.innerHTML = `
        <a href="tel:${SITE_CONTENT.contacts.phoneRaw}" class="pill-badge">Бронь по телефону</a>
    `;

    // Главный заголовок — СВОЯК с шаром на первой строке, БИЛЬЯРД на второй
    const h1 = document.createElement('h1');
    h1.innerHTML = `СВОЯК<span class="hero-ball"><span class="ball-shine"></span><span class="ball-eight">8</span></span><span class="green">БИЛЬЯРД</span>`;

    // Мета-строка
    const meta = document.createElement('div');
    meta.className = 'hero-meta';
    meta.innerHTML = `
        <div class="hero-meta-left">${SITE_CONTENT.site.description}</div>
        <div class="hero-meta-right">
            Чехов<span class="dot">✳</span>ул. Полиграфистов, 1<span class="dot">✳</span>14:00 — 3:00
        </div>
    `;

    // Видео в рамке (Rutube)
    const videoBlock = document.createElement('div');
    videoBlock.className = 'hero-video-block';

    const iframe = document.createElement('iframe');
    iframe.src = 'https://rutube.ru/play/embed/9c62dd94ae187d4be2f7e9555ddc7a12?autoplay=1&muted=1';
    iframe.setAttribute('allow', 'clipboard-write; autoplay; fullscreen; encrypted-media;');
    iframe.setAttribute('webkitAllowFullScreen', '');
    iframe.setAttribute('mozallowfullscreen', '');
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('title', 'СВОЯК — видео');

    const videoBadge = document.createElement('div');
    videoBadge.className = 'hero-video-badge pill-badge pill-badge--light';
    videoBadge.textContent = 'Видео клуба';

    videoBlock.appendChild(iframe);
    videoBlock.appendChild(videoBadge);

    // Кнопки
    const buttons = document.createElement('div');
    buttons.className = 'hero-buttons';

    const callBtn = document.createElement('a');
    callBtn.href = `tel:${SITE_CONTENT.contacts.phoneRaw}`;
    callBtn.className = 'btn btn--primary';
    callBtn.textContent = 'Позвонить';

    const menuBtn = document.createElement('a');
    menuBtn.href = '#menu';
    menuBtn.className = 'btn btn--outline';
    menuBtn.textContent = 'Меню';

    const yandexBadge = document.createElement('div');
    yandexBadge.className = 'hero-badge-yandex';
    yandexBadge.innerHTML = '<iframe src="https://yandex.ru/sprav/widget/rating-badge/1329253392?type=rating" width="150" height="50" frameborder="0"></iframe>';

    buttons.appendChild(callBtn);
    buttons.appendChild(menuBtn);
    buttons.appendChild(yandexBadge);

    content.appendChild(top);
    content.appendChild(h1);
    content.appendChild(meta);
    content.appendChild(videoBlock);
    content.appendChild(buttons);

    section.appendChild(content);
    return section;
}

function buildAbout() {
    const section = document.createElement('section');
    section.className = 'about section';
    section.id = 'about';

    const container = document.createElement('div');
    container.className = 'container';

    const header = document.createElement('div');
    header.className = 'section__header reveal';
    header.innerHTML = `
        <span class="section__label">${SITE_CONTENT.about.label}</span>
        <h2 class="section__title">${SITE_CONTENT.about.title}</h2>
        <p class="section__desc">${SITE_CONTENT.about.description}</p>
    `;

    const grid = document.createElement('div');
    grid.className = 'about-grid';
    SITE_CONTENT.about.cards.forEach((card, i) => {
        const el = Components.aboutCard(card);
        el.classList.add('reveal');
        grid.appendChild(el);
    });

    container.appendChild(header);
    container.appendChild(grid);
    section.appendChild(container);
    return section;
}

function buildMenu() {
    const section = document.createElement('section');
    section.className = 'menu section section--alt';
    section.id = 'menu';
    const container = document.createElement('div');
    container.className = 'container';
    const header = document.createElement('div');
    header.className = 'section__header reveal';
    header.innerHTML = `
        <span class="section__label">Меню</span>
        <h2 class="section__title">Наше меню</h2>
        <p class="section__desc">Напитки, еда и всё необходимое для отличной игры</p>
    `;
    const nav = document.createElement('div');
    nav.className = 'menu-nav reveal';
    MENU_DATA.forEach(cat => {
        const btn = document.createElement('a');
        btn.href = `#menu-${cat.id}`;
        btn.className = 'menu-nav-btn';
        btn.textContent = `${cat.icon} ${cat.name}`;
        nav.appendChild(btn);
    });
    const categoriesWrap = document.createElement('div');
    categoriesWrap.style.cssText = 'display:flex;flex-direction:column;gap:40px;';
    MENU_DATA.forEach(cat => categoriesWrap.appendChild(Components.menuCategory(cat)));
    container.appendChild(header);
    container.appendChild(nav);
    container.appendChild(categoriesWrap);
    section.appendChild(container);
    return section;
}

function buildTariffs() {
    const section = document.createElement('section');
    section.className = 'tariffs section section--dark';
    section.id = 'tariffs';
    const container = document.createElement('div');
    container.className = 'container';
    const header = document.createElement('div');
    header.className = 'section__header reveal';
    header.innerHTML = `
        <span class="section__label">Тарифы</span>
        <h2 class="section__title">Выбери свой формат</h2>
        <p class="section__desc">Гибкие цены для любого случая</p>
    `;
    const grid = document.createElement('div');
    grid.className = 'grid grid--3';
    TARIFFS_DATA.forEach(t => grid.appendChild(Components.tariffCard(t)));
    container.appendChild(header);
    container.appendChild(grid);
    section.appendChild(container);
    return section;
}

function buildGallery() {
    const section = document.createElement('section');
    section.className = 'gallery section section--alt';
    section.id = 'gallery';

    const container = document.createElement('div');
    container.className = 'container';

    const header = document.createElement('div');
    header.className = 'section__header reveal';
    header.innerHTML = `
        <span class="section__label">Галерея</span>
        <h2 class="section__title">Загляните к нам</h2>
        <p class="section__desc">Атмосфера, которую нужно почувствовать лично</p>
    `;

    const grid = document.createElement('div');
    grid.className = 'gallery-grid';
    
    GALLERY_DATA.forEach((photo, i) => {
        const item = document.createElement('div');
        item.className = 'gallery-item reveal';
        item.innerHTML = `
            <img src="${photo.url}" alt="${photo.title || `Фото ${i + 1}`}" loading="lazy" onerror="this.parentElement.style.display='none'">
            <div class="gallery-overlay">
                <h4>${photo.title || `Фото ${i + 1}`}</h4>
                <p>Бильярдный клуб СВОЯК</p>
            </div>
        `;
        grid.appendChild(item);
    });

    container.appendChild(header);
    container.appendChild(grid);
    section.appendChild(container);
    return section;
}

function buildBooking() {
    const section = document.createElement('section');
    section.className = 'booking section section--alt';
    section.id = 'booking';

    const container = document.createElement('div');
    container.className = 'container';

    const header = document.createElement('div');
    header.className = 'section__header reveal';
    header.innerHTML = `
        <span class="section__label">Бронирование</span>
        <h2 class="section__title">Забронировать стол</h2>
        <p class="section__desc">Оставьте заявку — мы перезвоним и подтвердим бронь</p>
    `;

    const form = document.createElement('form');
    form.className = 'booking-form reveal';
    form.id = 'bookingForm';
    form.innerHTML = `
        <div class="booking-row">
            <div class="booking-field">
                <label>Ваше имя *</label>
                <input type="text" name="name" required placeholder="Как к вам обращаться">
            </div>
            <div class="booking-field">
                <label>Телефон *</label>
                <input type="tel" name="phone" required placeholder="+7 (___) ___-__-__">
            </div>
        </div>
        <div class="booking-row">
            <div class="booking-field">
                <label>Дата *</label>
                <input type="date" name="date" required>
            </div>
            <div class="booking-field">
                <label>Время *</label>
                <select name="time" required>
                    <option value="">Выберите время</option>
                    <option value="14:00">14:00</option>
                    <option value="15:00">15:00</option>
                    <option value="16:00">16:00</option>
                    <option value="17:00">17:00</option>
                    <option value="18:00">18:00</option>
                    <option value="19:00">19:00</option>
                    <option value="20:00">20:00</option>
                    <option value="21:00">21:00</option>
                    <option value="22:00">22:00</option>
                    <option value="23:00">23:00</option>
                    <option value="00:00">00:00</option>
                    <option value="01:00">01:00</option>
                    <option value="02:00">02:00</option>
                </select>
            </div>
        </div>
        <div class="booking-row">
            <div class="booking-field">
                <label>Количество часов</label>
                <select name="hours">
                    <option value="1">1 час</option>
                    <option value="2" selected>2 часа</option>
                    <option value="3">3 часа</option>
                    <option value="4">4 часа</option>
                    <option value="5">5+ часов</option>
                </select>
            </div>
            <div class="booking-field">
                <label>Количество человек</label>
                <select name="people">
                    <option value="1-2">1-2 человека</option>
                    <option value="3-4" selected>3-4 человека</option>
                    <option value="5-6">5-6 человек</option>
                    <option value="7+">7+ человек</option>
                </select>
            </div>
        </div>
        <div class="booking-field full">
            <label>Комментарий</label>
            <textarea name="comment" placeholder="Пожелания, повод, особый запрос..."></textarea>
        </div>
        <button type="submit" class="btn btn--primary btn--full" id="bookingSubmitBtn">Забронировать</button>
    `;

    // Обработка отправки
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = {
            name: formData.get('name').trim(),
            phone: formData.get('phone').trim(),
            date: formData.get('date'),
            time: formData.get('time'),
            hours: formData.get('hours'),
            people: formData.get('people'),
            comment: formData.get('comment').trim()
        };

        if (!data.name || !data.phone || !data.date || !data.time) {
            Components.toast('⚠️ Заполните обязательные поля');
            return;
        }

        const btn = document.getElementById('bookingSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Отправка...';

        Booking.submit(data)
            .then(() => {
                form.reset();
                Components.toast('✅ Заявка отправлена! Мы перезвоним.');
                btn.disabled = false;
                btn.textContent = 'Забронировать';
            })
            .catch(err => {
                console.error(err);
                Components.toast('❌ Ошибка. Попробуйте ещё раз.');
                btn.disabled = false;
                btn.textContent = 'Забронировать';
            });
    });

    container.appendChild(header);
    container.appendChild(form);
    section.appendChild(container);
    return section;
}

function buildContacts() {
    const section = document.createElement('section');
    section.className = 'contacts section section--dark';
    section.id = 'contacts';
    const container = document.createElement('div');
    container.className = 'container';
    const header = document.createElement('div');
    header.className = 'section__header reveal';
    header.innerHTML = `
        <span class="section__label">${SITE_CONTENT.contacts.label}</span>
        <h2 class="section__title">${SITE_CONTENT.contacts.title}</h2>
        <p class="section__desc">${SITE_CONTENT.contacts.description}</p>
    `;
    const grid = document.createElement('div');
    grid.className = 'contacts-grid';
    const info = document.createElement('div');
    info.className = 'contacts-info reveal';
    const contacts = [
        { icon: '📍', label: 'Адрес', text: SITE_CONTENT.contacts.address },
        { icon: '📞', label: 'Телефон', text: `<a href="tel:${SITE_CONTENT.contacts.phoneRaw}">${SITE_CONTENT.contacts.phone}</a>` },
        { icon: '🕐', label: 'Часы работы', text: SITE_CONTENT.contacts.hours },
        { icon: '💬', label: 'Мессенджеры', text: SITE_CONTENT.contacts.messengers },
    ];
    contacts.forEach(c => {
        const item = document.createElement('div');
        item.className = 'contact-item';
        const icon = document.createElement('div');
        icon.className = 'contact-icon';
        icon.textContent = c.icon;
        const text = document.createElement('div');
        text.className = 'contact-text';
        text.innerHTML = `<h4>${c.label}</h4><p>${c.text}</p>`;
        item.appendChild(icon);
        item.appendChild(text);
        info.appendChild(item);
    });
    const map = document.createElement('div');
    map.className = 'map-container reveal';
    const iframe = document.createElement('iframe');
    iframe.src = SITE_CONTENT.contacts.mapUrl;
    iframe.allowFullscreen = true;
    iframe.loading = 'lazy';
    map.appendChild(iframe);
    grid.appendChild(info);
    grid.appendChild(map);
    container.appendChild(header);
    container.appendChild(grid);
    section.appendChild(container);
    return section;
}

function buildBooking() {
    const section = document.createElement('section');
    section.className = 'booking section section--alt';
    section.id = 'booking';

    const container = document.createElement('div');
    container.className = 'container';

    const header = document.createElement('div');
    header.className = 'section__header reveal';
    header.innerHTML = `
        <span class="section__label">Бронирование</span>
        <h2 class="section__title">Забронировать стол</h2>
        <p class="section__desc">Оставьте заявку — мы перезвоним и подтвердим бронь</p>
    `;

    const form = document.createElement('form');
    form.className = 'booking-form reveal';
    form.id = 'bookingForm';
    form.innerHTML = `
        <div class="booking-row">
            <div class="booking-field">
                <label>Ваше имя *</label>
                <input type="text" name="name" required placeholder="Как к вам обращаться">
            </div>
            <div class="booking-field">
                <label>Телефон *</label>
                <input type="tel" name="phone" required placeholder="+7 (___) ___-__-__">
            </div>
        </div>
        <div class="booking-row">
            <div class="booking-field">
                <label>Дата *</label>
                <input type="date" name="date" required>
            </div>
            <div class="booking-field">
                <label>Время *</label>
                <select name="time" required>
                    <option value="">Выберите время</option>
                    <option value="14:00">14:00</option>
                    <option value="15:00">15:00</option>
                    <option value="16:00">16:00</option>
                    <option value="17:00">17:00</option>
                    <option value="18:00">18:00</option>
                    <option value="19:00">19:00</option>
                    <option value="20:00">20:00</option>
                    <option value="21:00">21:00</option>
                    <option value="22:00">22:00</option>
                    <option value="23:00">23:00</option>
                    <option value="00:00">00:00</option>
                    <option value="01:00">01:00</option>
                    <option value="02:00">02:00</option>
                </select>
            </div>
        </div>
        <div class="booking-row">
            <div class="booking-field">
                <label>Количество часов</label>
                <select name="hours">
                    <option value="1">1 час</option>
                    <option value="2" selected>2 часа</option>
                    <option value="3">3 часа</option>
                    <option value="4">4 часа</option>
                    <option value="5">5+ часов</option>
                </select>
            </div>
            <div class="booking-field">
                <label>Количество человек</label>
                <select name="people">
                    <option value="1-2">1-2 человека</option>
                    <option value="3-4" selected>3-4 человека</option>
                    <option value="5-6">5-6 человек</option>
                    <option value="7+">7+ человек</option>
                </select>
            </div>
        </div>
        <div class="booking-field full">
            <label>Комментарий</label>
            <textarea name="comment" placeholder="Пожелания, повод, особый запрос..."></textarea>
        </div>
        <button type="submit" class="btn btn--primary btn--full" id="bookingSubmitBtn">Забронировать</button>
    `;

    // Обработка отправки
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = {
            name: formData.get('name').trim(),
            phone: formData.get('phone').trim(),
            date: formData.get('date'),
            time: formData.get('time'),
            hours: formData.get('hours'),
            people: formData.get('people'),
            comment: formData.get('comment').trim()
        };

        if (!data.name || !data.phone || !data.date || !data.time) {
            Components.toast('⚠️ Заполните обязательные поля');
            return;
        }

        const btn = document.getElementById('bookingSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Отправка...';

        Booking.submit(data)
            .then(() => {
                form.reset();
                Components.toast('✅ Заявка отправлена! Мы перезвоним.');
                btn.disabled = false;
                btn.textContent = 'Забронировать';
            })
            .catch(err => {
                console.error(err);
                Components.toast('❌ Ошибка. Попробуйте ещё раз.');
                btn.disabled = false;
                btn.textContent = 'Забронировать';
            });
    });

    container.appendChild(header);
    container.appendChild(form);
    section.appendChild(container);
    return section;
}

function initInteractions() {
    window.addEventListener('scroll', () => {
        const navbar = document.getElementById('navbar');
        if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 80);
    });
    const burger = document.querySelector('.burger');
    const mobileMenu = document.getElementById('mobileMenu');
    if (burger && mobileMenu) {
        burger.addEventListener('click', () => {
            burger.classList.toggle('active');
            mobileMenu.classList.toggle('active');
            document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
        });
    }
    document.querySelectorAll('a[href^="#"]').forEach(a => {
        a.addEventListener('click', e => {
            const href = a.getAttribute('href');
            if (href === '#') return;
            const target = document.querySelector(href);
            if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        });
    });
    const heroLogo = document.querySelector('.hero-logo');
    if (heroLogo) {
        window.addEventListener('mousemove', e => {
            const x = (e.clientX / window.innerWidth - 0.5) * 20;
            const y = (e.clientY / window.innerHeight - 0.5) * 20;
            heroLogo.style.transform = `translate(${x}px, ${y}px)`;
        });
    }
}

function closeMobile() {
    const burger = document.querySelector('.burger');
    const mobileMenu = document.getElementById('mobileMenu');
    if (burger) burger.classList.remove('active');
    if (mobileMenu) mobileMenu.classList.remove('active');
    document.body.style.overflow = '';
}

function initScrollReveal() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) setTimeout(() => entry.target.classList.add('visible'), i * 60);
        });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}