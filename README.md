# CropCycle AI — Crop Residue Circular Economy & Stubble Burning Reduction System
https://ai.studio/apps/7192c72d-af18-4462-a4c0-8687ca8cd756

Topic 14 Agentic AI Capstone Project built with React, TypeScript, Express, Tailwind CSS, and the Gemini Interactions API (`@google/genai`).

## Features & Capstone Alignment

- **6 Coordinated Agents**:
  1. **Supervisor Agent** — Validates farm intake and dispatches downstream agents.
  2. **Residue Assessment Agent** — Calculates crop residue tonnage (or farmer override), moisture-adjusted dry matter, CO₂e, PM2.5, and NPK nutrient losses from open burning.
  3. **Alternative Utilisation Agent** — Uses TF-IDF + metadata RAG retrieval over 7 agricultural extension documents to shortlist feasible circular-economy pathways.
  4. **Cost & Environmental Analysis Agent** — Models state-level subsidies (Punjab, Haryana, UP, MP, Maharashtra), net cost, revenue, net return, turnaround window, and emissions avoided.
  5. **Gemini Explanation Agent** — Calls `gemini-helium` server-side via `@google/genai` Interactions API to synthesize structured English action timelines, risk watchouts, and a Hindi summary.
  6. **Validation & Oversight Agent** — Executes 6 automated sanity, budget, sowing-window, zero-burn diversion, and human sign-off checks.
- **Advisor Chat**: Grounded multi-turn Q&A in English or Hindi using active farm analysis context and RAG citations.
- **Knowledge Base (RAG)**: Searchable corpus of ICAR, IARI PUSA, MNRE, NDDB, and SMAM/CRM guidelines with a live retrieval tester.
- **Verification Test Scenarios**: 6 automated test scenarios validating normal crops, urgent turnaround windows, low-budget smallholders, woody cotton stalks, extreme residue sanity warnings, and invalid input blocking.
- **Session History**: Persistent browser memory supporting run reload, side-by-side comparison, farmer approval sign-off records, and CSV export.
- **Architecture & Compliance Matrix**: Interactive SVG diagram and mapping to every capstone guideline.

## Environment Configuration

Copy `.env.example` to `.env` and set your Gemini API key:

```env
GEMINI_API_KEY="your_gemini_api_key"
```

Never commit `.env` to GitHub.

## Running Locally

```bash
npm install
npm run dev
```

For production builds:

```bash
npm run build
npm start
```
