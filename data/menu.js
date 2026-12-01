// Резервные (fallback) данные меню.
// Основной источник — Firebase Realtime Database, ветка "menu".
// Этот файл используется только если БД недоступна или пуста.
// Формат совместим с normalizeMenu() в js/menu-page.js и js/admin.js.

window.MENU_DATA = [
    {
        icon: '🍽️', name: 'Горячие блюда', order: 1,
        items: [
            { code: 'karbonara', name: 'Паста карбонара', price: 420, image: 'karbonara.png' },
            { code: 'grill-meat', name: 'Мясо гриль с гарниром', price: 490, image: 'meat.png' }
        ]
    },
    {
        icon: '🍕', name: 'Пицца', order: 2,
        items: [
            { code: 'margarita', name: 'Пицца «Маргарита»', price: 390, image: 'margarita.png' },
            { code: 'pepperoni', name: 'Пицца «Пепперони»', price: 450, image: 'peperon.png' },
            { code: 'four-cheese', name: 'Пицца «4 сыра»', price: 470, image: '4cheese.png' }
        ]
    },
    {
        icon: '🍺', name: 'Напитки', order: 3,
        items: [
            { code: 'beer-bavaria', name: 'Пиво баварское, 0,5 л', price: 280, image: 'bavar.png' },
            { code: 'lemonade', name: 'Лимонад домашний', price: 180, image: 'grusha.png' },
            { code: 'tea-coffee', name: 'Чай / кофе', price: 120, image: '' }
        ]
    },
    {
        icon: '🥨', name: 'Снеки', order: 4,
        items: [
            { code: 'cheese-sticks', name: 'Сырные палочки', price: 220, image: 'stick.png' },
            { code: 'snack-set', name: 'Снек-сет к пиву', price: 350, image: 'palochki.png' }
        ]
    }
];