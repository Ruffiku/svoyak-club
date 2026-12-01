// ===== ДЫМ ОТ СИГАРЕТ — canvas-частицы, только ПК (>1024px) =====
        /* ===== ДЫМ ОТ СИГАРЕТ — canvas-частицы, только ПК (>1024px) ===== */
        (function() {
            const canvas = document.getElementById('cigaretteSmoke');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            let W = 0, H = 0, rafId = null, running = false;

            function resize() {
                W = canvas.width = canvas.offsetWidth;
                H = canvas.height = canvas.offsetHeight;
            }

            // Мягкий спрайт дыма (один раз)
            const sprite = document.createElement('canvas');
            sprite.width = sprite.height = 128;
            const sctx = sprite.getContext('2d');
            const grad = sctx.createRadialGradient(64, 64, 2, 64, 64, 64);
            grad.addColorStop(0, 'rgba(225,225,230,0.55)');
            grad.addColorStop(0.4, 'rgba(210,212,220,0.22)');
            grad.addColorStop(1, 'rgba(200,205,215,0)');
            sctx.fillStyle = grad;
            sctx.fillRect(0, 0, 128, 128);

            // Несколько "сигарет" — точки, из которых поднимается дым
            const columns = [0.18, 0.5, 0.82].map(fx => ({
                x: fx,               // доля ширины
                drift: (Math.random() - 0.5) * 0.4,
                timer: Math.random() * 60
            }));

            const particles = [];

            function spawn(col) {
                particles.push({
                    x: col.x * W + (Math.random() - 0.5) * 14,
                    y: H * (0.92 + Math.random() * 0.06),
                    vx: (Math.random() - 0.5) * 0.25,
                    vy: -(0.5 + Math.random() * 0.7),      // медленно вверх
                    size: 6 + Math.random() * 10,
                    grow: 0.12 + Math.random() * 0.18,      // расширяется кверху
                    life: 0,
                    maxLife: 260 + Math.random() * 200,     // живёт долго — тонкая струйка
                    wobbleAmp: 0.4 + Math.random() * 0.8,   // колебание как у табачного дыма
                    wobbleSpd: 0.01 + Math.random() * 0.02,
                    wobblePh: Math.random() * Math.PI * 2,
                    rot: Math.random() * Math.PI * 2,
                    rotSpd: (Math.random() - 0.5) * 0.01
                });
            }

            function step() {
                ctx.clearRect(0, 0, W, H);

                for (const col of columns) {
                    col.timer--;
                    if (col.timer <= 0) {
                        spawn(col);
                        col.timer = 4 + Math.random() * 6;  // частая эмиссия — струйка
                    }
                }

                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.life++;
                    if (p.life > p.maxLife || p.y < -60) { particles.splice(i, 1); continue; }

                    const t = p.life / p.maxLife;             // 0..1
                    // Колебание + лёгкий общий снос ("сквозняк")
                    p.x += p.vx + Math.sin(p.life * p.wobbleSpd + p.wobblePh) * p.wobbleAmp * 0.4;
                    p.y += p.vy;
                    // Дым ускоряется и сильнее плывёт вбок с высотой
                    p.vy *= 0.999;
                    p.vx += 0.0015;                            // слабый постоянный снос
                    p.size += p.grow;
                    p.rot += p.rotSpd;

                    // Прозрачность: быстро появляется, плавно тает
                    let a = t < 0.08 ? t / 0.08 : 1 - (t - 0.08) / 0.92;
                    a = Math.max(0, a) * 0.14;                 // слабый, полупрозрачный

                    ctx.save();
                    ctx.globalAlpha = a;
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rot);
                    ctx.drawImage(sprite, -p.size, -p.size * 1.3, p.size * 2, p.size * 2.6);
                    ctx.restore();
                }

                if (running) rafId = requestAnimationFrame(step);
            }

            function start() {
                if (running) return;
                running = true;
                resize();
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
    
