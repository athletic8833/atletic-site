document.addEventListener('DOMContentLoaded', function () {
    const nav = document.getElementById('main-nav');
    const menuButton = document.querySelector('.mobile-menu-toggle');
    if (nav && menuButton) {
        menuButton.addEventListener('click', function () {
            const isOpen = nav.classList.toggle('menu-open');
            menuButton.setAttribute('aria-expanded', String(isOpen));
            menuButton.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
        });
    }

    document.querySelectorAll('.sveden-menu a').forEach(function (link) {
        const current = link.getAttribute('href');
        if (current && location.pathname.endsWith('/' + current)) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
    });

    document.querySelectorAll('.table-scroll, .table-wrap').forEach(function (wrapper) {
        wrapper.setAttribute('tabindex', '0');
        wrapper.setAttribute('role', 'region');
        if (!wrapper.hasAttribute('aria-label')) {
            wrapper.setAttribute('aria-label', 'Таблица. На узком экране прокручивайте по горизонтали.');
        }
    });

    document.querySelectorAll('a[target="_blank"]').forEach(function (link) {
        link.setAttribute('rel', 'noopener noreferrer');
    });
});
document.addEventListener('DOMContentLoaded', () => {
    const tabs = Array.from(document.querySelectorAll('[data-tab]'));
    const panels = Array.from(document.querySelectorAll('[data-panel]'));
    if (!tabs.length || !panels.length) return;

    const activateTab = (target, focusTab = false) => {
        tabs.forEach((btn) => {
            const active = btn.dataset.tab === target;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', String(active));
            btn.tabIndex = active ? 0 : -1;
            if (active && focusTab) btn.focus();
        });

        panels.forEach((panel) => {
            panel.hidden = panel.dataset.panel !== target;
        });
    };

    tabs.forEach((btn, idx) => {
        btn.addEventListener('click', () => activateTab(btn.dataset.tab || ''));
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                const dir = e.key === 'ArrowRight' ? 1 : -1;
                const nextBtn = tabs[(idx + dir + tabs.length) % tabs.length];
                activateTab(nextBtn.dataset.tab || '', true);
            }
        });
    });

    const initialActive = tabs.find((b) => b.classList.contains('is-active')) || tabs[0];
    activateTab(initialActive.dataset.tab || '');
});
