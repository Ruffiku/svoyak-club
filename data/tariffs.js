// Тарифы на столы
const TARIFFS_DATA = [
    {
        id: 'standard',
        name: 'СТАНДАРТ',
        type: 'Русский бильярд',
        price: 550,
        period: 'за час',
        featured: false,
        features: [
            'Аренда стола',
            'Кий и шары'
        ],
    },
    {
        id: 'premium',
        name: 'ПРЕМИУМ',
        type: 'VIP-зона',
        price: 650,
        period: 'за час',
        featured: true,
        features: [
            'VIP-стол',
            'Отдельная зона'
        ],
    },
    {
        id: 'tournament',
        name: 'ПУЛ',
        type: 'Американский бильярд',
        price: 550,
        period: 'за час',
        featured: false,
        features: [
            'Аренда стола',
            'Кий и шары'
        ],
    },
];