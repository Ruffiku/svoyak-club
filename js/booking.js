// Бронирование столов — отправка в Firebase
// Использует глобальный db из cart.js (подключается ПОСЛЕ cart.js)

const Booking = {
    submit(data) {
        return new Promise((resolve, reject) => {
            const booking = {
                id: 'BK-' + Date.now().toString(36).toUpperCase(),
                date: new Date().toISOString(),
                status: 'pending',
                ...data
            };

            db.ref('bookings/' + booking.id).set(booking)
                .then(() => resolve(booking))
                .catch(err => reject(err));
        });
    }
};