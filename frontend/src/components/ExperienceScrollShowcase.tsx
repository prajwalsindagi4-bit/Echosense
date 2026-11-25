import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Activity,
  AudioLines,
  Bell,
  ShieldCheck,
  VolumeX,
  History,
} from 'lucide-react';
import { Headphone3DCanvas } from '@/components/Headphone3DCanvas';

interface ExperienceItem {
  number: string;
  title: string;
  description: string;
  icon: typeof Activity;
}

const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    number: '01',
    title: 'Real-Time Sound Detection',
    description:
      'EchoSense identifies important household and environmental sounds as they happen, including doorbells, alarms, baby cries, and appliance alerts.',
    icon: Activity,
  },
  {
    number: '02',
    title: 'Personal Sound Library',
    description:
      'Teach EchoSense the sounds unique to your home or workspace. Record and label custom sounds for detection that fits your daily routine.',
    icon: AudioLines,
  },
  {
    number: '03',
    title: 'Smart Notifications',
    description:
      'Choose how you want to be notified: desktop alerts, subtle sound cues, or automatic media controls when a recognised sound is detected.',
    icon: Bell,
  },
  {
    number: '04',
    title: 'Local-First Privacy',
    description:
      'Audio analysis happens directly on your device. Your recordings and sound data stay private, with no unnecessary cloud processing.',
    icon: ShieldCheck,
  },
  {
    number: '05',
    title: 'Media Ducking',
    description:
      'EchoSense can lower or pause your music, video, or calls when an important sound is detected, so you never miss what matters.',
    icon: VolumeX,
  },
  {
    number: '06',
    title: 'Alert History',
    description:
      'Review recently detected sounds, see when they occurred, and manage which sound categories should remain active.',
    icon: History,
  },
];

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

