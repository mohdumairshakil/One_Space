import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
}

export function ScrollReveal({ children, className = '' }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:transform-none ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      } ${className}`}
    >
      {children}
    </div>
  );
}

const TAGLINE_LINES = [
  ['Describe', 'the', 'final', 'outcome', 'once.'],
  ['Authorize', 'your', 'tools', 'right', 'inline.'],
  ['Watch', 'every', 'step', 'deliver', 'together.'],
];

export function TaglineRevealSection() {
  const containerRef = useRef<HTMLElement | null>(null);
  const allWords = TAGLINE_LINES.flat();
  const [activeWordCount, setActiveWordCount] = useState<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setActiveWordCount(allWords.length);
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const startY = vh * 0.85;
      const endY = vh * 0.32;
      const rawProgress = (startY - rect.top) / (startY - endY);
      const clamped = Math.max(0, Math.min(1, rawProgress));
      const count = Math.round(clamped * allWords.length);
      setActiveWordCount(count);
    };

    const scheduleUpdate = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [allWords.length]);

  let runningIndex = 0;

  return (
    <section
      ref={containerRef}
      aria-label="Core platform statement"
      className="bg-[#000000]/75 py-24 px-4 sm:px-6"
    >
      <div className="max-w-5xl mx-auto">
        <div className="max-w-[680px]">
          <p className="caption-1 text-[#E6D5C8] mb-6">
            One workspace from prompt to production
          </p>
          <h2 className="heading-2 leading-[1.15]">
            {TAGLINE_LINES.map((line, lineIdx) => {
              const activeTone =
                lineIdx === 1
                  ? 'text-[#5CC4D6]'
                  : lineIdx === 2
                    ? 'text-[#E6D5C8]'
                    : 'text-[#FFFFFF]';
              return (
                <span key={lineIdx} className="block mb-2 last:mb-0">
                  {line.map((word, wordIdx) => {
                    const idx = runningIndex++;
                    const isActive = idx < activeWordCount;
                    return (
                      <span
                        key={`${lineIdx}-${wordIdx}`}
                        className={`inline-block mr-3 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive ? `opacity-100 ${activeTone}` : 'opacity-25 text-[#DCEBF2]'
                        }`}
                      >
                        {word}
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </h2>
        </div>
      </div>
    </section>
  );
}
