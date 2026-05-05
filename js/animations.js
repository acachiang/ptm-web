/* ====================================================================
   ANIMATIONS.JS — Scroll reveals (IntersectionObserver) + Confetti
   ==================================================================== */

/** Set up IntersectionObserver to trigger .reveal-up elements. */
export function initScrollReveal() {
  if (!('IntersectionObserver' in window)) {
    // Fallback: just show everything immediately
    document.querySelectorAll('.reveal-up, .reveal-left, .reveal-scale')
      .forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          // Animate urgency bar when registration section is visible
          if (entry.target.classList.contains('urgency-bar')) {
            entry.target.classList.add('is-visible');
          }
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px',
    }
  );

  document.querySelectorAll('.reveal-up, .reveal-left, .reveal-scale')
    .forEach(el => observer.observe(el));

  // Separate observer for urgency bars (lower threshold)
  const barObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          barObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05 }
  );

  document.querySelectorAll('.urgency-bar').forEach(el => barObserver.observe(el));
}

/** No-op — counter was removed per design update. Kept for API compatibility. */
export function initCounter() {
  // Counter element no longer exists in the DOM
}

/** Canvas confetti burst — launched after successful form submission. */
export function launchConfetti() {
  // Skip if user prefers reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  // Size canvas to viewport
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.display = 'block';

  // Festival color palette
  const colors = [
    '#E8641A', '#F2894D', '#D4A540', '#E8C468',
    '#C13A1A', '#6B7A2A', '#C4A478', '#F0E4CC',
    '#B84E12', '#8A9B3C',
  ];

  // Build particles
  const particles = Array.from({ length: 160 }, () => ({
    x:             Math.random() * canvas.width,
    y:             Math.random() * canvas.height * 0.4 - canvas.height * 0.4,
    w:             Math.random() * 10 + 5,
    h:             Math.random() * 6  + 3,
    color:         colors[Math.floor(Math.random() * colors.length)],
    vx:            Math.random() * 5 - 2.5,
    vy:            Math.random() * 4 + 1.5,
    gravity:       0.12 + Math.random() * 0.08,
    rotation:      Math.random() * 360,
    rotationSpeed: (Math.random() - 0.5) * 8,
    opacity:       1,
  }));

  let frame = 0;
  const MAX_FRAMES = 220;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
      p.x          += p.vx;
      p.y          += p.vy;
      p.vy         += p.gravity;
      p.rotation   += p.rotationSpeed;
      if (frame > 90) p.opacity -= 0.012;

      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = Math.max(0, p.opacity);
      ctx.fillStyle   = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });

    frame++;
    if (frame < MAX_FRAMES) {
      requestAnimationFrame(draw);
    } else {
      canvas.style.display = 'none';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  requestAnimationFrame(draw);
}
