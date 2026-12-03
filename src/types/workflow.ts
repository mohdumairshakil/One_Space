export type WorkflowDomain = 'engineering' | 'sales' | 'marketing' | 'operations';

export type OutputKind = 'app_crm' | 'sales_pipeline' | 'media_reel';

export type StepStatus =
  | 'pending'
  | 'awaiting_auth'
  | 'running'
  | 'awaiting_hitl'
  | 'completed';

export interface WorkflowStep {
  id: string;
  order: number;
  label: string;
  toolName: string;
  modelOrAdapter: string;
  rationale: string;
  inputFrom: string;
  outputFormat: string;
  requiresAuth: boolean;
  authProviderId?: string;
  authType?: 'OAuth 2.1' | 'API Token';
  scopes?: string[];
  hitlGate: boolean;
  hitlPrompt?: string;
  sampleOutput: string;
}

export interface CrmRecord {
  id: string;
  account: string;
  contact: string;
  stage: 'Discovery' | 'Proposal' | 'Security Review' | 'Closed Won';
  arr: number;
  owner: string;
}

export interface SalesLead {
  id: string;
  name: string;
  role: string;
  company: string;
  email: string;
  hook: string;
  subject: string;
  body: string;
  status: 'Queued' | 'Approved' | 'Sent';
}

export interface LocalizedTrack {
  langCode: 'en' | 'es' | 'ja';
  language: string;
  voiceModel: string;
  headline: string;
  script: string;
  caption: string;
  durationSec: number;
}

export interface DeliverablePreview {
  title: string;
  subtitle: string;
  crmRecords?: CrmRecord[];
  crmTableSql?: string;
  salesLeads?: SalesLead[];
  mediaTracks?: LocalizedTrack[];
  mediaThumbnail?: string;
}

export interface WorkflowBlueprint {
  id: string;
  title: string;
  domain: WorkflowDomain;
  prompt: string;
  summary: string;
  outputKind: OutputKind;
  estimatedSavings: string;
  steps: WorkflowStep[];
  deliverablePreview: DeliverablePreview;
}

export interface VaultConnection {
  id: string;
  provider: string;
  category: string;
  authMethod: 'OAuth 2.1' | 'API Token';
  scopes: string[];
  connected: boolean;
  connectedAt?: string;
  encryption: string;
  tokenPreview?: string;
}

export interface SavedWorkflowRecord {
  id: string;
  title: string;
  domain: WorkflowDomain;
  toolsCount: number;
  lastRun: string;
  runsCount: number;
  state: 'Active' | 'Paused' | 'Draft';
  blueprintId: string;
}
