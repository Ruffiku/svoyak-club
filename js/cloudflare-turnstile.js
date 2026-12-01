// ===== Cloudflare Turnstile — «не бот» перед бронью/заказом =====
// sitekey берётся из Firebase (config/turnstileSiteKey). Если ключ не задан —
// используется graceful fallback (локальная математическая капча), чтобы сайт работал.
const Turnstile = {
    _widgetId: null,
    _token: null,
    _verified: false,
    scriptPromise: null,

    getScript() {
        return new Promise(res => {
            if (window.turnstile) return res();
            const s = document.createElement('script');
            s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            s.async = true;
            s.defer = true;
            s.onload = res;
            s.onerror = () => res(); // не критично — сработает fallback
            document.head.appendChild(s);
        });
    },

    async init() {
        this._token = null;
        this._verified = false;
        try {
            const snap = await db.ref('config/turnstileSiteKey').once('value');
            const key = snap.val();
            if (!key) return; // ключ не настроен — fallback активен
            await this.getScript();
            if (!window.turnstile) return;
            const el = document.getElementById('turnstileWidget');
            if (!el) return;
            el.style.display = 'block';
            this._widgetId = turnstile.render(el, {
                sitekey: key,
                theme: 'dark',
                callback: token => { this._token = token; this._verified = true; },
                'error-callback': () => { this._verified = false; }
            });
        } catch (e) { /* fallback */ }
    },

    // Возвращает Promise<boolean>: подтверждён ли пользователь
    verify() {
        if (this._verified && this._token) return Promise.resolve(true);
        if (document.getElementById('turnstileWidget')?.style.display === 'block') {
            showToast('☝️ Сначала пройдите проверку «я не робот»');
            return Promise.resolve(false);
        }
        // Fallback-капча, если Turnstile не настроен
        return this.localChallenge();
    },

    localChallenge() {
        return new Promise(resolve => {
            let ov = document.getElementById('fallbackCaptcha');
            if (!ov) {
                ov = document.createElement('div');
                ov.id = 'fallbackCaptcha';
                ov.className = 'captcha-overlay';
                ov.innerHTML = `<div class="captcha-box">
                    <h3>Подтвердите, что вы не робот</h3>
                    <p class="captcha-q" id="captchaQ"></p>
                    <input type="text" inputmode="numeric" id="captchaA" class="captcha-input" placeholder="Ваш ответ" autocomplete="off">
                    <div class="captcha-actions">
                        <button class="btn-submit captcha-ok" id="captchaOk">Проверить</button>
                        <button class="btn-cancel captcha-no" id="captchaNo">Отмена</button>
                    </div>
                </div>`;
                document.body.appendChild(ov);
            }
            const a = Math.floor(Math.random() * 7) + 2;
            const b = Math.floor(Math.random() * 6) + 2;
            document.getElementById('captchaQ').textContent = `Сколько будет ${a} × ${b}?`;
            ov.classList.add('active');
            const inp = document.getElementById('captchaA');
            inp.value = '';
            setTimeout(() => inp.focus(), 100);
            const close = () => { ov.classList.remove('active'); cleanup(); };
            const ok = () => {
                if (parseInt(inp.value) === a * b) { close(); resolve(true); }
                else { inp.value = ''; inp.placeholder = 'Неверно, попробуйте ещё'; }
            };
            const onKey = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
            document.getElementById('captchaOk').onclick = ok;
            document.getElementById('captchaNo').onclick = () => { close(); resolve(false); };
            inp.onkeydown = onKey;
            function cleanup() {
                document.getElementById('captchaOk').onclick = null;
                document.getElementById('captchaNo').onclick = null;
                inp.onkeydown = null;
            }
        });
    }
};
