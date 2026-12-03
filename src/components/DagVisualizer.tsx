import { ArrowDown, CheckCircle, Lock, PauseCircle } from '@phosphor-icons/react';
import type { StepStatus, VaultConnection, WorkflowStep } from '../types/workflow';

interface DagVisualizerProps {
  steps: WorkflowStep[];
  stepStatuses: Record<string, StepStatus>;
  vault: VaultConnection[];
  selectedStepId: string;
  onSelectStep: (id: string) => void;
}

export function DagVisualizer({
  steps,
  stepStatuses,
  vault,
  selectedStepId,
  onSelectStep,
}: DagVisualizerProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="caption-4 text-[#9B9B9B]">Directed acyclic graph topology</p>
          <h4 className="title-2 text-[#FFFFFF] mt-1">Execution sequence</h4>
        </div>
        <span className="font-mono caption-4 text-[#A1A1AA] tabular-nums">
          {steps.length} nodes
        </span>
      </div>

      <div className="flex flex-col items-stretch">
        {steps.map((step, index) => {
          const status = stepStatuses[step.id] ?? 'pending';
          const conn = step.authProviderId
            ? vault.find((v) => v.id === step.authProviderId)
            : undefined;
          const isAuthConnected = !step.requiresAuth || Boolean(conn?.connected);
          const isSelected = selectedStepId === step.id;

          return (
            <div key={step.id} className="flex flex-col items-stretch">
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={`text-left p-4 rounded-xl border transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer ${
                  isSelected
                    ? 'border-[#FFFFFF] bg-[#272727]'
                    : 'border-[#272727] bg-[#1F1F1F] hover:border-[#313131]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono caption-4 text-[#A1A1AA] tabular-nums">
                      Node 0{step.order} · {step.toolName}
                    </p>
                    <p className="title-4 text-[#FFFFFF] mt-1">{step.label}</p>
                    <p className="caption-2 text-[#A1A1AA] mt-1">{step.modelOrAdapter}</p>
                  </div>

                  <div className="text-right shrink-0">
                    {status === 'completed' && (
                      <span className="inline-flex items-center gap-1 caption-4 text-[#22C55E]">
                        <CheckCircle weight="fill" className="w-4 h-4" aria-hidden="true" />
                        <span>Completed</span>
                      </span>
                    )}
                    {status === 'awaiting_hitl' && (
                      <span className="inline-flex items-center gap-1 caption-4 text-[#F59E0B]">
                        <PauseCircle weight="fill" className="w-4 h-4" aria-hidden="true" />
                        <span>Review gate</span>
                      </span>
                    )}
                    {status !== 'completed' && status !== 'awaiting_hitl' && (
                      <span className="inline-flex items-center gap-1 caption-4 text-[#A1A1AA]">
                        {!isAuthConnected && (
                          <Lock weight="fill" className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                        )}
                        <span>
                          {!isAuthConnected
                            ? 'Needs auth'
                            : status === 'running'
                              ? 'Piping'
                              : 'Ready'}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 p-2 rounded-lg bg-[#181818] flex flex-wrap items-center justify-between gap-2 caption-5 text-[#A1A1AA]">
                  <span>In: {step.inputFrom}</span>
                  <span className="font-mono text-[#E4E4E7]">Out: {step.outputFormat}</span>
                </div>
              </button>

              {index < steps.length - 1 && (
                <div className="flex items-center justify-center py-2 text-[#A1A1AA]">
                  <div className="flex items-center gap-2 font-mono caption-5">
                    <ArrowDown weight="bold" className="w-3.5 h-3.5 text-[#3B82F6]" aria-hidden="true" />
                    <span>Pipes {step.outputFormat}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
