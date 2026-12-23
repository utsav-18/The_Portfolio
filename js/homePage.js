// ===== NAVIGATION MENU LOGIC =====

const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

// Toggle menu
if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
        menuToggle.classList.toggle('active');
        navLinks.classList.toggle('active');
    });
}

// Smooth scroll links: native smooth scrolling (html { scroll-behavior: smooth }),
// stopping below the fixed header through scroll-margin-top in homePage.css
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', e => {

        const href = link.getAttribute('href');

        // Any tap on a menu link closes the mobile menu (links like "index.html#home" included)
        if (menuToggle && navLinks) {
            menuToggle.classList.remove('active');
            navLinks.classList.remove('active');
        }

        if (!href || !href.startsWith('#')) {
            return;
        }

        e.preventDefault();

        const targetSection = document.querySelector(href);

        if (targetSection) {
            targetSection.scrollIntoView({ block: 'start' });
        }

        if (menuToggle && navLinks) {
            menuToggle.classList.remove('active');
            navLinks.classList.remove('active');
        }
    });
});

// Close menu when clicking outside
if (menuToggle && navLinks) {
    document.addEventListener('click', e => {
        if (!navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
            menuToggle.classList.remove('active');
            navLinks.classList.remove('active');
        }
    });
}

// ===== CTA BUTTON ANIMATION =====

document.querySelectorAll('.cta-glow-btn').forEach(btn => {
    btn.addEventListener('mousedown', () => {
        btn.style.transform = 'scale(0.97)';
    });

    btn.addEventListener('mouseup', () => {
        btn.style.transform = '';
    });

    btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
    });
});

// ===== WHATSAPP WIDGET LOGIC =====

const fab = document.querySelector('.wa-fab');
const popup = document.querySelector('.wa-popup');
const closeBtn = document.querySelector('.wa-close');

if (fab && popup) {
    fab.addEventListener('click', () => {
        popup.classList.toggle('active');
    });
}

if (closeBtn && popup) {
    closeBtn.addEventListener('click', () => {
        popup.classList.remove('active');
    });
}

if (popup) {
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.wa-widget')) {
            popup.classList.remove('active');
        }
    });
}
