import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  getKnowledgeBase,
  retrieveKnowledgeDocuments,
  runAllCapstoneTests,
  runPathwayAndEconomicsAgents,
  runResidueAssessmentAgent,
  runValidationAgent,
  validateFarmInputRaw,
} from './src/shared/agentEngine.ts';
import type {
  AgentTraceStep,
  AnalysisResult,
  FarmInput,
  GeminiAdvisory,
  RagRetrievalMatch,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GEMINI_MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(err: unknown): string {
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown Gemini API error';
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(message)) {
    return 'Gemini API key is missing or invalid. Check Settings > Secrets and retry.';
  }
  if (/RESOURCE_EXHAUSTED|quota|429/i.test(message)) {
    return 'Gemini API quota reached (429). Please retry in a moment.';
  }
  return `Gemini API request failed: ${message}`;
}

function parseAdvisoryJson(raw: string): GeminiAdvisory {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  const parsed = JSON.parse(cleaned) as Partial<GeminiAdvisory>;

  return {
    verdictHeadline:
      typeof parsed.verdictHeadline === 'string' ? parsed.verdictHeadline : '',
    executiveSummary:
      typeof parsed.executiveSummary === 'string' ? parsed.executiveSummary : '',
    recommendedPathwayId:
      typeof parsed.recommendedPathwayId === 'string' ? parsed.recommendedPathwayId : '',
    recommendedPathwayReason:
      typeof parsed.recommendedPathwayReason === 'string' ? parsed.recommendedPathwayReason : '',
    tradeoffNote:
      typeof parsed.tradeoffNote === 'string' ? parsed.tradeoffNote : '',
    consensusBullets: Array.isArray(parsed.consensusBullets)
      ? parsed.consensusBullets.slice(0, 3)
      : [],
    actionSteps: Array.isArray(parsed.actionSteps) ? parsed.actionSteps.slice(0, 3) : [],
    subsidyGuidance:
      typeof parsed.subsidyGuidance === 'string' ? parsed.subsidyGuidance : '',
    riskWatchouts: Array.isArray(parsed.riskWatchouts) ? parsed.riskWatchouts.slice(0, 3) : [],
    hindiSummary:
      typeof parsed.hindiSummary === 'string' ? parsed.hindiSummary : undefined,
    mentorExplanationNote:
      typeof parsed.mentorExplanationNote === 'string' ? parsed.mentorExplanationNote : '',
    modelUsed: GEMINI_MODEL,
    generatedAt: new Date().toISOString(),
  };
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    model: GEMINI_MODEL,
    agents: 8,
    hasApiKey: Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    ),
  });
});

app.get('/api/knowledge', (_req, res) => {
  res.json({ documents: getKnowledgeBase() });
});

const PYTHON_PROJECT_FILES = [
  'app.py',
  'agents.py',
  'tools.py',
  'rag.py',
  'data.py',
  'tests/test_scenarios.py',
  'requirements.txt',
  '.env.example',
  'README.md',
];

app.get('/api/python/files', (_req, res) => {
  try {
    const baseDir = path.resolve(__dirname, 'python_app');
    const files = PYTHON_PROJECT_FILES.map((relPath) => {
      const fullPath = path.join(baseDir, relPath);
      const content = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
      return {
        path: relPath,
        content,
        bytes: Buffer.byteLength(content, 'utf8'),
        lines: content ? content.split('\n').length : 0,
      };
    });
    res.json({ files });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to read Python files.',
    });
  }
});

app.post('/api/rag/search', (req, res) => {
  const { query, crop, state, topK } = req.body ?? {};
  if (typeof query !== 'string' || query.trim().length === 0) {
    res.status(400).json({ error: 'Search query is required.' });
    return;
  }
  const matches = retrieveKnowledgeDocuments(query, {
    crop: crop || undefined,
    state: state || undefined,
    topK: typeof topK === 'number' ? Math.min(Math.max(topK, 1), 7) : 4,
  });
  res.json({ query, matches });
});

app.post('/api/tests/run', (_req, res) => {
  const results = runAllCapstoneTests();
  const passedCount = results.filter((r) => r.passed).length;
  res.json({
    executedAt: new Date().toISOString(),
    total: results.length,
    passed: passedCount,
    failed: results.length - passedCount,
    results,
  });
});

