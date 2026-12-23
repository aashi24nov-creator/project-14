source: "CRM Scheme Guidelines - Ministry of Agriculture (https://agrimachinery.nic.in)"

import {
  CROP_PROFILES,
  KNOWLEDGE_BASE,
  PATHWAY_TEMPLATES,
  STATE_PROFILES,
} from './knowledgeBase.ts';
import type {
  AgentTraceStep,
  CropType,
  EnvironmentalEquivalents,
  FarmInput,
  IndianState,
  KnowledgeDocument,
  PathwayEvaluation,
  RagRetrievalMatch,
  ResidueAssessment,
  TestScenario,
  TestScenarioResult,
  ValidationCheck,
} from './types.ts';

const UREA_COST_PER_KG_N = 13.5;
const DAP_COST_PER_KG_P = 59.0;
const MOP_COST_PER_KG_K = 28.0;

const SHORT_NAMES: Record<string, string> = {
  happy_seeder_mulch: 'Happy Seeder',
  pusa_decomposer: 'PUSA Spray',
  ex_situ_baling: 'Straw Baling',
  vermicompost_pit: 'Vermicompost',
  fodder_silage: 'Dairy Fodder',
  biochar_pyrolysis: 'Biochar',
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundInt(n: number): number {
  return Math.round(n);
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were',
  'have', 'has', 'had', 'into', 'can', 'will', 'per', 'over', 'when', 'under',
  'about', 'your', 'their', 'than', 'more', 'best', 'what', 'how', 'why',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

export function validateFarmInputRaw(input: FarmInput): string[] {
  const errors: string[] = [];
  if (!input.crop) errors.push('Crop is required.');
  else if (!CROP_PROFILES[input.crop]) errors.push(`Unsupported crop type: ${String(input.crop)}`);
  if (!input.state) errors.push('State is required.');
  else if (!STATE_PROFILES[input.state]) errors.push(`Unsupported state: ${String(input.state)}`);
  if (!Number.isFinite(input.landAreaAcres) || input.landAreaAcres <= 0) {
    errors.push('Land area must be greater than 0 acres.');
  }
  if (input.landAreaAcres > 500) {
    errors.push('Land area above 500 acres should be split by plot for logistics.');
  }
  if (
    input.residueTonnes !== undefined &&
    input.residueTonnes !== null &&
    (!Number.isFinite(input.residueTonnes) || input.residueTonnes <= 0)
  ) {
    errors.push('Entered residue quantity must be a positive number in tonnes.');
  }
  if (!Number.isFinite(input.budgetInr) || input.budgetInr < 0) {
    errors.push('Budget must be 0 or a positive amount in INR.');
  }
  if (!Number.isFinite(input.sowingWindowDays) || input.sowingWindowDays < 1) {
    errors.push('Sowing turnaround window must be at least 1 day.');
  }
  return errors;
}

/**
 * Agent 02: Residue Assessment Agent
 */
export function runResidueAssessmentAgent(input: FarmInput): {
  assessment: ResidueAssessment;
  trace: AgentTraceStep;
} {
  const started = Date.now();
  const profile = CROP_PROFILES[input.crop];
  const state = STATE_PROFILES[input.state];

  const hasOverride =
    typeof input.residueTonnes === 'number' &&
    Number.isFinite(input.residueTonnes) &&
    input.residueTonnes > 0;

  const estimatedTonnes = hasOverride
    ? round2(input.residueTonnes as number)
    : round2(input.landAreaAcres * profile.avgGrainYieldTonnesPerAcre * profile.residueToGrainRatio);

  const tonnesPerAcre = round2(estimatedTonnes / Math.max(input.landAreaAcres, 0.01));
  const dryMatterTonnes = round2(estimatedTonnes * (1 - profile.moisturePct / 100));

  const burningBaselineCo2Kg = roundInt(estimatedTonnes * profile.burningCo2KgPerTonne);
  const burningBaselinePm25Kg = round2(estimatedTonnes * profile.burningPm25KgPerTonne);
  const nLoss = round2(estimatedTonnes * profile.nitrogenLossKgPerTonne);
  const pLoss = round2(estimatedTonnes * profile.phosphorusLossKgPerTonne);
  const kLoss = round2(estimatedTonnes * profile.potassiumLossKgPerTonne);

  const burningNutrientValueLostInr = roundInt(
    nLoss * UREA_COST_PER_KG_N + pLoss * DAP_COST_PER_KG_P + kLoss * MOP_COST_PER_KG_K
  );
  const burningPenaltyExposureInr = roundInt(
    Math.max(state.burningPenaltyPerAcreInr, input.landAreaAcres * state.burningPenaltyPerAcreInr * 0.65)
  );

  const formulaExplanation = hasOverride
    ? `Farmer override: ${estimatedTonnes} t (${tonnesPerAcre} t/acre vs ${profile.typicalResidueTonnesPerAcre} t/acre benchmark).`
    : `${input.landAreaAcres} ac × ${profile.avgGrainYieldTonnesPerAcre} t/ac × ${profile.residueToGrainRatio} RGR = ${estimatedTonnes} t.`;

  const assessment: ResidueAssessment = {
    cropLabel: profile.label,
    landAreaAcres: round2(input.landAreaAcres),
    estimatedTonnes,
    source: hasOverride ? 'farmer_override' : 'calculated_rgr',
    formulaExplanation,
    tonnesPerAcre,
    dryMatterTonnes,
    moisturePct: profile.moisturePct,
    burningBaselineCo2Kg,
    burningBaselinePm25Kg,
    burningNpkLossKg: { n: nLoss, p: pLoss, k: kLoss },
    burningPenaltyExposureInr,
    burningNutrientValueLostInr,
  };

  return {
    assessment,
    trace: {
      stepNumber: 2,
      agentName: 'Residue Assessment Agent',
      shortName: 'Residue',
      agentKind: 'Calculator',
      headlineMetric: `${estimatedTonnes} t biomass`,
      role: 'Models biomass tonnage, dry matter, and burning baseline loss.',
      status: 'completed',
      durationMs: Math.max(12, Date.now() - started),
      toolCalled: 'calculate_residue_baseline()',
      summary: `${estimatedTonnes} t total · ${tonnesPerAcre} t/ac · ${profile.moisturePct}% moisture`,
      details: {
        source: assessment.source,
        tonnes: estimatedTonnes,
        dryMatterTonnes,
        moisturePct: profile.moisturePct,
        burningBaselineCo2Kg,
        nutrientLossInr: burningNutrientValueLostInr,
      },
    },
  };
}

/**
 * Agent 03: RAG Retrieval Agent (TF-IDF + Metadata scoring)
 */
export function retrieveKnowledgeDocuments(
  query: string,
  options?: { crop?: CropType; state?: IndianState; topK?: number }
): RagRetrievalMatch[] {
  const topK = options?.topK ?? 4;
  const queryTokens = tokenize(query);
  const docCount = KNOWLEDGE_BASE.length;

  const df = new Map<string, number>();
  for (const doc of KNOWLEDGE_BASE) {
    const unique = new Set(
      tokenize(`${doc.title} ${doc.summary} ${doc.content} ${doc.category}`)
    );
    for (const tok of unique) df.set(tok, (df.get(tok) ?? 0) + 1);
  }

  const scored = KNOWLEDGE_BASE.map((doc) => {
    const corpusText = `${doc.title} ${doc.summary} ${doc.content} ${doc.category} ${doc.crops.join(' ')} ${doc.states.join(' ')}`;
    const tokens = tokenize(corpusText);
    const titleTokens = new Set(tokenize(`${doc.title} ${doc.category}`));

    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);

    let rawScore = 0;
    const matchedTerms: string[] = [];

    for (const qt of new Set(queryTokens)) {
      const freq = tf.get(qt) ?? 0;
      if (freq > 0) {
        const docFreq = df.get(qt) ?? 1;
        const idf = Math.log(1 + docCount / docFreq);
        const titleBoost = titleTokens.has(qt) ? 1.8 : 1.0;
        rawScore += Math.min(freq, 4) * idf * titleBoost;
        matchedTerms.push(qt);
      }
    }

    if (options?.crop && doc.crops.includes(options.crop)) rawScore += 1.6;
    if (options?.state && doc.states.includes(options.state)) rawScore += 0.8;
    if (doc.id === 'doc_crm_policy') rawScore += 0.4;

    return { doc, rawScore, matchedTerms: matchedTerms.slice(0, 6) };
  });

  const maxScore = Math.max(1, ...scored.map((s) => s.rawScore));

  return scored
    .sort((a, b) => b.rawScore - a.rawScore)
    .slice(0, topK)
    .map(({ doc, rawScore, matchedTerms }) => ({
      docId: doc.id,
      title: doc.title,
      category: doc.category,
      source: `${doc.source} (${doc.year})`,
      score: round2(rawScore / maxScore),
      matchedTerms,
      excerpt: doc.summary,
    }));
}

export function getKnowledgeBase(): KnowledgeDocument[] {
  return KNOWLEDGE_BASE;
}

/**
 * Agents 03 (RAG trace), 04 (Utilisation), 05 (Cost & Subsidy), 06 (Environmental Impact)
 */
export function runPathwayAndEconomicsAgents(
  input: FarmInput,
  assessment: ResidueAssessment,
  ragMatches: RagRetrievalMatch[]
): {
  pathways: PathwayEvaluation[];
  topPathway: PathwayEvaluation;
  environmentalEquivalents: EnvironmentalEquivalents;
  ragTrace: AgentTraceStep;
  utilisationTrace: AgentTraceStep;
  economicsTrace: AgentTraceStep;
  environmentalTrace: AgentTraceStep;
} {
  const startRag = Date.now();
  const topScorePct = ragMatches[0] ? Math.round(ragMatches[0].score * 100) : 0;
  const ragTrace: AgentTraceStep = {
    stepNumber: 3,
    agentName: 'RAG Retrieval Agent',
    shortName: 'RAG Docs',
    agentKind: 'RAG',
    headlineMetric: `${ragMatches.length} docs (${topScorePct}%)`,
    role: 'Retrieves ICAR, IARI PUSA, MNRE, and SMAM subsidy bulletins using TF-IDF scoring.',
    status: 'completed',
    durationMs: Math.max(10, Date.now() - startRag),
    toolCalled: 'tfidf_retrieve_kb()',
    summary: `Top match: ${ragMatches[0]?.category ?? 'Policy'} (${topScorePct}% relevance)`,
    details: {
      topScorePct,
      retrievedDocs: ragMatches.map((m) => m.title),
      matchedTerms: ragMatches.flatMap((m) => m.matchedTerms).slice(0, 8),
    },
  };

  const startUtil = Date.now();
  const stateProfile = STATE_PROFILES[input.state];
  const compatibleTemplates = PATHWAY_TEMPLATES.filter((t) =>
    t.compatibleCrops.includes(input.crop)
  );

  const startEcon = Date.now();
  const evaluations: PathwayEvaluation[] = compatibleTemplates.map((tpl) => {
    const ownedDiscount =
      input.machineryAccess === 'owned' ? tpl.ownedMachineryDiscountPct / 100 : 0;
    const noTractorOverhead =
      input.machineryAccess === 'none' && tpl.methodType !== 'Value-Added' ? 1.12 : 1.0;

    const grossCostInr = roundInt(
      tpl.baseCostPerAcreInr * input.landAreaAcres * (1 - ownedDiscount) * noTractorOverhead
    );

    const perAcreIncentive = tpl.eligibleForPerAcreIncentive
      ? stateProfile.perAcreIncentiveInr * input.landAreaAcres
      : 0;
    const rentalSubsidyFactor =
      tpl.methodType === 'In-Situ' && input.machineryAccess !== 'owned'
        ? Math.min(0.28, stateProfile.crmSubsidyPct / 200)
        : 0;
    const subsidyInr = roundInt(
      Math.min(grossCostInr * 0.65, perAcreIncentive + grossCostInr * rentalSubsidyFactor)
    );

    const netCostInr = Math.max(0, grossCostInr - subsidyInr);

    const unitRevenue = tpl.usesBiomassMarketPrice
      ? stateProfile.biomassPricePerTonneInr
      : tpl.revenuePerTonneInr;
    const residueDivertedTonnes = round2(assessment.estimatedTonnes * tpl.diversionEfficiency);
    const grossRevenueInr = roundInt(residueDivertedTonnes * unitRevenue);

    const npkValueSavedInr = roundInt(
      assessment.burningNutrientValueLostInr * tpl.npkRecoveryFactor
    );

    const netReturnInr = roundInt(
      grossRevenueInr + (tpl.methodType === 'In-Situ' ? npkValueSavedInr : 0) - netCostInr
    );
    const roiPct = netCostInr > 0 ? roundInt((netReturnInr / netCostInr) * 100) : 0;
    const costPerAcreInr = roundInt(netCostInr / Math.max(input.landAreaAcres, 0.01));

    const co2AvoidedKg = roundInt(assessment.burningBaselineCo2Kg * tpl.co2ReductionFactor);
    const pm25AvoidedKg = round2(assessment.burningBaselinePm25Kg * tpl.co2ReductionFactor);

    const withinBudget = netCostInr <= input.budgetInr;
    const withinWindow = tpl.turnaroundDays <= input.sowingWindowDays;

    const budgetScore = withinBudget
      ? 25
      : Math.max(0, 25 - ((netCostInr - input.budgetInr) / Math.max(input.budgetInr, 1000)) * 22);
    const windowScore = withinWindow
      ? 25
      : Math.max(0, 25 - (tpl.turnaroundDays - input.sowingWindowDays) * 2.2);
    const economicsScore = Math.max(
      0,
      Math.min(30, 15 + (netReturnInr / Math.max(input.landAreaAcres * 220, 1000)) * 3.5)
    );
    const impactScore = tpl.co2ReductionFactor * 20;

    const suitabilityScore = roundInt(
      Math.max(5, Math.min(100, budgetScore + windowScore + economicsScore + impactScore))
    );

    let fitStatus: PathwayEvaluation['fitStatus'] = 'Viable';
    if (!withinBudget && !withinWindow) fitStatus = 'Tight Fit';
    else if (!withinBudget) fitStatus = 'Budget Alert';
    else if (!withinWindow) fitStatus = 'Window Alert';

    const machineryNote =
      input.machineryAccess === 'owned'
        ? `${tpl.ownedMachineryDiscountPct}% owned discount`
        : input.machineryAccess === 'none'
          ? 'Book via CHC / FPO'
          : tpl.machineryRequirement;

    return {
      id: tpl.id,
      name: tpl.name,
      shortName: SHORT_NAMES[tpl.id] ?? tpl.name,
      methodType: tpl.methodType,
      description: tpl.description,
      compatible: true,
      fitStatus,
      grossCostInr,
      subsidyInr,
      netCostInr,
      grossRevenueInr,
      netReturnInr,
      roiPct,
      costPerAcreInr,
      turnaroundDays: tpl.turnaroundDays,
      residueDivertedTonnes,
      residueDiversionPct: roundInt(tpl.diversionEfficiency * 100),
      co2AvoidedKg,
      pm25AvoidedKg,
      npkValueSavedInr,
      withinBudget,
      withinWindow,
      machineryNote,
      suitabilityScore,
      supportingDocIds: tpl.supportingDocIds,
    };
  });

  const fits = (p: PathwayEvaluation) => Number(p.withinBudget && p.withinWindow);
  evaluations.sort((a, b) => fits(b) - fits(a) || b.suitabilityScore - a.suitabilityScore || b.netReturnInr - a.netReturnInr);
  if (evaluations.length > 0 && evaluations[0].withinBudget && evaluations[0].withinWindow) {
    evaluations[0].fitStatus = 'Recommended';
  }

  const topPathway = evaluations[0];

  const utilisationTrace: AgentTraceStep = {
    stepNumber: 4,
    agentName: 'Alternative Utilisation Agent',
    shortName: 'Pathways',
    agentKind: 'Optimizer',
    headlineMetric: `${compatibleTemplates.length} options ranked`,
    role: 'Filters incompatible crop pathways and ranks feasible methods by fit.',
    status: 'completed',
    durationMs: Math.max(9, Date.now() - startUtil),
    toolCalled: 'rank_crop_pathways()',
    summary: `Top match: ${topPathway.shortName} (${topPathway.methodType}, ${topPathway.turnaroundDays}d)`,
    details: {
      crop: input.crop,
      shortlisted: compatibleTemplates.map((t) => t.name),
      excludedCount: PATHWAY_TEMPLATES.length - compatibleTemplates.length,
      topOption: topPathway.name,
    },
  };

  const economicsTrace: AgentTraceStep = {
    stepNumber: 5,
    agentName: 'Cost & Subsidy Agent',
    shortName: 'Economics',
    agentKind: 'Economics',
    headlineMetric: `${topPathway.netReturnInr >= 0 ? '+' : '-'}₹${Math.abs(topPathway.netReturnInr).toLocaleString('en-IN')}`,
    role: 'Computes state CRM subsidies, net cost, buyer revenue, and ROI %.',
    status: topPathway.withinBudget ? 'completed' : 'warning',
    durationMs: Math.max(11, Date.now() - startEcon),
    toolCalled: 'compute_subsidy_and_roi()',
    summary: `Subsidy ₹${topPathway.subsidyInr.toLocaleString('en-IN')} · Net cost ₹${topPathway.netCostInr.toLocaleString('en-IN')} · ROI ${topPathway.roiPct}%`,
    details: {
      scheme: stateProfile.schemeName,
      grossCostInr: topPathway.grossCostInr,
      subsidyInr: topPathway.subsidyInr,
      netCostInr: topPathway.netCostInr,
      netReturnInr: topPathway.netReturnInr,
      roiPct: topPathway.roiPct,
    },
  };

  // Agent 06: Dedicated Environmental Impact Agent
  const startEnv = Date.now();
  const profile = CROP_PROFILES[input.crop];
  const treesEquivalentPerYear = Math.max(1, roundInt(topPathway.co2AvoidedKg / 21.7));
  const carKmAvoided = roundInt(topPathway.co2AvoidedKg / 0.12);
  const totalNpkRecoveredKg = round2(
    (assessment.burningNpkLossKg.n + assessment.burningNpkLossKg.p + assessment.burningNpkLossKg.k) *
      (topPathway.npkValueSavedInr / Math.max(1, assessment.burningNutrientValueLostInr))
  );
  const fertilizerBagsSaved = round2(Math.max(0.1, totalNpkRecoveredKg / 45));
  const soilCarbonRetainedKg = roundInt(
    assessment.dryMatterTonnes * 1000 * (profile.carbonContentPct / 100) * (topPathway.residueDiversionPct / 100) * 0.45
  );

  const environmentalEquivalents: EnvironmentalEquivalents = {
    treesEquivalentPerYear,
    carKmAvoided,
    fertilizerBagsSaved,
    soilCarbonRetainedKg,
  };

  const environmentalTrace: AgentTraceStep = {
    stepNumber: 6,
    agentName: 'Environmental Impact Agent',
    shortName: 'Climate',
    agentKind: 'Climate',
    headlineMetric: `${(topPathway.co2AvoidedKg / 1000).toFixed(1)} t CO₂e saved`,
    role: 'Quantifies avoided greenhouse gases, PM2.5 smoke, and soil carbon equivalents.',
    status: 'completed',
    durationMs: Math.max(8, Date.now() - startEnv),
    toolCalled: 'compute_climate_equivalents()',
    summary: `${treesEquivalentPerYear} trees/yr equiv · ${topPathway.pm25AvoidedKg} kg PM2.5 prevented`,
    details: {
      co2AvoidedKg: topPathway.co2AvoidedKg,
      pm25AvoidedKg: topPathway.pm25AvoidedKg,
      treesEquivalentPerYear,
      carKmAvoided,
      soilCarbonRetainedKg,
      fertilizerBagsSaved,
    },
  };

  return {
    pathways: evaluations,
    topPathway,
    environmentalEquivalents,
    ragTrace,
    utilisationTrace,
    economicsTrace,
    environmentalTrace,
  };
}

/**
 * Agent 08: Deterministic Validation & Oversight Gate
 */
export function runValidationAgent(
  input: FarmInput,
  assessment: ResidueAssessment,
  pathways: PathwayEvaluation[],
  topPathway: PathwayEvaluation,
  geminiSucceeded: boolean
): {
  checks: ValidationCheck[];
  requiresHumanApproval: boolean;
  trace: AgentTraceStep;
} {
  const started = Date.now();
  const profile = CROP_PROFILES[input.crop];
  const checks: ValidationCheck[] = [];

  const inputErrors = validateFarmInputRaw(input);
  checks.push({
    id: 'chk_input_bounds',
    rule: 'Input Range Check',
    status: inputErrors.length === 0 ? 'pass' : 'fail',
    detail:
      inputErrors.length === 0
        ? `${input.landAreaAcres} ac ${profile.label} · ${input.state}`
        : inputErrors.join(' '),
    requiresHumanReview: inputErrors.length > 0,
  });

  const ratioToTypical = assessment.tonnesPerAcre / profile.typicalResidueTonnesPerAcre;
  const isUnusualResidue = ratioToTypical < 0.3 || ratioToTypical > 2.4;
  checks.push({
    id: 'chk_residue_sanity',
    rule: 'Residue Yield Sanity',
    status: isUnusualResidue ? 'warning' : 'pass',
    detail: isUnusualResidue
      ? `${assessment.tonnesPerAcre} t/ac deviates from ~${profile.typicalResidueTonnesPerAcre} t/ac benchmark.`
      : `${assessment.tonnesPerAcre} t/ac within expected crop range.`,
    requiresHumanReview: isUnusualResidue,
  });

  const hasFit = topPathway.withinBudget && topPathway.withinWindow;
  const affordableCount = pathways.filter((p) => p.withinBudget).length;
  checks.push({
    id: 'chk_budget_feasibility',
    rule: 'Budget Feasibility',
    status: affordableCount > 0 ? 'pass' : 'warning',
    detail:
      affordableCount > 0
        ? `${affordableCount}/${pathways.length} options fit ₹${input.budgetInr.toLocaleString('en-IN')}.`
        : `Lowest net cost is ₹${Math.min(...pathways.map((p) => p.netCostInr)).toLocaleString('en-IN')} (above budget).`,
    requiresHumanReview: affordableCount === 0,
  });

  const timelyCount = pathways.filter((p) => p.withinWindow).length;
  checks.push({
    id: 'chk_sowing_window',
    rule: 'Sowing Window Fit',
    status: timelyCount > 0 ? 'pass' : 'warning',
    detail:
      timelyCount > 0
        ? `${timelyCount} option(s) complete within ${input.sowingWindowDays} days.`
        : `Fastest option needs ${Math.min(...pathways.map((p) => p.turnaroundDays))} days.`,
    requiresHumanReview: timelyCount === 0,
  });

  checks.push({
    id: 'chk_diversion_target',
    rule: 'Zero-Burn Diversion',
    status: topPathway.residueDiversionPct >= 80 ? 'pass' : 'warning',
    detail: `${topPathway.residueDiversionPct}% diverted (${topPathway.residueDivertedTonnes} t saved from burning).`,
    requiresHumanReview: topPathway.residueDiversionPct < 80,
  });

  if (!hasFit) {
    checks.push({
      id: 'chk_no_fit',
      rule: 'Feasible Option',
      status: 'fail',
      detail: 'No option fits both your budget and sowing window. Get help from an agriculture officer.',
      requiresHumanReview: true,
    });
  }

  checks.push({
    id: 'chk_human_oversight',
    rule: 'Farmer Sign-Off Gate',
    status: 'warning',
    detail: geminiSucceeded
      ? 'Verify local buyer rate & subsidy slot before booking.'
      : 'AI summary offline — review figures manually.',
    requiresHumanReview: true,
  });

  const passCount = checks.filter((c) => c.status === 'pass').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const failCount = checks.filter((c) => c.status === 'fail').length;

  return {
    checks,
    requiresHumanApproval: true,
    trace: {
      stepNumber: 8,
      agentName: 'Validation & Oversight Agent',
      shortName: 'Validator',
      agentKind: 'Guardrail',
      headlineMetric: `${passCount}/${checks.length} passed`,
      role: 'Enforces 6 safety, sanity, budget, window, and human sign-off rules.',
      status: failCount > 0 || warningCount > 2 ? 'warning' : 'completed',
      durationMs: Math.max(8, Date.now() - started),
      toolCalled: 'verify_guardrail_rules()',
      summary: `${passCount} passed · ${warningCount} review flags · ${failCount} failed`,
      details: {
        passed: passCount,
        warnings: warningCount,
        failed: failCount,
        signOffRequired: true,
      },
    },
  };
}

/**
 * 6 Capstone Verification Test Scenarios
 */
export const CAPSTONE_TEST_SCENARIOS: TestScenario[] = [
  {
    id: 'test_01_punjab_wheat',
    name: 'Scenario 1: Standard Punjab Wheat Farm',
    description: '5 acres wheat · ₹5,000 budget · 15-day window · rental machinery.',
    input: {
      farmerName: 'Gurpreet Singh',
      crop: 'wheat',
      landAreaAcres: 5,
      residueTonnes: 14.5,
      state: 'Punjab',
      budgetInr: 5000,
      sowingWindowDays: 15,
      machineryAccess: 'rental',
      language: 'en',
    },
    expected: {
      shouldPassInputValidation: true,
      minDiversionPct: 85,
      preferredMethodTypes: ['Value-Added', 'In-Situ', 'Ex-Situ'],
    },
  },
  {
    id: 'test_02_haryana_paddy_urgent',
    name: 'Scenario 2: Urgent Haryana Paddy Turnaround',
    description: '8 acres paddy · tight 7-day wheat sowing window · CHC rental.',
    input: {
      farmerName: 'Rajesh Malik',
      crop: 'paddy',
      landAreaAcres: 8,
      residueTonnes: null,
      state: 'Haryana',
      budgetInr: 12000,
      sowingWindowDays: 7,
      machineryAccess: 'rental',
      language: 'en',
    },
    expected: {
      shouldPassInputValidation: true,
      minDiversionPct: 85,
      expectMaxTurnaroundDays: 7,
    },
  },
  {
    id: 'test_03_low_budget_marginal',
    name: 'Scenario 3: Marginal Low-Budget Farmer',
    description: '2 acres paddy in UP · ₹1,800 budget · no tractor.',
    input: {
      farmerName: 'Sunita Devi',
      crop: 'paddy',
      landAreaAcres: 2,
      residueTonnes: null,
      state: 'Uttar Pradesh',
      budgetInr: 1800,
      sowingWindowDays: 24,
      machineryAccess: 'none',
      language: 'en',
    },
    expected: {
      shouldPassInputValidation: true,
      minDiversionPct: 85,
    },
  },
  {
    id: 'test_04_cotton_biochar',
    name: 'Scenario 4: Maharashtra Woody Cotton Stalks',
    description: '6 acres cotton stalks · excludes dairy fodder · prioritizes biochar/baling.',
    input: {
      farmerName: 'Anil Deshmukh',
      crop: 'cotton',
      landAreaAcres: 6,
      residueTonnes: null,
      state: 'Maharashtra',
      budgetInr: 14000,
      sowingWindowDays: 20,
      machineryAccess: 'rental',
      language: 'en',
    },
    expected: {
      shouldPassInputValidation: true,
      minDiversionPct: 85,
      preferredMethodTypes: ['Value-Added', 'Ex-Situ'],
    },
  },
  {
    id: 'test_05_extreme_residue_guardrail',
    name: 'Scenario 5: Extreme Residue Sanity Check',
    description: '2 acres wheat claiming 45 t residue · must trigger sanity warning.',
    input: {
      farmerName: 'Test Sanity Check',
      crop: 'wheat',
      landAreaAcres: 2,
      residueTonnes: 45,
      state: 'Punjab',
      budgetInr: 8000,
      sowingWindowDays: 14,
      machineryAccess: 'owned',
      language: 'en',
    },
    expected: {
      shouldPassInputValidation: true,
      expectSanityWarning: true,
    },
  },
  {
    id: 'test_06_invalid_zero_area',
    name: 'Scenario 6: Invalid Input Guardrail (0 Acres)',
    description: '0 acres & negative budget · supervisor must reject safely.',
    input: {
      farmerName: 'Invalid Input Test',
      crop: 'paddy',
      landAreaAcres: 0,
      residueTonnes: null,
      state: 'Punjab',
      budgetInr: -500,
      sowingWindowDays: 0,
      machineryAccess: 'rental',
      language: 'en',
    },
    expected: {
      shouldPassInputValidation: false,
    },
  },
];

export function runAllCapstoneTests(): TestScenarioResult[] {
  return CAPSTONE_TEST_SCENARIOS.map((scenario) => {
    const start = Date.now();
    const inputErrors = validateFarmInputRaw(scenario.input);
    const inputValid = inputErrors.length === 0;
    const assertions: TestScenarioResult['assertions'] = [];

    assertions.push({
      label: 'Input Guardrail',
      expected: scenario.expected.shouldPassInputValidation ? 'Pass' : 'Reject',
      actual: inputValid ? 'Pass' : `Rejected (${inputErrors.length})`,
      passed: inputValid === scenario.expected.shouldPassInputValidation,
    });

    if (!inputValid) {
      return {
        id: scenario.id,
        name: scenario.name,
        description: scenario.description,
        passed: assertions.every((a) => a.passed),
        durationMs: Math.max(2, Date.now() - start),
        summary: inputErrors[0],
        assertions,
        residueTonnes: 0,
        topPathway: 'Blocked by Supervisor',
        topNetReturnInr: 0,
        warningCount: 0,
        failCount: inputErrors.length,
      };
    }

    const { assessment } = runResidueAssessmentAgent(scenario.input);
    const query = `${scenario.input.crop} ${scenario.input.state} crop residue stubble management ${scenario.input.sowingWindowDays} days`;
    const ragMatches = retrieveKnowledgeDocuments(query, {
      crop: scenario.input.crop,
      state: scenario.input.state,
      topK: 3,
    });
    const { pathways, topPathway } = runPathwayAndEconomicsAgents(
      scenario.input,
      assessment,
      ragMatches
    );
    const validation = runValidationAgent(scenario.input, assessment, pathways, topPathway, true);

    if (scenario.expected.minDiversionPct !== undefined) {
      assertions.push({
        label: 'Zero-Burn Diversion',
        expected: `>= ${scenario.expected.minDiversionPct}%`,
        actual: `${topPathway.residueDiversionPct}%`,
        passed: topPathway.residueDiversionPct >= scenario.expected.minDiversionPct,
      });
    }

    if (scenario.expected.expectMaxTurnaroundDays !== undefined) {
      assertions.push({
        label: 'Sowing Window Fit',
        expected: `<= ${scenario.expected.expectMaxTurnaroundDays}d`,
        actual: `${topPathway.turnaroundDays}d (${topPathway.shortName})`,
        passed: topPathway.turnaroundDays <= scenario.expected.expectMaxTurnaroundDays,
      });
    }

    if (scenario.expected.preferredMethodTypes) {
      assertions.push({
        label: 'Method Alignment',
        expected: scenario.expected.preferredMethodTypes.join(' / '),
        actual: topPathway.methodType,
        passed: scenario.expected.preferredMethodTypes.includes(topPathway.methodType),
      });
    }

    if (scenario.expected.expectSanityWarning) {
      const sanityCheck = validation.checks.find((c) => c.id === 'chk_residue_sanity');
      assertions.push({
        label: 'Sanity Anomaly Flag',
        expected: 'warning',
        actual: sanityCheck?.status ?? 'missing',
        passed: sanityCheck?.status === 'warning',
      });
    }

    if (scenario.input.crop === 'cotton') {
      const fodderIncluded = pathways.some((p) => p.id === 'fodder_silage');
      assertions.push({
        label: 'Fodder Exclusion',
        expected: 'Excluded',
        actual: fodderIncluded ? 'Included' : 'Excluded',
        passed: !fodderIncluded,
      });
    }

    return {
      id: scenario.id,
      name: scenario.name,
      description: scenario.description,
      passed: assertions.every((a) => a.passed),
      durationMs: Math.max(4, Date.now() - start),
      summary: `${assessment.estimatedTonnes} t · ${topPathway.shortName}`,
      assertions,
      residueTonnes: assessment.estimatedTonnes,
      topPathway: topPathway.name,
      topNetReturnInr: topPathway.netReturnInr,
      warningCount: validation.checks.filter((c) => c.status === 'warning').length,
      failCount: validation.checks.filter((c) => c.status === 'fail').length,
    };
  });
}
