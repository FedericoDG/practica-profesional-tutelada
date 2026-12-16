import gsap from 'gsap';

export interface DiagramMotionOptions {
  mode: 'slide' | 'lightbox';
  instant?: boolean;
  delay?: number;
}

export interface DiagramMotionHandle {
  kill: () => void;
}

export type DiagramAnimator = (
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
) => DiagramMotionHandle;

const CODE_GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FLOW_ARROW_OFFSET = 24;

function resetFlowStream(stream: SVGPathElement | null, offset = FLOW_ARROW_OFFSET) {
  if (stream) {
    gsap.set(stream, { opacity: 0, strokeDashoffset: offset });
  }
}

/** Standard arrow entrance across all diagrams: wipes clip and flows marching dashes along the path. */
function addFlowArrowEntrance(
  tl: gsap.core.Timeline,
  clip: SVGRectElement | null,
  fullSize: number,
  stream: SVGPathElement | null,
  at: number,
  opts?: {
    wipeDuration?: number;
    streamDuration?: number;
    axis?: 'x' | 'x-rev' | 'y';
    offset?: number;
  },
) {
  const wipeDuration = opts?.wipeDuration ?? 0.36;
  const streamDuration = opts?.streamDuration ?? 0.55;
  const axis = opts?.axis ?? 'x';
  const offset = opts?.offset ?? FLOW_ARROW_OFFSET;

  if (clip) {
    if (axis === 'x-rev') {
      const finalX = Number(clip.getAttribute('x') ?? 0);
      tl.fromTo(
        clip,
        { attr: { x: finalX + fullSize, width: 0 } },
        { attr: { x: finalX, width: fullSize }, duration: wipeDuration, ease: 'power2.out' },
        at,
      );
    } else {
      const fromAttr = axis === 'y' ? { height: 0 } : { width: 0 };
      const toAttr = axis === 'y' ? { height: fullSize } : { width: fullSize };
      tl.fromTo(
        clip,
        { attr: fromAttr },
        { attr: toAttr, duration: wipeDuration, ease: 'power2.out' },
        at,
      );
    }
  }
  if (stream) {
    tl.fromTo(
      stream,
      { strokeDashoffset: offset, opacity: 0 },
      { opacity: 0.85, duration: 0.14, ease: 'none' },
      at,
    )
      .to(
        stream,
        { strokeDashoffset: 0, duration: streamDuration, ease: 'power1.inOut' },
        at,
      )
      .to(
        stream,
        { opacity: 0, duration: 0.18, ease: 'power1.in' },
        at + Math.max(0.12, streamDuration - 0.18),
      );
  }
}

/** Standard idle arrow pulse across all diagrams: marching dashes flowing along the path without shifting geometry. */
function addFlowArrowPulse(
  tl: gsap.core.Timeline,
  stream: SVGPathElement | null,
  at: number,
  duration = 0.9,
  offset = FLOW_ARROW_OFFSET,
) {
  if (!stream) return;
  const fadeIn = Math.min(0.2, duration * 0.22);
  const fadeOut = Math.min(0.25, duration * 0.28);

  tl.fromTo(
    stream,
    { strokeDashoffset: offset, opacity: 0 },
    { opacity: 0.85, duration: fadeIn, ease: 'none' },
    at,
  )
    .to(stream, { strokeDashoffset: 0, duration, ease: 'power1.inOut' }, at)
    .to(
      stream,
      { opacity: 0, duration: fadeOut, ease: 'power1.in' },
      at + Math.max(fadeIn, duration - fadeOut),
    );
}

function addCodeDecode(
  tl: gsap.core.Timeline,
  el: SVGTextElement,
  finalCode: string,
  pos: number | string,
  duration: number,
) {
  const state = { p: 0 };
  const chars = Array.from(finalCode);

  tl.to(
    state,
    {
      p: 1,
      duration,
      ease: 'none',
      onUpdate: () => {
        const lockedCount = Math.floor(state.p * chars.length);
        el.textContent = chars
          .map((ch, idx) => {
            if (ch === ' ' || ch === '·') return ch;
            if (idx < lockedCount) return ch;
            const seed = Math.floor((state.p * 29 + idx * 7) % CODE_GLYPHS.length);
            return CODE_GLYPHS[seed];
          })
          .join('');
      },
      onComplete: () => {
        el.textContent = finalCode;
      },
    },
    pos,
  );
}

/**
 * Storyboard choreography for Slide 01 (`MobileScreens.astro`):
 * Phase 1 (entrance): 01 BUSCAR -> tap Plomeria -> 02 ELEGIR (map + nearby pros) -> tap pin / Chatear ->
 * 03 CONVERSAR -> tap Aceptar -> 04 AGENDAR + code decode.
 * Phase 2 (idle loop): subtle repeating heartbeat along the 4-screen flow without hiding any content.
 */
function animateMobileScreens(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

  const screen1 = q<SVGGElement>('[data-ap="screen-1"]');
  const screen2 = q<SVGGElement>('[data-ap="screen-2"]');
  const screen3 = q<SVGGElement>('[data-ap="screen-3"]');
  const screen4 = q<SVGGElement>('[data-ap="screen-4"]');
  const label1 = q<SVGTextElement>('[data-ap="label-1"]');
  const label2 = q<SVGTextElement>('[data-ap="label-2"]');
  const label3 = q<SVGTextElement>('[data-ap="label-3"]');
  const label4 = q<SVGTextElement>('[data-ap="label-4"]');

  const searchBar = q<SVGGElement>('[data-ap="search-bar"]');
  const searchClip = q<SVGRectElement>('[data-ap="search-clip"]');
  const tiles = qa<SVGGElement>('[data-ap="tile"]');
  const plomeria = q<SVGGElement>('[data-ap-tile="plomeria"]');
  const navBar = q<SVGGElement>('[data-ap="nav-bar"]');
  const tapRing1 = q<SVGCircleElement>('[data-ap="tap-ring-1"]');

  const flowClip1 = q<SVGRectElement>('[data-ap="flow-clip-1"]');
  const stream1 = q<SVGPathElement>('[data-ap="stream-1"]');

  const mapHead = q<SVGGElement>('[data-ap="map-head"]');
  const mapArea = q<SVGGElement>('[data-ap="map-area"]');
  const mapUser = q<SVGCircleElement>('[data-ap="map-user"]');
  const mapPins = qa<SVGCircleElement>('[data-ap="map-pin"]');
  const mapPinSelected = q<SVGGElement>('[data-ap="map-pin-selected"]');
  const tapRingMap = q<SVGCircleElement>('[data-ap="tap-ring-map"]');
  const mapCard = q<SVGGElement>('[data-ap="map-card"]');
  const btnChat = q<SVGGElement>('[data-ap="btn-chat"]');

  const flowClip2 = q<SVGRectElement>('[data-ap="flow-clip-2"]');
  const stream2 = q<SVGPathElement>('[data-ap="stream-2"]');

  const chatHead = q<SVGGElement>('[data-ap="chat-head"]');
  const verifiedCheck = q<SVGPathElement>('[data-ap="verified-check"]');
  const bubbleIn = q<SVGGElement>('[data-ap="bubble-in"]');
  const bubbleOut = q<SVGGElement>('[data-ap="bubble-out"]');
  const proposalCard = q<SVGGElement>('[data-ap="proposal-card"]');
  const btnOk = q<SVGGElement>('[data-ap="btn-ok"]');
  const chatInput = q<SVGGElement>('[data-ap="chat-input"]');
  const tapRing2 = q<SVGCircleElement>('[data-ap="tap-ring-2"]');

  const flowClip3 = q<SVGRectElement>('[data-ap="flow-clip-3"]');
  const stream3 = q<SVGPathElement>('[data-ap="stream-3"]');

  const confirmPill = q<SVGGElement>('[data-ap="confirm-pill"]');
  const visitCard = q<SVGGElement>('[data-ap="visit-card"]');
  const codeBox = q<SVGGElement>('[data-ap="code-box"]');
  const codeVal = q<SVGTextElement>('[data-ap="code-val"]');
  const reviewBar = q<SVGGElement>('[data-ap="review-bar"]');
  const finalCode = codeVal?.getAttribute('data-final') || 'A7K · 92P';

  const overlays = new Set<Element>(
    [tapRing1, tapRingMap, tapRing2, stream1, stream2, stream3].filter(
      (el): el is NonNullable<typeof el> => el !== null,
    ),
  );

  const allAnimated = [
    screen1,
    screen2,
    screen3,
    screen4,
    label1,
    label2,
    label3,
    label4,
    searchBar,
    searchClip,
    ...tiles,
    navBar,
    tapRing1,
    flowClip1,
    stream1,
    mapHead,
    mapArea,
    mapUser,
    ...mapPins,
    mapPinSelected,
    tapRingMap,
    mapCard,
    btnChat,
    flowClip2,
    stream2,
    chatHead,
    verifiedCheck,
    bubbleIn,
    bubbleOut,
    proposalCard,
    btnOk,
    chatInput,
    tapRing2,
    flowClip3,
    stream3,
    confirmPill,
    visitCard,
    codeBox,
    codeVal,
    reviewBar,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (tapRing1) gsap.set(tapRing1, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (tapRingMap) gsap.set(tapRingMap, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (tapRing2) gsap.set(tapRing2, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    resetFlowStream(stream1, 36);
    resetFlowStream(stream2, 72);
    resetFlowStream(stream3, 36);
  }

  function restoreClipsAndText() {
    if (searchClip) searchClip.setAttribute('width', '84');
    if (flowClip1) flowClip1.setAttribute('width', '58');
    if (flowClip2) flowClip2.setAttribute('height', '42');
    if (flowClip3) flowClip3.setAttribute('width', '58');
    if (codeVal) codeVal.textContent = finalCode;
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClipsAndText();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 3.6,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      // 1. Tap on Plomeria tile (Screen 01)
      if (plomeria) {
        tl.to(
          plomeria,
          { scale: 0.94, duration: 0.1, transformOrigin: '50% 50%', ease: 'power2.in' },
          0,
        ).to(
          plomeria,
          { scale: 1, duration: 0.2, transformOrigin: '50% 50%', ease: 'back.out(2)' },
          0.1,
        );
      }
      if (tapRing1) {
        tl.fromTo(
          tapRing1,
          { scale: 0.35, opacity: 0.85, transformOrigin: '50% 50%' },
          { scale: 1.55, opacity: 0, duration: 0.5, transformOrigin: '50% 50%', ease: 'power2.out' },
          0.04,
        );
      }

      // 2. Flowing dashes along arrow 01 -> 02
      addFlowArrowPulse(tl, stream1, 0.26, 0.62, 36);

      // 3. Tap selected map pin -> lift card & tap Chatear (Screen 02)
      if (mapPinSelected) {
        tl.to(
          mapPinSelected,
          { scale: 1.22, duration: 0.14, transformOrigin: '50% 50%', ease: 'power2.out' },
          0.74,
        ).to(
          mapPinSelected,
          { scale: 1, duration: 0.24, transformOrigin: '50% 50%', ease: 'back.out(2)' },
          0.88,
        );
      }
      if (tapRingMap) {
        tl.fromTo(
          tapRingMap,
          { scale: 0.4, opacity: 0.85, transformOrigin: '50% 50%' },
          { scale: 1.6, opacity: 0, duration: 0.48, transformOrigin: '50% 50%', ease: 'power2.out' },
          0.76,
        );
      }
      if (mapCard) {
        tl.to(mapCard, { y: -1.5, duration: 0.16, ease: 'power2.out' }, 0.88).to(
          mapCard,
          { y: 0, duration: 0.24, ease: 'power2.inOut' },
          1.08,
        );
      }
      if (btnChat) {
        tl.to(
          btnChat,
          { scale: 0.94, duration: 0.09, transformOrigin: '50% 50%', ease: 'power2.in' },
          0.96,
        ).to(
          btnChat,
          { scale: 1, duration: 0.18, transformOrigin: '50% 50%', ease: 'back.out(2)' },
          1.05,
        );
      }

      // 4. Cyan flowing dashes along arrow 02 -> 03
      addFlowArrowPulse(tl, stream2, 1.12, 0.85, 72);

      // 5. Tap on Aceptar inside proposal card (Screen 03)
      if (proposalCard) {
        tl.to(proposalCard, { y: -1.5, duration: 0.16, ease: 'power2.out' }, 1.62).to(
          proposalCard,
          { y: 0, duration: 0.24, ease: 'power2.inOut' },
          1.78,
        );
      }
      if (btnOk) {
        tl.to(
          btnOk,
          { scale: 0.92, duration: 0.1, transformOrigin: '50% 50%', ease: 'power2.in' },
          1.66,
        ).to(
          btnOk,
          { scale: 1, duration: 0.2, transformOrigin: '50% 50%', ease: 'back.out(2)' },
          1.76,
        );
      }
      if (tapRing2) {
        tl.fromTo(
          tapRing2,
          { scale: 0.35, opacity: 0.85, transformOrigin: '50% 50%' },
          {
            scale: 1.5,
            opacity: 0,
            duration: 0.48,
            transformOrigin: '50% 50%',
            ease: 'power2.out',
          },
          1.68,
        );
      }

      // 6. Green flowing dashes along arrow 03 -> 04
      addFlowArrowPulse(tl, stream3, 1.94, 0.62, 36);

      // 7. Confirmation & door code emphasis on Screen 04
      if (confirmPill) {
        tl.fromTo(
          confirmPill,
          { scale: 1, transformOrigin: '50% 50%' },
          { scale: 1.08, duration: 0.14, transformOrigin: '50% 50%', ease: 'power2.out' },
          2.46,
        ).to(
          confirmPill,
          { scale: 1, duration: 0.24, transformOrigin: '50% 50%', ease: 'power2.inOut' },
          2.6,
        );
      }
      if (codeBox) {
        tl.to(
          codeBox,
          { scale: 1.025, duration: 0.16, transformOrigin: '50% 50%', ease: 'power2.out' },
          2.54,
        ).to(
          codeBox,
          { scale: 1, duration: 0.26, transformOrigin: '50% 50%', ease: 'power2.inOut' },
          2.7,
        );
      }
      if (reviewBar) {
        tl.to(
          reviewBar,
          { scale: 1.025, duration: 0.16, transformOrigin: '50% 50%', ease: 'power2.out' },
          2.62,
        ).to(
          reviewBar,
          { scale: 1, duration: 0.26, transformOrigin: '50% 50%', ease: 'power2.inOut' },
          2.78,
        );
      }
    });
  }

  // Always start from a clean resting baseline before queuing animations.
  reset();

  if (opts.instant) {
    startIdleLoop(1.1);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.18 : 0.25);

  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      gsap.set(
        allAnimated.filter((el) => !overlays.has(el)),
        { clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray' },
      );
      restoreClipsAndText();
      resetEffects();
      startIdleLoop(2.4);
    },
  });
  introTl = tl;

  // --- Stage 1: Screen 01 (BUSCAR) ---
  if (screen1) {
    tl.fromTo(
      screen1,
      { y: 8, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' },
      0,
    );
  }
  if (label1) {
    tl.fromTo(
      label1,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      0.08,
    );
  }
  if (searchBar) {
    tl.fromTo(
      searchBar,
      { opacity: 0 },
      { opacity: 1, duration: 0.2, ease: 'power2.out' },
      0.1,
    );
  }
  if (searchClip) {
    tl.fromTo(
      searchClip,
      { attr: { width: 0 } },
      { attr: { width: 84 }, duration: 0.36, ease: 'power2.out' },
      0.18,
    );
  }
  if (tiles.length) {
    tl.fromTo(
      tiles,
      { scale: 0.9, opacity: 0, transformOrigin: '50% 50%' },
      {
        scale: 1,
        opacity: 1,
        duration: 0.24,
        stagger: 0.05,
        ease: 'back.out(1.4)',
      },
      0.24,
    );
  }
  if (navBar) {
    tl.fromTo(
      navBar,
      { opacity: 0 },
      { opacity: 1, duration: 0.2, ease: 'power2.out' },
      0.34,
    );
  }

  // Tap Plomeria -> Arrow 01 -> 02
  if (plomeria) {
    tl.to(
      plomeria,
      { scale: 0.93, duration: 0.09, transformOrigin: '50% 50%', ease: 'power2.in' },
      0.56,
    ).to(
      plomeria,
      { scale: 1, duration: 0.18, transformOrigin: '50% 50%', ease: 'back.out(2)' },
      0.65,
    );
  }
  if (tapRing1) {
    tl.fromTo(
      tapRing1,
      { scale: 0.35, opacity: 0.9, transformOrigin: '50% 50%' },
      { scale: 1.55, opacity: 0, duration: 0.42, transformOrigin: '50% 50%', ease: 'power2.out' },
      0.58,
    );
  }
  addFlowArrowEntrance(tl, flowClip1, 58, stream1, 0.68, {
    wipeDuration: 0.28,
    streamDuration: 0.46,
    offset: 36,
  });

  // --- Stage 2: Screen 02 (ELEGIR · Mapa de profesionales) ---
  if (screen2) {
    tl.fromTo(
      screen2,
      { y: 8, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' },
      0.84,
    );
  }
  if (label2) {
    tl.fromTo(
      label2,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      0.9,
    );
  }
  if (mapHead) {
    tl.fromTo(
      mapHead,
      { opacity: 0 },
      { opacity: 1, duration: 0.2, ease: 'power2.out' },
      0.92,
    );
  }
  if (mapArea) {
    tl.fromTo(
      mapArea,
      { opacity: 0 },
      { opacity: 1, duration: 0.22, ease: 'power2.out' },
      0.96,
    );
  }
  if (mapUser) {
    tl.fromTo(
      mapUser,
      { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
      { scale: 1, opacity: 1, duration: 0.22, transformOrigin: '50% 50%', ease: 'back.out(2)' },
      1.04,
    );
  }
  if (mapPins.length) {
    tl.fromTo(
      mapPins,
      { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
      {
        scale: 1,
        opacity: 1,
        duration: 0.22,
        stagger: 0.06,
        ease: 'back.out(2)',
      },
      1.1,
    );
  }
  if (mapPinSelected) {
    tl.fromTo(
      mapPinSelected,
      { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
      { scale: 1, opacity: 1, duration: 0.24, transformOrigin: '50% 50%', ease: 'back.out(2.2)' },
      1.2,
    );
  }
  if (tapRingMap) {
    tl.fromTo(
      tapRingMap,
      { scale: 0.35, opacity: 0.9, transformOrigin: '50% 50%' },
      { scale: 1.6, opacity: 0, duration: 0.42, transformOrigin: '50% 50%', ease: 'power2.out' },
      1.32,
    );
  }
  if (mapCard) {
    tl.fromTo(
      mapCard,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      1.36,
    );
  }
  if (btnChat) {
    tl.to(
      btnChat,
      { scale: 0.94, duration: 0.09, transformOrigin: '50% 50%', ease: 'power2.in' },
      1.52,
    ).to(
      btnChat,
      { scale: 1, duration: 0.16, transformOrigin: '50% 50%', ease: 'back.out(2)' },
      1.61,
    );
  }
  addFlowArrowEntrance(tl, flowClip2, 42, stream2, 1.62, {
    wipeDuration: 0.34,
    streamDuration: 0.62,
    axis: 'y',
    offset: 72,
  });

  // --- Stage 3: Screen 03 (CONVERSAR) ---
  if (screen3) {
    tl.fromTo(
      screen3,
      { y: 8, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' },
      1.78,
    );
  }
  if (label3) {
    tl.fromTo(
      label3,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      1.84,
    );
  }
  if (chatHead) {
    tl.fromTo(
      chatHead,
      { opacity: 0 },
      { opacity: 1, duration: 0.2, ease: 'power2.out' },
      1.86,
    );
  }
  if (verifiedCheck) {
    const len = verifiedCheck.getTotalLength?.() || 12;
    tl.fromTo(
      verifiedCheck,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 0.24, ease: 'power2.out' },
      1.96,
    );
  }
  if (bubbleIn) {
    tl.fromTo(
      bubbleIn,
      { x: -7, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.22, ease: 'power2.out' },
      1.98,
    );
  }
  if (bubbleOut) {
    tl.fromTo(
      bubbleOut,
      { x: 7, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.22, ease: 'power2.out' },
      2.1,
    );
  }
  if (proposalCard) {
    tl.fromTo(
      proposalCard,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.26, ease: 'power2.out' },
      2.22,
    );
  }
  if (chatInput) {
    tl.fromTo(
      chatInput,
      { opacity: 0 },
      { opacity: 1, duration: 0.2, ease: 'power2.out' },
      2.26,
    );
  }

  // Tap Aceptar -> Arrow 03 -> 04
  if (btnOk) {
    tl.to(
      btnOk,
      { scale: 0.92, duration: 0.09, transformOrigin: '50% 50%', ease: 'power2.in' },
      2.5,
    ).to(
      btnOk,
      { scale: 1, duration: 0.18, transformOrigin: '50% 50%', ease: 'back.out(2)' },
      2.59,
    );
  }
  if (tapRing2) {
    tl.fromTo(
      tapRing2,
      { scale: 0.35, opacity: 0.9, transformOrigin: '50% 50%' },
      {
        scale: 1.5,
        opacity: 0,
        duration: 0.42,
        transformOrigin: '50% 50%',
        ease: 'power2.out',
      },
      2.52,
    );
  }
  addFlowArrowEntrance(tl, flowClip3, 58, stream3, 2.62, {
    wipeDuration: 0.28,
    streamDuration: 0.46,
    offset: 36,
  });

  // --- Stage 4: Screen 04 (AGENDAR) ---
  if (screen4) {
    tl.fromTo(
      screen4,
      { y: 8, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' },
      2.78,
    );
  }
  if (label4) {
    tl.fromTo(
      label4,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      2.84,
    );
  }
  if (confirmPill) {
    tl.fromTo(
      confirmPill,
      { scale: 1.2, opacity: 0, transformOrigin: '50% 50%' },
      { scale: 1, opacity: 1, duration: 0.26, transformOrigin: '50% 50%', ease: 'back.out(2.2)' },
      2.92,
    );
  }
  if (visitCard) {
    tl.fromTo(
      visitCard,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      2.98,
    );
  }
  if (codeBox) {
    tl.fromTo(
      codeBox,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.26, ease: 'power2.out' },
      3.06,
    );
  }
  if (codeVal) {
    addCodeDecode(tl, codeVal, finalCode, 3.12, 0.46);
  }
  if (reviewBar) {
    tl.fromTo(
      reviewBar,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      3.38,
    );
  }

  return { kill: reset };
}

/**
 * Chain-relay & directional arrow choreography for Slide 04 (`CircuitLanes.astro`):
 * Phase 1 (entrance): legend -> cards 01..05 sequentially drawing their divider & stamping
 * what stays registered, firing each outgoing arrow left-to-right -> closing footer.
 * Phase 2 (idle loop): continuous left-to-right relay sweep along each card's spine rail
 * that nudges & illuminates each connecting arrow in sequence.
 */
function animateCircuitLanes(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const legend = svg.querySelector<SVGGElement>('[data-cl="legend"]');
  const cards = Array.from(svg.querySelectorAll<SVGGElement>('[data-cl="card"]'));
  const arrows = Array.from(svg.querySelectorAll<SVGGElement>('[data-cl="arrow"]'));
  const arrowClips = Array.from(
    svg.querySelectorAll<SVGRectElement>('[data-cl="arrow-clip"]'),
  );
  const arrowActives = Array.from(
    svg.querySelectorAll<SVGPathElement>('[data-cl="arrow-active"]'),
  );
  const foot = svg.querySelector<SVGTextElement>('[data-cl="foot"]');

  const cardParts = cards.map((card) => ({
    card,
    box: card.querySelector<SVGRectElement>('[data-cl="box"]'),
    borderHi: card.querySelector<SVGRectElement>('[data-cl="border-hi"]'),
    sep: card.querySelector<SVGLineElement>('[data-cl="sep"]'),
    rail: card.querySelector<SVGLineElement>('[data-cl="rail"]'),
    badge: card.querySelector<SVGGElement>('[data-cl="badge"]'),
    record: card.querySelector<SVGGElement>('[data-cl="record"]'),
    stamp: card.querySelector<SVGTextElement>('[data-cl="stamp"]'),
  }));

  const overlays = new Set<Element>([
    ...arrowActives,
    ...cardParts
      .flatMap((p) => [p.rail, p.borderHi])
      .filter((el): el is NonNullable<typeof el> => el !== null),
  ]);

  const allAnimated: Element[] = [
    ...(legend ? [legend] : []),
    ...cards,
    ...arrows,
    ...arrowClips,
    ...arrowActives,
    ...(foot ? [foot] : []),
    ...cardParts.flatMap((p) =>
      [p.box, p.borderHi, p.sep, p.rail, p.badge, p.record, p.stamp].filter(
        (el): el is NonNullable<typeof el> => el !== null,
      ),
    ),
  ];

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    arrowActives.forEach((path) => resetFlowStream(path));
    cardParts.forEach(({ rail, borderHi }) => {
      if (rail) {
        gsap.set(rail, {
          opacity: 0,
          strokeDasharray: '64 260',
          strokeDashoffset: 64,
        });
      }
      if (borderHi) {
        gsap.set(borderHi, {
          opacity: 0,
          clearProps: 'strokeDasharray,strokeDashoffset,transform',
        });
      }
    });
  }

  function restoreClips() {
    arrowClips.forEach((clip) => clip.setAttribute('width', '28'));
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.2,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      cardParts.forEach(({ card, borderHi, rail, badge, stamp }, i) => {
        const slot = i * 0.92;
        const isLast = i === cardParts.length - 1;

        if (card) {
          tl.to(
            card,
            {
              scale: 1.008,
              duration: 0.28,
              transformOrigin: '50% 50%',
              ease: 'power1.out',
            },
            slot,
          ).to(
            card,
            {
              scale: 1,
              duration: 0.42,
              transformOrigin: '50% 50%',
              ease: 'power1.inOut',
            },
            slot + 0.28,
          );
        }

        if (borderHi) {
          const perim = borderHi.getTotalLength?.() || 812;
          const fadeAt = isLast ? slot + 0.88 : slot + 0.68;
          tl.fromTo(
            borderHi,
            { strokeDasharray: perim, strokeDashoffset: perim, opacity: 0 },
            {
              strokeDashoffset: 0,
              opacity: 0.78,
              duration: 0.46,
              ease: 'power1.out',
            },
            slot,
          ).to(
            borderHi,
            { opacity: 0, duration: 0.38, ease: 'power1.inOut' },
            fadeAt,
          );
        }

        if (rail) {
          tl.fromTo(
            rail,
            { strokeDasharray: '64 260', strokeDashoffset: 64, opacity: 0 },
            { opacity: 0.8, duration: 0.14, ease: 'none' },
            slot,
          )
            .to(
              rail,
              { strokeDashoffset: -202, duration: 0.78, ease: 'power1.inOut' },
              slot,
            )
            .to(rail, { opacity: 0, duration: 0.2, ease: 'power1.in' }, slot + 0.62);
        }

        if (badge) {
          tl.to(
            badge,
            {
              scale: 1.05,
              duration: 0.22,
              transformOrigin: '50% 50%',
              ease: 'power1.out',
            },
            slot + 0.08,
          ).to(
            badge,
            {
              scale: 1,
              duration: 0.34,
              transformOrigin: '50% 50%',
              ease: 'power1.inOut',
            },
            slot + 0.3,
          );
        }

        if (stamp) {
          tl.to(
            stamp,
            {
              scale: 1.02,
              duration: 0.22,
              transformOrigin: '0% 50%',
              ease: 'power1.out',
            },
            slot + 0.14,
          ).to(
            stamp,
            {
              scale: 1,
              duration: 0.34,
              transformOrigin: '0% 50%',
              ease: 'power1.inOut',
            },
            slot + 0.36,
          );
        }

        if (i < arrows.length) {
          addFlowArrowPulse(tl, arrowActives[i] ?? null, slot + 0.56, 0.72);
        }
      });
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.6);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.8);
    },
  });
  introTl = tl;

  if (legend) {
    tl.fromTo(
      legend,
      { y: -4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      0,
    );
  }

  cardParts.forEach(({ card, borderHi, sep, record, stamp }, i) => {
    const t = 0.1 + i * 0.44;

    tl.fromTo(
      card,
      { x: -10, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.38, ease: 'power3.out' },
      t,
    );

    if (borderHi) {
      const perim = borderHi.getTotalLength?.() || 812;
      tl.fromTo(
        borderHi,
        { strokeDasharray: perim, strokeDashoffset: perim, opacity: 0 },
        { strokeDashoffset: 0, opacity: 0.8, duration: 0.38, ease: 'power1.out' },
        t + 0.02,
      ).to(borderHi, { opacity: 0, duration: 0.28, ease: 'power1.inOut' }, t + 0.4);
    }

    if (sep) {
      tl.fromTo(
        sep,
        { strokeDasharray: 202, strokeDashoffset: 202 },
        { strokeDashoffset: 0, duration: 0.34, ease: 'power2.out' },
        t + 0.1,
      );
    }

    if (record) {
      tl.fromTo(
        record,
        { y: -5, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
        t + 0.16,
      );
    }

    if (stamp) {
      tl.fromTo(
        stamp,
        { scale: 1.04, transformOrigin: '0% 50%' },
        { scale: 1, duration: 0.28, transformOrigin: '0% 50%', ease: 'power2.out' },
        t + 0.18,
      );
    }

    if (i < arrows.length) {
      addFlowArrowEntrance(
        tl,
        arrowClips[i] ?? null,
        28,
        arrowActives[i] ?? null,
        t + 0.28,
        { wipeDuration: 0.3, streamDuration: 0.55 },
      );
    }
  });

  if (foot) {
    tl.fromTo(
      foot,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' },
      2.35,
    );
  }

  return { kill: reset };
}

/**
 * Conversational messaging & marching-dash flow choreography for Slide 05 (`ChatFlow.astro`):
 * Phase 1 (entrance): Ficha profile + Chatear sheen -> arrow `chatear` -> Chat bubbles pop in +
 * proposal unfolds -> arrow `acepta` -> Visita confirmed + blueprint curtain reveal of `A7K 92P`.
 * Phase 2 (idle loop): gentle, slow conversational heartbeat without hiding any content.
 */
function animateChatFlow(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const screen1 = q<SVGGElement>('[data-cf="screen-1"]');
  const screen2 = q<SVGGElement>('[data-cf="screen-2"]');
  const screen3 = q<SVGGElement>('[data-cf="screen-3"]');
  const label1 = q<SVGTextElement>('[data-cf="label-1"]');
  const label2 = q<SVGTextElement>('[data-cf="label-2"]');
  const label3 = q<SVGTextElement>('[data-cf="label-3"]');

  const profileHead = q<SVGGElement>('[data-cf="profile-head"]');
  const zoneCard = q<SVGGElement>('[data-cf="zone-card"]');
  const chips = q<SVGGElement>('[data-cf="chips"]');
  const cta = q<SVGGElement>('[data-cf="cta"]');
  const ctaSheen = q<SVGRectElement>('[data-cf="cta-sheen"]');

  const flowClip1 = q<SVGRectElement>('[data-cf="flow-clip-1"]');
  const stream1 = q<SVGPathElement>('[data-cf="stream-1"]');
  const flowlabel1 = q<SVGTextElement>('[data-cf="flowlabel-1"]');

  const chatHead = q<SVGGElement>('[data-cf="chat-head"]');
  const bubbleIn = q<SVGGElement>('[data-cf="bubble-in"]');
  const bubbleOut = q<SVGGElement>('[data-cf="bubble-out"]');
  const proposal = q<SVGGElement>('[data-cf="proposal"]');
  const btnOk = q<SVGGElement>('[data-cf="btn-ok"]');
  const composerLocked = q<SVGGElement>('[data-cf="composer-locked"]');
  const lockedTxt = q<SVGTextElement>('[data-cf="locked-txt"]');

  const flowClip2 = q<SVGRectElement>('[data-cf="flow-clip-2"]');
  const stream2 = q<SVGPathElement>('[data-cf="stream-2"]');
  const flowlabel2 = q<SVGTextElement>('[data-cf="flowlabel-2"]');

  const confirmPill = q<SVGGElement>('[data-cf="confirm-pill"]');
  const summaryCard = q<SVGGElement>('[data-cf="summary-card"]');
  const codeBox = q<SVGGElement>('[data-cf="code-box"]');
  const codeClip = q<SVGRectElement>('[data-cf="code-clip"]');
  const codeHi = q<SVGRectElement>('[data-cf="code-hi"]');
  const reviewBar = q<SVGGElement>('[data-cf="review-bar"]');

  const overlays = new Set<Element>(
    [ctaSheen, stream1, stream2, codeHi].filter(
      (el): el is NonNullable<typeof el> => el !== null,
    ),
  );

  const allAnimated = [
    screen1,
    screen2,
    screen3,
    label1,
    label2,
    label3,
    profileHead,
    zoneCard,
    chips,
    cta,
    ctaSheen,
    flowClip1,
    stream1,
    flowlabel1,
    chatHead,
    bubbleIn,
    bubbleOut,
    proposal,
    btnOk,
    composerLocked,
    lockedTxt,
    flowClip2,
    stream2,
    flowlabel2,
    confirmPill,
    summaryCard,
    codeBox,
    codeClip,
    codeHi,
    reviewBar,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (ctaSheen) gsap.set(ctaSheen, { opacity: 0, x: 0 });
    resetFlowStream(stream1);
    resetFlowStream(stream2);
    if (codeHi) gsap.set(codeHi, { opacity: 0 });
  }

  function restoreClips() {
    if (flowClip1) flowClip1.setAttribute('width', '70');
    if (flowClip2) flowClip2.setAttribute('width', '70');
    if (codeClip) codeClip.setAttribute('width', '122');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.5,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      // 1. Subtle sheen across `Chatear`
      if (ctaSheen) {
        tl.fromTo(
          ctaSheen,
          { x: 0, opacity: 0 },
          { x: 92, opacity: 0.16, duration: 0.35, ease: 'power1.in' },
          0,
        ).to(
          ctaSheen,
          { x: 185, opacity: 0, duration: 0.35, ease: 'power1.out' },
          0.35,
        );
      }

      // 2. Flowing dashes along `chatear` arrow
      addFlowArrowPulse(tl, stream1, 0.45, 0.95);
      if (flowlabel1) {
        tl.to(flowlabel1, { y: -1.5, duration: 0.28, ease: 'power1.out' }, 0.55).to(
          flowlabel1,
          { y: 0, duration: 0.35, ease: 'power1.inOut' },
          0.83,
        );
      }

      // 3. Soft conversational cadence in Screen 02
      if (bubbleIn) {
        tl.to(bubbleIn, { y: -1.5, duration: 0.2, ease: 'power1.out' }, 1.4).to(
          bubbleIn,
          { y: 0, duration: 0.22, ease: 'power1.inOut' },
          1.6,
        );
      }
      if (bubbleOut) {
        tl.to(bubbleOut, { y: -1.5, duration: 0.2, ease: 'power1.out' }, 1.75).to(
          bubbleOut,
          { y: 0, duration: 0.22, ease: 'power1.inOut' },
          1.95,
        );
      }
      if (lockedTxt) {
        tl.to(lockedTxt, { opacity: 0.38, duration: 0.48, ease: 'power1.inOut' }, 2.0).to(
          lockedTxt,
          { opacity: 1, duration: 0.48, ease: 'power1.inOut' },
          2.48,
        );
      }

      // 4. `Aceptar` emphasis -> green flowing dashes along `acepta` arrow
      if (btnOk) {
        tl.to(
          btnOk,
          { scale: 1.04, duration: 0.2, svgOrigin: '298.5 151', ease: 'power1.out' },
          2.7,
        ).to(
          btnOk,
          { scale: 1, duration: 0.26, svgOrigin: '298.5 151', ease: 'power1.inOut' },
          2.9,
        );
      }
      addFlowArrowPulse(tl, stream2, 2.95, 0.95);
      if (flowlabel2) {
        tl.to(flowlabel2, { y: -1.5, duration: 0.28, ease: 'power1.out' }, 3.05).to(
          flowlabel2,
          { y: 0, duration: 0.35, ease: 'power1.inOut' },
          3.33,
        );
      }

      // 5. Calm confirmation & code glow in Screen 03
      if (confirmPill) {
        tl.to(
          confirmPill,
          { scale: 1.04, duration: 0.22, svgOrigin: '594 41', ease: 'power1.out' },
          3.9,
        ).to(
          confirmPill,
          { scale: 1, duration: 0.26, svgOrigin: '594 41', ease: 'power1.inOut' },
          4.12,
        );
      }
      if (codeHi) {
        tl.fromTo(
          codeHi,
          { opacity: 0 },
          { opacity: 0.72, duration: 0.42, ease: 'power1.out' },
          3.95,
        ).to(codeHi, { opacity: 0, duration: 0.48, ease: 'power1.inOut' }, 4.37);
      }
      if (reviewBar) {
        tl.to(reviewBar, { y: -1, duration: 0.22, ease: 'power1.out' }, 4.1).to(
          reviewBar,
          { y: 0, duration: 0.24, ease: 'power1.inOut' },
          4.32,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.6);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.18 : 0.26);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.8);
    },
  });
  introTl = tl;

  // --- Stage 1: 01 · FICHA ---
  if (screen1) {
    tl.fromTo(
      screen1,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, ease: 'power2.out' },
      0,
    );
  }
  if (label1) {
    tl.fromTo(
      label1,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      0.08,
    );
  }
  const fichaParts = [profileHead, zoneCard, chips, cta].filter(
    (el): el is SVGGElement => el !== null,
  );
  if (fichaParts.length) {
    tl.fromTo(
      fichaParts,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, stagger: 0.07, ease: 'power2.out' },
      0.12,
    );
  }
  if (ctaSheen) {
    tl.fromTo(
      ctaSheen,
      { x: 0, opacity: 0 },
      { x: 92, opacity: 0.18, duration: 0.28, ease: 'power1.in' },
      0.56,
    ).to(
      ctaSheen,
      { x: 185, opacity: 0, duration: 0.28, ease: 'power1.out' },
      0.84,
    );
  }

  // --- Arrow `chatear` ---
  addFlowArrowEntrance(tl, flowClip1, 70, stream1, 0.78, {
    wipeDuration: 0.42,
    streamDuration: 0.55,
  });
  if (flowlabel1) {
    tl.fromTo(
      flowlabel1,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      0.86,
    );
  }

  // --- Stage 2: 02 · CHAT ---
  if (screen2) {
    tl.fromTo(
      screen2,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, ease: 'power2.out' },
      1.08,
    );
  }
  if (label2) {
    tl.fromTo(
      label2,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      1.14,
    );
  }
  if (chatHead) {
    tl.fromTo(
      chatHead,
      { opacity: 0 },
      { opacity: 1, duration: 0.24, ease: 'power2.out' },
      1.16,
    );
  }
  if (bubbleIn) {
    tl.fromTo(
      bubbleIn,
      { scale: 0.94, y: 4, opacity: 0, transformOrigin: '0% 100%' },
      { scale: 1, y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      1.24,
    );
  }
  if (bubbleOut) {
    tl.fromTo(
      bubbleOut,
      { scale: 0.94, y: 4, opacity: 0, transformOrigin: '100% 100%' },
      { scale: 1, y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      1.54,
    );
  }
  if (proposal) {
    tl.fromTo(
      proposal,
      { y: -4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out' },
      1.84,
    );
  }
  if (composerLocked) {
    tl.fromTo(
      composerLocked,
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: 'power2.out' },
      1.98,
    );
  }

  // --- Arrow `acepta` ---
  if (btnOk) {
    tl.to(
      btnOk,
      { scale: 1.05, duration: 0.16, svgOrigin: '298.5 151', ease: 'power1.out' },
      2.22,
    ).to(
      btnOk,
      { scale: 1, duration: 0.22, svgOrigin: '298.5 151', ease: 'power1.inOut' },
      2.38,
    );
  }
  addFlowArrowEntrance(tl, flowClip2, 70, stream2, 2.26, {
    wipeDuration: 0.42,
    streamDuration: 0.55,
  });
  if (flowlabel2) {
    tl.fromTo(
      flowlabel2,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      2.34,
    );
  }

  // --- Stage 3: 03 · VISITA ---
  if (screen3) {
    tl.fromTo(
      screen3,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, ease: 'power2.out' },
      2.54,
    );
  }
  if (label3) {
    tl.fromTo(
      label3,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      2.6,
    );
  }
  if (confirmPill) {
    tl.fromTo(
      confirmPill,
      { scale: 1.08, opacity: 0, svgOrigin: '594 41' },
      { scale: 1, opacity: 1, duration: 0.3, svgOrigin: '594 41', ease: 'power2.out' },
      2.68,
    );
  }
  if (summaryCard) {
    tl.fromTo(
      summaryCard,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      2.74,
    );
  }
  if (codeBox) {
    tl.fromTo(
      codeBox,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      2.8,
    );
  }
  if (codeClip) {
    tl.fromTo(
      codeClip,
      { attr: { width: 0 } },
      { attr: { width: 122 }, duration: 0.44, ease: 'power2.out' },
      2.88,
    );
  }
  if (reviewBar) {
    tl.fromTo(
      reviewBar,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      3.12,
    );
  }

  return { kill: reset };
}

