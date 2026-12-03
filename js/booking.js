// ===== БРОНИРОВАНИЕ СТОЛОВ — безопасная отправка в Firebase =====
// Использует глобальный db из js/firebase-config.js.
// Запись идёт через транзакцию: если стол на это время уже занят (гонка/бот),
// бронь НЕ создаётся — это исключает фейковые «дубли» броней.
const Booking = {
    NON_BLOCKING: ['rejected', 'cancelled', 'completed', 'archived'],

    _overlap(aStart, aEnd, bStart, bEnd) {
        return aStart < bEnd && aEnd > bStart;
    },

// ===== ПРОВЕРКА ВРЕМЕНИ РАБОТЫ КЛУБА =====
function isOutsideWorkingHours(time) {
    const [h, m] = String(time).split(':').map(Number);
    let min = h * 60 + m;
    // Время 03:00-14:00 - клуб закрыт
    // 00:00-02:59 = ночное время (после полуночи) - это продолжение предыдущего дня
    // 14:00-02:59 следующего дня = рабочее время
    return min >= 3 * 60 && min < 14 * 60; // 180-840 минут
}

// Модифицируем существующую функцию submitBooking
const originalDoSubmitBooking = doSubmitBooking;
doSubmitBooking = function(form, formData) {
    const time = formData.get('time');
    if (isOutsideWorkingHours(time)) {
        showToast('❌ Клуб работает с 14:00 до 03:00. Выберите другое время.');
        return;
    }
    originalDoSubmitBooking(form, formData);
};
    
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
