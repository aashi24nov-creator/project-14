# CropCycle AI — Python + Streamlit Capstone Version

Complete Python implementation of **CropCycle AI** (Topic 14: AI-Based Crop Residue Circular Economy & Stubble Burning Reduction System) using **Streamlit**, **Pandas**, **Plotly**, pure-Python **TF-IDF RAG**, and the **Google GenAI SDK** (`google-genai`).

## Project Structure

```text
python_app/
├── app.py                  # Streamlit dashboard (8 agents, charts, chat, RAG, tests, history)
├── agents.py               # All 8 specialized agent classes + CropCyclePipeline
├── tools.py                # Deterministic residue, subsidy, ROI & climate calculators
├── rag.py                  # Pure-Python TF-IDF + metadata RAG retrieval engine
├── data.py                 # Crops, states, subsidies, pathways & 7 agricultural KB docs
├── tests/
│   └── test_scenarios.py   # 6 automated capstone verification scenarios
├── requirements.txt        # Python dependencies
├── .env.example            # API key template
└── .gitignore
```

## How to Run on Your Laptop

```bash
cd python_app
python -m venv venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file copied from `.env.example` and add your key:

```env
GEMINI_API_KEY=your_actual_api_key
```

Run the 6 automated tests:

```bash
python tests/test_scenarios.py
```

Launch the Streamlit web application:

```bash
streamlit run app.py
```

## Upload to GitHub

```bash
git init
git add .
git commit -m "CropCycle AI 8-agent Python Streamlit capstone"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```
