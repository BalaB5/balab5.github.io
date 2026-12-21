(function() {
  "use strict";

  const select = (el, all = false) => {
    el = el.trim();
    if (all) {
      return [...document.querySelectorAll(el)];
    }
    return document.querySelector(el);
  };

  // Navbar links active state on scroll
  const navbarlinks = select('#navbar .scrollto', true);
  const navbarlinksActive = () => {
    let position = window.scrollY + 200;
    navbarlinks.forEach(navbarlink => {
      if (!navbarlink.hash) return;
      let section = select(navbarlink.hash);
      if (!section) return;
      if (position >= section.offsetTop && position <= (section.offsetTop + section.offsetHeight)) {
        navbarlink.classList.add('active');
      } else {
        navbarlink.classList.remove('active');
      }
    });
  };
  window.addEventListener('load', navbarlinksActive);
  document.addEventListener('scroll', navbarlinksActive);

  // Scroll to element with offset
  const scrollto = (el) => {
    const header = select('#header');
    const target = select(el);
    if (!header || !target) return;
    let offset = header.offsetHeight + 16;
    const elementPos = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: elementPos - offset,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  };

  // Mobile nav toggle
  const on = (type, el, listener, all = false) => {
    let selectEl = select(el, all);
    if (selectEl) {
      if (all) {
        selectEl.forEach(e => e.addEventListener(type, listener));
      } else {
        selectEl.addEventListener(type, listener);
      }
    }
  };

  const closeMobileNav = () => {
    const navMenu = select('#nav-menu');
    const toggle = select('.mobile-nav-toggle');
    navMenu?.classList.remove('show');
    toggle?.classList.add('bi-list');
    toggle?.classList.remove('bi-x');
    toggle?.setAttribute('aria-expanded', 'false');
  };

  on('click', '.mobile-nav-toggle', function(e) {
    const navMenu = document.getElementById('nav-menu');
    if (!navMenu) return;
    navMenu.classList.toggle('show');
    const isOpen = navMenu.classList.contains('show');
    this.classList.toggle('bi-list', !isOpen);
    this.classList.toggle('bi-x', isOpen);
    this.setAttribute('aria-expanded', String(isOpen));
  });

  document.addEventListener('keydown', (event) => {
    const navMenu = select('#nav-menu');
    if (event.key === 'Escape' && navMenu?.classList.contains('show')) {
      closeMobileNav();
      select('.mobile-nav-toggle')?.focus();
    }
  });

  on('click', '.scrollto', function(e) {
    if (select(this.hash)) {
      e.preventDefault();
      closeMobileNav();
      scrollto(this.hash);
    }
  }, true);

  // Hash links on page load
  window.addEventListener('load', () => {
    if (window.location.hash) {
      if (select(window.location.hash)) {
        setTimeout(() => scrollto(window.location.hash), 100);
      }
    }
  });

  // Typed effect
  const typed = select('.typed');
  if (typed) {
    const typed_strings = typed.getAttribute('data-typed-items').split(',');
    if (typed_strings.length > 1) {
      new Typed('.typed', {
        strings: typed_strings,
        loop: true,
        typeSpeed: 100,
        backSpeed: 50,
        backDelay: 2000
      });
    }
  }

  // Lightbox
  GLightbox({ selector: '.portfolio-lightbox' });

  // Portfolio Filters
  const filterBtns = select('.filter-btn', true);
  const workCards = select('.work-card', true);

  if (filterBtns.length > 0) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', function() {
        filterBtns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');

        const filterValue = this.getAttribute('data-filter');

        workCards.forEach(card => {
          if (filterValue === 'all') {
            card.classList.remove('is-hidden');
          } else if (card.classList.contains(`filter-${filterValue}`)) {
            card.classList.remove('is-hidden');
          } else {
            card.classList.add('is-hidden');
          }
        });
      });
    });
  }

  // Project Details Modal Data
  const projectDetails = {
    docsearch: {
      title: "DocuQuery AI",
      subtitle: "AI project · Document search",
      image: "assets/img/ai1.png",
      description: "A project focused on searching project documents and requirements."
    },
    hrmcp: {
      title: "HR AI Assistant",
      subtitle: "AI project · HR assistant",
      image: "assets/img/ai2.png",
      description: "A project focused on an AI assistant for HR-related questions."
    }
  };

  window.openProjectModal = function(projectId) {
    const modal = document.getElementById('project-modal');
    const container = document.getElementById('modal-content-container');
    const titleElem = document.getElementById('modal-title');
    const project = projectDetails[projectId];

    if (!project || !modal || !container) return;

    titleElem.textContent = project.title;

    container.innerHTML = `
      <img src="${project.image}" alt="${project.title}" class="modal-image-preview">
      <p style="font-weight:600; color:var(--accent); font-size:14px; margin-bottom:12px;">${project.subtitle}</p>
      <p>${project.description}</p>
    `;

    modal.classList.add('is-active');
    document.body.style.overflow = 'hidden';
  };

  window.closeProjectModal = function() {
    const modal = document.getElementById('project-modal');
    if (modal) {
      modal.classList.remove('is-active');
      document.body.style.overflow = '';
    }
  };

  // Close modal on backdrop click or ESC
  const modalElem = document.getElementById('project-modal');
  if (modalElem) {
    modalElem.addEventListener('click', (e) => {
      if (e.target === modalElem) {
        window.closeProjectModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.closeProjectModal();
    }
  });

})();
