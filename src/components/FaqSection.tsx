import { useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { ScrollReveal } from './MotionPrimitives';

const FAQ_ITEMS = [
  {
    q: 'How is One_Space different from a standard AI chat assistant?',
    a: 'A single chatbot tries to answer every task inside one text window. One_Space parses your goal into a typed graph, routes each step to specialized models and external APIs, handles authentication inline, and delivers the working software, sales sequence, or rendered media inside the workspace.',
  },
  {
    q: 'Do I have to open new browser tabs or hunt for API keys?',
    a: 'No. Every tool that requires credentials presents an inline OAuth 2.1 consent card or scoped token popover directly inside the conversation stream so your session never breaks focus.',
  },
  {
    q: 'Can I review outbound emails or video dubs before they go live?',
    a: 'Yes. Workflows pause automatically at approval checkpoints before sending Gmail sequences, deploying database changes, or publishing translated video deliverables.',
  },
  {
    q: 'How are third party OAuth tokens and API secrets protected?',
    a: 'All credentials are encrypted using AES 256 GCM storage with scoped permission grants and automated background token refresh. You can inspect, refresh, or revoke any provider in one click from the Credential Vault.',
  },
  {
    q: 'What domains does the workspace support today?',
    a: 'One_Space ships with working blueprints for software engineering (such as Supabase backed CRMs with Slack webhooks), revenue operations (Apollo lead enrichment and Gmail sequences), and localized creative production (scriptwriting, video rendering, and multilingual dubbing).',
  },
  {
    q: 'Can we clone and rerun successful workflows with new inputs?',
    a: 'Yes. Every compiled graph is stored in your Saved Workflows table where you can inspect intermediate data logs, clone an existing template, or reopen and rerun it in the studio.',
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-[#181818]/80 py-20 px-4 sm:px-6">
      <ScrollReveal className="max-w-5xl mx-auto">
        <div className="max-w-[680px] mb-12">
          <p className="caption-1 text-[#E6D5C8] mb-3">Frequently asked questions</p>
          <h2 className="heading-3 text-[#FFFFFF]">
            Questions on inline auth, data piping, and security
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className={`rounded-2xl border bg-[#1F1F1F] overflow-hidden transition-colors duration-300 ${
                  isOpen ? 'border-[#146C7E]/70' : 'border-[#272727]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 hover:bg-[#272727]/50 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
                >
                  <span className="title-3 text-[#FFFFFF]">{item.q}</span>
                  <CaretDown
                    weight="bold"
                    className={`w-5 h-5 text-[#5CC4D6] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-6">
                    <p className="body-6 text-[#A1A1AA] max-w-[680px]">{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Risk Reversal Block */}
        <div className="mt-12 p-6 rounded-2xl border border-[#146C7E]/50 bg-[#1F1F1F] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="title-3 text-[#FFFFFF]">Start inside the sandbox without risk</p>
            <p className="body-6 text-[#A1A1AA] mt-1">
              Test every preset, inspect intermediate payloads, and revoke inline permissions
              anytime with one click.
            </p>
          </div>
          <p className="font-mono caption-4 text-[#5CC4D6] shrink-0">
            Zero credit card required
          </p>
        </div>
      </ScrollReveal>
    </section>
  );
}
