import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import type { VaultConnection, WorkflowBlueprint } from '../types/workflow';
import { HeroChatAgent } from './HeroChatAgent';

interface HeroSectionProps {
  blueprint: WorkflowBlueprint;
  onSelectBlueprint: (bp: WorkflowBlueprint) => void;
  vault: VaultConnection[];
  onAuthorizeProvider: (providerId: string) => void;
  onRecordRun: (bp: WorkflowBlueprint) => void;
}

export function HeroSection({
  blueprint,
  onSelectBlueprint,
  vault,
  onAuthorizeProvider,
  onRecordRun,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.12]);
  const bgOpacity = useTransform(scrollYProgress, [0, 1], [0.42, 0.12]);

  return (
    <section
      ref={heroRef}
      id="top"
      className="relative overflow-hidden bg-[#000000] min-h-[78vh] flex flex-col justify-center pt-28 pb-20 px-4 sm:px-6"
    >
      {/* Atmospheric Ocean Horizon Parallax Backdrop */}
      <motion.div
        aria-hidden="true"
        style={
          prefersReduced
            ? { opacity: 0.32 }
            : { y: bgY, scale: bgScale, opacity: bgOpacity }
        }
        className="absolute inset-0 pointer-events-none"
      >
        <img
          src="/assets/aistudio/Calm_Blue-Teal_Ocean_Horizon_9b8eefdc.png"
          alt=""
          className="w-full h-full object-cover"
        />
      </motion.div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#000000]/75 pointer-events-none"
      />

      <div className="relative z-10 max-w-5xl mx-auto w-full">
        <div className="max-w-[680px] mx-auto text-center mb-8">
          <h1 className="heading-1 bg-gradient-to-r from-[#FFFFFF] via-[#DCEBF2] to-[#5CC4D6] bg-clip-text text-transparent mb-4">
            One_Space
          </h1>
          <p className="body-3 text-[#E6D5C8] max-w-[680px] mx-auto">
            What would you like to build and run?
          </p>
        </div>

        <HeroChatAgent
          blueprint={blueprint}
          onSelectBlueprint={onSelectBlueprint}
          vault={vault}
          onAuthorizeProvider={onAuthorizeProvider}
          onRecordRun={onRecordRun}
        />
      </div>
    </section>
  );
}
