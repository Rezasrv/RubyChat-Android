import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react';
import gateDoorsImg from '../assets/images/achaemenid_gate_doors_1795953543398.jpg';
import persepolisVistaImg from '../assets/images/persepolis_palace_vista_1795953543127.jpg';
import rockInscriptionImg from '../assets/images/cyrus_rock_inscription_1795953544911.jpg';
import royalStatuesImg from '../assets/images/achaemenid_royal_statues_1795953545747.jpg';
import cyrusCylinderImg from '../assets/images/cyrus_cylinder_pasargadae_1795953545374.jpg';
import cyrusEmperorImg from '../assets/images/cyrus_emperor_realistic_1795953546004.jpg';
import cyrusPortraitImg from '../assets/images/cyrus_great_portrait_1795864291549.jpg';
import {
  ACHAEMENID_SLIDES,
  clampAchaemenidSlideIndex,
  computeAchaemenidProgressPercent,
  getNextAchaemenidSlideIndex,
  getPrevAchaemenidSlideIndex,
  type AchaemenidSlideImageKey,
} from '../utils/achaemenidSlidesLogic';
import { toPersianDigits } from '../utils/chatLogic';

const SLIDE_IMAGE_MAP: Record<AchaemenidSlideImageKey, string> = {
  gate_doors: gateDoorsImg,
  persepolis_vista: persepolisVistaImg,
  rock_inscription: rockInscriptionImg,
  royal_statues: royalStatuesImg,
  cyrus_cylinder: cyrusCylinderImg,
  cyrus_emperor: cyrusEmperorImg,
  cyrus_portrait: cyrusPortraitImg,
};

interface AchaemenidPresentationOverlayProps {
  open: boolean;
  onFinish: () => void;
}

const FaravaharLotusEmblem: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg
    viewBox="0 0 120 80"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <circle cx="60" cy="36" r="14" stroke="currentColor" strokeWidth="2.2" />
    <circle cx="60" cy="36" r="7" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M44 36 C32 24, 16 20, 6 24 C14 31, 24 36, 44 38 M76 36 C88 24, 104 20, 114 24 C106 31, 96 36, 76 38"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M44 42 C30 37, 18 36, 10 40 C20 45, 32 46, 45 45 M76 42 C90 37, 102 36, 110 40 C100 45, 88 46, 75 45"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M52 50 L46 68 M60 50 L60 72 M68 50 L74 68"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

const FlutedAchaemenidColumn: React.FC<{ side: 'right' | 'left' }> = ({ side }) => (
  <div
    aria-hidden="true"
    className={`hidden md:flex flex-col items-center justify-between w-14 lg:w-16 shrink-0 py-2 select-none opacity-85 ${
      side === 'right' ? 'pl-2' : 'pr-2'
    }`}
  >
    <div className="w-12 h-5 rounded-t-md bg-gradient-to-b from-amber-700/80 to-stone-700/90 border border-amber-500/40" />
    <div className="w-9 h-4 bg-gradient-to-b from-stone-400 to-stone-600 border-x border-amber-500/30" />
    <div
      className="flex-1 w-8 border-x border-amber-700/40"
      style={{
        backgroundImage:
          'repeating-linear-gradient(90deg, #b89f78 0px, #d8c7a8 4px, #8c7351 7px, #b89f78 10px)',
      }}
    />
    <div className="w-11 h-4 bg-gradient-to-t from-stone-700 to-stone-500 rounded-b-sm border border-amber-500/35" />
    <div className="w-14 h-3 bg-stone-800 rounded-sm" />
  </div>
);

