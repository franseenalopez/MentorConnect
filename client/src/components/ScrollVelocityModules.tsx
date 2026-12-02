import React, { useEffect, useRef, useState } from 'react';

export interface VelocityModuleItem {
  title: string;
  desc: string;
  icon: React.ReactNode;
  beigeClass: string;
}

function VelocityTrack({
  items,
  baseSpeed,
  scrollBoostRef,
}: {
  items: VelocityModuleItem[];
  baseSpeed: number; // % per second
  scrollBoostRef: React.MutableRefObject<number>;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current) {
        const direction = baseSpeed >= 0 ? 1 : -1;
        const speed = baseSpeed + direction * scrollBoostRef.current * 0.35;
        offsetRef.current += speed * dt;

        // Wrap seamlessly within [-50, 0) since items are duplicated twice
        if (offsetRef.current <= -50) offsetRef.current += 50;
        if (offsetRef.current > 0) offsetRef.current -= 50;

        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${offsetRef.current}%, 0, 0)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [baseSpeed, scrollBoostRef]);

  const doubled = [...items, ...items];

  return (
    <div
      className="overflow-hidden py-2"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
    >
      <div ref={trackRef} className="flex w-max gap-5 will-change-transform">
        {doubled.map((m, idx) => (
          <div
            key={`${m.title}-${idx}`}
            className={`w-[300px] sm:w-[340px] shrink-0 rounded-3xl p-6 border shadow-lg transition-transform duration-300 hover:-translate-y-1 ${m.beigeClass}`}
          >
            <div className="w-11 h-11 rounded-2xl bg-[#138487]/15 border border-[#138487]/25 flex items-center justify-center mb-4 text-[#0F2A3D]">
              {m.icon}
            </div>
            <h3 className="text-base font-extrabold text-[#0F2A3D]">{m.title}</h3>
            <p className="text-xs sm:text-sm text-[#1C4959] mt-1.5 leading-relaxed">{m.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScrollVelocityModules({ items }: { items: VelocityModuleItem[] }) {
  const scrollBoostRef = useRef(0);
  const [velocityLabel, setVelocityLabel] = useState(1);

  useEffect(() => {
    let lastY = window.scrollY;
    let lastT = performance.now();
    let decayRaf = 0;

    const onScroll = () => {
      const now = performance.now();
      const dy = window.scrollY - lastY;
      const dt = Math.max(8, now - lastT);
      const v = (dy / dt) * 18; // signed velocity boost
      scrollBoostRef.current = Math.max(-45, Math.min(45, scrollBoostRef.current + v * 0.45));
      setVelocityLabel(Math.round((1 + Math.abs(scrollBoostRef.current) / 12) * 10) / 10);
      lastY = window.scrollY;
      lastT = now;
    };

    const decay = () => {
      if (Math.abs(scrollBoostRef.current) > 0.05) {
        scrollBoostRef.current *= 0.92;
        if (Math.abs(scrollBoostRef.current) < 0.08) {
          scrollBoostRef.current = 0;
          setVelocityLabel(1);
        }
      }
      decayRaf = requestAnimationFrame(decay);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    decayRaf = requestAnimationFrame(decay);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(decayRaf);
    };
  }, []);

  const rowOne = items.slice(0, Math.ceil(items.length / 2));
  const rowTwo = items.slice(Math.ceil(items.length / 2));

  return (
    <div className="relative space-y-4">
      {/* Subtle left/right fade masks */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 bg-gradient-to-r from-[#0F2A3D] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 bg-gradient-to-l from-[#0F2A3D] to-transparent z-10" />

      <VelocityTrack items={rowOne} baseSpeed={-4.5} scrollBoostRef={scrollBoostRef} />
      <VelocityTrack items={rowTwo} baseSpeed={4.5} scrollBoostRef={scrollBoostRef} />

      <p className="text-center text-[11px] text-[#C0DE9D]/75 pt-1">
        Scroll page to accelerate loop ({velocityLabel}x) • Hover any card to pause
      </p>
    </div>
  );
}
