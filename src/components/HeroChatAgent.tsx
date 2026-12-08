import { useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowUp,
  CheckCircle,
  Key,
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

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface HeroChatAgentProps {
  blueprint: WorkflowBlueprint;
  onSelectBlueprint: (bp: WorkflowBlueprint) => void;
  vault: VaultConnection[];
  onAuthorizeProvider: (providerId: string) => void;
  onRecordRun: (bp: WorkflowBlueprint) => void;
}

const STARTER_PROMPTS = [
  {
    label: 'Build a Supabase CRM with Slack alerts',
    presetId: 'preset-crm-app',
  },
  {
    label: 'Apollo to Gmail outbound sequence',
    presetId: 'preset-sales-pipeline',
  },
  {
    label: 'Localized 30s product launch reel',
    presetId: 'preset-media-reel',
  },
];

export function HeroChatAgent({
  blueprint,
  onSelectBlueprint,
  vault,
  onAuthorizeProvider,
  onRecordRun,
}: HeroChatAgentProps) {
  const [hasStarted, setHasStarted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'preview' | 'graph' | 'logs'>('preview');
  const [stepStatuses, setStepStatuses] = useState<Record<string, StepStatus>>({});
  const [stepOutputs, setStepOutputs] = useState<Record<string, string>>({});
  const [selectedStepId, setSelectedStepId] = useState<string>(blueprint.steps[0]?.id ?? '');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionNote, setExecutionNote] = useState<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const initStatuses: Record<string, StepStatus> = {};
    const initOutputs: Record<string, string> = {};
    for (const step of blueprint.steps) {
      initStatuses[step.id] = 'pending';
      initOutputs[step.id] = step.sampleOutput;
    }
    setStepStatuses(initStatuses);
    setStepOutputs(initOutputs);
    setSelectedStepId(blueprint.steps[0]?.id ?? '');
    setExecutionNote(null);
    setIsExecuting(false);
  }, [blueprint]);

  useEffect(() => {
    const container = chatScrollRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isThinking]);

  const isCustomBlueprint = !PRESET_BLUEPRINTS.some((p) => p.id === blueprint.id);

  const isProviderConnected = (providerId?: string) => {
    if (!providerId) return true;
    return Boolean(vault.find((v) => v.id === providerId)?.connected);
  };

  const handleStarterClick = (presetId: string) => {
    const preset = PRESET_BLUEPRINTS.find((p) => p.id === presetId);
    if (!preset) return;
    setHasStarted(true);
    onSelectBlueprint(preset);
    setMessages([
      { id: `u-${Date.now()}`, role: 'user', text: preset.prompt },
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: `Designed ${preset.title} across ${preset.steps.length} wired steps. Inspect the realtime preview on the right or ask for changes below.`,
      },
    ]);
    setChatError(null);
    setPreviewTab('preview');
  };

  const handleNewChat = () => {
    setHasStarted(false);
    setMessages([]);
    setChatInput('');
    setChatError(null);
    setExecutionNote(null);
  };

  const submitPrompt = async (trimmed: string) => {
    if (!trimmed || isThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setHasStarted(true);
    setMessages(nextHistory);
    setChatInput('');
    setChatError(null);
    setIsThinking(true);

    try {
      const res = await fetch('/api/chat-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          currentBlueprint: hasStarted ? blueprint : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate workflow response.');
      }

      if (data.blueprint) {
        onSelectBlueprint(data.blueprint as WorkflowBlueprint);
        setPreviewTab('preview');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            data.reply ||
            'Updated the workflow graph and realtime preview based on your request.',
        },
      ]);
    } catch (err: unknown) {
      const errText =
        err instanceof Error ? err.message : 'Unable to reach One_Space AI agent.';
      setChatError(errText);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitPrompt(chatInput.trim());
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitPrompt(chatInput.trim());
    }
  };

  const runFromStep = async (
    startIdx: number,
    currentStatuses: Record<string, StepStatus>,
    currentOutputs: Record<string, string>,
  ) => {
    setIsExecuting(true);
    setExecutionNote(null);
    const nextStatuses = { ...currentStatuses };
    const nextOutputs = { ...currentOutputs };

    for (let i = startIdx; i < blueprint.steps.length; i++) {
      const step = blueprint.steps[i];
      setSelectedStepId(step.id);

      if (step.requiresAuth && !isProviderConnected(step.authProviderId)) {
        nextStatuses[step.id] = 'awaiting_auth';
        setStepStatuses({ ...nextStatuses });
        setExecutionNote(
          `Paused at Step 0${step.order}. Click Authorize ${step.toolName} inline to continue.`,
        );
        setIsExecuting(false);
        return;
      }

      if (step.hitlGate && nextStatuses[step.id] !== 'completed') {
        nextStatuses[step.id] = 'awaiting_hitl';
        setStepStatuses({ ...nextStatuses });
        setExecutionNote(
          `Approval gate reached at Step 0${step.order}. Review and approve to finish execution.`,
        );
        setIsExecuting(false);
        return;
      }

      nextStatuses[step.id] = 'running';
      setStepStatuses({ ...nextStatuses });

      if (isCustomBlueprint) {
        try {
          const prevOut = i > 0 ? nextOutputs[blueprint.steps[i - 1].id] : blueprint.prompt;
          const res = await fetch('/api/execute-step', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              stepLabel: step.label,
              toolName: step.toolName,
              modelOrAdapter: step.modelOrAdapter,
              goal: blueprint.prompt,
              previousOutput: prevOut,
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
          // Keep existing sample output if single step preview times out
        }
      } else {
        await new Promise((r) => window.setTimeout(r, 300));
      }

      nextStatuses[step.id] = 'completed';
      setStepStatuses({ ...nextStatuses });
    }

    setExecutionNote('Workflow execution completed. Live deliverable updated in preview.');
    onRecordRun(blueprint);
    setMessages((prev) => [
      ...prev,
      {
        id: `a-exec-${Date.now()}`,
        role: 'assistant',
        text: `Executed ${blueprint.title} across all ${blueprint.steps.length} steps. You can inspect or edit the live output on the right.`,
      },
    ]);
    setIsExecuting(false);
  };

  const handleRunWorkflow = () => {
    const resetStatuses: Record<string, StepStatus> = {};
    for (const step of blueprint.steps) {
      resetStatuses[step.id] = 'pending';
    }
    setStepStatuses(resetStatuses);
    void runFromStep(0, resetStatuses, stepOutputs);
  };

  const handleInlineAuthAndResume = (stepId: string, providerId?: string) => {
    if (providerId) {
      onAuthorizeProvider(providerId);
    }
    const idx = blueprint.steps.findIndex((s) => s.id === stepId);
    if (stepStatuses[stepId] === 'awaiting_auth' && idx >= 0) {
      const nextStatuses = { ...stepStatuses, [stepId]: 'pending' as StepStatus };
      setStepStatuses(nextStatuses);
      void runFromStep(idx, nextStatuses, stepOutputs);
    }
  };

  const handleApproveHitl = (stepId: string) => {
    const idx = blueprint.steps.findIndex((s) => s.id === stepId);
    if (idx < 0) return;
    const nextStatuses = { ...stepStatuses, [stepId]: 'completed' as StepStatus };
    setStepStatuses(nextStatuses);
    if (idx + 1 < blueprint.steps.length) {
      void runFromStep(idx + 1, nextStatuses, stepOutputs);
    } else {
      setExecutionNote('Approved and completed.');
      onRecordRun(blueprint);
    }
  };

  const completedCount = Object.values(stepStatuses).filter((s) => s === 'completed').length;
  const authSteps = blueprint.steps.filter((s) => s.requiresAuth);
  const hitlPendingStep = blueprint.steps.find((s) => stepStatuses[s.id] === 'awaiting_hitl');

  // Initial minimal AI chat box (Claude / ChatGPT style) before conversation starts
  if (!hasStarted) {
    return (
      <div className="max-w-[680px] mx-auto w-full space-y-4">
        <form
          onSubmit={handleSendMessage}
          className="p-3 rounded-2xl bg-[#181818]/90 backdrop-blur-md border border-[#146C7E]/50 space-y-3 transition-colors duration-300 focus-within:border-[#5CC4D6]"
        >
          <textarea
            id="hero-chat-input"
            rows={3}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder="Describe a workflow to design, authorize, and run..."
            aria-label="Describe a workflow to design, authorize, and run"
            className="w-full px-2 py-1 bg-transparent text-[#FFFFFF] body-3 placeholder:text-[#71717A] resize-none focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="caption-5 text-[#A1A1AA] px-2">
              Press Enter to start
            </span>
            <button
              type="submit"
              disabled={isThinking || !chatInput.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] disabled:bg-[#272727] disabled:text-[#71717A] active:scale-[0.98] flex items-center justify-center transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
            >
              <ArrowUp weight="bold" className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {STARTER_PROMPTS.map((item) => (
            <button
              key={item.presetId}
              type="button"
              onClick={() => handleStarterClick(item.presetId)}
              className="caption-4 px-3 py-2 rounded-xl bg-[#181818]/85 border border-[#146C7E]/40 text-[#DCEBF2] hover:text-[#FFFFFF] hover:border-[#5CC4D6] hover:bg-[#0E4D5E]/40 active:scale-[0.98] transition-[transform,color,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Expanded active conversation + realtime preview split
  return (
    <div className="p-2 rounded-2xl bg-[#181818]/92 backdrop-blur-md border border-[#146C7E]/50 space-y-2">
      <div className="p-3 bg-[#1F1F1F] border border-[#272727] rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="title-4 text-[#5CC4D6] whitespace-nowrap">One_Space</span>
          <span className="text-[#71717A]" aria-hidden="true">·</span>
          <span className="caption-2 text-[#DCEBF2] truncate max-w-[240px]">
            {blueprint.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="button-xsm inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#272727] text-[#E4E4E7] hover:bg-[#313131] active:scale-[0.98] transition-[transform,background-color] duration-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowCounterClockwise weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New chat</span>
          </button>
          <button
            type="button"
            disabled={isExecuting}
            onClick={handleRunWorkflow}
            className="button-xsm inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] disabled:bg-[#272727] disabled:text-[#71717A] active:scale-[0.98] transition-[transform,background-color] duration-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isExecuting ? 'Executing' : 'Execute workflow'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
        {/* Left: Conversational Agent Stream */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-[#1F1F1F] border border-[#272727] p-3 min-h-[440px] max-h-[560px]">
          <div className="space-y-3 flex-1 overflow-y-auto pr-1" ref={chatScrollRef}>
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[92%] p-3 rounded-lg body-6 ${
                      msg.role === 'user'
                        ? 'bg-[#0E4D5E] text-[#FFFFFF] border border-[#2E8DA3]/60'
                        : 'bg-[#181818] border border-[#272727] text-[#E4E4E7]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {isThinking && (
                <div className="p-3 rounded-lg bg-[#181818] border border-[#272727] space-y-2">
                  <div className="h-3 w-32 rounded bg-[#272727] animate-pulse" />
                  <div className="h-3 w-48 rounded bg-[#272727] animate-pulse" />
                </div>
              )}
            </div>

            {authSteps.length > 0 && (
              <div className="p-3 rounded-lg bg-[#181818] border border-[#272727] space-y-2">
                <p className="caption-4 text-[#9B9B9B]">Inline tool permissions</p>
                <div className="space-y-2">
                  {authSteps.map((step) => {
                    const connected = isProviderConnected(step.authProviderId);
                    const waiting = stepStatuses[step.id] === 'awaiting_auth';
                    return (
                      <div
                        key={step.id}
                        className="flex items-center justify-between gap-2 caption-5"
                      >
                        <span className="inline-flex items-center gap-1.5 text-[#E4E4E7]">
                          {connected ? (
                            <ShieldCheck weight="fill" className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                          ) : (
                            <Key weight="fill" className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                          )}
                          <span>{step.toolName}</span>
                        </span>
                        {connected ? (
                          <span className="inline-flex items-center gap-1 text-[#22C55E]">
                            <CheckCircle weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Connected</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleInlineAuthAndResume(step.id, step.authProviderId)}
                            className={`button-xsm px-2.5 py-1 rounded transition-colors cursor-pointer ${
                              waiting
                                ? 'bg-[#F59E0B] text-[#000000]'
                                : 'bg-[#272727] text-[#FFFFFF] hover:bg-[#313131]'
                            }`}
                          >
                            Authorize inline
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {hitlPendingStep && (
              <div className="p-3 rounded-lg bg-[#181818] border border-[#F59E0B] space-y-2">
                <div className="flex items-center gap-2 caption-3 text-[#F59E0B]">
                  <PauseCircle weight="fill" className="w-4 h-4" aria-hidden="true" />
                  <span>Approval required</span>
                </div>
                <p className="caption-5 text-[#E4E4E7]">
                  {hitlPendingStep.hitlPrompt ||
                    'Confirm the preview on the right before continuing execution.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleApproveHitl(hitlPendingStep.id)}
                  className="button-xsm px-3 py-1.5 rounded-lg bg-[#22C55E] text-[#000000] hover:bg-[#16A34A] cursor-pointer"
                >
                  Approve and continue
                </button>
              </div>
            )}

            {executionNote && (
              <p className="caption-5 text-[#A1A1AA] px-1">{executionNote}</p>
            )}

            {chatError && (
              <div
                role="alert"
                className="p-2.5 rounded-lg border border-[#EF4444]/40 bg-[#181818] flex items-start gap-2 caption-5 text-[#EF4444]"
              >
                <WarningCircle weight="fill" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{chatError}</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSendMessage} className="mt-3 pt-2 flex items-center gap-2">
            <input
              id="hero-chat-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask One_Space to modify or add steps..."
              aria-label="Ask One_Space to modify or add steps"
              className="flex-1 px-3 py-2 body-6 bg-[#181818] border border-[#272727] rounded-lg text-[#FFFFFF] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#5CC4D6]"
            />
            <button
              type="submit"
              disabled={isThinking || !chatInput.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] disabled:bg-[#272727] disabled:text-[#71717A] active:scale-[0.98] flex items-center justify-center transition-[transform,background-color] duration-300 shrink-0 cursor-pointer"
            >
              <ArrowUp weight="bold" className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* Right: Realtime Preview Canvas */}
        <div className="lg:col-span-7 rounded-xl bg-[#1F1F1F] border border-[#272727] p-4 flex flex-col gap-4 max-h-[560px] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#181818] border border-[#272727] rounded-lg">
              <button
                type="button"
                onClick={() => setPreviewTab('preview')}
                className={`button-xsm px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  previewTab === 'preview'
                    ? 'bg-[#5CC4D6] text-[#000000]'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                }`}
              >
                Realtime preview
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('graph')}
                className={`button-xsm px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  previewTab === 'graph'
                    ? 'bg-[#5CC4D6] text-[#000000]'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                }`}
              >
                Workflow steps
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('logs')}
                className={`button-xsm px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  previewTab === 'logs'
                    ? 'bg-[#5CC4D6] text-[#000000]'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                }`}
              >
                Live payload
              </button>
            </div>

            <span className="font-mono caption-5 text-[#E6D5C8] tabular-nums">
              {completedCount}/{blueprint.steps.length} steps run
            </span>
          </div>

          {isThinking ? (
            <div className="space-y-3 py-4">
              <div className="h-6 w-52 rounded bg-[#272727] animate-pulse" />
              <div className="aspect-video w-full rounded-xl bg-[#181818] animate-pulse" />
              <div className="h-20 w-full rounded-xl bg-[#181818] animate-pulse" />
            </div>
          ) : (
            <>
              {previewTab === 'preview' && (
                <DeliverablePreviewPane
                  blueprint={blueprint}
                  hasExecutedSteps={completedCount > 0}
                />
              )}

              {previewTab === 'graph' && (
                <DagVisualizer
                  steps={blueprint.steps}
                  stepStatuses={stepStatuses}
                  vault={vault}
                  selectedStepId={selectedStepId}
                  onSelectStep={(id) => {
                    setSelectedStepId(id);
                    setPreviewTab('logs');
                  }}
                />
              )}

              {previewTab === 'logs' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="caption-4 text-[#A1A1AA]">Step payload stream</p>
                    <TerminalWindow weight="regular" className="w-4 h-4 text-[#A1A1AA]" aria-hidden="true" />
                  </div>
                  {blueprint.steps.map((step) => (
                    <div
                      key={step.id}
                      className={`p-3 rounded-lg border bg-[#181818] ${
                        selectedStepId === step.id ? 'border-[#5CC4D6]' : 'border-[#272727]'
                      }`}
                    >
                      <p className="font-mono caption-5 text-[#DCEBF2] mb-1.5">
                        0{step.order} · {step.toolName} → {step.outputFormat}
                      </p>
                      <pre className="font-mono caption-5 text-[#A1A1AA] overflow-x-auto">
                        {stepOutputs[step.id] ?? step.sampleOutput}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