export const AchaemenidPresentationOverlay: React.FC<AchaemenidPresentationOverlayProps> = ({
  open,
  onFinish,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [doorsParted, setDoorsParted] = useState(false);
  const finishedRef = useRef(false);

  const safeFinish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  };

  // Preload all 7 exhibition images immediately when mounted
  useEffect(() => {
    if (!open || typeof Image === 'undefined') return;
    Object.values(SLIDE_IMAGE_MAP).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [open]);

  // Reset state whenever opened
  useEffect(() => {
    if (!open) return;
    finishedRef.current = false;
    setSlideIndex(0);
    setIsPaused(false);
    setDoorsParted(false);
    const doorTimer = window.setTimeout(() => setDoorsParted(true), 520);
    return () => window.clearTimeout(doorTimer);
  }, [open]);

  const activeSlide = useMemo(
    () => ACHAEMENID_SLIDES[clampAchaemenidSlideIndex(slideIndex)],
    [slideIndex]
  );

  // Auto-advance timer matching the PowerPoint presentation pacing
  useEffect(() => {
    if (!open || isPaused) return;
    const isLastSlide = slideIndex >= ACHAEMENID_SLIDES.length - 1;
    // Let the user admire the finale slide comfortably, or finish smoothly after durationMs
    const timer = window.setTimeout(() => {
      if (isLastSlide) {
        safeFinish();
      } else {
        setSlideIndex((prev) => getNextAchaemenidSlideIndex(prev).nextIndex);
      }
    }, activeSlide.durationMs);
    return () => window.clearTimeout(timer);
  }, [open, isPaused, slideIndex, activeSlide.durationMs]);

  // Keyboard navigation (Escape to skip, Left/Right arrows in RTL)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        safeFinish();
      } else if (e.key === 'ArrowLeft') {
        const next = getNextAchaemenidSlideIndex(slideIndex);
        if (next.completed) {
          safeFinish();
        } else {
          setSlideIndex(next.nextIndex);
        }
      } else if (e.key === 'ArrowRight') {
        setSlideIndex((prev) => getPrevAchaemenidSlideIndex(prev));
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, slideIndex]);

  if (!open) return null;

  const progressPct = computeAchaemenidProgressPercent(slideIndex);
  const isDarkThemeSlide =
    activeSlide.layout === 'doors_portal' ||
    activeSlide.layout === 'museum_statues' ||
    activeSlide.layout === 'cyrus_chiaroscuro';

  const primaryImage = SLIDE_IMAGE_MAP[activeSlide.imageKey];
  const accentImage = activeSlide.accentImageKey
    ? SLIDE_IMAGE_MAP[activeSlide.accentImageKey]
    : undefined;

  const backdropStyle =
    activeSlide.layout === 'museum_statues'
      ? 'bg-[#2B0A0D] text-[#FBF6EE]'
      : activeSlide.layout === 'cyrus_chiaroscuro' || activeSlide.layout === 'doors_portal'
        ? 'bg-[#080707] text-[#FBF6EE]'
        : 'bg-[#F3ECE0] text-[#1E1915]';

  const handleNext = () => {
    const res = getNextAchaemenidSlideIndex(slideIndex);
    if (res.completed) {
      safeFinish();
    } else {
      setSlideIndex(res.nextIndex);
    }
  };

  const handlePrev = () => {
    setSlideIndex((prev) => getPrevAchaemenidSlideIndex(prev));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="نمایش تاریخی هخامنشیان و کوروش بزرگ"
      data-testid="achaemenid-presentation-overlay"
      data-slide-id={activeSlide.id}
      data-slide-index={slideIndex}
      dir="rtl"
      className={`fixed inset-0 z-[195] flex flex-col justify-between overflow-hidden transition-colors duration-700 ${backdropStyle}`}
    >
      {/* Top Exhibition Progress Rail */}
      <div className="absolute top-0 inset-x-0 h-1 bg-black/15 z-30">
        <div
          className="h-full bg-amber-500 transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Clean Header Bar */}
      <header
        data-solid-header="true"
        className={`relative z-20 px-4 sm:px-8 pt-4 pb-2.5 flex items-center justify-between gap-4 shrink-0 ${
          isDarkThemeSlide ? 'bg-transparent text-white' : 'bg-transparent text-stone-900'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm sm:text-base font-black tracking-tight whitespace-nowrap">
            روبی‌چت
          </span>
          <span aria-hidden="true" className="opacity-35">
            ·
          </span>
          <span
            className={`text-xs font-semibold truncate ${
              isDarkThemeSlide ? 'text-amber-200/85' : 'text-stone-600'
            }`}
          >
            {activeSlide.eraLabel}
          </span>
          <span
            className={`hidden sm:inline text-xs font-mono tabular-nums ${
              isDarkThemeSlide ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            {activeSlide.indexNumberFa} / {toPersianDigits(ACHAEMENID_SLIDES.length)}
          </span>
        </div>

        <button
          type="button"
          data-testid="presentation-skip-btn"
          onClick={safeFinish}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            isDarkThemeSlide
              ? 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
              : 'bg-stone-900 hover:bg-stone-800 text-stone-50'
          }`}
        >
          <span>رد کردن</span>
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Main Slide Canvas (Keyed for crisp PowerPoint transition per slide) */}
      <main className="relative z-10 flex-1 min-h-0 flex items-start lg:items-center justify-center px-4 sm:px-8 py-2 overflow-y-auto">
        <div
          key={activeSlide.id}
          className="w-full max-w-6xl mx-auto my-auto animate-achaemenid-slide-enter"
        >
          {/* SLIDE 1: Monumental Persepolis Doors Parting */}
          {activeSlide.layout === 'doors_portal' && (
            <div className="relative rounded-3xl overflow-hidden border border-amber-500/25 bg-black shadow-2xl min-h-[440px] sm:min-h-[540px] flex items-center justify-center">
              {/* Revealed Golden Persepolis Backdrop */}
              <img
                src={primaryImage}
                alt={activeSlide.imageAlt}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[2200ms] ease-out ${
                  doorsParted ? 'scale-105 opacity-70' : 'scale-100 opacity-90'
                }`}
              />
              {/* Animated Parting Left/Right Bronze Doors */}
              <div
                aria-hidden="true"
                className={`absolute inset-y-0 right-0 w-1/2 overflow-hidden transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] z-10 border-l border-amber-400/35 ${
                  doorsParted ? 'translate-x-[76%] opacity-45' : 'translate-x-0 opacity-95'
                }`}
              >
                <img
                  src={primaryImage}
                  alt=""
                  className="w-[200%] max-w-none h-full object-cover object-right brightness-90"
                />
              </div>
              <div
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-1/2 overflow-hidden transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] z-10 border-r border-amber-400/35 ${
                  doorsParted ? '-translate-x-[76%] opacity-45' : 'translate-x-0 opacity-95'
                }`}
              >
                <img
                  src={primaryImage}
                  alt=""
                  className="w-[200%] max-w-none h-full object-cover object-left brightness-90 -translate-x-1/2"
                />
              </div>

              {/* Scrim & Royal Exhibition Title */}
              <div className="relative z-20 max-w-2xl mx-auto px-6 py-8 sm:py-12 text-center bg-black/68 backdrop-blur-md rounded-2xl border border-amber-400/25 shadow-2xl m-4">
                <FaravaharLotusEmblem className="w-16 h-11 mx-auto mb-3 text-amber-300" />
                <p className="text-xs font-bold tracking-wide text-amber-300 mb-2">
                  {activeSlide.eraLabel}
                </p>
                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-stone-50 leading-tight [text-wrap:balance]">
                  {activeSlide.title}
                </h1>
                <p className="mt-3 text-sm sm:text-base font-medium text-amber-100/90">
                  {activeSlide.subtitle}
                </p>
                <p className="mt-4 text-xs sm:text-sm leading-relaxed text-stone-200 max-w-xl mx-auto">
                  {activeSlide.body}
                </p>
              </div>
            </div>
          )}

          {/* SLIDE 2: Hero Empire Split (Cyrus Bust + Sweeping Persepolis Vista) */}
          {activeSlide.layout === 'hero_empire' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-[#FAF6EE] border border-stone-300/80 rounded-3xl p-4 sm:p-6 shadow-xl">
              <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                <div className="relative rounded-2xl overflow-hidden border border-stone-300/70 aspect-[16/9]">
                  <img
                    src={primaryImage}
                    alt={activeSlide.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute bottom-4 right-4 left-4 text-right">
                    <h2 className="text-xl sm:text-3xl font-black text-white leading-snug">
                      {activeSlide.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-amber-200 font-medium mt-1">
                      {activeSlide.subtitle}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 px-1">
                  <p className="text-sm sm:text-base leading-loose text-stone-800">
                    {activeSlide.body}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-200">
                    {activeSlide.highlights.map((h) => (
                      <div key={h.label} className="text-xs">
                        <span className="font-extrabold text-amber-900 block">{h.label}</span>
                        <span className="text-stone-600">{h.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col">
                <div className="relative flex-1 min-h-[260px] rounded-2xl overflow-hidden border border-stone-300 bg-stone-950">
                  <img
                    src={accentImage || primaryImage}
                    alt={activeSlide.accentImageAlt || activeSlide.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <p className="absolute bottom-3 right-3 left-3 text-xs font-bold text-amber-100">
                    چهره بازسازی‌شده واقع‌گرایانه کوروش بزرگ · بنیان‌گذار شاهنشاهی هخامنشی
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 3: Rock Cuneiform & Parchment Document */}
          {activeSlide.layout === 'rock_cuneiform' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-[#EDE4D3] border border-amber-900/20 rounded-3xl p-4 sm:p-7 shadow-xl">
              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-amber-900 mb-2">
                    {activeSlide.eraLabel}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-stone-900 leading-snug [text-wrap:balance]">
                    {activeSlide.title}
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-stone-600 mt-2">
                    {activeSlide.subtitle}
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF6EE] border border-amber-900/20 shadow-sm space-y-3">
                  <p className="text-sm leading-relaxed text-stone-800">
                    {activeSlide.body}
                  </p>
                  {activeSlide.secondaryBody && (
                    <p className="pt-3 border-t border-stone-200 text-xs sm:text-sm font-semibold italic text-amber-950 leading-relaxed">
                      {activeSlide.secondaryBody}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-amber-900/15">
                  {activeSlide.highlights.map((h) => (
                    <div key={h.label}>
                      <span className="font-extrabold text-stone-900 block">{h.label}</span>
                      <span className="text-stone-600">{h.detail}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col">
                <div className="relative flex-1 min-h-[260px] rounded-2xl overflow-hidden border border-amber-900/25 shadow-lg">
                  <img
                    src={primaryImage}
                    alt={activeSlide.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent text-xs text-amber-100 font-medium">
                    سنگ‌نبشته خط میخی پارسی باستان و نقش‌برجسته صخره‌ای
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 4: Deep Crimson Museum Hall — Statues & Sculptures */}
          {activeSlide.layout === 'museum_statues' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#3A0E13] border border-amber-400/20 rounded-3xl p-4 sm:p-8 shadow-2xl">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs font-bold text-amber-300">
                  {activeSlide.eraLabel}
                </p>
                <h2 className="text-2xl sm:text-4xl font-black text-stone-50 leading-tight [text-wrap:balance]">
                  {activeSlide.title}
                </h2>
                <p className="text-sm font-medium text-amber-100/85">
                  {activeSlide.subtitle}
                </p>
                <div className="pt-3 border-t border-white/15">
                  <p className="text-sm leading-loose text-stone-200">
                    {activeSlide.body}
                  </p>
                </div>
                <div className="space-y-2 pt-2">
                  {activeSlide.highlights.map((h) => (
                    <div key={h.label} className="text-xs text-stone-300">
                      <span className="font-extrabold text-amber-300">{h.label}: </span>
                      <span>{h.detail}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="relative rounded-2xl overflow-hidden border border-amber-300/25 bg-black shadow-2xl aspect-[4/3]">
                  <img
                    src={primaryImage}
                    alt={activeSlide.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: Royal Guardians & Winged Faravahar */}
          {activeSlide.layout === 'royal_guardians' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#FAF6EE] border border-stone-300 rounded-3xl p-5 sm:p-8 shadow-xl">
              <div className="lg:col-span-6">
                <div className="relative rounded-2xl overflow-hidden border border-stone-300 bg-stone-950 aspect-[4/3] shadow-lg">
                  <img
                    src={primaryImage}
                    alt={activeSlide.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-3 text-amber-800">
                  <FaravaharLotusEmblem className="w-12 h-8 shrink-0" />
                  <span className="text-xs font-bold">{activeSlide.eraLabel}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-stone-900 leading-snug">
                  {activeSlide.title}
                </h2>
                <p className="text-sm font-semibold text-amber-900">{activeSlide.subtitle}</p>
                <p className="text-sm sm:text-base leading-loose text-stone-700">
                  {activeSlide.body}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-stone-200">
                  {activeSlide.highlights.map((h) => (
                    <div key={h.label} className="text-xs">
                      <span className="font-extrabold text-stone-900 block">{h.label}</span>
                      <span className="text-stone-600">{h.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 6: Flanked Apadana Columns — How Persepolis & Empire Took Shape */}
          {activeSlide.layout === 'empire_columns' && (
            <div className="flex items-stretch gap-3 sm:gap-5 bg-[#EDE4D3] border border-amber-900/25 rounded-3xl p-4 sm:p-6 shadow-xl">
              <FlutedAchaemenidColumn side="right" />
              <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-6 space-y-3">
                  <p className="text-xs font-bold text-amber-900">{activeSlide.eraLabel}</p>
                  <h2 className="text-xl sm:text-3xl font-black text-stone-900 leading-snug [text-wrap:balance]">
                    {activeSlide.title}
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-stone-700">
                    {activeSlide.subtitle}
                  </p>
                  <div className="p-4 rounded-2xl bg-[#FAF6EE] border border-amber-900/15 space-y-2.5 text-xs sm:text-sm leading-relaxed text-stone-800">
                    <p>{activeSlide.body}</p>
                    {activeSlide.secondaryBody && (
                      <p className="pt-2 border-t border-stone-200 text-stone-700">
                        {activeSlide.secondaryBody}
                      </p>
                    )}
                  </div>
                </div>
                <div className="lg:col-span-6 space-y-3">
                  <div className="rounded-2xl overflow-hidden border border-amber-900/25 aspect-[16/10] shadow-md">
                    <img
                      src={primaryImage}
                      alt={activeSlide.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs px-1">
                    {activeSlide.highlights.map((h) => (
                      <div key={h.label}>
                        <span className="font-extrabold text-stone-900 block">{h.label}</span>
                        <span className="text-stone-600">{h.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <FlutedAchaemenidColumn side="left" />
            </div>
          )}

          {/* SLIDE 7: Chiaroscuro Cyrus the Great */}
          {activeSlide.layout === 'cyrus_chiaroscuro' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-center bg-[#060606] border border-amber-500/25 rounded-3xl p-4 sm:p-8 shadow-2xl">
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-[230px] sm:max-w-[340px] aspect-[3/4] rounded-2xl overflow-hidden border border-amber-500/20 bg-black shadow-2xl">
                  <img
                    src={primaryImage}
                    alt={activeSlide.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-bold text-amber-400">{activeSlide.eraLabel}</p>
                <h2 className="text-2xl sm:text-4xl font-black text-amber-50 leading-tight [text-wrap:balance]">
                  {activeSlide.title}
                </h2>
                <p className="text-sm sm:text-base italic font-semibold text-amber-200/90">
                  {activeSlide.subtitle}
                </p>
                <div className="pt-3 border-t border-white/15">
                  <p className="text-sm sm:text-base leading-loose text-stone-200">
                    {activeSlide.body}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {activeSlide.highlights.map((h) => (
                    <div key={h.label} className="text-xs">
                      <span className="font-extrabold text-amber-300 block">{h.label}</span>
                      <span className="text-stone-300">{h.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 8: Cyrus Cylinder, Pasargadae & "به روبی‌چت خوش آمدید" Finale */}
          {activeSlide.layout === 'pasargadae_welcome' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#FAF6EE] border border-amber-800/25 rounded-3xl p-4 sm:p-7 shadow-2xl">
              <div className="lg:col-span-6">
                <div className="relative rounded-2xl overflow-hidden border border-amber-800/25 aspect-[16/10] shadow-lg">
                  <img
                    src={primaryImage}
                    alt={activeSlide.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <p className="absolute bottom-3 right-3 left-3 text-xs font-bold text-amber-100">
                    منشور حقوق بشر کوروش کبیر و آرامگاه جاودان پاسارگاد
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div
                  data-testid="presentation-welcome-banner"
                  className="py-3 px-4 rounded-2xl bg-stone-950 text-amber-200 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                    <span className="text-base sm:text-xl font-black text-white">
                      {activeSlide.welcomeBanner}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-amber-300 whitespace-nowrap">
                    میراث ایران باستان
                  </span>
                </div>

                <h2 className="text-xl sm:text-3xl font-black text-stone-900 leading-snug">
                  {activeSlide.title}
                </h2>
                <p className="text-sm leading-relaxed text-stone-800">{activeSlide.body}</p>
                {activeSlide.secondaryBody && (
                  <p className="text-xs sm:text-sm leading-relaxed text-stone-600 pt-2 border-t border-stone-200">
                    {activeSlide.secondaryBody}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    data-testid="presentation-enter-app-btn"
                    onClick={safeFinish}
                    className="min-h-[46px] px-6 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 text-white text-sm font-black shadow-lg transition-colors cursor-pointer"
                  >
                    ورود به روبی‌چت
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer Navigation Controls */}
      <footer className="relative z-20 px-4 sm:px-8 pb-4 pt-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="presentation-prev-btn"
            onClick={handlePrev}
            disabled={slideIndex === 0}
            aria-label="صفحه قبلی"
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isDarkThemeSlide
                ? 'bg-white/10 hover:bg-white/20 text-white'
                : 'bg-stone-200/80 hover:bg-stone-300 text-stone-900'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
            <span>قبلی</span>
          </button>

          <button
            type="button"
            data-testid="presentation-pause-btn"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'ادامه پخش خودکار' : 'توقف موقت'}
            className={`min-h-[42px] min-w-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              isDarkThemeSlide
                ? 'bg-white/10 hover:bg-white/20 text-white'
                : 'bg-stone-200/80 hover:bg-stone-300 text-stone-900'
            }`}
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            <span className="hidden sm:inline">{isPaused ? 'پخش' : 'توقف'}</span>
          </button>

          <button
            type="button"
            data-testid="presentation-next-btn"
            onClick={handleNext}
            aria-label={slideIndex >= ACHAEMENID_SLIDES.length - 1 ? 'پایان و ورود' : 'صفحه بعدی'}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
              isDarkThemeSlide
                ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                : 'bg-stone-950 hover:bg-stone-800 text-white'
            }`}
          >
            <span>
              {slideIndex >= ACHAEMENID_SLIDES.length - 1 ? 'ورود به برنامه' : 'بعدی'}
            </span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Slide Dots */}
        <div className="flex items-center gap-1.5" role="tablist" aria-label="انتخاب صفحه معرفی">
          {ACHAEMENID_SLIDES.map((s, idx) => {
            const active = idx === slideIndex;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`اسلاید ${toPersianDigits(idx + 1)}: ${s.title}`}
                onClick={() => setSlideIndex(idx)}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  active
                    ? 'w-7 bg-amber-500'
                    : isDarkThemeSlide
                      ? 'w-2.5 bg-white/30 hover:bg-white/55'
                      : 'w-2.5 bg-stone-400 hover:bg-stone-600'
                }`}
              />
            );
          })}
        </div>
      </footer>
    </div>
  );
};