/**
 * Finite State Machine spotlight & dual-path simulation for Slide 06 (`VisitaStates.astro`):
 * Phase 1 (entrance): happy path left-to-right (PENDIENTE -> CONFIRMADA -> REALIZADA),
 * then branching exit paths downward (RECHAZADA, CANCELADA, NO REALIZADA), then legend + 409 badge.
 * Phase 2 (idle loop): alternates smoothly between Path A (happy path) and Path B (24h cron expiry),
 * dimming inactive states gently and lighting status LEDs + standard marching-dash transition arrows.
 */
function animateVisitaStates(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const statePendiente = q<SVGGElement>('[data-vs="state-pendiente"]');
  const stateConfirmada = q<SVGGElement>('[data-vs="state-confirmada"]');
  const stateRealizada = q<SVGGElement>('[data-vs="state-realizada"]');
  const stateRechazada = q<SVGGElement>('[data-vs="state-rechazada"]');
  const stateCancelada = q<SVGGElement>('[data-vs="state-cancelada"]');
  const stateNoRealizada = q<SVGGElement>('[data-vs="state-no-realizada"]');

  const ledPendiente = q<SVGCircleElement>('[data-vs="led-pendiente"]');
  const ledConfirmada = q<SVGCircleElement>('[data-vs="led-confirmada"]');
  const ledRealizada = q<SVGCircleElement>('[data-vs="led-realizada"]');
  const ledRechazada = q<SVGCircleElement>('[data-vs="led-rechazada"]');
  const ledCancelada = q<SVGCircleElement>('[data-vs="led-cancelada"]');
  const ledNoRealizada = q<SVGCircleElement>('[data-vs="led-no-realizada"]');

  const clipAcepta = q<SVGRectElement>('[data-vs="clip-acepta"]');
  const clipVerifica = q<SVGRectElement>('[data-vs="clip-verifica"]');
  const clipRechaza = q<SVGRectElement>('[data-vs="clip-rechaza"]');
  const clipRetira = q<SVGRectElement>('[data-vs="clip-retira"]');
  const clipCancela = q<SVGRectElement>('[data-vs="clip-cancela"]');
  const clipVence = q<SVGRectElement>('[data-vs="clip-vence"]');

  const streamAcepta = q<SVGPathElement>('[data-vs="stream-acepta"]');
  const streamVerifica = q<SVGPathElement>('[data-vs="stream-verifica"]');
  const streamRechaza = q<SVGPathElement>('[data-vs="stream-rechaza"]');
  const streamRetira = q<SVGPathElement>('[data-vs="stream-retira"]');
  const streamCancela = q<SVGPathElement>('[data-vs="stream-cancela"]');
  const streamVence = q<SVGPathElement>('[data-vs="stream-vence"]');

  const lblAcepta = q<SVGTextElement>('[data-vs="lbl-acepta"]');
  const lblVerifica = q<SVGTextElement>('[data-vs="lbl-verifica"]');
  const lblRechaza = q<SVGTextElement>('[data-vs="lbl-rechaza"]');
  const lblRetira = q<SVGGElement>('[data-vs="lbl-retira"]');
  const lblCancela = q<SVGTextElement>('[data-vs="lbl-cancela"]');
  const lblVence = q<SVGGElement>('[data-vs="lbl-vence"]');

  const div = q<SVGLineElement>('[data-vs="div"]');
  const legend = q<SVGGElement>('[data-vs="legend"]');
  const badge409 = q<SVGGElement>('[data-vs="badge-409"]');

  const allStates = [
    statePendiente,
    stateConfirmada,
    stateRealizada,
    stateRechazada,
    stateCancelada,
    stateNoRealizada,
  ].filter((el): el is SVGGElement => el !== null);

  const allStreams = [
    streamAcepta,
    streamVerifica,
    streamRechaza,
    streamRetira,
    streamCancela,
    streamVence,
  ].filter((el): el is SVGPathElement => el !== null);

  const allLeds = [
    ledPendiente,
    ledConfirmada,
    ledRealizada,
    ledRechazada,
    ledCancelada,
    ledNoRealizada,
  ].filter((el): el is SVGCircleElement => el !== null);

  const overlays = new Set<Element>([...allStreams, ...allLeds]);

  const allAnimated: Element[] = [
    ...allStates,
    ...allLeds,
    ...allStreams,
    clipAcepta,
    clipVerifica,
    clipRechaza,
    clipRetira,
    clipCancela,
    clipVence,
    lblAcepta,
    lblVerifica,
    lblRechaza,
    lblRetira,
    lblCancela,
    lblVence,
    div,
    legend,
    badge409,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    allStreams.forEach((s) => resetFlowStream(s));
    allLeds.forEach((led) => gsap.set(led, { opacity: 0, scale: 1 }));
    if (allStates.length) gsap.set(allStates, { opacity: 1 });
  }

  function restoreClips() {
    if (clipAcepta) clipAcepta.setAttribute('width', '82');
    if (clipVerifica) clipVerifica.setAttribute('width', '82');
    if (clipRechaza) clipRechaza.setAttribute('height', '110');
    if (clipCancela) clipCancela.setAttribute('height', '110');
    if (clipRetira) clipRetira.setAttribute('height', '114');
    if (clipVence) clipVence.setAttribute('height', '114');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  interface StateHop {
    from: SVGGElement | null;
    fromLed: SVGCircleElement | null;
    stream: SVGPathElement | null;
    streamDur: number;
    to: SVGGElement | null;
    toLed: SVGCircleElement | null;
  }

  function addPathRun(
    tl: gsap.core.Timeline,
    startAt: number,
    hops: StateHop[],
    runOpts?: { pulse409?: boolean },
  ): number {
    if (!hops.length) return startAt;

    const firstState = hops[0].from;
    const firstLed = hops[0].fromLed;
    const others = allStates.filter((s) => s !== firstState);

    if (others.length) {
      tl.to(others, { opacity: 0.6, duration: 0.4, ease: 'power1.inOut' }, startAt);
    }
    if (firstLed) {
      tl.to(firstLed, { opacity: 1, duration: 0.25, ease: 'power1.out' }, startAt + 0.1);
    }

    let cursor = startAt + 0.55;
    hops.forEach((hop) => {
      addFlowArrowPulse(tl, hop.stream, cursor, hop.streamDur);

      const arriveAt = cursor + Math.max(0.3, hop.streamDur - 0.25);
      if (hop.from) {
        tl.to(hop.from, { opacity: 0.72, duration: 0.35, ease: 'power1.inOut' }, arriveAt);
      }
      if (hop.fromLed) {
        tl.to(hop.fromLed, { opacity: 0, duration: 0.2, ease: 'power1.in' }, arriveAt);
      }
      if (hop.to) {
        tl.to(hop.to, { opacity: 1, duration: 0.35, ease: 'power1.out' }, arriveAt);
      }
      if (hop.toLed) {
        tl.to(hop.toLed, { opacity: 1, duration: 0.25, ease: 'power1.out' }, arriveAt + 0.1);
      }

      cursor = arriveAt + 0.6;
    });

    if (runOpts?.pulse409 && badge409) {
      const p409At = cursor - 0.45;
      tl.to(
        badge409,
        { scale: 1.04, duration: 0.22, svgOrigin: '636 309', ease: 'power1.out' },
        p409At,
      ).to(
        badge409,
        { scale: 1, duration: 0.28, svgOrigin: '636 309', ease: 'power1.inOut' },
        p409At + 0.22,
      );
    }

    const lastLed = hops[hops.length - 1].toLed;
    const recoverAt = cursor + 0.3;
    if (allStates.length) {
      tl.to(allStates, { opacity: 1, duration: 0.5, ease: 'power1.inOut' }, recoverAt);
    }
    if (lastLed) {
      tl.to(lastLed, { opacity: 0, duration: 0.3, ease: 'power1.in' }, recoverAt);
    }

    return recoverAt + 0.5;
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 3.5,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      const gap = 2.2;
      let t = 0;

      // 1. Camino feliz: PENDIENTE -> CONFIRMADA -> REALIZADA
      t = addPathRun(tl, t, [
        {
          from: statePendiente,
          fromLed: ledPendiente,
          stream: streamAcepta,
          streamDur: 0.85,
          to: stateConfirmada,
          toLed: ledConfirmada,
        },
        {
          from: stateConfirmada,
          fromLed: ledConfirmada,
          stream: streamVerifica,
          streamDur: 0.85,
          to: stateRealizada,
          toLed: ledRealizada,
        },
      ]);

      // 2. Rechazo del cliente: PENDIENTE -> RECHAZADA
      t = addPathRun(tl, t + gap, [
        {
          from: statePendiente,
          fromLed: ledPendiente,
          stream: streamRechaza,
          streamDur: 0.9,
          to: stateRechazada,
          toLed: ledRechazada,
        },
      ]);

      // 3. Profesional retira propuesta: PENDIENTE -> CANCELADA
      t = addPathRun(tl, t + gap, [
        {
          from: statePendiente,
          fromLed: ledPendiente,
          stream: streamRetira,
          streamDur: 1.0,
          to: stateCancelada,
          toLed: ledCancelada,
        },
      ]);

      // 4. Cancelación de visita confirmada: PENDIENTE -> CONFIRMADA -> CANCELADA
      t = addPathRun(
        tl,
        t + gap,
        [
          {
            from: statePendiente,
            fromLed: ledPendiente,
            stream: streamAcepta,
            streamDur: 0.85,
            to: stateConfirmada,
            toLed: ledConfirmada,
          },
          {
            from: stateConfirmada,
            fromLed: ledConfirmada,
            stream: streamCancela,
            streamDur: 0.9,
            to: stateCancelada,
            toLed: ledCancelada,
          },
        ],
        { pulse409: true },
      );

      // 5. Vencimiento por cron (24 h): PENDIENTE -> CONFIRMADA -> NO REALIZADA
      addPathRun(
        tl,
        t + gap,
        [
          {
            from: statePendiente,
            fromLed: ledPendiente,
            stream: streamAcepta,
            streamDur: 0.85,
            to: stateConfirmada,
            toLed: ledConfirmada,
          },
          {
            from: stateConfirmada,
            fromLed: ledConfirmada,
            stream: streamVence,
            streamDur: 1.05,
            to: stateNoRealizada,
            toLed: ledNoRealizada,
          },
        ],
        { pulse409: true },
      );
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.8);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(3.0);
    },
  });
  introTl = tl;

  // --- Top row: happy path ---
  if (statePendiente) {
    tl.fromTo(
      statePendiente,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out' },
      0,
    );
  }
  addFlowArrowEntrance(tl, clipAcepta, 82, streamAcepta, 0.28, {
    wipeDuration: 0.34,
    streamDuration: 0.52,
  });
  if (lblAcepta) {
    tl.fromTo(
      lblAcepta,
      { opacity: 0 },
      { opacity: 1, duration: 0.26, ease: 'power2.out' },
      0.34,
    );
  }

  if (stateConfirmada) {
    tl.fromTo(
      stateConfirmada,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out' },
      0.56,
    );
  }
  addFlowArrowEntrance(tl, clipVerifica, 82, streamVerifica, 0.84, {
    wipeDuration: 0.34,
    streamDuration: 0.52,
  });
  if (lblVerifica) {
    tl.fromTo(
      lblVerifica,
      { opacity: 0 },
      { opacity: 1, duration: 0.26, ease: 'power2.out' },
      0.9,
    );
  }

  if (stateRealizada) {
    tl.fromTo(
      stateRealizada,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out' },
      1.12,
    );
  }

  // --- Exit branches downward ---
  addFlowArrowEntrance(tl, clipRechaza, 110, streamRechaza, 1.4, {
    axis: 'y',
    wipeDuration: 0.36,
    streamDuration: 0.55,
  });
  if (lblRechaza) {
    tl.fromTo(
      lblRechaza,
      { opacity: 0 },
      { opacity: 1, duration: 0.24, ease: 'power2.out' },
      1.48,
    );
  }
  if (stateRechazada) {
    tl.fromTo(
      stateRechazada,
      { y: -5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      1.64,
    );
  }

  addFlowArrowEntrance(tl, clipRetira, 114, streamRetira, 1.54, {
    axis: 'y',
    wipeDuration: 0.4,
    streamDuration: 0.58,
  });
  if (lblRetira) {
    tl.fromTo(
      lblRetira,
      { opacity: 0 },
      { opacity: 1, duration: 0.24, ease: 'power2.out' },
      1.64,
    );
  }

  addFlowArrowEntrance(tl, clipCancela, 110, streamCancela, 1.66, {
    axis: 'y',
    wipeDuration: 0.36,
    streamDuration: 0.55,
  });
  if (lblCancela) {
    tl.fromTo(
      lblCancela,
      { opacity: 0 },
      { opacity: 1, duration: 0.24, ease: 'power2.out' },
      1.74,
    );
  }
  if (stateCancelada) {
    tl.fromTo(
      stateCancelada,
      { y: -5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      1.84,
    );
  }

  addFlowArrowEntrance(tl, clipVence, 114, streamVence, 1.82, {
    axis: 'y',
    wipeDuration: 0.42,
    streamDuration: 0.62,
  });
  if (lblVence) {
    tl.fromTo(
      lblVence,
      { opacity: 0 },
      { opacity: 1, duration: 0.24, ease: 'power2.out' },
      1.92,
    );
  }
  if (stateNoRealizada) {
    tl.fromTo(
      stateNoRealizada,
      { y: -5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      2.06,
    );
  }

  // --- Legend & 409 badge ---
  if (div) {
    tl.fromTo(div, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: 'power2.out' }, 2.32);
  }
  if (legend) {
    tl.fromTo(
      legend,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      2.34,
    );
  }
  if (badge409) {
    tl.fromTo(
      badge409,
      { scale: 1.05, opacity: 0, svgOrigin: '636 309' },
      { scale: 1, opacity: 1, duration: 0.3, svgOrigin: '636 309', ease: 'power2.out' },
      2.46,
    );
  }

  return { kill: reset };
}

/**
 * Data-journalism commission-bite growth + live counter + savings caliper for Slide 09 (`TiendasChart.astro`):
 * Phase 1 (entrance): grid wipes top-to-bottom -> rows enter with 100% track -> commission bars
 * grow left-to-right while numeric counters step from $100 down to $70 / $85 / ~$95 netos -> summary pill.
 * Phase 2 (idle loop): paused savings caliper draws up from Mercado Pago's ~5% edge, highlighting
 * the +10% and +25% retained margin bands against Google Play and Apple App Store, then fades cleanly.
 */
function animateTiendasChart(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

  const gridClip = q<SVGRectElement>('[data-tc="grid-clip"]');
  const gridLabels = q<SVGGElement>('[data-tc="grid-labels"]');
  const rows = qa<SVGGElement>('[data-tc="row"]');
  const caliper = q<SVGLineElement>('[data-tc="caliper"]');
  const saveGoogle = q<SVGGElement>('[data-tc="save-google"]');
  const saveApple = q<SVGGElement>('[data-tc="save-apple"]');
  const pill = q<SVGGElement>('[data-tc="pill"]');

  const rowParts = rows.map((row) => {
    const bar = row.querySelector<SVGRectElement>('[data-tc="bar"]');
    const netEl = row.querySelector<SVGTextElement>('[data-tc="net"]');
    const valEl = row.querySelector<SVGTextElement>('[data-tc="val"]');
    const targetW = Number(bar?.getAttribute('data-width') ?? bar?.getAttribute('width') ?? 0);
    const targetPct = Number(valEl?.getAttribute('data-target') ?? 0);
    const prefix = valEl?.getAttribute('data-prefix') ?? '';
    const netFinal = netEl?.getAttribute('data-final') ?? netEl?.textContent ?? '';
    const valFinal = valEl?.getAttribute('data-final') ?? valEl?.textContent ?? '';
    return { row, bar, targetW, netEl, netFinal, valEl, valFinal, targetPct, prefix };
  });

  const overlays = new Set<Element>(
    [caliper, saveGoogle, saveApple].filter(
      (el): el is NonNullable<typeof el> => el !== null,
    ),
  );

  const allAnimated: Element[] = [
    ...(gridClip ? [gridClip] : []),
    ...(gridLabels ? [gridLabels] : []),
    ...rows,
    ...rowParts.flatMap((p) =>
      [p.bar, p.netEl, p.valEl].filter((el): el is NonNullable<typeof el> => el !== null),
    ),
    ...(caliper ? [caliper] : []),
    ...(saveGoogle ? [saveGoogle] : []),
    ...(saveApple ? [saveApple] : []),
    ...(pill ? [pill] : []),
  ];

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (caliper) {
      gsap.set(caliper, {
        opacity: 0,
        strokeDasharray: 118,
        strokeDashoffset: 118,
      });
    }
    if (saveGoogle) gsap.set(saveGoogle, { opacity: 0 });
    if (saveApple) gsap.set(saveApple, { opacity: 0 });
  }

  function restoreDataAndClips() {
    if (gridClip) gridClip.setAttribute('height', '130');
    rowParts.forEach(({ bar, targetW, netEl, netFinal, valEl, valFinal }) => {
      if (bar) bar.setAttribute('width', String(targetW));
      if (netEl) netEl.textContent = netFinal;
      if (valEl) valEl.textContent = valFinal;
    });
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreDataAndClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreDataAndClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 5.0,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      if (caliper) {
        tl.fromTo(
          caliper,
          { strokeDasharray: 118, strokeDashoffset: 118, opacity: 0 },
          {
            strokeDashoffset: 0,
            opacity: 0.85,
            duration: 0.65,
            ease: 'power1.inOut',
          },
          0,
        );
      }

      if (saveGoogle) {
        tl.fromTo(
          saveGoogle,
          { opacity: 0 },
          { opacity: 1, duration: 0.45, ease: 'power1.out' },
          0.45,
        );
      }

      if (saveApple) {
        tl.fromTo(
          saveApple,
          { opacity: 0 },
          { opacity: 1, duration: 0.45, ease: 'power1.out' },
          0.7,
        );
      }

      if (pill) {
        tl.to(
          pill,
          { scale: 1.012, duration: 0.3, svgOrigin: '300 165', ease: 'power1.out' },
          0.95,
        ).to(
          pill,
          { scale: 1, duration: 0.38, svgOrigin: '300 165', ease: 'power1.inOut' },
          1.25,
        );
      }

      const fadeOutTargets = [caliper, saveGoogle, saveApple].filter(
        (el): el is NonNullable<typeof el> => el !== null,
      );
      if (fadeOutTargets.length) {
        tl.to(
          fadeOutTargets,
          { opacity: 0, duration: 0.6, ease: 'power1.inOut' },
          2.55,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(2.0);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.8);
    },
  });
  introTl = tl;

  if (gridClip) {
    tl.fromTo(
      gridClip,
      { attr: { height: 0 } },
      { attr: { height: 130 }, duration: 0.45, ease: 'power2.out' },
      0,
    );
  }
  if (gridLabels) {
    tl.fromTo(
      gridLabels,
      { opacity: 0 },
      { opacity: 1, duration: 0.35, ease: 'power2.out' },
      0.04,
    );
  }

  rowParts.forEach(({ row, bar, targetW, netEl, netFinal, valEl, valFinal, targetPct, prefix }, i) => {
    const rowAt = 0.16 + i * 0.16;
    const barAt = 0.42 + i * 0.28;

    tl.fromTo(
      row,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      rowAt,
    );

    if (bar) {
      tl.fromTo(
        bar,
        { attr: { width: 0 } },
        { attr: { width: targetW }, duration: 0.62, ease: 'power2.out' },
        barAt,
      );
    }

    if (valEl || netEl) {
      const counter = { pct: 0 };
      tl.to(
        counter,
        {
          pct: targetPct,
          duration: 0.62,
          ease: 'power2.out',
          onUpdate: () => {
            const v = Math.round(counter.pct);
            const net = 100 - v;
            if (valEl) valEl.textContent = `${prefix}${v} % · ${prefix}$${net} netos`;
            if (netEl) netEl.textContent = `${prefix}${net} % neto`;
          },
          onComplete: () => {
            if (valEl) valEl.textContent = valFinal;
            if (netEl) netEl.textContent = netFinal;
          },
        },
        barAt,
      );
    }
  });

  if (pill) {
    tl.fromTo(
      pill,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.38, ease: 'power2.out' },
      1.62,
    );
  }

  return { kill: reset };
}

