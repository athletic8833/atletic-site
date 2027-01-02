(function () {
    'use strict';

    var SUPABASE_URL = 'https://qpgpltjwcnweowtpdbfl.supabase.co';
    var SUPABASE_KEY = 'sb_publishable_lWsrxpQXi_4n2P93iUK0Ng_6_LGO_0b';
    var CLUB_WHATSAPP = '79199938833';
    var STORAGE_BUCKET = 'club-materials';
    var USERS_CACHE_KEY = 'athletic_profiles_fallback_v1';

    var THEME_KEY = 'athletic_theme';
    var ACCESS_KEY = 'athletic_access';
    var NEWS_STORAGE_KEY = 'athletic_club_news_v1';
    var MAX_NEWS_IMAGE_BYTES = 5 * 1024 * 1024;

    var RETRAINING_PROGRAMS = [
        { id: 'coach-teacher', num: '01', title: 'Тренер - преподаватель', files: [] },
        { id: 'org-manager', num: '02', title: 'Руководитель спортивной организации', files: [] },
        { id: 'lfk-instructor', num: '03', title: 'Инструктор по ЛФК', files: [] }
    ];

    var ROLE_LABELS = {
        is_admin: 'Админ',
        is_owner: 'Владелец',
        is_teacher: 'Тренер',
        is_retraining: 'Профпереподготовка',
        is_student: 'Ученик'
    };

    var ACCESS_CLASSES = [
        'access-font-large',
        'access-hide-images',
        'access-contrast-dark',
        'access-contrast-light'
    ];

    function readStorage(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) {}
    }

    function logDev(context, err) {
        console.warn('[CABINET]', context, err && err.message ? err.message : err || '');
    }

    function isValidEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }

    function firstName(fullName) {
        var parts = String(fullName || '').trim().split(/\s+/);
        return parts[0] || '';
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function sanitizeFileName(name) {
        return (
            String(name || 'file')
                .replace(/[^a-zA-Z0-9._-]+/g, '_')
                .replace(/^_+|_+$/g, '') || 'file'
        );
    }

    // тема и версия для слабовидящих
    (function initThemeAndAccessibility() {
        var themeBtn = document.getElementById('theme-toggle');
        var themeMeta = document.getElementById('site-theme-color');
        var accessToggle = document.getElementById('accessibility-toggle');
        var accessPanel = document.getElementById('accessibility-panel');
        var accessClose = accessPanel ? accessPanel.querySelector('.accessibility-close') : null;
        var accessButtons = accessPanel ? accessPanel.querySelectorAll('[data-access]') : [];

        function applyTheme(theme) {
            var isLight = theme === 'light';
            if (isLight) {
                document.body.setAttribute('data-theme', 'light');
            } else {
                document.body.removeAttribute('data-theme');
            }

            if (themeMeta) {
                themeMeta.setAttribute('content', isLight ? '#ffffff' : '#080808');
            }

            if (themeBtn) {
                themeBtn.setAttribute('aria-pressed', String(isLight));
                themeBtn.setAttribute('aria-label', isLight ? 'Включить тёмную тему' : 'Включить светлую тему');
                var label = themeBtn.querySelector('.theme-toggle-label');
                var icon = themeBtn.querySelector('.theme-toggle-icon');
                if (label) label.textContent = isLight ? 'Тёмная тема' : 'Светлая тема';
                if (icon) icon.textContent = isLight ? '☀' : '☾';
            }
        }

        function loadAccessState() {
            var raw = readStorage(ACCESS_KEY);
            if (!raw) return {};
            try {
                var parsed = JSON.parse(raw);
                return parsed && typeof parsed === 'object' ? parsed : {};
            } catch (e) {
                return {};
            }
        }

        function applyAccessState(state) {
            var hasDark = Boolean(state['contrast-dark']);
            var hasLight = Boolean(state['contrast-light']);
            if (hasDark && hasLight) {
                hasLight = false;
                state['contrast-light'] = false;
            }

            document.body.classList.toggle('access-font-large', Boolean(state['font-large']));
            document.body.classList.toggle('access-hide-images', Boolean(state['hide-images']));
            document.body.classList.toggle('access-contrast-dark', hasDark);
            document.body.classList.toggle('access-contrast-light', hasLight);

            accessButtons.forEach(function (btn) {
                var mode = btn.getAttribute('data-access');
                if (mode === 'reset') return;
                btn.setAttribute('aria-pressed', String(Boolean(state[mode])));
            });

            writeStorage(ACCESS_KEY, JSON.stringify(state));
        }

        function setPanelOpen(open) {
            if (!accessPanel || !accessToggle) return;
            accessPanel.hidden = !open;
            accessPanel.setAttribute('aria-hidden', String(!open));
            accessPanel.classList.toggle('active', open);
            accessToggle.setAttribute('aria-expanded', String(open));
        }

        var savedTheme = readStorage(THEME_KEY);
        applyTheme(savedTheme === 'light' ? 'light' : 'dark');

        if (themeBtn) {
            themeBtn.addEventListener('click', function () {
                var next = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
                writeStorage(THEME_KEY, next);
                applyTheme(next);
            });
        }

        var accessState = loadAccessState();
        applyAccessState(accessState);
        setPanelOpen(false);

        if (accessToggle && accessPanel) {
            accessToggle.addEventListener('click', function (event) {
                event.stopPropagation();
                var isOpen = accessToggle.getAttribute('aria-expanded') === 'true';
                setPanelOpen(!isOpen);
            });

            if (accessClose) {
                accessClose.addEventListener('click', function (event) {
                    event.stopPropagation();
                    setPanelOpen(false);
                    accessToggle.focus();
                });
            }

            accessButtons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var mode = btn.getAttribute('data-access');
                    if (mode === 'reset') {
                        accessState = {};
                        ACCESS_CLASSES.forEach(function (cls) {
                            document.body.classList.remove(cls);
                        });
                        applyAccessState(accessState);
                        return;
                    }

                    accessState[mode] = !accessState[mode];
                    if (mode === 'contrast-dark' && accessState[mode]) {
                        accessState['contrast-light'] = false;
                    }
                    if (mode === 'contrast-light' && accessState[mode]) {
                        accessState['contrast-dark'] = false;
                    }
                    applyAccessState(accessState);
                });
            });

            document.addEventListener('click', function (event) {
                if (accessPanel.hidden) return;
                if (!accessPanel.contains(event.target) && !accessToggle.contains(event.target)) {
                    setPanelOpen(false);
                }
            });

            document.addEventListener('keydown', function (event) {
                if (event.key === 'Escape' && !accessPanel.hidden) {
                    setPanelOpen(false);
                    accessToggle.focus();
                }
            });
        }
    })();

    // модальное окно и лента новостей
    (function initNewsModule() {
        var openBtn = document.getElementById('news-open-modal');
        var modal = document.getElementById('news-modal');
        var form = document.getElementById('news-form');
        var listEl = document.getElementById('news-list');
        var emptyEl = document.getElementById('news-empty');

        if (!modal && !listEl) return;

        var titleInput = document.getElementById('news-title');
        var dateInput = document.getElementById('news-date');
        var textInput = document.getElementById('news-text');

        var dropzone = document.getElementById('news-dropzone');
        var dropzoneEmpty = document.getElementById('news-dropzone-empty');
        var fileInput = document.getElementById('news-image-file');
        var pickBtn = document.getElementById('news-pick-file');
        var previewBox = document.getElementById('news-preview');
        var previewImg = document.getElementById('news-preview-img');
        var removeBtn = document.getElementById('news-remove-image');

        var selectedFile = null;
        var currentPreviewUrl = '';

        function formatDate(isoDate) {
            if (!isoDate) return '';
            var parts = String(isoDate).split('-');
            if (parts.length === 3) {
                return parts[2] + '.' + parts[1] + '.' + parts[0];
            }
            return isoDate;
        }

        function loadNews() {
            var raw = readStorage(NEWS_STORAGE_KEY);
            if (!raw) return [];
            try {
                var parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [];
            }
        }

        function saveNews(items) {
            try {
                localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(items));
                return true;
            } catch (e) {
                return false;
            }
        }

        function clearPreview() {
            if (currentPreviewUrl) {
                URL.revokeObjectURL(currentPreviewUrl);
                currentPreviewUrl = '';
            }
            selectedFile = null;
            if (fileInput) fileInput.value = '';
            if (previewImg) previewImg.removeAttribute('src');
            if (previewBox) previewBox.hidden = true;
            if (dropzoneEmpty) dropzoneEmpty.hidden = false;
        }

        function setPreviewFile(file) {
            if (!file) {
                clearPreview();
                return;
            }
            if (!file.type || file.type.indexOf('image/') !== 0) {
                window.alert('Выберите изображение (JPG, PNG, WEBP).');
                return;
            }
            if (file.size > MAX_NEWS_IMAGE_BYTES) {
                window.alert('Размер файла не должен превышать 5 МБ.');
                return;
            }

            if (currentPreviewUrl) {
                URL.revokeObjectURL(currentPreviewUrl);
                currentPreviewUrl = '';
            }

            selectedFile = file;
            currentPreviewUrl = URL.createObjectURL(file);
            if (previewImg) previewImg.src = currentPreviewUrl;
            if (dropzoneEmpty) dropzoneEmpty.hidden = true;
            if (previewBox) previewBox.hidden = false;
        }

        function renderNews() {
            if (!listEl) return;
            var items = loadNews();

            if (!items.length) {
                listEl.innerHTML = '';
                if (emptyEl) emptyEl.hidden = false;
                return;
            }

            if (emptyEl) emptyEl.hidden = true;
            listEl.innerHTML = items
                .map(function (item) {
                    var mediaHtml = item.image
                        ? '<div class="news-card-media"><img src="' +
                          escapeHtml(item.image) +
                          '" alt="' +
                          escapeHtml(item.title) +
                          '" loading="lazy" /></div>'
                        : '';

                    return (
                        '<article class="news-card" data-news-id="' +
                        escapeHtml(item.id) +
                        '">' +
                        mediaHtml +
                        '<div class="news-card-body">' +
                        '<div class="news-card-meta">' +
                        '<span class="news-card-date">' +
                        escapeHtml(formatDate(item.date)) +
                        '</span>' +
                        '<button type="button" class="news-delete-btn" data-news-delete="' +
                        escapeHtml(item.id) +
                        '">Удалить</button>' +
                        '</div>' +
                        '<h3>' +
                        escapeHtml(item.title) +
                        '</h3>' +
                        '<p>' +
                        escapeHtml(item.text) +
                        '</p>' +
                        '</div>' +
                        '</article>'
                    );
                })
                .join('');
        }

        function openModal() {
            if (!modal) return;
            clearPreview();
            if (dateInput && !dateInput.value) {
                dateInput.value = new Date().toISOString().slice(0, 10);
            }
            modal.hidden = false;
            document.body.classList.add('modal-open');
            if (titleInput) titleInput.focus();
        }

        function closeModal() {
            if (!modal) return;
            modal.hidden = true;
            document.body.classList.remove('modal-open');
            clearPreview();
        }

        function fileToDataUrl(file, callback) {
            var reader = new FileReader();
            reader.onload = function () {
                callback(typeof reader.result === 'string' ? reader.result : '');
            };
            reader.onerror = function () {
                callback('');
            };
            reader.readAsDataURL(file);
        }

        renderNews();

        if (openBtn && modal) {
            openBtn.hidden = false;
            openBtn.addEventListener('click', openModal);
        }

        if (modal) {
            modal.addEventListener('click', function (event) {
                if (event.target.closest('[data-news-close]')) {
                    closeModal();
                }
            });
        }

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && modal && !modal.hidden) {
                closeModal();
            }
        });

        if (pickBtn && fileInput) {
            pickBtn.addEventListener('click', function (event) {
                event.stopPropagation();
                fileInput.click();
            });
        }

        if (dropzone && fileInput) {
            dropzone.addEventListener('click', function (event) {
                if (event.target.closest('#news-remove-image, #news-pick-file')) return;
                fileInput.click();
            });

            dropzone.addEventListener('keydown', function (event) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    fileInput.click();
                }
            });

            ['dragenter', 'dragover'].forEach(function (evName) {
                dropzone.addEventListener(evName, function (event) {
                    event.preventDefault();
                    dropzone.classList.add('is-dragover');
                });
            });

            ['dragleave', 'drop'].forEach(function (evName) {
                dropzone.addEventListener(evName, function (event) {
                    event.preventDefault();
                    dropzone.classList.remove('is-dragover');
                });
            });

            dropzone.addEventListener('drop', function (event) {
                var dt = event.dataTransfer;
                if (dt && dt.files && dt.files[0]) {
                    setPreviewFile(dt.files[0]);
                }
            });
        }

        if (fileInput) {
            fileInput.addEventListener('change', function () {
                var file = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
                setPreviewFile(file);
            });
        }

        if (removeBtn) {
            removeBtn.addEventListener('click', function (event) {
                event.stopPropagation();
                clearPreview();
            });
        }

        if (listEl) {
            listEl.addEventListener('click', function (event) {
                var delBtn = event.target.closest('[data-news-delete]');
                if (!delBtn) return;
                var id = delBtn.getAttribute('data-news-delete');
                var next = loadNews().filter(function (item) {
                    return item.id !== id;
                });
                saveNews(next);
                renderNews();
            });
        }

        if (form) {
            form.addEventListener('submit', function (event) {
                event.preventDefault();

                var title = titleInput ? titleInput.value.trim() : '';
                var date = dateInput ? dateInput.value : '';
                var text = textInput ? textInput.value.trim() : '';
                if (!title || !date || !text) return;

                function commitNews(imageDataUrl) {
                    var items = loadNews();
                    items.unshift({
                        id: 'news_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                        title: title,
                        date: date,
                        text: text,
                        image: imageDataUrl || ''
                    });

                    if (!saveNews(items) && imageDataUrl) {
                        items[0].image = '';
                        saveNews(items);
                        window.alert('Новость сохранена без фото: не хватило места в локальном хранилище.');
                    }

                    form.reset();
                    renderNews();
                    closeModal();
                }

                if (selectedFile) {
                    fileToDataUrl(selectedFile, commitNews);
                } else {
                    commitNews('');
                }
            });
        }
    })();

    // личный кабинет (активируется только при наличии элементов кабинета)
    (function initCabinetModule() {
        var noticeEl = document.getElementById('notice');
        var authCard = document.getElementById('authCard');
        var profileCard = document.getElementById('profileCard');

        if (!authCard && !profileCard) return;

        var tabLogin = document.getElementById('tab-login');
        var tabRegister = document.getElementById('tab-register');
        var loginForm = document.getElementById('pane-login');
        var registerForm = document.getElementById('pane-register');

        var loginEmail = document.getElementById('login-email');
        var loginPassword = document.getElementById('login-password');

        var regName = document.getElementById('reg-name');
        var regPhone = document.getElementById('reg-phone');
        var regEmail = document.getElementById('reg-email');
        var regPassword = document.getElementById('reg-password');
        var regConsentPd = document.getElementById('reg-consent-pd');
        var regConsentOffer = document.getElementById('reg-consent-offer');

        var profileGreeting = document.getElementById('profile-greeting');
        var profileAvatar = document.getElementById('profile-avatar');
        var profileName = document.getElementById('profile-name');
        var profilePhone = document.getElementById('profile-phone');
        var profileEmail = document.getElementById('profile-email');
        var profileRoleBadge = document.getElementById('profile-role-badge');
        var profileWhatsapp = document.getElementById('profile-whatsapp');
        var logoutButton = document.getElementById('logout-button');

        var profileTab = document.getElementById('profile-tab');
        var retrainingTab = document.getElementById('retraining-tab');
        var literatureTab = document.getElementById('literature-tab');
        var profilePane = document.getElementById('profile-pane');
        var retrainingPane = document.getElementById('retraining-pane');
        var literaturePane = document.getElementById('literature-pane');

        var retrainingUploadForm = document.getElementById('retrainingUploadForm');
        var retUploadTitle = document.getElementById('retUploadTitle');
        var retUploadProgram = document.getElementById('retUploadProgram');
        var retUploadFile = document.getElementById('retUploadFile');

        var literatureUploadForm = document.getElementById('literatureUploadForm');
        var litUploadTitle = document.getElementById('litUploadTitle');
        var litUploadFile = document.getElementById('litUploadFile');

        var registeredUsersBlock = document.getElementById('registeredUsersBlock');
        var registeredUsersTitle = document.getElementById('registeredUsersTitle');
        var registeredUsersSub = document.getElementById('registeredUsersSub');
        var registeredUsersTbody = document.getElementById('registeredUsersTbody');
        var refreshUsersBtn = document.getElementById('refreshUsersBtn');
        var openUsersModalBtn = document.getElementById('openUsersModalBtn');
        var openRoleLogsBtn = document.getElementById('openRoleLogsBtn');
        var closeUsersModalBtn = document.getElementById('closeUsersModalBtn');
        var modalRefreshUsersBtn = document.getElementById('modalRefreshUsersBtn');
        var usersModal = document.getElementById('usersModal');
        var usersModalTitle = document.getElementById('usersModalTitle');
        var usersModalSub = document.getElementById('usersModalSub');
        var usersSearchInput = document.getElementById('usersSearchInput');

        var openRoleFilterBtn = document.getElementById('openRoleFilterBtn');
        var roleFilterModal = document.getElementById('roleFilterModal');
        var closeRoleFilterBtn = document.getElementById('closeRoleFilterBtn');
        var resetRoleFilterBtn = document.getElementById('resetRoleFilterBtn');
        var applyRoleFilterBtn = document.getElementById('applyRoleFilterBtn');
        var roleFilterCheckboxes = document.querySelectorAll('[data-role-filter-checkbox]');

        var roleLogsModal = document.getElementById('roleLogsModal');
        var closeRoleLogsModalBtn = document.getElementById('closeRoleLogsModalBtn');
        var refreshRoleLogsBtn = document.getElementById('refreshRoleLogsBtn');
        var roleLogsTbody = document.getElementById('roleLogsTbody');

        var retrainingContent = document.getElementById('retrainingContent');
        var literatureContent = document.getElementById('literatureContent');

        var currentSession = null;
        var usersCache = [];
        var materialsCache = [];
        var roleLogsCache = [];
        var selectedProgramFilter = 'all';
        var activeSection = 'profile';
        var usersSearchQuery = '';
        var selectedRoleFilters = [];

        function showNotice(message, type) {
            if (!noticeEl) return;
            noticeEl.textContent = message;
            noticeEl.className = 'cabinet-notice' + (type ? ' is-' + type : '');
            noticeEl.hidden = false;
        }

        function clearNotice() {
            if (!noticeEl) return;
            noticeEl.hidden = true;
            noticeEl.textContent = '';
        }

        function loadFallbackUsers() {
            var raw = readStorage(USERS_CACHE_KEY);
            if (!raw) return [];
            try {
                var parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [];
            }
        }

        function saveFallbackUsers(list) {
            writeStorage(USERS_CACHE_KEY, JSON.stringify(list));
        }

        function findUserRecord(email) {
            var em = String(email || '').trim().toLowerCase();
            for (var i = 0; i < usersCache.length; i += 1) {
                if (String(usersCache[i].email || '').toLowerCase() === em) {
                    return usersCache[i];
                }
            }
            return null;
        }

        function getUserFlags(user) {
            if (!user || !user.email) {
                return { isAdmin: false, isOwner: false, isTeacher: false, isRetraining: false, isStudent: false };
            }
            var rec = findUserRecord(user.email);
            if (!rec) {
                return { isAdmin: false, isOwner: false, isTeacher: false, isRetraining: false, isStudent: false };
            }
            return {
                isAdmin: Boolean(rec.isAdmin),
                isOwner: Boolean(rec.isOwner),
                isTeacher: Boolean(rec.isTeacher),
                isRetraining: Boolean(rec.isRetraining),
                isStudent: Boolean(rec.isStudent)
            };
        }

        function getUserRole(user) {
            if (!user || !user.email) return 'guest';
            var f = getUserFlags(user);
            if (f.isAdmin) return 'admin';
            if (f.isOwner) return 'owner';
            if (f.isTeacher) return 'teacher';
            if (f.isRetraining) return 'retraining';
            if (f.isStudent) return 'student';
            return 'member';
        }

        function canUploadMaterials(user) {
            var f = getUserFlags(user);
            return f.isAdmin || f.isOwner;
        }

        function canSeeProfile(user) {
            return Boolean(user && user.email);
        }

        function canSeeRetraining(user) {
            var f = getUserFlags(user);
            return f.isAdmin || f.isOwner || f.isRetraining;
        }

        function canSeeLiterature(user) {
            var f = getUserFlags(user);
            return f.isAdmin || f.isOwner || f.isTeacher || f.isStudent;
        }

        function setProfileSection(section) {
            activeSection = section;
            var showProfile = section === 'profile';
            var showRetraining = section === 'retraining';
            var showLit = section === 'literature';

            if (profileTab) {
                profileTab.classList.toggle('is-active', showProfile);
                profileTab.setAttribute('aria-selected', String(showProfile));
            }
            if (retrainingTab) {
                retrainingTab.classList.toggle('is-active', showRetraining);
                retrainingTab.setAttribute('aria-selected', String(showRetraining));
            }
            if (literatureTab) {
                literatureTab.classList.toggle('is-active', showLit);
                literatureTab.setAttribute('aria-selected', String(showLit));
            }

            if (profilePane) profilePane.hidden = !showProfile;
            if (retrainingPane) retrainingPane.hidden = !showRetraining;
            if (literaturePane) literaturePane.hidden = !showLit;
        }

        function applySectionVisibility(user) {
            var allowProfile = canSeeProfile(user);
            var allowRetraining = canSeeRetraining(user);
            var allowLiterature = canSeeLiterature(user);
            var allowUpload = canUploadMaterials(user);

            if (profileTab) profileTab.hidden = !allowProfile;
            if (retrainingTab) retrainingTab.hidden = !allowRetraining;
            if (literatureTab) literatureTab.hidden = !allowLiterature;

            if (retrainingUploadForm) retrainingUploadForm.hidden = !allowUpload;
            if (literatureUploadForm) literatureUploadForm.hidden = !allowUpload;

            var nextSection = activeSection;
            if (nextSection === 'retraining' && !allowRetraining) nextSection = 'profile';
            if (nextSection === 'literature' && !allowLiterature) nextSection = 'profile';
            setProfileSection(nextSection);
        }

        function renderMaterialCard(mat) {
            return (
                '<div class="literature-doc-card">' +
                '<div>' +
                '<p class="literature-doc-title">' + escapeHtml(mat.title || 'Учебный материал') + '</p>' +
                '<p class="literature-doc-meta">' + escapeHtml(mat.meta || 'Защищённый файл') + '</p>' +
                '</div>' +
                '<button type="button" class="literature-open-btn" data-material-id="' +
                escapeHtml(mat.id) +
                '">Открыть файл</button>' +
                '</div>'
            );
        }

        function renderRetraining(user) {
            if (!retrainingContent) return;
            if (!canSeeRetraining(user)) {
                retrainingContent.innerHTML =
                    '<div class="literature-empty">' +
                    'Доступ к разделу «Профпереподготовка» закрыт. Назначьте роль «Профпереподготовка», «Владелец» или «Администратор».' +
                    '</div>';
                return;
            }

            var filterButtonsHtml =
                '<div class="program-filter-bar" role="group" aria-label="Фильтр программ профпереподготовки">' +
                '<button type="button" class="program-filter-btn ' +
                (selectedProgramFilter === 'all' ? 'is-active' : '') +
                '" data-program-filter="all">Все программы (3)</button>';

            RETRAINING_PROGRAMS.forEach(function (prog) {
                filterButtonsHtml +=
                    '<button type="button" class="program-filter-btn ' +
                    (selectedProgramFilter === prog.id ? 'is-active' : '') +
                    '" data-program-filter="' +
                    escapeHtml(prog.id) +
                    '">' +
                    escapeHtml(prog.num + '. ' + prog.title) +
                    '</button>';
            });
            filterButtonsHtml += '</div>';

            var visiblePrograms = RETRAINING_PROGRAMS.filter(function (prog) {
                return selectedProgramFilter === 'all' || selectedProgramFilter === prog.id;
            });

            var groupsHtml = visiblePrograms
                .map(function (prog) {
                    var files = materialsCache.filter(function (m) {
                        return m.section === 'retraining' && m.program_id === prog.id;
                    });
                    var bodyHtml = files.length
                        ? files.map(renderMaterialCard).join('')
                        : '<div class="program-files-empty">' +
                          'Учебные материалы по программе «' +
                          escapeHtml(prog.title) +
                          '» пока не загружены.' +
                          '</div>';

                    return (
                        '<section class="program-group" aria-label="' +
                        escapeHtml(prog.title) +
                        '">' +
                        '<div class="program-group-head">' +
                        '<div class="program-group-title-wrap">' +
                        '<span class="program-group-num">' + escapeHtml(prog.num) + '</span>' +
                        '<h3>' + escapeHtml(prog.title) + '</h3>' +
                        '</div>' +
                        '<span class="program-badge">Файлов: ' + files.length + '</span>' +
                        '</div>' +
                        bodyHtml +
                        '</section>'
                    );
                })
                .join('');

            retrainingContent.innerHTML = filterButtonsHtml + '<div class="programs-list">' + groupsHtml + '</div>';
        }

        function renderLiterature(user) {
            if (!literatureContent) return;
            if (!canSeeLiterature(user)) {
                literatureContent.innerHTML =
                    '<div class="literature-empty">' +
                    'Доступ к литературе закрыт. Назначьте роль «Ученик», «Тренер», «Владелец» или «Администратор».' +
                    '</div>';
                return;
            }

            var docs = materialsCache.filter(function (m) {
                return m.section === 'literature';
            });
            if (!docs.length) {
                literatureContent.innerHTML =
                    '<div class="literature-empty">Материалы ещё не загружены в защищённое хранилище.</div>';
                return;
            }
            literatureContent.innerHTML = '<div class="programs-list">' + docs.map(renderMaterialCard).join('') + '</div>';
        }

        function matchesRoleFilter(u) {
            if (!selectedRoleFilters.length) return true;
            return selectedRoleFilters.some(function (roleKey) {
                if (roleKey === 'admin') return Boolean(u.isAdmin);
                if (roleKey === 'owner') return Boolean(u.isOwner);
                if (roleKey === 'teacher') return Boolean(u.isTeacher);
                if (roleKey === 'retraining') return Boolean(u.isRetraining);
                if (roleKey === 'student') return Boolean(u.isStudent);
                if (roleKey === 'member') {
                    return !u.isAdmin && !u.isOwner && !u.isTeacher && !u.isRetraining && !u.isStudent;
                }
                return false;
            });
        }

        function updateRoleFilterButton() {
            if (!openRoleFilterBtn) return;
            var count = selectedRoleFilters.length;
            openRoleFilterBtn.textContent = count > 0 ? 'Фильтр по ролям (' + count + ')' : 'Фильтр по ролям';
            openRoleFilterBtn.classList.toggle('is-active-role', count > 0);
        }

        function closeRoleFilterModal() {
            if (roleFilterModal) roleFilterModal.hidden = true;
        }

        function closeRoleLogsModal() {
            if (!roleLogsModal) return;
            roleLogsModal.hidden = true;
            if (!usersModal || usersModal.hidden) {
                document.body.classList.remove('modal-open');
            }
        }

        function closeUsersModal() {
            closeRoleFilterModal();
            if (!usersModal) return;
            usersModal.hidden = true;
            if (!roleLogsModal || roleLogsModal.hidden) {
                document.body.classList.remove('modal-open');
            }
        }

        function renderRosters(user) {
            if (!registeredUsersBlock || !registeredUsersTbody) return;

            var actorRole = getUserRole(user);
            var canManageTeachers = actorRole === 'admin' || actorRole === 'owner';
            var canManageStudents = actorRole === 'admin' || actorRole === 'owner' || actorRole === 'teacher';

            registeredUsersBlock.hidden = true;

            if (!canManageStudents) {
                closeRoleFilterModal();
                closeRoleLogsModal();
                closeUsersModal();
                return;
            }

            registeredUsersBlock.hidden = false;
            if (openRoleLogsBtn) {
                openRoleLogsBtn.hidden = actorRole !== 'admin';
            }
            if (actorRole !== 'admin') {
                roleLogsCache = [];
                closeRoleLogsModal();
            }

            var totalCount = usersCache.length;
            var roleHint =
                actorRole === 'admin'
                    ? 'Вы админ: смена ролей выполняется через защищённую RPC-функцию на сервере.'
                    : actorRole === 'owner'
                      ? 'Вы владелец: можете назначать тренеров, профпереподготовку и учеников.'
                      : 'Вы тренер: можете назначать пользователей в ученики.';

            if (registeredUsersTitle) {
                registeredUsersTitle.textContent = 'Зарегистрированные пользователи (' + totalCount + ')';
            }
            if (registeredUsersSub) registeredUsersSub.textContent = roleHint;
            if (usersModalSub) usersModalSub.textContent = roleHint;

            var q = String(usersSearchQuery || '').trim().toLowerCase();
            var filteredUsers = usersCache.filter(function (u) {
                var matchesSearch = true;
                if (q) {
                    var nameMatch = String(u.name || '').toLowerCase().indexOf(q) !== -1;
                    var emailMatch = String(u.email || '').toLowerCase().indexOf(q) !== -1;
                    matchesSearch = nameMatch || emailMatch;
                }
                return matchesSearch && matchesRoleFilter(u);
            });

            var isFiltered = Boolean(q) || selectedRoleFilters.length > 0;
            if (usersModalTitle) {
                usersModalTitle.textContent = isFiltered
                    ? 'Найдено пользователей: ' + filteredUsers.length + ' из ' + totalCount
                    : 'Зарегистрированные пользователи (' + totalCount + ')';
            }

            if (!filteredUsers.length) {
                registeredUsersTbody.innerHTML =
                    '<tr><td colspan="3" style="color:var(--cb-muted);">' +
                    (isFiltered
                        ? 'По заданным параметрам поиска и фильтра ничего не найдено.'
                        : 'Пока никто не зарегистрирован.') +
                    '</td></tr>';
                return;
            }

            registeredUsersTbody.innerHTML = filteredUsers
                .map(function (u) {
                    var tags = [];
                    if (u.isAdmin) tags.push('<span class="role-pill is-admin">Админ</span>');
                    if (u.isOwner) tags.push('<span class="role-pill is-owner">Владелец</span>');
                    if (u.isTeacher) tags.push('<span class="role-pill is-teacher">Тренер</span>');
                    if (u.isRetraining) tags.push('<span class="role-pill is-retraining">Профпереподготовка</span>');
                    if (u.isStudent) tags.push('<span class="role-pill is-student">Ученик</span>');
                    if (!tags.length) tags.push('<span class="role-pill">Участник</span>');

                    var buttonsHtml = '';
                    if (actorRole === 'admin') {
                        buttonsHtml +=
                            '<button type="button" class="mini-btn ' +
                            (u.isAdmin ? 'is-active-role' : '') +
                            '" data-action="toggle-admin" data-email="' +
                            encodeURIComponent(u.email) +
                            '">' +
                            (u.isAdmin ? 'Снять админа' : 'Сделать админом') +
                            '</button>';
                        buttonsHtml +=
                            '<button type="button" class="mini-btn ' +
                            (u.isOwner ? 'is-active-role' : '') +
                            '" data-action="toggle-owner" data-email="' +
                            encodeURIComponent(u.email) +
                            '">' +
                            (u.isOwner ? 'Снять владельца' : 'Сделать владельцем') +
                            '</button>';
                    }
                    if (canManageTeachers) {
                        buttonsHtml +=
                            '<button type="button" class="mini-btn ' +
                            (u.isTeacher ? 'is-active-role' : '') +
                            '" data-action="toggle-teacher" data-email="' +
                            encodeURIComponent(u.email) +
                            '">' +
                            (u.isTeacher ? 'Снять тренера' : 'В тренеры') +
                            '</button>';
                        buttonsHtml +=
                            '<button type="button" class="mini-btn ' +
                            (u.isRetraining ? 'is-active-role' : '') +
                            '" data-action="toggle-retraining" data-email="' +
                            encodeURIComponent(u.email) +
                            '">' +
                            (u.isRetraining ? 'Снять профпереподготовку' : 'В профпереподготовку') +
                            '</button>';
                    }
                    buttonsHtml +=
                        '<button type="button" class="mini-btn ' +
                        (u.isStudent ? 'is-active-role' : '') +
                        '" data-action="toggle-student" data-email="' +
                        encodeURIComponent(u.email) +
                        '">' +
                        (u.isStudent ? 'Снять ученика' : 'В ученики') +
                        '</button>';

                    return (
                        '<tr>' +
                        '<td><strong>' +
                        escapeHtml(u.name || 'Без имени') +
                        '</strong><br><span style="color:var(--cb-muted);font-size:12px;">' +
                        escapeHtml(u.email) +
                        '</span></td>' +
                        '<td>' +
                        tags.join(' ') +
                        '</td>' +
                        '<td><div class="roster-actions">' +
                        buttonsHtml +
                        '</div></td>' +
                        '</tr>'
                    );
                })
                .join('');
        }

        if (!window.supabase || typeof window.supabase.createClient !== 'function') {
            showNotice('Не удалось загрузить библиотеку Supabase.', 'error');
            return;
        }

        var supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

        async function fetchUsersList() {
            var fallback = loadFallbackUsers();
            try {
                var res = await supabase
                    .from('club_profiles')
                    .select('email, full_name, phone, is_admin, is_owner, is_teacher, is_student, is_retraining')
                    .order('email', { ascending: true });

                if (res.error) {
                    logDev('club_profiles select', res.error);
                    showNotice('Ошибка чтения таблицы club_profiles: ' + res.error.message, 'error');
                    return fallback;
                }
                if (Array.isArray(res.data)) {
                    var mapped = res.data.map(function (row) {
                        return {
                            email: String(row.email || '').toLowerCase(),
                            name: row.full_name || '',
                            phone: row.phone || '',
                            isAdmin: Boolean(row.is_admin),
                            isOwner: Boolean(row.is_owner),
                            isTeacher: Boolean(row.is_teacher),
                            isRetraining: Boolean(row.is_retraining),
                            isStudent: Boolean(row.is_student)
                        };
                    });
                    saveFallbackUsers(mapped);
                    return mapped;
                }
            } catch (e) {
                logDev('fetchUsersList', e);
            }
            return fallback;
        }

        async function fetchMaterialsList() {
            try {
                var res = await supabase
                    .from('club_materials')
                    .select('id, section, program_id, title, meta')
                    .order('created_at', { ascending: true });
                if (!res.error && Array.isArray(res.data)) {
                    return res.data;
                }
                if (res.error) logDev('club_materials select', res.error);
            } catch (e) {
                logDev('fetchMaterialsList', e);
            }
            return [];
        }

        async function fetchRoleLogs() {
            if (!currentSession || !currentSession.user || getUserRole(currentSession.user) !== 'admin') {
                return [];
            }
            try {
                var res = await supabase
                    .from('club_role_logs')
                    .select('created_at, actor_email, target_email, role_name, old_value, new_value')
                    .order('created_at', { ascending: false })
                    .limit(100);

                if (res.error) {
                    logDev('club_role_logs select', res.error);
                    showNotice('Ошибка чтения логов: ' + res.error.message, 'error');
                    return [];
                }
                return Array.isArray(res.data) ? res.data : [];
            } catch (e) {
                logDev('fetchRoleLogs', e);
                return [];
            }
        }

        function renderRoleLogs() {
            if (!roleLogsTbody) return;
            if (!roleLogsCache.length) {
                roleLogsTbody.innerHTML =
                    '<tr><td colspan="4" style="color:var(--cb-muted);">Записей пока нет.</td></tr>';
                return;
            }

            roleLogsTbody.innerHTML = roleLogsCache
                .map(function (log) {
                    var dt = log.created_at ? new Date(log.created_at).toLocaleString('ru-RU') : '—';
                    var roleLabel = ROLE_LABELS[log.role_name] || log.role_name || '—';
                    var actionText = log.new_value ? 'Выдана роль: ' + roleLabel : 'Снята роль: ' + roleLabel;

                    return (
                        '<tr>' +
                        '<td style="white-space:nowrap;">' +
                        escapeHtml(dt) +
                        '</td>' +
                        '<td>' +
                        escapeHtml(log.actor_email) +
                        '</td>' +
                        '<td>' +
                        escapeHtml(log.target_email) +
                        '</td>' +
                        '<td>' +
                        escapeHtml(actionText) +
                        '</td>' +
                        '</tr>'
                    );
                })
                .join('');
        }

        async function syncUserProfile(user, extraMeta) {
            if (!user || !user.email) return;
            var meta = Object.assign({}, user.user_metadata || {}, extraMeta || {});
            var em = user.email.toLowerCase();

            var existing = await supabase
                .from('club_profiles')
                .select('email, user_id, full_name, phone')
                .eq('email', em)
                .maybeSingle();

            if (existing.error) {
                logDev('club_profiles check', existing.error);
                showNotice('Ошибка проверки профиля: ' + existing.error.message, 'error');
                return;
            }

            if (existing.data) {
                var needUpdate =
                    existing.data.user_id !== user.id ||
                    (meta.full_name && existing.data.full_name !== meta.full_name) ||
                    (meta.phone && existing.data.phone !== meta.phone);
                if (!needUpdate) return;

                var patch = { user_id: user.id, updated_at: new Date().toISOString() };
                if (meta.full_name) patch.full_name = meta.full_name;
                if (meta.phone) patch.phone = meta.phone;
                var upd = await supabase.from('club_profiles').update(patch).eq('email', em);
                if (upd.error) {
                    logDev('club_profiles update', upd.error);
                    showNotice('Ошибка обновления профиля: ' + upd.error.message, 'error');
                }
            } else {
                var ins = await supabase.from('club_profiles').insert({
                    user_id: user.id,
                    email: em,
                    full_name: meta.full_name || '',
                    phone: meta.phone || '',
                    is_admin: false,
                    is_owner: false,
                    is_teacher: false,
                    is_retraining: false,
                    is_student: false,
                    updated_at: new Date().toISOString()
                });
                if (ins.error) {
                    logDev('club_profiles insert', ins.error);
                    showNotice('Ошибка добавления профиля: ' + ins.error.message, 'error');
                }
            }
        }

        function applyProfileBadge(user) {
            if (!profileRoleBadge) return;
            var role = getUserRole(user);
            var roleText = 'Участник';
            profileRoleBadge.className = 'role-pill';
            if (role === 'admin') {
                roleText = 'Администратор';
                profileRoleBadge.classList.add('is-admin');
            } else if (role === 'owner') {
                roleText = 'Владелец';
                profileRoleBadge.classList.add('is-owner');
            } else if (role === 'teacher') {
                roleText = 'Тренер';
                profileRoleBadge.classList.add('is-teacher');
            } else if (role === 'retraining') {
                roleText = 'Профпереподготовка';
                profileRoleBadge.classList.add('is-retraining');
            } else if (role === 'student') {
                roleText = 'Ученик';
                profileRoleBadge.classList.add('is-student');
            }
            profileRoleBadge.textContent = roleText;
        }

        async function renderSession(session) {
            currentSession = session;
            if (session && session.user) {
                var user = session.user;
                await syncUserProfile(user);
                usersCache = await fetchUsersList();
                materialsCache = await fetchMaterialsList();

                var meta = user.user_metadata || {};
                var name = meta.full_name || '';
                var phone = meta.phone || '';
                var email = user.email || '';

                applyProfileBadge(user);
                if (profileName) profileName.textContent = name || 'Не указано';
                if (profilePhone) profilePhone.textContent = phone || 'Не указано';
                if (profileEmail) profileEmail.textContent = email || 'Не указано';
                if (profileGreeting) {
                    profileGreeting.textContent = name ? 'Здравствуйте, ' + firstName(name) + '!' : 'Здравствуйте!';
                }
                if (profileAvatar) {
                    profileAvatar.textContent = String(name || email || 'А').trim().charAt(0).toUpperCase();
                }
                if (profileWhatsapp) {
                    profileWhatsapp.href = 'https://wa.me/' + CLUB_WHATSAPP;
                }

                renderRosters(user);
                renderRetraining(user);
                renderLiterature(user);
                applySectionVisibility(user);

                if (authCard) authCard.hidden = true;
                if (profileCard) profileCard.hidden = false;
            } else {
                roleLogsCache = [];
                closeRoleLogsModal();
                closeUsersModal();
                if (authCard) authCard.hidden = false;
                if (profileCard) profileCard.hidden = true;
            }
        }

        async function setRoleViaRpc(targetEmail, roleName, roleValue, successMsg) {
            var res = await supabase.rpc('set_club_user_role', {
                target_email: targetEmail,
                role_name: roleName,
                role_value: roleValue
            });
            if (res.error) {
                logDev('set_club_user_role', res.error);
                showNotice('Отказ при изменении роли: ' + res.error.message, 'error');
                return;
            }
            showNotice(successMsg, 'success');
            usersCache = await fetchUsersList();
            materialsCache = await fetchMaterialsList();
            if (roleLogsModal && !roleLogsModal.hidden) {
                roleLogsCache = await fetchRoleLogs();
                renderRoleLogs();
            }
            if (currentSession && currentSession.user) {
                applyProfileBadge(currentSession.user);
                renderRosters(currentSession.user);
                renderRetraining(currentSession.user);
                renderLiterature(currentSession.user);
                applySectionVisibility(currentSession.user);
            }
        }

        async function handleRosterClick(event) {
            var btn = event.target.closest('button[data-action][data-email]');
            if (!btn || !currentSession || !currentSession.user) return;

            var actorRole = getUserRole(currentSession.user);
            var targetEmail = decodeURIComponent(btn.getAttribute('data-email') || '').toLowerCase();
            var action = btn.getAttribute('data-action');
            var target = findUserRecord(targetEmail);
            if (!target) return;

            if (action === 'toggle-admin' && actorRole === 'admin') {
                await setRoleViaRpc(
                    targetEmail,
                    'is_admin',
                    !target.isAdmin,
                    !target.isAdmin ? 'Админ назначен.' : 'Роль админа снята.'
                );
            } else if (action === 'toggle-owner' && actorRole === 'admin') {
                await setRoleViaRpc(
                    targetEmail,
                    'is_owner',
                    !target.isOwner,
                    !target.isOwner ? 'Владелец назначен.' : 'Роль владельца снята.'
                );
            } else if (action === 'toggle-teacher' && (actorRole === 'admin' || actorRole === 'owner')) {
                await setRoleViaRpc(
                    targetEmail,
                    'is_teacher',
                    !target.isTeacher,
                    !target.isTeacher ? 'Тренер назначен.' : 'Роль тренера снята.'
                );
            } else if (action === 'toggle-retraining' && (actorRole === 'admin' || actorRole === 'owner')) {
                await setRoleViaRpc(
                    targetEmail,
                    'is_retraining',
                    !target.isRetraining,
                    !target.isRetraining
                        ? 'Доступ к профпереподготовке выдан.'
                        : 'Доступ к профпереподготовке снят.'
                );
            } else if (
                action === 'toggle-student' &&
                (actorRole === 'admin' || actorRole === 'owner' || actorRole === 'teacher')
            ) {
                await setRoleViaRpc(
                    targetEmail,
                    'is_student',
                    !target.isStudent,
                    !target.isStudent ? 'Ученик назначен.' : 'Статус ученика снят.'
                );
            }
        }

        async function openProtectedMaterial(materialId) {
            if (!currentSession || !materialId) return;
            var popup = window.open('', '_blank', 'noopener,noreferrer');
            try {
                var res = await supabase.functions.invoke('material-url', {
                    body: { materialId: materialId }
                });
                if (res.error || !res.data || !res.data.url) {
                    if (popup) popup.close();
                    logDev('material-url', res.error || 'missing url');
                    showNotice('Не удалось получить доступ к файлу. Проверьте права роли.', 'error');
                    return;
                }
                if (popup) {
                    popup.location.href = res.data.url;
                } else {
                    window.location.href = res.data.url;
                }
            } catch (e) {
                if (popup) popup.close();
                logDev('material-url exception', e);
                showNotice('Ошибка при открытии файла.', 'error');
            }
        }

        async function uploadMaterial(section, programId, title, file) {
            if (!currentSession || !currentSession.user || !canUploadMaterials(currentSession.user)) {
                showNotice('Недостаточно прав для загрузки материалов.', 'error');
                return;
            }
            var safeName = sanitizeFileName(file.name);
            var storagePath = section + '/' + (programId ? programId + '/' : '') + Date.now() + '_' + safeName;

            var up = await supabase.storage.from(STORAGE_BUCKET).upload(storagePath, file, {
                upsert: false
            });
            if (up.error) {
                logDev('storage upload', up.error);
                showNotice('Ошибка загрузки файла в хранилище: ' + up.error.message, 'error');
                return;
            }

            var metaText = (file.name || 'Файл') + ' · ' + Math.max(1, Math.round(file.size / 1024)) + ' КБ';
            var ins = await supabase.from('club_materials').insert({
                section: section,
                program_id: programId || null,
                title: title,
                meta: metaText,
                storage_path: storagePath,
                created_by: currentSession.user.id
            });

            if (ins.error) {
                logDev('club_materials insert', ins.error);
                showNotice('Файл загружен, но не записан в каталог: ' + ins.error.message, 'error');
                return;
            }

            materialsCache = await fetchMaterialsList();
            renderRetraining(currentSession.user);
            renderLiterature(currentSession.user);
            showNotice('Материал «' + title + '» добавлен.', 'success');
        }

        if (retrainingUploadForm) {
            retrainingUploadForm.addEventListener('submit', async function (event) {
                event.preventDefault();
                var title = retUploadTitle ? retUploadTitle.value.trim() : '';
                var programId = retUploadProgram ? retUploadProgram.value : '';
                var file = retUploadFile && retUploadFile.files ? retUploadFile.files[0] : null;
                if (!title || !file) return;
                await uploadMaterial('retraining', programId, title, file);
                retrainingUploadForm.reset();
            });
        }

        if (literatureUploadForm) {
            literatureUploadForm.addEventListener('submit', async function (event) {
                event.preventDefault();
                var title = litUploadTitle ? litUploadTitle.value.trim() : '';
                var file = litUploadFile && litUploadFile.files ? litUploadFile.files[0] : null;
                if (!title || !file) return;
                await uploadMaterial('literature', null, title, file);
                literatureUploadForm.reset();
            });
        }

        if (retrainingContent) {
            retrainingContent.addEventListener('click', function (event) {
                var filterBtn = event.target.closest('button[data-program-filter]');
                if (filterBtn && currentSession && currentSession.user) {
                    selectedProgramFilter = filterBtn.getAttribute('data-program-filter') || 'all';
                    renderRetraining(currentSession.user);
                    return;
                }
                var openBtn = event.target.closest('button[data-material-id]');
                if (openBtn) openProtectedMaterial(openBtn.getAttribute('data-material-id'));
            });
        }

        if (literatureContent) {
            literatureContent.addEventListener('click', function (event) {
                var openBtn = event.target.closest('button[data-material-id]');
                if (openBtn) openProtectedMaterial(openBtn.getAttribute('data-material-id'));
            });
        }

        if (registeredUsersTbody) {
            registeredUsersTbody.addEventListener('click', handleRosterClick);
        }

        if (openUsersModalBtn) {
            openUsersModalBtn.addEventListener('click', function () {
                if (!usersModal || !currentSession || !currentSession.user) return;
                usersModal.hidden = false;
                document.body.classList.add('modal-open');
                if (usersSearchInput) usersSearchInput.focus();
            });
        }
        if (closeUsersModalBtn) closeUsersModalBtn.addEventListener('click', closeUsersModal);
        if (usersModal) {
            usersModal.addEventListener('click', function (event) {
                if (event.target === usersModal) closeUsersModal();
            });
        }

        if (openRoleLogsBtn) {
            openRoleLogsBtn.addEventListener('click', async function () {
                if (!roleLogsModal || !currentSession || !currentSession.user) return;
                if (getUserRole(currentSession.user) !== 'admin') return;
                roleLogsModal.hidden = false;
                document.body.classList.add('modal-open');
                if (roleLogsTbody) {
                    roleLogsTbody.innerHTML =
                        '<tr><td colspan="4" style="color:var(--cb-muted);">Загрузка логов...</td></tr>';
                }
                roleLogsCache = await fetchRoleLogs();
                renderRoleLogs();
            });
        }
        if (closeRoleLogsModalBtn) closeRoleLogsModalBtn.addEventListener('click', closeRoleLogsModal);
        if (roleLogsModal) {
            roleLogsModal.addEventListener('click', function (event) {
                if (event.target === roleLogsModal) closeRoleLogsModal();
            });
        }
        if (refreshRoleLogsBtn) {
            refreshRoleLogsBtn.addEventListener('click', async function () {
                roleLogsCache = await fetchRoleLogs();
                renderRoleLogs();
                showNotice('Логи обновлены.', 'info');
            });
        }

        if (openRoleFilterBtn) {
            openRoleFilterBtn.addEventListener('click', function () {
                if (!roleFilterModal) return;
                roleFilterCheckboxes.forEach(function (cb) {
                    cb.checked = selectedRoleFilters.indexOf(cb.value) !== -1;
                });
                roleFilterModal.hidden = false;
            });
        }
        if (closeRoleFilterBtn) closeRoleFilterBtn.addEventListener('click', closeRoleFilterModal);
        if (roleFilterModal) {
            roleFilterModal.addEventListener('click', function (event) {
                if (event.target === roleFilterModal) closeRoleFilterModal();
            });
        }
        if (resetRoleFilterBtn) {
            resetRoleFilterBtn.addEventListener('click', function () {
                selectedRoleFilters = [];
                roleFilterCheckboxes.forEach(function (cb) {
                    cb.checked = false;
                });
                updateRoleFilterButton();
                if (currentSession && currentSession.user) renderRosters(currentSession.user);
                closeRoleFilterModal();
            });
        }
        if (applyRoleFilterBtn) {
            applyRoleFilterBtn.addEventListener('click', function () {
                var next = [];
                roleFilterCheckboxes.forEach(function (cb) {
                    if (cb.checked) next.push(cb.value);
                });
                selectedRoleFilters = next;
                updateRoleFilterButton();
                if (currentSession && currentSession.user) renderRosters(currentSession.user);
                closeRoleFilterModal();
            });
        }

        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape') return;
            if (roleFilterModal && !roleFilterModal.hidden) {
                closeRoleFilterModal();
            } else if (roleLogsModal && !roleLogsModal.hidden) {
                closeRoleLogsModal();
            } else if (usersModal && !usersModal.hidden) {
                closeUsersModal();
            }
        });

        if (usersSearchInput) {
            usersSearchInput.addEventListener('input', function () {
                usersSearchQuery = usersSearchInput.value || '';
                if (currentSession && currentSession.user) renderRosters(currentSession.user);
            });
        }

        async function refreshUsersAndMaterials() {
            if (!currentSession) return;
            usersCache = await fetchUsersList();
            materialsCache = await fetchMaterialsList();
            await renderSession(currentSession);
            showNotice('Список пользователей обновлён.', 'info');
        }

        if (refreshUsersBtn) refreshUsersBtn.addEventListener('click', refreshUsersAndMaterials);
        if (modalRefreshUsersBtn) modalRefreshUsersBtn.addEventListener('click', refreshUsersAndMaterials);

        if (profileTab) {
            profileTab.addEventListener('click', function () {
                if (currentSession && currentSession.user && !canSeeProfile(currentSession.user)) return;
                setProfileSection('profile');
            });
        }
        if (retrainingTab) {
            retrainingTab.addEventListener('click', function () {
                if (currentSession && currentSession.user && !canSeeRetraining(currentSession.user)) return;
                setProfileSection('retraining');
            });
        }
        if (literatureTab) {
            literatureTab.addEventListener('click', function () {
                if (currentSession && currentSession.user && !canSeeLiterature(currentSession.user)) return;
                setProfileSection('literature');
            });
        }

        function setTab(name) {
            var isLogin = name === 'login';
            if (tabLogin) tabLogin.classList.toggle('is-active', isLogin);
            if (tabRegister) tabRegister.classList.toggle('is-active', !isLogin);
            if (loginForm) loginForm.hidden = !isLogin;
            if (registerForm) registerForm.hidden = isLogin;
            clearNotice();
        }

        if (tabLogin) tabLogin.addEventListener('click', function () { setTab('login'); });
        if (tabRegister) tabRegister.addEventListener('click', function () { setTab('register'); });

        if (loginForm) {
            loginForm.addEventListener('submit', function (event) {
                event.preventDefault();
                var email = loginEmail ? loginEmail.value.trim() : '';
                var password = loginPassword ? loginPassword.value : '';
                if (!email || !password || !isValidEmail(email)) {
                    showNotice('Введите корректные email и пароль.', 'error');
                    return;
                }
                clearNotice();
                supabase.auth.signInWithPassword({ email: email, password: password }).then(function (res) {
                    if (res.error) {
                        logDev('login', res.error);
                        showNotice('Неверный email или пароль.', 'error');
                        return;
                    }
                    loginForm.reset();
                    showNotice('Вход выполнен.', 'success');
                });
            });
        }

        if (registerForm) {
            registerForm.addEventListener('submit', function (event) {
                event.preventDefault();
                var name = regName ? regName.value.trim() : '';
                var phone = regPhone ? regPhone.value.trim() : '';
                var email = regEmail ? regEmail.value.trim() : '';
                var password = regPassword ? regPassword.value : '';

                if (!name || !phone || !email || !isValidEmail(email) || password.length < 6) {
                    showNotice('Заполните все поля корректно (пароль от 6 символов).', 'error');
                    return;
                }
                if ((regConsentPd && !regConsentPd.checked) || (regConsentOffer && !regConsentOffer.checked)) {
                    showNotice('Отметьте обязательные согласия.', 'error');
                    return;
                }
                clearNotice();

                supabase.auth
                    .signUp({
                        email: email,
                        password: password,
                        options: { data: { full_name: name, phone: phone } }
                    })
                    .then(function (res) {
                        if (res.error) {
                            logDev('register', res.error);
                            showNotice(res.error.message || 'Ошибка регистрации.', 'error');
                            return;
                        }
                        registerForm.reset();
                        showNotice(
                            res.data && res.data.session
                                ? 'Регистрация завершена. Вы вошли в кабинет.'
                                : 'Регистрация завершена. Подтвердите email по ссылке из письма.',
                            'success'
                        );
                    });
            });
        }

        if (logoutButton) {
            logoutButton.addEventListener('click', function () {
                supabase.auth.signOut().then(function () {
                    roleLogsCache = [];
                    closeRoleLogsModal();
                    closeUsersModal();
                    selectedProgramFilter = 'all';
                    selectedRoleFilters = [];
                    updateRoleFilterButton();
                    usersSearchQuery = '';
                    if (usersSearchInput) usersSearchInput.value = '';
                    usersCache = [];
                    materialsCache = [];
                    setTab('login');
                    setProfileSection('profile');
                    showNotice('Вы вышли из аккаунта.', 'info');
                });
            });
        }

        supabase.auth.onAuthStateChange(function (_ev, session) {
            renderSession(session);
        });

        supabase.auth.getSession().then(function (res) {
            renderSession(res.data ? res.data.session : null);
        });
    })();
    // модальное окно, лента новостей и пагинация по 3 карточки
    // модальное окно, лента новостей и горизонтальная пагинация по 3 карточки
    (function initNewsModule() {
        var NEWS_PER_PAGE = 3;

        var openBtn = document.getElementById('news-open-modal');
        var modal = document.getElementById('news-modal');
        var form = document.getElementById('news-form');
        var viewportEl = document.getElementById('news-viewport');
        var listEl = document.getElementById('news-list');
        var emptyEl = document.getElementById('news-empty');
        var paginationEl = document.getElementById('news-pagination');

        if (!modal && !listEl) return;

        var titleInput = document.getElementById('news-title');
        var dateInput = document.getElementById('news-date');
        var textInput = document.getElementById('news-text');

        var dropzone = document.getElementById('news-dropzone');
        var dropzoneEmpty = document.getElementById('news-dropzone-empty');
        var fileInput = document.getElementById('news-image-file');
        var pickBtn = document.getElementById('news-pick-file');
        var previewBox = document.getElementById('news-preview');
        var previewImg = document.getElementById('news-preview-img');
        var removeBtn = document.getElementById('news-remove-image');

        var selectedFile = null;
        var currentPreviewUrl = '';
        var currentPage = 1;
        var totalPagesCount = 1;

        var dragStartX = 0;
        var dragDeltaX = 0;
        var isDragging = false;

        function formatDate(isoDate) {
            if (!isoDate) return '';
            var parts = String(isoDate).split('-');
            if (parts.length === 3) {
                return parts[2] + '.' + parts[1] + '.' + parts[0];
            }
            return isoDate;
        }

        function loadNews() {
            var raw = readStorage(NEWS_STORAGE_KEY);
            if (!raw) return [];
            try {
                var parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [];
            }
        }

        function saveNews(items) {
            try {
                localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(items));
                return true;
            } catch (e) {
                return false;
            }
        }

        function clearPreview() {
            if (currentPreviewUrl) {
                URL.revokeObjectURL(currentPreviewUrl);
                currentPreviewUrl = '';
            }
            selectedFile = null;
            if (fileInput) fileInput.value = '';
            if (previewImg) previewImg.removeAttribute('src');
            if (previewBox) previewBox.hidden = true;
            if (dropzoneEmpty) dropzoneEmpty.hidden = false;
        }

        function setPreviewFile(file) {
            if (!file) {
                clearPreview();
                return;
            }
            if (!file.type || file.type.indexOf('image/') !== 0) {
                window.alert('Выберите изображение (JPG, PNG, WEBP).');
                return;
            }
            if (file.size > MAX_NEWS_IMAGE_BYTES) {
                window.alert('Размер файла не должен превышать 5 МБ.');
                return;
            }

            if (currentPreviewUrl) {
                URL.revokeObjectURL(currentPreviewUrl);
                currentPreviewUrl = '';
            }

            selectedFile = file;
            currentPreviewUrl = URL.createObjectURL(file);
            if (previewImg) previewImg.src = currentPreviewUrl;
            if (dropzoneEmpty) dropzoneEmpty.hidden = true;
            if (previewBox) previewBox.hidden = false;
        }

        function setTrackOffset(pageIndex, extraPx) {
            if (!listEl) return;
            var basePercent = -pageIndex * 100;
            if (extraPx) {
                listEl.style.transform = 'translate3d(calc(' + basePercent + '% + ' + extraPx + 'px), 0, 0)';
            } else {
                listEl.style.transform = 'translate3d(' + basePercent + '%, 0, 0)';
            }
        }

        function buildPageList(current, total) {
            if (total <= 9) {
                var arr = [];
                for (var i = 1; i <= total; i += 1) arr.push(i);
                return arr;
            }
            var pages = [1];
            var start = Math.max(2, current - 1);
            var end = Math.min(total - 1, current + 1);
            if (start > 2) pages.push('dots');
            for (var p = start; p <= end; p += 1) pages.push(p);
            if (end < total - 1) pages.push('dots');
            pages.push(total);
            return pages;
        }

        function renderPagination(totalPages, totalItems) {
            if (!paginationEl) return;
            totalPagesCount = totalPages;

            if (totalPages <= 1) {
                paginationEl.innerHTML = '';
                paginationEl.hidden = true;
                return;
            }

            var buttonsHtml = [];
            buttonsHtml.push(
                '<button type="button" class="news-page-btn" data-news-page="' +
                    (currentPage - 1) +
                    '"' +
                    (currentPage <= 1 ? ' disabled' : '') +
                    ' aria-label="Предыдущая страница">←</button>'
            );

            buildPageList(currentPage, totalPages).forEach(function (entry) {
                if (entry === 'dots') {
                    buttonsHtml.push('<span class="news-page-dots" aria-hidden="true">…</span>');
                    return;
                }
                var isCurrent = entry === currentPage;
                buttonsHtml.push(
                    '<button type="button" class="news-page-btn' +
                        (isCurrent ? ' is-active' : '') +
                        '" data-news-page="' +
                        entry +
                        '"' +
                        (isCurrent ? ' aria-current="page"' : '') +
                        '>' +
                        entry +
                        '</button>'
                );
            });

            buttonsHtml.push(
                '<button type="button" class="news-page-btn" data-news-page="' +
                    (currentPage + 1) +
                    '"' +
                    (currentPage >= totalPages ? ' disabled' : '') +
                    ' aria-label="Следующая страница">→</button>'
            );

            buttonsHtml.push(
                '<div class="news-page-counter">Страница ' +
                    currentPage +
                    ' из ' +
                    totalPages +
                    ' · Всего новостей: ' +
                    totalItems +
                    '</div>'
            );

            paginationEl.innerHTML = buttonsHtml.join('');
            paginationEl.hidden = false;
        }

        function renderCardHtml(item) {
            var mediaHtml = item.image
                ? '<div class="news-card-media"><img src="' +
                  escapeHtml(item.image) +
                  '" alt="' +
                  escapeHtml(item.title) +
                  '" loading="lazy" /></div>'
                : '';

            return (
                '<article class="news-card" data-news-id="' +
                escapeHtml(item.id) +
                '">' +
                mediaHtml +
                '<div class="news-card-body">' +
                '<div class="news-card-meta">' +
                '<span class="news-card-date">' +
                escapeHtml(formatDate(item.date)) +
                '</span>' +
                '<button type="button" class="news-delete-btn" data-news-delete="' +
                escapeHtml(item.id) +
                '">Удалить</button>' +
                '</div>' +
                '<h3>' +
                escapeHtml(item.title) +
                '</h3>' +
                '<p>' +
                escapeHtml(item.text) +
                '</p>' +
                '</div>' +
                '</article>'
            );
        }

        function renderNews() {
            if (!listEl) return;
            var items = loadNews();

            if (!items.length) {
                currentPage = 1;
                totalPagesCount = 1;
                listEl.innerHTML = '';
                listEl.style.transform = 'translate3d(0, 0, 0)';
                if (emptyEl) emptyEl.hidden = false;
                renderPagination(0, 0);
                return;
            }

            if (emptyEl) emptyEl.hidden = true;

            var totalPages = Math.ceil(items.length / NEWS_PER_PAGE);
            if (currentPage > totalPages) currentPage = totalPages;
            if (currentPage < 1) currentPage = 1;

            var pagesHtml = [];
            for (var p = 0; p < totalPages; p += 1) {
                var slice = items.slice(p * NEWS_PER_PAGE, p * NEWS_PER_PAGE + NEWS_PER_PAGE);
                pagesHtml.push(
                    '<div class="news-page" data-page-index="' +
                        (p + 1) +
                        '">' +
                        slice.map(renderCardHtml).join('') +
                        '</div>'
                );
            }

            listEl.innerHTML = pagesHtml.join('');
            setTrackOffset(currentPage - 1, 0);
            renderPagination(totalPages, items.length);
        }

        function openModal() {
            if (!modal) return;
            clearPreview();
            if (dateInput && !dateInput.value) {
                dateInput.value = new Date().toISOString().slice(0, 10);
            }
            modal.hidden = false;
            document.body.classList.add('modal-open');
            if (titleInput) titleInput.focus();
        }

        function closeModal() {
            if (!modal) return;
            modal.hidden = true;
            document.body.classList.remove('modal-open');
            clearPreview();
        }

        function fileToDataUrl(file, callback) {
            var reader = new FileReader();
            reader.onload = function () {
                callback(typeof reader.result === 'string' ? reader.result : '');
            };
            reader.onerror = function () {
                callback('');
            };
            reader.readAsDataURL(file);
        }

        renderNews();

        if (openBtn && modal) {
            openBtn.hidden = false;
            openBtn.addEventListener('click', openModal);
        }

        if (modal) {
            modal.addEventListener('click', function (event) {
                if (event.target.closest('[data-news-close]')) {
                    closeModal();
                }
            });
        }

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && modal && !modal.hidden) {
                closeModal();
            }
        });

        if (pickBtn && fileInput) {
            pickBtn.addEventListener('click', function (event) {
                event.stopPropagation();
                fileInput.click();
            });
        }

        if (dropzone && fileInput) {
            dropzone.addEventListener('click', function (event) {
                if (event.target.closest('#news-remove-image, #news-pick-file')) return;
                fileInput.click();
            });

            dropzone.addEventListener('keydown', function (event) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    fileInput.click();
                }
            });

            ['dragenter', 'dragover'].forEach(function (evName) {
                dropzone.addEventListener(evName, function (event) {
                    event.preventDefault();
                    dropzone.classList.add('is-dragover');
                });
            });

            ['dragleave', 'drop'].forEach(function (evName) {
                dropzone.addEventListener(evName, function (event) {
                    event.preventDefault();
                    dropzone.classList.remove('is-dragover');
                });
            });

            dropzone.addEventListener('drop', function (event) {
                var dt = event.dataTransfer;
                if (dt && dt.files && dt.files[0]) {
                    setPreviewFile(dt.files[0]);
                }
            });
        }

        if (fileInput) {
            fileInput.addEventListener('change', function () {
                var file = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
                setPreviewFile(file);
            });
        }

        if (removeBtn) {
            removeBtn.addEventListener('click', function (event) {
                event.stopPropagation();
                clearPreview();
            });
        }

        if (viewportEl && listEl) {
            viewportEl.addEventListener('pointerdown', function (event) {
                if (event.target.closest('button')) return;
                if (totalPagesCount <= 1) return;
                isDragging = true;
                dragStartX = event.clientX;
                dragDeltaX = 0;
                listEl.classList.add('is-dragging');
            });

            window.addEventListener('pointermove', function (event) {
                if (!isDragging) return;
                dragDeltaX = event.clientX - dragStartX;
                setTrackOffset(currentPage - 1, dragDeltaX);
            });

            window.addEventListener('pointerup', function () {
                if (!isDragging) return;
                isDragging = false;
                listEl.classList.remove('is-dragging');

                var threshold = Math.min(90, (viewportEl.clientWidth || 300) * 0.18);
                if (dragDeltaX < -threshold && currentPage < totalPagesCount) {
                    currentPage += 1;
                } else if (dragDeltaX > threshold && currentPage > 1) {
                    currentPage -= 1;
                }
                dragDeltaX = 0;
                setTrackOffset(currentPage - 1, 0);
                renderPagination(totalPagesCount, loadNews().length);
            });
        }

        if (paginationEl) {
            paginationEl.addEventListener('click', function (event) {
                var pageBtn = event.target.closest('[data-news-page]');
                if (!pageBtn || pageBtn.disabled) return;
                var targetPage = Number(pageBtn.getAttribute('data-news-page'));
                if (!targetPage || targetPage === currentPage) return;
                currentPage = targetPage;
                setTrackOffset(currentPage - 1, 0);
                renderPagination(totalPagesCount, loadNews().length);
            });
        }

        if (listEl) {
            listEl.addEventListener('click', function (event) {
                var delBtn = event.target.closest('[data-news-delete]');
                if (!delBtn) return;
                var id = delBtn.getAttribute('data-news-delete');
                var next = loadNews().filter(function (item) {
                    return item.id !== id;
                });
                saveNews(next);
                renderNews();
            });
        }

        if (form) {
            form.addEventListener('submit', function (event) {
                event.preventDefault();

                var title = titleInput ? titleInput.value.trim() : '';
                var date = dateInput ? dateInput.value : '';
                var text = textInput ? textInput.value.trim() : '';
                if (!title || !date || !text) return;

                function commitNews(imageDataUrl) {
                    var items = loadNews();
                    items.unshift({
                        id: 'news_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                        title: title,
                        date: date,
                        text: text,
                        image: imageDataUrl || ''
                    });

                    if (!saveNews(items) && imageDataUrl) {
                        items[0].image = '';
                        saveNews(items);
                        window.alert('Новость сохранена без фото: не хватило места в локальном хранилище.');
                    }

                    currentPage = 1;
                    form.reset();
                    renderNews();
                    closeModal();
                }

                if (selectedFile) {
                    fileToDataUrl(selectedFile, commitNews);
                } else {
                    commitNews('');
                }
            });
        }
    })();
})();
