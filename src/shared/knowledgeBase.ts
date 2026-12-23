import type {
  CropProfile,
  CropType,
  IndianState,
  KnowledgeDocument,
  StateProfile,
} from './types.ts';

export const CROP_PROFILES: Record<CropType, CropProfile> = {
  wheat: {
    id: 'wheat',
    label: 'Wheat (Rabi)',
    season: 'April–May Harvest',
    avgGrainYieldTonnesPerAcre: 2.0,
    residueToGrainRatio: 1.45,
    typicalResidueTonnesPerAcre: 2.9,
    moisturePct: 12,
    burningCo2KgPerTonne: 1460,
    burningPm25KgPerTonne: 4.9,
    nitrogenLossKgPerTonne: 4.5,
    phosphorusLossKgPerTonne: 1.8,
    potassiumLossKgPerTonne: 10.5,
    carbonContentPct: 40,
    fodderSuitability: 'high',
    notes:
      'Wheat straw (bhusa) has high dry-matter digestibility and strong local dairy demand, making fodder recovery and baling especially profitable.',
  },
  paddy: {
    id: 'paddy',
    label: 'Paddy / Rice (Kharif)',
    season: 'October–November Harvest',
    avgGrainYieldTonnesPerAcre: 2.6,
    residueToGrainRatio: 1.35,
    typicalResidueTonnesPerAcre: 3.5,
    moisturePct: 24,
    burningCo2KgPerTonne: 1515,
    burningPm25KgPerTonne: 8.3,
    nitrogenLossKgPerTonne: 5.5,
    phosphorusLossKgPerTonne: 2.3,
    potassiumLossKgPerTonne: 18.0,
    carbonContentPct: 38,
    fodderSuitability: 'low',
    notes:
      'High silica content limits direct cattle feed value and short Rabi wheat sowing windows create urgency for in-situ mulching, PUSA decomposer, or rapid baling.',
  },
  sugarcane: {
    id: 'sugarcane',
    label: 'Sugarcane Trash',
    season: 'November–March Harvest',
    avgGrainYieldTonnesPerAcre: 32.0,
    residueToGrainRatio: 0.14,
    typicalResidueTonnesPerAcre: 4.5,
    moisturePct: 32,
    burningCo2KgPerTonne: 1380,
    burningPm25KgPerTonne: 4.5,
    nitrogenLossKgPerTonne: 4.2,
    phosphorusLossKgPerTonne: 1.6,
    potassiumLossKgPerTonne: 12.2,
    carbonContentPct: 42,
    fodderSuitability: 'medium',
    notes:
      'Trash mulching retains soil moisture and suppresses ratoon weeds while cogeneration plants and biochar units accept dried cane trash.',
  },
  maize: {
    id: 'maize',
    label: 'Maize Stover',
    season: 'September–October Harvest',
    avgGrainYieldTonnesPerAcre: 2.3,
    residueToGrainRatio: 1.3,
    typicalResidueTonnesPerAcre: 3.0,
    moisturePct: 22,
    burningCo2KgPerTonne: 1410,
    burningPm25KgPerTonne: 5.4,
    nitrogenLossKgPerTonne: 5.2,
    phosphorusLossKgPerTonne: 2.1,
    potassiumLossKgPerTonne: 14.0,
    carbonContentPct: 41,
    fodderSuitability: 'high',
    notes:
      'Maize stover is well suited for chopped silage, vermicomposting, and pelletized biomass fuel.',
  },
  cotton: {
    id: 'cotton',
    label: 'Cotton Stalks',
    season: 'December–February Harvest',
    avgGrainYieldTonnesPerAcre: 0.9,
    residueToGrainRatio: 2.4,
    typicalResidueTonnesPerAcre: 2.2,
    moisturePct: 18,
    burningCo2KgPerTonne: 1480,
    burningPm25KgPerTonne: 6.1,
    nitrogenLossKgPerTonne: 6.0,
    phosphorusLossKgPerTonne: 2.5,
    potassiumLossKgPerTonne: 11.4,
    carbonContentPct: 45,
    fodderSuitability: 'low',
    notes:
      'Woody cotton stalks are unsuitable for livestock feed but deliver superior calorific value for briquetting, pellets, and biochar pyrolysis.',
  },
};

