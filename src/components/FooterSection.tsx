import { useState } from 'react';
import { ArrowRight, CheckCircle, WarningCircle } from '@phosphor-icons/react';

interface FooterSectionProps {
  onLaunchStudio: () => void;
  onNavigateLegal: (view: 'home' | 'privacy' | 'terms' | '404') => void;
}

export function FooterSection({ onLaunchStudio, onNavigateLegal }: FooterSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [teamFocus, setTeamFocus] = useState('Engineering and Internal Apps');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFeedback({
        type: 'err',
        text: 'Enter your full name and a valid work email address.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), teamFocus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Request could not be logged.');
      }
      setFeedback({ type: 'ok', text: data.message });
      setName('');
      setEmail('');
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#000000]/80 py-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-16">
        {/* Final CTA Identical to Top CTA */}
        <div className="p-8 rounded-2xl border border-[#146C7E]/50 bg-[#181818] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-[680px]">
            <h2 className="heading-3 text-[#FFFFFF]">
              Ready to run your next workflow without leaving the page?
            </h2>
            <p className="body-6 text-[#A1A1AA] mt-2">
              Open the studio above to test custom plain English blueprints or request an isolated
              team tenant below.
            </p>
          </div>
          <button
            type="button"
            onClick={onLaunchStudio}
            className="button-md inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] active:scale-[0.98] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer w-fit"
          >
            <span>Open live studio</span>
            <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Dedicated Workspace Request Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <p className="caption-1 text-[#E6D5C8] mb-2">Team deployment</p>
            <h3 className="heading-4 text-[#FFFFFF]">Request a dedicated tenant</h3>
            <p className="body-6 text-[#A1A1AA] mt-3">
              Connect custom Model Context Protocol adapters, private PostgreSQL clusters, and
              organizational OAuth apps inside your isolated AES 256 workspace.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 p-6 rounded-2xl border border-[#272727] bg-[#181818] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lead-name" className="block caption-4 text-[#E4E4E7] mb-2">
                  Full name
                </label>
                <input
                  id="lead-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3 py-2 body-6 bg-[#1F1F1F] border border-[#272727] rounded-lg text-[#FFFFFF] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#5CC4D6]"
                />
              </div>
              <div>
                <label htmlFor="lead-email" className="block caption-4 text-[#E4E4E7] mb-2">
                  Work email
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full px-3 py-2 body-6 bg-[#1F1F1F] border border-[#272727] rounded-lg text-[#FFFFFF] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#5CC4D6]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="lead-focus" className="block caption-4 text-[#E4E4E7] mb-2">
                Primary workflow domain
              </label>
              <select
                id="lead-focus"
                value={teamFocus}
                onChange={(e) => setTeamFocus(e.target.value)}
                className="w-full px-3 py-2 body-6 bg-[#1F1F1F] border border-[#272727] rounded-lg text-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#5CC4D6]"
              >
                <option>Engineering and Internal Apps</option>
                <option>Sales Outreach and Lead Pipelines</option>
                <option>Marketing Reels and Localization</option>
                <option>Multi Department Operations</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="button-sm px-3 py-2 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] disabled:bg-[#272727] disabled:text-[#71717A] active:scale-[0.98] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
              >
                {submitting ? 'Submitting' : 'Request team workspace'}
              </button>

              {feedback && (
                <p
                  role="status"
                  className={`caption-4 inline-flex items-center gap-2 ${
                    feedback.type === 'ok' ? 'text-[#22C55E]' : 'text-[#EF4444]'
                  }`}
                >
                  {feedback.type === 'ok' ? (
                    <CheckCircle weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <WarningCircle weight="fill" className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{feedback.text}</span>
                </p>
              )}
            </div>
          </form>
        </div>

        {/* Quiet Legal Footer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 caption-5 text-[#9B9B9B]">
          <p className="title-4 text-[#5CC4D6]">One_Space</p>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#studio" className="hover:text-[#FFFFFF] transition-colors duration-300">
              Studio
            </a>
            <a href="#vault" className="hover:text-[#FFFFFF] transition-colors duration-300">
              Vault
            </a>
            <button
              type="button"
              onClick={() => onNavigateLegal('privacy')}
              className="hover:text-[#FFFFFF] transition-colors duration-300 cursor-pointer"
            >
              Privacy policy
            </button>
            <button
              type="button"
              onClick={() => onNavigateLegal('terms')}
              className="hover:text-[#FFFFFF] transition-colors duration-300 cursor-pointer"
            >
              Terms of service
            </button>
            <button
              type="button"
              onClick={() => onNavigateLegal('404')}
              className="hover:text-[#FFFFFF] transition-colors duration-300 cursor-pointer"
            >
              Status 404 preview
            </button>
          </div>
          <p>One_Space Orchestration Platform 2026</p>
        </div>
      </div>
    </footer>
  );
}
