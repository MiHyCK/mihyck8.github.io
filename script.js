document.addEventListener('DOMContentLoaded', () => {
    const openBtn = document.getElementById('openFormBtn');
    const closeBtn = document.getElementById('closeFormBtn');
    const modalEl = document.getElementById('feedbackModal');
    const form = document.getElementById('feedbackForm');
    const submitBtn = document.getElementById('submitBtn');
    const statusDiv = document.getElementById('statusMessage');

    const FORMCARRY_ENDPOINT = 'https://formcarry.com/s/RP8rwKl6Cws';
    const STORAGE_KEY = 'feedback_form_data';

    const bsModal = new bootstrap.Modal(modalEl, { backdrop: 'static', keyboard: false });

    function openModal(pushState = true) {
        restoreFormData();
        bsModal.show();
        if (pushState) {
            history.pushState({ modal: 'open' }, '', '#feedback-form');
        }
    }

    function closeModal(pushState = true) {
        bsModal.hide();
        if (pushState) {
            history.pushState({ modal: 'closed' }, '', window.location.pathname + window.location.search);
        }
    }

    window.addEventListener('popstate', () => {
        if (modalEl.classList.contains('show')) {
            closeModal(false);
        }
    });

    if (window.location.hash === '#feedback-form') {
        openModal(false);
    }

    const formInputs = form.querySelectorAll('input:not([type="checkbox"]), textarea');
    const consentCheckbox = document.getElementById('consent');

    function restoreFormData() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;
        try {
            const data = JSON.parse(saved);
            formInputs.forEach(input => {
                if (data[input.name]) input.value = data[input.name];
            });
            if (data.consent) consentCheckbox.checked = true;
        } catch (e) {
            console.warn('Ошибка восстановления данных', e);
        }
    }

    form.addEventListener('input', () => {
        const data = {};
        formInputs.forEach(input => { data[input.name] = input.value; });
        data.consent = consentCheckbox.checked;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    });

    function clearFormData() {
        localStorage.removeItem(STORAGE_KEY);
        form.reset();
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
        statusDiv.className = 'alert d-none';

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        delete data._gotcha;

        try {
            const response = await fetch(FORMCARRY_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.code === 200 || result.status === 'success') {
                showStatus('Сообщение успешно отправлено!', 'success');
                clearFormData();
            } else {
                showStatus(result.message || 'Произошла ошибка при отправке.', 'error');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            showStatus('Ошибка сети. Проверьте подключение к интернету.', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Отправить';
        }
    });

    function showStatus(message, type) {
        statusDiv.textContent = message;
        statusDiv.className = `alert alert-${type === 'success' ? 'success' : 'danger'}`;
    }

    openBtn.addEventListener('click', () => openModal(true));
    closeBtn.addEventListener('click', () => closeModal(true));
});