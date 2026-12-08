import {
  ArrowsLeftRight,
  CheckSquare,
  GitBranch,
  Key,
  MonitorPlay,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { ScrollReveal } from './MotionPrimitives';

export function CapabilitiesSection() {
  const benefits = [
    {
      icon: Key,
      title: 'Zero tab switching during setup',
      detail:
        'Authorize Apollo, Gmail, Supabase, and media APIs right inside the conversation through inline OAuth 2.1 popovers.',
    },
    {
      icon: SlidersHorizontal,
      title: 'Right model matched to each step',
      detail:
        'Route SQL schemas to reasoning models, campaign scripts to narrative writers, and translations to dedicated voice engines.',
    },
    {
      icon: ArrowsLeftRight,
      title: 'Automatic data piping across tools',
      detail:
        'Typed JSON outputs pass directly from node to node in the background, removing manual exports and paste errors.',
    },
    {
      icon: MonitorPlay,
      title: 'Finished deliverables on one page',
      detail:
        'Inspect working Supabase CRMs, approve outbound Gmail batches, or play dubbed video reels inside the same workspace.',
    },
    {
      icon: CheckSquare,
      title: 'Human approval before external sends',
      detail:
        'Long running graphs pause at review checkpoints so your team verifies outbound pitches or localized tracks before launch.',
    },
    {
      icon: GitBranch,
      title: 'Reusable and cloneable blueprints',
      detail:
        'Every workflow is compiled into a versioned graph you can revisit, pause, clone, and rerun with fresh parameters.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Describe the goal in plain English',
      copy: 'Enter what you want to build, launch, or automate across software, outbound sales, or localized video.',
    },
    {
      num: '02',
      title: 'Grant scoped access inline',
      copy: 'Approve OAuth 2.1 permissions or bind workspace tokens inside the stream without opening another tab.',
    },
    {
      num: '03',
      title: 'Review gates and mount outputs',
      copy: 'Inspect piped payloads at approval checkpoints and interact with the live app, sequence, or media player.',
    },
  ];

  return (
    <section id="benefits" className="bg-[#181818]/80 py-20 px-4 sm:px-6">
      <ScrollReveal className="max-w-5xl mx-auto space-y-20">
        {/* Outcome-driven Benefits */}
        <div>
          <div className="max-w-[680px] mb-12">
            <p className="caption-1 text-[#E6D5C8] mb-3">Platform benefits</p>
            <h2 className="heading-3 text-[#FFFFFF]">
              Outcome driven orchestration built for daily execution
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="p-6 rounded-2xl bg-[#1F1F1F] border border-[#272727] hover:border-[#146C7E]/70 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col justify-between gap-4"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#0E4D5E]/40 border border-[#146C7E]/50 flex items-center justify-center text-[#5CC4D6]">
                    <Icon weight="regular" className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="title-2 text-[#FFFFFF]">{item.title}</h3>
                    <p className="body-6 text-[#A1A1AA]">{item.detail}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* How it works: 3 Steps */}
        <div id="how-it-works">
          <div className="max-w-[680px] mb-10">
            <p className="caption-1 text-[#E6D5C8] mb-3">How One_Space works</p>
            <h2 className="heading-3 text-[#FFFFFF]">
              Three steps from plain request to working deliverable
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step) => (
              <div
                key={step.num}
                className="p-6 rounded-2xl bg-[#1F1F1F] border border-[#146C7E]/45 space-y-3"
              >
                <p className="font-mono caption-3 text-[#5CC4D6] tabular-nums">{step.num}</p>
                <h3 className="title-2 text-[#FFFFFF]">{step.title}</h3>
                <p className="body-6 text-[#A1A1AA]">{step.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