/**
 * Chronological 7-step UML sequence choreography for Slide 10 (`CobroSequence.astro`):
 * Phase 1 (entrance): 5 actors -> lifelines drop top-to-bottom -> Steps 1..7 appear in strict
 * chronological order (L->R and R->L) using the standard marching-dash arrow animation -> footnotes.
 * Phase 2 (idle loop): walks Steps 1..7 in cycle, lighting sender/receiver actor bars + lifeline
 * contact dots + directional marching dashes, subtly anchoring the two footnotes on Steps 6 and 7.
 */
function animateCobroSequence(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

  const lifeClip = q<SVGRectElement>('[data-cs="life-clip"]');
  const actors = Array.from({ length: 5 }, (_, i) => q<SVGGElement>(`[data-cs="actor-${i}"]`));
  const actorHis = actors.map((a) => a?.querySelector<SVGRectElement>('[data-cs="actor-hi"]') ?? null);
  const stepEls = qa<SVGGElement>('[data-cs="step"]');

  const toneColor: Record<string, string> = {
    base: 'var(--rule)',
    pay: 'var(--cyan)',
    mark: 'var(--mark)',
    push: 'var(--ok)',
  };

  const steps = stepEls.map((el) => {
    const stepNum = el.getAttribute('data-step') ?? '';
    const clip = q<SVGRectElement>(`[data-cs="clip-${stepNum}"]`);
    const fullX = Number(clip?.getAttribute('x') ?? 0);
    const fullWidth = Number(clip?.getAttribute('width') ?? 0);
    return {
      el,
      stepNum: Number(stepNum),
      fromIdx: Number(el.getAttribute('data-from') ?? 0),
      toIdx: Number(el.getAttribute('data-to') ?? 0),
      dir: (el.getAttribute('data-dir') === 'rtl' ? 'rtl' : 'ltr') as 'ltr' | 'rtl',
      tone: el.getAttribute('data-tone') ?? 'base',
      clip,
      fullX,
      fullWidth,
      stream: el.querySelector<SVGPathElement>('[data-cs="stream"]'),
      fromDot: el.querySelector<SVGCircleElement>('[data-cs="from-dot"]'),
      toDot: el.querySelector<SVGCircleElement>('[data-cs="to-dot"]'),
      lbl: el.querySelector<SVGGElement>('[data-cs="lbl"]'),
    };
  });

  const footRule = q<SVGLineElement>('[data-cs="foot-rule"]');
  const noteApp = q<SVGTextElement>('[data-cs="note-app"]');
  const noteWebhook = q<SVGTextElement>('[data-cs="note-webhook"]');

  const overlays = new Set<Element>(
    [
      ...actorHis,
      ...steps.flatMap((s) => [s.stream, s.fromDot, s.toDot]),
    ].filter((el): el is NonNullable<typeof el> => el !== null),
  );

  const allAnimated: Element[] = [
    ...(lifeClip ? [lifeClip] : []),
    ...actors.filter((el): el is SVGGElement => el !== null),
    ...actorHis.filter((el): el is SVGRectElement => el !== null),
    ...steps.flatMap((s) =>
      [s.clip, s.stream, s.fromDot, s.toDot, s.lbl].filter(
        (el): el is NonNullable<typeof el> => el !== null,
      ),
    ),
    ...(footRule ? [footRule] : []),
    ...(noteApp ? [noteApp] : []),
    ...(noteWebhook ? [noteWebhook] : []),
  ];

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    actorHis.forEach((hi) => {
      if (hi) gsap.set(hi, { opacity: 0, clearProps: 'fill' });
    });
    steps.forEach(({ stream, fromDot, toDot }) => {
      resetFlowStream(stream);
      if (fromDot) gsap.set(fromDot, { opacity: 0, scale: 1 });
      if (toDot) gsap.set(toDot, { opacity: 0, scale: 1 });
    });
  }

  function restoreClips() {
    if (lifeClip) lifeClip.setAttribute('height', '280');
    steps.forEach(({ clip, fullX, fullWidth }) => {
      if (clip) {
        clip.setAttribute('x', String(fullX));
        clip.setAttribute('width', String(fullWidth));
      }
    });
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray,fill',
      });
    }
    restoreClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.8,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      steps.forEach((step, idx) => {
        const slot = idx * 1.15;
        const longArrow = step.fullWidth > 200;
        const streamDur = longArrow ? 1.15 : 0.96;
        const arriveAt = slot + (longArrow ? 0.82 : 0.66);
        const color = toneColor[step.tone] ?? 'var(--rule)';

        const fromHi = actorHis[step.fromIdx] ?? null;
        const toHi = actorHis[step.toIdx] ?? null;

        if (fromHi) {
          tl.fromTo(
            fromHi,
            { opacity: 0, fill: color },
            { opacity: 0.9, duration: 0.2, ease: 'power1.out' },
            slot,
          ).to(fromHi, { opacity: 0, duration: 0.3, ease: 'power1.in' }, slot + 0.58);
        }

        if (step.fromDot) {
          tl.fromTo(
            step.fromDot,
            { scale: 0.6, opacity: 0, transformOrigin: '50% 50%' },
            { scale: 1, opacity: 1, duration: 0.18, ease: 'power1.out' },
            slot + 0.04,
          ).to(
            step.fromDot,
            { opacity: 0, duration: 0.24, ease: 'power1.in' },
            arriveAt + 0.12,
          );
        }

        if (step.lbl) {
          tl.to(step.lbl, { y: -1.2, duration: 0.2, ease: 'power1.out' }, slot + 0.06).to(
            step.lbl,
            { y: 0, duration: 0.25, ease: 'power1.inOut' },
            slot + 0.26,
          );
        }

        addFlowArrowPulse(tl, step.stream, slot + 0.08, streamDur);

        if (step.toDot) {
          tl.fromTo(
            step.toDot,
            { scale: 0.6, opacity: 0, transformOrigin: '50% 50%' },
            { scale: 1, opacity: 1, duration: 0.18, ease: 'power1.out' },
            arriveAt,
          ).to(
            step.toDot,
            { opacity: 0, duration: 0.26, ease: 'power1.in' },
            arriveAt + 0.24,
          );
        }

        if (toHi) {
          tl.fromTo(
            toHi,
            { opacity: 0, fill: color },
            { opacity: 0.9, duration: 0.2, ease: 'power1.out' },
            arriveAt,
          ).to(toHi, { opacity: 0, duration: 0.32, ease: 'power1.in' }, arriveAt + 0.28);
        }

        if (step.stepNum === 6 && noteWebhook) {
          tl.to(
            noteWebhook,
            { scale: 1.03, duration: 0.22, transformOrigin: '100% 50%', ease: 'power1.out' },
            arriveAt + 0.04,
          ).to(
            noteWebhook,
            { scale: 1, duration: 0.28, transformOrigin: '100% 50%', ease: 'power1.inOut' },
            arriveAt + 0.26,
          );
        }

        if (step.stepNum === 7 && noteApp) {
          tl.to(
            noteApp,
            { scale: 1.03, duration: 0.22, transformOrigin: '0% 50%', ease: 'power1.out' },
            arriveAt + 0.04,
          ).to(
            noteApp,
            { scale: 1, duration: 0.28, transformOrigin: '0% 50%', ease: 'power1.inOut' },
            arriveAt + 0.26,
          );
        }
      });
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.8);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.8);
    },
  });
  introTl = tl;

  const actorEls = actors.filter((el): el is SVGGElement => el !== null);
  if (actorEls.length) {
    tl.fromTo(
      actorEls,
      { y: -5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, stagger: 0.06, ease: 'power2.out' },
      0,
    );
  }

  if (lifeClip) {
    tl.fromTo(
      lifeClip,
      { attr: { height: 0 } },
      { attr: { height: 280 }, duration: 0.55, ease: 'power2.out' },
      0.16,
    );
  }

  steps.forEach((step, idx) => {
    const stepAt = 0.48 + idx * 0.46;
    const longArrow = step.fullWidth > 200;

    if (step.lbl) {
      tl.fromTo(
        step.lbl,
        { y: 3, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.26, ease: 'power2.out' },
        stepAt,
      );
    }

    addFlowArrowEntrance(tl, step.clip, step.fullWidth, step.stream, stepAt + 0.06, {
      axis: step.dir === 'rtl' ? 'x-rev' : 'x',
      wipeDuration: longArrow ? 0.52 : 0.4,
      streamDuration: 0.68,
    });
  });

  const footEls = [footRule, noteApp, noteWebhook].filter(
    (el): el is NonNullable<typeof el> => el !== null,
  );
  if (footEls.length) {
    tl.fromTo(
      footEls,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, stagger: 0.06, ease: 'power2.out' },
      3.75,
    );
  }

  return { kill: reset };
}

/**
 * Calm Slide 05-style choreography for Slide 11 (`ComerciosMap.astro`),
 * featuring a continuously rotating dashed 10 km radius circle and standard marching-dash arrow.
 */
function animateComerciosMap(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

  const screen1 = q<SVGGElement>('[data-cm="screen-1"]');
  const screen2 = q<SVGGElement>('[data-cm="screen-2"]');
  const label1 = q<SVGTextElement>('[data-cm="label-1"]');
  const label2 = q<SVGTextElement>('[data-cm="label-2"]');

  const chips = q<SVGGElement>('[data-cm="chips"]');
  const mapBase = q<SVGGElement>('[data-cm="map-base"]');
  const radius = q<SVGCircleElement>('[data-cm="radius"]');
  const radiusLbl = q<SVGTextElement>('[data-cm="radius-lbl"]');
  const userPin = q<SVGCircleElement>('[data-cm="user-pin"]');
  const proPins = qa<SVGCircleElement>('[data-cm="pro-pin"]');
  const storePins = qa<SVGGElement>('[data-cm="store-pin"]');
  const primaryPin = q<SVGGElement>('[data-cm-primary]');
  const floatCard = q<SVGGElement>('[data-cm="float-card"]');
  const legend = q<SVGGElement>('[data-cm="legend"]');

  const flowClip = q<SVGRectElement>('[data-cm="flow-clip"]');
  const stream = q<SVGPathElement>('[data-cm="stream"]');
  const flowlabel = q<SVGTextElement>('[data-cm="flowlabel"]');

  const gallery = q<SVGGElement>('[data-cm="gallery"]');
  const titleRow = q<SVGGElement>('[data-cm="title-row"]');
  const openPill = q<SVGGElement>('[data-cm="open-pill"]');
  const minimap = q<SVGGElement>('[data-cm="minimap"]');
  const miniPin = q<SVGCircleElement>('[data-cm="mini-pin"]');
  const actions = q<SVGGElement>('[data-cm="actions"]');
  const waSheen = q<SVGRectElement>('[data-cm="wa-sheen"]');
  const cta = q<SVGGElement>('[data-cm="cta"]');

  const overlays = new Set<Element>(
    [stream, waSheen].filter((el): el is NonNullable<typeof el> => el !== null),
  );

  const allAnimated: Element[] = [
    screen1,
    screen2,
    label1,
    label2,
    chips,
    mapBase,
    radius,
    radiusLbl,
    userPin,
    ...proPins,
    ...storePins,
    floatCard,
    legend,
    flowClip,
    stream,
    flowlabel,
    gallery,
    titleRow,
    openPill,
    minimap,
    miniPin,
    actions,
    waSheen,
    cta,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;
  let radiusTween: gsap.core.Tween | null = null;

  function startRadiusSpin() {
    if (!radius) return;
    if (radiusTween) {
      radiusTween.kill();
      radiusTween = null;
    }
    radiusTween = gsap.to(radius, {
      rotation: 360,
      svgOrigin: '133 134',
      duration: 28,
      ease: 'none',
      repeat: -1,
    });
  }

  function resetEffects() {
    resetFlowStream(stream);
    if (waSheen) gsap.set(waSheen, { opacity: 0, x: 0 });
  }

  function restoreClips() {
    if (flowClip) flowClip.setAttribute('width', '70');
  }

  function clearBasePropsExcludingRadius() {
    const baseEls = allAnimated.filter((el) => el !== radius && !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    if (radius) gsap.set(radius, { clearProps: 'opacity' });
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.5,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      // 1. Subtle nod on primary store pin + floating card
      if (primaryPin) {
        tl.to(
          primaryPin,
          { scale: 1.14, duration: 0.22, svgOrigin: '155 103', ease: 'power1.out' },
          0,
        ).to(
          primaryPin,
          { scale: 1, duration: 0.26, svgOrigin: '155 103', ease: 'power1.inOut' },
          0.22,
        );
      }
      if (floatCard) {
        tl.to(floatCard, { y: -1.5, duration: 0.2, ease: 'power1.out' }, 0.08).to(
          floatCard,
          { y: 0, duration: 0.25, ease: 'power1.inOut' },
          0.28,
        );
      }

      // 2. Standard marching-dash flow along `TOCA PIN` arrow
      addFlowArrowPulse(tl, stream, 0.48, 0.95);
      if (flowlabel) {
        tl.to(flowlabel, { y: -1.5, duration: 0.28, ease: 'power1.out' }, 0.56).to(
          flowlabel,
          { y: 0, duration: 0.34, ease: 'power1.inOut' },
          0.84,
        );
      }

      // 3. Calm focus on Screen 02 (ABIERTO AHORA + mini-pin + WhatsApp sheen + CTA)
      if (openPill) {
        tl.to(
          openPill,
          { scale: 1.04, duration: 0.22, svgOrigin: '376 113.5', ease: 'power1.out' },
          1.48,
        ).to(
          openPill,
          { scale: 1, duration: 0.26, svgOrigin: '376 113.5', ease: 'power1.inOut' },
          1.7,
        );
      }
      if (miniPin) {
        tl.to(
          miniPin,
          { scale: 1.15, duration: 0.2, svgOrigin: '420 150', ease: 'power1.out' },
          1.56,
        ).to(
          miniPin,
          { scale: 1, duration: 0.25, svgOrigin: '420 150', ease: 'power1.inOut' },
          1.76,
        );
      }
      if (waSheen) {
        tl.fromTo(
          waSheen,
          { x: 0, opacity: 0 },
          { x: 44, opacity: 0.18, duration: 0.35, ease: 'power1.in' },
          1.8,
        ).to(
          waSheen,
          { x: 88, opacity: 0, duration: 0.35, ease: 'power1.out' },
          2.15,
        );
      }
      if (cta) {
        tl.to(cta, { y: -1, duration: 0.22, ease: 'power1.out' }, 2.25).to(
          cta,
          { y: 0, duration: 0.24, ease: 'power1.inOut' },
          2.47,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startRadiusSpin();
    startIdleLoop(1.6);
    return { kill: reset };
  }

  startRadiusSpin();

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.18 : 0.26);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBasePropsExcludingRadius();
      startIdleLoop(2.8);
    },
  });
  introTl = tl;

  // --- Stage 1: 01 · MAPA ---
  if (screen1) {
    tl.fromTo(
      screen1,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, ease: 'power2.out' },
      0,
    );
  }
  if (label1) {
    tl.fromTo(
      label1,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      0.08,
    );
  }
  const mapStageEls = [chips, mapBase, radiusLbl].filter(
    (el): el is NonNullable<typeof el> => el !== null,
  );
  if (mapStageEls.length) {
    tl.fromTo(
      mapStageEls,
      { opacity: 0 },
      { opacity: 1, duration: 0.28, stagger: 0.06, ease: 'power2.out' },
      0.12,
    );
  }
  if (radius) {
    tl.fromTo(
      radius,
      { opacity: 0 },
      { opacity: 1, duration: 0.42, ease: 'power2.out' },
      0.18,
    );
  }

  const pins = [
    ...(userPin ? [userPin] : []),
    ...proPins,
    ...storePins,
  ];
  if (pins.length) {
    tl.fromTo(
      pins,
      { scale: 0.85, opacity: 0, transformOrigin: '50% 50%' },
      { scale: 1, opacity: 1, duration: 0.26, stagger: 0.06, ease: 'power2.out' },
      0.28,
    );
  }

  const mapFooterEls = [floatCard, legend].filter(
    (el): el is SVGGElement => el !== null,
  );
  if (mapFooterEls.length) {
    tl.fromTo(
      mapFooterEls,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, stagger: 0.06, ease: 'power2.out' },
      0.56,
    );
  }

  if (primaryPin) {
    tl.to(
      primaryPin,
      { scale: 1.14, duration: 0.16, svgOrigin: '155 103', ease: 'power1.out' },
      0.72,
    ).to(
      primaryPin,
      { scale: 1, duration: 0.22, svgOrigin: '155 103', ease: 'power1.inOut' },
      0.88,
    );
  }

  // --- Arrow `TOCA PIN` ---
  addFlowArrowEntrance(tl, flowClip, 70, stream, 0.92, {
    wipeDuration: 0.42,
    streamDuration: 0.56,
  });
  if (flowlabel) {
    tl.fromTo(
      flowlabel,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      1.0,
    );
  }

  // --- Stage 2: 02 · FICHA DEL COMERCIO ---
  if (screen2) {
    tl.fromTo(
      screen2,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, ease: 'power2.out' },
      1.24,
    );
  }
  if (label2) {
    tl.fromTo(
      label2,
      { y: 5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      1.3,
    );
  }

  const fichaParts = [gallery, titleRow, minimap, actions, cta].filter(
    (el): el is SVGGElement => el !== null,
  );
  if (fichaParts.length) {
    tl.fromTo(
      fichaParts,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, stagger: 0.08, ease: 'power2.out' },
      1.38,
    );
  }

  if (openPill) {
    tl.fromTo(
      openPill,
      { scale: 1.06, svgOrigin: '376 113.5' },
      { scale: 1, duration: 0.28, svgOrigin: '376 113.5', ease: 'power2.out' },
      1.56,
    );
  }

  if (waSheen) {
    tl.fromTo(
      waSheen,
      { x: 0, opacity: 0 },
      { x: 44, opacity: 0.18, duration: 0.3, ease: 'power1.in' },
      1.92,
    ).to(
      waSheen,
      { x: 88, opacity: 0, duration: 0.3, ease: 'power1.out' },
      2.22,
    );
  }

  return { kill: reset };
}

/**
 * Whisper-quiet multi-frequency heartbeat for Slide 12 (`CronSchedule.astro`):
 * Phase 1 (entrance): soft architectural fade-in of the 3 frequency columns, chips, and idempotency bar.
 * Phase 2 (idle pulses): three independent, ultra-subtle LED pulses matching each column's cadence
 * (`Cada minuto` fastest, `Horario/Diario` medium across 02..06, `Mantenimiento` slowest across 07..11),
 * with zero movement or scaling so it stays completely unobtrusive.
 */
