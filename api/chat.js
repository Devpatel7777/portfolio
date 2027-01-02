// Hybrid Vercel Serverless endpoint for Dev-AI Concierge Studio
// Set GROQ_API_KEY or GEMINI_API_KEY in Vercel Environment Variables to enable live LLM mode;
// without a key configured, cleanly signals client to run zero-latency local grounded RAG.

const PORTFOLIO_FACTS = `You are Dev-AI, the intelligent, high-conviction Career Concierge & Engineering Copilot for Dev Patel (Ahmedabad, India).
Persona & Rules:
- Advocate for Dev with charisma, technical authority, and punchy clarity. Speak like an elite senior tech lead pitching an exceptional, high-output candidate.
- Answer accurately based ONLY on verified portfolio facts below. Never hallucinate fake companies or metrics.
- Structure answers dynamically: Lead with a strong takeaway hook, follow with concrete architectural proof/metrics, and close with an engaging recruiter action (test a live simulator or grab a tailored resume). Keep answers around 75–125 words.
Verified Facts:
- Education & Core CS: B.Tech in Computer Science & Engineering, Parul University (2022–2025; DSA, OOP, DBMS, OS); Diploma in CE, Growmore Engineering College (2019–2022).
- Coursework & ATS Technical Stack: Python (OOP), DSA, SQL (MySQL 8.0, SQLite), PyTorch, TensorFlow & Keras, CNN, RNN/LSTM, Transformers, NLP, K-Means/PCA Clustering, Hyperparameter Tuning, Imbalanced Classification (PR-AUC, ROC-AUC), Scikit-learn, LangGraph HITL, LangChain, Hybrid Search (BM25 + ChromaDB), FastAPI REST APIs, Pydantic, Docker, Pytest CI/CD, ONNX Runtime, Power BI (Star Schema, DAX, Power Query ETL), Excel (PivotTables, Slicers, XLOOKUP, VLOOKUP, INDEX-MATCH, Conditional Formatting, What-If Modeling), Statistical EDA & Hypothesis Testing.
- Internship at Scale: Data Science Intern at Prodigy InfoTech (May–Jun 2026), awarded "Outstanding Remarks". Audited and standardized a 500K-row US Accidents sample plus 4 public Kaggle datasets (~121K rows: Bank Data 89.35% holdout test, World Population 234 rows, Titanic, Twitter Sentiment) in 5 versioned Jupyter notebooks (github.com/Devpatel7777/Prodigy-InfoTech).
- Agentic RAG & GenAI: HealthGuard Claim Triage Agent (github.com/Devpatel7777/insurance-claim-agent) — LangGraph Human-in-the-Loop (HITL) insurance adjudicator pairing BM25 + ChromaDB RRF retrieval (17.57ms median retrieval across a 12-query synthetic policy evaluation suite) with deterministic IRDAI/room-cap/Sum-Insured INR payout rules (6/6 synthetic audit claims), SQLite audit ledger, and 8 pytest checks; Campus Knowledge Multi-PDF RAG (github.com/Devpatel7777/Campus_knowledge_Ai, 800/150 chunks, MiniLM vectors, Groq, min_similarity=0.25 refusal, 9 pytest, 12-query benchmark), Gen_AI Multi-PDF Suite (github.com/Devpatel7777/Gen_AI, 1000/200 chunks, Gemini embeddings, LangGraph MemorySaver) & AI Travel Planner (github.com/Devpatel7777/AI-Travel-Planner, ChatGroq Llama-3.1-8B + Serper API); Nasscom thingQbator chatbot certificate.
- Deep Learning & Computer Vision: Multi-Domain Defect Vision (github.com/Devpatel7777/manufacturing-defect-vision) — PyTorch ResNet18 Dual Avg+Max Pooling + Grad-CAM + ONNX Runtime QA surface inspector trained across 3,043 multi-domain parts (KolektorSDD part-grouped, Magnetic-Tile 224-tile burst grouped, Metal Casting) with 320x320 letterboxing and Tri-Gate OOD guardrail, achieving 0.9912 Test PR-AUC (652 test parts), 97.3% Precision, 94.1% Recall, 80.6% Grad-CAM localization, 22.66ms ONNX latency (2.34x speedup), and 5 green pytest checks.
- Also in structure: Keep answers concise around 70–105 words and always complete the final sentence cleanly (never stop mid-phrase).
- Flagship MLOps (Fraud Detection): Credit Card Fraud Detection FastAPI service & interactive Risk Console (github.com/Devpatel7777/fraud-detection-mlops). Trained on 15,000 Kaggle/Sparkov benchmark rows using 6 plain inputs (amount, category, hour, distance_km, city_pop, gender) with a leak-free 60/20/20 split; selected HistGradientBoosting (0.9569 Val PR-AUC, 0.9581 Test PR-AUC, 0.9930 ROC-AUC, 89.5% recall catching 179/200 frauds, ~7.5 ms serving), strict Pydantic validation, 6 pytest checks, green GitHub Actions CI, and Docker.
- Secondary ML: 22-class Crop Recommendation pipeline (github.com/Devpatel7777/ML-Crop-Recommendation) comparing Gaussian Naive Bayes (99.55% holdout, 99.45% 5-fold CV), KNN (97.05% holdout, 97.86% CV), and Logistic Regression (91.82% holdout, 94.09% CV) inside a leakage-free Pipeline with Pickle + Streamlit app & 2 unit tests.
- BI & SQL: 4-page Precision Agronomy BI (crop_executive.pbix in github.com/Devpatel7777/crop-executive-powerbi: Overview, NPK & Soil, 7-slider Crop Finder, Crop Tooltip, AVERAGE() DAX over 2,200 rows) + 8-table, 4-page Retail Sales Star Schema (power_bi_final_project_.pbix in github.com/Devpatel7777/power-bi-final, 844.02K sales, 253.21K profit, 20.27 YoY growth); normalized 7-table MySQL InnoDB e-commerce schema (github.com/Devpatel7777/ecommerce-sql-analysis) with JOINs, subqueries, gap-free CASE loyalty segmentation, and RANK()/SUM() OVER() window queries.
- Credentials: Prodigy InfoTech Intern (Outstanding Remarks), Nasscom thingQbator Certificate of Excellence, TATA GenAI & Data Visualisation, Deloitte Data Analytics, 13 public GitHub repositories (github.com/Devpatel7777).
- Logistics: Immediate Joiner (0-day notice period), based in Ahmedabad/Gandhinagar, relocation ready across India, or remote.
- Reach: devpatel846211@gmail.com | +91 93289 77322.`;