export function ExperienceScrollShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number>(0);

  const handleScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = sectionRef.current;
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

  const totalItems = EXPERIENCE_ITEMS.length;
  const continuousIndex = clamp01(progress) * (totalItems - 0.001);
  const activeIndex = Math.min(totalItems - 1, Math.floor(continuousIndex));
  const localStepProgress = continuousIndex - activeIndex;

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="relative bg-[#211306] text-[#E3CBBF]"
      aria-label="Experience EchoSense"
    >
      {/* Seamless top blend from Hero #0D0507 into #211306 */}
      <div className="h-28 bg-gradient-to-b from-[#0D0507] to-[#211306] pointer-events-none" />

      {/* Desktop Pinned Scroll Stage (lg+) */}
      <div className="hidden lg:block relative h-[440vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between px-10 xl:px-20 py-14 xl:py-16">
          {/* Smooth Crimson & Espresso Background Wash — ZERO black spot shadows */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 54%, rgba(81, 0, 0, 0.52) 0%, rgba(33, 19, 6, 0.96) 62%, #211306 100%)',
            }}
          />
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[38vw] h-[38vw] rounded-full blur-[160px] pointer-events-none"
            style={{
              opacity: 0.25 + Math.sin(progress * Math.PI) * 0.2,
              background:
                'radial-gradient(circle, rgba(155, 46, 65, 0.4) 0%, rgba(81, 0, 0, 0.15) 60%, transparent 80%)',
            }}
          />

          {/* Top Editorial Header — Generous Breathing Room */}
          <div className="relative z-10 w-full flex flex-col xl:flex-row xl:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs uppercase tracking-[0.28em] text-[#BEA18E]">EXPERIENCE</p>
              <h2 className="text-3xl xl:text-5xl font-bold tracking-tight text-[#E3CBBF] leading-tight">
                Sound awareness that stays private.
              </h2>
            </div>
            <p className="text-sm xl:text-base text-[#BEA18E] max-w-md leading-relaxed">
              EchoSense listens for the moments that matter and notifies you when they happen —
              without sending your audio anywhere.
            </p>
          </div>

          {/* 3-Column Far-Spaced Composition: Title Left | Live 3D Model Center | Description Right */}
          <div className="relative z-10 w-full grid grid-cols-12 items-center gap-6 xl:gap-12 my-auto">
            {/* Far Left: Active Capability Title */}
            <div className="col-span-3 relative min-h-[220px] flex items-center">
              {EXPERIENCE_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeIndex;
                const enterOpacity = idx === 0 ? 1 : clamp01(localStepProgress * 5);
                const exitOpacity =
                  idx === totalItems - 1 ? 1 : clamp01((1 - localStepProgress) * 5);
                const opacity = isActive ? Math.min(enterOpacity, exitOpacity) : 0;
                const enterOffset = idx === 0 ? 0 : clamp01(1 - localStepProgress * 4);
                const translateY = isActive ? enterOffset * 16 - (1 - exitOpacity) * 12 : 20;

                return (
                  <div
                    key={`title-${item.number}`}
                    aria-hidden={!isActive}
                    className={`absolute inset-x-0 space-y-5 transition-opacity duration-300 ${
                      isActive ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    style={{
                      opacity,
                      transform: `translateY(${translateY}px)`,
                    }}
                  >
                    <div className="flex items-center gap-3 text-[#BEA18E]">
                      <Icon className="w-4 h-4 text-[#9B2E41]" />
                      <span className="text-xs font-mono tracking-[0.26em] uppercase">
                        {item.number} / 06
                      </span>
                    </div>
                    <h3 className="text-2xl xl:text-4xl font-bold tracking-tight text-[#E3CBBF] leading-tight">
                      {item.title}
                    </h3>
                  </div>
                );
              })}
            </div>

            {/* Center: Larger Pure Real-Time 3D WebGL Headphone Model */}
            <div className="col-span-6 h-[62vh] flex items-center justify-center">
              <Headphone3DCanvas scrollProgress={progress} />
            </div>

            {/* Far Right: Calm Unboxed Description */}
            <div className="col-span-3 relative min-h-[220px] flex items-center justify-end">
              {EXPERIENCE_ITEMS.map((item, idx) => {
                const isActive = idx === activeIndex;
                const enterOpacity = idx === 0 ? 1 : clamp01(localStepProgress * 5);
                const exitOpacity =
                  idx === totalItems - 1 ? 1 : clamp01((1 - localStepProgress) * 5);
                const opacity = isActive ? Math.min(enterOpacity, exitOpacity) : 0;
                const enterOffset = idx === 0 ? 0 : clamp01(1 - localStepProgress * 4);
                const translateY = isActive ? enterOffset * 16 - (1 - exitOpacity) * 12 : 20;

                return (
                  <div
                    key={`desc-${item.number}`}
                    aria-hidden={!isActive}
                    className={`absolute right-0 max-w-xs transition-opacity duration-300 ${
                      isActive ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    style={{
                      opacity,
                      transform: `translateY(${translateY}px)`,
                    }}
                  >
                    <p className="text-sm xl:text-lg text-[#BEA18E] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Minimal Plain-Text Index & Thin Progress Hairline */}
          <div className="relative z-10 w-full flex items-center justify-between text-xs tracking-[0.22em] text-[#BEA18E]/65">
            <div className="flex items-center gap-7 font-mono">
              {EXPERIENCE_ITEMS.map((item, idx) => (
                <span
                  key={item.number}
                  className={`transition-colors duration-300 ${
                    idx === activeIndex ? 'text-[#E3CBBF] font-semibold' : 'text-[#BEA18E]/40'
                  }`}
                >
                  {item.number}
                </span>
              ))}
            </div>

            <div className="w-44 h-[1px] bg-[#BEA18E]/20 overflow-hidden">
              <div
                className="h-full bg-[#9B2E41] transition-all duration-150"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tablet & Mobile Unboxed Far-Spaced Layout */}
      <div className="lg:hidden relative px-6 sm:px-10 py-24 space-y-16 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 50% 24%, rgba(81, 0, 0, 0.45) 0%, #211306 68%)',
          }}
        />

        <div className="relative z-10 space-y-4 max-w-xl">
          <p className="text-xs uppercase tracking-[0.28em] text-[#BEA18E]">EXPERIENCE</p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#E3CBBF] leading-tight">
            Sound awareness that stays private.
          </h2>
          <p className="text-base text-[#BEA18E] leading-relaxed">
            EchoSense listens for the moments that matter and notifies you when they happen —
            without sending your audio anywhere.
          </p>
        </div>

        <div className="relative z-10 h-[380px] w-full flex items-center justify-center">
          <Headphone3DCanvas scrollProgress={0.35} />
        </div>

        <div className="relative z-10 divide-y divide-[#BEA18E]/15">
          {EXPERIENCE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.number} className="py-10 space-y-3 first:pt-2 last:pb-2">
                <div className="flex items-center gap-3 text-[#BEA18E]">
                  <Icon className="w-4 h-4 text-[#9B2E41]" />
                  <span className="text-xs font-mono tracking-[0.24em]">{item.number}</span>
                </div>
                <h3 className="text-xl font-semibold text-[#E3CBBF]">{item.title}</h3>
                <p className="text-sm sm:text-base text-[#BEA18E] leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