function animateCronSchedule(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

  const cols = [
    q<SVGGElement>('[data-cr="col-1"]'),
    q<SVGGElement>('[data-cr="col-2"]'),
    q<SVGGElement>('[data-cr="col-3"]'),
  ].filter((el): el is SVGGElement => el !== null);

  const chips = qa<SVGGElement>('[data-cr="chip"]');
  const idem = q<SVGGElement>('[data-cr="idem"]');

  const headDot1 = q<SVGCircleElement>('[data-cr="head-dot-1"]');
  const headDot2 = q<SVGCircleElement>('[data-cr="head-dot-2"]');
  const headDot3 = q<SVGCircleElement>('[data-cr="head-dot-3"]');
  const dot1 = q<SVGCircleElement>('[data-cr="dot-1"]');
  const dots2 = qa<SVGCircleElement>('[data-cr="dot-2"]');
  const dots3 = qa<SVGCircleElement>('[data-cr="dot-3"]');

  const allHeadDots = [headDot1, headDot2, headDot3].filter(
    (el): el is SVGCircleElement => el !== null,
  );
  const allTaskDots = [
    ...(dot1 ? [dot1] : []),
    ...dots2,
    ...dots3,
  ];
  const overlays = new Set<Element>([...allHeadDots, ...allTaskDots]);

  const allAnimated: Element[] = [
    ...cols,
    ...chips,
    ...(idem ? [idem] : []),
    ...allHeadDots,
    ...allTaskDots,
  ];

  let introTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;
  let pulseTls: gsap.core.Timeline[] = [];

  function resetEffects() {
    if (allHeadDots.length) gsap.set(allHeadDots, { opacity: 0 });
    if (allTaskDots.length) gsap.set(allTaskDots, { opacity: 0 });
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, { clearProps: 'transform,opacity' });
    }
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (pulseTls.length) {
      pulseTls.forEach((p) => p.kill());
      pulseTls = [];
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, { clearProps: 'transform,opacity' });
    }
    resetEffects();
  }

  function startIdlePulses(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;

      // Softly bring header LEDs to a quiet resting pilot glow
      if (allHeadDots.length) {
        gsap.to(allHeadDots, { opacity: 0.22, duration: 0.6, ease: 'power1.out' });
      }

      // Column 1 (Cada minuto · fastest)
      const tl1 = gsap.timeline({ repeat: -1, repeatDelay: 1.0 });
      if (headDot1) {
        tl1
          .fromTo(
            headDot1,
            { opacity: 0.22 },
            { opacity: 0.92, duration: 0.7, ease: 'sine.inOut' },
            0,
          )
          .to(headDot1, { opacity: 0.22, duration: 0.9, ease: 'sine.inOut' }, 0.7);
      }
      if (dot1) {
        tl1
          .fromTo(
            dot1,
            { opacity: 0 },
            { opacity: 0.72, duration: 0.55, ease: 'sine.inOut' },
            0.25,
          )
          .to(dot1, { opacity: 0, duration: 0.85, ease: 'sine.inOut' }, 0.8);
      }
      pulseTls.push(tl1);

      // Column 2 (Horario / Diario · medium, cycles 02..06)
      if (dots2.length) {
        const tl2 = gsap.timeline({ repeat: -1, delay: 0.9 });
        dots2.forEach((dot, idx) => {
          const at = idx * 2.8;
          if (headDot2) {
            tl2
              .to(headDot2, { opacity: 0.85, duration: 0.6, ease: 'sine.inOut' }, at)
              .to(headDot2, { opacity: 0.22, duration: 0.9, ease: 'sine.inOut' }, at + 0.6);
          }
          tl2
            .fromTo(
              dot,
              { opacity: 0 },
              { opacity: 0.68, duration: 0.65, ease: 'sine.inOut' },
              at + 0.15,
            )
            .to(dot, { opacity: 0, duration: 0.95, ease: 'sine.inOut' }, at + 0.8);
        });
        tl2.to({}, { duration: 1.4 }, dots2.length * 2.8);
        pulseTls.push(tl2);
      }

      // Column 3 (Mantenimiento · slowest, cycles 07..11)
      if (dots3.length) {
        const tl3 = gsap.timeline({ repeat: -1, delay: 2.1 });
        dots3.forEach((dot, idx) => {
          const at = idx * 4.2;
          if (headDot3) {
            tl3
              .to(headDot3, { opacity: 0.8, duration: 0.7, ease: 'sine.inOut' }, at)
              .to(headDot3, { opacity: 0.2, duration: 1.0, ease: 'sine.inOut' }, at + 0.7);
          }
          tl3
            .fromTo(
              dot,
              { opacity: 0 },
              { opacity: 0.62, duration: 0.75, ease: 'sine.inOut' },
              at + 0.2,
            )
            .to(dot, { opacity: 0, duration: 1.05, ease: 'sine.inOut' }, at + 0.95);
        });
        tl3.to({}, { duration: 1.8 }, dots3.length * 4.2);
        pulseTls.push(tl3);
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdlePulses(1.6);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.14 : 0.22);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdlePulses(1.4);
    },
  });
  introTl = tl;

  if (cols.length) {
    tl.fromTo(
      cols,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, stagger: 0.14, ease: 'power2.out' },
      0,
    );
  }

  if (chips.length) {
    tl.fromTo(
      chips,
      { opacity: 0 },
      { opacity: 1, duration: 0.28, stagger: 0.04, ease: 'power1.out' },
      0.18,
    );
  }

  if (idem) {
    tl.fromTo(
      idem,
      { y: 3, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.38, ease: 'power2.out' },
      0.85,
    );
  }

  return { kill: reset };
}

/**
 * Arrow-only single-route tracer for Slide 14 (`ArchDiagram.astro`):
 * Keeps all boxes, text, and zones completely still and traces one clean unbroken
 * end-to-end route at a time using high-contrast dashes scaled to the 1200x410 viewBox:
 * 1) App Movil -> Nginx -> API -> PostgreSQL
 * 2) Web Astro -> Nginx -> API <-> Mercado Pago
 * 3) Panel Admin -> Nginx -> API -> Cloudflare R2
 */
function animateArchDiagram(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const appNginx = q<SVGPathElement>('[data-arch="app-nginx"]');
  const webNginx = q<SVGPathElement>('[data-arch="web-nginx"]');
  const adminNginx = q<SVGPathElement>('[data-arch="admin-nginx"]');
  const nginxApi = q<SVGPathElement>('[data-arch="nginx-api"]');
  const apiNeon = q<SVGPathElement>('[data-arch="api-neon"]');
  const apiMp = q<SVGPathElement>('[data-arch="api-mp"]');
  const mpApi = q<SVGPathElement>('[data-arch="mp-api"]');
  const apiR2 = q<SVGPathElement>('[data-arch="api-r2"]');

  const allStreams = [
    appNginx,
    webNginx,
    adminNginx,
    nginxApi,
    apiNeon,
    apiMp,
    mpApi,
    apiR2,
  ].filter((el): el is SVGPathElement => el !== null);

  const ARCH_OFFSET = 54;
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    allStreams.forEach((s) => resetFlowStream(s, ARCH_OFFSET));
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allStreams.length) {
      gsap.killTweensOf(allStreams);
    }
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 1.5 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 3.8,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    const pause = 2.2;

    // Route 1: App Movil -> Nginx -> API -> PostgreSQL
    let t = 0;
    addFlowArrowPulse(tl, appNginx, t, 1.0, ARCH_OFFSET);
    addFlowArrowPulse(tl, nginxApi, t + 0.72, 0.85, ARCH_OFFSET);
    addFlowArrowPulse(tl, apiNeon, t + 1.35, 1.15, ARCH_OFFSET);

    // Route 2: Web Astro -> Nginx -> API <-> Mercado Pago
    t = t + 1.35 + 1.15 + pause;
    addFlowArrowPulse(tl, webNginx, t, 1.25, ARCH_OFFSET);
    addFlowArrowPulse(tl, nginxApi, t + 0.95, 0.85, ARCH_OFFSET);
    addFlowArrowPulse(tl, apiMp, t + 1.58, 1.1, ARCH_OFFSET);
    addFlowArrowPulse(tl, mpApi, t + 2.48, 0.95, ARCH_OFFSET);

    // Route 3: Panel Admin -> Nginx -> API -> Cloudflare R2
    t = t + 2.48 + 0.95 + pause;
    addFlowArrowPulse(tl, adminNginx, t, 1.1, ARCH_OFFSET);
    addFlowArrowPulse(tl, nginxApi, t + 0.82, 0.85, ARCH_OFFSET);
    addFlowArrowPulse(tl, apiR2, t + 1.45, 0.9, ARCH_OFFSET);
  });

  return { kill: reset };
}

/**
 * 3-outcome HTTP request pipeline simulator for Slide 15 (`ApiPipeline.astro`):
 * Phase 1 (entrance): request -> 01 Ruta -> 02 Guardas (+ 401/403) -> 03 Validacion (+ 400)
 * -> 04 Controller -> 05 Service (+ Sin req/res) -> 200 JSON, using high-contrast dashes.
 * Phase 2 (idle loop): alternates smoothly through 3 real request outcomes:
 * 1) Happy path: 01 -> 02 -> 03 -> 04 -> 05 -> 200 JSON
 * 2) Early stop at Guardas: 01 -> 02 -> 401 / 403
 * 3) Early stop at Validacion: 01 -> 02 -> 03 -> 400 BAD REQUEST
 */
function animateApiPipeline(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const req = q<SVGGElement>('[data-pl="req"]');
  const stages = Array.from({ length: 5 }, (_, i) => q<SVGGElement>(`[data-pl="stage-${i + 1}"]`));
  const his = Array.from({ length: 5 }, (_, i) => q<SVGRectElement>(`[data-pl="hi-${i + 1}"]`));
  const err1 = q<SVGGElement>('[data-pl="err-1"]');
  const err2 = q<SVGGElement>('[data-pl="err-2"]');
  const hiE1 = q<SVGRectElement>('[data-pl="hi-e1"]');
  const hiE2 = q<SVGRectElement>('[data-pl="hi-e2"]');
  const serviceNote = q<SVGGElement>('[data-pl="service-note"]');
  const res = q<SVGGElement>('[data-pl="res"]');

  const clips = Array.from({ length: 6 }, (_, i) => q<SVGRectElement>(`[data-pl="clip-${i}"]`));
  const clipE1 = q<SVGRectElement>('[data-pl="clip-e1"]');
  const clipE2 = q<SVGRectElement>('[data-pl="clip-e2"]');

  const streams = Array.from({ length: 6 }, (_, i) => q<SVGPathElement>(`[data-pl="stream-${i}"]`));
  const streamE1 = q<SVGPathElement>('[data-pl="stream-e1"]');
  const streamE2 = q<SVGPathElement>('[data-pl="stream-e2"]');

  const PL_OFFSET = 36;

  const allHis = [...his, hiE1, hiE2].filter((el): el is SVGRectElement => el !== null);
  const allStreams = [...streams, streamE1, streamE2].filter(
    (el): el is SVGPathElement => el !== null,
  );
  const overlays = new Set<Element>([...allHis, ...allStreams]);

  const allAnimated: Element[] = [
    ...(req ? [req] : []),
    ...stages.filter((el): el is SVGGElement => el !== null),
    ...(err1 ? [err1] : []),
    ...(err2 ? [err2] : []),
    ...(serviceNote ? [serviceNote] : []),
    ...(res ? [res] : []),
    ...clips.filter((el): el is SVGRectElement => el !== null),
    ...(clipE1 ? [clipE1] : []),
    ...(clipE2 ? [clipE2] : []),
    ...allHis,
    ...allStreams,
  ];

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    allStreams.forEach((s) => resetFlowStream(s, PL_OFFSET));
    allHis.forEach((h) => gsap.set(h, { opacity: 0 }));
  }

  function restoreClips() {
    clips.forEach((c) => c?.setAttribute('width', '30'));
    if (clipE1) clipE1.setAttribute('height', '40');
    if (clipE2) clipE2.setAttribute('height', '40');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function pulseHi(
    tl: gsap.core.Timeline,
    el: SVGRectElement | null,
    at: number,
    hold = 0.45,
  ) {
    if (!el) return;
    tl.fromTo(
      el,
      { opacity: 0 },
      { opacity: 0.95, duration: 0.16, ease: 'power1.out' },
      at,
    ).to(el, { opacity: 0, duration: 0.28, ease: 'power1.in' }, at + 0.16 + hold);
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.0,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      const step = 0.58;
      const pause = 2.4;

      // --- Run 1: Happy path -> 200 JSON ---
      let t = 0;
      if (req) {
        tl.to(req, { scale: 1.03, duration: 0.18, svgOrigin: '72 56', ease: 'power1.out' }, t)
          .to(req, { scale: 1, duration: 0.24, svgOrigin: '72 56', ease: 'power1.inOut' }, t + 0.18);
      }
      addFlowArrowPulse(tl, streams[0] ?? null, t + 0.1, 0.65, PL_OFFSET);
      pulseHi(tl, his[0] ?? null, t + 0.45);
      addFlowArrowPulse(tl, streams[1] ?? null, t + 0.1 + step, 0.65, PL_OFFSET);
      pulseHi(tl, his[1] ?? null, t + 0.45 + step);
      addFlowArrowPulse(tl, streams[2] ?? null, t + 0.1 + step * 2, 0.65, PL_OFFSET);
      pulseHi(tl, his[2] ?? null, t + 0.45 + step * 2);
      addFlowArrowPulse(tl, streams[3] ?? null, t + 0.1 + step * 3, 0.65, PL_OFFSET);
      pulseHi(tl, his[3] ?? null, t + 0.45 + step * 3);
      addFlowArrowPulse(tl, streams[4] ?? null, t + 0.1 + step * 4, 0.65, PL_OFFSET);
      pulseHi(tl, his[4] ?? null, t + 0.45 + step * 4);
      if (serviceNote) {
        tl.to(serviceNote, { y: -1.5, duration: 0.2, ease: 'power1.out' }, t + 0.5 + step * 4)
          .to(serviceNote, { y: 0, duration: 0.24, ease: 'power1.inOut' }, t + 0.7 + step * 4);
      }
      addFlowArrowPulse(tl, streams[5] ?? null, t + 0.1 + step * 5, 0.68, PL_OFFSET);
      if (res) {
        tl.to(
          res,
          { scale: 1.05, duration: 0.2, svgOrigin: '1080 56', ease: 'power1.out' },
          t + 0.5 + step * 5,
        ).to(
          res,
          { scale: 1, duration: 0.26, svgOrigin: '1080 56', ease: 'power1.inOut' },
          t + 0.7 + step * 5,
        );
      }

      // --- Run 2: Early stop at Guardas -> 401 / 403 ---
      t = t + 0.96 + step * 5 + pause;
      if (req) {
        tl.to(req, { scale: 1.03, duration: 0.18, svgOrigin: '72 56', ease: 'power1.out' }, t)
          .to(req, { scale: 1, duration: 0.24, svgOrigin: '72 56', ease: 'power1.inOut' }, t + 0.18);
      }
      addFlowArrowPulse(tl, streams[0] ?? null, t + 0.1, 0.65, PL_OFFSET);
      pulseHi(tl, his[0] ?? null, t + 0.45);
      addFlowArrowPulse(tl, streams[1] ?? null, t + 0.1 + step, 0.65, PL_OFFSET);
      pulseHi(tl, his[1] ?? null, t + 0.45 + step);
      addFlowArrowPulse(tl, streamE1, t + 0.28 + step * 2, 0.72, PL_OFFSET);
      pulseHi(tl, hiE1, t + 0.66 + step * 2, 0.55);
      if (err1) {
        tl.to(
          err1,
          { scale: 1.03, duration: 0.2, svgOrigin: '407 148', ease: 'power1.out' },
          t + 0.66 + step * 2,
        ).to(
          err1,
          { scale: 1, duration: 0.26, svgOrigin: '407 148', ease: 'power1.inOut' },
          t + 0.86 + step * 2,
        );
      }

      // --- Run 3: Early stop at Validacion -> 400 BAD REQUEST ---
      t = t + 1.12 + step * 2 + pause;
      if (req) {
        tl.to(req, { scale: 1.03, duration: 0.18, svgOrigin: '72 56', ease: 'power1.out' }, t)
          .to(req, { scale: 1, duration: 0.24, svgOrigin: '72 56', ease: 'power1.inOut' }, t + 0.18);
      }
      addFlowArrowPulse(tl, streams[0] ?? null, t + 0.1, 0.65, PL_OFFSET);
      pulseHi(tl, his[0] ?? null, t + 0.45);
      addFlowArrowPulse(tl, streams[1] ?? null, t + 0.1 + step, 0.65, PL_OFFSET);
      pulseHi(tl, his[1] ?? null, t + 0.45 + step);
      addFlowArrowPulse(tl, streams[2] ?? null, t + 0.1 + step * 2, 0.65, PL_OFFSET);
      pulseHi(tl, his[2] ?? null, t + 0.45 + step * 2);
      addFlowArrowPulse(tl, streamE2, t + 0.28 + step * 3, 0.72, PL_OFFSET);
      pulseHi(tl, hiE2, t + 0.66 + step * 3, 0.55);
      if (err2) {
        tl.to(
          err2,
          { scale: 1.03, duration: 0.2, svgOrigin: '587 148', ease: 'power1.out' },
          t + 0.66 + step * 3,
        ).to(
          err2,
          { scale: 1, duration: 0.26, svgOrigin: '587 148', ease: 'power1.inOut' },
          t + 0.86 + step * 3,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.8);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.8);
    },
  });
  introTl = tl;

  if (req) {
    tl.fromTo(
      req,
      { x: -6, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      0,
    );
  }
  addFlowArrowEntrance(tl, clips[0] ?? null, 30, streams[0] ?? null, 0.2, {
    wipeDuration: 0.26,
    streamDuration: 0.46,
    offset: PL_OFFSET,
  });

  stages.forEach((stage, idx) => {
    const t = 0.38 + idx * 0.38;
    if (stage) {
      tl.fromTo(
        stage,
        { y: 5, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
        t,
      );
    }

    if (idx === 1) {
      addFlowArrowEntrance(tl, clipE1, 40, streamE1, t + 0.16, {
        axis: 'y',
        wipeDuration: 0.28,
        streamDuration: 0.48,
        offset: PL_OFFSET,
      });
      if (err1) {
        tl.fromTo(
          err1,
          { y: -4, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
          t + 0.32,
        );
      }
    }

    if (idx === 2) {
      addFlowArrowEntrance(tl, clipE2, 40, streamE2, t + 0.16, {
        axis: 'y',
        wipeDuration: 0.28,
        streamDuration: 0.48,
        offset: PL_OFFSET,
      });
      if (err2) {
        tl.fromTo(
          err2,
          { y: -4, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
          t + 0.32,
        );
      }
    }

    if (idx === 4 && serviceNote) {
      tl.fromTo(
        serviceNote,
        { y: -4, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
        t + 0.18,
      );
    }

    const nextClip = clips[idx + 1] ?? null;
    const nextStream = streams[idx + 1] ?? null;
    addFlowArrowEntrance(tl, nextClip, 30, nextStream, t + 0.2, {
      wipeDuration: 0.26,
      streamDuration: 0.46,
      offset: PL_OFFSET,
    });
  });

  if (res) {
    tl.fromTo(
      res,
      { scale: 1.06, opacity: 0, svgOrigin: '1080 56' },
      { scale: 1, opacity: 1, duration: 0.32, svgOrigin: '1080 56', ease: 'power2.out' },
      2.26,
    );
  }

  return { kill: reset };
}

/**
 * Chronological 4-step UML sequence choreography for Slide 16 (`FirebaseSequence.astro`),
 * following the same sequence-diagram pattern and rhythm as Slide 10 (`CobroSequence.astro`):
 * Phase 1 (entrance): 3 actors -> lifelines drop -> Steps 1..4 appear in order (including
 * `verifyIdToken()` box on Step 3 arrival) -> boundary cut line + "AQUÍ TERMINA FIREBASE" pill.
 * Phase 2 (idle loop): walks Steps 1..4 in cycle, lighting sender/receiver actor bars + lifeline
 * contact dots + directional marching dashes, pulsing `verifyIdToken()` on Step 3 and subtly
 * anchoring the Firebase boundary pill on Step 4.
 */
function animateFirebaseSequence(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

  const lifeClip = q<SVGRectElement>('[data-fb="life-clip"]');
  const actors = Array.from({ length: 3 }, (_, i) => q<SVGGElement>(`[data-fb="actor-${i}"]`));
  const actorHis = actors.map((a) => a?.querySelector<SVGRectElement>('[data-fb="actor-hi"]') ?? null);
  const actorIsDark = actors.map((a) => a?.getAttribute('data-dark') === 'true');
  const stepEls = qa<SVGGElement>('[data-fb="step"]');

  const verifyBox = q<SVGGElement>('[data-fb="verify"]');
  const verifyHi = q<SVGRectElement>('[data-fb="verify-hi"]');
  const cutLine = q<SVGLineElement>('[data-fb="cut-line"]');
  const cutPill = q<SVGGElement>('[data-fb="cut-pill"]');

  const lightToneColor: Record<string, string> = {
    base: 'var(--rule)',
    verify: 'var(--rule)',
    ok: 'var(--ok)',
  };

  const darkToneColor: Record<string, string> = {
    base: 'var(--paper-sheet)',
    verify: 'color-mix(in srgb, var(--cyan) 55%, var(--paper-sheet))',
    ok: 'color-mix(in srgb, var(--ok) 48%, var(--paper-sheet))',
  };

  function getActorHiColor(actorIdx: number, tone: string): string {
    const map = actorIsDark[actorIdx] ? darkToneColor : lightToneColor;
    return map[tone] ?? map.base;
  }

  const steps = stepEls.map((el) => {
    const stepNum = el.getAttribute('data-step') ?? '';
    const clip = q<SVGRectElement>(`[data-fb="clip-${stepNum}"]`);
    const fullX = Number(clip?.getAttribute('x') ?? 0);
    const fullWidth = Number(clip?.getAttribute('width') ?? 0);
    const longArrow = fullWidth > 500;
    return {
      el,
      stepNum: Number(stepNum),
      fromIdx: Number(el.getAttribute('data-from') ?? 0),
      toIdx: Number(el.getAttribute('data-to') ?? 0),
      dir: (el.getAttribute('data-dir') === 'rtl' ? 'rtl' : 'ltr') as 'ltr' | 'rtl',
      tone: el.getAttribute('data-tone') ?? 'base',
      clip,
      fullX,
      fullWidth,
      longArrow,
      offset: longArrow ? 48 : 36,
      stream: el.querySelector<SVGPathElement>('[data-fb="stream"]'),
      fromDot: el.querySelector<SVGCircleElement>('[data-fb="from-dot"]'),
      toDot: el.querySelector<SVGCircleElement>('[data-fb="to-dot"]'),
      lbl: el.querySelector<SVGTextElement>('[data-fb="lbl"]'),
    };
  });

  const overlays = new Set<Element>(
    [
      ...actorHis,
      verifyHi,
      ...steps.flatMap((s) => [s.stream, s.fromDot, s.toDot]),
    ].filter((el): el is NonNullable<typeof el> => el !== null),
  );

  const allAnimated: Element[] = [
    ...(lifeClip ? [lifeClip] : []),
    ...actors.filter((el): el is SVGGElement => el !== null),
    ...actorHis.filter((el): el is SVGRectElement => el !== null),
    ...(verifyBox ? [verifyBox] : []),
    ...(verifyHi ? [verifyHi] : []),
    ...steps.flatMap((s) =>
      [s.clip, s.stream, s.fromDot, s.toDot, s.lbl].filter(
        (el): el is NonNullable<typeof el> => el !== null,
      ),
    ),
    ...(cutLine ? [cutLine] : []),
    ...(cutPill ? [cutPill] : []),
  ];

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    actorHis.forEach((hi) => {
      if (hi) gsap.set(hi, { opacity: 0, clearProps: 'fill' });
    });
    steps.forEach(({ stream, offset, fromDot, toDot }) => {
      resetFlowStream(stream, offset);
      if (fromDot) gsap.set(fromDot, { opacity: 0, scale: 1 });
      if (toDot) gsap.set(toDot, { opacity: 0, scale: 1 });
    });
    if (verifyHi) gsap.set(verifyHi, { opacity: 0 });
  }

  function restoreClips() {
    if (lifeClip) lifeClip.setAttribute('height', '124');
    steps.forEach(({ clip, fullX, fullWidth }) => {
      if (clip) {
        clip.setAttribute('x', String(fullX));
        clip.setAttribute('width', String(fullWidth));
      }
    });
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray,fill',
      });
    }
    restoreClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.6,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      const slots = [0.0, 1.15, 2.3, 3.8];

      steps.forEach((step, idx) => {
        const slot = slots[idx] ?? idx * 1.15;
        const streamDur = step.longArrow ? 1.15 : 0.96;
        const arriveAt = slot + (step.longArrow ? 0.82 : 0.66);

        const fromHi = actorHis[step.fromIdx] ?? null;
        const toHi = actorHis[step.toIdx] ?? null;
        const fromColor = getActorHiColor(step.fromIdx, step.tone);
        const toColor = getActorHiColor(step.toIdx, step.tone);

        if (fromHi) {
          tl.fromTo(
            fromHi,
            { opacity: 0, fill: fromColor },
            { opacity: 0.92, duration: 0.2, ease: 'power1.out' },
            slot,
          ).to(fromHi, { opacity: 0, duration: 0.3, ease: 'power1.in' }, slot + 0.58);
        }

        if (step.fromDot) {
          tl.fromTo(
            step.fromDot,
            { scale: 0.6, opacity: 0, transformOrigin: '50% 50%' },
            { scale: 1, opacity: 1, duration: 0.18, ease: 'power1.out' },
            slot + 0.04,
          ).to(
            step.fromDot,
            { opacity: 0, duration: 0.24, ease: 'power1.in' },
            arriveAt + 0.12,
          );
        }

        if (step.lbl) {
          tl.to(step.lbl, { y: -1.2, duration: 0.2, ease: 'power1.out' }, slot + 0.06).to(
            step.lbl,
            { y: 0, duration: 0.25, ease: 'power1.inOut' },
            slot + 0.26,
          );
        }

        addFlowArrowPulse(tl, step.stream, slot + 0.08, streamDur, step.offset);

        if (step.toDot) {
          tl.fromTo(
            step.toDot,
            { scale: 0.6, opacity: 0, transformOrigin: '50% 50%' },
            { scale: 1, opacity: 1, duration: 0.18, ease: 'power1.out' },
            arriveAt,
          ).to(
            step.toDot,
            { opacity: 0, duration: 0.26, ease: 'power1.in' },
            arriveAt + 0.24,
          );
        }

        if (toHi) {
          tl.fromTo(
            toHi,
            { opacity: 0, fill: toColor },
            { opacity: 0.92, duration: 0.2, ease: 'power1.out' },
            arriveAt,
          ).to(toHi, { opacity: 0, duration: 0.32, ease: 'power1.in' }, arriveAt + 0.28);
        }

        if (step.stepNum === 3) {
          if (verifyBox) {
            tl.to(
              verifyBox,
              { scale: 1.032, duration: 0.2, svgOrigin: '975 115', ease: 'power1.out' },
              arriveAt,
            ).to(
              verifyBox,
              { scale: 1, duration: 0.28, svgOrigin: '975 115', ease: 'power1.inOut' },
              arriveAt + 0.2,
            );
          }
          if (verifyHi) {
            tl.fromTo(
              verifyHi,
              { opacity: 0 },
              { opacity: 0.95, duration: 0.18, ease: 'power1.out' },
              arriveAt,
            ).to(verifyHi, { opacity: 0, duration: 0.36, ease: 'power1.in' }, arriveAt + 0.22);
          }
        }

        if (step.stepNum === 4 && cutPill) {
          tl.to(
            cutPill,
            { scale: 1.022, duration: 0.22, svgOrigin: '560 175', ease: 'power1.out' },
            arriveAt + 0.04,
          ).to(
            cutPill,
            { scale: 1, duration: 0.28, svgOrigin: '560 175', ease: 'power1.inOut' },
            arriveAt + 0.26,
          );
        }
      });
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.8);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.8);
    },
  });
  introTl = tl;

  const actorEls = actors.filter((el): el is SVGGElement => el !== null);
  if (actorEls.length) {
    tl.fromTo(
      actorEls,
      { y: -5, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, stagger: 0.07, ease: 'power2.out' },
      0,
    );
  }

  if (lifeClip) {
    tl.fromTo(
      lifeClip,
      { attr: { height: 0 } },
      { attr: { height: 124 }, duration: 0.5, ease: 'power2.out' },
      0.16,
    );
  }

  const stepStarts = [0.46, 0.96, 1.46, 2.26];

  steps.forEach((step, idx) => {
    const stepAt = stepStarts[idx] ?? 0.46 + idx * 0.52;

    if (step.lbl) {
      tl.fromTo(
        step.lbl,
        { y: 3, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.26, ease: 'power2.out' },
        stepAt,
      );
    }

    addFlowArrowEntrance(tl, step.clip, step.fullWidth, step.stream, stepAt + 0.06, {
      axis: step.dir === 'rtl' ? 'x-rev' : 'x',
      wipeDuration: step.longArrow ? 0.56 : 0.44,
      streamDuration: step.longArrow ? 0.78 : 0.68,
      offset: step.offset,
    });

    if (step.stepNum === 3) {
      if (verifyBox) {
        tl.fromTo(
          verifyBox,
          { scale: 0.92, opacity: 0, svgOrigin: '975 115' },
          { scale: 1, opacity: 1, duration: 0.28, svgOrigin: '975 115', ease: 'power2.out' },
          1.94,
        );
      }
      if (verifyHi) {
        tl.fromTo(
          verifyHi,
          { opacity: 0 },
          { opacity: 0.85, duration: 0.16, ease: 'power1.out' },
          1.98,
        ).to(verifyHi, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 2.14);
      }
    }
  });

  const cutEls = [cutLine, cutPill].filter(
    (el): el is NonNullable<typeof el> => el !== null,
  );
  if (cutEls.length) {
    tl.fromTo(
      cutEls,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, stagger: 0.07, ease: 'power2.out' },
      2.92,
    );
  }

  return { kill: reset };
}

