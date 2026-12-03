import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight } from '@phosphor-icons/react';
import type { VaultConnection, WorkflowBlueprint } from '../types/workflow';
import { HeroChatAgent } from './HeroChatAgent';

interface HeroSectionProps {
  onStartWorkflow: () => void;
  blueprint: WorkflowBlueprint;
  onSelectBlueprint: (bp: WorkflowBlueprint) => void;
  vault: VaultConnection[];
  onAuthorizeProvider: (providerId: string) => void;
  onRecordRun: (bp: WorkflowBlueprint) => void;
}

export function HeroSection({
  onStartWorkflow,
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
      className="relative overflow-hidden bg-[#000000] pt-28 pb-20 px-4 sm:px-6"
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
        className="absolute inset-0 bg-[#000000]/70 pointer-events-none"
      />

      <div className="relative z-10 max-w-5xl mx-auto">
        <div className="max-w-[680px]">
          <p className="caption-1 text-[#E4E4E7] mb-4">
            One Space for founders, revenue teams, and creative studios
          </p>

          <h1 className="heading-1 bg-gradient-to-r from-[#FFFFFF] to-[#9B9B9B] bg-clip-text text-transparent mb-6">
            <span className="block">Ship wired workflows</span>
            <span className="block">without switching tabs.</span>
          </h1>

          <p className="body-3 text-[#E4E4E7] max-w-[680px] mb-8">
            Describe your goal in plain English. One Space routes specialized models to every step,
            authorizes external tools right inside the conversation, pipes structured outputs
            automatically, and mounts finished apps, sales sequences, or localized video reels on
            one page.
          </p>

          <div className="flex flex-col items-start gap-4">
            <button
              type="button"
              onClick={() => {
                document.getElementById('hero-chat-input')?.focus();
                onStartWorkflow();
              }}
              className="button-md inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#FFFFFF] text-[#000000] hover:bg-[#E4E4E7] active:scale-[0.98] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
            >
              <span>Start building in chat</span>
              <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
            </button>

            <p className="caption-2 text-[#A1A1AA]">
              Includes Supabase CRM, Apollo to Gmail outreach, and Spanish or Japanese reel dubbing
            </p>
          </div>
        </div>

        {/* Replaces static hero image with interactive AI chat + realtime preview */}
        <div className="mt-12 p-3 rounded-2xl bg-[#181818]/90 backdrop-blur-sm border border-[#272727]">
          <HeroChatAgent
            blueprint={blueprint}
            onSelectBlueprint={onSelectBlueprint}
            vault={vault}
            onAuthorizeProvider={onAuthorizeProvider}
            onRecordRun={onRecordRun}
          />
        </div>
      </div>
    </section>
  );
}
