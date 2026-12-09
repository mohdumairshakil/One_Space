/**
 * Local, open-source LLM integration for One_Space.
 *
 * The app talks to an Ollama server over plain HTTP, so the chatbot can run
 * fully offline on the machine it is deployed to. Qwen 2.5 3B is the default
 * model because it is Apache-2.0 licensed, small enough for a laptop CPU, and
 * reliable at structured JSON generation.
 */
import { PRESET_BLUEPRINTS } from '../src/data/presets';
import type {
  CrmRecord,
  DeliverablePreview,
  LocalizedTrack,
  OutputKind,
  SalesLead,
  WorkflowBlueprint,
  WorkflowDomain,
  WorkflowStep,
} from '../src/types/workflow';

export const OLLAMA_BASE_URL = (
  process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434'
).replace(/\/+$/, '');
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL?.trim() || 'qwen2.5:3b';

const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS ?? 180_000);
const OLLAMA_TEMPERATURE = Number(process.env.OLLAMA_TEMPERATURE ?? 0.2);
const OLLAMA_CONTEXT = Number(process.env.OLLAMA_CONTEXT ?? 8192);
const OLLAMA_MAX_TOKENS = Number(process.env.OLLAMA_MAX_TOKENS ?? 3000);
const OLLAMA_KEEP_ALIVE = process.env.OLLAMA_KEEP_ALIVE ?? '10m';

const AUTH_PROVIDERS = [
  'supabase',
  'slack',
  'apollo',
  'gmail',
  'video_render',
  'dubbing_api',
] as const;

const DOMAINS: WorkflowDomain[] = ['engineering', 'sales', 'marketing', 'operations'];
const OUTPUT_KINDS: OutputKind[] = ['app_crm', 'sales_pipeline', 'media_reel'];

/* ------------------------------------------------------------------ */
/* JSON schemas (plain JSON Schema, consumed by Ollama structured out) */
/* ------------------------------------------------------------------ */

const stepSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    order: { type: 'integer' },
    label: { type: 'string' },
    toolName: { type: 'string' },
    modelOrAdapter: { type: 'string' },
    rationale: { type: 'string' },
    inputFrom: { type: 'string' },
    outputFormat: { type: 'string' },
    requiresAuth: { type: 'boolean' },
    authProviderId: { type: 'string', enum: [...AUTH_PROVIDERS] },
    authType: { type: 'string', enum: ['OAuth 2.1', 'API Token'] },
    scopes: { type: 'array', items: { type: 'string' } },
    hitlGate: { type: 'boolean' },
    hitlPrompt: { type: 'string' },
    sampleOutput: { type: 'string' },
  },
  required: [
    'id',
    'order',
    'label',
    'toolName',
    'modelOrAdapter',
    'rationale',
    'inputFrom',
    'outputFormat',
    'requiresAuth',
    'hitlGate',
    'sampleOutput',
  ],
};

const deliverableSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    crmTableSql: { type: 'string' },
    crmRecords: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          account: { type: 'string' },
          contact: { type: 'string' },
          stage: {
            type: 'string',
            enum: ['Discovery', 'Proposal', 'Security Review', 'Closed Won'],
          },
          arr: { type: 'integer' },
          owner: { type: 'string' },
        },
        required: ['id', 'account', 'contact', 'stage', 'arr', 'owner'],
      },
    },
    salesLeads: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          role: { type: 'string' },
          company: { type: 'string' },
          email: { type: 'string' },
          hook: { type: 'string' },
          subject: { type: 'string' },
          body: { type: 'string' },
          status: { type: 'string', enum: ['Queued', 'Approved', 'Sent'] },
        },
        required: ['id', 'name', 'role', 'company', 'email', 'hook', 'subject', 'body', 'status'],
      },
    },
    mediaTracks: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          langCode: { type: 'string', enum: ['en', 'es', 'ja'] },
          language: { type: 'string' },
          voiceModel: { type: 'string' },
          headline: { type: 'string' },
          script: { type: 'string' },
          caption: { type: 'string' },
          durationSec: { type: 'integer' },
        },
        required: [
          'langCode',
          'language',
          'voiceModel',
          'headline',
          'script',
          'caption',
          'durationSec',
        ],
      },
    },
  },
  required: ['title', 'subtitle'],
};