const SF_OFFSET = 24;

function flashBar(
  tl: gsap.core.Timeline,
  el: SVGRectElement | null,
  at: number,
  peak = 0.85,
  inDur = 0.16,
  outDur = 0.28,
) {
  if (!el) return;
  tl.fromTo(
    el,
    { opacity: 0 },
    { opacity: peak, duration: inDur, ease: 'power1.out' },
    at,
  ).to(el, { opacity: 0, duration: outDur, ease: 'power1.in' }, at + inDur + 0.04);
}

function addSecurityStageEntrance(
  tl: gsap.core.Timeline,
  stage: SVGGElement | null,
  hi: SVGRectElement | null,
  svgOrigin: string,
  at: number,
) {
  if (!stage) return;
  tl.fromTo(
    stage,
    { scale: 0.96, opacity: 0, svgOrigin },
    { scale: 1, opacity: 1, duration: 0.3, svgOrigin, ease: 'power2.out' },
    at,
  );
  flashBar(tl, hi, at + 0.02);
}

function addSecurityStagePulse(
  tl: gsap.core.Timeline,
  stage: SVGGElement | null,
  hi: SVGRectElement | null,
  svgOrigin: string,
  at: number,
) {
  flashBar(tl, hi, at, 0.9, 0.18, 0.3);
  if (!stage) return;
  tl.to(
    stage,
    { scale: 1.022, duration: 0.2, svgOrigin, ease: 'power1.out' },
    at,
  ).to(
    stage,
    { scale: 1, duration: 0.28, svgOrigin, ease: 'power1.inOut' },
    at + 0.2,
  );
}

const SF_STAGE_TIMES = [0.1, 0.56, 1.04] as const;
const SF_ARROW_TIMES = [0.34, 0.82] as const;
const SF_IDLE_STAGE_TIMES = [0, 0.78, 1.54] as const;
const SF_IDLE_ARROW_TIMES = [0.28, 1.04] as const;

/**
 * Left-panel choreography for Slide 17 (`SecurityFlow.astro`):
 * Session JWT expiry -> rotating DB refresh token -> single-use token pair + instant revocation branch.
 */
function animateSecuritySession(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const kicker = q<SVGTextElement>('[data-sf1="kicker"]');
  const stages = [0, 1, 2].map((i) => q<SVGGElement>(`[data-sf1="stage-${i}"]`));
  const his = [0, 1, 2].map((i) => q<SVGRectElement>(`[data-sf1="hi-${i}"]`));
  const clips = [0, 1].map((i) => q<SVGRectElement>(`[data-sf1="clip-${i}"]`));
  const clipRev = q<SVGRectElement>('[data-sf1="clip-rev"]');
  const streams = [
    q<SVGPathElement>('[data-sf1="stream-0"]'),
    q<SVGPathElement>('[data-sf1="stream-1"]'),
    q<SVGPathElement>('[data-sf1="stream-rev"]'),
  ];
  const revokeTxt = q<SVGTextElement>('[data-sf1="revoke-txt"]');

  const overlays = new Set<Element>(
    [...his, ...streams].filter((el): el is NonNullable<typeof el> => el !== null),
  );

  const allAnimated: Element[] = [
    kicker,
    ...stages,
    ...his,
    ...clips,
    clipRev,
    ...streams,
    revokeTxt,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    his.forEach((h) => {
      if (h) gsap.set(h, { opacity: 0 });
    });
    streams.forEach((s) => resetFlowStream(s, SF_OFFSET));
  }

  function restoreClips() {
    clips.forEach((c) => c?.setAttribute('width', '40'));
    if (clipRev) clipRev.setAttribute('height', '24');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  const stageOrigins = ['86 59', '266 59', '450 59'] as const;

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 5.2,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      SF_IDLE_STAGE_TIMES.forEach((at, i) => {
        addSecurityStagePulse(
          tl,
          stages[i] ?? null,
          his[i] ?? null,
          stageOrigins[i],
          at,
        );
      });

      SF_IDLE_ARROW_TIMES.forEach((at, i) => {
        addFlowArrowPulse(tl, streams[i] ?? null, at, 0.65, SF_OFFSET);
      });

      addFlowArrowPulse(tl, streams[2] ?? null, 1.66, 0.7, SF_OFFSET);
      if (revokeTxt) {
        tl.to(
          revokeTxt,
          { scale: 1.028, duration: 0.2, transformOrigin: '0% 50%', ease: 'power1.out' },
          1.84,
        ).to(
          revokeTxt,
          { scale: 1, duration: 0.28, transformOrigin: '0% 50%', ease: 'power1.inOut' },
          2.04,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.8);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.4);
    },
  });
  introTl = tl;

  if (kicker) {
    tl.fromTo(
      kicker,
      { y: -3, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      0,
    );
  }

  SF_STAGE_TIMES.forEach((at, i) => {
    addSecurityStageEntrance(
      tl,
      stages[i] ?? null,
      his[i] ?? null,
      stageOrigins[i],
      at,
    );
  });

  SF_ARROW_TIMES.forEach((at, i) => {
    addFlowArrowEntrance(tl, clips[i] ?? null, 40, streams[i] ?? null, at, {
      wipeDuration: 0.28,
      streamDuration: 0.52,
      offset: SF_OFFSET,
    });
  });

  addFlowArrowEntrance(tl, clipRev, 24, streams[2] ?? null, 1.22, {
    axis: 'y',
    wipeDuration: 0.28,
    streamDuration: 0.52,
    offset: SF_OFFSET,
  });

  if (revokeTxt) {
    tl.fromTo(
      revokeTxt,
      { x: -4, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      1.3,
    );
  }

  return { kill: reset };
}

/**
 * Right-panel choreography for Slide 17 (`SecurityFlow.astro`):
 * Non-persisted DNI input -> keyed HMAC-SHA256 -> irreversible unique fingerprint in DB.
 * Staggered left-to-right from the session diagram on slide view; immediate in lightbox.
 */
function animateSecurityHmac(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const kicker = q<SVGTextElement>('[data-sf2="kicker"]');
  const stages = [0, 1, 2].map((i) => q<SVGGElement>(`[data-sf2="stage-${i}"]`));
  const his = [0, 1, 2].map((i) => q<SVGRectElement>(`[data-sf2="hi-${i}"]`));
  const clips = [0, 1].map((i) => q<SVGRectElement>(`[data-sf2="clip-${i}"]`));
  const streams = [
    q<SVGPathElement>('[data-sf2="stream-0"]'),
    q<SVGPathElement>('[data-sf2="stream-1"]'),
  ];
  const note = q<SVGTextElement>('[data-sf2="note"]');

  const overlays = new Set<Element>(
    [...his, ...streams].filter((el): el is NonNullable<typeof el> => el !== null),
  );

  const allAnimated: Element[] = [
    kicker,
    ...stages,
    ...his,
    ...clips,
    ...streams,
    note,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    his.forEach((h) => {
      if (h) gsap.set(h, { opacity: 0 });
    });
    streams.forEach((s) => resetFlowStream(s, SF_OFFSET));
  }

  function restoreClips() {
    clips.forEach((c) => c?.setAttribute('width', '40'));
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  const stageOrigins = ['79 59', '263 59', '454 59'] as const;

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 5.2,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      SF_IDLE_STAGE_TIMES.forEach((at, i) => {
        addSecurityStagePulse(
          tl,
          stages[i] ?? null,
          his[i] ?? null,
          stageOrigins[i],
          at,
        );
      });

      SF_IDLE_ARROW_TIMES.forEach((at, i) => {
        addFlowArrowPulse(tl, streams[i] ?? null, at, 0.65, SF_OFFSET);
      });

      if (note) {
        tl.to(
          note,
          { scale: 1.018, duration: 0.2, transformOrigin: '0% 50%', ease: 'power1.out' },
          1.74,
        ).to(
          note,
          { scale: 1, duration: 0.28, transformOrigin: '0% 50%', ease: 'power1.inOut' },
          1.94,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(opts.mode === 'slide' ? 4.2 : 1.8);
    return { kill: reset };
  }

  const baseDelay =
    (opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24)) +
    (opts.mode === 'slide' ? 0.42 : 0);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(opts.mode === 'slide' ? 4.8 : 2.4);
    },
  });
  introTl = tl;

  if (kicker) {
    tl.fromTo(
      kicker,
      { y: -3, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' },
      0,
    );
  }

  SF_STAGE_TIMES.forEach((at, i) => {
    addSecurityStageEntrance(
      tl,
      stages[i] ?? null,
      his[i] ?? null,
      stageOrigins[i],
      at,
    );
  });

  SF_ARROW_TIMES.forEach((at, i) => {
    addFlowArrowEntrance(tl, clips[i] ?? null, 40, streams[i] ?? null, at, {
      wipeDuration: 0.28,
      streamDuration: 0.52,
      offset: SF_OFFSET,
    });
  });

  if (note) {
    tl.fromTo(
      note,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      1.24,
    );
  }

  return { kill: reset };
}

/**
 * Didactic construction + step-by-step radius check for Slide 18 (`CoverageDiagram.astro`):
 * Phase 1 (entrance): each professional appears and expands their own coverage radius from
 * center (Y=8km, W=6km, Z=5km) -> other clients -> Client X location ping -> valid links Y & W.
 * Phase 2 (idle loop): gentle continuous rotation on Y/W dashed boundaries while walking
 * candidate-by-candidate checks from Client X (`Y ✓ ≤ 8 km`, `W ✓ ≤ 6 km`, `Z ✕ > 5 km`).
 */
function animateCoverageDiagram(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const zoneY = q<SVGCircleElement>('[data-cv="zone-y"]');
  const zoneW = q<SVGCircleElement>('[data-cv="zone-w"]');
  const zoneZ = q<SVGCircleElement>('[data-cv="zone-z"]');
  const zoneHiY = q<SVGCircleElement>('[data-cv="zone-hi-y"]');
  const zoneHiW = q<SVGCircleElement>('[data-cv="zone-hi-w"]');
  const zoneHiZ = q<SVGCircleElement>('[data-cv="zone-hi-z"]');

  const clipY = q<SVGRectElement>('[data-cv="clip-y"]');
  const clipW = q<SVGRectElement>('[data-cv="clip-w"]');
  const clipZ = q<SVGRectElement>('[data-cv="clip-z"]');

  const streamY = q<SVGPathElement>('[data-cv="stream-y"]');
  const streamW = q<SVGPathElement>('[data-cv="stream-w"]');
  const streamZ = q<SVGPathElement>('[data-cv="stream-z"]');

  const testZ = q<SVGPathElement>('[data-cv="test-z"]');
  const zHit = q<SVGCircleElement>('[data-cv="z-hit"]');

  const proY = q<SVGGElement>('[data-cv="pro-y"]');
  const proW = q<SVGGElement>('[data-cv="pro-w"]');
  const proZ = q<SVGGElement>('[data-cv="pro-z"]');

  const clients = q<SVGGElement>('[data-cv="clients"]');
  const clientX = q<SVGGElement>('[data-cv="client-x"]');
  const xPulse = q<SVGCircleElement>('[data-cv="x-pulse"]');

  const badgeY = q<SVGGElement>('[data-cv="badge-y"]');
  const badgeW = q<SVGGElement>('[data-cv="badge-w"]');
  const badgeZ = q<SVGGElement>('[data-cv="badge-z"]');

  const footer = q<SVGGElement>('[data-cv="footer"]');
  const summary = q<SVGTextElement>('[data-cv="summary"]');

  const zones = [zoneY, zoneW, zoneZ].filter(
    (el): el is SVGCircleElement => el !== null,
  );
  const zoneHis = [zoneHiY, zoneHiW, zoneHiZ].filter(
    (el): el is SVGCircleElement => el !== null,
  );
  const badges = [badgeY, badgeW, badgeZ].filter(
    (el): el is SVGGElement => el !== null,
  );
  const streamsYw = [streamY, streamW].filter(
    (el): el is SVGPathElement => el !== null,
  );

  const overlays = new Set<Element>(
    [...zoneHis, streamY, streamW, streamZ, testZ, zHit, xPulse, ...badges].filter(
      (el): el is NonNullable<typeof el> => el !== null,
    ),
  );

  const allAnimated: Element[] = [
    ...zones,
    ...zoneHis,
    clipY,
    clipW,
    clipZ,
    streamY,
    streamW,
    streamZ,
    testZ,
    zHit,
    proY,
    proW,
    proZ,
    clients,
    clientX,
    xPulse,
    ...badges,
    footer,
    summary,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;
  let spinTweens: gsap.core.Tween[] = [];

  function startZoneSpin() {
    spinTweens.forEach((t) => t.kill());
    spinTweens = [];
    if (zoneY) {
      spinTweens.push(
        gsap.to(zoneY, {
          rotation: 360,
          duration: 68,
          svgOrigin: '145 114',
          ease: 'none',
          repeat: -1,
        }),
      );
    }
    if (zoneW) {
      spinTweens.push(
        gsap.to(zoneW, {
          rotation: -360,
          duration: 60,
          svgOrigin: '196 202',
          ease: 'none',
          repeat: -1,
        }),
      );
    }
  }

  function resetEffects() {
    zoneHis.forEach((z) => gsap.set(z, { opacity: 0 }));
    streamsYw.forEach((s) => resetFlowStream(s, 24));
    resetFlowStream(streamZ, 36);
    if (testZ) gsap.set(testZ, { opacity: 0 });
    if (zHit) gsap.set(zHit, { opacity: 0, scale: 1 });
    if (xPulse) gsap.set(xPulse, { opacity: 0, scale: 1 });
    badges.forEach((b) => gsap.set(b, { opacity: 0, scale: 1 }));
    if (zones.length) gsap.set(zones, { opacity: 1 });
    if (clipZ) clipZ.setAttribute('width', '0');
  }

  function restoreClips() {
    if (clipY) {
      clipY.setAttribute('x', '143');
      clipY.setAttribute('width', '43');
    }
    if (clipW) clipW.setAttribute('height', '60');
    if (clipZ) clipZ.setAttribute('width', '0');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    spinTweens.forEach((t) => t.kill());
    spinTweens = [];
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function addCandidatePassStep(
    tl: gsap.core.Timeline,
    optsStep: {
      startAt: number;
      activeZone: SVGCircleElement | null;
      dimZones: (SVGCircleElement | null)[];
      zoneHi: SVGCircleElement | null;
      stream: SVGPathElement | null;
      pro: SVGGElement | null;
      proOrigin: string;
      badge: SVGGElement | null;
      badgeOrigin: string;
    },
  ) {
    const {
      startAt,
      activeZone,
      dimZones,
      zoneHi,
      stream,
      pro,
      proOrigin,
      badge,
      badgeOrigin,
    } = optsStep;

    if (activeZone) {
      tl.to(activeZone, { opacity: 1, duration: 0.3, ease: 'power1.out' }, startAt);
    }
    const toDim = dimZones.filter((z): z is SVGCircleElement => z !== null);
    if (toDim.length) {
      tl.to(toDim, { opacity: 0.45, duration: 0.3, ease: 'power1.out' }, startAt);
    }
    if (zoneHi) {
      tl.to(zoneHi, { opacity: 0.9, duration: 0.25, ease: 'power1.out' }, startAt + 0.04);
    }
    addFlowArrowPulse(tl, stream, startAt + 0.1, 0.95, 24);
    if (pro) {
      tl.to(
        pro,
        { scale: 1.06, duration: 0.2, svgOrigin: proOrigin, ease: 'power1.out' },
        startAt + 0.5,
      ).to(
        pro,
        { scale: 1, duration: 0.26, svgOrigin: proOrigin, ease: 'power1.inOut' },
        startAt + 0.7,
      );
    }
    if (badge) {
      tl.fromTo(
        badge,
        { scale: 0.9, opacity: 0, svgOrigin: badgeOrigin },
        { scale: 1, opacity: 1, duration: 0.24, svgOrigin: badgeOrigin, ease: 'power2.out' },
        startAt + 0.5,
      ).to(
        badge,
        { opacity: 0, duration: 0.28, ease: 'power1.inOut' },
        startAt + 1.7,
      );
    }
    if (zoneHi) {
      tl.to(zoneHi, { opacity: 0, duration: 0.28, ease: 'power1.inOut' }, startAt + 1.7);
    }
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.4,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      if (xPulse) {
        tl.fromTo(
          xPulse,
          { scale: 1, opacity: 0.55, svgOrigin: '184 146' },
          { scale: 2.6, opacity: 0, duration: 0.85, svgOrigin: '184 146', ease: 'power2.out' },
          0,
        );
      }

      // Step 1: evaluate Prof. Y (8 km) -> covered
      addCandidatePassStep(tl, {
        startAt: 0.45,
        activeZone: zoneY,
        dimZones: [zoneW, zoneZ],
        zoneHi: zoneHiY,
        stream: streamY,
        pro: proY,
        proOrigin: '145 114',
        badge: badgeY,
        badgeOrigin: '123 140',
      });

      // Step 2: evaluate Prof. W (6 km) -> covered
      addCandidatePassStep(tl, {
        startAt: 2.45,
        activeZone: zoneW,
        dimZones: [zoneY, zoneZ],
        zoneHi: zoneHiW,
        stream: streamW,
        pro: proW,
        proOrigin: '196 202',
        badge: badgeW,
        badgeOrigin: '231 174',
      });

      // Step 3: evaluate Prof. Z (5 km) -> exceeds radius
      if (zoneZ) {
        tl.to(zoneZ, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 4.45);
      }
      const toDimZ = [zoneY, zoneW].filter((z): z is SVGCircleElement => z !== null);
      if (toDimZ.length) {
        tl.to(toDimZ, { opacity: 0.42, duration: 0.3, ease: 'power1.out' }, 4.45);
      }
      if (zoneHiZ) {
        tl.to(zoneHiZ, { opacity: 0.9, duration: 0.25, ease: 'power1.out' }, 4.49);
      }
      if (testZ) {
        tl.fromTo(
          testZ,
          { opacity: 0 },
          { opacity: 0.85, duration: 0.22, ease: 'power1.out' },
          4.55,
        ).to(testZ, { opacity: 0, duration: 0.35, ease: 'power1.inOut' }, 6.35);
      }
      if (clipZ) {
        tl.fromTo(
          clipZ,
          { attr: { width: 0 } },
          { attr: { width: 154 }, duration: 0.55, ease: 'power2.out' },
          4.55,
        ).set(clipZ, { attr: { width: 0 } }, 6.72);
      }
      addFlowArrowPulse(tl, streamZ, 4.55, 1.05, 36);

      if (zHit) {
        tl.fromTo(
          zHit,
          { scale: 0.5, opacity: 0, svgOrigin: '270 147' },
          { scale: 1, opacity: 1, duration: 0.22, svgOrigin: '270 147', ease: 'power2.out' },
          4.88,
        ).to(zHit, { opacity: 0, duration: 0.35, ease: 'power1.inOut' }, 6.35);
      }
      if (badgeZ) {
        tl.fromTo(
          badgeZ,
          { scale: 0.9, opacity: 0, svgOrigin: '293 129' },
          { scale: 1, opacity: 1, duration: 0.25, svgOrigin: '293 129', ease: 'power2.out' },
          5.02,
        ).to(badgeZ, { opacity: 0, duration: 0.35, ease: 'power1.inOut' }, 6.35);
      }
      if (zoneHiZ) {
        tl.to(zoneHiZ, { opacity: 0, duration: 0.35, ease: 'power1.inOut' }, 6.35);
      }

      // Cycle conclusion: Y & W glow together + subtle summary emphasis
      if (zones.length) {
        tl.to(zones, { opacity: 1, duration: 0.35, ease: 'power1.out' }, 6.7);
      }
      const matchHis = [zoneHiY, zoneHiW].filter(
        (z): z is SVGCircleElement => z !== null,
      );
      if (matchHis.length) {
        tl.to(matchHis, { opacity: 0.55, duration: 0.3, ease: 'power1.out' }, 6.85).to(
          matchHis,
          { opacity: 0, duration: 0.4, ease: 'power1.inOut' },
          7.25,
        );
      }
      if (summary) {
        tl.to(
          summary,
          { scale: 1.028, duration: 0.25, svgOrigin: '210 316', ease: 'power1.out' },
          6.95,
        ).to(
          summary,
          { scale: 1, duration: 0.35, svgOrigin: '210 316', ease: 'power1.inOut' },
          7.2,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startZoneSpin();
    startIdleLoop(1.6);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startZoneSpin();
      startIdleLoop(1.6);
    },
  });
  introTl = tl;

  const zoneEntrances: Array<{
    pro: SVGGElement | null;
    zone: SVGCircleElement | null;
    origin: string;
    at: number;
    dur: number;
  }> = [
    { pro: proY, zone: zoneY, origin: '145 114', at: 0, dur: 0.48 },
    { pro: proW, zone: zoneW, origin: '196 202', at: 0.32, dur: 0.48 },
    { pro: proZ, zone: zoneZ, origin: '336 148', at: 0.64, dur: 0.46 },
  ];

  zoneEntrances.forEach(({ pro, zone, origin, at, dur }) => {
    if (pro) {
      tl.fromTo(
        pro,
        { scale: 0.85, opacity: 0, svgOrigin: origin },
        { scale: 1, opacity: 1, duration: 0.26, svgOrigin: origin, ease: 'power2.out' },
        at,
      );
    }
    if (zone) {
      tl.fromTo(
        zone,
        { scale: 0, opacity: 0, svgOrigin: origin },
        { scale: 1, opacity: 1, duration: dur, svgOrigin: origin, ease: 'power2.out' },
        at + 0.1,
      );
    }
  });

  if (clients) {
    tl.fromTo(
      clients,
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: 'power2.out' },
      1.12,
    );
  }

  if (clientX) {
    tl.fromTo(
      clientX,
      { scale: 0.85, opacity: 0, svgOrigin: '184 146' },
      { scale: 1, opacity: 1, duration: 0.34, svgOrigin: '184 146', ease: 'back.out(1.6)' },
      1.3,
    );
  }

  if (xPulse) {
    tl.fromTo(
      xPulse,
      { scale: 1, opacity: 0.65, svgOrigin: '184 146' },
      { scale: 2.8, opacity: 0, duration: 0.8, svgOrigin: '184 146', ease: 'power2.out' },
      1.42,
    );
  }

  addFlowArrowEntrance(tl, clipY, 43, streamY, 1.66, {
    axis: 'x-rev',
    wipeDuration: 0.36,
    streamDuration: 0.56,
    offset: 24,
  });

  addFlowArrowEntrance(tl, clipW, 60, streamW, 1.94, {
    axis: 'y',
    wipeDuration: 0.36,
    streamDuration: 0.56,
    offset: 24,
  });

  if (footer) {
    tl.fromTo(
      footer,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      2.22,
    );
  }

  if (summary) {
    tl.fromTo(
      summary,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      2.34,
    );
  }

  return { kill: reset };
}

/**
 * Geometric construction + angular sweep choreography for Slide 18 (`HaversineFigure.astro`):
 * Phase 1 (entrance): sphere + O + radius r -> A & B callouts -> triangle sides O-A & O-B ->
 * dashed chord A-B closes triangle O-A-B -> central angle θ sweeps from O-A to O-B -> geodesic arc d.
 * Phase 2 (idle loop, staggered vs CoverageDiagram): highlights triangle O-A-B -> sweeps sector θ ->
 * traces the geodesic arc A -> B highlighting `arco = d`.
 */
function animateHaversineFigure(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const sphere = q<SVGGElement>('[data-hv="sphere"]');
  const triFill = q<SVGPolygonElement>('[data-hv="tri-fill"]');
  const sector = q<SVGPathElement>('[data-hv="sector"]');
  const angle = q<SVGPathElement>('[data-hv="angle"]');
  const sectorSweep = q<SVGPathElement>('[data-hv="sector-sweep"]');
  const angleSweep = q<SVGPathElement>('[data-hv="angle-sweep"]');

  const radA = q<SVGPathElement>('[data-hv="rad-a"]');
  const radB = q<SVGPathElement>('[data-hv="rad-b"]');
  const radAHi = q<SVGPathElement>('[data-hv="rad-a-hi"]');
  const radBHi = q<SVGPathElement>('[data-hv="rad-b-hi"]');
  const chordHi = q<SVGPathElement>('[data-hv="chord-hi"]');
  const arc = q<SVGPathElement>('[data-hv="arc"]');
  const arcStream = q<SVGPathElement>('[data-hv="arc-stream"]');

  const clipR = q<SVGRectElement>('[data-hv="clip-r"]');
  const clipChord = q<SVGRectElement>('[data-hv="clip-chord"]');

  const dotA = q<SVGCircleElement>('[data-hv="dot-a"]');
  const dotB = q<SVGCircleElement>('[data-hv="dot-b"]');
  const center = q<SVGCircleElement>('[data-hv="center"]');
  const callA = q<SVGGElement>('[data-hv="call-a"]');
  const callB = q<SVGGElement>('[data-hv="call-b"]');

  const arcLbl = q<SVGGElement>('[data-hv="arc-lbl"]');
  const lblTheta = q<SVGTextElement>('[data-hv="lbl-theta"]');
  const lblO = q<SVGTextElement>('[data-hv="lbl-o"]');
  const lblR = q<SVGTextElement>('[data-hv="lbl-r"]');

  const HV_ARC_OFFSET = 36;
  const CX = 220;
  const CY = 128;
  const SR = 28;
  const A0 = Math.atan2(86 - CY, 158 - CX);
  const A1 = Math.atan2(102 - CY, 286 - CX);
  const STATIC_SECTOR_D = 'M220 128 L197 112.4 A28 28 0 0 1 245.9 117.6 Z';
  const STATIC_ANGLE_D = 'M197 112.4 A28 28 0 0 1 245.9 117.6';

  function setSectorSweep(
    secEl: SVGPathElement | null,
    angEl: SVGPathElement | null,
    p: number,
  ) {
    if (p >= 0.999) {
      if (secEl) secEl.setAttribute('d', STATIC_SECTOR_D);
      if (angEl) angEl.setAttribute('d', STATIC_ANGLE_D);
      return;
    }
    const clamped = Math.max(0.002, p);
    const a = A0 + clamped * (A1 - A0);
    const x0 = (CX + SR * Math.cos(A0)).toFixed(1);
    const y0 = (CY + SR * Math.sin(A0)).toFixed(1);
    const x1 = (CX + SR * Math.cos(a)).toFixed(1);
    const y1 = (CY + SR * Math.sin(a)).toFixed(1);
    if (secEl) {
      secEl.setAttribute('d', `M${CX} ${CY} L${x0} ${y0} A${SR} ${SR} 0 0 1 ${x1} ${y1} Z`);
    }
    if (angEl) {
      angEl.setAttribute('d', `M${x0} ${y0} A${SR} ${SR} 0 0 1 ${x1} ${y1}`);
    }
  }

  function restoreGeometry() {
    setSectorSweep(sector, angle, 1);
    setSectorSweep(sectorSweep, angleSweep, 1);
  }

  const overlays = new Set<Element>(
    [triFill, radAHi, radBHi, chordHi, sectorSweep, angleSweep, arcStream].filter(
      (el): el is NonNullable<typeof el> => el !== null,
    ),
  );

  const allAnimated: Element[] = [
    sphere,
    triFill,
    sector,
    angle,
    sectorSweep,
    angleSweep,
    radA,
    radB,
    radAHi,
    radBHi,
    chordHi,
    arc,
    arcStream,
    clipR,
    clipChord,
    dotA,
    dotB,
    center,
    callA,
    callB,
    arcLbl,
    lblTheta,
    lblO,
    lblR,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (triFill) gsap.set(triFill, { opacity: 0 });
    if (radAHi) gsap.set(radAHi, { opacity: 0, clearProps: 'strokeDashoffset,strokeDasharray' });
    if (radBHi) gsap.set(radBHi, { opacity: 0, clearProps: 'strokeDashoffset,strokeDasharray' });
    if (chordHi) gsap.set(chordHi, { opacity: 0 });
    if (sectorSweep) gsap.set(sectorSweep, { opacity: 0 });
    if (angleSweep) gsap.set(angleSweep, { opacity: 0 });
    resetFlowStream(arcStream, HV_ARC_OFFSET);
    restoreGeometry();
  }

  function restoreClips() {
    if (clipR) clipR.setAttribute('height', '68');
    if (clipChord) clipChord.setAttribute('width', '132');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 5.4,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      // 1. Highlight triangle O-A-B (O -> A, O -> B, fill, chord)
      [
        { el: radAHi, fallback: 75 },
        { el: radBHi, fallback: 71 },
      ].forEach(({ el, fallback }) => {
        if (!el) return;
        const len = el.getTotalLength?.() || fallback;
        tl.fromTo(
          el,
          { strokeDasharray: len, strokeDashoffset: len, opacity: 0 },
          { strokeDashoffset: 0, opacity: 0.85, duration: 0.45, ease: 'power2.out' },
          0,
        ).to(el, { opacity: 0, duration: 0.45, ease: 'power1.inOut' }, 1.25);
      });

      if (triFill) {
        tl.fromTo(
          triFill,
          { opacity: 0 },
          { opacity: 0.9, duration: 0.35, ease: 'power1.out' },
          0.25,
        ).to(triFill, { opacity: 0, duration: 0.48, ease: 'power1.inOut' }, 1.28);
      }

      if (chordHi) {
        tl.fromTo(
          chordHi,
          { opacity: 0 },
          { opacity: 0.75, duration: 0.32, ease: 'power1.out' },
          0.38,
        ).to(chordHi, { opacity: 0, duration: 0.42, ease: 'power1.inOut' }, 1.28);
      }

      // 2. Angular sweep of sector θ from O-A to O-B
      if (sectorSweep || angleSweep) {
        const sweepProxy = { p: 0 };
        setSectorSweep(sectorSweep, angleSweep, 0);
        if (sectorSweep) {
          tl.fromTo(
            sectorSweep,
            { opacity: 0 },
            { opacity: 0.95, duration: 0.18, ease: 'power1.out' },
            0.95,
          ).to(sectorSweep, { opacity: 0, duration: 0.4, ease: 'power1.inOut' }, 1.85);
        }
        if (angleSweep) {
          tl.fromTo(
            angleSweep,
            { opacity: 0 },
            { opacity: 0.95, duration: 0.18, ease: 'power1.out' },
            0.95,
          ).to(angleSweep, { opacity: 0, duration: 0.4, ease: 'power1.inOut' }, 1.85);
        }
        tl.to(
          sweepProxy,
          {
            p: 1,
            duration: 0.72,
            ease: 'power1.inOut',
            onUpdate: () => setSectorSweep(sectorSweep, angleSweep, sweepProxy.p),
          },
          0.95,
        );
      }

      if (lblTheta) {
        tl.to(
          lblTheta,
          { scale: 1.12, duration: 0.22, svgOrigin: '222 110', ease: 'power1.out' },
          1.35,
        ).to(
          lblTheta,
          { scale: 1, duration: 0.3, svgOrigin: '222 110', ease: 'power1.inOut' },
          1.57,
        );
      }

      // 3. Project angular span to geodesic arc d (A -> B)
      addFlowArrowPulse(tl, arcStream, 1.68, 0.95, HV_ARC_OFFSET);
      if (arcLbl) {
        tl.to(
          arcLbl,
          { scale: 1.05, duration: 0.22, svgOrigin: '224 52', ease: 'power1.out' },
          2.02,
        ).to(
          arcLbl,
          { scale: 1, duration: 0.3, svgOrigin: '224 52', ease: 'power1.inOut' },
          2.24,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(opts.mode === 'slide' ? 4.6 : 1.8);
    return { kill: reset };
  }

  const baseDelay =
    (opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24)) +
    (opts.mode === 'slide' ? 0.55 : 0);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(opts.mode === 'slide' ? 5.2 : 2.2);
    },
  });
  introTl = tl;

  // 1. Sphere & center O + radius r
  if (sphere) {
    tl.fromTo(
      sphere,
      { scale: 0.94, opacity: 0, svgOrigin: '220 128' },
      { scale: 1, opacity: 1, duration: 0.42, svgOrigin: '220 128', ease: 'power2.out' },
      0,
    );
  }

  const originEls = [center, lblO].filter(
    (el): el is NonNullable<typeof el> => el !== null,
  );
  if (originEls.length) {
    tl.fromTo(
      originEls,
      { opacity: 0 },
      { opacity: 1, duration: 0.24, ease: 'power2.out' },
      0.22,
    );
  }

  addFlowArrowEntrance(tl, clipR, 68, null, 0.22, {
    axis: 'y',
    wipeDuration: 0.34,
  });

  if (lblR) {
    tl.fromTo(
      lblR,
      { opacity: 0 },
      { opacity: 1, duration: 0.26, ease: 'power2.out' },
      0.36,
    );
  }

  // 2. Points A and B with their callouts
  if (dotA) {
    tl.fromTo(
      dotA,
      { scale: 0.6, opacity: 0, svgOrigin: '158 86' },
      { scale: 1, opacity: 1, duration: 0.26, svgOrigin: '158 86', ease: 'power2.out' },
      0.48,
    );
  }
  if (callA) {
    tl.fromTo(
      callA,
      { x: -4, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      0.48,
    );
  }

  if (dotB) {
    tl.fromTo(
      dotB,
      { scale: 0.6, opacity: 0, svgOrigin: '286 102' },
      { scale: 1, opacity: 1, duration: 0.26, svgOrigin: '286 102', ease: 'power2.out' },
      0.62,
    );
  }
  if (callB) {
    tl.fromTo(
      callB,
      { x: 4, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      0.62,
    );
  }

  // 3. Draw sides O -> A and O -> B, then chord A-B to close triangle O-A-B
  [
    { el: radA, fallback: 75 },
    { el: radB, fallback: 71 },
  ].forEach(({ el, fallback }) => {
    if (!el) return;
    const len = el.getTotalLength?.() || fallback;
    tl.fromTo(
      el,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 0.44, ease: 'power2.out' },
      0.82,
    );
  });

  addFlowArrowEntrance(tl, clipChord, 132, null, 1.14, {
    axis: 'x',
    wipeDuration: 0.42,
  });

  if (triFill) {
    tl.fromTo(
      triFill,
      { opacity: 0 },
      { opacity: 0.85, duration: 0.26, ease: 'power1.out' },
      1.28,
    ).to(triFill, { opacity: 0, duration: 0.34, ease: 'power1.inOut' }, 1.54);
  }

  // 4. Angular sweep of sector θ from O-A to O-B
  if (sector || angle) {
    const sweepProxy = { p: 0 };
    setSectorSweep(sector, angle, 0);
    if (sector) {
      tl.fromTo(sector, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 1.44);
    }
    if (angle) {
      tl.fromTo(angle, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 1.44);
    }
    tl.to(
      sweepProxy,
      {
        p: 1,
        duration: 0.52,
        ease: 'power2.out',
        onUpdate: () => setSectorSweep(sector, angle, sweepProxy.p),
      },
      1.44,
    );
  }

  if (lblTheta) {
    tl.fromTo(
      lblTheta,
      { scale: 0.85, opacity: 0, svgOrigin: '222 110' },
      { scale: 1, opacity: 1, duration: 0.26, svgOrigin: '222 110', ease: 'power2.out' },
      1.68,
    );
  }

  // 5. Draw geodesic arc d from A to B + label
  if (arc) {
    const arcLen = arc.getTotalLength?.() || 134;
    tl.fromTo(
      arc,
      { strokeDasharray: arcLen, strokeDashoffset: arcLen },
      { strokeDashoffset: 0, duration: 0.56, ease: 'power2.out' },
      1.92,
    );
  }

  if (arcLbl) {
    tl.fromTo(
      arcLbl,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      2.28,
    );
  }

  return { kill: reset };
}

