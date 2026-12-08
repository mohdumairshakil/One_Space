import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

interface ScrollTransitionBandProps {
  mode: 'ocean-to-space' | 'space-to-ocean';
  kicker: string;
  lines: string[];
  subcopy: string;
}

export function ScrollTransitionBand({
  mode,
  kicker,
  lines,
  subcopy,
}: ScrollTransitionBandProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const oceanOpacity = useTransform(
    scrollYProgress,
    [0.15, 0.52, 0.85],
    mode === 'ocean-to-space' ? [0.88, 0.35, 0.08] : [0.08, 0.45, 0.88],
  );
  const spaceOpacity = useTransform(
    scrollYProgress,
    [0.15, 0.52, 0.85],
    mode === 'ocean-to-space' ? [0.08, 0.55, 0.92] : [0.92, 0.5, 0.08],
  );

  const oceanScale = useTransform(
    scrollYProgress,
    [0, 1],
    mode === 'ocean-to-space' ? [1.0, 1.1] : [1.1, 1.0],
  );
  const spaceScale = useTransform(
    scrollYProgress,
    [0, 1],
    mode === 'ocean-to-space' ? [1.1, 1.0] : [1.0, 1.1],
  );

  const oceanY = useTransform(scrollYProgress, [0, 1], [-24, 24]);
  const spaceY = useTransform(scrollYProgress, [0, 1], [28, -28]);
  const textY = useTransform(scrollYProgress, [0.15, 0.85], [32, -32]);
  const textOpacity = useTransform(scrollYProgress, [0.1, 0.3, 0.72, 0.92], [0.25, 1, 1, 0.35]);
  const orbitRotate = useTransform(scrollYProgress, [0, 1], [-12, 18]);

  return (
    <section
      ref={containerRef}
      aria-label={kicker}
      className="relative h-[115vh] min-h-[540px] bg-[#000000]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center px-4 sm:px-6">
        {/* Layer 1: Calm Ocean Horizon */}
        <motion.div
          style={
            prefersReduced
              ? { opacity: mode === 'ocean-to-space' ? 0.3 : 0.7 }
              : { opacity: oceanOpacity, scale: oceanScale, y: oceanY }
          }
          className="absolute inset-0 pointer-events-none"
        >
          <img
            src="/assets/aistudio/Calm_Blue-Teal_Ocean_Horizon_9b8eefdc.png"
            alt="Calm blue teal ocean horizon atmosphere"
            className="w-full h-full object-cover"
          />
        </motion.div>

        {/* Layer 2: Milky Way Pine Night Sky */}
        <motion.div
          style={
            prefersReduced
              ? { opacity: mode === 'ocean-to-space' ? 0.7 : 0.3 }
              : { opacity: spaceOpacity, scale: spaceScale, y: spaceY }
          }
          className="absolute inset-0 pointer-events-none"
        >
          <img
            src="/assets/aistudio/Milky_Way_Above_a_Silhouetted_Pine_41816ea2.png"
            alt="Milky Way starfield above silhouetted pine tree"
            className="w-full h-full object-cover"
          />
        </motion.div>

        {/* Flat translucent scrim for high legibility */}
        <div className="absolute inset-0 bg-[#000000]/60 pointer-events-none" />

        {/* Motion graphics horizon & orbital ring */}
        {!prefersReduced && (
          <motion.div
            style={{ rotate: orbitRotate }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-45"
          >
            <svg viewBox="0 0 900 500" fill="none" className="w-full max-w-5xl">
              <ellipse
                cx="450"
                cy="250"
                rx="380"
                ry="120"
                stroke="#5CC4D6"
                strokeOpacity="0.28"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              <circle cx="115" cy="210" r="3.5" fill="#5CC4D6" fillOpacity="0.9" />
              <circle cx="785" cy="290" r="3" fill="#E6D5C8" fillOpacity="0.8" />
            </svg>
          </motion.div>
        )}

        {/* Hovering Foreground Copy */}
        <motion.div
          style={prefersReduced ? undefined : { y: textY, opacity: textOpacity }}
          className="relative z-10 max-w-4xl w-full"
        >
          <div className="max-w-[680px] p-8 rounded-2xl bg-[#181818]/78 backdrop-blur-md border border-[#146C7E]/50 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5">
            <p className="caption-1 text-[#E6D5C8] mb-4">{kicker}</p>
            <h2 className="heading-2 text-[#FFFFFF] leading-[1.14] space-y-1">
              {lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h2>
            <p className="body-3 text-[#DCEBF2] mt-6 max-w-[680px]">{subcopy}</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
