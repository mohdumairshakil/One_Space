import { useState } from 'react';
import { User } from '@phosphor-icons/react';
import { ScrollReveal } from './MotionPrimitives';

export function ArchitectureSection() {
  const [avatar1Failed, setAvatar1Failed] = useState(false);
  const [avatar2Failed, setAvatar2Failed] = useState(false);

  const stackLayers = [
    {
      layer: 'Frontend and generative UI',
      tech: 'React · Tailwind CSS · Visual graph',
      role: 'Streams conversational blueprints, mounts working internal apps, and embeds synchronized video and audio players.',
    },
    {
      layer: 'Orchestration and async queue',
      tech: 'Express · Temporal · BullMQ workers',
      role: 'Executes asynchronous multi step pipelines, handles media rendering webhooks, and manages retries cleanly.',
    },
    {
      layer: 'Model routing and MCP adapters',
      tech: 'Gemini · Claude · Typed JSON schemas',
      role: 'Enforces strict validated workflow graphs and standardized connectors across database, sales, and media APIs.',
    },
    {
      layer: 'Persistence and credential vault',
      tech: 'PostgreSQL · Object storage · AES 256 GCM',
      role: 'Stores workflow graphs, execution audit trails, rendered deliverables, and rotating encrypted access tokens.',
    },
  ];

  return (
    <section id="architecture" className="bg-[#000000]/75 py-20 px-4 sm:px-6">
      <ScrollReveal className="max-w-5xl mx-auto space-y-20">
        {/* Stack Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <p className="caption-1 text-[#E6D5C8] mb-3">System architecture</p>
            <h2 className="heading-3 text-[#FFFFFF]">
              Modular full stack orchestration
            </h2>
            <p className="body-6 text-[#A1A1AA] mt-3">
              Built around typed graph planning, an inline credential broker, background data
              piping workers, and a unified workspace previewer.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 gap-4">
            {stackLayers.map((item) => (
              <div
                key={item.layer}
                className="p-6 rounded-2xl border border-[#272727] hover:border-[#146C7E]/65 transition-colors duration-300 bg-[#181818] grid grid-cols-1 sm:grid-cols-12 gap-4 items-start"
              >
                <div className="sm:col-span-5">
                  <p className="title-3 text-[#FFFFFF]">{item.layer}</p>
                  <p className="font-mono caption-5 text-[#5CC4D6] mt-1">{item.tech}</p>
                </div>
                <p className="sm:col-span-7 body-6 text-[#A1A1AA]">{item.role}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Social Proof / Case Studies */}
        <div className="space-y-8">
          <div className="max-w-[680px]">
            <p className="caption-1 text-[#E6D5C8] mb-3">Operator outcomes</p>
            <h2 className="heading-4 text-[#FFFFFF]">
              Teams replacing manual glue work across product and revenue
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article className="p-6 rounded-2xl border border-[#272727] bg-[#181818] flex flex-col justify-between gap-6">
              <p className="body-3 text-[#E4E4E7]">
                Before One_Space, launching a localized campaign meant writing scripts in one tool,
                uploading prompts to a video studio, downloading MP4 files, and reuploading for
                Spanish dubbing. Now the pipeline runs from one prompt and pauses cleanly for my
                review.
              </p>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-[#272727] bg-[#1F1F1F] shrink-0">
                  {!avatar1Failed ? (
                    <img
                      src="/src/assets/images/avatar_founder_maya_1796316668096.jpg"
                      alt="Maya Subramanian portrait"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatar1Failed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]">
                      <User weight="regular" className="w-5 h-5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="title-4 text-[#FFFFFF]">Maya Subramanian</p>
                  <p className="caption-2 text-[#A1A1AA]">
                    Co Founder, Atelier Roast · Campaign turnaround down from 18.5 hrs to 22 mins
                  </p>
                </div>
              </div>
            </article>

            <article className="p-6 rounded-2xl border border-[#272727] bg-[#181818] flex flex-col justify-between gap-6">
              <p className="body-3 text-[#E4E4E7]">
                Our reps stopped exporting Apollo CSV files completely. They describe the target
                profile, authorize Gmail once inline, approve the personalized batch, and One_Space
                handles follow up scheduling inside the same workspace.
              </p>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-[#272727] bg-[#1F1F1F] shrink-0">
                  {!avatar2Failed ? (
                    <img
                      src="/src/assets/images/avatar_lead_marcus_1796316668989.jpg"
                      alt="Marcus Chen portrait"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatar2Failed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#A1A1AA]">
                      <User weight="regular" className="w-5 h-5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="title-4 text-[#FFFFFF]">Marcus Chen</p>
                  <p className="caption-2 text-[#A1A1AA]">
                    Head of Revenue Ops, Northstar Freight · Sequence launch time cut by 68.4%
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