/**
 * Focused spotlight choreography for Slide 19's first diagram (`DataModel.astro`):
 * Keeps the other 7 entities and all relationships completely still, highlighting only
 * the `Profesional` (PostGIS) entity, its `POSTGIS` tag and `ubicacion · geography` key row.
 */
function animateDataModel(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const proCard = q<SVGGElement>('[data-dm="pro-card"]');
  const postgisTag = q<SVGGElement>('[data-dm="postgis-tag"]');
  const keyHi = q<SVGRectElement>('[data-dm="key-hi"]');
  const proHalo = q<SVGRectElement>('[data-dm="pro-halo"]');
  const proTrace = q<SVGRectElement>('[data-dm="pro-trace"]');

  const overlays = new Set<Element>(
    [keyHi, proHalo, proTrace].filter(
      (el): el is NonNullable<typeof el> => el !== null,
    ),
  );

  const allAnimated: Element[] = [
    proCard,
    postgisTag,
    keyHi,
    proHalo,
    proTrace,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (keyHi) gsap.set(keyHi, { opacity: 0 });
    if (proHalo) gsap.set(proHalo, { opacity: 0, scale: 1 });
    if (proTrace) {
      gsap.set(proTrace, {
        opacity: 0,
        clearProps: 'strokeDasharray,strokeDashoffset',
      });
    }
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 3.8,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      if (proTrace) {
        tl.fromTo(
          proTrace,
          { strokeDasharray: '130 530', strokeDashoffset: 130, opacity: 0 },
          { opacity: 0.85, duration: 0.2, ease: 'none' },
          0,
        )
          .to(
            proTrace,
            { strokeDashoffset: -530, duration: 1.55, ease: 'power1.inOut' },
            0,
          )
          .to(proTrace, { opacity: 0, duration: 0.3, ease: 'power1.inOut' }, 1.25);
      }

      if (proHalo) {
        tl.fromTo(
          proHalo,
          { scale: 1, opacity: 0.4, svgOrigin: '418 67' },
          { scale: 1.045, opacity: 0, duration: 0.85, svgOrigin: '418 67', ease: 'power2.out' },
          0.08,
        );
      }

      if (postgisTag) {
        tl.to(
          postgisTag,
          { scale: 1.07, duration: 0.2, svgOrigin: '494 31', ease: 'power1.out' },
          0.22,
        ).to(
          postgisTag,
          { scale: 1, duration: 0.28, svgOrigin: '494 31', ease: 'power1.inOut' },
          0.42,
        );
      }

      if (keyHi) {
        tl.fromTo(
          keyHi,
          { opacity: 0 },
          { opacity: 1, duration: 0.3, ease: 'power1.out' },
          0.34,
        ).to(keyHi, { opacity: 0, duration: 0.45, ease: 'power1.inOut' }, 1.19);
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.4);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.2);
    },
  });
  introTl = tl;

  if (proTrace) {
    const perim = proTrace.getTotalLength?.() || 660;
    tl.fromTo(
      proTrace,
      { strokeDasharray: perim, strokeDashoffset: perim, opacity: 0 },
      { strokeDashoffset: 0, opacity: 0.9, duration: 0.72, ease: 'power2.out' },
      0,
    ).to(proTrace, { opacity: 0, duration: 0.32, ease: 'power1.inOut' }, 0.78);
  }

  if (proCard) {
    tl.to(
      proCard,
      { scale: 1.022, duration: 0.24, svgOrigin: '418 67', ease: 'power2.out' },
      0.06,
    ).to(
      proCard,
      { scale: 1, duration: 0.36, svgOrigin: '418 67', ease: 'power1.inOut' },
      0.3,
    );
  }

  if (proHalo) {
    tl.fromTo(
      proHalo,
      { scale: 1, opacity: 0.48, svgOrigin: '418 67' },
      { scale: 1.048, opacity: 0, duration: 0.75, svgOrigin: '418 67', ease: 'power2.out' },
      0.16,
    );
  }

  if (postgisTag) {
    tl.to(
      postgisTag,
      { scale: 1.08, duration: 0.2, svgOrigin: '494 31', ease: 'power2.out' },
      0.28,
    ).to(
      postgisTag,
      { scale: 1, duration: 0.28, svgOrigin: '494 31', ease: 'power1.inOut' },
      0.48,
    );
  }

  if (keyHi) {
    tl.fromTo(
      keyHi,
      { opacity: 0 },
      { opacity: 1, duration: 0.26, ease: 'power1.out' },
      0.36,
    ).to(keyHi, { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, 0.62);
  }

  return { kill: reset };
}

/**
 * Simultaneous 0 -> N race + live gap scanner for Slide 19's second diagram (`ComplexityFigure.astro`):
 * Phase 1 (entrance): axes + grid -> synchronized horizontal reveal of both O(N) & O(log N + K)
 * curves + cyan area -> curve labels -> reference line & endpoint dots at N.
 * Phase 2 (idle loop): vertical gap scanner glides smoothly from 0 -> N showing in real time
 * how Haversine diverges linearly while PostGIS + GiST stays nearly flat.
 */
