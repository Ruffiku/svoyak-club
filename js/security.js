// ===== КЛИЕНТСКАЯ ЗАЩИТА: троттлинг запросов, лимиты действий, санитайзер =====
const Security = {
    _actions: {},

    // Ограничивает частоту обращений к узлу БД (защита от флуда/DDoS-подобных запросов)
    canQuery(path, maxPerWindow = 20, windowMs = 10000) {
        const now = Date.now();
        const list = (this._actions[path] || []).filter(t => now - t < windowMs);
        if (list.length >= maxPerWindow) return false;
        list.push(now);
        this._actions[path] = list;
        return true;
    },

    // Простой токен-бампер: между отправками форм должен быть зазор
    guardSubmit(key, minIntervalMs = 5000) {
        const last = parseInt(sessionStorage.getItem('sg_' + key) || '0');
        const now = Date.now();
        if (now - last < minIntervalMs) {
            const wait = Math.ceil((minIntervalMs - (now - last)) / 1000);
            return { ok: false, wait };
        }
        sessionStorage.setItem('sg_' + key, String(now));
        return { ok: true };
    },

    // Экранирование HTML при вставке пользовательских данных
    esc(str) {
        return String(str ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    },

    // Санитайзер для текстов из админки (разрешены только br/b/i)
    clean(html) {
        const div = document.createElement('div');
        div.textContent = String(html ?? '');
        return div.innerHTML.replace(/&lt;br\s*\/?&gt;/gi, '<br>').replace(/&lt;(\/?)(b|i)&gt;/gi, '<$1$2>');
    }
};
