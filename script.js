/* Navigation and accessible highlight previews. Content is in the HTML. */
(() => {
  const button = document.querySelector('.menu-toggle');
  const navigation = document.getElementById('primary-nav');
  document.documentElement.classList.add('js');
  button.hidden = false;
  const label = button.querySelector('.menu-label');
  function setMenu(open) {
    button.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('is-open', open);
    label.textContent = open ? 'Close' : 'Menu';
    const menuIcon = button.querySelector('.menu-icon');
    menuIcon.classList.toggle('fa-bars', !open);
    menuIcon.classList.toggle('fa-xmark', open);
  }
  button.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'));
  navigation.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      button.focus();
    }
  });
  window.matchMedia('(max-width: 680px)').addEventListener('change', () => setMenu(false));
  const sectionLinks = [...navigation.querySelectorAll('a[href^="#"]')];
  const sections = sectionLinks.map(link => document.querySelector(link.hash));
  let scheduled = false;
  function updateCurrentSection() {
    const offset = document.querySelector('header').offsetHeight + 65;
    let current = 'main';
    sections.forEach(section => {
      if (section && section.getBoundingClientRect().top <= offset) current = section.id;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = sections.at(-1).id;
    sectionLinks.forEach(link => {
      if (link.hash === `#${current}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updateCurrentSection);
  }
  window.addEventListener('scroll', scheduleUpdate, {passive:true});
  window.addEventListener('resize', scheduleUpdate);
  scheduleUpdate();

  const hero = document.querySelector('.hero');
  // Set data-slider-enabled="true" on the hero to enable the saved slider.
  function initializeBannerSlider() {
    if (hero.dataset.sliderEnabled !== 'true') return;
    hero.setAttribute('aria-roledescription', 'carousel');
    hero.querySelectorAll('.hero-slide').forEach((slide, index) => {
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute('aria-label', String(index + 1) + ' of 3');
    });
    const slides = [...hero.querySelectorAll('.hero-slide')];
    const dots = [...hero.querySelectorAll('.slider-dot')];
    const rotation = hero.querySelector('.slider-rotation');
    const sliderStatus = hero.querySelector('.slider-status');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let slideIndex = 0;
    let wantsPlayback = !reducedMotion.matches;
    let hovered = false;
    let onscreen = true;
    let slideTimer;
  
    function scheduleSlide() {
      clearTimeout(slideTimer);
      if (wantsPlayback && !hovered && onscreen && !document.hidden) {
        slideTimer = setTimeout(() => {
          showSlide(slideIndex + 1);
        }, 6500);
      }
    }
    function updatePlayback() {
      rotation.classList.toggle('is-paused', !wantsPlayback);
      rotation.setAttribute('aria-label', wantsPlayback ? 'Pause banner slideshow' : 'Play banner slideshow');
      sliderStatus.setAttribute('aria-live', wantsPlayback ? 'off' : 'polite');
      scheduleSlide();
    }
    function showSlide(index, manual = false) {
      slideIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const current = i === slideIndex;
        slide.classList.toggle('is-active', current);
        if (current) slide.removeAttribute('aria-hidden');
        else slide.setAttribute('aria-hidden', 'true');
        dots[i].classList.toggle('is-active', current);
        if (current) dots[i].setAttribute('aria-current', 'true');
        else dots[i].removeAttribute('aria-current');
      });
      if (manual) wantsPlayback = false;
      sliderStatus.textContent = `Banner image ${slideIndex + 1} of ${slides.length}`;
      updatePlayback();
    }
    hero.querySelector('.hero-controls').hidden = false;
    hero.querySelector('.slider-previous').addEventListener('click', () => showSlide(slideIndex - 1, true));
    hero.querySelector('.slider-next').addEventListener('click', () => showSlide(slideIndex + 1, true));
    dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index, true)));
    rotation.addEventListener('click', () => {
      wantsPlayback = !wantsPlayback;
      updatePlayback();
    });
    hero.addEventListener('keydown', event => {
      if (!event.target.closest('.slider-controls') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1 : slideIndex + (event.key === 'ArrowLeft' ? -1 : 1);
      showSlide(index, true);
    });
    hero.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      hovered = true;
      scheduleSlide();
    });
    hero.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      hovered = false;
      scheduleSlide();
    });
    hero.addEventListener('focusin', event => {
      if (event.target === rotation) return;
      wantsPlayback = false;
      updatePlayback();
    });
    let swipeStart;
    hero.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' || event.target.closest('a,button')) return;
      swipeStart = {x:event.clientX,y:event.clientY};
    });
    hero.addEventListener('pointerup', event => {
      if (!swipeStart) return;
      const dx = event.clientX - swipeStart.x;
      const dy = event.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) showSlide(slideIndex + (dx < 0 ? 1 : -1), true);
    });
    hero.addEventListener('pointercancel', () => {swipeStart = null;});
    document.addEventListener('visibilitychange', scheduleSlide);
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) wantsPlayback = false;
      updatePlayback();
    });
    new IntersectionObserver(entries => {
      onscreen = entries[0].isIntersecting;
      scheduleSlide();
    }).observe(hero);
    updatePlayback();
  }
  initializeBannerSlider();

  document.querySelectorAll('[data-expand]').forEach(control => {
    const panel = document.getElementById(control.getAttribute('aria-controls'));
    if (!panel) return;
    panel.hidden = true;
    control.hidden = false;
    control.addEventListener('click', () => {
      const expanded = control.getAttribute('aria-expanded') !== 'true';
      const scrollTop = window.scrollY;
      panel.hidden = !expanded;
      control.setAttribute('aria-expanded', String(expanded));
      control.querySelector('.toggle-label').textContent = expanded ? control.dataset.less : control.dataset.more;
      if (expanded) {
        // New cards appear where the button was, and the button follows them.
        window.scrollTo({top:scrollTop,behavior:'instant'});
      } else {
        control.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      scheduleUpdate();
    });
  });

  const dialog = document.querySelector('.highlight-dialog');
  const title = dialog.querySelector('#dialog-title');
  const description = dialog.querySelector('.dialog-description');
  const photo = dialog.querySelector('.dialog-photo');
  let opener;
  document.querySelectorAll('.card-open').forEach(control => {
    control.addEventListener('click', () => {
      const card = control.closest('article');
      opener = control;
      title.textContent = card.querySelector('h3').textContent;
      description.textContent = card.querySelector('p').textContent.trim().replace(/\s+/g,' ');
      photo.src = card.querySelector('img').getAttribute('src');
      photo.alt = title.textContent;
      dialog.showModal();
      document.body.classList.add('dialog-open');
    });
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    opener?.focus({preventScroll:true});
  });
})();