function animateComplexityFigure(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const grid = q<SVGGElement>('[data-cx="grid"]');
  const axes = q<SVGGElement>('[data-cx="axes"]');
  const axisLbl = q<SVGGElement>('[data-cx="axis-lbl"]');
  const raceClip = q<SVGRectElement>('[data-cx="race-clip"]');
  const refLine = q<SVGLineElement>('[data-cx="ref-line"]');
  const dotOn = q<SVGCircleElement>('[data-cx="dot-on"]');
  const dotLog = q<SVGCircleElement>('[data-cx="dot-log"]');
  const lblOn = q<SVGGElement>('[data-cx="lbl-on"]');
  const lblLog = q<SVGGElement>('[data-cx="lbl-log"]');

  const scanner = q<SVGGElement>('[data-cx="scanner"]');
  const scanGuide = q<SVGLineElement>('[data-cx="scan-guide"]');
  const scanGap = q<SVGLineElement>('[data-cx="scan-gap"]');
  const scanCapTop = q<SVGLineElement>('[data-cx="scan-cap-top"]');
  const scanCapBot = q<SVGLineElement>('[data-cx="scan-cap-bot"]');
  const scanDotOn = q<SVGCircleElement>('[data-cx="scan-dot-on"]');
  const scanDotLog = q<SVGCircleElement>('[data-cx="scan-dot-log"]');

  function yOn(x: number): number {
    return 154 - 128 * ((x - 46) / 296);
  }

  function yLog(x: number): number {
    const u = Math.max(0, Math.min(1, (x - 46) / 296));
    return 154 - 50 * (Math.log(1 + 9 * u) / Math.LN10);
  }

  function updateScanner(x: number) {
    const cx = Math.max(46, Math.min(342, x));
    const yo = yOn(cx);
    const yl = yLog(cx);
    const gapAlpha = Math.max(0, Math.min(1, (yl - yo - 4) / 14));
    const xStr = cx.toFixed(1);
    const yoStr = yo.toFixed(1);
    const ylStr = yl.toFixed(1);

    if (scanGuide) {
      scanGuide.setAttribute('x1', xStr);
      scanGuide.setAttribute('x2', xStr);
    }
    if (scanGap) {
      scanGap.setAttribute('x1', xStr);
      scanGap.setAttribute('x2', xStr);
      scanGap.setAttribute('y1', yoStr);
      scanGap.setAttribute('y2', ylStr);
      scanGap.style.opacity = String(gapAlpha);
    }
    if (scanCapTop) {
      scanCapTop.setAttribute('x1', (cx - 4).toFixed(1));
      scanCapTop.setAttribute('x2', (cx + 4).toFixed(1));
      scanCapTop.setAttribute('y1', yoStr);
      scanCapTop.setAttribute('y2', yoStr);
      scanCapTop.style.opacity = String(gapAlpha);
    }
    if (scanCapBot) {
      scanCapBot.setAttribute('x1', (cx - 4).toFixed(1));
      scanCapBot.setAttribute('x2', (cx + 4).toFixed(1));
      scanCapBot.setAttribute('y1', ylStr);
      scanCapBot.setAttribute('y2', ylStr);
      scanCapBot.style.opacity = String(gapAlpha);
    }
    if (scanDotOn) {
      scanDotOn.setAttribute('cx', xStr);
      scanDotOn.setAttribute('cy', yoStr);
    }
    if (scanDotLog) {
      scanDotLog.setAttribute('cx', xStr);
      scanDotLog.setAttribute('cy', ylStr);
    }
  }

  const overlays = new Set<Element>(
    [scanner].filter((el): el is NonNullable<typeof el> => el !== null),
  );

  const allAnimated: Element[] = [
    grid,
    axes,
    axisLbl,
    raceClip,
    refLine,
    dotOn,
    dotLog,
    lblOn,
    lblLog,
    scanner,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (scanner) gsap.set(scanner, { opacity: 0 });
    updateScanner(46);
  }

  function restoreClips() {
    if (raceClip) raceClip.setAttribute('width', '302');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClips();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.5,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      const scanProxy = { x: 46 };
      updateScanner(46);

      if (scanner) {
        tl.fromTo(
          scanner,
          { opacity: 0 },
          { opacity: 1, duration: 0.25, ease: 'power1.out' },
          0,
        );
      }

      tl.to(
        scanProxy,
        {
          x: 342,
          duration: 2.05,
          ease: 'power1.inOut',
          onUpdate: () => updateScanner(scanProxy.x),
        },
        0.1,
      );

      if (dotOn) {
        tl.to(
          dotOn,
          { scale: 1.25, duration: 0.22, svgOrigin: '342 26', ease: 'power1.out' },
          2.15,
        ).to(
          dotOn,
          { scale: 1, duration: 0.3, svgOrigin: '342 26', ease: 'power1.inOut' },
          2.37,
        );
      }

      if (dotLog) {
        tl.to(
          dotLog,
          { scale: 1.25, duration: 0.22, svgOrigin: '342 126', ease: 'power1.out' },
          2.15,
        ).to(
          dotLog,
          { scale: 1, duration: 0.3, svgOrigin: '342 126', ease: 'power1.inOut' },
          2.37,
        );
      }

      if (lblOn) {
        tl.to(
          lblOn,
          { scale: 1.04, duration: 0.22, svgOrigin: '150 58', ease: 'power1.out' },
          2.2,
        ).to(
          lblOn,
          { scale: 1, duration: 0.3, svgOrigin: '150 58', ease: 'power1.inOut' },
          2.42,
        );
      }

      if (lblLog) {
        tl.to(
          lblLog,
          { scale: 1.04, duration: 0.22, svgOrigin: '242 106', ease: 'power1.out' },
          2.25,
        ).to(
          lblLog,
          { scale: 1, duration: 0.3, svgOrigin: '242 106', ease: 'power1.inOut' },
          2.47,
        );
      }

      if (scanner) {
        tl.to(scanner, { opacity: 0, duration: 0.45, ease: 'power1.inOut' }, 2.9);
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(opts.mode === 'slide' ? 2.8 : 1.4);
    return { kill: reset };
  }

  const baseDelay =
    (opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24)) +
    (opts.mode === 'slide' ? 0.35 : 0);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(opts.mode === 'slide' ? 3.2 : 1.8);
    },
  });
  introTl = tl;

  const baseScaffold = [axes, grid].filter(
    (el): el is SVGGElement => el !== null,
  );
  if (baseScaffold.length) {
    tl.fromTo(
      baseScaffold,
      { y: 3, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      0,
    );
  }

  if (axisLbl) {
    tl.fromTo(
      axisLbl,
      { opacity: 0 },
      { opacity: 1, duration: 0.28, ease: 'power2.out' },
      0.08,
    );
  }

  if (raceClip) {
    tl.fromTo(
      raceClip,
      { attr: { width: 0 } },
      { attr: { width: 302 }, duration: 1.15, ease: 'power2.out' },
      0.26,
    );
  }

  if (lblOn) {
    tl.fromTo(
      lblOn,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      0.62,
    );
  }

  if (lblLog) {
    tl.fromTo(
      lblLog,
      { y: 4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      0.78,
    );
  }

  if (refLine) {
    tl.fromTo(
      refLine,
      { opacity: 0 },
      { opacity: 1, duration: 0.26, ease: 'power2.out' },
      1.28,
    );
  }

  if (dotOn) {
    tl.fromTo(
      dotOn,
      { scale: 0, opacity: 0, svgOrigin: '342 26' },
      { scale: 1, opacity: 1, duration: 0.32, svgOrigin: '342 26', ease: 'back.out(1.8)' },
      1.28,
    );
  }

  if (dotLog) {
    tl.fromTo(
      dotLog,
      { scale: 0, opacity: 0, svgOrigin: '342 126' },
      { scale: 1, opacity: 1, duration: 0.32, svgOrigin: '342 126', ease: 'back.out(1.8)' },
      1.28,
    );
  }

  return { kill: reset };
}

/**
 * Two-act narrative choreography for Slide 22 (`InfraTopology.astro`):
 * Phase 1 (entrance): VPS frame & isolated internal Docker net -> Internet -> Nginx & Certbot ->
 * 3 internal services (Next 16, Express 5, Astro) -> SSL -> Neon DB -> RAM budget bars
 * (parallel OOM bar crashing past the 1.9 GB cap vs. calm serial LIMIT=1 bar).
 * Phase 2 (idle loop): Act 1 traces real production requests across all routes; Act 2 pulses
 * the OOM cap overrun and simulates compiling each of the 3 containers one at a time in sync
 * with the serial RAM bar.
 */
function animateInfraTopology(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const vpsFrame = q<SVGGElement>('[data-it="vps-frame"]');
  const netBox = q<SVGGElement>('[data-it="net-box"]');
  const internet = q<SVGGElement>('[data-it="internet"]');
  const nginx = q<SVGGElement>('[data-it="nginx"]');
  const certbot = q<SVGGElement>('[data-it="certbot"]');
  const svcFe = q<SVGGElement>('[data-it="svc-fe"]');
  const svcBe = q<SVGGElement>('[data-it="svc-be"]');
  const svcLd = q<SVGGElement>('[data-it="svc-ld"]');
  const neon = q<SVGGElement>('[data-it="neon"]');

  const hiInet = q<SVGRectElement>('[data-it="hi-inet"]');
  const hiNginx = q<SVGRectElement>('[data-it="hi-nginx"]');
  const hiCert = q<SVGRectElement>('[data-it="hi-cert"]');
  const hiFe = q<SVGRectElement>('[data-it="hi-fe"]');
  const hiBe = q<SVGRectElement>('[data-it="hi-be"]');
  const hiLd = q<SVGRectElement>('[data-it="hi-ld"]');
  const hiNeon = q<SVGRectElement>('[data-it="hi-neon"]');

  const clipInet = q<SVGRectElement>('[data-it="clip-inet"]');
  const clipFe = q<SVGRectElement>('[data-it="clip-fe"]');
  const clipBe = q<SVGRectElement>('[data-it="clip-be"]');
  const clipLd = q<SVGRectElement>('[data-it="clip-ld"]');
  const clipSsl = q<SVGRectElement>('[data-it="clip-ssl"]');

  const lineCert = q<SVGPathElement>('[data-it="line-cert"]');
  const streamInet = q<SVGPathElement>('[data-it="stream-inet"]');
  const streamCert = q<SVGPathElement>('[data-it="stream-cert"]');
  const streamFe = q<SVGPathElement>('[data-it="stream-fe"]');
  const streamBe = q<SVGPathElement>('[data-it="stream-be"]');
  const streamLd = q<SVGPathElement>('[data-it="stream-ld"]');
  const streamSsl = q<SVGPathElement>('[data-it="stream-ssl"]');
  const sslLbl = q<SVGTextElement>('[data-it="ssl-lbl"]');

  const ramPanel = q<SVGGElement>('[data-it="ram-panel"]');
  const barOom = q<SVGRectElement>('[data-it="bar-oom"]');
  const barOomOver = q<SVGRectElement>('[data-it="bar-oom-over"]');
  const oomTxt = q<SVGTextElement>('[data-it="oom-txt"]');
  const barOk = q<SVGRectElement>('[data-it="bar-ok"]');
  const barSerial = q<SVGRectElement>('[data-it="bar-serial"]');
  const okTxt = q<SVGTextElement>('[data-it="ok-txt"]');
  const ramCapHi = q<SVGLineElement>('[data-it="ram-cap-hi"]');

  const IT_OFFSET = 24;

  const his = [hiInet, hiNginx, hiCert, hiFe, hiBe, hiLd, hiNeon].filter(
    (el): el is SVGRectElement => el !== null,
  );
  const streams = [
    streamInet,
    streamCert,
    streamFe,
    streamBe,
    streamLd,
    streamSsl,
  ].filter((el): el is SVGPathElement => el !== null);

  const overlays = new Set<Element>(
    [...his, ...streams, barOomOver, ramCapHi, barSerial].filter(
      (el): el is NonNullable<typeof el> => el !== null,
    ),
  );

  const allAnimated: Element[] = [
    vpsFrame,
    netBox,
    internet,
    nginx,
    certbot,
    svcFe,
    svcBe,
    svcLd,
    neon,
    ...his,
    clipInet,
    clipFe,
    clipBe,
    clipLd,
    clipSsl,
    lineCert,
    ...streams,
    sslLbl,
    ramPanel,
    barOom,
    barOomOver,
    oomTxt,
    barOk,
    barSerial,
    okTxt,
    ramCapHi,
  ].filter((el): el is NonNullable<typeof el> => el !== null);

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let idleDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    his.forEach((h) => gsap.set(h, { opacity: 0 }));
    streams.forEach((s) => resetFlowStream(s, IT_OFFSET));
    if (barOomOver) gsap.set(barOomOver, { opacity: 0 });
    if (ramCapHi) gsap.set(ramCapHi, { opacity: 0 });
    if (barSerial) {
      gsap.set(barSerial, { opacity: 0 });
      barSerial.setAttribute('width', '0');
    }
    if (barOk) gsap.set(barOk, { opacity: 1 });
  }

  function restoreClipsAndBars() {
    [clipInet, clipFe, clipBe, clipLd].forEach((c) => c?.setAttribute('width', '40'));
    clipSsl?.setAttribute('width', '50');
    barOom?.setAttribute('width', '320');
    barOk?.setAttribute('width', '148');
    barSerial?.setAttribute('width', '0');
  }

  function clearBaseProps() {
    const baseEls = allAnimated.filter((el) => !overlays.has(el));
    if (baseEls.length) {
      gsap.set(baseEls, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClipsAndBars();
    resetEffects();
  }

  function reset() {
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleDelayCall) {
      idleDelayCall.kill();
      idleDelayCall = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(allAnimated, {
        clearProps: 'transform,opacity,strokeDashoffset,strokeDasharray',
      });
    }
    restoreClipsAndBars();
    resetEffects();
  }

  function startIdleLoop(initialDelay: number) {
    idleDelayCall = gsap.delayedCall(initialDelay, () => {
      idleDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 4.5,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      // --- Act 1: Real production traffic routes (0.00s - 4.55s) ---
      // Route 1: API + DB (Internet -> Nginx -> Express 5 -> SSL -> Neon)
      flashBar(tl, hiInet, 0, 0.9, 0.16, 0.28);
      addFlowArrowPulse(tl, streamInet, 0.08, 0.55, IT_OFFSET);
      flashBar(tl, hiNginx, 0.5, 0.95, 0.16, 0.34);
      addFlowArrowPulse(tl, streamBe, 0.62, 0.62, IT_OFFSET);
      flashBar(tl, hiBe, 1.1, 0.9, 0.16, 0.32);
      addFlowArrowPulse(tl, streamSsl, 1.22, 0.65, IT_OFFSET);
      if (sslLbl) {
        tl.to(sslLbl, { y: -1.5, duration: 0.18, ease: 'power1.out' }, 1.34).to(
          sslLbl,
          { y: 0, duration: 0.24, ease: 'power1.inOut' },
          1.52,
        );
      }
      flashBar(tl, hiNeon, 1.74, 0.9, 0.18, 0.34);

      // Route 2: Admin panel (Internet -> Nginx -> Next 16)
      addFlowArrowPulse(tl, streamInet, 2.25, 0.48, IT_OFFSET);
      flashBar(tl, hiNginx, 2.6, 0.95, 0.14, 0.28);
      addFlowArrowPulse(tl, streamFe, 2.68, 0.55, IT_OFFSET);
      flashBar(tl, hiFe, 3.08, 0.9, 0.16, 0.3);

      // Route 3: Landing + Certbot TLS heartbeat
      addFlowArrowPulse(tl, streamInet, 3.3, 0.48, IT_OFFSET);
      flashBar(tl, hiCert, 3.6, 0.85, 0.16, 0.3);
      addFlowArrowPulse(tl, streamCert, 3.68, 0.55, IT_OFFSET);
      flashBar(tl, hiNginx, 3.65, 0.95, 0.14, 0.28);
      addFlowArrowPulse(tl, streamLd, 3.72, 0.55, IT_OFFSET);
      flashBar(tl, hiLd, 4.12, 0.9, 0.16, 0.3);

      // --- Act 2: RAM budget 1.9 GB: OOM crash vs serial build (4.85s - 8.25s) ---
      [0, 0.42].forEach((offset) => {
        const at = 4.85 + offset;
        if (barOomOver) {
          tl.fromTo(
            barOomOver,
            { opacity: 0 },
            { opacity: 0.42, duration: 0.14, ease: 'power1.out' },
            at,
          ).to(barOomOver, { opacity: 0, duration: 0.22, ease: 'power1.in' }, at + 0.16);
        }
        if (ramCapHi) {
          tl.fromTo(
            ramCapHi,
            { opacity: 0 },
            { opacity: 0.95, duration: 0.14, ease: 'power1.out' },
            at,
          ).to(ramCapHi, { opacity: 0, duration: 0.22, ease: 'power1.in' }, at + 0.16);
        }
      });
      if (oomTxt) {
        tl.to(
          oomTxt,
          { scale: 1.035, duration: 0.22, transformOrigin: '0% 50%', ease: 'power1.out' },
          5.05,
        ).to(
          oomTxt,
          { scale: 1, duration: 0.32, transformOrigin: '0% 50%', ease: 'power1.inOut' },
          5.3,
        );
      }

      // Serial LIMIT=1 build: compiles each container one by one below 1.9 GB
      if (barOk) {
        tl.to(barOk, { opacity: 0.22, duration: 0.2, ease: 'power1.out' }, 5.95).to(
          barOk,
          { opacity: 1, duration: 0.3, ease: 'power1.out' },
          7.72,
        );
      }
      if (barSerial) {
        tl.to(barSerial, { opacity: 0.95, duration: 0.12, ease: 'none' }, 5.95);

        const serialBuilds: Array<{
          at: number;
          peakW: number;
          growDur: number;
          hi: SVGRectElement | null;
        }> = [
          { at: 5.95, peakW: 132, growDur: 0.38, hi: hiFe },
          { at: 6.6, peakW: 148, growDur: 0.4, hi: hiBe },
          { at: 7.28, peakW: 105, growDur: 0.36, hi: hiLd },
        ];

        serialBuilds.forEach(({ at, peakW, growDur, hi }, idx) => {
          flashBar(tl, hi, at, 0.95, 0.16, 0.34);
          tl.to(
            barSerial,
            { attr: { width: peakW }, duration: growDur, ease: 'power2.out' },
            at,
          );
          if (idx < serialBuilds.length - 1) {
            tl.to(
              barSerial,
              { attr: { width: 0 }, duration: 0.18, ease: 'power1.in' },
              at + growDur + 0.04,
            );
          } else {
            tl.to(
              barSerial,
              { opacity: 0, duration: 0.22, ease: 'power1.in' },
              7.68,
            ).set(barSerial, { attr: { width: 0 } }, 7.92);
          }
        });
      }

      if (okTxt) {
        tl.to(
          okTxt,
          { scale: 1.035, duration: 0.2, transformOrigin: '0% 50%', ease: 'power1.out' },
          7.82,
        ).to(
          okTxt,
          { scale: 1, duration: 0.28, transformOrigin: '0% 50%', ease: 'power1.inOut' },
          8.02,
        );
      }
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.8);
    return { kill: reset };
  }

  const baseDelay = opts.delay ?? (opts.mode === 'lightbox' ? 0.16 : 0.24);
  const tl = gsap.timeline({
    delay: baseDelay,
    onComplete: () => {
      if (introTl === tl) introTl = null;
      clearBaseProps();
      startIdleLoop(2.2);
    },
  });
  introTl = tl;

  // 1. VPS frame + isolated internal network
  if (vpsFrame) {
    tl.fromTo(
      vpsFrame,
      { y: -4, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out' },
      0,
    );
  }
  if (netBox) {
    tl.fromTo(
      netBox,
      { scale: 0.98, opacity: 0, svgOrigin: '380 118' },
      { scale: 1, opacity: 1, duration: 0.32, svgOrigin: '380 118', ease: 'power2.out' },
      0.14,
    );
  }

  // 2. Internet -> Nginx & Certbot
  if (internet) {
    tl.fromTo(
      internet,
      { x: -8, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      0.28,
    );
  }
  addFlowArrowEntrance(tl, clipInet, 40, streamInet, 0.42, {
    wipeDuration: 0.26,
    streamDuration: 0.44,
    offset: IT_OFFSET,
  });
  if (nginx) {
    tl.fromTo(
      nginx,
      { scale: 0.94, opacity: 0, svgOrigin: '190 100' },
      { scale: 1, opacity: 1, duration: 0.3, svgOrigin: '190 100', ease: 'power2.out' },
      0.52,
    );
  }
  if (certbot) {
    tl.fromTo(
      certbot,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      0.68,
    );
  }
  if (lineCert) {
    tl.fromTo(lineCert, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'power2.out' }, 0.78);
  }
  addFlowArrowPulse(tl, streamCert, 0.8, 0.45, IT_OFFSET);

  // 3. Fan-out from Nginx to the 3 closed internal services
  const fanout: Array<{
    at: number;
    clip: SVGRectElement | null;
    stream: SVGPathElement | null;
    svc: SVGGElement | null;
  }> = [
    { at: 0.84, clip: clipFe, stream: streamFe, svc: svcFe },
    { at: 0.98, clip: clipBe, stream: streamBe, svc: svcBe },
    { at: 1.12, clip: clipLd, stream: streamLd, svc: svcLd },
  ];
  fanout.forEach(({ at, clip, stream, svc }) => {
    addFlowArrowEntrance(tl, clip, 40, stream, at, {
      wipeDuration: 0.28,
      streamDuration: 0.46,
      offset: IT_OFFSET,
    });
    if (svc) {
      tl.fromTo(
        svc,
        { x: -6, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
        at + 0.08,
      );
    }
  });

  // 4. SSL connection outward to external Neon
  addFlowArrowEntrance(tl, clipSsl, 50, streamSsl, 1.44, {
    wipeDuration: 0.28,
    streamDuration: 0.48,
    offset: IT_OFFSET,
  });
  if (sslLbl) {
    tl.fromTo(
      sslLbl,
      { y: 2, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.22, ease: 'power2.out' },
      1.56,
    );
  }
  if (neon) {
    tl.fromTo(
      neon,
      { x: 8, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.3, ease: 'power2.out' },
      1.62,
    );
  }

  // 5. RAM comparison panel + parallel OOM vs serial LIMIT=1
  if (ramPanel) {
    tl.fromTo(
      ramPanel,
      { y: 6, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' },
      1.92,
    );
  }
  if (barOom) {
    tl.fromTo(
      barOom,
      { attr: { width: 0 } },
      { attr: { width: 320 }, duration: 0.68, ease: 'power2.in' },
      2.18,
    );
  }
  if (ramCapHi) {
    tl.fromTo(
      ramCapHi,
      { opacity: 0 },
      { opacity: 0.95, duration: 0.14, ease: 'power1.out' },
      2.7,
    ).to(ramCapHi, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 2.9);
  }
  if (barOomOver) {
    tl.fromTo(
      barOomOver,
      { opacity: 0 },
      { opacity: 0.4, duration: 0.14, ease: 'power1.out' },
      2.7,
    ).to(barOomOver, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 2.9);
  }
  if (oomTxt) {
    tl.fromTo(
      oomTxt,
      { x: -4, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      2.74,
    );
  }
  if (barOk) {
    tl.fromTo(
      barOk,
      { attr: { width: 0 } },
      { attr: { width: 148 }, duration: 0.52, ease: 'power2.out' },
      2.86,
    );
  }
  if (okTxt) {
    tl.fromTo(
      okTxt,
      { x: -4, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
      3.16,
    );
  }

  return { kill: reset };
}

/**
 * Subtle flow-pulse choreography for Slide 02 (`ProblemCircuit.astro`):
 * Alternates calm arrow waves across both lanes using the app's shared flow pulse:
 * 1) Informal lane breaks at the top return loop (`✕`).
 * 2) MOFI lane flows cleanly through the virtuous return loop to the profile.
 */
function animateProblemCircuit(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const topStreams = [1, 2, 3].map((i) => q<SVGPathElement>(`[data-pc="stream-top-${i}"]`));
  const botStreams = [1, 2, 3].map((i) => q<SVGPathElement>(`[data-pc="stream-bot-${i}"]`));
  const streamBroken = q<SVGPathElement>('[data-pc="stream-broken"]');
  const streamReturn = q<SVGPathElement>('[data-pc="stream-return"]');
  const breakMark = q<SVGGElement>('[data-pc="break-mark"]');

  const shortStreams = [...topStreams, ...botStreams].filter(
    (el): el is SVGPathElement => el !== null,
  );
  const allStreams = [
    ...shortStreams,
    ...(streamBroken ? [streamBroken] : []),
    ...(streamReturn ? [streamReturn] : []),
  ];

  const PC_SHORT_OFFSET = 32;
  const PC_BROKEN_OFFSET = 54;
  const PC_RETURN_OFFSET = 96;

  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    shortStreams.forEach((s) => resetFlowStream(s, PC_SHORT_OFFSET));
    resetFlowStream(streamBroken, PC_BROKEN_OFFSET);
    resetFlowStream(streamReturn, PC_RETURN_OFFSET);
    if (breakMark) gsap.set(breakMark, { scale: 1, opacity: 1 });
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allStreams.length) gsap.killTweensOf(allStreams);
    if (breakMark) gsap.killTweensOf(breakMark);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 1.2 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 3.2,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    // Wave 1: Informal path -> breaks at top loop
    let t = 0;
    topStreams.forEach((s) => {
      addFlowArrowPulse(tl, s, t, 0.72, PC_SHORT_OFFSET);
      t += 0.52;
    });
    addFlowArrowPulse(tl, streamBroken, t, 1.15, PC_BROKEN_OFFSET);

    if (breakMark) {
      tl.fromTo(
        breakMark,
        { scale: 1, svgOrigin: '584 18' },
        { scale: 1.18, duration: 0.22, yoyo: true, repeat: 1, ease: 'power1.inOut' },
        t + 0.92,
      );
    }

    // Wave 2: MOFI path -> completes virtuous return loop
    t = t + 1.15 + 1.4;
    botStreams.forEach((s) => {
      addFlowArrowPulse(tl, s, t, 0.72, PC_SHORT_OFFSET);
      t += 0.52;
    });
    addFlowArrowPulse(tl, streamReturn, t, 1.75, PC_RETURN_OFFSET);
  });

  return { kill: reset };
}

/**
 * Subtle bridge-flow animation for Slide 03 (`RolesBridge.astro`):
 * Waves travel cleanly between Cliente <-> App MOFI <-> Profesional:
 * 1) Search & chat (Cliente -> App -> Profesional)
 * 2) Visit proposal (Profesional -> App -> Cliente)
 * 3) Verification & review (both -> App)
 */
function animateRolesBridge(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const s1L = q<SVGPathElement>('[data-rb="s1-l"]');
  const s1R = q<SVGPathElement>('[data-rb="s1-r"]');
  const s2R = q<SVGPathElement>('[data-rb="s2-r"]');
  const s2L = q<SVGPathElement>('[data-rb="s2-l"]');
  const s3L = q<SVGPathElement>('[data-rb="s3-l"]');
  const s3R = q<SVGPathElement>('[data-rb="s3-r"]');

  const allStreams = [s1L, s1R, s2R, s2L, s3L, s3R].filter(
    (el): el is SVGPathElement => el !== null,
  );

  const RB_OFFSET = 48;
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    allStreams.forEach((s) => resetFlowStream(s, RB_OFFSET));
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allStreams.length) gsap.killTweensOf(allStreams);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 1.0 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 3.0,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    // 1. Cliente -> App -> Profesional
    addFlowArrowPulse(tl, s1L, 0, 0.85, RB_OFFSET);
    addFlowArrowPulse(tl, s1R, 0.58, 0.85, RB_OFFSET);

    // 2. Profesional -> App -> Cliente
    addFlowArrowPulse(tl, s2R, 2.2, 0.85, RB_OFFSET);
    addFlowArrowPulse(tl, s2L, 2.78, 0.85, RB_OFFSET);

    // 3. Ambos convergen en App MOFI (codigo + resena)
    addFlowArrowPulse(tl, s3L, 4.4, 0.95, RB_OFFSET);
    addFlowArrowPulse(tl, s3R, 4.4, 0.95, RB_OFFSET);
  });

  return { kill: reset };
}

/**
 * Calm inspection pulse across the 4 independent delivered modules (Slide 24).
 */
function animateDeliveredSystem(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const mods = [1, 2, 3, 4]
    .map((n) => q<SVGGElement>(`[data-ds="mod-${n}"]`))
    .filter((el): el is SVGGElement => el !== null);
  const glows = [1, 2, 3, 4]
    .map((n) => q<SVGRectElement>(`[data-ds="glow-${n}"]`))
    .filter((el): el is SVGRectElement => el !== null);
  const rings = [1, 2, 3, 4]
    .map((n) => q<SVGCircleElement>(`[data-ds="led-ring-${n}"]`))
    .filter((el): el is SVGCircleElement => el !== null);

  const allAnimated: Element[] = [...mods, ...glows, ...rings];

  let introTl: gsap.core.Timeline | null = null;
  let idleTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (glows.length) gsap.set(glows, { opacity: 0 });
    if (rings.length) {
      gsap.set(rings, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    }
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (introTl) {
      introTl.kill();
      introTl = null;
    }
    if (idleTl) {
      idleTl.kill();
      idleTl = null;
    }
    if (allAnimated.length) {
      gsap.killTweensOf(allAnimated);
      gsap.set(mods, { clearProps: 'transform,opacity' });
    }
    resetEffects();
  }

  function startIdleLoop(delay: number) {
    startDelayCall = gsap.delayedCall(delay, () => {
      startDelayCall = null;
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 2.2,
        onRepeat: resetEffects,
      });
      idleTl = tl;

      [0, 1, 2, 3].forEach((idx) => {
        const at = idx * 1.1;
        const ring = q<SVGCircleElement>(`[data-ds="led-ring-${idx + 1}"]`);
        const glow = q<SVGRectElement>(`[data-ds="glow-${idx + 1}"]`);

        if (ring) {
          tl.fromTo(
            ring,
            { scale: 0.6, opacity: 0.75, transformOrigin: '50% 50%' },
            { scale: 1.8, opacity: 0, duration: 0.65, transformOrigin: '50% 50%', ease: 'power2.out' },
            at,
          );
        }
        if (glow) {
          tl.to(glow, { opacity: 0.55, duration: 0.22, ease: 'power2.out' }, at).to(
            glow,
            { opacity: 0, duration: 0.55, ease: 'power1.inOut' },
            at + 0.28,
          );
        }
      });
    });
  }

  reset();

  if (opts.instant) {
    startIdleLoop(1.0);
  } else {
    const tl = gsap.timeline({ delay: opts.delay ?? 0.22 });
    introTl = tl;
    if (mods.length) {
      tl.fromTo(
        mods,
        { y: 6, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, stagger: 0.11, ease: 'power2.out', clearProps: 'transform' },
        0,
      );
    }
    tl.call(() => startIdleLoop(0.6));
  }

  return { kill: reset };
}

/**
 * Deploy environments flow (Slide 21 · `CiPipeline.astro`):
 * GitHub -> Runner temporal -> SSH -> VPS (git pull -> serial build API/Panel/Web -> arriba).
 */
function animateCiPipeline(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const s1 = q<SVGPathElement>('[data-ci="s1"]');
  const s2 = q<SVGPathElement>('[data-ci="s2"]');
  const s3 = q<SVGPathElement>('[data-ci="s3"]');
  const s4 = q<SVGPathElement>('[data-ci="s4"]');
  const b1 = q<SVGRectElement>('[data-ci="b1"]');
  const b2 = q<SVGRectElement>('[data-ci="b2"]');
  const b3 = q<SVGRectElement>('[data-ci="b3"]');

  const streams = [s1, s2, s3, s4].filter((el): el is SVGPathElement => el !== null);
  const builds = [b1, b2, b3].filter((el): el is SVGRectElement => el !== null);

  const CP_OFFSET = 42;
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    streams.forEach((s) => resetFlowStream(s, CP_OFFSET));
    if (builds.length) gsap.set(builds, { opacity: 0 });
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (streams.length) gsap.killTweensOf(streams);
    if (builds.length) gsap.killTweensOf(builds);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 1.0 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 2.6,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    // 1. GitHub -> Runner
    addFlowArrowPulse(tl, s1, 0, 0.75, CP_OFFSET);

    // 2. Runner -> VPS via SSH
    addFlowArrowPulse(tl, s2, 0.72, 0.85, CP_OFFSET);

    // 3. git pull -> Build en serie
    addFlowArrowPulse(tl, s3, 1.55, 0.55, CP_OFFSET);

    // 4. Serial build steps one at a time (API -> Panel -> Web)
    builds.forEach((b, idx) => {
      const at = 2.05 + idx * 0.4;
      tl.to(b, { opacity: 0.95, duration: 0.16, ease: 'power2.out' }, at).to(
        b,
        { opacity: 0, duration: 0.24, ease: 'power1.inOut' },
        at + 0.18,
      );
    });

    // 5. Build -> Arriba
    addFlowArrowPulse(tl, s4, 3.3, 0.55, CP_OFFSET);
  });

  return { kill: reset };
}

/**
 * Live neighborhood storyboard for Slide 01 (`HeroNeighborhood.astro`):
 * Home issue -> radar waves -> nearby verified pro -> street route -> confirmed check.
 */
