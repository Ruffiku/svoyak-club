// ===== КНИГА ЖАЛОБ И ОТЗЫВОВ =====
const Feedback = {
    submit(data) {
        const key = db.ref('feedback').push().key;
        return db.ref('feedback/' + key).set({
            id: key,
            status: 'new',
            createdAt: new Date().toISOString(),
            ...data
        });
    }
};

function openFeedbackModal() { openModal('feedback'); }

function submitFeedback(e) {
    e.preventDefault();
    const g = n => e.target.elements[n].value.trim();
    const text = g('message');
    if (text.length < 5) { showToast('⚠️ Напишите текст обращения (мин. 5 символов)'); return; }
    const guard = Security.guardSubmit('feedback', 30000);
    if (!guard.ok) { showToast(`⏳ Слишком часто. Подождите ${guard.wait} сек.`); return; }

    const btn = document.getElementById('feedbackSubmitBtn');
    btn.disabled = true; btn.textContent = 'Отправка...';
    Feedback.submit({ name: g('name'), contact: g('contact'), type: g('type'), message: text })
        .then(() => {
            e.target.reset();
            showToast('🙏 Спасибо! Ваше обращение отправлено.');
            closeModal('feedback');
        })
        .catch(() => showToast('❌ Ошибка отправки'))
        .finally(() => { btn.disabled = false; btn.textContent = 'Отправить'; });
}
