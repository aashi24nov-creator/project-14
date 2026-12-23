# CropCycle AI
### RAG Knowledge Base:
1. [Central Sector CRM Guidelines – Ministry of Agriculture](https://agrimachinery.nic.in)
2. [Punjab Crop Residue Management Policy – Dept. of Agriculture Punjab](https://punjab.gov.in)

**Domain:** Agriculture and Sustainability · **Capstone problem statement 14:** Crop Residue Circular Economy

## Problem and industry challenge
Farmers often have a short gap between harvest and the next sowing. Burning residue is quick, but it causes air pollution and damages soil.

## Target users
Small and marginal farmers, extension officers, FPOs and Custom Hiring Centres.

## Objective and solution
Turn farm details (crop, area, state, budget, days, machinery) into a ranked, explained residue plan that a farmer approves or sends back.

## Architecture
A custom TypeScript agent workflow with a fixed order. Most agents are deterministic functions; Gemini writes the advice.

```mermaid
flowchart LR
  U[Farmer] --> S[1 Supervisor] --> R[2 Residue] --> K[3 RAG retrieval] --> P[4 Pathways]
  P --> C[5 Cost and subsidy] --> E[6 Climate] --> G[7 Gemini advisory] --> V[8 Validation] --> H[Farmer approval]
```

| Agent | Responsibility |
|---|---|
| Supervisor | Checks inputs and starts the workflow |
| Residue Assessment | Estimates residue, emissions and nutrient loss |
| RAG Retrieval | TF-IDF and metadata search of the knowledge base |
| Alternative Utilisation | Ranks suitable options; options within budget and time come first |
| Cost and Subsidy | Net cost, subsidy, return |
| Environmental Impact | Avoided CO₂e and PM2.5 |
| Gemini Advisory | English and Hindi explanation (`gemini-helium`) |
| Validation and Oversight | Range, budget, window and diversion checks, plus farmer sign-off |

## Tools and knowledge sources
Calculation functions for residue, cost, subsidy and climate impact; a retrieval search over 7 documents stored in `src/shared/knowledgeBase.ts`.

## Technology
React, TypeScript, Tailwind CSS, Express, Vite, `@google/genai`. History and chat are kept in the browser's local storage.

## Setup
```bash
npm install
cp .env.example .env   # add GEMINI_API_KEY; never commit .env
npm run dev
```
Production: `npm run build && npm start` (needs a recent Node.js 22 or later).

## Testing
Six built-in scenarios plus manual tests: see [tests/test_cases.md](tests/test_cases.md).

## Screenshots
![Recommendation](assets/recommendation.png)
![Agent pipeline](assets/agent-pipeline.png)
![Validation](assets/validation.png)
![Tests](assets/tests.png)

## Known limitations
- Costs, prices, subsidies and climate figures are estimates and must be checked locally.
- The knowledge base is small and has no source links yet.
- AI advice needs a Gemini API key and network access.

## Future improvements
More languages, live weather and price data, booking with Custom Hiring Centres, and field validation with experts.
