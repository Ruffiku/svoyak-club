// Меню клуба — только цены, без остатков
// Фото товаров кладём в папку menu-images/ (например: menu-images/pepperoni.jpg)
// Если фото нет — поле image можно оставить пустым, покажется заглушка

const MENU_DATA = [
    {
        id: 'drinks',
        name: 'Безалкогольные напитки',
        icon: '🥤',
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
        id: 'coffee',
        name: 'Кофе и чай',
        icon: '☕',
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
        id: 'food',
        name: 'Еда',
        icon: '🍕',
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
        id: 'snacks',
        name: 'Снеки',
        icon: '🥜',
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
        id: 'beer',
        name: 'Пиво',
        icon: '🍻',
        items: [
            { code: '20000006', name: 'Пиво Б/А', price: 200, image: '' },
            { code: '20000005', name: 'Пиво Бутылочное', price: 250, image: '' },
            { code: '20000004', name: 'Пиво Разливное 0,5л', price: 250, image: '' },
        ],
    },
    {
        id: 'billiard',
        name: 'Бильярдные принадлежности',
        icon: '🎱',
        items: [
            { code: '20000046', name: 'Прокат кия', price: 100, image: '' },
            { code: '20000047', name: 'Перчатка бильярдная', price: 250, image: '' },
            { code: '20000049', name: 'Перчатка бильярдная 300', price: 300, image: '' },
        ],
    },
];