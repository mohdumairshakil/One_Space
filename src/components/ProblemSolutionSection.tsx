import { CheckCircle, XCircle } from '@phosphor-icons/react';
import { ScrollReveal } from './MotionPrimitives';

export function ProblemSolutionSection() {
  const fragmentedItems = [
    'Open seven browser tabs across CRM, Apollo, Gmail, video tools, and translators',
    'Copy and paste intermediate prompts and JSON exports manually between apps',
    'Hunt through account settings pages for expiring API keys and webhook secrets',
    'Force a single generalist chatbot to write code, pitch leads, and translate copy',
  ];

  const conduitItems = [
    'Describe the finished deliverable once in plain English inside one workspace',
    'Route each step to the strongest specialized model or external tool adapter',
    'Authorize Apollo, Gmail, Supabase, or dubbing tools inline with one click',
    'Approve outgoing actions at review gates and preview the finished result immediately',
  ];

  return (
    <section className="bg-[#181818]/80 py-20 px-4 sm:px-6">
      <ScrollReveal className="max-w-5xl mx-auto">
        <div className="max-w-[680px] mb-12">
          <p className="caption-1 text-[#E6D5C8] mb-3">Why teams leave disconnected tabs behind</p>
          <h2 className="heading-3 text-[#FFFFFF]">
            Manual copy paste breaks down when real tools must work together
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#1F1F1F] border border-[#272727] space-y-4">
            <h3 className="title-2 text-[#A1A1AA]">Fragmented browser tabs</h3>
            <ul className="space-y-3">
              {fragmentedItems.map((text) => (
                <li key={text} className="flex items-start gap-3 body-6 text-[#A1A1AA]">
                  <XCircle
                    weight="regular"
                    className="w-5 h-5 text-[#71717A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-[#1F1F1F] border border-[#146C7E]/70 space-y-4">
            <h3 className="title-2 text-[#5CC4D6]">One_Space inline orchestration</h3>
            <ul className="space-y-3">
              {conduitItems.map((text) => (
                <li key={text} className="flex items-start gap-3 body-6 text-[#DCEBF2]">
                  <CheckCircle
                    weight="fill"
                    className="w-5 h-5 text-[#5CC4D6] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
