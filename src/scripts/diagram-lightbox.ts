import gsap from 'gsap';
import {
  hasCustomDiagramMotion,
  mountDiagramMotion,
  resetDiagramSvg,
  type DiagramMotionHandle,
} from './diagram-motion';

export interface DiagramLightbox {
  isOpen: () => boolean;
  close: () => void;
}

const URL_ATTRS = [
  'marker-start',
  'marker-mid',
  'marker-end',
  'fill',
  'stroke',
  'clip-path',
  'filter',
  'mask',
];

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

/** Clones an SVG safely so defs/marker IDs don't collide with the source diagram on the slide. */
function cloneSvgSafe(origSvg: SVGSVGElement): SVGSVGElement {
  const clone = origSvg.cloneNode(true) as SVGSVGElement;
  const idMap = new Map<string, string>();

  clone.querySelectorAll<Element>('[id]').forEach((el) => {
    const oldId = el.getAttribute('id');
    if (!oldId) return;
    const newId = `${oldId}--lb`;
    idMap.set(oldId, newId);
    el.setAttribute('id', newId);
  });

  if (idMap.size > 0) {
    const allEls = [clone, ...Array.from(clone.querySelectorAll<Element>('*'))];
    allEls.forEach((el) => {
      URL_ATTRS.forEach((attr) => {
        const val = el.getAttribute(attr);
        if (!val || !val.includes('url(#')) return;
        const nextVal = val.replace(/url\(#([^)]+)\)/g, (full, ref) => {
          const mapped = idMap.get(ref);
          return mapped ? `url(#${mapped})` : full;
        });
        el.setAttribute(attr, nextVal);
      });

      ['href', 'xlink:href'].forEach((attr) => {
        const val = el.getAttribute(attr);
        if (!val || !val.startsWith('#')) return;
        const mapped = idMap.get(val.slice(1));
        if (mapped) el.setAttribute(attr, `#${mapped}`);
      });
    });
  }

  return clone;
}

