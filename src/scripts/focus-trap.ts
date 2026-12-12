/**
 * Trampa de foco para las capas superpuestas del mazo.
 *
 * Ayuda (`H`), vista general (`O`), índice (`I`) y visor de diagramas se abren
 * como capas modales. Sin esto, `Tab` se escapa al contenido de la lámina que
 * queda detrás y el foco se pierde: quien navega con teclado termina en un
 * lugar que no coincide con lo que ve en pantalla.
 *
 * No toca el código de cada capa: observa la clase `is-open` que todas ya
 * usan y actúa desde un solo lugar.
 */

const OVERLAY_SELECTOR = '.help-modal, .overview, .drawer, .lightbox';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getClientRects().length > 0,
  );
}

export function initFocusTrap(): void {
  const overlays = Array.from(document.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR));
  if (!overlays.length) return;

  /** Última capa abierta (si hay más de una, manda la de arriba). */
  function topOverlay(): HTMLElement | null {
    const open = overlays.filter((el) => el.classList.contains('is-open'));
    return open.length ? open[open.length - 1] : null;
  }

  let returnTo: HTMLElement | null = null;
  let openBefore = false;

  // Al abrir: guarda el foco de origen y entra en la capa.
  // Al cerrar: devuelve el foco a donde estaba.
  const observer = new MutationObserver(() => {
    const overlay = topOverlay();
    if (overlay && !openBefore) {
      returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const first = focusables(overlay)[0];
      (first ?? overlay).focus();
    } else if (!overlay && openBefore) {
      returnTo?.focus();
      returnTo = null;
    }
    openBefore = Boolean(overlay);
  });

  overlays.forEach((el) => observer.observe(el, { attributes: true, attributeFilter: ['class'] }));

  // Cierra el círculo: `Tab` no sale de la capa abierta.
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Tab') return;
      const overlay = topOverlay();
      if (!overlay) return;

      const items = focusables(overlay);
      if (!items.length) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (!active || !overlay.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    },
    true,
  );
}
