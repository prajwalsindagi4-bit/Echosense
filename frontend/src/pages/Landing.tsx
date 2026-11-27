import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, AudioWaveform } from 'lucide-react';
import { ScrollShowcase } from '@/components/ScrollShowcase';
import { ExperienceScrollShowcase } from '@/components/ExperienceScrollShowcase';

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

function easeOutCubic(t: number) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

const TEAM_MEMBERS = [
  {
    name: 'Kanika',
    email: 'eng23cs0573@dsu.edu.in',
    statement:
      'Focused on crafting human-centered sound experiences that stay calm, clear, and respectful of personal privacy.',
  },
  {
    name: 'Hardik',
    email: 'eng23cs0074@dsu.edu.in',
    statement:
      'Focused on building responsive, dependable audio intelligence that keeps important moments effortlessly noticeable.',
  },
  {
    name: 'Prajwal',
    email: 'prajwalsindagi4@gmail.com',
    statement:
      'Focused on uniting clean architecture and intuitive design so EchoSense works quietly in the background.',
  },
];

export default function LandingPage() {
  const [colorAmount, setColorAmount] = useState(0);
  const closingRef = useRef<HTMLDivElement>(null);
  const [closingProgress, setClosingProgress] = useState(0);
  const rafRef = useRef<number>(0);

  const handleClosingScroll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = closingRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when top enters bottom of viewport, 1 when centered
      const raw = (vh - rect.top) / (vh * 0.85);
      setClosingProgress(easeOutCubic(raw));
    });
  }, []);

  useEffect(() => {
    handleClosingScroll();
    window.addEventListener('scroll', handleClosingScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleClosingScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [handleClosingScroll]);

  return (
    <div
      className="min-h-screen bg-[#211306] text-[#E3CBBF] transition-[filter] duration-200"
      style={{ filter: colorAmount < 1 ? `grayscale(${1 - colorAmount})` : 'none' }}
    >
      {/* Pinned Scroll-Driven Hero: Silence -> Headphones Reveal -> Color Awakens */}
      <ScrollShowcase onColorProgressChange={setColorAmount} />

      {/* Scroll-Driven 3D Experience Section */}
      <ExperienceScrollShowcase />

      {/* Built for the sounds you care about — Pure Breathable Editorial Section (No headphones image) */}
      <section
        id="story"
        ref={closingRef}
        className="relative py-36 sm:py-48 overflow-hidden border-t border-[#BEA18E]/15 bg-gradient-to-b from-[#211306] via-[#510000]/40 to-[#211306]"
      >
        {/* Subtle Centered Velvet-Crimson Ambient Glow */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-[160px] pointer-events-none"
          style={{
            opacity: 0.2 + closingProgress * 0.3,
            background:
              'radial-gradient(circle, rgba(155, 46, 65, 0.45) 0%, rgba(81, 0, 0, 0.2) 55%, transparent 80%)',
          }}
        />

        <div
          className="relative z-10 max-w-3xl mx-auto px-6 sm:px-10 text-center space-y-8"
          style={{
            opacity: 0.25 + closingProgress * 0.75,
            transform: `translateY(${(1 - closingProgress) * 44}px)`,
          }}
        >
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#E3CBBF] leading-tight">
            Built for the sounds you care about.
          </h2>
          <p className="text-base sm:text-xl text-[#BEA18E] leading-relaxed max-w-2xl mx-auto">
            From a delivery at the door to a safety alarm in another room, EchoSense helps you stay
            aware without needing to constantly listen for everything.
          </p>

          <div className="pt-6 flex flex-wrap items-center justify-center gap-6">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#9B2E41] hover:bg-[#510000] border border-[#E3CBBF]/30 text-[#E3CBBF] font-semibold text-sm transition-colors"
            >
              Explore EchoSense
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#211306]/80 border border-[#BEA18E]/35 hover:border-[#E3CBBF]/70 text-[#E3CBBF] font-medium text-sm transition-colors"
            >
              Login
            </Link>
          </div>
        </div>
      </section>

      {/* Meet the Team — Unboxed Asymmetric Editorial Layout for Kanika, Hardik, Prajwal */}
      <section
        id="team"
        className="relative py-36 sm:py-48 border-t border-[#BEA18E]/15 bg-[#211306] overflow-x-clip"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 72% 45%, rgba(81, 0, 0, 0.36) 0%, rgba(33, 19, 6, 0.96) 65%)',
          }}
        />

        <div className="relative z-10 w-full px-8 sm:px-14 xl:px-24 grid grid-cols-1 lg:grid-cols-12 gap-16 xl:gap-24 items-start">
          {/* Left Sticky Editorial Title */}
          <div className="lg:col-span-5 lg:sticky lg:top-32 space-y-6">
            <div className="space-y-2">
              <p className="text-xl sm:text-2xl font-medium text-[#BEA18E]">Meet the</p>
              <h2 className="text-6xl sm:text-8xl xl:text-9xl font-bold tracking-tight leading-none bg-gradient-to-b from-[#E3CBBF] via-[#E3CBBF] to-[#BEA18E]/40 bg-clip-text text-transparent">
                Team
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#BEA18E]/80 max-w-xs leading-relaxed pt-2">
              The creators behind EchoSense, building private and calm acoustic intelligence.
            </p>
          </div>

          {/* Right Unboxed Far-Spaced Team List (Zero boxes, open editorial typography) */}
          <div className="lg:col-span-7 divide-y divide-[#BEA18E]/15">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="py-12 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-6 sm:gap-10 items-start"
              >
                <div className="sm:col-span-5 space-y-3">
                  <div className="flex items-center gap-4">
                    <span
                      className="w-2 h-2 rounded-full bg-[#9B2E41] shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#E3CBBF]">
                      {member.name}
                    </h3>
                  </div>
                  <div className="pl-6">
                    <a
                      href={`mailto:${member.email}`}
                      title={member.email}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#BEA18E]/25 bg-[#E3CBBF]/5 text-xs font-medium text-[#E3CBBF] hover:border-[#D4AF37]/60 hover:text-[#D4AF37] transition-colors"
                    >
                      Get in touch
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <p className="sm:col-span-7 text-base sm:text-lg text-[#BEA18E] leading-relaxed">
                  {member.statement}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#BEA18E]/15 bg-[#211306] py-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 xl:px-16 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#BEA18E]/80">
          <div className="flex items-center gap-2.5">
            <AudioWaveform className="w-4 h-4 text-[#9B2E41]" />
            <span className="font-semibold tracking-[0.2em] uppercase text-[#E3CBBF]">
              EchoSense
            </span>
          </div>
          <p>
            © {new Date().getFullYear()} EchoSense. Sound awareness that stays private.
          </p>
        </div>
      </footer>
    </div>
  );
}