/** Initializes GSAP FLIP zoom modal + interactive zoom/pan for `[data-zoomable]` SVG diagrams. */
export function initDiagramLightbox(
  reduceMotion: MediaQueryList,
): DiagramLightbox {
  const modal = document.querySelector<HTMLElement>('[data-lightbox]');
  const stage = document.querySelector<HTMLElement>('[data-lightbox-stage]');
  const canvas = document.querySelector<HTMLElement>('[data-lightbox-canvas]');
  const titleEl = document.querySelector<HTMLElement>('[data-lightbox-title]');
  const closeBtn = document.querySelector<HTMLButtonElement>('[data-lightbox-close]');
  const zOutBtn = document.querySelector<HTMLButtonElement>('[data-lightbox-zout]');
  const zResetBtn = document.querySelector<HTMLButtonElement>('[data-lightbox-zreset]');
  const zInBtn = document.querySelector<HTMLButtonElement>('[data-lightbox-zin]');
  const zoomables = Array.from(document.querySelectorAll<HTMLElement>('[data-zoomable]'));

  let openState = false;
  let activeTl: gsap.core.Timeline | null = null;
  let activeDiagram: DiagramMotionHandle | null = null;
  let sourceFigure: HTMLElement | null = null;
  let innerEl: HTMLDivElement | null = null;

  let zoom = MIN_ZOOM;
  let panX = 0;
  let panY = 0;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOrigX = 0;
  let dragOrigY = 0;
  let dragging = false;

  function clampPan(x: number, y: number, scale: number) {
    if (!canvas || !innerEl || scale <= MIN_ZOOM) return { x: 0, y: 0 };
    const limitX = Math.max(0, (innerEl.offsetWidth * scale - canvas.clientWidth) / 2 + 48);
    const limitY = Math.max(0, (innerEl.offsetHeight * scale - canvas.clientHeight) / 2 + 48);
    return {
      x: Math.max(-limitX, Math.min(limitX, x)),
      y: Math.max(-limitY, Math.min(limitY, y)),
    };
  }

  function applyZoomTransform(animate = true) {
    if (!canvas || !innerEl) return;
    const clamped = clampPan(panX, panY, zoom);
    panX = clamped.x;
    panY = clamped.y;

    canvas.classList.toggle('is-zoomed', zoom > MIN_ZOOM);
    if (zResetBtn) zResetBtn.textContent = `${Math.round(zoom * 100)}%`;
    if (zOutBtn) zOutBtn.disabled = zoom <= MIN_ZOOM;
    if (zInBtn) zInBtn.disabled = zoom >= MAX_ZOOM;

    if (!animate || reduceMotion.matches) {
      gsap.set(innerEl, { x: panX, y: panY, scale: zoom });
      return;
    }

    gsap.to(innerEl, {
      x: panX,
      y: panY,
      scale: zoom,
      duration: 0.22,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }

  function setZoom(nextZoom: number, animate = true) {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
    zoom = clamped;
    if (zoom <= MIN_ZOOM) {
      panX = 0;
      panY = 0;
    }
    applyZoomTransform(animate);
  }

  function resetZoomState() {
    zoom = MIN_ZOOM;
    panX = 0;
    panY = 0;
    dragging = false;
    canvas?.classList.remove('is-zoomed', 'is-dragging');
    if (innerEl) gsap.killTweensOf(innerEl);
    if (zResetBtn) zResetBtn.textContent = '100%';
    if (zOutBtn) zOutBtn.disabled = true;
    if (zInBtn) zInBtn.disabled = false;
  }

  function finishClose() {
    if (!modal || !stage || !canvas) return;
    if (activeDiagram) {
      activeDiagram.kill();
      activeDiagram = null;
    }
    resetZoomState();
    innerEl = null;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('inert', '');
    gsap.set([modal, stage], { clearProps: 'transform,opacity,visibility' });
    canvas.classList.remove('lightbox__canvas--with-extra', 'lightbox__canvas--code');
    canvas.replaceChildren();
    const returnTo = sourceFigure;
    sourceFigure = null;
    if (returnTo && returnTo.isConnected) {
      returnTo.focus({ preventScroll: true });
    }
  }

  function close() {
    if (!modal || !stage || !openState) return;
    openState = false;
    if (activeTl) {
      activeTl.kill();
      activeTl = null;
    }

    if (reduceMotion.matches || !sourceFigure) {
      finishClose();
      return;
    }

    const fromRect = stage.getBoundingClientRect();
    const toRect = sourceFigure.getBoundingClientRect();
    const canFlipBack = toRect.width > 10 && toRect.height > 10 && fromRect.width > 10;

    const tl = gsap.timeline({
      onComplete: () => {
        finishClose();
        if (activeTl === tl) activeTl = null;
      },
    });
    activeTl = tl;

    if (canFlipBack) {
      const dx =
        toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
      const dy =
        toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
      const scale = Math.max(0.2, Math.min(toRect.width / fromRect.width, 0.9));

      tl.to(
        stage,
        {
          x: dx,
          y: dy,
          scale,
          autoAlpha: 0,
          duration: 0.34,
          ease: 'power3.inOut',
        },
        0,
      );
    } else {
      tl.to(stage, { scale: 0.94, autoAlpha: 0, duration: 0.25, ease: 'power2.in' }, 0);
    }

    tl.to(modal, { autoAlpha: 0, duration: 0.28, ease: 'power2.in' }, 0.04);
  }

  function open(figureEl: HTMLElement) {
    if (!modal || !stage || !canvas) return;
    const origSvg = figureEl.querySelector<SVGSVGElement>('svg');
    const origContent = origSvg
      ? null
      : figureEl.querySelector<HTMLElement>('[data-zoom-content]');
    if (!origSvg && !origContent) return;

    if (activeTl) {
      activeTl.kill();
      activeTl = null;
    }
    if (activeDiagram) {
      activeDiagram.kill();
      activeDiagram = null;
    }

    resetZoomState();
    openState = true;
    sourceFigure = figureEl;

    const fromRect = figureEl.getBoundingClientRect();
    const clonedSvg = origSvg ? cloneSvgSafe(origSvg) : null;
    const clonedContent = origContent
      ? (origContent.cloneNode(true) as HTMLElement)
      : null;
    const diagramName = figureEl.getAttribute('data-diagram');
    const hasCustom = Boolean(
      clonedSvg && diagramName && hasCustomDiagramMotion(figureEl),
    );
    if (clonedSvg && hasCustom && diagramName) {
      resetDiagramSvg(clonedSvg, diagramName);
    }
    const extras = Array.from(figureEl.querySelectorAll<HTMLElement>('[data-zoom-extra]')).map(
      (el) => el.cloneNode(true) as HTMLElement,
    );
    const caption =
      figureEl.dataset.zoomTitle ||
      figureEl.querySelector('figcaption')?.textContent?.trim();
    if (titleEl) {
      titleEl.textContent = caption || 'Diagrama ampliado';
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'lightbox__inner';
    if (clonedSvg) {
      wrapper.append(clonedSvg, ...extras);
    } else if (clonedContent) {
      wrapper.append(clonedContent, ...extras);
    }
    innerEl = wrapper;

    canvas.classList.toggle('lightbox__canvas--with-extra', extras.length > 0);
    canvas.classList.toggle('lightbox__canvas--code', Boolean(clonedContent));
    canvas.replaceChildren(wrapper);

    modal.classList.add('is-open');
    modal.removeAttribute('inert');
    modal.setAttribute('aria-hidden', 'false');

    const toRect = stage.getBoundingClientRect();

    if (reduceMotion.matches) {
      gsap.set(modal, { autoAlpha: 1 });
      gsap.set(stage, { clearProps: 'transform,opacity,visibility' });
      closeBtn?.focus({ preventScroll: true });
      return;
    }

    const dx =
      fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2);
    const dy =
      fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2);
    const scale =
      toRect.width > 0 ? Math.max(0.25, Math.min(fromRect.width / toRect.width, 0.95)) : 0.6;

    const svgGroups =
      clonedSvg && !hasCustom
        ? Array.from(clonedSvg.querySelectorAll<SVGGElement>(':scope > g'))
        : [];
    const codeLines = clonedContent
      ? Array.from(clonedContent.querySelectorAll<HTMLElement>('.ce__line'))
      : [];

    gsap.killTweensOf([modal, stage, ...svgGroups, ...codeLines]);
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(stage, { clearProps: 'transform' });
        if (svgGroups.length) gsap.set(svgGroups, { clearProps: 'transform,opacity' });
        if (codeLines.length) gsap.set(codeLines, { clearProps: 'transform,opacity' });
        if (activeTl === tl) activeTl = null;
      },
    });
    activeTl = tl;

    tl.fromTo(
      modal,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.28, ease: 'power2.out' },
      0,
    );

    tl.fromTo(
      stage,
      { x: dx, y: dy, scale, autoAlpha: 0.45 },
      {
        x: 0,
        y: 0,
        scale: 1,
        autoAlpha: 1,
        duration: 0.5,
        ease: 'expo.out',
      },
      0,
    );

    if (svgGroups.length) {
      tl.fromTo(
        svgGroups,
        { y: 8, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.34,
          stagger: { amount: 0.16 },
          ease: 'power2.out',
        },
        0.16,
      );
    }

    if (codeLines.length) {
      tl.fromTo(
        codeLines,
        { x: -6, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.26,
          stagger: 0.04,
          ease: 'power2.out',
        },
        0.16,
      );
    }

    if (clonedSvg && hasCustom && diagramName) {
      activeDiagram = mountDiagramMotion(clonedSvg, diagramName, {
        mode: 'lightbox',
        instant: false,
        delay: 0.22,
      });
    }

    closeBtn?.focus({ preventScroll: true });
  }

  zoomables.forEach((fig) => {
    fig.addEventListener('click', () => open(fig));
    fig.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(fig);
      }
    });
  });

  zOutBtn?.addEventListener('click', () => setZoom(zoom - ZOOM_STEP));
  zInBtn?.addEventListener('click', () => setZoom(zoom + ZOOM_STEP));
  zResetBtn?.addEventListener('click', () => setZoom(MIN_ZOOM));

  canvas?.addEventListener(
    'wheel',
    (event) => {
      if (!openState) return;
      event.preventDefault();
      const dir = event.deltaY < 0 ? 1 : -1;
      setZoom(zoom + dir * ZOOM_STEP, false);
    },
    { passive: false },
  );

  canvas?.addEventListener('dblclick', () => {
    if (!openState) return;
    setZoom(zoom > MIN_ZOOM ? MIN_ZOOM : 1.75);
  });

  canvas?.addEventListener('pointerdown', (event) => {
    if (!openState || zoom <= MIN_ZOOM || event.button !== 0) return;
    dragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragOrigX = panX;
    dragOrigY = panY;
    canvas.classList.add('is-dragging');
    canvas.setPointerCapture(event.pointerId);
  });

  canvas?.addEventListener('pointermove', (event) => {
    if (!dragging || !innerEl) return;
    const next = clampPan(
      dragOrigX + (event.clientX - dragStartX),
      dragOrigY + (event.clientY - dragStartY),
      zoom,
    );
    panX = next.x;
    panY = next.y;
    gsap.set(innerEl, { x: panX, y: panY, scale: zoom });
  });

  const endDrag = (event: PointerEvent) => {
    if (!dragging || !canvas) return;
    dragging = false;
    canvas.classList.remove('is-dragging');
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  };

  canvas?.addEventListener('pointerup', endDrag);
  canvas?.addEventListener('pointercancel', endDrag);

  document.addEventListener('keydown', (event) => {
    if (!openState || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      setZoom(zoom + ZOOM_STEP);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      setZoom(zoom - ZOOM_STEP);
    } else if (event.key === '0') {
      event.preventDefault();
      setZoom(MIN_ZOOM);
    }
  });

  closeBtn?.addEventListener('click', close);
  modal?.addEventListener('click', (event) => {
    if (event.target === modal) close();
  });

  return {
    isOpen: () => openState,
    close,
  };
}
