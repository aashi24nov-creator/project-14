export type CropType = 'wheat' | 'paddy' | 'sugarcane' | 'maize' | 'cotton';

export type IndianState =
  | 'Punjab'
  | 'Haryana'
  | 'Uttar Pradesh'
  | 'Madhya Pradesh'
  | 'Maharashtra';

export type MachineryAccess = 'none' | 'rental' | 'owned';

export type AdvisoryLanguage = 'en' | 'hi';

export interface FarmInput {
  farmerName?: string;
  crop: CropType;
  landAreaAcres: number;
  residueTonnes?: number | null;
  state: IndianState;
  budgetInr: number;
  sowingWindowDays: number;
  machineryAccess: MachineryAccess;
  language: AdvisoryLanguage;
  notes?: string;
}

export interface CropProfile {
  id: CropType;
  label: string;
  season: string;
  avgGrainYieldTonnesPerAcre: number;
  residueToGrainRatio: number;
  typicalResidueTonnesPerAcre: number;
  moisturePct: number;
  burningCo2KgPerTonne: number;
  burningPm25KgPerTonne: number;
  nitrogenLossKgPerTonne: number;
  phosphorusLossKgPerTonne: number;
  potassiumLossKgPerTonne: number;
  carbonContentPct: number;
  fodderSuitability: 'high' | 'medium' | 'low';
  notes: string;
}

export interface StateProfile {
  name: IndianState;
  crmSubsidyPct: number;
  perAcreIncentiveInr: number;
  biomassPricePerTonneInr: number;
  fpoDensity: 'High' | 'Moderate' | 'Developing';
  burningPenaltyPerAcreInr: number;
  schemeName: string;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  category:
    | 'Decomposer'
    | 'Machinery'
    | 'Biomass'
    | 'Composting'
    | 'Biochar'
    | 'Fodder'
    | 'Policy';
  crops: CropType[];
  states: IndianState[];
  source: string;
  year: number;
  summary: string;
  content: string;
  costHintInrPerAcre: string;
  turnaroundDays: number;
}

export interface RagRetrievalMatch {
  docId: string;
  title: string;
  category: KnowledgeDocument['category'];
  source: string;
  score: number;
  matchedTerms: string[];
  excerpt: string;
}

export interface PathwayEvaluation {
  id: string;
  name: string;
  shortName: string;
  methodType: 'In-Situ' | 'Ex-Situ' | 'Value-Added';
  description: string;
  compatible: boolean;
  fitStatus: 'Recommended' | 'Viable' | 'Tight Fit' | 'Budget Alert' | 'Window Alert';
  grossCostInr: number;
  subsidyInr: number;
  netCostInr: number;
  grossRevenueInr: number;
  netReturnInr: number;
  roiPct: number;
  costPerAcreInr: number;
  turnaroundDays: number;
  residueDivertedTonnes: number;
  residueDiversionPct: number;
  co2AvoidedKg: number;
  pm25AvoidedKg: number;
  npkValueSavedInr: number;
  withinBudget: boolean;
  withinWindow: boolean;
  machineryNote: string;
  suitabilityScore: number;
  supportingDocIds: string[];
}

export interface EnvironmentalEquivalents {
  treesEquivalentPerYear: number;
  carKmAvoided: number;
  fertilizerBagsSaved: number;
  soilCarbonRetainedKg: number;
}

export interface ResidueAssessment {
  cropLabel: string;
  landAreaAcres: number;
  estimatedTonnes: number;
  source: 'farmer_override' | 'calculated_rgr';
  formulaExplanation: string;
  tonnesPerAcre: number;
  dryMatterTonnes: number;
  moisturePct: number;
  burningBaselineCo2Kg: number;
  burningBaselinePm25Kg: number;
  burningNpkLossKg: { n: number; p: number; k: number };
  burningPenaltyExposureInr: number;
  burningNutrientValueLostInr: number;
}

export interface ValidationCheck {
  id: string;
  rule: string;
  status: 'pass' | 'warning' | 'fail';
  detail: string;
  requiresHumanReview: boolean;
}

export interface AgentTraceStep {
  stepNumber: number;
  agentName: string;
  shortName: string;
  agentKind: 'Orchestrator' | 'Calculator' | 'RAG' | 'Optimizer' | 'Economics' | 'Climate' | 'LLM' | 'Guardrail';
  headlineMetric: string;
  role: string;
  status: 'completed' | 'warning' | 'error';
  durationMs: number;
  toolCalled: string;
  summary: string;
  details: Record<string, string | number | boolean | string[]>;
}

export interface GeminiAdvisory {
  executiveSummary: string;
  verdictHeadline: string;
  recommendedPathwayId: string;
  recommendedPathwayReason: string;
  tradeoffNote: string;
  consensusBullets: string[];
  actionSteps: Array<{
    phase: string;
    dayRange: string;
    action: string;
  }>;
  subsidyGuidance: string;
  riskWatchouts: string[];
  hindiSummary?: string;
  mentorExplanationNote: string;
  modelUsed: string;
  generatedAt: string;
}

export interface HumanDecision {
  status: 'approved' | 'revision_requested';
  selectedPathwayId: string;
  selectedPathwayName: string;
  reviewerName: string;
  notes: string;
  decidedAt: string;
}

export interface AnalysisResult {
  runId: string;
  timestamp: string;
  input: FarmInput;
  residueAssessment: ResidueAssessment;
  environmentalEquivalents: EnvironmentalEquivalents;
  ragMatches: RagRetrievalMatch[];
  pathways: PathwayEvaluation[];
  topPathwayId: string;
  validationChecks: ValidationCheck[];
  requiresHumanApproval: boolean;
  agentTrace: AgentTraceStep[];
  geminiAdvisory: GeminiAdvisory | null;
  geminiError: string | null;
  decision?: HumanDecision;
}

export interface TestScenario {
  id: string;
  name: string;
  description: string;
  input: FarmInput;
  expected: {
    shouldPassInputValidation: boolean;
    minDiversionPct?: number;
    expectedFitFlag?: PathwayEvaluation['fitStatus'];
    expectSanityWarning?: boolean;
    preferredMethodTypes?: PathwayEvaluation['methodType'][];
    expectMaxTurnaroundDays?: number;
  };
}

export interface TestScenarioResult {
  id: string;
  name: string;
  description: string;
  passed: boolean;
  durationMs: number;
  summary: string;
  assertions: Array<{
    label: string;
    expected: string;
    actual: string;
    passed: boolean;
  }>;
  residueTonnes: number;
  topPathway: string;
  topNetReturnInr: number;
  warningCount: number;
  failCount: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: RagRetrievalMatch[];
  error?: boolean;
}