export const BLUEPRINT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    domain: { type: 'string', enum: DOMAINS },
    prompt: { type: 'string' },
    summary: { type: 'string' },
    outputKind: { type: 'string', enum: OUTPUT_KINDS },
    estimatedSavings: { type: 'string' },
    steps: {
      type: 'array',
      minItems: 3,
      maxItems: 4,
      items: stepSchema,
    },
    deliverablePreview: deliverableSchema,
  },
  required: [
    'id',
    'title',
    'domain',
    'summary',
    'outputKind',
    'estimatedSavings',
    'steps',
    'deliverablePreview',
  ],
};

export const CHAT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: { type: 'string' },
    blueprint: BLUEPRINT_SCHEMA,
  },
  required: ['reply', 'blueprint'],
};

/* ------------------------------------------------------------------ */
/* Ollama HTTP client                                                  */
/* ------------------------------------------------------------------ */

interface OllamaChatResponse {
  message?: { role?: string; content?: string };
  response?: string;
  error?: string;
}

export interface OllamaStatus {
  reachable: boolean;
  model: string;
  models: string[];
  modelPulled: boolean;
  error?: string;
}

function normalizeModelName(name: string): string {
  return name.includes(':') ? name : `${name}:latest`;
}

export async function getOllamaStatus(): Promise<OllamaStatus> {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return {
        reachable: false,
        model: OLLAMA_MODEL,
        models: [],
        modelPulled: false,
        error: `Ollama returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as {
      models?: Array<{ name?: string; model?: string }>;
    };
    const models = (data.models ?? [])
      .map((entry) => entry.name ?? entry.model ?? '')
      .filter(Boolean);
    const wanted = normalizeModelName(OLLAMA_MODEL);
    return {
      reachable: true,
      model: OLLAMA_MODEL,
      models,
      modelPulled: models.some((name) => normalizeModelName(name) === wanted),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      reachable: false,
      model: OLLAMA_MODEL,
      models: [],
      modelPulled: false,
      error: message,
    };
  }
}

async function requestChat(
  systemPrompt: string,
  userPrompt: string,
  format: string | Record<string, unknown>,
): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        keep_alive: OLLAMA_KEEP_ALIVE,
        format,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        options: {
          temperature: OLLAMA_TEMPERATURE,
          num_ctx: OLLAMA_CONTEXT,
          num_predict: OLLAMA_MAX_TOKENS,
        },
      }),
    });
  } catch (err: unknown) {
    const cause = (err as { cause?: { code?: string } }).cause;
    if (cause?.code === 'ECONNREFUSED') {
      throw new Error(
        `Cannot reach Ollama at ${OLLAMA_BASE_URL}. Start it with "ollama serve", or run "nix run .".`,
      );
    }
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new Error(
        `The local model did not respond within ${Math.round(
          OLLAMA_TIMEOUT_MS / 1000,
        )}s. A smaller model (for example qwen2.5:1.5b) or more CPU may help.`,
      );
    }
    throw err;
  }

  if (!res.ok) {
    const body = await res.text();
    if (res.status === 404) {
      throw new Error(
        `Local model "${OLLAMA_MODEL}" is not available. Run: ollama pull ${OLLAMA_MODEL}`,
      );
    }
    throw new Error(`Ollama request failed (${res.status}): ${body.slice(0, 300)}`);
  }

  const data = (await res.json()) as OllamaChatResponse;
  const content = data.message?.content ?? data.response ?? '';
  if (!content.trim()) {
    throw new Error('The local model returned an empty response.');
  }
  return content;
}

export function parseJsonLoose<T = unknown>(text: string): T {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start >= 0 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }
  return JSON.parse(cleaned) as T;
}

/**
 * Ask the local model for JSON. Structured output is attempted first; if the
 * model/daemon rejects the schema, we fall back to plain JSON mode.
 */
export async function generateJson<T = unknown>(
  systemPrompt: string,
  userPrompt: string,
  schema?: Record<string, unknown>,
): Promise<T> {
  let lastError: unknown;
  const formats: Array<string | Record<string, unknown>> = schema
    ? [schema, 'json']
    : ['json'];

  for (const format of formats) {
    try {
      const content = await requestChat(systemPrompt, userPrompt, format);
      return parseJsonLoose<T>(content);
    } catch (err) {
      lastError = err;
      // Connection/model errors will not be fixed by retrying.
      const message = err instanceof Error ? err.message : String(err);
      if (/cannot reach ollama|not available|did not respond/i.test(message)) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('The local model did not return valid JSON.');
}

/* ------------------------------------------------------------------ */
/* Normalization + graceful fallbacks                                  */
/* ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asInteger(value: unknown, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? Math.round(num) : fallback;
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.filter((item): item is string => typeof item === 'string' && item.length > 0);
  return items.length > 0 ? items : undefined;
}

function pickOutputKind(prompt: string, raw: unknown): OutputKind {
  const text = prompt.toLowerCase();

  // Media goals are the most distinctive, so check them first.
  if (/video|reel|dub|voice|localiz|media|audio|podcast|trailer|voiceover/.test(text)) {
    return 'media_reel';
  }

  // "Build a CRM / dashboard / database" is an app, not an outbound pipeline.
  if (
    /(build|create|make|design|generate|ship).{0,60}(crm|dashboard|database|schema|app|postgres|supabase|table)/.test(
      text,
    ) ||
    /(crm|database|dashboard).{0,40}(app|table|schema|postgres|supabase)/.test(text)
  ) {
    return 'app_crm';
  }

  if (/lead|outbound|prospect|apollo|gmail|sequence|sales|sdr|pitch|email/.test(text)) {
    return 'sales_pipeline';
  }

  if (typeof raw === 'string' && OUTPUT_KINDS.includes(raw as OutputKind)) {
    return raw as OutputKind;
  }
  return 'app_crm';
}

function pickDomain(raw: unknown, kind: OutputKind): WorkflowDomain {
  if (typeof raw === 'string' && DOMAINS.includes(raw as WorkflowDomain)) {
    return raw as WorkflowDomain;
  }
  if (kind === 'sales_pipeline') return 'sales';
  if (kind === 'media_reel') return 'marketing';
  return 'engineering';
}

function presetFor(kind: OutputKind): WorkflowBlueprint {
  return PRESET_BLUEPRINTS.find((preset) => preset.outputKind === kind) ?? PRESET_BLUEPRINTS[0];
}

function inferAuthProvider(toolName: string): string | undefined {
  const name = toolName.toLowerCase();
  if (name.includes('supabase') || name.includes('postgres')) return 'supabase';
  if (name.includes('slack')) return 'slack';
  if (name.includes('apollo')) return 'apollo';
  if (name.includes('gmail') || name.includes('mail')) return 'gmail';
  if (name.includes('video') || name.includes('render')) return 'video_render';
  if (name.includes('dub') || name.includes('voice')) return 'dubbing_api';
  return undefined;
}

function normalizeStep(raw: unknown, index: number): WorkflowStep {
  const step = isRecord(raw) ? raw : {};
  const id = asString(step.id, `step-${index + 1}`);
  const toolName = asString(step.toolName, 'Local Executor');
  const requiresAuth = asBoolean(step.requiresAuth);
  const explicitProvider =
    typeof step.authProviderId === 'string' &&
    AUTH_PROVIDERS.includes(step.authProviderId as (typeof AUTH_PROVIDERS)[number])
      ? step.authProviderId
      : undefined;
  const authProviderId =
    explicitProvider ?? (requiresAuth ? inferAuthProvider(toolName) : undefined);
  const authType =
    step.authType === 'OAuth 2.1' || step.authType === 'API Token'
      ? step.authType
      : authProviderId
        ? 'OAuth 2.1'
        : undefined;

  const rawSampleOutput = step.sampleOutput;
  let sampleOutput: string;
  if (typeof rawSampleOutput === 'string' && rawSampleOutput.trim()) {
    sampleOutput = rawSampleOutput;
  } else if (isRecord(rawSampleOutput) || Array.isArray(rawSampleOutput)) {
    sampleOutput = JSON.stringify(rawSampleOutput, null, 2) ?? '{}';
  } else {
    sampleOutput = JSON.stringify(
      { status: 'completed', step: asString(step.label, `Step ${index + 1}`) },
      null,
      2,
    );
  }

  return {
    id,
    order: asInteger(step.order, index + 1),
    label: asString(step.label, `Step ${index + 1}`),
    toolName,
    modelOrAdapter: asString(step.modelOrAdapter, `${OLLAMA_MODEL} · Local model`),
    rationale: asString(step.rationale, 'Selected by the local workflow architect.'),
    inputFrom: asString(step.inputFrom, index === 0 ? 'User Prompt' : `Step ${index} output`),
    outputFormat: asString(step.outputFormat, 'JSON Payload'),
    requiresAuth,
    authProviderId,
    authType,
    scopes: asStringArray(step.scopes),
    hitlGate: asBoolean(step.hitlGate),
    hitlPrompt: optionalString(step.hitlPrompt),
    sampleOutput,
  };
}

function normalizeCrmRecord(raw: unknown, index: number): CrmRecord {
  const record = isRecord(raw) ? raw : {};
  const stage = record.stage;
  return {
    id: asString(record.id, `crm-${index + 1}`),
    account: asString(record.account, `Account ${index + 1}`),
    contact: asString(record.contact, 'Unknown contact'),
    stage:
      stage === 'Proposal' || stage === 'Security Review' || stage === 'Closed Won'
        ? stage
        : 'Discovery',
    arr: asInteger(record.arr, 25_000 + index * 5_000),
    owner: asString(record.owner, 'Local Operator'),
  };
}

function normalizeLead(raw: unknown, index: number): SalesLead {
  const lead = isRecord(raw) ? raw : {};
  const status = lead.status;
  return {
    id: asString(lead.id, `lead-${index + 1}`),
    name: asString(lead.name, `Prospect ${index + 1}`),
    role: asString(lead.role, 'Decision Maker'),
    company: asString(lead.company, `Company ${index + 1}`),
    email: asString(lead.email, `prospect${index + 1}@example.com`),
    hook: asString(lead.hook, 'Recent company update'),
    subject: asString(lead.subject, 'A local workflow idea'),
    body: asString(lead.body, 'Generated by the local model. Review before sending.'),
    status: status === 'Approved' || status === 'Sent' ? status : 'Queued',
  };
}

function normalizeTrack(raw: unknown, index: number): LocalizedTrack {
  const track = isRecord(raw) ? raw : {};
  const langCode = track.langCode;
  const code = langCode === 'es' || langCode === 'ja' ? langCode : 'en';
  const language = code === 'es' ? 'Spanish' : code === 'ja' ? 'Japanese' : 'English';
  return {
    langCode: code,
    language: asString(track.language, language),
    voiceModel: asString(track.voiceModel, 'local-tts'),
    headline: asString(track.headline, 'Localized launch headline'),
    script: asString(track.script, 'Localized script generated by the local model.'),
    caption: asString(track.caption, 'Localized captions'),
    durationSec: asInteger(track.durationSec, 30 + index),
  };
}

function normalizeDeliverable(
  raw: unknown,
  kind: OutputKind,
  fallback: DeliverablePreview,
): DeliverablePreview {
  const preview = isRecord(raw) ? raw : {};
  const base: DeliverablePreview = {
    title: asString(preview.title, fallback.title),
    subtitle: asString(preview.subtitle, fallback.subtitle),
    mediaThumbnail: optionalString(preview.mediaThumbnail) ?? fallback.mediaThumbnail,
  };

  if (kind === 'app_crm') {
    const records = Array.isArray(preview.crmRecords)
      ? preview.crmRecords.map(normalizeCrmRecord)
      : [];
    base.crmRecords = records.length > 0 ? records : fallback.crmRecords;
    base.crmTableSql = asString(preview.crmTableSql, fallback.crmTableSql ?? '');
  } else if (kind === 'sales_pipeline') {
    const leads = Array.isArray(preview.salesLeads)
      ? preview.salesLeads.map(normalizeLead)
      : [];
    base.salesLeads = leads.length > 0 ? leads : fallback.salesLeads;
  } else {
    const tracks = Array.isArray(preview.mediaTracks)
      ? preview.mediaTracks.map(normalizeTrack)
      : [];
    base.mediaTracks = tracks.length > 0 ? tracks : fallback.mediaTracks;
  }

  return base;
}

export function normalizeBlueprint(raw: unknown, prompt: string): WorkflowBlueprint {
  const input = isRecord(raw) ? raw : {};
  const kind = pickOutputKind(prompt, input.outputKind);
  const fallback = presetFor(kind);
  const requestedId = asString(input.id, `local-${Date.now()}`);
  const id = PRESET_BLUEPRINTS.some((preset) => preset.id === requestedId)
    ? `local-${Date.now()}`
    : requestedId;

  const rawSteps = Array.isArray(input.steps) ? input.steps : [];
  let steps = rawSteps.map(normalizeStep);
  if (steps.length === 0) {
    steps = fallback.steps.map((step) => ({ ...step }));
  }
  steps = steps.slice(0, 6).map((step, index) => ({
    ...step,
    order: index + 1,
    id: step.id || `step-${index + 1}`,
  }));

  if (!steps.some((step) => step.hitlGate)) {
    const last = steps[steps.length - 1];
    last.hitlGate = true;
    last.hitlPrompt =
      last.hitlPrompt ??
      'Review the generated payload in the preview, then approve before anything leaves this machine.';
  }

  return {
    id,
    title: asString(input.title, fallback.title),
    domain: pickDomain(input.domain, kind),
    prompt,
    summary: asString(input.summary, fallback.summary),
    outputKind: kind,
    estimatedSavings: asString(input.estimatedSavings, fallback.estimatedSavings),
    steps,
    deliverablePreview: normalizeDeliverable(
      input.deliverablePreview,
      kind,
      fallback.deliverablePreview,
    ),
  };
}

export function fallbackBlueprint(prompt: string, kind?: OutputKind): WorkflowBlueprint {
  const resolvedKind = kind ?? pickOutputKind(prompt, undefined);
  const preset = presetFor(resolvedKind);
  const clone = structuredClone(preset);
  clone.id = `local-${Date.now()}`;
  clone.prompt = prompt;
  return clone;
}

export function fallbackReply(prompt: string, blueprint: WorkflowBlueprint): string {
  return `I assembled a ${blueprint.steps.length} step ${blueprint.title} workflow for "${prompt.slice(
    0,
    80,
  )}". Review the realtime preview and ask me to change any step, tool, or deliverable.`;
}

