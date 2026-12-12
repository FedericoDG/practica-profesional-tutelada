import gsap from 'gsap';
import { createSlideDiagramManager } from './diagram-motion';

export interface DeckMotion {
  transition: (
    fromIndex: number | null,
    toIndex: number,
    opts?: { instant?: boolean },
  ) => void;
}

const INTRO_SELECTOR = '.kicker, .pull, .cover__word, .cover__claim, .lede';
const BLOCKS_SELECTOR =
  '.card, .stat, .step, .figure, .tablewrap, .code, .codeblock, .pf, .decisions__item, .cierre-foot, .note, .legend, .list > li, .chips, .hero-spec, .hero-thesis, .summary-strip__item, .pieza, .close-deliverable';

/** Collects non-overlapping animatable elements inside a slide. */
function collectAnimatedParts(slideEl: HTMLElement) {
  const badge = slideEl.querySelector<HTMLElement>('.sheet__head .badge');
  const body = slideEl.querySelector('.sheet__body');
  if (!body) {
    return {
      badge,
      intro: [] as HTMLElement[],
      blocks: [] as HTMLElement[],
      rows: [] as HTMLElement[],
      svgGroups: [] as SVGGElement[],
    };
  }

  const dedupe = (selector: string): HTMLElement[] => {
    const raw = Array.from(body.querySelectorAll<HTMLElement>(selector));
    const set = new Set(raw);
    return raw.filter((el) => {
      let parent = el.parentElement;
      while (parent && parent !== body) {
        if (set.has(parent)) return false;
        parent = parent.parentElement;
      }
      return true;
    });
  };

  const intro = dedupe(INTRO_SELECTOR);
  const introSet = new Set(intro);
  const blocks = dedupe(BLOCKS_SELECTOR).filter((el) => {
    if (introSet.has(el)) return false;
    let parent = el.parentElement;
    while (parent && parent !== body) {
      if (introSet.has(parent)) return false;
      parent = parent.parentElement;
    }
    return true;
  });

  const rows = Array.from(body.querySelectorAll<HTMLElement>('tbody tr'));
  const svgGroups = Array.from(
    body.querySelectorAll<SVGGElement>('.figure:not([data-diagram]) svg > g'),
  );

  return { badge, intro, blocks, rows, svgGroups };
}