export const STATE_PROFILES: Record<IndianState, StateProfile> = {
  Punjab: {
    name: 'Punjab',
    crmSubsidyPct: 50,
    perAcreIncentiveInr: 1000,
    biomassPricePerTonneInr: 2350,
    fpoDensity: 'High',
    burningPenaltyPerAcreInr: 2500,
    schemeName: 'Central CRM Scheme + Punjab CHC Rental Support',
  },
  Haryana: {
    name: 'Haryana',
    crmSubsidyPct: 50,
    perAcreIncentiveInr: 1000,
    biomassPricePerTonneInr: 2250,
    fpoDensity: 'High',
    burningPenaltyPerAcreInr: 2500,
    schemeName: 'Haryana Ex-Situ Incentive & CRM Subsidy',
  },
  'Uttar Pradesh': {
    name: 'Uttar Pradesh',
    crmSubsidyPct: 50,
    perAcreIncentiveInr: 600,
    biomassPricePerTonneInr: 2050,
    fpoDensity: 'Moderate',
    burningPenaltyPerAcreInr: 2500,
    schemeName: 'UP Krishi Vibhag SMAM & Bio-Energy Support',
  },
  'Madhya Pradesh': {
    name: 'Madhya Pradesh',
    crmSubsidyPct: 40,
    perAcreIncentiveInr: 500,
    biomassPricePerTonneInr: 1950,
    fpoDensity: 'Moderate',
    burningPenaltyPerAcreInr: 2000,
    schemeName: 'MP Farm Mechanization & Compost Mission',
  },
  Maharashtra: {
    name: 'Maharashtra',
    crmSubsidyPct: 40,
    perAcreIncentiveInr: 500,
    biomassPricePerTonneInr: 2150,
    fpoDensity: 'Moderate',
    burningPenaltyPerAcreInr: 2000,
    schemeName: 'Maharashtra Agro-Biomass & Soil Carbon Program',
  },
};

export interface PathwayTemplate {
  id: string;
  name: string;
  methodType: 'In-Situ' | 'Ex-Situ' | 'Value-Added';
  description: string;
  compatibleCrops: CropType[];
  baseCostPerAcreInr: number;
  ownedMachineryDiscountPct: number;
  revenuePerTonneInr: number;
  turnaroundDays: number;
  diversionEfficiency: number;
  co2ReductionFactor: number;
  npkRecoveryFactor: number;
  usesBiomassMarketPrice: boolean;
  eligibleForPerAcreIncentive: boolean;
  machineryRequirement: string;
  supportingDocIds: string[];
}