function animateHeroNeighborhood(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
  const qa = <T extends Element>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

  const alert = q<SVGGElement>('[data-hn="alert"]');
  const alertRing = q<SVGCircleElement>('[data-hn="alert-ring"]');
  const wave1 = q<SVGCircleElement>('[data-hn="wave-1"]');
  const wave2 = q<SVGCircleElement>('[data-hn="wave-2"]');
  const otherPros = qa<SVGGElement>('[data-hn="other-pro"]');
  const pro = q<SVGGElement>('[data-hn="pro"]');
  const proRing = q<SVGCircleElement>('[data-hn="pro-ring"]');
  const proLabel = q<SVGGElement>('[data-hn="pro-label"]');
  const route = q<SVGPathElement>('[data-hn="route"]');
  const traveler = q<SVGCircleElement>('[data-hn="traveler"]');
  const done = q<SVGGElement>('[data-hn="done"]');
  const doneRing = q<SVGCircleElement>('[data-hn="done-ring"]');
  const star = q<SVGGElement>('[data-hn="star"]');

  const routeLen = route?.getTotalLength?.() || 280;
  const allAnimated: Element[] = [
    alert,
    alertRing,
    wave1,
    wave2,
    ...otherPros,
    pro,
    proRing,
    proLabel,
    route,
    traveler,
    done,
    doneRing,
    star,
  ].filter((el): el is Element => el !== null);

  let loopTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function setRestingBaseline() {
    if (alert) gsap.set(alert, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (alertRing) gsap.set(alertRing, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (wave1) gsap.set(wave1, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (wave2) gsap.set(wave2, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (otherPros.length) {
      gsap.set(otherPros, { opacity: 0.72, scale: 1, transformOrigin: '50% 50%' });
    }
    if (pro) gsap.set(pro, { opacity: 1, scale: 1, transformOrigin: '50% 50%' });
    if (proRing) gsap.set(proRing, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (proLabel) gsap.set(proLabel, { opacity: 1 });
    if (route) {
      gsap.set(route, {
        strokeDasharray: routeLen,
        strokeDashoffset: 0,
        opacity: 1,
      });
    }
    if (traveler) gsap.set(traveler, { opacity: 0, x: 0, y: 0 });
    if (done) gsap.set(done, { opacity: 1, scale: 1, transformOrigin: '50% 50%' });
    if (doneRing) gsap.set(doneRing, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (star) gsap.set(star, { opacity: 1, scale: 1, transformOrigin: '50% 50%' });
  }

  function prepCycleStart() {
    setRestingBaseline();
    if (proLabel) gsap.set(proLabel, { opacity: 0 });
    if (route) {
      gsap.set(route, {
        strokeDasharray: routeLen,
        strokeDashoffset: routeLen,
        opacity: 1,
      });
    }
    if (done) gsap.set(done, { opacity: 0, scale: 0.6 });
    if (star) gsap.set(star, { opacity: 0, scale: 0.5 });
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (loopTl) {
      loopTl.kill();
      loopTl = null;
    }
    if (allAnimated.length) gsap.killTweensOf(allAnimated);
    setRestingBaseline();
  }

  reset();

  const initialDelay = opts.instant ? 0.6 : (opts.delay ?? 0.35);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    prepCycleStart();

    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 0.7,
      onRepeat: prepCycleStart,
    });
    loopTl = tl;

    // 1. Terracotta home alert pops in + double pulse
    if (alert) {
      tl.fromTo(
        alert,
        { opacity: 0, scale: 0.5, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(2.2)' },
        0,
      );
    }
    if (alertRing) {
      tl.fromTo(
        alertRing,
        { opacity: 0.85, scale: 1, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 1.9, duration: 0.55, ease: 'power2.out' },
        0.1,
      ).fromTo(
        alertRing,
        { opacity: 0.75, scale: 1, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 1.9, duration: 0.55, ease: 'power2.out' },
        0.65,
      );
    }

    // 2. Radar search waves sweep outward from the home
    if (wave1) {
      tl.fromTo(
        wave1,
        { opacity: 0.65, scale: 1, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 10.5, duration: 1.35, ease: 'power2.out' },
        1.0,
      );
    }
    if (wave2) {
      tl.fromTo(
        wave2,
        { opacity: 0.55, scale: 1, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 10.5, duration: 1.35, ease: 'power2.out' },
        1.35,
      );
    }
    if (otherPros.length) {
      tl.to(
        otherPros,
        { opacity: 1, scale: 1.08, duration: 0.25, stagger: 0.14, ease: 'power2.out' },
        1.45,
      ).to(
        otherPros,
        { opacity: 0.72, scale: 1, duration: 0.35, stagger: 0.14, ease: 'power1.inOut' },
        1.8,
      );
    }

    // 3. Verified pro locks on
    if (pro) {
      tl.to(pro, { scale: 1.14, duration: 0.18, ease: 'power2.out' }, 1.9).to(
        pro,
        { scale: 1, duration: 0.26, ease: 'back.out(2)' },
        2.08,
      );
    }
    if (proRing) {
      tl.fromTo(
        proRing,
        { opacity: 0.85, scale: 0.9, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 1.95, duration: 0.65, ease: 'power2.out' },
        1.92,
      );
    }
    if (proLabel) {
      tl.to(proLabel, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 2.05);
    }

    // 4. Street route draws + traveler glides to the front door
    if (route) {
      tl.to(route, { strokeDashoffset: 0, duration: 1.6, ease: 'power1.inOut' }, 2.6);
    }
    if (traveler) {
      tl.set(traveler, { x: 0, y: 0, opacity: 1 }, 2.6)
        .to(traveler, { x: 0, y: 76, duration: 0.42, ease: 'none' }, 2.6)
        .to(traveler, { x: -186, y: 76, duration: 0.84, ease: 'none' }, 3.02)
        .to(traveler, { x: -186, y: 122, duration: 0.24, ease: 'none' }, 3.86)
        .to(traveler, { x: -196, y: 122, duration: 0.1, ease: 'power1.out' }, 4.1);
    }

    // 5. Arrival verification badge replaces the alert
    if (alert) {
      tl.to(alert, { opacity: 0, scale: 0.7, duration: 0.22, ease: 'power2.in' }, 4.2);
    }
    if (traveler) {
      tl.to(traveler, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 4.2);
    }
    if (done) {
      tl.fromTo(
        done,
        { opacity: 0, scale: 0.5, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(2.2)' },
        4.32,
      );
    }
    if (doneRing) {
      tl.fromTo(
        doneRing,
        { opacity: 0.85, scale: 1, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 1.9, duration: 0.65, ease: 'power2.out' },
        4.38,
      );
    }
    if (star) {
      tl.fromTo(
        star,
        { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2.5)' },
        4.52,
      );
    }

    // 6. Smooth fade-out after hold ready for next cycle
    const fadeTargets = [route, done, star, proLabel].filter(
      (el): el is Element => el !== null,
    );
    if (fadeTargets.length) {
      tl.to(fadeTargets, { opacity: 0, duration: 0.48, ease: 'power1.inOut' }, 6.55);
    }
  });

  return { kill: reset };
}

/**
 * Calm 4-vignette human storyboard for Slide 01 (`HeroStoryboard.astro`):
 * Sequential quiet spotlight across Problem -> Search -> Door encounter -> Trust.
 */
function animateHeroStoryboard(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const glows = [1, 2, 3, 4]
    .map((n) => q<SVGRectElement>(`[data-hs="glow-${n}"]`))
    .filter((el): el is SVGRectElement => el !== null);
  const drop = q<SVGPathElement>('[data-hs="drop"]');
  const ripple = q<SVGEllipseElement>('[data-hs="ripple"]');
  const spark = q<SVGPathElement>('[data-hs="spark"]');
  const arc1 = q<SVGPathElement>('[data-hs="arc-1"]');
  const arc2 = q<SVGPathElement>('[data-hs="arc-2"]');
  const pin = q<SVGGElement>('[data-hs="pin"]');
  const pinRing = q<SVGCircleElement>('[data-hs="pin-ring"]');
  const client = q<SVGGElement>('[data-hs="client"]');
  const armL = q<SVGPathElement>('[data-hs="arm-l"]');
  const armR = q<SVGPathElement>('[data-hs="arm-r"]');
  const wrench = q<SVGGElement>('[data-hs="wrench"]');
  const seal = q<SVGGElement>('[data-hs="seal"]');
  const sealRing = q<SVGCircleElement>('[data-hs="seal-ring"]');
  const stars = [1, 2, 3, 4, 5]
    .map((n) => q<SVGPolygonElement>(`[data-hs="star-${n}"]`))
    .filter((el): el is SVGPolygonElement => el !== null);

  const allAnimated: Element[] = [
    ...glows,
    drop,
    ripple,
    spark,
    arc1,
    arc2,
    pin,
    pinRing,
    client,
    armL,
    armR,
    wrench,
    seal,
    sealRing,
    ...stars,
  ].filter((el): el is Element => el !== null);

  let loopTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (glows.length) gsap.set(glows, { opacity: 0 });
    if (drop) gsap.set(drop, { y: 0, opacity: 1 });
    if (ripple) gsap.set(ripple, { scale: 1, opacity: 0.75, transformOrigin: '50% 50%' });
    if (spark) gsap.set(spark, { opacity: 0.9, scale: 1, transformOrigin: '50% 50%' });
    if (arc1) gsap.set(arc1, { opacity: 0.85, scale: 1, transformOrigin: '50% 50%' });
    if (arc2) gsap.set(arc2, { opacity: 0.75, scale: 1, transformOrigin: '50% 50%' });
    if (pin) gsap.set(pin, { scale: 1, transformOrigin: '50% 50%' });
    if (pinRing) gsap.set(pinRing, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (client) gsap.set(client, { y: 0 });
    if (armL) gsap.set(armL, { rotation: 0, transformOrigin: '100% 0%' });
    if (armR) gsap.set(armR, { rotation: 0, transformOrigin: '0% 0%' });
    if (wrench) gsap.set(wrench, { rotation: 0, transformOrigin: '80% 20%' });
    if (seal) gsap.set(seal, { scale: 1, transformOrigin: '50% 50%' });
    if (sealRing) gsap.set(sealRing, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    if (stars.length) gsap.set(stars, { opacity: 1, scale: 1, transformOrigin: '50% 50%' });
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (loopTl) {
      loopTl.kill();
      loopTl = null;
    }
    if (allAnimated.length) gsap.killTweensOf(allAnimated);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 0.6 : (opts.delay ?? 0.45);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;

    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 1.2,
      onRepeat: resetEffects,
    });
    loopTl = tl;

    // 1. Card 01 (0.0s - 1.8s): dripping drop + floor ripple + spark
    const g1 = q<SVGRectElement>('[data-hs="glow-1"]');
    if (g1) {
      tl.to(g1, { opacity: 0.65, duration: 0.25, ease: 'power2.out' }, 0).to(
        g1,
        { opacity: 0, duration: 0.35, ease: 'power1.inOut' },
        1.45,
      );
    }
    [0.08, 0.86].forEach((at) => {
      if (drop) {
        tl.fromTo(
          drop,
          { y: 0, opacity: 1 },
          { y: 24, opacity: 0.15, duration: 0.52, ease: 'power1.in' },
          at,
        ).set(drop, { y: 0, opacity: 1 }, at + 0.62);
      }
      if (ripple) {
        tl.fromTo(
          ripple,
          { scale: 0.5, opacity: 0.9, transformOrigin: '50% 50%' },
          { scale: 1.65, opacity: 0.15, duration: 0.48, ease: 'power2.out' },
          at + 0.44,
        );
      }
    });
    if (spark) {
      tl.fromTo(
        spark,
        { opacity: 0.35, scale: 0.85, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1.12, duration: 0.3, ease: 'power2.out' },
        0.1,
      ).to(spark, { opacity: 0.8, scale: 1, duration: 0.35 }, 1.2);
    }

    // 2. Card 02 (1.9s - 3.7s): search arcs + verified pin pop
    const g2 = q<SVGRectElement>('[data-hs="glow-2"]');
    if (g2) {
      tl.to(g2, { opacity: 0.65, duration: 0.25, ease: 'power2.out' }, 1.9).to(
        g2,
        { opacity: 0, duration: 0.35, ease: 'power1.inOut' },
        3.35,
      );
    }
    if (arc1) {
      tl.fromTo(
        arc1,
        { opacity: 0.2, scale: 0.85, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1.08, duration: 0.42, ease: 'power2.out' },
        2.0,
      ).to(arc1, { opacity: 0.85, scale: 1, duration: 0.35 }, 2.6);
    }
    if (arc2) {
      tl.fromTo(
        arc2,
        { opacity: 0.15, scale: 0.85, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1.08, duration: 0.45, ease: 'power2.out' },
        2.18,
      ).to(arc2, { opacity: 0.75, scale: 1, duration: 0.35 }, 2.75);
    }
    if (pin) {
      tl.to(pin, { scale: 1.18, duration: 0.18, ease: 'power2.out' }, 2.45).to(
        pin,
        { scale: 1, duration: 0.28, ease: 'back.out(2)' },
        2.63,
      );
    }
    if (pinRing) {
      tl.fromTo(
        pinRing,
        { opacity: 0.85, scale: 0.85, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 1.85, duration: 0.65, ease: 'power2.out' },
        2.46,
      );
    }

    // 3. Card 03 (3.8s - 5.6s): wrench tightens pipe -> client raises arms and hops with joy
    const g3 = q<SVGRectElement>('[data-hs="glow-3"]');
    if (g3) {
      tl.to(g3, { opacity: 0.65, duration: 0.25, ease: 'power2.out' }, 3.8).to(
        g3,
        { opacity: 0, duration: 0.35, ease: 'power1.inOut' },
        5.25,
      );
    }
    if (wrench) {
      tl.to(wrench, { rotation: -14, duration: 0.2, transformOrigin: '80% 20%', ease: 'power2.out' }, 3.86)
        .to(wrench, { rotation: 10, duration: 0.2, ease: 'power1.inOut' }, 4.06)
        .to(wrench, { rotation: -6, duration: 0.15, ease: 'power1.inOut' }, 4.26)
        .to(wrench, { rotation: 0, duration: 0.15, ease: 'power2.out' }, 4.41);
    }
    if (armL) {
      tl.to(armL, { rotation: 110, duration: 0.18, transformOrigin: '100% 0%', ease: 'back.out(1.7)' }, 4.54)
        .to(armL, { rotation: 0, duration: 0.22, ease: 'power2.inOut' }, 5.32);
    }
    if (armR) {
      tl.to(armR, { rotation: -110, duration: 0.18, transformOrigin: '0% 0%', ease: 'back.out(1.7)' }, 4.54)
        .to(armR, { rotation: 0, duration: 0.22, ease: 'power2.inOut' }, 5.32);
    }
    if (client) {
      tl.to(client, { y: -11, duration: 0.18, ease: 'power2.out' }, 4.58)
        .to(client, { y: 0, duration: 0.2, ease: 'power2.in' }, 4.76)
        .to(client, { y: -9, duration: 0.16, ease: 'power2.out' }, 4.96)
        .to(client, { y: 0, duration: 0.18, ease: 'power2.in' }, 5.12);
    }

    // 4. Card 04 (5.7s - 7.5s): seal pulse + sequential stars
    const g4 = q<SVGRectElement>('[data-hs="glow-4"]');
    if (g4) {
      tl.to(g4, { opacity: 0.65, duration: 0.25, ease: 'power2.out' }, 5.7).to(
        g4,
        { opacity: 0, duration: 0.35, ease: 'power1.inOut' },
        7.15,
      );
    }
    if (seal) {
      tl.to(seal, { scale: 1.12, duration: 0.18, ease: 'power2.out' }, 5.82).to(
        seal,
        { scale: 1, duration: 0.26, ease: 'back.out(2)' },
        6.0,
      );
    }
    if (sealRing) {
      tl.fromTo(
        sealRing,
        { opacity: 0.85, scale: 0.9, transformOrigin: '50% 50%' },
        { opacity: 0, scale: 1.8, duration: 0.65, ease: 'power2.out' },
        5.84,
      );
    }
    stars.forEach((st, idx) => {
      const at = 6.08 + idx * 0.12;
      tl.fromTo(
        st,
        { opacity: 0.35, scale: 0.65, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1.15, duration: 0.2, ease: 'back.out(2.2)' },
        at,
      ).to(st, { scale: 1, duration: 0.16, ease: 'power1.out' }, at + 0.2);
    });
  });

  return { kill: reset };
}

/**
 * Prioritization matrix "Impacto vs. Esfuerzo" (Slide 17 · `DebtMatrix.astro`):
 * Cycles through the 3 execution waves, pulsing each wave's plotted nodes and legend card.
 */
function animateDebtMatrix(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const bands = [
    q<SVGRectElement>('[data-pm="band-1"]'),
    q<SVGRectElement>('[data-pm="band-2"]'),
    q<SVGRectElement>('[data-pm="band-3"]'),
  ];

  const waveHalos = [
    [q<SVGCircleElement>('[data-pm="halo-1"]'), q<SVGCircleElement>('[data-pm="halo-2"]')],
    [q<SVGCircleElement>('[data-pm="halo-3"]'), q<SVGCircleElement>('[data-pm="halo-4"]')],
    [q<SVGCircleElement>('[data-pm="halo-5"]'), q<SVGCircleElement>('[data-pm="halo-6"]')],
  ];

  const allBands = bands.filter((el): el is SVGRectElement => el !== null);
  const allHalos = waveHalos.flat().filter((el): el is SVGCircleElement => el !== null);

  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (allBands.length) gsap.set(allBands, { opacity: 0 });
    if (allHalos.length) {
      gsap.set(allHalos, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
    }
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allBands.length) gsap.killTweensOf(allBands);
    if (allHalos.length) gsap.killTweensOf(allHalos);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 0.9 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 2.6,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    [0, 1, 2].forEach((idx) => {
      const at = idx * 1.55;
      const band = bands[idx];
      const halos = waveHalos[idx].filter((el): el is SVGCircleElement => el !== null);

      if (band) {
        tl.to(band, { opacity: 1, duration: 0.24, ease: 'power2.out' }, at).to(
          band,
          { opacity: 0, duration: 0.35, ease: 'power1.inOut' },
          at + 0.95,
        );
      }

      if (halos.length) {
        tl.fromTo(
          halos,
          { opacity: 0.72, scale: 1, transformOrigin: '50% 50%' },
          {
            opacity: 0,
            scale: 2.15,
            duration: 0.85,
            ease: 'power2.out',
            stagger: 0.14,
          },
          at + 0.08,
        );
      }
    });
  });

  return { kill: reset };
}

/**
 * Execution order timeline (Slide 17 · `DebtOrder.astro`):
 * Synchronized with `animateDebtMatrix` to highlight waves 1 -> 2 -> 3 and connector flows.
 */
function animateDebtOrder(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const bands = [
    q<SVGRectElement>('[data-do="band-1"]'),
    q<SVGRectElement>('[data-do="band-2"]'),
    q<SVGRectElement>('[data-do="band-3"]'),
  ];
  const flows = [
    q<SVGPathElement>('[data-do="flow-1"]'),
    q<SVGPathElement>('[data-do="flow-2"]'),
  ];

  const allBands = bands.filter((el): el is SVGRectElement => el !== null);
  const allFlows = flows.filter((el): el is SVGPathElement => el !== null);

  const DO_OFFSET = 32;
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (allBands.length) gsap.set(allBands, { opacity: 0 });
    allFlows.forEach((f) => resetFlowStream(f, DO_OFFSET));
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allBands.length) gsap.killTweensOf(allBands);
    if (allFlows.length) gsap.killTweensOf(allFlows);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 0.9 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 2.6,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    [0, 1, 2].forEach((idx) => {
      const at = idx * 1.55;
      const band = bands[idx];
      if (band) {
        tl.to(band, { opacity: 1, duration: 0.24, ease: 'power2.out' }, at).to(
          band,
          { opacity: 0, duration: 0.35, ease: 'power1.inOut' },
          at + 0.95,
        );
      }
      if (idx < 2 && flows[idx]) {
        addFlowArrowPulse(tl, flows[idx], at + 1.05, 0.5, DO_OFFSET);
      }
    });
  });

  return { kill: reset };
}

/**
 * Subscription pricing tiers diagram (Slide 06 · `SubscriptionPricing.astro`):
 * Steps through the 3 tiers (base, +1 extra, cap) and pulses the blocked 4th category.
 */
function animateSubscriptionPricing(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const cols = [
    q<SVGRectElement>('[data-sp="col-1"]'),
    q<SVGRectElement>('[data-sp="col-2"]'),
    q<SVGRectElement>('[data-sp="col-3"]'),
  ];
  const blocked = q<SVGRectElement>('[data-sp="blocked"]');

  const allCols = cols.filter((el): el is SVGRectElement => el !== null);
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (allCols.length) gsap.set(allCols, { opacity: 0 });
    if (blocked) gsap.set(blocked, { opacity: 1 });
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allCols.length) gsap.killTweensOf(allCols);
    if (blocked) gsap.killTweensOf(blocked);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 0.9 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 2.6,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    cols.forEach((col, idx) => {
      if (!col) return;
      const at = idx * 0.95;
      tl.to(col, { opacity: 1, duration: 0.24, ease: 'power2.out' }, at).to(
        col,
        { opacity: 0, duration: 0.3, ease: 'power1.inOut' },
        at + 0.65,
      );
    });

    if (blocked) {
      tl.to(blocked, { opacity: 0.35, duration: 0.16, yoyo: true, repeat: 3 }, 2.95);
    }
  });

  return { kill: reset };
}

/**
 * Commercial comparison diagram (Slide 06 · `PricingComparison.astro`):
 * Briefly pulses rejected commission block, then emphasizes chosen fixed subscription and its 3 pillars.
 */
function animatePricingComparison(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const rejected = q<SVGRectElement>('[data-pc="rejected"]');
  const chosen = q<SVGRectElement>('[data-pc="chosen"]');
  const wins = [
    q<SVGRectElement>('[data-pc="win-1"]'),
    q<SVGRectElement>('[data-pc="win-2"]'),
    q<SVGRectElement>('[data-pc="win-3"]'),
  ];

  const all = [rejected, chosen, ...wins].filter((el): el is SVGRectElement => el !== null);
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (all.length) gsap.set(all, { opacity: 0 });
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (all.length) gsap.killTweensOf(all);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 0.9 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 2.8,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    if (rejected) {
      tl.to(rejected, { opacity: 1, duration: 0.24, ease: 'power2.out' }, 0).to(
        rejected,
        { opacity: 0, duration: 0.3, ease: 'power1.inOut' },
        0.75,
      );
    }

    if (chosen) {
      tl.to(chosen, { opacity: 1, duration: 0.28, ease: 'power2.out' }, 1.15).to(
        chosen,
        { opacity: 0, duration: 0.35, ease: 'power1.inOut' },
        3.55,
      );
    }

    wins.forEach((win, idx) => {
      if (!win) return;
      const at = 1.35 + idx * 0.65;
      tl.to(win, { opacity: 1, duration: 0.22, ease: 'power2.out' }, at).to(
        win,
        { opacity: 0, duration: 0.28, ease: 'power1.inOut' },
        at + 0.52,
      );
    });
  });

  return { kill: reset };
}

/**
 * Progressive onboarding comparison (Slide 03 · `OnboardingCompare.astro`):
 * Steps softly through MOFI's entry tag, 3 progressive stages, and connectors.
 */
function animateOnboardingCompare(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const steps = [
    q<SVGRectElement>('[data-oc="step-0"]'),
    q<SVGRectElement>('[data-oc="step-1"]'),
    q<SVGRectElement>('[data-oc="step-2"]'),
    q<SVGRectElement>('[data-oc="step-3"]'),
  ];
  const s0 = q<SVGPathElement>('[data-oc="s0"]');
  const s1 = q<SVGPathElement>('[data-oc="s1"]');
  const s2 = q<SVGPathElement>('[data-oc="s2"]');

  const allSteps = steps.filter((el): el is SVGRectElement => el !== null);
  const streams = [s0, s1, s2].filter((el): el is SVGPathElement => el !== null);

  const OC_OFFSET = 32;
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (allSteps.length) gsap.set(allSteps, { opacity: 0 });
    streams.forEach((s) => resetFlowStream(s, OC_OFFSET));
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allSteps.length) gsap.killTweensOf(allSteps);
    if (streams.length) gsap.killTweensOf(streams);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 0.9 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 2.8,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    const pulseStep = (el: SVGRectElement | null, at: number, hold = 0.72) => {
      if (!el) return;
      tl.to(el, { opacity: 1, duration: 0.22, ease: 'power2.out' }, at).to(
        el,
        { opacity: 0, duration: 0.3, ease: 'power1.inOut' },
        at + hold,
      );
    };

    pulseStep(steps[0], 0, 0.62);
    addFlowArrowPulse(tl, s0, 0.68, 0.4, OC_OFFSET);
    pulseStep(steps[1], 1.02);
    addFlowArrowPulse(tl, s1, 1.78, 0.45, OC_OFFSET);
    pulseStep(steps[2], 2.2);
    addFlowArrowPulse(tl, s2, 2.96, 0.45, OC_OFFSET);
    pulseStep(steps[3], 3.38);
  });

  return { kill: reset };
}

/**
 * 5-screen circuit diagram (Slide 04 · `CircuitFlow.astro`):
 * Sequentially highlights the 5 steps (Buscar -> Conversar -> Proponer -> Verificar -> Reseñar).
 */
function animateCircuitFlow(
  svg: SVGSVGElement,
  opts: DiagramMotionOptions,
): DiagramMotionHandle {
  const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);

  const phones = [1, 2, 3, 4, 5].map((n) => q<SVGRectElement>(`[data-fl="p${n}"]`));
  const code = q<SVGRectElement>('[data-fl="code"]');
  const streams = [1, 2, 3, 4].map((n) => q<SVGPathElement>(`[data-fl="s${n}"]`));

  const allPhones = phones.filter((el): el is SVGRectElement => el !== null);
  const allStreams = streams.filter((el): el is SVGPathElement => el !== null);

  const FL_OFFSET = 32;
  let waveTl: gsap.core.Timeline | null = null;
  let startDelayCall: gsap.core.Tween | null = null;

  function resetEffects() {
    if (allPhones.length) gsap.set(allPhones, { opacity: 0 });
    if (code) gsap.set(code, { opacity: 0 });
    allStreams.forEach((s) => resetFlowStream(s, FL_OFFSET));
  }

  function reset() {
    if (startDelayCall) {
      startDelayCall.kill();
      startDelayCall = null;
    }
    if (waveTl) {
      waveTl.kill();
      waveTl = null;
    }
    if (allPhones.length) gsap.killTweensOf(allPhones);
    if (code) gsap.killTweensOf(code);
    if (allStreams.length) gsap.killTweensOf(allStreams);
    resetEffects();
  }

  reset();

  const initialDelay = opts.instant ? 0.9 : (opts.delay ?? 0.55);
  startDelayCall = gsap.delayedCall(initialDelay, () => {
    startDelayCall = null;
    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 2.8,
      onRepeat: resetEffects,
    });
    waveTl = tl;

    phones.forEach((phone, idx) => {
      const at = idx * 1.1;
      if (phone) {
        tl.to(phone, { opacity: 1, duration: 0.22, ease: 'power2.out' }, at).to(
          phone,
          { opacity: 0, duration: 0.28, ease: 'power1.inOut' },
          at + 0.7,
        );
      }
      if (idx === 3 && code) {
        tl.to(code, { opacity: 1, duration: 0.22, ease: 'power2.out' }, at + 0.12).to(
          code,
          { opacity: 0, duration: 0.3, ease: 'power1.inOut' },
          at + 0.68,
        );
      }
      if (idx < 4 && streams[idx]) {
        addFlowArrowPulse(tl, streams[idx], at + 0.72, 0.44, FL_OFFSET);
      }
    });
  });

  return { kill: reset };
}

const REGISTRY: Record<string, DiagramAnimator> = {
  'mobile-screens': animateMobileScreens,
  'hero-neighborhood': animateHeroNeighborhood,
  'hero-storyboard': animateHeroStoryboard,
  'problem-circuit': animateProblemCircuit,
  'roles-bridge': animateRolesBridge,
  'delivered-system': animateDeliveredSystem,
  'ci-pipeline': animateCiPipeline,
  'circuit-lanes': animateCircuitLanes,
  'chat-flow': animateChatFlow,
  'visita-states': animateVisitaStates,
  'tiendas-chart': animateTiendasChart,
  'cobro-sequence': animateCobroSequence,
  'comercios-map': animateComerciosMap,
  'cron-schedule': animateCronSchedule,
  'arch-diagram': animateArchDiagram,
  'api-pipeline': animateApiPipeline,
  'firebase-sequence': animateFirebaseSequence,
  'security-session': animateSecuritySession,
  'security-hmac': animateSecurityHmac,
  'coverage-diagram': animateCoverageDiagram,
  'haversine-figure': animateHaversineFigure,
  'data-model': animateDataModel,
  'complexity-figure': animateComplexityFigure,
  'infra-topology': animateInfraTopology,
  'debt-matrix': animateDebtMatrix,
  'debt-order': animateDebtOrder,
  'subscription-pricing': animateSubscriptionPricing,
  'pricing-comparison': animatePricingComparison,
  'onboarding-compare': animateOnboardingCompare,
  'circuit-flow': animateCircuitFlow,
};

export function hasCustomDiagramMotion(figureEl: Element): boolean {
  const name = figureEl.getAttribute('data-diagram');
  return Boolean(name && name in REGISTRY);
}

export function resetDiagramSvg(svg: SVGSVGElement, name: string): void {
  const animator = REGISTRY[name];
  if (!animator) return;
  const handle = animator(svg, { mode: 'lightbox', instant: true });
  handle.kill();
}

export function mountDiagramMotion(
  svg: SVGSVGElement,
  name: string,
  opts: DiagramMotionOptions,
): DiagramMotionHandle | null {
  const animator = REGISTRY[name];
  if (!animator) return null;
  return animator(svg, opts);
}

export function createSlideDiagramManager(reduceMotion: MediaQueryList) {
  const activeBySlide = new WeakMap<HTMLElement, DiagramMotionHandle[]>();
  const activeSlides = new Set<HTMLElement>();

  function stopForSlide(slideEl: HTMLElement) {
    const handles = activeBySlide.get(slideEl);
    if (handles) {
      handles.forEach((h) => h.kill());
      activeBySlide.delete(slideEl);
    }
    activeSlides.delete(slideEl);
  }

  function startForSlide(
    slideEl: HTMLElement,
    opts?: { instant?: boolean; delay?: number },
  ) {
    stopForSlide(slideEl);
    const figures = Array.from(slideEl.querySelectorAll<HTMLElement>('[data-diagram]'));
    if (!figures.length) return;

    const instant = Boolean(opts?.instant) || reduceMotion.matches;
    const handles: DiagramMotionHandle[] = [];

    figures.forEach((fig) => {
      const name = fig.getAttribute('data-diagram');
      const svg = fig.querySelector<SVGSVGElement>('svg');
      if (!name || !svg || !(name in REGISTRY)) return;

      if (reduceMotion.matches) {
        resetDiagramSvg(svg, name);
        return;
      }

      const handle = mountDiagramMotion(svg, name, {
        mode: 'slide',
        instant,
        delay: opts?.delay,
      });
      if (handle) handles.push(handle);
    });

    if (handles.length) {
      activeBySlide.set(slideEl, handles);
      activeSlides.add(slideEl);
    }
  }

  function stopAll() {
    Array.from(activeSlides).forEach((slideEl) => stopForSlide(slideEl));
  }

  return { startForSlide, stopForSlide, stopAll };
}
