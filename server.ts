import 'dotenv/config';
import express from 'express';
import path from 'path';
import {
  BLUEPRINT_SCHEMA,
  BLUEPRINT_SYSTEM_PROMPT,
  CHAT_SCHEMA,
  OLLAMA_BASE_URL,
  OLLAMA_MODEL,
  fallbackBlueprint,
  fallbackReply,
  generateJson,
  getOllamaStatus,
  normalizeBlueprint,
} from './server/ollama';

const projectRoot = process.env.ONE_SPACE_ROOT
  ? path.resolve(process.env.ONE_SPACE_ROOT)
  : process.cwd();

const app = express();
app.use(express.json({ limit: '1mb' }));

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function modelMeta(fallback: boolean, error?: string) {
  return {
    provider: 'ollama',
    model: OLLAMA_MODEL,
    baseUrl: OLLAMA_BASE_URL,
    fallback,
    ...(error ? { error } : {}),
  };
}

app.get('/api/health', async (_req, res) => {
  const status = await getOllamaStatus();
  res.json({
    ok: status.reachable && status.modelPulled,
    provider: 'ollama',
    baseUrl: OLLAMA_BASE_URL,
    model: OLLAMA_MODEL,
    reachable: status.reachable,
    modelPulled: status.modelPulled,
    models: status.models,
    ...(status.error ? { error: status.error } : {}),
  });
});

app.post('/api/architect', async (req, res) => {
  const { prompt } = req.body as { prompt?: string };
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 6) {
    res.status(400).json({ error: 'Please enter a plain-English goal of at least 6 characters.' });
    return;
  }

  const goal = prompt.trim();
  try {
    const userPrompt = `User Goal: "${goal}"

Build 3 to 4 execution steps for this goal. Make the steps concrete and connect each step to the next with inputFrom and outputFormat. Populate deliverablePreview with realistic data that matches the goal.`;

    const raw = await generateJson(BLUEPRINT_SYSTEM_PROMPT, userPrompt, BLUEPRINT_SCHEMA);
    const blueprint = normalizeBlueprint(raw, goal);
    res.json({ blueprint, model: modelMeta(false) });
  } catch (err) {
    const message = errorMessage(err, 'Failed to architect a workflow blueprint.');
    console.error('[/api/architect]', message);
    // Keep the studio usable even when the model is not running yet.
    res.json({
      blueprint: fallbackBlueprint(goal),
      model: modelMeta(true, message),
    });
  }
});

app.post('/api/chat-agent', async (req, res) => {
  const { message, history, currentBlueprint } = req.body as {
    message?: string;
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    currentBlueprint?: Record<string, unknown> | null;
  };

  if (!message || typeof message !== 'string' || message.trim().length < 2) {
    res.status(400).json({ error: 'Enter a message to design or update a workflow.' });
    return;
  }

  const goal = message.trim();
  const conversationContext = (history ?? [])
    .slice(-6)
    .map((entry) => `${entry.role === 'user' ? 'User' : 'One_Space'}: ${entry.text}`)
    .join('\n');

  try {
    const userPrompt = `Recent conversation:
${conversationContext || 'None'}

Current workflow JSON (null if starting fresh):
${currentBlueprint ? JSON.stringify(currentBlueprint) : 'null'}

Latest user message: "${goal}"

Instructions:
1. Write a concise, helpful plain-English "reply" of 2 to 3 sentences, no markdown and no code fences, explaining what you built or changed.
2. Return the complete updated "blueprint" object so the realtime preview updates immediately.
   - If the user asked to modify the current workflow, preserve existing items and apply the requested change cleanly.
   - If the user asked for a brand new goal, generate a fresh 3 to 4 step DAG blueprint.
   - Keep outputKind and deliverablePreview consistent with each other.`;

    const raw = await generateJson<{ reply?: unknown; blueprint?: unknown }>(
      BLUEPRINT_SYSTEM_PROMPT,
      userPrompt,
      CHAT_SCHEMA,
    );

    const blueprint = normalizeBlueprint(raw.blueprint, goal);
    const reply =
      typeof raw.reply === 'string' && raw.reply.trim()
        ? raw.reply.trim()
        : fallbackReply(goal, blueprint);

    res.json({ reply, blueprint, model: modelMeta(false) });
  } catch (err) {
    const messageText = errorMessage(err, 'Chat agent request failed.');
    console.error('[/api/chat-agent]', messageText);
    const blueprint = fallbackBlueprint(goal);
    res.json({
      reply: `${fallbackReply(goal, blueprint)} The local model is not available right now (${messageText}) so I used the closest bundled template.`,
      blueprint,
      model: modelMeta(true, messageText),
    });
  }
});

app.post('/api/execute-step', async (req, res) => {
  const { stepLabel, toolName, modelOrAdapter, goal, previousOutput } = req.body as {
    stepLabel?: string;
    toolName?: string;
    modelOrAdapter?: string;
    goal?: string;
    previousOutput?: string;
  };

  if (!stepLabel || !toolName) {
    res.status(400).json({ error: 'A step label and tool name are required.' });
    return;
  }

  try {
    const userPrompt = `Simulate the completed output of this automated pipeline step.
Goal: ${goal || 'Not provided'}
Step: ${stepLabel}
Tool/Adapter: ${toolName} (${modelOrAdapter || 'local adapter'})
Previous step output: ${previousOutput || 'Initial user prompt'}

Return a compact, realistic JSON object with at most 8 keys that shows the concrete fields this step produced.`;

    const output = await generateJson<Record<string, unknown>>(
      'You simulate the output of one step in an AI workflow DAG. Respond with a single JSON object only.',
      userPrompt,
    );
    res.json({ output: JSON.stringify(output, null, 2) });
  } catch (err) {
    const message = errorMessage(err, 'Step execution error.');
    console.error('[/api/execute-step]', message);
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
  const PORT = Number(process.env.PORT ?? 3000);

  if (process.env.NODE_ENV !== 'production') {
    // Imported lazily so the production server bundle never needs Vite.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: projectRoot,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = process.env.ONE_SPACE_DIST
      ? path.resolve(process.env.ONE_SPACE_DIST)
      : path.resolve(projectRoot, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`One_Space server listening on http://localhost:${PORT}`);
    console.log(`One_Space using local model "${OLLAMA_MODEL}" via Ollama at ${OLLAMA_BASE_URL}`);
    void getOllamaStatus().then((status) => {
      if (!status.reachable) {
        console.warn(
          `[one-space] Ollama is not reachable at ${OLLAMA_BASE_URL}. Start it with "ollama serve".`,
        );
      } else if (!status.modelPulled) {
        console.warn(
          `[one-space] Model "${OLLAMA_MODEL}" is not pulled yet. Run: ollama pull ${OLLAMA_MODEL}`,
        );
      } else {
        console.log(`[one-space] Local model "${OLLAMA_MODEL}" is ready.`);
      }
    });
  });
}

startServer().catch((err) => {
  console.error('[one-space] Failed to start:', err);
  process.exit(1);
});
