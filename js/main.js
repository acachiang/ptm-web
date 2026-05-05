/* ====================================================================
   MAIN.JS — Entry point: init all modules, scroll spy, hamburger menu
   ==================================================================== */

import { initScrollReveal, initCounter } from './animations.js';
import { initForm } from './form.js';

document.addEventListener('DOMContentLoaded', () => {
  // Mark JS as available (disables no-js fallbacks in CSS)
  document.documentElement.classList.remove('no-js');

  initStickyHeader();
  initScrollSpy();
  initHamburger();
  initSmoothScroll();
  initScrollReveal();
  initCounter();
  initForm();
});


/* ---- Sticky Header ----------------------------------------------- */
function initStickyHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;

  const SCROLL_THRESHOLD = 60;

  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > SCROLL_THRESHOLD);
  }

  // Throttle scroll handler using requestAnimationFrame
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => { onScroll(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });

  onScroll(); // run once on load
}


/* ---- Scroll Spy (highlight active nav link) ---------------------- */
function initScrollSpy() {
  const navLinks = document.querySelectorAll('.nav-link[data-section]');
  if (!navLinks.length) return;

  // Build section map
  const sections = Array.from(navLinks)
    .map(link => {
      const id = link.dataset.section;
      return { link, el: document.getElementById(id) };
    })
    .filter(({ el }) => el !== null);

  function updateActiveLink() {
    const scrollMid = window.scrollY + window.innerHeight * 0.38;

    let current = sections[0];
    sections.forEach(({ link, el }) => {
      if (el.offsetTop <= scrollMid) current = { link, el };
    });

    navLinks.forEach(l => l.classList.remove('is-active'));
    if (current) current.link.classList.add('is-active');
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => { updateActiveLink(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });

  updateActiveLink();
}


/* ---- Hamburger Menu --------------------------------------------- */
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const nav = document.getElementById('primary-nav');
  if (!btn || !nav) return;

  function toggle(open) {
    btn.classList.toggle('is-open', open);
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  btn.addEventListener('click', () => {
    toggle(!btn.classList.contains('is-open'));
  });

  // Close when a nav link is clicked
  nav.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => toggle(false));
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.classList.contains('is-open')) {
      toggle(false);
      btn.focus();
    }
  });

  // Close when clicking the backdrop (the nav itself, not its children)
  nav.addEventListener('click', (e) => {
    if (e.target === nav) toggle(false);
  });

  // Close on resize above mobile breakpoint
  const mq = window.matchMedia('(min-width: 860px)');
  mq.addEventListener('change', ({ matches }) => {
    if (matches) toggle(false);
  });
}


/* ---- Smooth Scroll for anchor links ------------------------------ */
function initSmoothScroll() {
  // Native CSS scroll-behavior handles most cases.
  // This polyfills offset for the fixed header.
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href').slice(1);
      if (!id) return;

      const target = document.getElementById(id);
      if (!target) return;

      e.preventDefault();

      const headerH = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--header-h'),
        10
      ) || 70;

      const top = target.getBoundingClientRect().top + window.scrollY - headerH;

      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}
