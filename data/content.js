// ===== ДЕФОЛТНЫЕ ДАННЫЕ (если Firebase пуст) =====
const DEFAULT_CONTENT = {
    site: {
        name: 'СВОЯК',
        tagline: 'Бильярдный клуб в Чехове',
        slogan: 'ИГРАЙ. ОТДЫХАЙ. ПОБЕЖДАЙ.',
        description: 'Профессиональные столы, приятная музыка и атмосфера, в которую хочется возвращаться. Работаем ежедневно с 14:00 до 3:00.',
    },
    nav: [
        { id: 'about', label: 'О клубе' },
        { id: 'menu', label: 'Меню' },
        { id: 'tariffs', label: 'Тарифы' },
        { id: 'gallery', label: 'Галерея' },
        { id: 'booking', label: 'Бронирование' },
        { id: 'contacts', label: 'Контакты' },
    ],
    about: {
        label: 'О клубе',
        title: 'Почему СВОЯК',
        description: 'Место, где бильярд встречается с музыкой, а хорошая компания — с отличным настроением',
        cards: [
            { icon: '🎱', title: 'Профессиональные столы', text: 'Русский бильярд, пул и снукер. Идеальное сукно, выверенная геометрия и качественные кии.' },
            { icon: '🎸', title: 'Приятная музыка', text: 'Рок, блюз, акустика. Музыка, которая создаёт настроение.' },
            { icon: '🍺', title: 'Бар и кухня', text: 'Крафтовое пиво, авторские коктейли и сытные закуски. Всё для идеального вечера.' },
        ],
    },
    contacts: {
        label: 'Контакты',
        title: 'Как нас найти',
        description: 'Ждём вас каждый день с 14:00 до 3:00',
        address: 'Московская область, г. Чехов,<br>улица Полиграфистов, 1, стр. 2Б',
        phone: '+7 (915) 066-86-86',
        phoneRaw: '+79150668686',
        hours: 'Ежедневно: 14:00 — 3:00<br>Без выходных, 7/0',
        messengers: 'Telegram / WhatsApp:<br>+7 (915) 066-86-86',
        mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2244.8!2d37.465194!3d55.157056!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNTXCsDA5JzI1LjQiTiAzN8KwMjcnNTQuNyJF!5e0!3m2!1sru!2sru!4v1',
    },
    footer: {
        copy: '© 2026 Бильярдный клуб СВОЯК, Чехов',
        socials: [
            { icon: '✈️', title: 'Telegram', href: '#' },
            { icon: '💬', title: 'VK', href: '#' },
            { icon: '📱', title: 'WhatsApp', href: 'https://wa.me/79150668686' },
        ],
    },
};