export const PATHWAY_TEMPLATES: PathwayTemplate[] = [
  {
    id: 'happy_seeder_mulch',
    name: 'Happy Seeder / Smart Seeder Mulching',
    methodType: 'In-Situ',
    description:
      'Direct sowing through retained chopped straw mulch without burning, preserving moisture and suppressing early weeds.',
    compatibleCrops: ['paddy', 'wheat', 'maize'],
    baseCostPerAcreInr: 1950,
    ownedMachineryDiscountPct: 38,
    revenuePerTonneInr: 350,
    turnaroundDays: 3,
    diversionEfficiency: 0.96,
    co2ReductionFactor: 0.94,
    npkRecoveryFactor: 0.72,
    usesBiomassMarketPrice: false,
    eligibleForPerAcreIncentive: true,
    machineryRequirement: 'Happy Seeder or Super Seeder with 50+ HP tractor',
    supportingDocIds: ['doc_happy_seeder', 'doc_crm_policy'],
  },
  {
    id: 'pusa_decomposer',
    name: 'PUSA Bio-Decomposer Spray',
    methodType: 'In-Situ',
    description:
      'Low-cost microbial capsule spray that breaks down moistened stubble into nutrient-rich humus directly in the field.',
    compatibleCrops: ['paddy', 'wheat', 'sugarcane', 'maize'],
    baseCostPerAcreInr: 680,
    ownedMachineryDiscountPct: 15,
    revenuePerTonneInr: 220,
    turnaroundDays: 18,
    diversionEfficiency: 0.92,
    co2ReductionFactor: 0.91,
    npkRecoveryFactor: 0.85,
    usesBiomassMarketPrice: false,
    eligibleForPerAcreIncentive: true,
    machineryRequirement: 'Standard knapsack or tractor boom sprayer',
    supportingDocIds: ['doc_pusa_decomposer', 'doc_crm_policy'],
  },
  {
    id: 'ex_situ_baling',
    name: 'Ex-Situ Baling & Biomass Plant Sale',
    methodType: 'Ex-Situ',
    description:
      'Contract raking and baling of dry straw for sale to biomass power plants, compressed biogas (CBG) units, or paper mills.',
    compatibleCrops: ['wheat', 'paddy', 'sugarcane', 'maize', 'cotton'],
    baseCostPerAcreInr: 2450,
    ownedMachineryDiscountPct: 42,
    revenuePerTonneInr: 0,
    turnaroundDays: 6,
    diversionEfficiency: 0.9,
    co2ReductionFactor: 0.84,
    npkRecoveryFactor: 0.12,
    usesBiomassMarketPrice: true,
    eligibleForPerAcreIncentive: true,
    machineryRequirement: 'Tractor rake & square/round baler via FPO or CHC',
    supportingDocIds: ['doc_biomass_baling', 'doc_crm_policy'],
  },
  {
    id: 'vermicompost_pit',
    name: 'On-Farm Composting & Vermicompost',
    methodType: 'Value-Added',
    description:
      'Co-composting chopped crop residue with cattle dung to produce high-value organic manure for internal use or sale.',
    compatibleCrops: ['wheat', 'paddy', 'sugarcane', 'maize'],
    baseCostPerAcreInr: 1350,
    ownedMachineryDiscountPct: 12,
    revenuePerTonneInr: 1450,
    turnaroundDays: 38,
    diversionEfficiency: 0.94,
    co2ReductionFactor: 0.89,
    npkRecoveryFactor: 0.9,
    usesBiomassMarketPrice: false,
    eligibleForPerAcreIncentive: false,
    machineryRequirement: 'Manual labor or chaff cutter plus shaded pit',
    supportingDocIds: ['doc_vermicompost'],
  },
  {
    id: 'fodder_silage',
    name: 'Dairy Fodder & Silage Recovery',
    methodType: 'Value-Added',
    description:
      'Harvesting dry straw (bhusa) or chopping green stover into nutritious cattle feed sold to local dairy cooperatives.',
    compatibleCrops: ['wheat', 'maize', 'sugarcane'],
    baseCostPerAcreInr: 1550,
    ownedMachineryDiscountPct: 30,
    revenuePerTonneInr: 2650,
    turnaroundDays: 5,
    diversionEfficiency: 0.88,
    co2ReductionFactor: 0.86,
    npkRecoveryFactor: 0.25,
    usesBiomassMarketPrice: false,
    eligibleForPerAcreIncentive: false,
    machineryRequirement: 'Straw reaper or chaff cutter & storage tarp',
    supportingDocIds: ['doc_fodder_silage'],
  },
  {
    id: 'biochar_pyrolysis',
    name: 'Biochar & Biomass Pelletization',
    methodType: 'Value-Added',
    description:
      'Slow pyrolysis conversion of dry or woody stalks into stable soil-amendment biochar and carbon-credit eligible feedstock.',
    compatibleCrops: ['cotton', 'sugarcane', 'maize', 'paddy', 'wheat'],
    baseCostPerAcreInr: 2850,
    ownedMachineryDiscountPct: 20,
    revenuePerTonneInr: 2400,
    turnaroundDays: 14,
    diversionEfficiency: 0.95,
    co2ReductionFactor: 0.97,
    npkRecoveryFactor: 0.48,
    usesBiomassMarketPrice: false,
    eligibleForPerAcreIncentive: true,
    machineryRequirement: 'Shredder and mobile kiln / cooperative pelletizer',
    supportingDocIds: ['doc_biochar'],
  },
];

