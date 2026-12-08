import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets to generate custom workflow blueprints.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/architect', async (req, res) => {
  try {
    const { prompt } = req.body as { prompt?: string };
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 6) {
      res.status(400).json({ error: 'Please enter a plain-English goal of at least 6 characters.' });
      return;
    }

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are One_Space, a Domain-Agnostic Conversational AI Workflow Architect.
Given the user's plain-English goal below, map out an optimal multi-tool Directed Acyclic Graph (DAG) workflow blueprint with 3 to 4 concrete execution steps.

User Goal: "${prompt.trim()}"

Rules:
- Select the best specialized AI model or external service adapter for each step (e.g., Claude 3.7 Sonnet for narrative copy, gemini-4-neon for SQL/code, Apollo.io for leads, Gmail for outreach, Supabase for Postgres, Omni Video Studio for video, LinguaDub Voice for dubbing, Slack for notifications).
- Assign authProviderId from one of: "supabase", "slack", "apollo", "gmail", "video_render", "dubbing_api" whenever requiresAuth is true.
- Include at least one step with hitlGate: true (Human-in-the-Loop approval before sending outbound communications, deploying schema, or publishing media).
- Choose outputKind strictly from: "app_crm" (for software/dashboards/databases), "sales_pipeline" (for lead gen/outreach/CRM sync), or "media_reel" (for video/audio/copy/localization).
- Populate the matching fields inside deliverablePreview cleanly with realistic, concrete domain data matching the user's prompt.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            domain: {
              type: Type.STRING,
              description: 'One of: engineering, sales, marketing, operations',
            },
            summary: { type: Type.STRING },
            outputKind: {
              type: Type.STRING,
              description: 'One of: app_crm, sales_pipeline, media_reel',
            },
            estimatedSavings: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  order: { type: Type.INTEGER },
                  label: { type: Type.STRING },
                  toolName: { type: Type.STRING },
                  modelOrAdapter: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  inputFrom: { type: Type.STRING },
                  outputFormat: { type: Type.STRING },
                  requiresAuth: { type: Type.BOOLEAN },
                  authProviderId: { type: Type.STRING },
                  authType: { type: Type.STRING },
                  scopes: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  hitlGate: { type: Type.BOOLEAN },
                  hitlPrompt: { type: Type.STRING },
                  sampleOutput: { type: Type.STRING },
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
              },
            },
            deliverablePreview: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                crmTableSql: { type: Type.STRING },
                crmRecords: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      account: { type: Type.STRING },
                      contact: { type: Type.STRING },
                      stage: { type: Type.STRING },
                      arr: { type: Type.INTEGER },
                      owner: { type: Type.STRING },
                    },
                  },
                },
                salesLeads: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      role: { type: Type.STRING },
                      company: { type: Type.STRING },
                      email: { type: Type.STRING },
                      hook: { type: Type.STRING },
                      subject: { type: Type.STRING },
                      body: { type: Type.STRING },
                      status: { type: Type.STRING },
                    },
                  },
                },
                mediaTracks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      langCode: { type: Type.STRING },
                      language: { type: Type.STRING },
                      voiceModel: { type: Type.STRING },
                      headline: { type: Type.STRING },
                      script: { type: Type.STRING },
                      caption: { type: Type.STRING },
                      durationSec: { type: Type.INTEGER },
                    },
                  },
                },
              },
              required: ['title', 'subtitle'],
            },
          },
          required: ['id', 'title', 'domain', 'summary', 'outputKind', 'estimatedSavings', 'steps', 'deliverablePreview'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    parsed.prompt = prompt.trim();
    if (parsed.outputKind === 'media_reel' && parsed.deliverablePreview) {
      parsed.deliverablePreview.mediaThumbnail = '/src/assets/images/reel_preview_product_1796316667955.jpg';
    }

    res.json({ blueprint: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to architect workflow blueprint.';
    console.error('[/api/architect] Error:', message);
    res.status(500).json({ error: message });
  }
});

