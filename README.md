# CropCycle AI — Crop Residue Circular Economy & Stubble Burning Reduction System
https://ai.studio/apps/7192c72d-af18-4462-a4c0-8687ca8cd756

Topic 14 Agentic AI Capstone Project built with React, TypeScript, Express, Tailwind CSS, and the Gemini Interactions API (`@google/genai`).

## Features & Capstone Alignment

- **8 Coordinated Agents**:
 Supervisor Agent: checks farm details and starts the workflow.
Residue Assessment Agent: estimates residue, emissions and nutrient loss.
RAG Retrieval Agent: finds relevant information in the 7 documents.
Alternative Utilisation Agent: ranks the suitable options.
Cost and Subsidy Agent: calculates cost, subsidy and return.
Environmental Impact Agent: calculates avoided emissions and smoke.
Gemini Advisory Agent: explains the plan in English and Hindi.
Validation and Oversight Agent: runs safety checks and asks for farmer approval.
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
