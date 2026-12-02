// ===== КАЛЬЯННЫЙ ДЫМ — рассеяная дымка по всей странице (только ПК >1024px) =====
// В отличие от сигаретных струек, дым здесь широкий, мягкий и «плывущий»:
// крупные медленные клубы поднимаются снизу по всей ширине экрана и растворяются.
(function () {
    const canvas = document.getElementById('hookahSmoke');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });

    let W = 0, H = 0, rafId = null, running = false;
    const particles = [];
    const MAX_PARTICLES = 55;

    function resize() {
        W = canvas.width = canvas.offsetWidth;
        H = canvas.height = canvas.offsetHeight;
    }

    // Мягкий спрайт клуба дыма (рисуем один раз, дальше только drawImage — быстро)
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 256;
    const sctx = sprite.getContext('2d');
    const grad = sctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(215, 222, 218, 0.32)');   // слегка зеленоватый оттенок сукна
    grad.addColorStop(0.45, 'rgba(205, 214, 210, 0.14)');
    grad.addColorStop(1, 'rgba(195, 205, 202, 0)');
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(128, 128, 128, 0, Math.PI * 2);
    sctx.fill();

    function spawn(initial) {
        particles.push({
            x: Math.random() * W,                        // по всей ширине страницы
            y: initial ? Math.random() * H : H + 60 + Math.random() * 80,
            vx: (Math.random() - 0.5) * 0.18,
            vy: -(0.18 + Math.random() * 0.3),           // очень медленно вверх
            size: 70 + Math.random() * 130,              // крупные широкие клубы
            grow: 0.25 + Math.random() * 0.5,            // сильно расползаются
            life: initial ? Math.random() * 400 : 0,
            maxLife: 700 + Math.random() * 500,          // живут долго — рассеянная дымка
            wobbleAmp: 0.15 + Math.random() * 0.35,      // плавное «дыхание» вбок
            wobbleSpd: 0.003 + Math.random() * 0.004,
            wobblePh: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI * 2,
            rotSpd: (Math.random() - 0.5) * 0.0018
        });
    }

    function step() {
        ctx.clearRect(0, 0, W, H);

        // Подсыпаем новые клубы, пока не заполним кадр
        if (particles.length < MAX_PARTICLES && Math.random() < 0.25) {
            spawn(false);
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life++;
            if (p.life > p.maxLife || p.y < -p.size * 2) { particles.splice(i, 1); continue; }

            const t = p.life / p.maxLife; // 0..1

            p.x += p.vx + Math.sin(p.life * p.wobbleSpd + p.wobblePh) * p.wobbleAmp;
            p.y += p.vy;
            p.size += p.grow;             // расширение — ключевое отличие от сигаретного дыма
            p.rot += p.rotSpd;

            // Прозрачность: мягкое появление, долгое растворение
            let a = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
            a = Math.max(0, a) * 0.10;    // слабый, рассеянный

            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.drawImage(sprite, -p.size, -p.size, p.size * 2, p.size * 2);
            ctx.restore();
        }

        if (running) rafId = requestAnimationFrame(step);
    }

    function start() {
        if (running) return;
        running = true;
        resize();
        for (let i = 0; i < 22; i++) spawn(true); // сразу плотная дымка
        rafId = requestAnimationFrame(step);
    }

    function stop() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        particles.length = 0;
        ctx.clearRect(0, 0, W, H);
    }

    const mq = window.matchMedia('(min-width: 1025px)');
    function handle(e) { e.matches ? start() : stop(); }
    mq.addEventListener('change', handle);
    window.addEventListener('resize', () => { if (running) resize(); });
    if (mq.matches) start();
})();