/** Creates the GSAP horizontal parallax slide + follow-through & SVG assembly controller. */
export function createDeckMotion(
  slidesEls: HTMLElement[],
  barEl: HTMLElement | null,
  reduceMotion: MediaQueryList,
): DeckMotion {
  let activeTl: gsap.core.Timeline | null = null;
  const total = slidesEls.length || 1;
  const diagrams = createSlideDiagramManager(reduceMotion);

  // ---------------- Compás de plano: se traza al entrar ----------------
  // La portada y el cierre comparten la marca de agua geométrica: se dibuja
  // igual en las dos, con el trazo de la pluma y los rótulos al final.
  function drawDraft(slideEl: HTMLElement) {
    if (reduceMotion.matches) return;
    const svg = slideEl.querySelector<SVGSVGElement>('svg.hero__draft, svg.close-draft');
    if (!svg) return;
    const shapes = Array.from(svg.querySelectorAll<SVGGeometryElement>('circle, path'));
    shapes.forEach((shape, i) => {
      if (typeof shape.getTotalLength !== 'function') return;
      const len = shape.getTotalLength();
      if (!len) return;
      gsap.fromTo(
        shape,
        { strokeDasharray: len, strokeDashoffset: len },
        {
          strokeDashoffset: 0,
          duration: 0.9,
          delay: 0.1 + i * 0.1,
          ease: 'power2.inOut',
          // Vuelve al dasharray del atributo: el anillo queda punteado como estaba.
          onComplete: () => gsap.set(shape, { clearProps: 'strokeDasharray,strokeDashoffset' }),
        },
      );
    });
    const labels = Array.from(svg.querySelectorAll('text'));
    if (labels.length) {
      gsap.fromTo(
        labels,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.45, delay: 0.7, stagger: 0.07 },
      );
    }
  }

  reduceMotion.addEventListener('change', (event) => {
    if (event.matches) diagrams.stopAll();
  });

  function resetSlide(slideEl: HTMLElement, visible: boolean) {
    if (!visible) {
      diagrams.stopForSlide(slideEl);
    }
    const sheet = slideEl.querySelector<HTMLElement>('.sheet');
    const { badge, intro, blocks, rows, svgGroups } =
      collectAnimatedParts(slideEl);
    const inner: Element[] = [...intro, ...blocks, ...rows, ...svgGroups];
    if (badge) inner.push(badge);

    gsap.killTweensOf(slideEl);
    if (sheet) {
      gsap.killTweensOf(sheet);
      gsap.set(sheet, { clearProps: 'boxShadow' });
    }
    if (inner.length) {
      gsap.killTweensOf(inner);
      gsap.set(inner, { clearProps: 'transform,opacity' });
    }

    slideEl.classList.toggle('is-active', visible);
    gsap.set(slideEl, {
      autoAlpha: visible ? 1 : 0,
      zIndex: visible ? 2 : 1,
      clearProps: 'transform',
    });
  }

  function transition(
    fromIndex: number | null,
    toIndex: number,
    opts?: { instant?: boolean },
  ) {
    if (activeTl) {
      activeTl.kill();
      activeTl = null;
    }

    const nextEl = slidesEls[toIndex];
    if (!nextEl) return;

    const prevEl = fromIndex !== null ? slidesEls[fromIndex] : null;
    const instant =
      Boolean(opts?.instant) ||
      reduceMotion.matches ||
      fromIndex === null ||
      fromIndex === toIndex;

    // Settle all unrelated slides immediately so rapid navigation leaves no ghosts.
    slidesEls.forEach((el, i) => {
      if (i !== toIndex && (instant || i !== fromIndex)) {
        resetSlide(el, false);
      }
    });

    const progressScale = (toIndex + 1) / total;

    if (instant) {
      resetSlide(nextEl, true);
      if (barEl) {
        gsap.killTweensOf(barEl);
        gsap.set(barEl, { scaleX: progressScale });
      }

      if (fromIndex === null && !opts?.instant && !reduceMotion.matches) {
        const { badge, intro, blocks, rows, svgGroups } =
          collectAnimatedParts(nextEl);
        const tl = gsap.timeline({
          onComplete: () => {
            resetSlide(nextEl, true);
            if (activeTl === tl) activeTl = null;
          },
        });
        activeTl = tl;
        if (badge) {
          tl.fromTo(
            badge,
            { scale: 0.86, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.34,
              ease: 'back.out(1.7)',
              clearProps: 'transform,opacity',
            },
            0.05,
          );
        }
        if (intro.length) {
          tl.fromTo(
            intro,
            { x: 24, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.4,
              stagger: 0.04,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            0.03,
          );
        }
        if (blocks.length) {
          tl.fromTo(
            blocks,
            { x: 30, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.42,
              stagger: { amount: 0.18 },
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            0.08,
          );
        }
        if (svgGroups.length) {
          tl.fromTo(
            svgGroups,
            { y: 8, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.38,
              stagger: { amount: 0.2 },
              ease: 'power2.out',
              clearProps: 'transform,opacity',
            },
            0.12,
          );
        }
        // Filas de tabla: entran después de su contenedor, como renglones que se asientan.
        if (rows.length) {
          tl.fromTo(
            rows,
            { y: 6, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.28,
              stagger: { amount: 0.22 },
              ease: 'power2.out',
              clearProps: 'transform,opacity',
            },
            0.16,
          );
        }
        diagrams.startForSlide(nextEl, { instant: false, delay: 0.24 });
      } else {
        diagrams.startForSlide(nextEl, { instant: true });
      }
      return;
    }

    // Horizontal parallax slide with follow-through inertia & SVG layer assembly.
    const dir = toIndex > (fromIndex ?? 0) ? 1 : -1;
    const prevSheet = prevEl?.querySelector<HTMLElement>('.sheet') ?? null;
    const nextSheet = nextEl.querySelector<HTMLElement>('.sheet');
    const { badge, intro, blocks, rows, svgGroups } =
      collectAnimatedParts(nextEl);

    if (prevEl) {
      diagrams.stopForSlide(prevEl);
      const prevParts = collectAnimatedParts(prevEl);
      const prevInner: Element[] = [
        ...prevParts.intro,
        ...prevParts.blocks,
        ...prevParts.rows,
        ...prevParts.svgGroups,
      ];
      if (prevParts.badge) prevInner.push(prevParts.badge);

      gsap.killTweensOf(prevEl);
      if (prevSheet) {
        gsap.killTweensOf(prevSheet);
        gsap.set(prevSheet, { clearProps: 'boxShadow' });
      }
      if (prevInner.length) {
        gsap.killTweensOf(prevInner);
        gsap.set(prevInner, { clearProps: 'transform,opacity' });
      }
      prevEl.classList.remove('is-active');
      gsap.set(prevEl, { autoAlpha: 1, zIndex: 2 });
    }

    const nextInner: Element[] = [...intro, ...blocks, ...rows, ...svgGroups];
    if (badge) nextInner.push(badge);
    gsap.killTweensOf(nextEl);
    if (nextSheet) {
      gsap.killTweensOf(nextSheet);
      gsap.set(nextSheet, { clearProps: 'boxShadow' });
    }
    if (nextInner.length) gsap.killTweensOf(nextInner);

    nextEl.classList.add('is-active');
    drawDraft(nextEl);
    gsap.set(nextEl, { zIndex: 3 });

    const tl = gsap.timeline({
      onComplete: () => {
        if (prevEl) resetSlide(prevEl, false);
        resetSlide(nextEl, true);
        if (activeTl === tl) activeTl = null;
      },
    });
    activeTl = tl;

    if (prevEl) {
      tl.to(
        prevEl,
        {
          xPercent: -32 * dir,
          scale: 0.965,
          autoAlpha: 0.15,
          duration: 0.56,
          ease: 'power3.inOut',
        },
        0,
      );
    }

    tl.fromTo(
      nextEl,
      { autoAlpha: 1, xPercent: 100 * dir, scale: 1 },
      { xPercent: 0, duration: 0.62, ease: 'expo.out' },
      0,
    );

    if (nextSheet) {
      tl.fromTo(
        nextSheet,
        { boxShadow: `${-26 * dir}px 0 52px rgba(14, 33, 53, 0.16)` },
        {
          boxShadow: '0 0 0 rgba(14, 33, 53, 0)',
          duration: 0.62,
          ease: 'expo.out',
          clearProps: 'boxShadow',
        },
        0,
      );
    }

    if (badge) {
      tl.fromTo(
        badge,
        { scale: 0.86, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.34,
          ease: 'back.out(1.7)',
          clearProps: 'transform,opacity',
        },
        0.12,
      );
    }

    if (intro.length) {
      tl.fromTo(
        intro,
        { x: 30 * dir, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.46,
          stagger: 0.04,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
        0.08,
      );
    }

    if (blocks.length) {
      tl.fromTo(
        blocks,
        { x: 40 * dir, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.5,
          stagger: { amount: 0.22 },
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
        0.14,
      );
    }

    if (rows.length) {
      tl.fromTo(
        rows,
        { x: 22 * dir, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.38,
          stagger: { amount: 0.22 },
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
        0.2,
      );
    }

    if (svgGroups.length) {
      tl.fromTo(
        svgGroups,
        { y: 8, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.4,
          stagger: { amount: 0.24 },
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
        0.18,
      );
    }

    if (barEl) {
      gsap.killTweensOf(barEl);
      tl.to(
        barEl,
        { scaleX: progressScale, duration: 0.55, ease: 'expo.out' },
        0,
      );
    }

    diagrams.startForSlide(nextEl, { instant: false, delay: 0.34 });
  }

  // La primera lámina se muestra sin transición: el compás se traza igual.
  if (slidesEls[0]) drawDraft(slidesEls[0]);

  return { transition };
}
