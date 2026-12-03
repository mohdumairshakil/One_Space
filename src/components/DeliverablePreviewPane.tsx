import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  EnvelopeSimple,
  FilmStrip,
  PaperPlaneRight,
  Pause,
  Play,
  Plus,
  SpeakerHigh,
} from '@phosphor-icons/react';
import type { CrmRecord, SalesLead, WorkflowBlueprint } from '../types/workflow';

interface DeliverablePreviewPaneProps {
  blueprint: WorkflowBlueprint;
  hasExecutedSteps: boolean;
}

export function DeliverablePreviewPane({
  blueprint,
  hasExecutedSteps,
}: DeliverablePreviewPaneProps) {
  const { outputKind, deliverablePreview } = blueprint;

  const tracks = deliverablePreview.mediaTracks ?? [];
  const [selectedLang, setSelectedLang] = useState<'en' | 'es' | 'ja'>('en');
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(6);
  const [copiedScript, setCopiedScript] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  const [leads, setLeads] = useState<SalesLead[]>(deliverablePreview.salesLeads ?? []);
  const [selectedLeadId, setSelectedLeadId] = useState<string>(
    deliverablePreview.salesLeads?.[0]?.id ?? '',
  );

  const [crmRows, setCrmRows] = useState<CrmRecord[]>(deliverablePreview.crmRecords ?? []);
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [showSql, setShowSql] = useState(false);
  const [slackNotice, setSlackNotice] = useState<string | null>(null);
  const [newAccount, setNewAccount] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newArr, setNewArr] = useState('42500');
  const [crmError, setCrmError] = useState<string | null>(null);

  useEffect(() => {
    setLeads(deliverablePreview.salesLeads ?? []);
    setSelectedLeadId(deliverablePreview.salesLeads?.[0]?.id ?? '');
    setCrmRows(deliverablePreview.crmRecords ?? []);
    setStageFilter('All');
    setShowSql(false);
    setSlackNotice(null);
    setCrmError(null);
    setIsPlaying(false);
    setElapsed(6);
    setSelectedLang((deliverablePreview.mediaTracks?.[0]?.langCode as 'en' | 'es' | 'ja') || 'en');
  }, [blueprint]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => (prev >= 30 ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  if (outputKind === 'media_reel') {
    const activeTrack = tracks.find((t) => t.langCode === selectedLang) ?? tracks[0];

    const handleCopy = () => {
      if (!activeTrack) return;
      navigator.clipboard?.writeText(`${activeTrack.headline}\n\n${activeTrack.script}`);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 1800);
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="caption-4 text-[#9B9B9B]">Localized video reel deliverable</p>
            <h4 className="title-2 text-[#FFFFFF] mt-1">{deliverablePreview.title}</h4>
          </div>
          <span className="font-mono caption-4 text-[#A1A1AA] tabular-nums">
            {hasExecutedSteps ? 'Master ready · 1080p MP4' : 'Preview master'}
          </span>
        </div>

        {tracks.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#181818] border border-[#272727] rounded-xl">
              {tracks.map((track) => {
                const active = track.langCode === (activeTrack?.langCode ?? 'en');
                return (
                  <button
                    key={track.langCode}
                    type="button"
                    onClick={() => setSelectedLang(track.langCode)}
                    className={`button-xsm px-3 py-1.5 rounded-lg transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] text-[#000000]'
                        : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {track.language}
                  </button>
                );
              })}
            </div>
            {activeTrack && (
              <span className="caption-4 text-[#A1A1AA] inline-flex items-center gap-2">
                <SpeakerHigh weight="regular" className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
                <span>{activeTrack.voiceModel}</span>
              </span>
            )}
          </div>
        )}

        {/* 16:9 Media Reel Player with Flat Dark Scrim Bar (No Background Gradients) */}
        <div className="rounded-xl overflow-hidden border border-[#272727] bg-[#181818]">
          <div className="relative aspect-video bg-[#1F1F1F]">
            {!thumbFailed ? (
              <img
                src={
                  deliverablePreview.mediaThumbnail ||
                  '/src/assets/images/reel_preview_product_1796316667955.jpg'
                }
                alt={deliverablePreview.title}
                referrerPolicy="no-referrer"
                onError={() => setThumbFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#1F1F1F] text-[#A1A1AA] p-6">
                <FilmStrip weight="duotone" className="w-8 h-8 mb-2 text-[#FFFFFF]" aria-hidden="true" />
                <p className="body-5 text-[#FFFFFF]">{deliverablePreview.title}</p>
              </div>
            )}
          </div>

          <div className="p-4 bg-[#181818] space-y-3">
            {activeTrack && (
              <div>
                <p className="font-mono caption-5 text-[#9B9B9B]">
                  {activeTrack.langCode.toUpperCase()} dubbed caption
                </p>
                <p className="title-3 text-[#FFFFFF] mt-1">{activeTrack.headline}</p>
                <p className="body-6 text-[#A1A1AA] mt-1">{activeTrack.caption}</p>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause reel preview' : 'Play reel preview'}
                className="w-9 h-9 rounded-lg bg-[#FFFFFF] text-[#000000] hover:bg-[#E4E4E7] active:scale-[0.98] flex items-center justify-center transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
              >
                {isPlaying ? (
                  <Pause weight="fill" className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play weight="fill" className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <div className="flex-1">
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={elapsed}
                  aria-label="Video playback scrubber"
                  onChange={(e) => setElapsed(Number(e.target.value))}
                  className="w-full accent-[#FFFFFF] cursor-pointer"
                />
              </div>
              <span className="font-mono caption-4 text-[#FFFFFF] tabular-nums shrink-0">
                00:{String(elapsed).padStart(2, '0')} / 00:30
              </span>
            </div>
          </div>
        </div>

        {activeTrack && (
          <div className="p-4 rounded-xl border border-[#272727] bg-[#181818]">
            <div className="flex items-center justify-between gap-4 mb-2">
              <p className="caption-4 text-[#9B9B9B]">
                Dubbed voiceover script · {activeTrack.language}
              </p>
              <button
                type="button"
                onClick={handleCopy}
                className="button-xsm inline-flex items-center gap-1.5 text-[#FFFFFF] hover:text-[#A1A1AA] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded px-2 py-1 cursor-pointer"
              >
                {copiedScript ? (
                  <>
                    <Check weight="bold" className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy weight="regular" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy script</span>
                  </>
                )}
              </button>
            </div>
            <p className="body-6 text-[#E4E4E7]">{activeTrack.script}</p>
          </div>
        )}
      </div>
    );
  }

  if (outputKind === 'sales_pipeline') {
    const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? leads[0];

    const toggleLeadApproval = (id: string) => {
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === id
            ? {
                ...lead,
                status:
                  lead.status === 'Sent'
                    ? 'Sent'
                    : lead.status === 'Approved'
                      ? 'Queued'
                      : 'Approved',
              }
            : lead,
        ),
      );
    };

    const dispatchApproved = () => {
      setLeads((prev) =>
        prev.map((lead) => (lead.status === 'Approved' ? { ...lead, status: 'Sent' } : lead)),
      );
    };

    const approvedCount = leads.filter((l) => l.status === 'Approved').length;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="caption-4 text-[#9B9B9B]">Apollo to Gmail sequence</p>
            <h4 className="title-2 text-[#FFFFFF] mt-1">{deliverablePreview.title}</h4>
          </div>
          <button
            type="button"
            disabled={approvedCount === 0}
            onClick={dispatchApproved}
            className="button-xsm inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#FFFFFF] text-[#000000] hover:bg-[#E4E4E7] disabled:bg-[#272727] disabled:text-[#71717A] active:scale-[0.98] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer disabled:cursor-not-allowed"
          >
            <PaperPlaneRight weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dispatch approved ({approvedCount})</span>
          </button>
        </div>

        <div className="overflow-x-auto border border-[#272727] rounded-xl bg-[#181818]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="caption-4 text-[#9B9B9B] bg-[#1F1F1F]">
                <th className="py-3 px-3">Prospect</th>
                <th className="py-3 px-3">Company</th>
                <th className="py-3 px-3">Hook</th>
                <th className="py-3 px-3 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272727] body-6">
              {leads.map((lead) => {
                const selected = lead.id === selectedLead?.id;
                return (
                  <tr
                    key={lead.id}
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`cursor-pointer transition-colors duration-200 ${
                      selected ? 'bg-[#272727]' : 'hover:bg-[#1F1F1F]'
                    }`}
                  >
                    <td className="py-3 px-3">
                      <p className="body-5 text-[#FFFFFF]">{lead.name}</p>
                      <p className="caption-5 text-[#A1A1AA]">{lead.role}</p>
                    </td>
                    <td className="py-3 px-3 text-[#E4E4E7]">{lead.company}</td>
                    <td className="py-3 px-3 caption-5 text-[#A1A1AA] max-w-[180px] truncate">
                      {lead.hook}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLeadApproval(lead.id);
                        }}
                        className={`caption-3 hover:underline cursor-pointer ${
                          lead.status === 'Sent'
                            ? 'text-[#22C55E]'
                            : lead.status === 'Approved'
                              ? 'text-[#3B82F6]'
                              : 'text-[#F59E0B]'
                        }`}
                      >
                        {lead.status}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {selectedLead && (
          <div className="p-4 rounded-xl border border-[#272727] bg-[#181818] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 caption-5 text-[#A1A1AA]">
              <span>
                To: <span className="font-mono text-[#FFFFFF]">{selectedLead.email}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#E4E4E7]">
                <EnvelopeSimple weight="regular" className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
                <span>Three day follow up active</span>
              </span>
            </div>
            <p className="body-4 text-[#FFFFFF]">Subject: {selectedLead.subject}</p>
            <p className="body-6 text-[#A1A1AA]">{selectedLead.body}</p>
          </div>
        )}
      </div>
    );
  }

  const stages = ['All', 'Discovery', 'Proposal', 'Security Review', 'Closed Won'] as const;
  const visibleRows =
    stageFilter === 'All' ? crmRows : crmRows.filter((r) => r.stage === stageFilter);
  const totalArr = visibleRows.reduce((sum, r) => sum + r.arr, 0);

  const cycleStage = (id: string) => {
    const order: CrmRecord['stage'][] = [
      'Discovery',
      'Proposal',
      'Security Review',
      'Closed Won',
    ];
    setCrmRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextStage = order[(order.indexOf(row.stage) + 1) % order.length];
        if (nextStage === 'Security Review') {
          setSlackNotice(
            `Slack alert posted to #revops: ${row.account} ($${row.arr.toLocaleString()}) entered Security Review.`,
          );
        }
        return { ...row, stage: nextStage };
      }),
    );
  };

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccount.trim() || !newContact.trim()) {
      setCrmError('Enter both account name and primary contact to insert a deal.');
      return;
    }
    setCrmError(null);
    const parsedArr = Number(newArr) || 25000;
    const entry: CrmRecord = {
      id: `crm-${Date.now()}`,
      account: newAccount.trim(),
      contact: newContact.trim(),
      stage: 'Discovery',
      arr: parsedArr,
      owner: 'You',
    };
    setCrmRows((prev) => [entry, ...prev]);
    setNewAccount('');
    setNewContact('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="caption-4 text-[#9B9B9B]">Supabase Postgres and Slack alerts</p>
          <h4 className="title-2 text-[#FFFFFF] mt-1">{deliverablePreview.title}</h4>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono body-4 text-[#FFFFFF] tabular-nums">
            ${totalArr.toLocaleString()} ARR
          </span>
          <button
            type="button"
            onClick={() => setShowSql((s) => !s)}
            className="button-xsm inline-flex items-center gap-1.5 text-[#3B82F6] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <Database weight="regular" className="w-4 h-4" aria-hidden="true" />
            <span>{showSql ? 'Hide SQL' : 'View SQL'}</span>
          </button>
        </div>
      </div>

      {showSql && deliverablePreview.crmTableSql && (
        <pre className="p-4 rounded-xl bg-[#000000] border border-[#272727] text-[#E4E4E7] caption-5 font-mono overflow-x-auto">
          {deliverablePreview.crmTableSql}
        </pre>
      )}

      {slackNotice && (
        <div className="p-3 rounded-xl border border-[#272727] bg-[#181818] flex items-center justify-between gap-3 caption-4 text-[#E4E4E7]">
          <span>{slackNotice}</span>
          <button
            type="button"
            onClick={() => setSlackNotice(null)}
            className="text-[#9B9B9B] hover:text-[#FFFFFF] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#181818] border border-[#272727] rounded-xl w-fit">
        {stages.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStageFilter(st)}
            className={`button-xsm px-2.5 py-1.5 rounded-lg transition-colors duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
              stageFilter === st
                ? 'bg-[#FFFFFF] text-[#000000]'
                : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {visibleRows.length === 0 ? (
        <div className="p-6 rounded-xl border border-[#272727] bg-[#181818] text-center">
          <p className="body-5 text-[#FFFFFF]">No deals in {stageFilter}</p>
          <p className="caption-2 text-[#A1A1AA] mt-1">
            Select All above or insert a new account row below.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#272727] rounded-xl bg-[#181818]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="caption-4 text-[#9B9B9B] bg-[#1F1F1F]">
                <th className="py-3 px-3">Account</th>
                <th className="py-3 px-3">Stage</th>
                <th className="py-3 px-3 text-right">ARR</th>
                <th className="py-3 px-3 text-right">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272727] body-6">
              {visibleRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#1F1F1F] transition-colors duration-200">
                  <td className="py-3 px-3">
                    <p className="body-5 text-[#FFFFFF]">{row.account}</p>
                    <p className="caption-5 text-[#A1A1AA]">{row.contact}</p>
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => cycleStage(row.id)}
                      className={`caption-3 hover:underline cursor-pointer ${
                        row.stage === 'Closed Won'
                          ? 'text-[#22C55E]'
                          : row.stage === 'Security Review'
                            ? 'text-[#F59E0B]'
                            : 'text-[#3B82F6]'
                      }`}
                    >
                      {row.stage}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#E4E4E7]">
                    ${row.arr.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right caption-5 text-[#A1A1AA]">{row.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={handleAddRow} className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newAccount}
            onChange={(e) => setNewAccount(e.target.value)}
            placeholder="Account name"
            aria-label="New account name"
            className="flex-1 min-w-[120px] px-3 py-2 caption-2 bg-[#181818] border border-[#272727] rounded-lg text-[#FFFFFF] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          <input
            type="text"
            value={newContact}
            onChange={(e) => setNewContact(e.target.value)}
            placeholder="Primary contact"
            aria-label="New primary contact"
            className="flex-1 min-w-[120px] px-3 py-2 caption-2 bg-[#181818] border border-[#272727] rounded-lg text-[#FFFFFF] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          <input
            type="number"
            value={newArr}
            onChange={(e) => setNewArr(e.target.value)}
            placeholder="ARR"
            aria-label="Annual recurring revenue"
            className="w-24 px-3 py-2 caption-2 font-mono tabular-nums bg-[#181818] border border-[#272727] rounded-lg text-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          <button
            type="submit"
            className="button-xsm inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#FFFFFF] text-[#000000] hover:bg-[#E4E4E7] active:scale-[0.98] transition-[transform,background-color] duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
          >
            <Plus weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Insert row</span>
          </button>
        </div>
        {crmError && <p className="caption-5 text-[#EF4444]">{crmError}</p>}
      </form>
    </div>
  );
}
