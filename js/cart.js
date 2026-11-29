// ===== FIREBASE КОНФИГ =====
const firebaseConfig = {
    apiKey: "AIzaSyAug-cJkUqZ5aQ_nBJjTtm3b3wVdnerFPc",
    authDomain: "svoyak-club.firebaseapp.com",
    databaseURL: "https://svoyak-club-default-rtdb.europe-west1.firebasedatabase.app", // ⚠️ ВСТАВЬ СЮДА СВОЙ URL ИЗ FIREBASE CONSOLE
    projectId: "svoyak-club",
    storageBucket: "svoyak-club.firebasestorage.app",
    messagingSenderId: "812947631555",
    appId: "1:812947631555:web:2d630f71a43b1170992176"
};

// Инициализация Firebase
if (!firebase.apps || firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

// ===== КОРЗИНА =====
const Cart = {
    items: [],

    init() {
        this.load();
        this.updateFab();
    },

    load() {
        try {
            const saved = localStorage.getItem('svoyak_cart');
            if (saved) this.items = JSON.parse(saved);
        } catch (e) { this.items = []; }
    },

    save() {
        localStorage.setItem('svoyak_cart', JSON.stringify(this.items));
        this.updateFab();
    },

    add(item) {
        const existing = this.items.find(i => i.code === item.code);
        if (existing) {
            existing.qty++;
        } else {
            this.items.push({ ...item, qty: 1 });
        }
        this.save();
        Components.toast(`✓ ${item.name} добавлен в корзину`);

        const fab = document.getElementById('cartFab');
        if (fab) {
            fab.style.transform = 'scale(1.2)';
            setTimeout(() => fab.style.transform = 'scale(1)', 300);
        }
    },

    increase(code) {
        const item = this.items.find(i => i.code === code);
        if (item) { item.qty++; this.save(); this.renderItems(); }
    },

    decrease(code) {
        const item = this.items.find(i => i.code === code);
        if (item) {
            item.qty--;
            if (item.qty <= 0) {
                this.items = this.items.filter(i => i.code !== code);
            }
            this.save();
            this.renderItems();
        }
    },

    getTotal() {
        return this.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    },

    getCount() {
        return this.items.reduce((sum, item) => sum + item.qty, 0);
    },

    updateFab() {
        const countEl = document.getElementById('cartCount');
        const fab = document.getElementById('cartFab');
        if (countEl) countEl.textContent = this.getCount();
        if (fab) {
            fab.classList.toggle('has-items', this.getCount() > 0);
        }
    },

    openModal() {
        const modal = document.getElementById('cartModal');
        if (modal) {
            this.renderItems();
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    },

    closeModal() {
        const modal = document.getElementById('cartModal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    },

    renderItems() {
        const list = document.getElementById('cartItemsList');
        const totalEl = document.getElementById('cartTotal');
        const submitBtn = document.getElementById('cartSubmitBtn');

        if (!list) return;
        list.innerHTML = '';

        if (this.items.length === 0) {
            list.innerHTML = '<div class="cart-empty">Корзина пуста 🍽️</div>';
            if (submitBtn) submitBtn.disabled = true;
        } else {
            this.items.forEach(item => {
                list.appendChild(Components.cartItemRow(item));
            });
            if (submitBtn) submitBtn.disabled = false;
        }

        if (totalEl) totalEl.textContent = `${this.getTotal().toLocaleString('ru-RU')} ₽`;
    },

    submit() {
        if (this.items.length === 0) {
            Components.toast('⚠️ Корзина пуста');
            return;
        }

        const name = document.getElementById('cartName').value.trim();
        const phone = document.getElementById('cartPhone').value.trim();
        const table = document.getElementById('cartTable').value.trim();
        const comment = document.getElementById('cartComment').value.trim();

        if (!name || !phone) {
            Components.toast('⚠️ Укажите имя и телефон');
            return;
        }

        const order = {
            id: 'ORD-' + Date.now().toString(36).toUpperCase(),
            date: new Date().toISOString(),
            customer: { name, phone, table, comment },
            items: JSON.parse(JSON.stringify(this.items)),
            total: this.getTotal(),
            status: 'pending',
        };

        const submitBtn = document.getElementById('cartSubmitBtn');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Отправка...';
        }

        // Отправляем в Firebase
        db.ref('orders/' + order.id).set(order)
            .then(() => {
                this.items = [];
                this.save();
                this.closeModal();

                document.getElementById('cartName').value = '';
                document.getElementById('cartPhone').value = '';
                document.getElementById('cartTable').value = '';
                document.getElementById('cartComment').value = '';

                Components.toast('✅ Заказ оформлен! Ожидайте подтверждения.');

                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Оформить заказ';
                }
            })
            .catch(err => {
                console.error('Ошибка отправки:', err);
                Components.toast('❌ Ошибка отправки. Попробуйте ещё раз.');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Оформить заказ';
                }
            });
    },
};