/* ------------------------------------------------------------------ */
/* Prompts                                                             */
/* ------------------------------------------------------------------ */

export const BLUEPRINT_SYSTEM_PROMPT = `You are One_Space, a domain-agnostic conversational AI workflow architect running entirely on a local open-source model.
Given a plain-English goal, design an optimal multi-tool Directed Acyclic Graph (DAG) workflow with exactly 3 or 4 concrete execution steps. Never return fewer than 3 steps.
Rules:
- Choose the best specialized tool or adapter for each step (for example Supabase for Postgres, Slack for alerts, Apollo.io for leads, Gmail for outreach, a video studio for renders, a dubbing service for voice localization).
- When requiresAuth is true, authProviderId must be one of: supabase, slack, apollo, gmail, video_render, dubbing_api.
- Include at least one step with hitlGate true so a human approves outbound communications, schema deploys, or media publishing.
- outputKind must be exactly one of: app_crm, sales_pipeline, media_reel.
- Use app_crm when the goal is to build software, an app, a dashboard, a database, a schema, or a CRM. The word CRM alone does not make a sales pipeline.
- Use sales_pipeline when the goal is lead generation, prospecting, outbound email, or syncing leads into a CRM.
- Use media_reel when the goal is video, audio, copywriting, or localization.
- Populate the matching deliverablePreview fields with concrete, realistic data that matches the goal.
- Respond with a single JSON object that matches the provided schema. Do not add prose or markdown outside the JSON.`;