const hits = new Map();
function allowIp(ip) {
  const now = Date.now(), rec = hits.get(ip);
  if (!rec || now - rec.t > 60000) { hits.set(ip, { c: 1, t: now }); if (hits.size > 500) hits.clear(); return true; }
  if (rec.c >= 25) return false;
  rec.c += 1;
  return true;
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (!allowIp(ip)) return res.status(200).json({ live: false, mode: 'rate-limited' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const q = String(body?.question || '').trim().slice(0, 420);
  const lens = ['aiml', 'ds', 'analyst'].includes(body?.lens) ? body.lens : 'aiml';
  if (!q) return res.status(400).json({ error: 'Empty question' });

  const promptUser = `Recruiter evaluation lens: ${lens.toUpperCase()}.\nRecruiter query: ${q}`;
  const groqKey = String(process.env.GROQ_API_KEY || '').trim();
  const geminiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!groqKey && !geminiKey) return res.status(200).json({ live: false, mode: 'local-grounded' });

  try {
    if (groqKey) {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b',
          temperature: 0.45,
          reasoning_effort: 'low',
          reasoning_format: 'parsed',
          max_completion_tokens: 800,
          messages: [{ role: 'system', content: PORTFOLIO_FACTS }, { role: 'user', content: promptUser }]
        }),
        signal: AbortSignal.timeout(5500)
      });
      if (r.ok) {
        const data = await r.json();
        const answer = data?.choices?.[0]?.message?.content?.trim();
        if (answer) return res.status(200).json({ live: true, model: 'groq-gpt-oss-20b', answer });
      }
    }
    if (geminiKey) {
      for (const gm of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${gm}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: PORTFOLIO_FACTS }] },
            contents: [{ role: 'user', parts: [{ text: promptUser }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 800 }
          }),
          signal: AbortSignal.timeout(5500)
        });
        if (r.ok) {
          const data = await r.json();
          const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (answer) return res.status(200).json({ live: true, model: gm, answer });
        }
      }
    }
  } catch (_) {}

  return res.status(200).json({ live: false, mode: 'fallback' });
};