const DEFAULT_MENU = [
    {
        id: 'drinks', name: 'Безалкогольные напитки', icon: '🥤',
        items: [
            { code: '20000007', name: 'Адреналин 0,4л', price: 220, image: '' },
            { code: '20000020', name: 'Вода 0,5л', price: 80, image: '' },
            { code: '20000008', name: 'Кола 0,5л', price: 160, image: '' },
            { code: '20000059', name: 'Лимонад б/а 0,3л', price: 150, image: '' },
            { code: '20000019', name: 'Натахтари 0,5л', price: 170, image: '' },
            { code: '20000021', name: 'Сок 1л', price: 280, image: '' },
        ],
    },
    {
        id: 'coffee', name: 'Кофе и чай', icon: '☕',
        items: [
            { code: '20000013', name: 'Эспрессо', price: 100, image: '' },
            { code: '20000011', name: 'Кофе Американо', price: 120, image: '' },
            { code: '20000012', name: 'Капучино/Латте', price: 200, image: '' },
            { code: '20000038', name: 'Сироп 20мл', price: 30, image: '' },
            { code: '20000052', name: 'Чай кружка зелёный 200мл', price: 70, image: '' },
            { code: '20000009', name: 'Чай кружка чёрный 200мл', price: 70, image: '' },
            { code: '20000037', name: 'Чай Фруктовый 200мл', price: 160, image: '' },
            { code: '20000010', name: 'Чай Чайник 0,5л', price: 250, image: '' },
        ],
    },
    {
        id: 'food', name: 'Еда', icon: '🍕',
        items: [
            { code: '20000045', name: 'Картофель фри 150гр', price: 200, image: '' },
            { code: '20000042', name: 'Наггетсы', price: 300, image: '' },
            { code: '20000068', name: 'Сырные палочки 5шт (100гр)', price: 200, image: '' },
            { code: '20000063', name: 'Ходстеры 200гр', price: 250, image: '' },
            { code: '20000041', name: 'Пицца Пепперони', price: 650, image: '' },
            { code: '20000040', name: 'Пицца 4 Сыра', price: 720, image: '' },
            { code: '20000044', name: 'Пицца Баварская', price: 730, image: '' },
            { code: '20000066', name: 'Пицца Карбонара', price: 730, image: '' },
            { code: '20000039', name: 'Пицца Мясная', price: 760, image: '' },
            { code: '20000043', name: 'Пицца Цыплёнок песто', price: 760, image: '' },
        ],
    },
    {
        id: 'snacks', name: 'Снеки', icon: '🥜',
        items: [
            { code: '20000025', name: 'Гренки 50гр', price: 70, image: '' },
            { code: '20000022', name: 'Архис 100гр', price: 110, image: '' },
            { code: '20000064', name: 'Курт 100гр', price: 200, image: '' },
            { code: '20000065', name: 'Соломка Рыбная', price: 200, image: '' },
            { code: '20000023', name: 'Фисташки 100гр', price: 270, image: '' },
            { code: '20000024', name: 'Кешью 100гр', price: 250, image: '' },
            { code: '20000061', name: 'Мясные чипсы 100гр', price: 400, image: '' },
            { code: '20000062', name: 'Жгутики брусничные 100гр', price: 400, image: '' },
        ],
    },
    {
        id: 'beer', name: 'Пиво', icon: '🍻',
        items: [
            { code: '20000006', name: 'Пиво Б/А', price: 200, image: '' },
            { code: '20000051', name: 'Новая кега', price: 220, image: '' },
            { code: '20000005', name: 'Пиво Бутылочное', price: 250, image: '' },
            { code: '20000004', name: 'Пиво Разливное 0,5л', price: 250, image: '' },
        ],
    },
    {
        id: 'billiard', name: 'Бильярдные принадлежности', icon: '🎱',
        items: [
            { code: '20000046', name: 'Прокат кия', price: 100, image: '' },
            { code: '20000047', name: 'Перчатка бильярдная', price: 250, image: '' },
            { code: '20000049', name: 'Перчатка бильярдная 300', price: 300, image: '' },
        ],
    },
];

const DEFAULT_TARIFFS = [
    { id: 'standard', name: 'СТАНДАРТ', type: 'Русский бильярд', price: 550, period: 'за час', featured: false, features: ['Аренда стола', 'Кий и шары'] },
    { id: 'premium', name: 'ПРЕМИУМ', type: 'VIP-зона', price: 650, period: 'за час', featured: true, features: ['VIP-стол', 'Отдельная зона'] },
    { id: 'pool', name: 'ПУЛ', type: 'Американский бильярд', price: 550, period: 'за час', featured: false, features: ['Аренда стола', 'Кий и шары'] },
];

const DEFAULT_GALLERY = Array.from({ length: 40 }, (_, i) => ({
    id: i + 1,
    url: `gallery/${i + 1}.jpg`,
    title: `Фото ${i + 1}`,
}));

// ===== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ =====
let SITE_CONTENT = JSON.parse(JSON.stringify(DEFAULT_CONTENT));
let MENU_DATA = JSON.parse(JSON.stringify(DEFAULT_MENU));
let TARIFFS_DATA = JSON.parse(JSON.stringify(DEFAULT_TARIFFS));
let GALLERY_DATA = JSON.parse(JSON.stringify(DEFAULT_GALLERY));

// ===== ЗАГРУЗКА ИЗ FIREBASE =====
async function loadSiteData() {
    try {
        const [contentSnap, menuSnap, tariffsSnap, gallerySnap] = await Promise.all([
            db.ref('content').once('value'),
            db.ref('menu').once('value'),
            db.ref('tariffs').once('value'),
            db.ref('gallery').once('value'),
        ]);

        const c = contentSnap.val();
        if (c) {
            if (c.site) SITE_CONTENT.site = { ...DEFAULT_CONTENT.site, ...c.site };
            if (c.contacts) SITE_CONTENT.contacts = { ...DEFAULT_CONTENT.contacts, ...c.contacts };
        }

        const m = menuSnap.val();
        if (m) MENU_DATA = Object.values(m);

        const t = tariffsSnap.val();
        if (t) TARIFFS_DATA = Object.values(t);

        const g = gallerySnap.val();
        if (g) GALLERY_DATA = Object.values(g);
    } catch (err) {
        console.warn('Firebase не загружен, используем дефолтные данные:', err);
    }
}