export const KNOWLEDGE_BASE: KnowledgeDocument[] = [
  {
    id: 'doc_happy_seeder',
    title: 'Happy Seeder & Super Seeder In-Situ Mulching Protocol',
    category: 'Machinery',
    crops: ['paddy', 'wheat', 'maize'],
    states: ['Punjab', 'Haryana', 'Uttar Pradesh'],
    source: 'ICAR-PAU Crop Residue Management Bulletin',
    year: 2025,
    summary:
      'Direct drilling through chopped paddy straw saves 1–3 days before sowing, conserves soil moisture, and cuts herbicide needs.',
    content:
      'A tractor-mounted Happy Seeder or Super Seeder cuts and lifts standing stubble while depositing wheat seed and fertilizer in a single pass. For best emergence, attach a Super SMS (Straw Management System) to the combine harvester so residue is spread evenly. Soil moisture at sowing should remain near field capacity. Farmers report savings of ₹1,200–₹2,000 per acre in irrigation and weed control during the first crop cycle, while keeping 94–96% of carbon out of the atmosphere compared to open burning.',
    costHintInrPerAcre: '₹1,600–₹2,300 rental (before subsidy)',
    turnaroundDays: 3,
  },
  {
    id: 'doc_pusa_decomposer',
    title: 'PUSA Bio-Decomposer Field Application Guidelines',
    category: 'Decomposer',
    crops: ['paddy', 'wheat', 'sugarcane', 'maize'],
    states: ['Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh'],
    source: 'IARI PUSA Extension Advisory',
    year: 2025,
    summary:
      'Microbial liquid spray accelerates natural decomposition of paddy and wheat stubble in 15–22 days under adequate moisture.',
    content:
      'The PUSA Decomposer formulation contains beneficial fungal cultures that digest cellulose and lignin in crop straw. Prepare the solution using jaggery and chickpea flour (or use ready-to-mix commercial pouches), spray uniformly over moist stubble immediately after harvest, and lightly incorporate with a rotavator if sowing window permits. Costs are under ₹700/acre including labor. Note: When the sowing window is shorter than 15 days, combine PUSA spray with partial mulching rather than waiting for full breakdown.',
    costHintInrPerAcre: '₹450–₹800 per acre',
    turnaroundDays: 18,
  },
  {
    id: 'doc_biomass_baling',
    title: 'Ex-Situ Straw Baling & CBG/Biomass Supply Chains',
    category: 'Biomass',
    crops: ['wheat', 'paddy', 'sugarcane', 'maize', 'cotton'],
    states: ['Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh', 'Maharashtra'],
    source: 'MNRE National Bioenergy Programme Manual',
    year: 2025,
    summary:
      'Round and square balers convert loose stubble into transportable fuel bales for power plants, ethanol units, and CBG digesters.',
    content:
      'Ex-situ collection removes straw completely from fields where rapid clean-seedbed preparation is needed (such as potato, vegetable, or timely wheat sowing). Moisture should fall below 18% before baling to avoid spoilage during stacking. Typical farm-gate procurement rates range from ₹1,950 to ₹2,400 per tonne depending on distance to the nearest biomass plant or Compressed Biogas (CBG) digester. Custom Hiring Centres (CHCs) and Farmer Producer Organisations (FPOs) often aggregate small plots below 5 acres to reduce transport overhead.',
    costHintInrPerAcre: '₹2,100–₹2,800 baling & raking',
    turnaroundDays: 6,
  },
  {
    id: 'doc_vermicompost',
    title: 'On-Farm Vermicomposting & Soil Carbon Recovery',
    category: 'Composting',
    crops: ['wheat', 'paddy', 'sugarcane', 'maize'],
    states: ['Uttar Pradesh', 'Madhya Pradesh', 'Maharashtra', 'Punjab', 'Haryana'],
    source: 'NCOF Organic Farming Handbook',
    year: 2024,
    summary:
      'Mixing chopped straw with farmyard manure and earthworms recovers up to 90% of crop residue NPK nutrients.',
    content:
      'Chopped crop residue is layered in a 3:1 ratio with cattle dung inside shaded pits or windrows. Maintaining 50–60% moisture yields stable organic compost in 35–45 days. Vermicompost retains nitrogen, phosphorus, and potassium that open burning destroys (~₹1,500–₹2,200 worth of NPK per acre) and cuts chemical urea demand in subsequent seasons. Ideal for smallholder farmers with marginal cash budgets and flexible post-harvest turnaround time.',
    costHintInrPerAcre: '₹1,100–₹1,600 labor & pit prep',
    turnaroundDays: 38,
  },
  {
    id: 'doc_biochar',
    title: 'Biochar Pyrolysis & Woody Stalk Valorization',
    category: 'Biochar',
    crops: ['cotton', 'sugarcane', 'maize', 'paddy', 'wheat'],
    states: ['Maharashtra', 'Madhya Pradesh', 'Punjab', 'Haryana', 'Uttar Pradesh'],
    source: 'ICAR-CRIDA Biochar Field Guide',
    year: 2025,
    summary:
      'Controlled low-oxygen pyrolysis converts woody stalks and excess straw into long-term carbon-sequestering soil amendment.',
    content:
      'Cotton stalks and dried sugarcane trash are difficult to decompose quickly in soil and unsuitable as cattle feed. Slow pyrolysis in decentralized kilns converts 25–30% of dry biomass into porous biochar that enhances water-holding capacity, reduces nitrous oxide emissions, and locks carbon in soil for centuries. Biochar sells at ₹8,000–₹12,000/tonne in specialty horticulture markets, equating to ~₹2,200–₹2,600 gross value per tonne of raw feedstock processed.',
    costHintInrPerAcre: '₹2,500–₹3,200 shredding & kiln fee',
    turnaroundDays: 14,
  },
  {
    id: 'doc_fodder_silage',
    title: 'Straw Reaper Bhusa & Maize Stover Silage Economics',
    category: 'Fodder',
    crops: ['wheat', 'maize', 'sugarcane'],
    states: ['Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh', 'Maharashtra'],
    source: 'NDDB Rural Fodder Advisory',
    year: 2025,
    summary:
      'Wheat straw and maize stover provide reliable dairy income through chopped fodder recovery and sealed silage bags.',
    content:
      'Unlike high-silica paddy straw, wheat straw (bhusa) and maize stover are prized livestock roughage across northern and western India. Using a tractor-mounted straw reaper after combine harvesting recovers 75–88% of loose wheat straw within 4–6 days. Farm-gate sale prices typically range from ₹2,400 to ₹3,000 per tonne depending on seasonal fodder shortages. Farmers with livestock save directly on purchased hay expenses while completely avoiding burning penalties.',
    costHintInrPerAcre: '₹1,300–₹1,800 reaper rental',
    turnaroundDays: 5,
  },
  {
    id: 'doc_crm_policy',
    title: 'SMAM & Central CRM Subsidies, Incentives & Penalties',
    category: 'Policy',
    crops: ['paddy', 'wheat', 'sugarcane', 'maize', 'cotton'],
    states: ['Punjab', 'Haryana', 'Uttar Pradesh', 'Madhya Pradesh', 'Maharashtra'],
    source: 'Ministry of Agriculture & Farmers Welfare CRM Portal',
    year: 2025,
    summary:
      'Subsidies of 40–50% apply to individual CRM machines (up to 80% for CHCs/FPOs), alongside direct per-acre zero-burn incentives.',
    content:
      'Under the Central Sector Scheme on Promotion of Agricultural Mechanization for In-Situ Management of Crop Residue (CRM), individual farmers receive 40–50% subsidy on machines such as Happy Seeders, Super Seeders, Mulchers, and Straw Choppers, while Farmer Producer Organisations (FPOs) and Custom Hiring Centres qualify for up to 80% capital subsidy. In Punjab and Haryana, verified zero-burning paddy plots receive up to ₹1,000/acre incentive support, whereas satellite-detected stubble burning attracts environmental compensation fines starting at ₹2,500 per incident (up to ₹15,000 for large holdings).',
    costHintInrPerAcre: 'Up to ₹1,000/acre direct incentive',
    turnaroundDays: 0,
  },
];