app.post('/api/chat-agent', async (req, res) => {
  try {
    const { message, history, currentBlueprint } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
      currentBlueprint?: Record<string, unknown> | null;
    };

    if (!message || typeof message !== 'string' || message.trim().length < 2) {
      res.status(400).json({ error: 'Enter a message to design or update a workflow.' });
      return;
    }

    const ai = getGeminiClient();

    const conversationContext = (history ?? [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'One_Space'}: ${m.text}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are One_Space, a conversational AI workflow architect like Claude or ChatGPT with a live realtime preview canvas.
The user wants to either create a new multi tool workflow OR modify the current workflow shown in their realtime preview.

Recent conversation:
${conversationContext || 'None'}

Current workflow JSON (null if starting fresh):
${currentBlueprint ? JSON.stringify(currentBlueprint) : 'null'}

Latest user message: "${message.trim()}"

Instructions:
1. Write a concise, helpful plain English conversational "reply" (2 to 3 sentences, no markdown code blocks, no hyphens in prose) explaining what you built or changed in the workflow and preview.
2. Return the complete updated "blueprint" JSON object so the realtime preview updates immediately:
   - If the user asked to modify the current workflow (for example adding a step, changing languages, adding leads or CRM rows, adding Slack approval), preserve existing items and apply the requested change cleanly.
   - If the user asked for a brand new goal, generate a fresh 3 to 4 step DAG blueprint.
   - Assign authProviderId from: "supabase", "slack", "apollo", "gmail", "video_render", "dubbing_api" whenever requiresAuth is true.
   - Choose outputKind strictly from: "app_crm", "sales_pipeline", or "media_reel" and populate the matching deliverablePreview fields with concrete, realistic data.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            blueprint: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                domain: { type: Type.STRING },
                summary: { type: Type.STRING },
                outputKind: { type: Type.STRING },
                estimatedSavings: { type: Type.STRING },
                steps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      order: { type: Type.INTEGER },
                      label: { type: Type.STRING },
                      toolName: { type: Type.STRING },
                      modelOrAdapter: { type: Type.STRING },
                      rationale: { type: Type.STRING },
                      inputFrom: { type: Type.STRING },
                      outputFormat: { type: Type.STRING },
                      requiresAuth: { type: Type.BOOLEAN },
                      authProviderId: { type: Type.STRING },
                      authType: { type: Type.STRING },
                      scopes: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      hitlGate: { type: Type.BOOLEAN },
                      hitlPrompt: { type: Type.STRING },
                      sampleOutput: { type: Type.STRING },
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
                  },
                },
                deliverablePreview: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    crmTableSql: { type: Type.STRING },
                    crmRecords: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          account: { type: Type.STRING },
                          contact: { type: Type.STRING },
                          stage: { type: Type.STRING },
                          arr: { type: Type.INTEGER },
                          owner: { type: Type.STRING },
                        },
                      },
                    },
                    salesLeads: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          name: { type: Type.STRING },
                          role: { type: Type.STRING },
                          company: { type: Type.STRING },
                          email: { type: Type.STRING },
                          hook: { type: Type.STRING },
                          subject: { type: Type.STRING },
                          body: { type: Type.STRING },
                          status: { type: Type.STRING },
                        },
                      },
                    },
                    mediaTracks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          langCode: { type: Type.STRING },
                          language: { type: Type.STRING },
                          voiceModel: { type: Type.STRING },
                          headline: { type: Type.STRING },
                          script: { type: Type.STRING },
                          caption: { type: Type.STRING },
                          durationSec: { type: Type.INTEGER },
                        },
                      },
                    },
                  },
                  required: ['title', 'subtitle'],
                },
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
            },
          },
          required: ['reply', 'blueprint'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    if (parsed.blueprint) {
      parsed.blueprint.prompt = message.trim();
      if (
        parsed.blueprint.outputKind === 'media_reel' &&
        parsed.blueprint.deliverablePreview
      ) {
        parsed.blueprint.deliverablePreview.mediaThumbnail =
          '/src/assets/images/reel_preview_product_1796316667955.jpg';
      }
    }

    res.json({ reply: parsed.reply, blueprint: parsed.blueprint });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Chat agent request failed.';
    console.error('[/api/chat-agent] Error:', errMsg);
    res.status(500).json({ error: errMsg });
  }
});

app.post('/api/execute-step', async (req, res) => {
  try {
    const { stepLabel, toolName, modelOrAdapter, goal, previousOutput } = req.body as {
      stepLabel: string;
      toolName: string;
      modelOrAdapter: string;
      goal: string;
      previousOutput?: string;
    };

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate a concise, realistic JSON payload representing the completed output of this automated pipeline step.
Goal: ${goal}
Step: ${stepLabel}
Tool/Adapter: ${toolName} (${modelOrAdapter})
Previous Step Output: ${previousOutput || 'Initial user prompt'}

Return valid JSON only (no markdown fences, max 8 keys) showing concrete piped output fields.`,
      config: {
        responseMimeType: 'application/json',
      },
    });

    res.json({ output: (response.text ?? '{}').trim() });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Step execution error.';
    console.error('[/api/execute-step] Error:', message);
    res.status(500).json({ error: message });
  }
});

app.post('/api/lead', (req, res) => {
  const { name, email, teamFocus } = req.body as {
    name?: string;
    email?: string;
    teamFocus?: string;
  };
  if (!name?.trim() || !email?.includes('@')) {
    res.status(400).json({ error: 'Please provide your name and a valid work email address.' });
    return;
  }
  res.json({
    ok: true,
    message: `Workspace request logged for ${email.trim()} (${teamFocus || 'General Automation'}).`,
  });
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`One_Space server listening on http://localhost:${PORT}`);
  });
}

startServer();
