/* =============================================================
   Free Learning Space — Shared Scripts (scripts.js)
   Firebase init, Portfolio, Stats, Animations
   ============================================================= */

var projects = [];
var websiteStats = { totalViews: 0, launchDate: null };
var firebaseReady = false;

function initFirebase() {
    return new Promise(function (resolve, reject) {
        if (!CONFIG.GAS_API_URL || CONFIG.GAS_API_URL === "YOUR_GAS_WEB_APP_URL_HERE") {
            console.warn("GAS_API_URL is not set. Cannot load Firebase config.");
            reject(new Error("GAS_API_URL not set"));
            return;
        }

        fetch(CONFIG.GAS_API_URL + "?action=getConfig")
            .then(res => res.json())
            .then(config => {
                if (!config || !config.apiKey) {
                    throw new Error("Invalid Firebase config received");
                }

                var script1 = document.createElement('script');
                script1.src = 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js';
                script1.onload = function () {
                    var script2 = document.createElement('script');
                    script2.src = 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database-compat.js';
                    script2.onload = function () {
                        firebase.initializeApp(config);
                        window.db = firebase.database();
                        firebaseReady = true;
                        resolve();
                    };
                    document.head.appendChild(script2);
                };
                document.head.appendChild(script1);
            })
            .catch(err => {
                console.error('Failed to get Firebase config:', err);
                reject(err);
            });
    });
}

function loadProjects() {
    return new Promise(function (resolve) {
        if (!firebaseReady) { resolve([]); return; }
        window.db.ref('projects').once('value')
            .then(function (snapshot) {
                var data = snapshot.val();
                if (data) {
                    projects = Object.keys(data).map(function (key) {
                        return Object.assign({ id: key }, data[key]);
                    }).reverse();
                } else {
                    projects = [];
                }
                resolve(projects);
            })
            .catch(function (err) {
                console.error('Error loading projects:', err);
                resolve([]);
            });
    });
}

function saveProject(project) {
    return window.db.ref('projects').push(project)
        .then(function (ref) { return ref.key; });
}

function updateProject(id, project) {
    return window.db.ref('projects/' + id).set(project);
}

function deleteProjectFromDB(id) {
    return window.db.ref('projects/' + id).remove();
}

function loadStats() {
    return new Promise(function (resolve) {
        if (!firebaseReady) { resolve(); return; }
        window.db.ref('stats').once('value')
            .then(function (snapshot) {
                if (snapshot.exists()) {
                    websiteStats = snapshot.val();
                } else {
                    websiteStats = { totalViews: 1, launchDate: new Date().toISOString() };
                    saveStats();
                }
                resolve();
            })
            .catch(function () { resolve(); });
    });
}

function saveStats() {
    if (!firebaseReady) return;
    return window.db.ref('stats').set(websiteStats);
}

function incrementViews() {
    if (!sessionStorage.getItem('visited')) {
        websiteStats.totalViews = (websiteStats.totalViews || 0) + 1;
        saveStats();
        sessionStorage.setItem('visited', 'true');
    }
}

function animateCounter(el, target, duration) {
    if (!el) return;
    duration = duration || 1200;
    var start = 0;
    var startTime = null;

    function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var progress = Math.min((timestamp - startTime) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * target).toLocaleString();
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }
    requestAnimationFrame(step);
}

function initScrollReveal() {
    var reveals = document.querySelectorAll('.reveal');
    if (!reveals.length) return;

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(function (el) { observer.observe(el); });
}

function initHeaderScroll() {
    var header = document.getElementById('site-header');
    if (!header) return;

    window.addEventListener('scroll', function () {
        if (window.scrollY > 30) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

function openModal(id) {
    var project = projects.find(function (p) { return p.id === id; });
    if (!project) return;

    var modal = document.getElementById('project-modal');
    var img = document.getElementById('modal-img');
    var title = document.getElementById('modal-title');
    var desc = document.getElementById('modal-desc');
    var link = document.getElementById('modal-link');

    if (img) img.src = project.image;
    if (img) img.alt = project.title;
    if (title) title.textContent = project.title;
    if (desc) desc.textContent = project.details || project.description;
    if (link) link.href = project.link || '#';

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    var modal = document.getElementById('project-modal');
    if (modal) {
        modal.classList.remove('open');
        document.body.style.overflow = '';
    }
}

function hideLoading() {
    var screen = document.getElementById('loading-screen');
    if (screen) {
        setTimeout(function () {
            screen.classList.add('hidden');
        }, 400);
    }
}

function renderPortfolio() {
    var grid = document.getElementById('portfolio-grid');
    if (!grid) return;

    if (projects.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;"><i class="fas fa-folder-open"></i><p>ยังไม่มีผลงานในขณะนี้</p></div>';
        return;
    }

    grid.innerHTML = '';
    projects.forEach(function (project, i) {
        var card = document.createElement('div');
        card.className = 'portfolio-card reveal';
        card.style.transitionDelay = (i * 80) + 'ms';
        card.onclick = function () { openModal(project.id); };

        card.innerHTML =
            '<div class="portfolio-card-img-wrapper">' +
            '<img src="' + project.image + '" alt="' + project.title + '" class="portfolio-card-img" loading="lazy">' +
            '<div class="portfolio-card-overlay">' +
            '<div class="portfolio-card-overlay-text">' +
            '<h4>' + project.title + '</h4>' +
            '<p>' + (project.description || '') + '</p>' +
            '</div>' +
            '</div>' +
            '</div>' +
            '<div class="portfolio-card-body">' +
            '<h3 class="portfolio-card-title">' + project.title + '</h3>' +
            '<p class="portfolio-card-desc">' + (project.description || '') + '</p>' +
            '<span class="portfolio-card-tag"><i class="fas fa-eye" style="margin-right:4px;"></i>ดูผลงาน</span>' +
            '</div>';

        grid.appendChild(card);
    });

    initScrollReveal();
}

function renderStats(animate) {
    var totalEl = document.getElementById('stat-total');
    var viewsEl = document.getElementById('stat-views');
    var daysEl = document.getElementById('stat-days');

    var total = projects.length;
    var views = websiteStats.totalViews || 0;
    var days = 0;

    if (websiteStats.launchDate) {
        days = Math.ceil(Math.abs(new Date() - new Date(websiteStats.launchDate)) / (1000 * 60 * 60 * 24));
    }

    if (animate) {
        animateCounter(totalEl, total);
        animateCounter(viewsEl, views, 1500);
        animateCounter(daysEl, days, 1400);
    } else {
        if (totalEl) totalEl.textContent = total;
        if (viewsEl) viewsEl.textContent = views.toLocaleString();
        if (daysEl) daysEl.textContent = days;
    }
}

document.addEventListener('DOMContentLoaded', function () {
    var modal = document.getElementById('project-modal');
    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeModal();
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeModal();
    });
});
