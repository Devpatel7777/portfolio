# Dev Patel — AI/ML Engineer, Data Scientist & Data Analyst Portfolio

Live interactive architectural portfolio showcasing live **Systems Workbench** sandboxes, **10 Public Repositories**, **4 Discipline Rooms**, **Dev-AI Concierge**, and **3 Role-Targeted 1-Page ATS Resumes**.

**Live Site:** [dev-7-patel-portfolio.vercel.app](https://dev-7-patel-portfolio.vercel.app/)

---

## Architecture & Interactive Rooms

| Surface | Route | Highlights |
| :--- | :--- | :--- |
| **Main Workbench & Story** | `/` | Pull-cord Light/Dark switch, 6-stage interactive Workbench (`CV`, `ML`, `Agent`, `RAG`, `SQL`, `BI`), Projects filter grid, Resume Vault, `Ctrl+K` Dev-AI Concierge |
| **ML Models & Fraud MLOps** | `/machine-learning/` | Live 22-Class Crop ML simulator + Fraud MLOps benchmark console |
| **GenAI & Vector RAG** | `/genai-agents/` | Grounded RAG query runner & Travel Planner preview |
| **SQL & 5-Set EDA** | `/sql-analytics/` | Interactive 7-table MySQL query runner + Prodigy 5-dataset EDA browser |
| **Power BI & Crop BI** | `/power-bi/` | Interactive 22-crop executive simulator + 4 exported `.pbix` screenshots |

## Tech Stack

- **Frontend:** Semantic HTML5, Vanilla CSS3 (`style.css`, `rooms/room.css`), Vanilla JavaScript (`main.js`, `rooms/room.js`)
- **Backend / Serverless (Vercel):** `/api/chat.js` (Groq / Gemini grounded career concierge with local fallback) and `/api/contact.js` (optional Telegram / Resend lead dispatch)
- **Security Headers:** Strict CSP, HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff` (`vercel.json`)

## Featured Repositories

- [manufacturing-defect-vision](https://github.com/Devpatel7777/manufacturing-defect-vision) — PyTorch ResNet18, Grad-CAM & ONNX Runtime surface QA (`0.9912` Test PR-AUC, 5 pytest CI)
- [fraud-detection-mlops](https://github.com/Devpatel7777/fraud-detection-mlops) — Credit Card Fraud Detection FastAPI service (`0.9581` Test PR-AUC, 6 pytest CI, Docker)
- [insurance-claim-agent](https://github.com/Devpatel7777/insurance-claim-agent) — HealthGuard LangGraph HITL claim adjudicator + BM25/Chroma RRF (8 pytest CI)
- [Campus_knowledge_Ai](https://github.com/Devpatel7777/Campus_knowledge_Ai) — Multi-PDF ChromaDB + Groq RAG with distance-cutoff guardrails (9 pytest CI)
- [Prodigy-InfoTech](https://github.com/Devpatel7777/Prodigy-InfoTech) — Data Science Internship 5-dataset EDA (`500K` US Accidents sample + 4 Kaggle/UCI datasets)
- [ecommerce-sql-analysis](https://github.com/Devpatel7777/ecommerce-sql-analysis) — Normalized 7-table 3NF MySQL InnoDB analytics queries
- [crop-executive-powerbi](https://github.com/Devpatel7777/crop-executive-powerbi) — 4-page Precision Agronomy & Crop Intelligence BI (`crop_executive.pbix`, `AVERAGE()` DAX, 7-slider Crop Finder)
- [power-bi-final](https://github.com/Devpatel7777/power-bi-final) — Retail Sales Star Schema dashboard (`power_bi_final_project_.pbix`, 8 tables, `844.02K` sales, `20.27` YoY growth)
- [ML-Crop-Recommendation](https://github.com/Devpatel7777/ML-Crop-Recommendation) — 22-class Crop classifier (`99.55%` holdout / `99.45%` 5-fold CV)
- [AI-Travel-Planner](https://github.com/Devpatel7777/AI-Travel-Planner) — LangChain tool-calling agent + Groq + Serper Search

## Local Preview

```bash
python -m http.server 8000
```
Open `http://localhost:8000`.