export const SAMPLE_PRESETS: Array<{
  id: string;
  label: string;
  summary: string;
  input: {
    farmerName: string;
    crop: CropType;
    landAreaAcres: number;
    residueTonnes: number | null;
    state: IndianState;
    budgetInr: number;
    sowingWindowDays: number;
    machineryAccess: 'none' | 'rental' | 'owned';
    language: 'en' | 'hi';
    notes: string;
  };
}> = [
  {
    id: 'preset_punjab_wheat',
    label: 'Punjab Wheat (5 Acres)',
    summary: 'Classic mentor demo · ₹5,000 budget · 15-day window',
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
      notes: 'Nearest dairy cooperative is 4 km away; want clean turnaround before next crop.',
    },
  },
  {
    id: 'preset_haryana_paddy',
    label: 'Haryana Paddy (8 Acres)',
    summary: 'Urgent 7-day wheat sowing window · Rental CHC',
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
      notes: 'Need rapid wheat sowing within a week without violating burning restrictions.',
    },
  },
  {
    id: 'preset_up_marginal',
    label: 'UP Marginal Farm (2 Acres)',
    summary: 'Tight ₹1,800 budget · Low-cost soil recovery',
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
      notes: 'Small plot with no tractor ownership; prefers low cash outlay.',
    },
  },
  {
    id: 'preset_mh_cotton',
    label: 'Maharashtra Cotton (6 Acres)',
    summary: 'Woody stalks · Biochar & pelletization value',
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
      notes: 'Looking to monetize woody cotton stalks through local FPO buyer.',
    },
  },
];
