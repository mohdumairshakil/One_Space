import { ArrowsClockwise, Copy, Play, ShieldCheck, ShieldSlash } from '@phosphor-icons/react';
import type { SavedWorkflowRecord, VaultConnection } from '../types/workflow';
import { ScrollReveal } from './MotionPrimitives';

interface VaultSectionProps {
  vault: VaultConnection[];
  savedWorkflows: SavedWorkflowRecord[];
  onToggleConnection: (id: string) => void;
  onRefreshToken: (id: string) => void;
  onLoadSavedWorkflow: (blueprintId: string) => void;
  onCloneWorkflow: (wfId: string) => void;
}

export function VaultSection({
  vault,
  savedWorkflows,
  onToggleConnection,
  onRefreshToken,
  onLoadSavedWorkflow,
  onCloneWorkflow,
}: VaultSectionProps) {
  const connectedCount = vault.filter((v) => v.connected).length;

  return (
    <section id="vault" className="bg-[#181818]/80 py-20 px-4 sm:px-6">
      <ScrollReveal className="max-w-5xl mx-auto space-y-16">
        {/* Credential Vault Table */}
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div className="max-w-[680px]">
              <p className="caption-1 text-[#E6D5C8] mb-3">Encrypted credential vault</p>
              <h2 className="heading-3 text-[#FFFFFF]">
                AES 256 token storage and inline OAuth control
              </h2>
              <p className="body-6 text-[#A1A1AA] mt-2">
                Authorizations granted inside the studio sync directly here with scoped
                permissions, automated background refresh, and instant revocation.
              </p>
            </div>
            <p className="font-mono caption-4 text-[#5CC4D6] tabular-nums">
              {connectedCount}/{vault.length} providers connected
            </p>
          </div>

          <div className="overflow-x-auto border border-[#272727] rounded-2xl bg-[#1F1F1F]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="caption-4 text-[#9B9B9B] bg-[#181818]">
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Protocol</th>
                  <th className="py-3 px-4">Scoped permissions</th>
                  <th className="py-3 px-4">Encryption</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#272727] body-6">
                {vault.map((item) => (
                  <tr key={item.id} className="hover:bg-[#272727]/50 transition-colors duration-200">
                    <td className="py-4 px-4">
                      <p className="body-5 text-[#FFFFFF]">{item.provider}</p>
                      <p className="caption-5 text-[#A1A1AA]">{item.category}</p>
                    </td>
                    <td className="py-4 px-4 font-mono caption-4 text-[#E4E4E7]">
                      {item.authMethod}
                    </td>
                    <td className="py-4 px-4 font-mono caption-5 text-[#A1A1AA]">
                      {item.scopes.join(' · ')}
                    </td>
                    <td className="py-4 px-4 font-mono caption-5 text-[#E4E4E7]">
                      {item.encryption}
                      {item.tokenPreview && (
                        <span className="block text-[#9B9B9B]">{item.tokenPreview}</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      {item.connected ? (
                        <span className="inline-flex items-center gap-1.5 caption-4 text-[#22C55E]">
                          <ShieldCheck weight="fill" className="w-4 h-4" aria-hidden="true" />
                          <span>Connected ({item.connectedAt || 'Active'})</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 caption-4 text-[#A1A1AA]">
                          <ShieldSlash weight="regular" className="w-4 h-4" aria-hidden="true" />
                          <span>Disconnected</span>
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        {item.connected && (
                          <button
                            type="button"
                            onClick={() => onRefreshToken(item.id)}
                            className="button-xsm inline-flex items-center gap-1 text-[#A1A1AA] hover:text-[#FFFFFF] cursor-pointer"
                          >
                            <ArrowsClockwise weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Refresh</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleConnection(item.id)}
                          className={`button-xsm hover:underline cursor-pointer ${
                            item.connected ? 'text-[#EF4444]' : 'text-[#5CC4D6]'
                          }`}
                        >
                          {item.connected ? 'Revoke' : 'Connect'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Saved Workflows */}
        <div>
          <div className="max-w-[680px] mb-6">
            <h3 className="heading-4 text-[#FFFFFF]">Saved workspace workflows</h3>
            <p className="body-6 text-[#A1A1AA] mt-2">
              Revisit, clone, or reopen compiled graphs directly in the studio.
            </p>
          </div>

          {savedWorkflows.length === 0 ? (
            <div className="p-8 rounded-2xl border border-[#272727] bg-[#1F1F1F] text-center">
              <p className="title-3 text-[#FFFFFF]">No saved workflows yet</p>
              <p className="body-6 text-[#A1A1AA] mt-1">
                Generate a blueprint in the studio above to save your first graph.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#272727] rounded-2xl bg-[#1F1F1F]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="caption-4 text-[#9B9B9B] bg-[#181818]">
                    <th className="py-3 px-4">Workflow</th>
                    <th className="py-3 px-4">Domain</th>
                    <th className="py-3 px-4 text-right">Nodes</th>
                    <th className="py-3 px-4 text-right">Runs</th>
                    <th className="py-3 px-4">Last run</th>
                    <th className="py-3 px-4 text-right">Workspace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#272727] body-6">
                  {savedWorkflows.map((wf) => (
                    <tr key={wf.id} className="hover:bg-[#272727]/50 transition-colors duration-200">
                      <td className="py-3 px-4 body-5 text-[#FFFFFF]">{wf.title}</td>
                      <td className="py-3 px-4 caption-2 text-[#A1A1AA] capitalize">
                        {wf.domain}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E4E4E7]">
                        {wf.toolsCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E4E4E7]">
                        {wf.runsCount}
                      </td>
                      <td className="py-3 px-4 caption-5 text-[#A1A1AA]">{wf.lastRun}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => onCloneWorkflow(wf.id)}
                            className="button-xsm inline-flex items-center gap-1 text-[#A1A1AA] hover:text-[#FFFFFF] cursor-pointer"
                          >
                            <Copy weight="regular" className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Clone</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadSavedWorkflow(wf.blueprintId)}
                            className="button-xsm inline-flex items-center gap-1 text-[#5CC4D6] hover:underline cursor-pointer"
                          >
                            <Play weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open in studio</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </ScrollReveal>
    </section>
  );
}
