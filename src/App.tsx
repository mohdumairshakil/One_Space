/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ArrowLeft } from '@phosphor-icons/react';
import {
  INITIAL_SAVED_WORKFLOWS,
  INITIAL_VAULT_CONNECTIONS,
  PRESET_BLUEPRINTS,
} from './data/presets';
import type {
  SavedWorkflowRecord,
  VaultConnection,
  WorkflowBlueprint,
} from './types/workflow';
import { AmbientMotionBackground } from './components/AmbientMotionBackground';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProblemSolutionSection } from './components/ProblemSolutionSection';
import { ScrollTransitionBand } from './components/ScrollTransitionBand';
import { TaglineRevealSection } from './components/MotionPrimitives';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { WorkflowStudio } from './components/WorkflowStudio';
import { VaultSection } from './components/VaultSection';
import { ArchitectureSection } from './components/ArchitectureSection';
import { FaqSection } from './components/FaqSection';
import { FooterSection } from './components/FooterSection';

export default function App() {
  const [activeBlueprint, setActiveBlueprint] = useState<WorkflowBlueprint>(
    PRESET_BLUEPRINTS[0],
  );
  const [customBlueprints, setCustomBlueprints] = useState<Record<string, WorkflowBlueprint>>(
    {},
  );
  const [vault, setVault] = useState<VaultConnection[]>(INITIAL_VAULT_CONNECTIONS);
  const [savedWorkflows, setSavedWorkflows] = useState<SavedWorkflowRecord[]>(
    INITIAL_SAVED_WORKFLOWS,
  );
  const [activeSection, setActiveSection] = useState<string>('benefits');
  const [legalView, setLegalView] = useState<'home' | 'privacy' | 'terms' | '404'>('home');
  const [cookieDismissed, setCookieDismissed] = useState(false);

  useEffect(() => {
    if (legalView !== 'home') return;
    const sectionIds = ['benefits', 'studio', 'vault', 'faq'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.05 },
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [legalView]);

  const scrollToStudio = () => {
    setLegalView('home');
    window.setTimeout(() => {
      const chatInput = document.getElementById('hero-chat-input');
      if (chatInput) {
        chatInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => chatInput.focus(), 350);
      } else {
        document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  const handleSelectBlueprint = (bp: WorkflowBlueprint) => {
    setActiveBlueprint(bp);
    if (!PRESET_BLUEPRINTS.some((p) => p.id === bp.id)) {
      setCustomBlueprints((prev) => ({ ...prev, [bp.id]: bp }));
      setSavedWorkflows((prev) => {
        if (prev.some((w) => w.blueprintId === bp.id)) return prev;
        return [
          {
            id: `wf-${Date.now()}`,
            title: bp.title,
            domain: bp.domain,
            toolsCount: bp.steps.length,
            lastRun: 'Not run yet',
            runsCount: 0,
            state: 'Draft',
            blueprintId: bp.id,
          },
          ...prev,
        ];
      });
    }
  };

  const handleAuthorizeProvider = (providerId: string) => {
    setVault((prev) =>
      prev.map((conn) =>
        conn.id === providerId
          ? {
              ...conn,
              connected: true,
              connectedAt: 'Just now',
              tokenPreview:
                conn.tokenPreview ||
                `${conn.id.slice(0, 3)}_enc_${Math.floor(1000 + Math.random() * 9000)}`,
            }
          : conn,
      ),
    );
  };

  const handleToggleConnection = (id: string) => {
    setVault((prev) =>
      prev.map((conn) =>
        conn.id === id
          ? {
              ...conn,
              connected: !conn.connected,
              connectedAt: !conn.connected ? 'Just now' : undefined,
              tokenPreview: !conn.connected
                ? `${conn.id.slice(0, 3)}_enc_${Math.floor(1000 + Math.random() * 9000)}`
                : undefined,
            }
          : conn,
      ),
    );
  };

  const handleRefreshToken = (id: string) => {
    setVault((prev) =>
      prev.map((conn) =>
        conn.id === id
          ? {
              ...conn,
              connectedAt: 'Refreshed now',
              tokenPreview: `${conn.id.slice(0, 3)}_enc_${Math.floor(1000 + Math.random() * 9000)}`,
            }
          : conn,
      ),
    );
  };

  const handleRecordRun = (bp: WorkflowBlueprint) => {
    setSavedWorkflows((prev) => {
      const exists = prev.some((w) => w.blueprintId === bp.id);
      if (!exists) {
        return [
          {
            id: `wf-${Date.now()}`,
            title: bp.title,
            domain: bp.domain,
            toolsCount: bp.steps.length,
            lastRun: 'Just now',
            runsCount: 1,
            state: 'Active',
            blueprintId: bp.id,
          },
          ...prev,
        ];
      }
      return prev.map((w) =>
        w.blueprintId === bp.id
          ? { ...w, runsCount: w.runsCount + 1, lastRun: 'Just now', state: 'Active' }
          : w,
      );
    });
  };

  const handleLoadSavedWorkflow = (blueprintId: string) => {
    const found =
      PRESET_BLUEPRINTS.find((p) => p.id === blueprintId) ?? customBlueprints[blueprintId];
    if (found) {
      setActiveBlueprint(found);
      scrollToStudio();
    }
  };

  const handleCloneWorkflow = (wfId: string) => {
    setSavedWorkflows((prev) => {
      const target = prev.find((w) => w.id === wfId);
      if (!target) return prev;
      const cloned: SavedWorkflowRecord = {
        ...target,
        id: `wf-${Date.now()}`,
        title: `${target.title} Copy`,
        lastRun: 'Not run yet',
        runsCount: 0,
        state: 'Draft',
      };
      return [cloned, ...prev];
    });
  };

  const handleNavigateLegal = (view: 'home' | 'privacy' | 'terms' | '404') => {
    setLegalView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#000000] text-[#FFFFFF]">
      <AmbientMotionBackground />

      <div className="relative z-10 flex flex-col flex-1">
        <Header
          activeSection={activeSection}
          onLaunchStudio={scrollToStudio}
          onNavigateLegal={handleNavigateLegal}
        />

        {legalView !== 'home' ? (
          <main id="main-content" className="flex-1 pt-32 pb-24 px-4 sm:px-6">
            <div className="max-w-3xl mx-auto p-8 rounded-2xl border border-[#272727] bg-[#181818]/90 backdrop-blur-sm space-y-6">
              <button
                type="button"
                onClick={() => handleNavigateLegal('home')}
                className="button-sm inline-flex items-center gap-2 text-[#A1A1AA] hover:text-[#FFFFFF] cursor-pointer"
              >
                <ArrowLeft weight="bold" className="w-4 h-4" aria-hidden="true" />
                <span>Back to One Space</span>
              </button>

              {legalView === '404' && (
                <div className="space-y-4">
                  <p className="font-mono caption-3 text-[#3B82F6]">404</p>
                  <h1 className="heading-2 text-[#FFFFFF]">Page not found</h1>
                  <p className="body-3 text-[#A1A1AA]">
                    The requested workflow route does not exist. Return to the main studio to
                    architect or run pipelines.
                  </p>
                </div>
              )}

              {legalView === 'privacy' && (
                <div className="space-y-4">
                  <h1 className="heading-3 text-[#FFFFFF]">Privacy policy</h1>
                  <p className="body-6 text-[#A1A1AA]">
                    One Space processes workflow prompts solely to synthesize execution graphs and
                    execute user authorized adapters. OAuth 2.1 tokens and API keys stored in the
                    session vault are encrypted with AES 256 GCM and can be revoked immediately at
                    any time.
                  </p>
                </div>
              )}

              {legalView === 'terms' && (
                <div className="space-y-4">
                  <h1 className="heading-3 text-[#FFFFFF]">Terms of service</h1>
                  <p className="body-6 text-[#A1A1AA]">
                    Users retain full ownership of generated schemas, outbound copy, and rendered
                    media assets. Approval gates must be reviewed by an authorized operator before
                    dispatching external communications.
                  </p>
                </div>
              )}
            </div>
          </main>
        ) : (
          <main id="main-content" className="flex-1">
            <HeroSection
              onStartWorkflow={scrollToStudio}
              blueprint={activeBlueprint}
              onSelectBlueprint={handleSelectBlueprint}
              vault={vault}
              onAuthorizeProvider={handleAuthorizeProvider}
              onRecordRun={handleRecordRun}
            />
            <ProblemSolutionSection />
            <ScrollTransitionBand
              mode="ocean-to-space"
              kicker="From calm intent to connected depth"
              lines={['One calm surface.', 'Infinite wired execution.']}
              subcopy="As your prompt moves into orchestration, One Space links specialized models, live databases, and media engines behind a single page."
            />
            <CapabilitiesSection />
            <TaglineRevealSection />
            <WorkflowStudio
              blueprint={activeBlueprint}
              onSelectBlueprint={handleSelectBlueprint}
              vault={vault}
              onAuthorizeProvider={handleAuthorizeProvider}
              onRecordRun={handleRecordRun}
            />
            <VaultSection
              vault={vault}
              savedWorkflows={savedWorkflows}
              onToggleConnection={handleToggleConnection}
              onRefreshToken={handleRefreshToken}
              onLoadSavedWorkflow={handleLoadSavedWorkflow}
              onCloneWorkflow={handleCloneWorkflow}
            />
            <ScrollTransitionBand
              mode="space-to-ocean"
              kicker="Built for engineering, sales, and creative flow"
              lines={['Quietly automated.', 'Reviewed by humans.']}
              subcopy="Every graph pauses cleanly for approval before sending outbound sequences, altering live schemas, or exporting localized reels."
            />
            <ArchitectureSection />
            <FaqSection />
          </main>
        )}

        <FooterSection
          onLaunchStudio={scrollToStudio}
          onNavigateLegal={handleNavigateLegal}
        />
      </div>

      {/* Minimal Cookie Notice */}
      {!cookieDismissed && (
        <aside
          aria-label="Cookie preference"
          className="fixed bottom-4 right-4 z-30 max-w-sm p-4 rounded-2xl border border-[#272727] bg-[#181818]/95 backdrop-blur-md flex items-center justify-between gap-4"
        >
          <p className="caption-5 text-[#A1A1AA]">
            One Space uses essential session storage only for active workflow state.
          </p>
          <button
            type="button"
            onClick={() => setCookieDismissed(true)}
            className="button-xsm px-3 py-1.5 rounded-lg bg-[#FFFFFF] text-[#000000] hover:bg-[#E4E4E7] shrink-0 cursor-pointer"
          >
            Acknowledge
          </button>
        </aside>
      )}
    </div>
  );
}
