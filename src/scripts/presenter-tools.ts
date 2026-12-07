import gsap from 'gsap';

export interface PresenterTools {
  isModalOpen: () => boolean;
  closeModals: () => void;
  syncActiveSlide: (index: number) => void;
}

interface Options {
  reduceMotion: MediaQueryList;
  onJump: (index: number) => void;
  onBeforeOpenModal?: () => void;
}

/** Initializes live-defense tools: laser pointer (L), timer (T/Shift+T), shortcuts help (H/?) and grid overview (O). */
export function initPresenterTools({
  reduceMotion,
  onJump,
  onBeforeOpenModal,
}: Options): PresenterTools {
  const laserEl = document.querySelector<HTMLElement>('[data-laser]');
  const timerEl = document.querySelector<HTMLButtonElement>('[data-timer]');
  const timerValEl = document.querySelector<HTMLElement>('[data-timer-val]');
  const helpModal = document.querySelector<HTMLElement>('[data-help]');
  const helpCard = document.querySelector<HTMLElement>('[data-help-card]');
  const helpClose = document.querySelector<HTMLButtonElement>('[data-help-close]');
  const overviewModal = document.querySelector<HTMLElement>('[data-overview]');
  const overviewStage = document.querySelector<HTMLElement>('[data-overview-stage]');
  const overviewClose = document.querySelector<HTMLButtonElement>('[data-overview-close]');
  const overviewCards = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-ov-goto]'));

  // ---------------- Laser pointer (L) ----------------
  let laserOn = false;
  // Ultima posicion conocida del puntero. El laser arranca en (0, 0) por CSS,
  // asi que sin esto aparece en la esquina y salta hasta el mouse al encender.
  let pointerX = 0;
  let pointerY = 0;
  let pointerKnown = false;
  let laserPlaced = false;
  const moveX = laserEl
    ? gsap.quickTo(laserEl, 'x', { duration: 0.08, ease: 'power3.out' })
    : null;
  const moveY = laserEl
    ? gsap.quickTo(laserEl, 'y', { duration: 0.08, ease: 'power3.out' })
    : null;

  /** Ubica el laser de una vez, sin animar: aparece ya debajo del puntero. */
  function placeLaser() {
    if (!laserEl) return;
    gsap.set(laserEl, { x: pointerX, y: pointerY });
    laserPlaced = true;
  }

  function setLaser(on: boolean) {
    laserOn = on;
    document.body.classList.toggle('has-laser', on);
    if (!laserEl) return;
    if (!on) {
      laserEl.classList.remove('is-active');
      laserPlaced = false;
      return;
    }
    // Primera vez sin pointermove (solo teclado): el primer movimiento lo ubica.
    if (pointerKnown) {
      placeLaser();
      laserEl.classList.add('is-active');
    }
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerKnown = true;
      if (!laserOn || !moveX || !moveY) return;
      if (!laserPlaced) {
        placeLaser();
        laserEl?.classList.add('is-active');
        return;
      }
      moveX(pointerX);
      moveY(pointerY);
    },
    { passive: true },
  );

  // ---------------- Discreet timer (T / Shift+T) ----------------
  let timerVisible = false;
  let timerRunning = false;
  let elapsedMs = 0;
  let lastTick = 0;
  let timerInterval: number | null = null;

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  };

  function paintTimer() {
    if (timerValEl) timerValEl.textContent = formatTime(elapsedMs);
    timerEl?.classList.toggle('is-visible', timerVisible);
    timerEl?.classList.toggle('is-paused', timerVisible && !timerRunning);
    if (timerEl) {
      timerEl.setAttribute('aria-hidden', timerVisible ? 'false' : 'true');
    }
  }

  function startTicking() {
    if (timerInterval !== null) window.clearInterval(timerInterval);
    lastTick = Date.now();
    timerInterval = window.setInterval(() => {
      const now = Date.now();
      elapsedMs += now - lastTick;
      lastTick = now;
      if (timerValEl) timerValEl.textContent = formatTime(elapsedMs);
    }, 250);
  }

  function toggleTimer() {
    if (!timerVisible) {
      timerVisible = true;
      timerRunning = true;
      startTicking();
      paintTimer();
      return;
    }
    if (timerRunning) {
      elapsedMs += Date.now() - lastTick;
      timerRunning = false;
      if (timerInterval !== null) {
        window.clearInterval(timerInterval);
        timerInterval = null;
      }
      paintTimer();
    } else {
      timerRunning = true;
      startTicking();
      paintTimer();
    }
  }

  function resetTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    timerRunning = false;
    timerVisible = false;
    elapsedMs = 0;
    paintTimer();
  }

  timerEl?.addEventListener('click', toggleTimer);
  timerEl?.addEventListener('dblclick', resetTimer);

  // ---------------- Modals: Shortcuts Help (H/?) & Grid Overview (O) ----------------
  let helpOpen = false;
  let overviewOpen = false;
  let modalTl: gsap.core.Timeline | null = null;

  function setHelp(open: boolean) {
    if (!helpModal || !helpCard || helpOpen === open) return;
    if (open) {
      onBeforeOpenModal?.();
      if (overviewOpen) setOverview(false);
    }
    helpOpen = open;
    if (modalTl) {
      modalTl.kill();
      modalTl = null;
    }

    if (open) {
      helpModal.classList.add('is-open');
      helpModal.removeAttribute('inert');
      helpModal.setAttribute('aria-hidden', 'false');
      if (reduceMotion.matches) {
        gsap.set(helpModal, { autoAlpha: 1 });
        gsap.set(helpCard, { clearProps: 'transform,opacity' });
        helpClose?.focus({ preventScroll: true });
        return;
      }
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(helpCard, { clearProps: 'transform' });
          if (modalTl === tl) modalTl = null;
        },
      });
      modalTl = tl;
      tl.fromTo(helpModal, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: 'power2.out' }, 0);
      tl.fromTo(
        helpCard,
        { y: 14, scale: 0.96, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.28, ease: 'power3.out' },
        0.02,
      );
      helpClose?.focus({ preventScroll: true });
    } else {
      const finish = () => {
        helpModal.classList.remove('is-open');
        helpModal.setAttribute('aria-hidden', 'true');
        helpModal.setAttribute('inert', '');
        gsap.set([helpModal, helpCard], { clearProps: 'transform,opacity,visibility' });
      };
      if (reduceMotion.matches) {
        finish();
        return;
      }
      const tl = gsap.timeline({
        onComplete: () => {
          finish();
          if (modalTl === tl) modalTl = null;
        },
      });
      modalTl = tl;
      tl.to(helpCard, { y: 10, scale: 0.97, opacity: 0, duration: 0.18, ease: 'power2.in' }, 0);
      tl.to(helpModal, { autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.02);
    }
  }

  function setOverview(open: boolean) {
    if (!overviewModal || !overviewStage || overviewOpen === open) return;
    if (open) {
      onBeforeOpenModal?.();
      if (helpOpen) setHelp(false);
    }
    overviewOpen = open;
    if (modalTl) {
      modalTl.kill();
      modalTl = null;
    }

    if (open) {
      overviewModal.classList.add('is-open');
      overviewModal.removeAttribute('inert');
      overviewModal.setAttribute('aria-hidden', 'false');
      overviewModal.querySelector<HTMLElement>('.ov-card[aria-current="true"]')?.scrollIntoView({
        block: 'nearest',
      });

      if (reduceMotion.matches) {
        gsap.set(overviewModal, { autoAlpha: 1 });
        gsap.set([overviewStage, ...overviewCards], { clearProps: 'transform,opacity' });
        overviewClose?.focus({ preventScroll: true });
        return;
      }

      gsap.killTweensOf([overviewModal, overviewStage, ...overviewCards]);
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(overviewStage, { clearProps: 'transform' });
          gsap.set(overviewCards, { clearProps: 'transform,opacity' });
          if (modalTl === tl) modalTl = null;
        },
      });
      modalTl = tl;
      tl.fromTo(
        overviewModal,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.22, ease: 'power2.out' },
        0,
      );
      tl.fromTo(
        overviewStage,
        { scale: 0.97, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.28, ease: 'power3.out' },
        0.02,
      );
      tl.fromTo(
        overviewCards,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.26, stagger: { amount: 0.18 }, ease: 'power3.out' },
        0.06,
      );
      overviewClose?.focus({ preventScroll: true });
    } else {
      const finish = () => {
        overviewModal.classList.remove('is-open');
        overviewModal.setAttribute('aria-hidden', 'true');
        overviewModal.setAttribute('inert', '');
        gsap.set([overviewModal, overviewStage, ...overviewCards], {
          clearProps: 'transform,opacity,visibility',
        });
      };
      if (reduceMotion.matches) {
        finish();
        return;
      }
      const tl = gsap.timeline({
        onComplete: () => {
          finish();
          if (modalTl === tl) modalTl = null;
        },
      });
      modalTl = tl;
      tl.to(overviewStage, { scale: 0.97, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0);
      tl.to(overviewModal, { autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.02);
    }
  }

  helpClose?.addEventListener('click', () => setHelp(false));
  helpModal?.addEventListener('click', (event) => {
    if (event.target === helpModal) setHelp(false);
  });

  overviewClose?.addEventListener('click', () => setOverview(false));
  overviewModal?.addEventListener('click', (event) => {
    if (event.target === overviewModal) setOverview(false);
  });

  overviewCards.forEach((card) => {
    card.addEventListener('click', (event) => {
      event.preventDefault();
      const target = Number(card.dataset.ovGoto) - 1;
      setOverview(false);
      onJump(target);
    });
  });

  // Keyboard bindings for presenter tools (ignored when modifier keys pressed or inputs focused).
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
    ) {
      return;
    }

    if (event.key === 'l' || event.key === 'L') {
      event.preventDefault();
      setLaser(!laserOn);
    } else if (event.key === 'T' && event.shiftKey) {
      event.preventDefault();
      resetTimer();
    } else if (event.key === 't' || event.key === 'T') {
      event.preventDefault();
      toggleTimer();
    } else if (event.key === 'h' || event.key === 'H' || event.key === '?') {
      event.preventDefault();
      setHelp(!helpOpen);
    } else if (event.key === 'o' || event.key === 'O') {
      event.preventDefault();
      setOverview(!overviewOpen);
    }
  });

  return {
    isModalOpen: () => helpOpen || overviewOpen,
    closeModals: () => {
      if (helpOpen) setHelp(false);
      if (overviewOpen) setOverview(false);
    },
    syncActiveSlide: (index: number) => {
      overviewCards.forEach((card, i) => {
        card.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
    },
  };
}
