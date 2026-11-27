import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';

interface ScrollShowcaseProps {
  onColorProgressChange?: (colorAmount: number) => void;
}

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

function easeOutQuint(t: number) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 5);
}

function easeInOutCubic(t: number) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutExpo(t: number) {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function ScrollShowcase({ onColorProgressChange }: ScrollShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number>(0);

  // Preload both portraits
  useEffect(() => {
    ['/hero-portrait-no-hp.jpg', '/hero-portrait.jpg'].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const handleScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = el.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
      setProgress(scrolled / scrollable);
    });
  }, []);

  useEffect(() => {
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [handleScroll]);

  /* PHASE TIMELINE:
   * 0.00 -> 0.08 : Silence. No-headphones portrait in grayscale.
   * 0.08 -> 0.38 : Headphone reveal via expanding radial mask at ear area.
   * 0.38 -> 0.65 : Color bloom from grayscale to wine-red/crimson/gold.
   * 0.50 -> 0.78 : Kinetic typography rises from below into left & right edges.
   * > 1.00       : Sticky frame unpins and scrolls off cleanly as user scrolls down.
   */

  const revealRaw = clamp01((progress - 0.08) / 0.30);
  const revealEased = easeOutExpo(revealRaw);
  const maskRadius = revealEased * 160;

  const hpPortraitOpacity = easeInOutCubic(clamp01((progress - 0.08) / 0.18));

  const pulseRaw = clamp01((progress - 0.28) / 0.08);
  const pulseDown = clamp01((progress - 0.36) / 0.06);
  const brightnessPulse = 1 + Math.sin(pulseRaw * Math.PI) * 0.15 * (1 - pulseDown);

  const scaleRaw = clamp01((progress - 0.26) / 0.12);
  const scalePulse = 1 + Math.sin(scaleRaw * Math.PI) * 0.012;

  const colorAmount = easeInOutCubic(clamp01((progress - 0.38) / 0.27));

  useEffect(() => {
    onColorProgressChange?.(colorAmount);
  }, [colorAmount, onColorProgressChange]);

  const leftTextReveal = easeOutQuint(clamp01((progress - 0.50) / 0.22));
  const rightTextReveal = easeOutQuint(clamp01((progress - 0.56) / 0.22));
  const sublineReveal = easeOutQuint(clamp01((progress - 0.60) / 0.22));

  const headerVisible = colorAmount > 0.75;
  const bgParallaxY = progress * -24;
  const glowIntensity = easeInOutCubic(clamp01((progress - 0.30) / 0.35));

  const maskCenterX = 48;
  const maskCenterY = 28;

  return (
    <section
      ref={containerRef}
      className="relative h-[360vh] bg-[#0D0507]"
      aria-label="EchoSense cinematic scroll narrative"
    >
      <div
        className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center"
        style={{
          filter: `grayscale(${1 - colorAmount})`,
        }}
      >
        {/* Top Plain-Text Header inside Sticky Frame — appears when colored up and scrolls away with hero */}
        <header
          className={`absolute top-0 inset-x-0 z-30 transition-opacity duration-700 ${
            headerVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="relative w-full px-5 sm:px-8 h-16 flex items-center justify-between">
            {/* Extreme Left Corner: Login & Explore */}
            <nav className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm">
              <Link to="/login" className="text-white/90 hover:text-[#D4AF37] transition-colors">
                Login
              </Link>
              <Link
                to="/register"
                className="font-semibold text-[#D4AF37] hover:text-[#F3DC8B] transition-colors"
              >
                Explore
              </Link>
            </nav>

            {/* Center: EchoSense in the Middle of the Page */}
            <Link
              to="/"
              className="sm:absolute sm:left-1/2 sm:-translate-x-1/2 font-semibold text-xs sm:text-sm tracking-[0.26em] uppercase text-white hover:text-[#F3DC8B] transition-colors"
            >
              EchoSense
            </Link>
          </div>
        </header>

        {/* Ambient Wine-Red & Crimson Backdrop Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: `translateY(${bgParallaxY}px)`,
            background:
              'radial-gradient(ellipse at 62% 46%, rgba(185, 22, 53, 0.85) 0%, rgba(102, 11, 30, 0.78) 42%, rgba(28, 4, 9, 0.96) 80%, #0D0507 100%)',
          }}
        />

        {/* Crimson connection bloom */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: glowIntensity * 0.4,
            background: `radial-gradient(ellipse at ${maskCenterX}% ${maskCenterY}%, rgba(200, 29, 59, 0.6) 0%, rgba(140, 15, 35, 0.3) 30%, transparent 65%)`,
          }}
        />

        {/* Subtle Gold Specular Ambient Wash */}
        <div
          className="absolute right-[12%] top-[18%] w-[36vw] h-[36vw] rounded-full blur-[130px] pointer-events-none"
          style={{
            opacity: colorAmount * 0.26,
            background: 'radial-gradient(circle, rgba(212, 175, 55, 0.45) 0%, transparent 70%)',
          }}
        />

        {/* Stationary Centered Portrait Layers */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
          <img
            src="/hero-portrait-no-hp.jpg"
            alt="EchoSense listener in quiet anticipation"
            className="absolute inset-0 w-full h-full object-cover object-center"
            style={{
              transform: `scale(${scalePulse})`,
              filter: `brightness(${brightnessPulse})`,
            }}
            draggable={false}
          />

          <img
            src="/hero-portrait.jpg"
            alt="EchoSense listener wearing glossy black and gold headphones"
            className="absolute inset-0 w-full h-full object-cover object-center"
            style={{
              opacity: hpPortraitOpacity,
              transform: `scale(${scalePulse})`,
              filter: `brightness(${brightnessPulse})`,
              maskImage: `radial-gradient(circle at ${maskCenterX}% ${maskCenterY}%, black ${maskRadius * 0.6}%, transparent ${maskRadius}%)`,
              WebkitMaskImage: `radial-gradient(circle at ${maskCenterX}% ${maskCenterY}%, black ${maskRadius * 0.6}%, transparent ${maskRadius}%)`,
            }}
            draggable={false}
          />
        </div>

        {/* Dark Maroon Vignette for Contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#1A0408]/65 via-transparent to-[#2D060D]/55 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D0507]/60 via-transparent to-[#0D0507]/35 pointer-events-none" />
        {/* Seamless bottom fade to solid #0D0507 so there is no hard horizontal seam into the next section */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0D0507] via-[#0D0507]/70 to-transparent pointer-events-none" />

        {/* Plain Text Scroll Prompt */}
        <div
          className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 text-center pointer-events-none"
          style={{ opacity: clamp01(1 - progress / 0.12) }}
        >
          <p className="text-xs sm:text-sm uppercase tracking-[0.35em] text-white/65">
            Scroll to awaken sound
          </p>
        </div>

        {/* Pure Plain-Text Kinetic Typography Pulled Toward Extreme Edges */}
        <div className="relative z-10 w-full h-full px-5 sm:px-8 flex items-center pointer-events-none">
          <div className="w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            {/* Extreme Left Edge: Feel + Supporting Copy */}
            <div
              className="space-y-4 max-w-xs sm:max-w-sm"
              style={{
                opacity: leftTextReveal,
                transform: `translateY(${(1 - leftTextReveal) * 110}px)`,
                filter: `blur(${((1 - leftTextReveal) * 8).toFixed(1)}px)`,
              }}
            >
              <h1 className="text-6xl sm:text-8xl lg:text-[7.5rem] font-extrabold tracking-tight text-white leading-none">
                Feel
              </h1>
              <p
                className="text-base sm:text-lg lg:text-xl text-[#F2E6EA] leading-relaxed font-normal"
                style={{
                  opacity: sublineReveal,
                  transform: `translateY(${(1 - sublineReveal) * 36}px)`,
                  filter: `blur(${((1 - sublineReveal) * 5).toFixed(1)}px)`,
                }}
              >
                High-end audio performance in a refined form. Designed to elevate every moment.
              </p>
            </div>

            {/* Extreme Right Edge: Sound */}
            <div
              className="self-end md:self-auto"
              style={{
                opacity: rightTextReveal,
                transform: `translateY(${(1 - rightTextReveal) * 110}px)`,
                filter: `blur(${((1 - rightTextReveal) * 8).toFixed(1)}px)`,
              }}
            >
              <span className="text-6xl sm:text-8xl lg:text-[7.5rem] font-extrabold tracking-tight leading-none bg-gradient-to-b from-white via-[#F7ECEF] to-[#D4AF37] bg-clip-text text-transparent">
                Sound
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