app.post('/api/analyze', async (req, res) => {
  try {
    const body = req.body as Partial<FarmInput> | undefined;
    if (!body) {
      res.status(400).json({ error: 'Farm input payload is required.' });
      return;
    }

    const input: FarmInput = {
      farmerName: typeof body.farmerName === 'string' ? body.farmerName.trim() : '',
      crop: body.crop as FarmInput['crop'],
      landAreaAcres: Number(body.landAreaAcres),
      residueTonnes:
        body.residueTonnes === null ||
        body.residueTonnes === undefined ||
        body.residueTonnes === ('' as unknown as number)
          ? null
          : Number(body.residueTonnes),
      state: body.state as FarmInput['state'],
      budgetInr: Number(body.budgetInr),
      sowingWindowDays: Number(body.sowingWindowDays),
      machineryAccess: body.machineryAccess ?? 'rental',
      language: body.language === 'hi' ? 'hi' : 'en',
      notes: typeof body.notes === 'string' ? body.notes.trim() : '',
    };

    // Agent 01: Supervisor Agent
    const supStart = Date.now();
    const validationErrors = validateFarmInputRaw(input);
    if (validationErrors.length > 0) {
      res.status(400).json({ error: validationErrors.join(' '), validationErrors });
      return;
    }

    const supervisorTrace: AgentTraceStep = {
      stepNumber: 1,
      agentName: 'Supervisor Agent',
      shortName: 'Supervisor',
      agentKind: 'Orchestrator',
      headlineMetric: '7 agents dispatched',
      role: 'Validates intake parameters and orchestrates the 8-agent execution graph.',
      status: 'completed',
      durationMs: Math.max(6, Date.now() - supStart),
      toolCalled: 'dispatch_8_agent_pipeline()',
      summary: `${input.landAreaAcres} ac ${input.crop} · ${input.state} · ₹${input.budgetInr.toLocaleString('en-IN')}`,
      details: {
        crop: input.crop,
        state: input.state,
        landAreaAcres: input.landAreaAcres,
        budgetInr: input.budgetInr,
        sowingWindowDays: input.sowingWindowDays,
        machineryAccess: input.machineryAccess,
      },
    };

    // Agent 02: Residue Assessment Agent
    const { assessment, trace: residueTrace } = runResidueAssessmentAgent(input);

    // Agent 03: RAG Retrieval Agent
    const ragQuery = `${input.crop} residue stubble ${input.state} ${input.machineryAccess} ${input.sowingWindowDays} days budget ${input.budgetInr} ${input.notes ?? ''} subsidy baling compost happy seeder pusa decomposer`;
    const ragMatches: RagRetrievalMatch[] = retrieveKnowledgeDocuments(ragQuery, {
      crop: input.crop,
      state: input.state,
      topK: 4,
    });

    // Agents 03–06: RAG Trace, Utilisation, Cost & Subsidy, Environmental Impact
    const {
      pathways,
      topPathway,
      environmentalEquivalents,
      ragTrace,
      utilisationTrace,
      economicsTrace,
      environmentalTrace,
    } = runPathwayAndEconomicsAgents(input, assessment, ragMatches);

    // Agent 07: Gemini Explanation & Consensus Agent
    let geminiAdvisory: GeminiAdvisory | null = null;
    let geminiError: string | null = null;
    const llmStart = Date.now();
    const ai = getGeminiClient();

    if (!topPathway.withinBudget || !topPathway.withinWindow) {
      geminiError = 'No option fits both budget and sowing window. AI advice skipped; please get human review.';
    } else if (!ai) {
      geminiError = 'GEMINI_API_KEY is not configured in Settings > Secrets.';
    } else {
      try {
        const promptContext = {
          farmProfile: input,
          residueTonnes: assessment.estimatedTonnes,
          topTwoPathways: pathways.slice(0, 2),
          otherPathways: pathways.slice(2).map((p) => ({
            id: p.id,
            name: p.name,
            netCostInr: p.netCostInr,
            netReturnInr: p.netReturnInr,
            turnaroundDays: p.turnaroundDays,
            fitStatus: p.fitStatus,
          })),
          climateEquivalents: environmentalEquivalents,
          ragSources: ragMatches.map((m) => ({ title: m.title, excerpt: m.excerpt })),
        };

        const interaction = await ai.interactions.create({
          model: GEMINI_MODEL,
          store: false,
          generation_config: { thinking_level: 'low' },
          system_instruction:
            'You are the Gemini Advisory Agent inside CropCycle AI. Keep every field ultra-crisp, punchy, and scannable (avoid long paragraphs!). Ground every rupee and tonne strictly in the provided data. The recommended pathway is the first entry in topTwoPathways; do not recommend a different one. Always populate hindiSummary with 2 crisp Hindi sentences.',
          input: `Generate a concise multi-agent consensus verdict for this farm:\n${JSON.stringify(promptContext)}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                verdictHeadline: {
                  type: 'string',
                  description: 'Short 6-9 word headline naming the winning choice.',
                },
                executiveSummary: {
                  type: 'string',
                  description: 'One crisp sentence (max 25 words) summarizing the outcome.',
                },
                recommendedPathwayId: { type: 'string' },
                recommendedPathwayReason: {
                  type: 'string',
                  description: 'One tight sentence explaining why it wins.',
                },
                tradeoffNote: {
                  type: 'string',
                  description: 'One short sentence comparing the #1 pick vs runner-up.',
                },
                consensusBullets: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Exactly 3 ultra-short bullets (<=10 words each) showing Economics, Speed, and Climate alignment.',
                },
                actionSteps: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      phase: { type: 'string' },
                      dayRange: { type: 'string' },
                      action: { type: 'string' },
                    },
                    required: ['phase', 'dayRange', 'action'],
                  },
                },
                subsidyGuidance: {
                  type: 'string',
                  description: 'Short 1-sentence subsidy tip.',
                },
                riskWatchouts: {
                  type: 'array',
                  items: { type: 'string' },
                },
                hindiSummary: {
                  type: 'string',
                  description: 'Two short crisp sentences in Hindi Devanagari.',
                },
                mentorExplanationNote: {
                  type: 'string',
                  description: 'One short sentence explaining RAG + tool grounding.',
                },
              },
              required: [
                'verdictHeadline',
                'executiveSummary',
                'recommendedPathwayId',
                'recommendedPathwayReason',
                'tradeoffNote',
                'consensusBullets',
                'actionSteps',
                'subsidyGuidance',
                'riskWatchouts',
                'hindiSummary',
                'mentorExplanationNote',
              ],
            },
          },
        });

        if (interaction.output_text) {
          geminiAdvisory = parseAdvisoryJson(interaction.output_text);
          geminiAdvisory.recommendedPathwayId = topPathway.id;
        } else {
          geminiError = 'Gemini returned an empty advisory response.';
        }
      } catch (err) {
        geminiError = formatGeminiError(err);
      }
    }

    const llmTrace: AgentTraceStep = {
      stepNumber: 7,
      agentName: 'Gemini Advisory Agent',
      shortName: 'Gemini AI',
      agentKind: 'LLM',
      headlineMetric: geminiAdvisory ? 'EN + HI ready' : 'Unavailable',
      role: 'Synthesizes consensus trade-offs, action steps, and bilingual summary.',
      status: geminiAdvisory ? 'completed' : 'warning',
      durationMs: Math.max(15, Date.now() - llmStart),
      toolCalled: `interactions.create(${GEMINI_MODEL})`,
      summary: geminiAdvisory
        ? geminiAdvisory.verdictHeadline
        : geminiError ?? 'Skipped',
      details: {
        model: GEMINI_MODEL,
        succeeded: Boolean(geminiAdvisory),
        sourcesCited: ragMatches.map((m) => m.title),
      },
    };

    // Agent 08: Validation & Oversight Agent
    const validation = runValidationAgent(
      input,
      assessment,
      pathways,
      topPathway,
      Boolean(geminiAdvisory)
    );

    const result: AnalysisResult = {
      runId: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      input,
      residueAssessment: assessment,
      environmentalEquivalents,
      ragMatches,
      pathways,
      topPathwayId: topPathway.id,
      validationChecks: validation.checks,
      requiresHumanApproval: validation.requiresHumanApproval,
      agentTrace: [
        supervisorTrace,
        residueTrace,
        ragTrace,
        utilisationTrace,
        economicsTrace,
        environmentalTrace,
        llmTrace,
        validation.trace,
      ],
      geminiAdvisory,
      geminiError,
    };

    res.json(result);
  } catch (err) {
    console.error('Error in /api/analyze:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected server error.',
    });
  }
});

app.post('/api/analyze/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const body = req.body as Partial<FarmInput> | undefined;
    if (!body) {
      sendEvent({
        type: 'agent_error',
        stepNumber: 1,
        error: 'Farm input payload is required.',
      });
      sendEvent({ type: 'fatal', error: 'Farm input payload is required.' });
      res.end();
      return;
    }

    const input: FarmInput = {
      farmerName: typeof body.farmerName === 'string' ? body.farmerName.trim() : '',
      crop: body.crop as FarmInput['crop'],
      landAreaAcres: Number(body.landAreaAcres),
      residueTonnes:
        body.residueTonnes === null ||
        body.residueTonnes === undefined ||
        body.residueTonnes === ('' as unknown as number)
          ? null
          : Number(body.residueTonnes),
      state: body.state as FarmInput['state'],
      budgetInr: Number(body.budgetInr),
      sowingWindowDays: Number(body.sowingWindowDays),
      machineryAccess: body.machineryAccess ?? 'rental',
      language: body.language === 'hi' ? 'hi' : 'en',
      notes: typeof body.notes === 'string' ? body.notes.trim() : '',
    };

    // Agent 01: Supervisor Agent
    sendEvent({
      type: 'agent_start',
      stepNumber: 1,
      speech: 'Checking farm inputs and dispatching the squad!',
    });
    const supStart = Date.now();
    const validationErrors = validateFarmInputRaw(input);
    if (validationErrors.length > 0) {
      const msg = validationErrors.join(' ');
      sendEvent({ type: 'agent_error', stepNumber: 1, error: msg });
      sendEvent({ type: 'fatal', error: msg });
      res.end();
      return;
    }

    const supervisorTrace: AgentTraceStep = {
      stepNumber: 1,
      agentName: 'Supervisor Agent',
      shortName: 'Supervisor',
      agentKind: 'Orchestrator',
      headlineMetric: '7 agents dispatched',
      role: 'Validates intake parameters and orchestrates the 8-agent execution graph.',
      status: 'completed',
      durationMs: Math.max(1, Date.now() - supStart),
      toolCalled: 'dispatch_8_agent_pipeline()',
      summary: `${input.landAreaAcres} ac ${input.crop} · ${input.state} · ₹${input.budgetInr.toLocaleString('en-IN')}`,
      details: {
        crop: input.crop,
        state: input.state,
        landAreaAcres: input.landAreaAcres,
        budgetInr: input.budgetInr,
        sowingWindowDays: input.sowingWindowDays,
        machineryAccess: input.machineryAccess,
      },
    };
    sendEvent({ type: 'agent_done', stepNumber: 1, trace: supervisorTrace });

    // Agent 02: Residue Assessment Agent
    sendEvent({
      type: 'agent_start',
      stepNumber: 2,
      speech: `Measuring ${input.crop} residue tonnage & moisture…`,
    });
    const { assessment, trace: residueTrace } = runResidueAssessmentAgent(input);
    sendEvent({ type: 'agent_done', stepNumber: 2, trace: residueTrace });

    // Agent 03: RAG Retrieval Agent
    sendEvent({
      type: 'agent_start',
      stepNumber: 3,
      speech: 'Searching ICAR, PUSA & MNRE policy guides…',
    });
    const ragQuery = `${input.crop} residue stubble ${input.state} ${input.machineryAccess} ${input.sowingWindowDays} days budget ${input.budgetInr} ${input.notes ?? ''} subsidy baling compost happy seeder pusa decomposer`;
    const ragMatches: RagRetrievalMatch[] = retrieveKnowledgeDocuments(ragQuery, {
      crop: input.crop,
      state: input.state,
      topK: 4,
    });

    // Agents 03–06 computed accurately from real shared engine
    const {
      pathways,
      topPathway,
      environmentalEquivalents,
      ragTrace,
      utilisationTrace,
      economicsTrace,
      environmentalTrace,
    } = runPathwayAndEconomicsAgents(input, assessment, ragMatches);

    sendEvent({ type: 'agent_done', stepNumber: 3, trace: ragTrace });

    // Agent 04: Alternative Utilisation Agent
    sendEvent({
      type: 'agent_start',
      stepNumber: 4,
      speech: 'Ranking the best zero-burn reuse options!',
    });
    sendEvent({ type: 'agent_done', stepNumber: 4, trace: utilisationTrace });

    // Agent 05: Cost & Subsidy Agent
    sendEvent({
      type: 'agent_start',
      stepNumber: 5,
      speech: `Calculating ${input.state} subsidies & ROI…`,
    });
    sendEvent({ type: 'agent_done', stepNumber: 5, trace: economicsTrace });

    // Agent 06: Environmental Impact Agent
    sendEvent({
      type: 'agent_start',
      stepNumber: 6,
      speech: 'Counting avoided CO₂e, PM2.5 smoke & trees!',
    });
    sendEvent({ type: 'agent_done', stepNumber: 6, trace: environmentalTrace });

    // Agent 07: Gemini Advisory Agent (real async network call!)
    sendEvent({
      type: 'agent_start',
      stepNumber: 7,
      speech: 'Writing your bilingual English & Hindi action plan…',
    });
    let geminiAdvisory: GeminiAdvisory | null = null;
    let geminiError: string | null = null;
    const llmStart = Date.now();
    const ai = getGeminiClient();

    if (!topPathway.withinBudget || !topPathway.withinWindow) {
      geminiError =
        'No option fits both budget and sowing window. AI advice skipped; please get human review.';
    } else if (!ai) {
      geminiError = 'GEMINI_API_KEY is not configured in Settings > Secrets.';
    } else {
      try {
        const promptContext = {
          farmProfile: input,
          residueTonnes: assessment.estimatedTonnes,
          topTwoPathways: pathways.slice(0, 2),
          otherPathways: pathways.slice(2).map((p) => ({
            id: p.id,
            name: p.name,
            netCostInr: p.netCostInr,
            netReturnInr: p.netReturnInr,
            turnaroundDays: p.turnaroundDays,
            fitStatus: p.fitStatus,
          })),
          climateEquivalents: environmentalEquivalents,
          ragSources: ragMatches.map((m) => ({ title: m.title, excerpt: m.excerpt })),
        };

        const interaction = await ai.interactions.create({
          model: GEMINI_MODEL,
          store: false,
          generation_config: { thinking_level: 'low' },
          system_instruction:
            'You are the Gemini Advisory Agent inside CropCycle AI. Keep every field ultra-crisp, punchy, and scannable (avoid long paragraphs!). Ground every rupee and tonne strictly in the provided data. The recommended pathway is the first entry in topTwoPathways; do not recommend a different one. Always populate hindiSummary with 2 crisp Hindi sentences.',
          input: `Generate a concise multi-agent consensus verdict for this farm:\n${JSON.stringify(promptContext)}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                verdictHeadline: { type: 'string' },
                executiveSummary: { type: 'string' },
                recommendedPathwayId: { type: 'string' },
                recommendedPathwayReason: { type: 'string' },
                tradeoffNote: { type: 'string' },
                consensusBullets: { type: 'array', items: { type: 'string' } },
                actionSteps: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      phase: { type: 'string' },
                      dayRange: { type: 'string' },
                      action: { type: 'string' },
                    },
                    required: ['phase', 'dayRange', 'action'],
                  },
                },
                subsidyGuidance: { type: 'string' },
                riskWatchouts: { type: 'array', items: { type: 'string' } },
                hindiSummary: { type: 'string' },
                mentorExplanationNote: { type: 'string' },
              },
              required: [
                'verdictHeadline',
                'executiveSummary',
                'recommendedPathwayId',
                'recommendedPathwayReason',
                'tradeoffNote',
                'consensusBullets',
                'actionSteps',
                'subsidyGuidance',
                'riskWatchouts',
                'hindiSummary',
                'mentorExplanationNote',
              ],
            },
          },
        });

        if (interaction.output_text) {
          geminiAdvisory = parseAdvisoryJson(interaction.output_text);
          geminiAdvisory.recommendedPathwayId = topPathway.id;
        } else {
          geminiError = 'Gemini returned an empty advisory response.';
        }
      } catch (err) {
        geminiError = formatGeminiError(err);
      }
    }

    const llmTrace: AgentTraceStep = {
      stepNumber: 7,
      agentName: 'Gemini Advisory Agent',
      shortName: 'Gemini AI',
      agentKind: 'LLM',
      headlineMetric: geminiAdvisory ? 'EN + HI ready' : 'Unavailable',
      role: 'Synthesizes consensus trade-offs, action steps, and bilingual summary.',
      status: geminiAdvisory ? 'completed' : 'warning',
      durationMs: Math.max(1, Date.now() - llmStart),
      toolCalled: `interactions.create(${GEMINI_MODEL})`,
      summary: geminiAdvisory
        ? geminiAdvisory.verdictHeadline
        : geminiError ?? 'Skipped',
      details: {
        model: GEMINI_MODEL,
        succeeded: Boolean(geminiAdvisory),
        sourcesCited: ragMatches.map((m) => m.title),
      },
    };

    if (geminiAdvisory) {
      sendEvent({ type: 'agent_done', stepNumber: 7, trace: llmTrace });
    } else {
      sendEvent({
        type: 'agent_error',
        stepNumber: 7,
        error: geminiError ?? 'AI summary unavailable',
        trace: llmTrace,
      });
    }

    // Agent 08: Validation & Oversight Agent
    sendEvent({
      type: 'agent_start',
      stepNumber: 8,
      speech: 'Running 6 safety checks before sign-off!',
    });
    const validation = runValidationAgent(
      input,
      assessment,
      pathways,
      topPathway,
      Boolean(geminiAdvisory)
    );
    const hasFailedCheck = validation.checks.some((c) => c.status === 'fail');
    if (hasFailedCheck) {
      sendEvent({
        type: 'agent_error',
        stepNumber: 8,
        error: 'One or more safety guardrails flagged a failure.',
        trace: validation.trace,
      });
    } else {
      sendEvent({ type: 'agent_done', stepNumber: 8, trace: validation.trace });
    }

    const result: AnalysisResult = {
      runId: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      input,
      residueAssessment: assessment,
      environmentalEquivalents,
      ragMatches,
      pathways,
      topPathwayId: topPathway.id,
      validationChecks: validation.checks,
      requiresHumanApproval: validation.requiresHumanApproval,
      agentTrace: [
        supervisorTrace,
        residueTrace,
        ragTrace,
        utilisationTrace,
        economicsTrace,
        environmentalTrace,
        llmTrace,
        validation.trace,
      ],
      geminiAdvisory,
      geminiError,
    };

    sendEvent({ type: 'complete', result });
    res.end();
  } catch (err) {
    console.error('Error in /api/analyze/stream:', err);
    const msg = err instanceof Error ? err.message : 'Unexpected server error.';
    sendEvent({ type: 'fatal', error: msg });
    res.end();
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history, activeAnalysis } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      activeAnalysis?: AnalysisResult | null;
    };

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const ragMatches = retrieveKnowledgeDocuments(message, {
      crop: activeAnalysis?.input.crop,
      state: activeAnalysis?.input.state,
      topK: 3,
    });

    const contextSummary = activeAnalysis
      ? {
          farm: activeAnalysis.input,
          residueTonnes: activeAnalysis.residueAssessment.estimatedTonnes,
          topPathway: activeAnalysis.pathways.find((p) => p.id === activeAnalysis.topPathwayId),
          climate: activeAnalysis.environmentalEquivalents,
          alternatives: activeAnalysis.pathways.slice(0, 4).map((p) => ({
            name: p.shortName,
            netCostInr: p.netCostInr,
            netReturnInr: p.netReturnInr,
            turnaroundDays: p.turnaroundDays,
            fitStatus: p.fitStatus,
          })),
          decision: activeAnalysis.decision ?? null,
        }
      : { note: 'No active farm run selected yet.' };

    const priorTurns = (Array.isArray(history) ? history.slice(-6) : []).map((msg) => ({
      type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: msg.content }],
    }));

    const userPrompt = [
      `Question: ${message.trim()}`,
      `Farm Context: ${JSON.stringify(contextSummary)}`,
      `KB Excerpts: ${JSON.stringify(
        ragMatches.map((m) => ({ title: m.title, excerpt: m.excerpt }))
      )}`,
    ].join('\n\n');

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      store: false,
      generation_config: { thinking_level: 'low' },
      system_instruction:
        'You are the CropCycle AI advisor. Keep replies sharp, concise (under 140 words), scannable, and grounded strictly in the provided data. Reply in Hindi if asked in Hindi.',
      input: [
        ...priorTurns,
        { type: 'user_input' as const, content: [{ type: 'text' as const, text: userPrompt }] },
      ],
    });

    if (!interaction.output_text) {
      res.status(502).json({ error: 'Gemini returned an empty reply.' });
      return;
    }

    res.json({
      reply: interaction.output_text,
      sources: ragMatches,
      modelUsed: GEMINI_MODEL,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(502).json({ error: formatGeminiError(err) });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    !fs.existsSync(path.resolve(__dirname, 'src/main.tsx'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CropCycle AI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
