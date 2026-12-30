/**
 * Urban Logic — Navegación responsive, dropdown, efecto scroll y notificaciones toast
 */
(function () {
  const header = document.querySelector('.ul-header');
  const toggleBtn = document.querySelector('[data-nav-toggle]');
  const drawer = document.querySelector('[data-nav-drawer]');
  const backdrop = document.querySelector('[data-nav-backdrop]');
  const dropdowns = document.querySelectorAll('.ul-dropdown');

  const closeMenu = () => {
    if (!drawer || !backdrop || !toggleBtn) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    toggleBtn.classList.remove('is-open');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-label', 'Abrir menú');
    document.body.style.overflow = '';
  };

  const openMenu = () => {
    if (!drawer || !backdrop || !toggleBtn) return;
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    toggleBtn.classList.add('is-open');
    toggleBtn.setAttribute('aria-expanded', 'true');
    toggleBtn.setAttribute('aria-label', 'Cerrar menú');
    document.body.style.overflow = 'hidden';
  };

  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      if (drawer.classList.contains('is-open')) {
        closeMenu();
      } else {
        openMenu();
      }
    });
  }

  if (backdrop) {
    backdrop.addEventListener('click', closeMenu);
  }

  if (drawer) {
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  dropdowns.forEach((dropdown) => {
    const trigger = dropdown.querySelector('.ul-dropdown-toggle');
    if (!trigger) return;
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const isOpen = dropdown.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });
  });

  document.addEventListener('click', (e) => {
    dropdowns.forEach((dropdown) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('is-open');
        const trigger = dropdown.querySelector('.ul-dropdown-toggle');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024 && drawer && drawer.classList.contains('is-open')) {
      closeMenu();
    }
  });

  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Quick tracking redirect from Home hero
  const quickTrackForm = document.getElementById('quick-track-form');
  if (quickTrackForm) {
    quickTrackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = quickTrackForm.querySelector('input');
      const code = input ? input.value.trim().toUpperCase() : '';
      if (code) {
        window.location.href = `tracking.html?code=${encodeURIComponent(code)}`;
      } else {
        window.location.href = 'tracking.html';
      }
    });
  }

  // Global toast helper
  window.showToast = function (message, type = 'info') {
    let container = document.querySelector('.ul-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'ul-toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `ul-toast ul-toast--${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3400);
  };
})();
