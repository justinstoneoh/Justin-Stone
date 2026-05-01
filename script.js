/* ============================================================
   PrecisionForge Metal Works — Global Script
   ============================================================ */

(function () {
  'use strict';

  /* ── Mobile Nav Toggle ───────────────────────────────────── */
  function initMobileNav() {
    const nav = document.querySelector('.nav');
    const hamburger = document.querySelector('.nav__hamburger');
    if (!nav || !hamburger) return;

    hamburger.addEventListener('click', function () {
      nav.classList.toggle('nav-open');
      const expanded = nav.classList.contains('nav-open');
      hamburger.setAttribute('aria-expanded', expanded);
    });

    // Close nav when a link is clicked (mobile)
    const links = nav.querySelectorAll('.nav__link');
    links.forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('nav-open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });

    // Close nav when clicking outside
    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target)) {
        nav.classList.remove('nav-open');
        hamburger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ── Active Nav Link ─────────────────────────────────────── */
  function setActiveNavLink() {
    const links = document.querySelectorAll('.nav__link');
    const path = window.location.pathname;

    // Extract filename from path
    const filename = path.split('/').pop() || 'index.html';

    links.forEach(function (link) {
      const href = link.getAttribute('href');
      if (!href) return;

      // Normalize: treat empty, '/', 'index.html' as homepage
      const linkFile = href.split('/').pop() || 'index.html';

      if (
        linkFile === filename ||
        (filename === '' && linkFile === 'index.html') ||
        (filename === 'index.html' && linkFile === 'index.html')
      ) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  /* ── Intersection Observer — Fade-In ─────────────────────── */
  function initFadeIn() {
    if (!('IntersectionObserver' in window)) {
      // Fallback: make all visible immediately
      document.querySelectorAll('.fade-in').forEach(function (el) {
        el.classList.add('visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    document.querySelectorAll('.fade-in').forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ── Smooth Scroll for Anchor Links ──────────────────────── */
  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      const target = e.target.closest('a[href^="#"]');
      if (!target) return;

      const href = target.getAttribute('href');
      if (href === '#') return;

      const destination = document.querySelector(href);
      if (!destination) return;

      e.preventDefault();
      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 70;
      const top = destination.getBoundingClientRect().top + window.scrollY - navH;

      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  }

  /* ── Init ────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    initMobileNav();
    setActiveNavLink();
    initFadeIn();
    initSmoothScroll();
  });
})();
