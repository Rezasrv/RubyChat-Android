import React, { useEffect, useRef, useState } from 'react';
import cyrusPortraitUrl from '../assets/images/cyrus_great_portrait_1795864291549.jpg';

interface AppIntroOverlayProps {
  open: boolean;
  onFinish: () => void;
}

const RUBICHAT_LETTERS = ['R', 'U', 'B', 'I', 'C', 'H', 'A', 'T'];

const LETTER_INITIAL_OFFSETS = [
  { x: '-16px', y: '-18px', rot: '-24deg', delay: '0ms' },
  { x: '-10px', y: '18px', rot: '20deg', delay: '35ms' },
  { x: '-6px', y: '-22px', rot: '-16deg', delay: '70ms' },
  { x: '4px', y: '16px', rot: '24deg', delay: '105ms' },
  { x: '-4px', y: '-18px', rot: '-20deg', delay: '140ms' },
  { x: '8px', y: '20px', rot: '16deg', delay: '175ms' },
  { x: '14px', y: '-16px', rot: '-22deg', delay: '210ms' },
  { x: '18px', y: '14px', rot: '18deg', delay: '245ms' },
];

type IntroPhase = 'dot' | 'kinetic' | 'stars' | 'cyrus' | 'exit';

export const AppIntroOverlay: React.FC<AppIntroOverlayProps> = ({ open, onFinish }) => {
  const [phase, setPhase] = useState<IntroPhase>('dot');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(false);

  const handleComplete = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase('exit');
    window.setTimeout(() => {
      onFinish();
    }, 360);
  };

  useEffect(() => {
    if (!open) return;
    finishedRef.current = false;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let t1 = 0;
    let t2 = 0;
    let t3 = 0;
    let t4 = 0;
    let raf1 = 0;
    let raf2 = 0;

    if (prefersReducedMotion) {
      setPhase('cyrus');
      t4 = window.setTimeout(handleComplete, 2200);
      return () => window.clearTimeout(t4);
    }

    setPhase('dot');
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        t1 = window.setTimeout(() => setPhase('kinetic'), 360);
        t2 = window.setTimeout(() => setPhase('stars'), 1350);
        t3 = window.setTimeout(() => setPhase('cyrus'), 1950);
        t4 = window.setTimeout(handleComplete, 4500);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Starfield cosmic particles canvas matching the uploaded video
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const starCount = 190;
    const stars = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: i % 9 === 0 ? 1.65 : i % 3 === 0 ? 1.05 : 0.65,
      twinkleSpeed: 0.0018 + Math.random() * 0.0035,
      twinkleOffset: Math.random() * Math.PI * 2,
      driftY: (Math.random() - 0.5) * 0.00004,
      baseAlpha: 0.25 + Math.random() * 0.65,
    }));

    let rafId = 0;
    const render = (time: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        if (!prefersReducedMotion) {
          s.y = (s.y + s.driftY + 1) % 1;
        }
        const flicker = prefersReducedMotion
          ? 1
          : 0.5 + 0.5 * Math.sin(time * s.twinkleSpeed + s.twinkleOffset);
        const alpha = s.baseAlpha * flicker;
        ctx.fillStyle = `rgba(241, 245, 249, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [open]);

  if (!open) return null;

  const showStars = phase === 'stars' || phase === 'cyrus' || phase === 'exit';
  const showKinetic = phase === 'kinetic' || showStars;
  const showCyrus = phase === 'cyrus' || phase === 'exit';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="معرفی روبی‌چت"
      data-testid="app-intro-overlay"
      data-intro-phase={phase}
      dir="ltr"
      className={`fixed inset-0 z-[100] overflow-hidden bg-[#040406] text-white select-none flex flex-col justify-between transition-opacity duration-300 ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Radial Obsidian Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.10) 0%, rgba(15,23,42,0.22) 32%, rgba(4,4,6,1) 74%)',
        }}
      />

      {/* Starry Cosmic Sky Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full transition-opacity duration-700 ${
          showStars ? 'opacity-95' : 'opacity-0'
        }`}
      />

      {/* Top Minimal Header Bar */}
      <div
        className={`relative z-20 px-5 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between transition-all duration-500 ${
          showCyrus ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        <div className="flex items-center gap-2 text-[11px] font-black tracking-[0.22em] text-white/85 uppercase">
          <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]" />
          <span>RUBICHAT</span>
        </div>

        <button
          type="button"
          dir="rtl"
          data-testid="intro-skip-btn"
          onClick={handleComplete}
          className="min-h-[44px] px-4 rounded-full border border-white/15 bg-white/[0.08] hover:bg-white/15 backdrop-blur-md text-xs font-bold text-white/90 hover:text-white cursor-pointer transition-colors"
        >
          ورود سریع
        </button>
      </div>

      {/* Main Center Stage */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4">
        {/* Phase 1: Glowing Center Dot */}
        {phase === 'dot' && (
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white shadow-[0_0_44px_rgba(255,255,255,0.95)]"
          />
        )}

        {/* Phase 3: Cyrus the Great Portrait Rising Above RUBICHAT */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 w-[235px] sm:w-[300px] md:w-[330px] aspect-[3/4] flex items-center justify-center transition-all duration-700 ease-out ${
            showCyrus ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'
          }`}
        >
          <img
            src={cyrusPortraitUrl}
            alt="کوروش بزرگ هخامنشی"
            data-testid="intro-cyrus-portrait"
            className="w-full h-full object-cover object-top contrast-115 brightness-110"
            style={{
              WebkitMaskImage:
                'radial-gradient(ellipse 76% 78% at 50% 42%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.72) 68%, rgba(0,0,0,0) 92%)',
              maskImage:
                'radial-gradient(ellipse 76% 78% at 50% 42%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.72) 68%, rgba(0,0,0,0) 92%)',
            }}
          />
          {/* Subtle Obsidian Lower Fade Behind Wordmark */}
          <div
            className="absolute inset-x-0 bottom-0 h-28"
            style={{
              background: 'linear-gradient(180deg, rgba(4,4,6,0) 0%, rgba(4,4,6,0.92) 85%, #040406 100%)',
            }}
          />
        </div>

        {/* Phase 2 & 3 Foreground Typography: Kinetic RUBICHAT */}
        <div
          className={`relative z-20 flex flex-col items-center text-center transition-all duration-700 ${
            showCyrus ? 'translate-y-32 sm:translate-y-36' : 'translate-y-0'
          } ${showKinetic ? 'opacity-100' : 'opacity-0'}`}
        >
          <h1
            data-testid="intro-brand-wordmark"
            style={{
              textShadow:
                '0 2px 26px rgba(255,255,255,0.28), 0 12px 36px rgba(0,0,0,0.96)',
            }}
            className="flex items-center justify-center font-black tracking-[-0.03em] text-[48px] sm:text-[80px] md:text-[102px] leading-none uppercase text-slate-50"
          >
            {RUBICHAT_LETTERS.map((ch, idx) => {
              const offset = LETTER_INITIAL_OFFSETS[idx];
              return (
                <span
                  key={`${ch}-${idx}`}
                  style={
                    {
                      '--kx': offset.x,
                      '--ky': offset.y,
                      '--krot': offset.rot,
                      animationDelay: offset.delay,
                    } as React.CSSProperties
                  }
                  className={showKinetic ? 'inline-block animate-intro-letter-in text-slate-50' : 'inline-block opacity-0'}
                >
                  {ch}
                </span>
              );
            })}
          </h1>

          {/* Subtitle Aligned Under RUBICHAT */}
          <div
            className={`mt-2 sm:mt-3 w-full flex flex-wrap items-center justify-center sm:justify-between gap-3 px-1 text-[11px] sm:text-xs font-medium tracking-wide text-slate-200 transition-all duration-700 ${
              phase === 'stars' || showCyrus ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            <span className="text-white font-semibold">
              Iranian Smart Messenger
            </span>
            <span dir="rtl" className="text-slate-300 font-bold">
              روبی‌چت · شکوه تمدن و ارتباط هوشمند
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Minimal Progress Line + Skip Fallback for Early Phases */}
      <div className="relative z-20 px-6 pb-6 flex items-center justify-between gap-4">
        <div className="flex-1 max-w-xs mx-auto h-0.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-white/50 via-white to-slate-300 animate-intro-progress" />
        </div>
        {!showCyrus && (
          <button
            type="button"
            dir="rtl"
            onClick={handleComplete}
            className="min-h-[40px] px-3 rounded-xl text-[11px] font-bold text-white/60 hover:text-white cursor-pointer"
          >
            رد کردن
          </button>
        )}
      </div>
    </div>
  );
};
