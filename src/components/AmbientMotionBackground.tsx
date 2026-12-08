import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

export function AmbientMotionBackground() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const slowRotate = useTransform(scrollYProgress, [0, 1], [0, 42]);
  const counterRotate = useTransform(scrollYProgress, [0, 1], [0, -30]);
  const driftY = useTransform(scrollYProgress, [0, 1], [0, -90]);

  if (prefersReduced) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      {/* Subtle geometric orbital motion rings */}
      <motion.div
        style={{ rotate: slowRotate, y: driftY }}
        className="absolute -top-48 -right-48 w-[760px] h-[760px] opacity-35"
      >
        <svg viewBox="0 0 800 800" fill="none" className="w-full h-full">
          <circle
            cx="400"
            cy="400"
            r="340"
            stroke="#146C7E"
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          <circle
            cx="400"
            cy="400"
            r="240"
            stroke="#2E8DA3"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <circle cx="400" cy="60" r="4.5" fill="#5CC4D6" fillOpacity="0.85" />
          <circle cx="640" cy="400" r="3" fill="#E6D5C8" fillOpacity="0.6" />
        </svg>
      </motion.div>

      {/* Secondary drifting constellation grid */}
      <motion.div
        style={{ rotate: counterRotate }}
        className="absolute -bottom-56 -left-48 w-[680px] h-[680px] opacity-30"
      >
        <svg viewBox="0 0 700 700" fill="none" className="w-full h-full">
          <circle
            cx="350"
            cy="350"
            r="290"
            stroke="#146C7E"
            strokeOpacity="0.55"
            strokeWidth="1"
            strokeDasharray="3 12"
          />
          <circle
            cx="350"
            cy="350"
            r="175"
            stroke="#2E8DA3"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <path
            d="M120 350 L350 180 L560 360 L350 520 Z"
            stroke="#5CC4D6"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <circle cx="350" cy="180" r="4" fill="#5CC4D6" fillOpacity="0.75" />
          <circle cx="560" cy="360" r="3" fill="#E6D5C8" fillOpacity="0.55" />
        </svg>
      </motion.div>

      {/* Ambient drifting light particles (compositor opacity & transform only) */}
      <motion.div
        animate={{ y: [0, -18, 0], opacity: [0.28, 0.55, 0.28] }}
        transition={{ duration: 9, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-1/3 left-1/4 w-2 h-2 rounded-full bg-[#5CC4D6]"
      />
      <motion.div
        animate={{ y: [0, 16, 0], opacity: [0.2, 0.45, 0.2] }}
        transition={{ duration: 11, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-2/3 right-1/4 w-1.5 h-1.5 rounded-full bg-[#E6D5C8]"
      />
      <motion.div
        animate={{ x: [0, 14, 0], opacity: [0.18, 0.4, 0.18] }}
        transition={{ duration: 13, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-1/2 left-2/3 w-1.5 h-1.5 rounded-full bg-[#7AD4E4]"
      />
    </div>
  );
}
