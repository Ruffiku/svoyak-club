// ===== БРОНИРОВАНИЕ СТОЛОВ — безопасная отправка в Firebase =====
// Использует глобальный db из js/firebase-config.js.
// Запись идёт через транзакцию: если стол на это время уже занят (гонка/бот),
// бронь НЕ создаётся — это исключает фейковые «дубли» броней.
const Booking = {
    NON_BLOCKING: ['rejected', 'cancelled', 'completed', 'archived'],

    _overlap(aStart, aEnd, bStart, bEnd) {
        return aStart < bEnd && aEnd > bStart;
    },

    submit(data) {
        return new Promise((resolve, reject) => {
            const id = 'BK-' + Date.now().toString(36).toUpperCase();
            const booking = {
                id,
                status: 'pending',
                createdAt: new Date().toISOString(),
                ...data
            };

            db.ref('bookings').transaction(current => {
                const bookings = current || {};
                const start = this._toMin(booking.time);
                const end = start + Number(booking.hours) * 60;

                for (const b of Object.values(bookings)) {
                    const active = !b.status || !this.NON_BLOCKING.includes(b.status);
                    if (b.table === booking.table && b.date === booking.date && active) {
                        if (this._overlap(start, end, this._toMin(b.time), this._toMin(b.time) + Number(b.hours || 1) * 60)) {
                            // Стол занят — отменяем запись
                            return; // abort
                        }
                    }
                }
                bookings[id] = booking;
                return bookings;
            }).then(res => {
                if (res.committed) resolve(booking);
                else reject(new Error('СТОЛ_ЗАНЯТ'));
            }).catch(reject);
        });
    },

    _toMin(time) {
        const [h, m] = String(time).split(':').map(Number);
        let min = h * 60 + m;
        if (min < 6 * 60) min += 24 * 60; // ночное время после полуночи — «следующий день»
        return min;
    }
};
