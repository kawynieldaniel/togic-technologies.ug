import React, { useEffect, useRef, useState } from 'react';

interface ClickBurst {
  id: number;
  x: number;
  y: number;
  tone: 'violet' | 'cyan' | 'emerald' | 'neutral';
  sparkle: boolean;
}

const TONE_STYLES: Record<
  ClickBurst['tone'],
  { ring: string; inner: string; spark: string }
> = {
  violet: {
    ring: 'border-[#7C2AE8] dark:border-violet-400 shadow-[0_0_14px_rgba(124,42,232,0.55)]',
    inner: 'bg-violet-500/25',
    spark: 'bg-violet-400',
  },
  cyan: {
    ring: 'border-[#00A8E8] dark:border-cyan-300 shadow-[0_0_14px_rgba(0,168,232,0.55)]',
    inner: 'bg-cyan-400/25',
    spark: 'bg-cyan-300',
  },
  emerald: {
    ring: 'border-emerald-500 dark:border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.5)]',
    inner: 'bg-emerald-400/25',
    spark: 'bg-emerald-300',
  },
  neutral: {
    ring: 'border-violet-500/80 dark:border-cyan-300/80 shadow-[0_0_12px_rgba(124,42,232,0.35)]',
    inner: 'bg-violet-400/20 dark:bg-cyan-400/20',
    spark: 'bg-cyan-300',
  },
};

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300];

export const InteractiveFeedbackLayer: React.FC = () => {
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const nextId = useRef(1);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);

  // 1. Zero-rerender Global Cursor Spotlight & Ambient Reticle (Desktop / Fine Pointer)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (prefersReduced || !hasFinePointer) return;

    let rafId: number | null = null;
    let targetX = -500;
    let targetY = -500;
    let curX = -500;
    let curY = -500;
    let visible = false;
    let isHoveringInteractive = false;
    let activeSurface: HTMLElement | null = null;

    const tick = () => {
      rafId = null;
      curX += (targetX - curX) * 0.32;
      curY += (targetY - curY) * 0.32;

      if (auraRef.current) {
        auraRef.current.style.opacity = visible ? '1' : '0';
        auraRef.current.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%) scale(${
          isHoveringInteractive ? 1.15 : 0.9
        })`;
      }

      if (reticleRef.current) {
        reticleRef.current.style.opacity = visible && isHoveringInteractive ? '1' : '0';
        reticleRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${
          isHoveringInteractive ? 1 : 0.4
        })`;
      }

      if (Math.abs(targetX - curX) > 0.4 || Math.abs(targetY - curY) > 0.4) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const el = e.target as HTMLElement | null;
      const surface = el?.closest(
        'button, a, [role="button"], [role="switch"], .togic-card, .togic-tile, tbody tr'
      ) as HTMLElement | null;

      isHoveringInteractive = Boolean(
        el?.closest('button:not(:disabled), a[href], [role="button"], [role="switch"], input, select, textarea, .togic-card')
      );

      if (activeSurface && activeSurface !== surface) {
        activeSurface.style.removeProperty('--mx');
        activeSurface.style.removeProperty('--my');
      }

      if (surface) {
        const rect = surface.getBoundingClientRect();
        surface.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        surface.style.setProperty('--my', `${e.clientY - rect.top}px`);
        activeSurface = surface;
      } else {
        activeSurface = null;
      }

      scheduleTick();
    };

    const handlePointerLeave = () => {
      visible = false;
      isHoveringInteractive = false;
      if (activeSurface) {
        activeSurface.style.removeProperty('--mx');
        activeSurface.style.removeProperty('--my');
        activeSurface = null;
      }
      scheduleTick();
    };

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    return () => {
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // 2. Global Tactile Click Pulse & Micro-Spark Bursts
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(
        'button, a, [role="button"], [role="switch"], label[for], summary, .togic-card'
      ) as HTMLElement | null;

      if (!interactive || interactive.hasAttribute('disabled')) return;
      if (interactive.getAttribute('aria-disabled') === 'true') return;

      const cls = interactive.className || '';
      let tone: ClickBurst['tone'] = 'neutral';
      if (cls.includes('emerald')) {
        tone = 'emerald';
      } else if (cls.includes('00A8E8') || cls.includes('cyan') || cls.includes('sky')) {
        tone = 'cyan';
      } else if (cls.includes('7C2AE8') || cls.includes('violet')) {
        tone = 'violet';
      }

      const isPrimary =
        tone === 'violet' ||
        tone === 'cyan' ||
        tone === 'emerald' ||
        interactive.dataset.burst === 'true';

      const id = nextId.current++;
      const x = e.clientX;
      const y = e.clientY;

      setBursts((prev) => [...prev.slice(-6), { id, x, y, tone, sparkle: isPrimary }]);

      if (e.pointerType === 'touch' && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(7);
        } catch {
          // ignore if blocked
        }
      }

      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 460);
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {/* Subtle Ambient Cursor Spotlight (Desktop Hover Only) */}
      <div
        ref={auraRef}
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="hidden md:block absolute top-0 left-0 w-52 h-52 rounded-full bg-[radial-gradient(circle,rgba(124,42,232,0.12)_0%,rgba(0,168,232,0.08)_42%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(0,168,232,0.16)_0%,rgba(124,42,232,0.12)_42%,transparent_72%)] transition-opacity duration-200"
      />

      {/* Precision Interactive Hover Ring */}
      <div
        ref={reticleRef}
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="hidden md:block absolute top-0 left-0 w-7 h-7 rounded-full border border-cyan-400/60 dark:border-cyan-300/70 shadow-[0_0_10px_rgba(0,168,232,0.35)] transition-opacity duration-150"
      />

      {/* Click Shockwave & Micro-Spark Bursts */}
      {bursts.map((burst) => {
        const style = TONE_STYLES[burst.tone];
        return (
          <div
            key={burst.id}
            style={{ left: burst.x, top: burst.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            <span
              className={`block w-11 h-11 rounded-full border-2 ${style.ring} togic-click-ring`}
            />
            <span
              className={`absolute inset-0 m-auto w-6 h-6 rounded-full ${style.inner} togic-click-core`}
            />
            {burst.sparkle &&
              SPARK_ANGLES.map((deg) => (
                <span
                  key={deg}
                  style={{ '--spark-angle': `${deg}deg` } as React.CSSProperties}
                  className={`absolute left-1/2 top-1/2 w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full ${style.spark} togic-click-spark`}
                />
              ))}
          </div>
        );
      })}
    </div>
  );
};
