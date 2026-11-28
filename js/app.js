document.addEventListener('DOMContentLoaded', () => {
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
    app.appendChild(buildContacts());
    app.appendChild(Components.footer());

    // Корзина — FAB + модалка
    app.appendChild(Components.cartButton());
    app.appendChild(Components.cartModal());
}

function buildHero() {
    const section = document.createElement('section');
    section.className = 'hero section';
    section.id = 'hero';

    const bg = document.createElement('div');
    bg.className = 'hero-bg';

    const glow = document.createElement('div');
    glow.className = 'hero-glow';

    const content = document.createElement('div');
    content.className = 'hero-content container';

    const logo = document.createElement('img');
    logo.src = 'logo.png';
    logo.alt = 'СВОЯК';
    logo.className = 'hero-logo';

    const tagline = document.createElement('div');
    tagline.className = 'hero-tagline';
    tagline.textContent = SITE_CONTENT.site.tagline;

    const h1 = document.createElement('h1');
    const sloganParts = SITE_CONTENT.site.slogan.split('.');
    h1.innerHTML = `${sloganParts[0]}.${sloganParts[1]}.<br><span class="accent">${sloganParts[2]}.</span>`;

    const sub = document.createElement('p');
    sub.className = 'hero-sub';
    sub.textContent = SITE_CONTENT.site.description;

    const buttons = document.createElement('div');
    buttons.className = 'hero-buttons';

    const callBtn = document.createElement('a');
    callBtn.href = `tel:${SITE_CONTENT.contacts.phoneRaw}`;
    callBtn.className = 'btn btn--primary';
    callBtn.textContent = '📞 Позвонить';

    const menuBtn = document.createElement('a');
    menuBtn.href = '#menu';
    menuBtn.className = 'btn btn--outline';
    menuBtn.textContent = 'Меню';

    buttons.appendChild(callBtn);
    buttons.appendChild(menuBtn);

    content.appendChild(logo);
    content.appendChild(tagline);
    content.appendChild(h1);
    content.appendChild(sub);
    content.appendChild(buttons);

    const scroll = document.createElement('div');
    scroll.className = 'hero-scroll';
    scroll.innerHTML = '<span>Листайте вниз</span><div class="scroll-line"></div>';

    section.appendChild(bg);
    section.appendChild(glow);
    section.appendChild(content);
    section.appendChild(scroll);

    return section;
}

function buildAbout() {
    const section = document.createElement('section');
    section.className = 'about section section--dark';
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
    grid.className = 'grid grid--4';
    SITE_CONTENT.about.cards.forEach(card => {
        grid.appendChild(Components.aboutCard(card));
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
    MENU_DATA.forEach(cat => {
        categoriesWrap.appendChild(Components.menuCategory(cat));
    });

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
    grid.className = 'grid grid--4';
    for (let i = 1; i <= 40; i++) {
        grid.appendChild(Components.galleryItem(i));
    }

    container.appendChild(header);
    container.appendChild(grid);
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
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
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
            if (entry.isIntersecting) {
                setTimeout(() => entry.target.classList.add('visible'), i * 60);
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}