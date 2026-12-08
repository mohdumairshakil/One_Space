import { useEffect, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowRight,
  CheckCircle,
  Key,
  Lock,
  PauseCircle,
  Play,
  ShieldCheck,
  TerminalWindow,
  WarningCircle,
} from '@phosphor-icons/react';
import type {
  StepStatus,
  VaultConnection,
  WorkflowBlueprint,
} from '../types/workflow';
import { PRESET_BLUEPRINTS } from '../data/presets';
import { DagVisualizer } from './DagVisualizer';
import { DeliverablePreviewPane } from './DeliverablePreviewPane';
import { ScrollReveal } from './MotionPrimitives';

interface WorkflowStudioProps {
  blueprint: WorkflowBlueprint;
  onSelectBlueprint: (bp: WorkflowBlueprint) => void;
  vault: VaultConnection[];
  onAuthorizeProvider: (providerId: string) => void;
  onRecordRun: (bp: WorkflowBlueprint) => void;
}

export function WorkflowStudio({
  blueprint,
  onSelectBlueprint,
  vault,
  onAuthorizeProvider,
  onRecordRun,
}: WorkflowStudioProps) {
  const [promptInput, setPromptInput] = useState(blueprint.prompt);
  const [isArchitecting, setIsArchitecting] = useState(false);
  const [architectError, setArchitectError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'dag' | 'logs'>('preview');
  const [stepStatuses, setStepStatuses] = useState<Record<string, StepStatus>>({});
  const [stepOutputs, setStepOutputs] = useState<Record<string, string>>({});
  const [selectedStepId, setSelectedStepId] = useState<string>(blueprint.steps[0]?.id ?? '');
  const [openAuthPopover, setOpenAuthPopover] = useState<string | null>(null);
  const [tokenInputs, setTokenInputs] = useState<Record<string, string>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [pipelineNote, setPipelineNote] = useState<string | null>(null);

  useEffect(() => {
    setPromptInput(blueprint.prompt);
    const initial: Record<string, StepStatus> = {};
    const outputs: Record<string, string> = {};
    for (const s of blueprint.steps) {
      initial[s.id] = 'pending';
      outputs[s.id] = s.sampleOutput;
    }
    setStepStatuses(initial);
    setStepOutputs(outputs);
    setSelectedStepId(blueprint.steps[0]?.id ?? '');
    setOpenAuthPopover(null);
    setPipelineNote(null);
    setIsRunning(false);
  }, [blueprint]);

  const isCustomBlueprint = !PRESET_BLUEPRINTS.some((p) => p.id === blueprint.id);

  const handleArchitectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (promptInput.trim().length < 6) {
      setArchitectError('Enter at least 6 characters describing the workflow outcome.');
      return;
    }
    if (isArchitecting) return;

    setIsArchitecting(true);
    setArchitectError(null);
    setPipelineNote(null);

    try {
      const res = await fetch('/api/architect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Workflow blueprint request failed.');
      }
      if (data.blueprint) {
        onSelectBlueprint(data.blueprint as WorkflowBlueprint);
        setActiveTab('preview');
      }
    } catch (err: unknown) {
      setArchitectError(
        err instanceof Error ? err.message : 'Unable to reach workflow architect service.',
      );
    } finally {
      setIsArchitecting(false);
    }
  };

  const isProviderConnected = (providerId?: string) => {
    if (!providerId) return true;
    return Boolean(vault.find((v) => v.id === providerId)?.connected);
  };

  const runFromIndex = async (
    startIndex: number,
    currentStatuses: Record<string, StepStatus>,
    currentOutputs: Record<string, string>,
  ) => {
    setIsRunning(true);
    setPipelineNote(null);
    const nextStatuses = { ...currentStatuses };
    const nextOutputs = { ...currentOutputs };

    for (let i = startIndex; i < blueprint.steps.length; i++) {
      const step = blueprint.steps[i];
      setSelectedStepId(step.id);

      if (step.requiresAuth && !isProviderConnected(step.authProviderId)) {
        nextStatuses[step.id] = 'awaiting_auth';
        setStepStatuses({ ...nextStatuses });
        setOpenAuthPopover(step.id);
        setPipelineNote(
          `Paused at Step 0${step.order}. Authorize ${step.toolName} inline to continue piping data.`,
        );
        setIsRunning(false);
        return;
      }

      if (step.hitlGate && nextStatuses[step.id] !== 'completed') {
        nextStatuses[step.id] = 'awaiting_hitl';
        setStepStatuses({ ...nextStatuses });
        setPipelineNote(
          `Approval gate reached at Step 0${step.order}. Review and approve to finish execution.`,
        );
        setIsRunning(false);
        return;
      }

      nextStatuses[step.id] = 'running';
      setStepStatuses({ ...nextStatuses });

      if (isCustomBlueprint) {
        try {
          const prevOutput = i > 0 ? nextOutputs[blueprint.steps[i - 1].id] : blueprint.prompt;
          const res = await fetch('/api/execute-step', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              stepLabel: step.label,
              toolName: step.toolName,
              modelOrAdapter: step.modelOrAdapter,
              goal: blueprint.prompt,
              previousOutput: prevOutput,
            }),
          });
          if (res.ok) {
            const payload = await res.json();
            if (payload.output) {
              nextOutputs[step.id] = payload.output;
              setStepOutputs({ ...nextOutputs });
            }
          }
        } catch {
          // Retain sample output if step execution request times out
        }
      } else {
        await new Promise((r) => window.setTimeout(r, 320));
      }

      nextStatuses[step.id] = 'completed';
      setStepStatuses({ ...nextStatuses });
    }

    setPipelineNote('All workflow nodes completed. Final deliverable mounted in workspace.');
    onRecordRun(blueprint);
    setIsRunning(false);
  };

  const handleStartPipeline = () => {
    const resetStatuses: Record<string, StepStatus> = {};
    for (const s of blueprint.steps) {
      resetStatuses[s.id] = 'pending';
    }
    setStepStatuses(resetStatuses);
    void runFromIndex(0, resetStatuses, stepOutputs);
  };

  const handleReset = () => {
    const resetStatuses: Record<string, StepStatus> = {};
    for (const s of blueprint.steps) {
      resetStatuses[s.id] = 'pending';
    }
    setStepStatuses(resetStatuses);
    setPipelineNote(null);
    setOpenAuthPopover(null);
    setIsRunning(false);
  };

  const handleInlineAuthorize = (stepId: string, providerId?: string) => {
    if (providerId) {
      onAuthorizeProvider(providerId);
    }
    setOpenAuthPopover(null);
    const stepIdx = blueprint.steps.findIndex((s) => s.id === stepId);
    if (stepStatuses[stepId] === 'awaiting_auth' && stepIdx >= 0) {
      const updated = { ...stepStatuses, [stepId]: 'pending' as StepStatus };
      setStepStatuses(updated);
      void runFromIndex(stepIdx, updated, stepOutputs);
    }
  };

  const handleApproveHitl = async (stepId: string) => {
    const stepIdx = blueprint.steps.findIndex((s) => s.id === stepId);
    if (stepIdx < 0) return;

    const nextStatuses = { ...stepStatuses, [stepId]: 'completed' as StepStatus };
    setStepStatuses(nextStatuses);

    if (stepIdx + 1 < blueprint.steps.length) {
      void runFromIndex(stepIdx + 1, nextStatuses, stepOutputs);
    } else {
      setPipelineNote('Approved and completed. Deliverable ready in workspace.');
      onRecordRun(blueprint);
    }
  };

  const completedCount = Object.values(stepStatuses).filter((s) => s === 'completed').length;
  const hasExecutedSteps = completedCount > 0;

  return (
    <section id="studio" className="bg-[#000000]/75 py-20 px-4 sm:px-6">
      <ScrollReveal className="max-w-5xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-[680px]">
            <p className="caption-1 text-[#E6D5C8] mb-3">Live interactive studio</p>
            <h2 className="heading-3 text-[#FFFFFF]">
              Generate, authorize, and run workflows in one place
            </h2>
            <p className="body-6 text-[#A1A1AA] mt-2">
              Pick a preset pipeline or type any plain English goal. Authorize tools inline and
              inspect the live deliverable on the right.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#181818] border border-[#146C7E]/45 rounded-xl w-fit">
            {PRESET_BLUEPRINTS.map((preset) => {
              const active = blueprint.id === preset.id;
              const shortName =
                preset.outputKind === 'media_reel'
                  ? 'Localized Reel'
                  : preset.outputKind === 'sales_pipeline'
                    ? 'Apollo to Gmail'
                    : 'Supabase CRM';
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectBlueprint(preset)}
                  className={`button-xsm px-3 py-1.5 rounded-lg transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer ${
                    active
                      ? 'bg-[#5CC4D6] text-[#000000]'
                      : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                  }`}
                >
                  {shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Prompt Architect Input */}
        <form
          onSubmit={handleArchitectSubmit}
          className="mb-8 p-4 rounded-2xl border border-[#146C7E]/45 bg-[#181818]"
        >
          <label htmlFor="architect-prompt" className="block caption-4 text-[#DCEBF2] mb-2">
            Describe your goal across software, outbound sales, or localized media
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="architect-prompt"
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Build a client onboarding portal on Supabase with Slack alerts..."
              className="flex-1 px-3 py-2 body-6 bg-[#1F1F1F] border border-[#272727] rounded-lg text-[#FFFFFF] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#5CC4D6]"
            />
            <button
              type="submit"
              disabled={isArchitecting}
              className="button-sm inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] disabled:bg-[#272727] disabled:text-[#71717A] active:scale-[0.98] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
            >
              <span>{isArchitecting ? 'Architecting' : 'Generate blueprint'}</span>
              <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {architectError && (
            <div
              role="alert"
              className="mt-3 p-3 rounded-lg border border-[#EF4444]/40 bg-[#1F1F1F] flex items-start gap-2 caption-4 text-[#EF4444]"
            >
              <WarningCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{architectError}</span>
            </div>
          )}
        </form>

        {/* Layout Skeleton while Architecting vs Live 2-Column Studio */}
        {isArchitecting ? (
          <div
            aria-label="Generating workflow blueprint"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            <div className="lg:col-span-6 p-6 rounded-2xl border border-[#272727] bg-[#181818] space-y-4">
              <div className="h-6 w-48 rounded bg-[#272727] animate-pulse" />
              <div className="h-16 w-full rounded-xl bg-[#1F1F1F] animate-pulse" />
              <div className="h-24 w-full rounded-xl bg-[#1F1F1F] animate-pulse" />
              <div className="h-24 w-full rounded-xl bg-[#1F1F1F] animate-pulse" />
            </div>
            <div className="lg:col-span-6 p-6 rounded-2xl border border-[#272727] bg-[#181818] space-y-4">
              <div className="h-8 w-56 rounded-lg bg-[#272727] animate-pulse" />
              <div className="aspect-video w-full rounded-xl bg-[#1F1F1F] animate-pulse" />
              <div className="h-20 w-full rounded-xl bg-[#1F1F1F] animate-pulse" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Pane: Conversation & Inline Auth */}
            <div className="lg:col-span-6 p-4 rounded-2xl border border-[#272727] bg-[#181818] space-y-4">
              <div className="p-3 rounded-xl bg-[#1F1F1F] border border-[#272727] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="title-4 text-[#FFFFFF]">{blueprint.title}</p>
                  <p className="caption-5 text-[#A1A1AA]">
                    {blueprint.domain.charAt(0).toUpperCase() + blueprint.domain.slice(1)} ·{' '}
                    {blueprint.estimatedSavings}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="button-xsm inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#272727] text-[#E4E4E7] hover:bg-[#313131] active:scale-[0.98] transition-[transform,background-color] duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
                  >
                    <ArrowCounterClockwise weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={handleStartPipeline}
                    className="button-xsm inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] disabled:bg-[#272727] disabled:text-[#71717A] active:scale-[0.98] transition-[transform,background-color] duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
                  >
                    <Play weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isRunning ? 'Executing' : 'Run pipeline'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
                <div className="flex justify-end">
                  <div className="max-w-[90%] p-3 rounded-xl bg-[#0E4D5E] border border-[#2E8DA3]/60 body-6 text-[#FFFFFF]">
                    {blueprint.prompt}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="caption-4 text-[#5CC4D6] mb-1">
                      One_Space architect · specialized model plan
                    </p>
                    <p className="body-6 text-[#A1A1AA]">{blueprint.summary}</p>
                  </div>

                  {pipelineNote && (
                    <div className="p-3 rounded-lg border border-[#313131] bg-[#1F1F1F] caption-4 text-[#E4E4E7]">
                      {pipelineNote}
                    </div>
                  )}

                  <div className="space-y-3">
                    {blueprint.steps.map((step) => {
                      const status = stepStatuses[step.id] ?? 'pending';
                      const conn = step.authProviderId
                        ? vault.find((v) => v.id === step.authProviderId)
                        : undefined;
                      const authConnected = !step.requiresAuth || Boolean(conn?.connected);
                      const popoverOpen = openAuthPopover === step.id;

                      return (
                        <div
                          key={step.id}
                          className={`p-4 rounded-xl border bg-[#1F1F1F] space-y-3 transition-colors duration-300 ${
                            status === 'awaiting_auth' || status === 'awaiting_hitl'
                              ? 'border-[#F59E0B]'
                              : status === 'completed'
                                ? 'border-[#313131]'
                                : 'border-[#272727]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-mono caption-5 text-[#A1A1AA] tabular-nums">
                                0{step.order} · {step.toolName} · {step.modelOrAdapter}
                              </p>
                              <h3 className="title-4 text-[#FFFFFF] mt-1">{step.label}</h3>
                            </div>

                            <div className="shrink-0 text-right">
                              {status === 'completed' && (
                                <span className="inline-flex items-center gap-1 caption-4 text-[#22C55E]">
                                  <CheckCircle weight="fill" className="w-4 h-4" aria-hidden="true" />
                                  <span>Piped</span>
                                </span>
                              )}
                              {status === 'running' && (
                                <span className="caption-4 text-[#5CC4D6]">Executing</span>
                              )}
                              {status === 'awaiting_hitl' && (
                                <span className="inline-flex items-center gap-1 caption-4 text-[#F59E0B]">
                                  <PauseCircle weight="fill" className="w-4 h-4" aria-hidden="true" />
                                  <span>Approval gate</span>
                                </span>
                              )}
                              {status === 'awaiting_auth' && (
                                <span className="inline-flex items-center gap-1 caption-4 text-[#F59E0B]">
                                  <Lock weight="fill" className="w-4 h-4" aria-hidden="true" />
                                  <span>Auth required</span>
                                </span>
                              )}
                              {status === 'pending' && (
                                <span className="caption-5 text-[#9B9B9B]">Queued</span>
                              )}
                            </div>
                          </div>

                          <p className="caption-2 text-[#A1A1AA]">{step.rationale}</p>

                          <p className="font-mono caption-5 text-[#9B9B9B]">
                            {step.inputFrom} → {step.outputFormat}
                          </p>

                          {/* Inline Zero-Switch Auth Block */}
                          {step.requiresAuth && (
                            <div className="p-3 rounded-lg bg-[#181818] border border-[#272727] space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2 caption-4">
                                  {authConnected ? (
                                    <ShieldCheck
                                      weight="fill"
                                      className="w-4 h-4 text-[#22C55E] shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Key
                                      weight="fill"
                                      className="w-4 h-4 text-[#F59E0B] shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="text-[#FFFFFF]">
                                    {step.toolName} · {step.authType || 'OAuth 2.1'}
                                  </span>
                                  <span className="text-[#71717A]">·</span>
                                  <span
                                    className={
                                      authConnected ? 'text-[#22C55E]' : 'text-[#A1A1AA]'
                                    }
                                  >
                                    {authConnected ? 'Connected' : 'Not authorized'}
                                  </span>
                                </div>

                                {!authConnected && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenAuthPopover(popoverOpen ? null : step.id)
                                    }
                                    className="button-xsm px-3 py-1.5 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] active:scale-[0.98] transition-[transform,background-color] duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
                                  >
                                    {popoverOpen ? 'Close' : 'Authorize inline'}
                                  </button>
                                )}
                              </div>

                              {step.scopes && step.scopes.length > 0 && (
                                <p className="font-mono caption-5 text-[#9B9B9B]">
                                  Scopes: {step.scopes.join(' · ')}
                                </p>
                              )}

                              {popoverOpen && !authConnected && (
                                <div className="p-3 rounded bg-[#1F1F1F] border border-[#146C7E]/60 space-y-2">
                                  <p className="caption-3 text-[#FFFFFF]">
                                    Inline {step.authType || 'OAuth 2.1'} grant for {step.toolName}
                                  </p>
                                  {step.authType === 'API Token' ? (
                                    <div className="flex flex-col sm:flex-row gap-2">
                                      <input
                                        type="password"
                                        value={tokenInputs[step.id] ?? ''}
                                        onChange={(e) =>
                                          setTokenInputs((prev) => ({
                                            ...prev,
                                            [step.id]: e.target.value,
                                          }))
                                        }
                                        placeholder="Workspace key or bind demo key"
                                        aria-label={`${step.toolName} API token`}
                                        className="flex-1 px-3 py-1.5 caption-5 bg-[#181818] border border-[#272727] rounded text-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#5CC4D6]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleInlineAuthorize(step.id, step.authProviderId)
                                        }
                                        className="button-xsm px-3 py-1.5 rounded bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        Bind token
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <p className="caption-5 text-[#A1A1AA]">
                                        Stores scoped access inside your encrypted session vault.
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleInlineAuthorize(step.id, step.authProviderId)
                                        }
                                        className="button-xsm px-3 py-1.5 rounded bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        Grant OAuth access
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {status === 'awaiting_hitl' && (
                            <div className="p-3 rounded-lg bg-[#181818] border border-[#F59E0B] flex flex-wrap items-center justify-between gap-3">
                              <p className="caption-4 text-[#E4E4E7] max-w-md">
                                {step.hitlPrompt ||
                                  'Review piped output before executing final external action.'}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleApproveHitl(step.id)}
                                className="button-xsm px-3 py-2 rounded-lg bg-[#22C55E] text-[#000000] hover:bg-[#16A34A] active:scale-[0.98] transition-[transform,background-color] duration-300 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Approve and continue
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Pane: Segmented Preview / Visual DAG / Data Pipe Logs */}
            <div className="lg:col-span-6 p-4 rounded-2xl border border-[#272727] bg-[#181818] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-[#1F1F1F] border border-[#272727] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className={`button-xsm px-3 py-1.5 rounded-lg transition-colors duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer ${
                      activeTab === 'preview'
                        ? 'bg-[#5CC4D6] text-[#000000]'
                        : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                    }`}
                  >
                    Output preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('dag')}
                    className={`button-xsm px-3 py-1.5 rounded-lg transition-colors duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer ${
                      activeTab === 'dag'
                        ? 'bg-[#5CC4D6] text-[#000000]'
                        : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                    }`}
                  >
                    Visual graph
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className={`button-xsm px-3 py-1.5 rounded-lg transition-colors duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer ${
                      activeTab === 'logs'
                        ? 'bg-[#5CC4D6] text-[#000000]'
                        : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                    }`}
                  >
                    Data logs
                  </button>
                </div>

                <span className="font-mono caption-4 text-[#E6D5C8] tabular-nums">
                  {completedCount}/{blueprint.steps.length} piped
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#1F1F1F] border border-[#272727]">
                {activeTab === 'preview' && (
                  <DeliverablePreviewPane
                    blueprint={blueprint}
                    hasExecutedSteps={hasExecutedSteps}
                  />
                )}

                {activeTab === 'dag' && (
                  <DagVisualizer
                    steps={blueprint.steps}
                    stepStatuses={stepStatuses}
                    vault={vault}
                    selectedStepId={selectedStepId}
                    onSelectStep={(id) => {
                      setSelectedStepId(id);
                      setActiveTab('logs');
                    }}
                  />
                )}

                {activeTab === 'logs' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="caption-4 text-[#9B9B9B]">Typed step outputs</p>
                        <h4 className="title-2 text-[#FFFFFF] mt-1">
                          Data pipe payload inspector
                        </h4>
                      </div>
                      <TerminalWindow weight="regular" className="w-5 h-5 text-[#A1A1AA]" aria-hidden="true" />
                    </div>

                    <div className="space-y-3 max-h-[520px] overflow-y-auto">
                      {blueprint.steps.map((step) => {
                        const status = stepStatuses[step.id] ?? 'pending';
                        const outputText = stepOutputs[step.id] ?? step.sampleOutput;
                        return (
                          <div
                            key={step.id}
                            className={`p-3 rounded-lg border ${
                              selectedStepId === step.id
                                ? 'border-[#5CC4D6] bg-[#181818]'
                                : 'border-[#272727] bg-[#181818]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 mb-2">
                              <span className="font-mono caption-4 text-[#FFFFFF]">
                                0{step.order} · {step.toolName} → {step.outputFormat}
                              </span>
                              <span className="caption-5 text-[#A1A1AA]">
                                {status === 'completed' ? 'Live output' : 'Schema sample'}
                              </span>
                            </div>
                            <pre className="font-mono caption-5 text-[#A1A1AA] overflow-x-auto">
                              {outputText}
                            </pre>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </ScrollReveal>
    </section>
  );
}
