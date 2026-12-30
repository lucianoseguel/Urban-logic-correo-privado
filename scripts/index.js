/**
 * Urban Logic — Animaciones de entrada con ScrollReveal (si está disponible)
 */
if (typeof ScrollReveal !== 'undefined') {
  const sr = ScrollReveal({
    distance: '28px',
    duration: 750,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    reset: false,
    mobile: true,
  });

  sr.reveal('.hero-copy', { origin: 'bottom', delay: 80 });
  sr.reveal('.hero-logo-card', { origin: 'bottom', delay: 180 });
  sr.reveal('.service-card', { origin: 'bottom', interval: 90 });
  sr.reveal('.stat-card', { origin: 'bottom', interval: 90 });
  sr.reveal('.value-card', { origin: 'bottom', interval: 90 });
  sr.reveal('.form-card', { origin: 'bottom', delay: 120 });
  sr.reveal('.map-card', { origin: 'bottom', delay: 100 });
}
