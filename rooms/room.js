/* ==========================================================================
   Dev Patel — Shared Discipline Room Navigation, Simulators & Architecture Modal
   ========================================================================== */
(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const embedded = params.get('embed') === '1' || window.parent !== window;
  const TARGET_ORIGIN = location.origin === 'null' ? '*' : location.origin;

  function applyTheme(mode) {
    if (mode === 'dark') document.documentElement.dataset.mode = 'dark';
    else delete document.documentElement.dataset.mode;
  }

  try {
    const t = params.get('theme') || localStorage.getItem('dev-mode');
    if (t !== 'light') applyTheme('dark');
  } catch (e) {}

  window.addEventListener('message', e => {
    if (location.origin !== 'null' && e.origin !== location.origin) return;
    if (e.source !== window.parent || !e.data) return;
    if (e.data.wall === 'mode') applyTheme(e.data.mode);
    else if (e.data.theme) applyTheme(e.data.theme);
  });

  if (embedded) {
    requestAnimationFrame(() => {
      try { window.parent.postMessage({ roomReady: true }, TARGET_ORIGIN); } catch (e) {}
    });
  }

  document.getElementById('backDoors')?.addEventListener('click', e => {
    if (embedded) {
      e.preventDefault();
      window.parent.postMessage({ wall: 'go' }, TARGET_ORIGIN);
    }
  });

  document.querySelectorAll('.rn__pill[data-door]').forEach(pill => {
    pill.addEventListener('click', e => {
      if (embedded) {
        e.preventDefault();
        window.parent.postMessage({ wall: 'go', switchDoor: Number(pill.dataset.door) }, TARGET_ORIGIN);
      }
    });
  });

  const cards = Array.from(document.querySelectorAll('.card'));
  if (embedded) {
    // If running inside portal iframe, immediately show cards without IntersectionObserver delay
    cards.forEach(c => c.classList.add('on'));
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); }
      });
    }, { threshold: 0.02, rootMargin: '80px 0px' });
    cards.forEach(c => io.observe(c));
  } else {
    cards.forEach(c => c.classList.add('on'));
  }

  /* ---------- One-Click Architecture Diagram & Live Metrics Modal ---------- */
  const ARCH_SPECS = {
    powerbi: {
      eyebrow: 'DOOR 01 · STAR SCHEMA PIPELINE',
      title: 'Power BI Semantic Model & DAX Engine',
      steps: [
        ['01 / Ingestion', '10,420+ Sales Rows (CSV / ERP)'],
        ['02 / Power Query', 'Typed Schemas & Null Guards'],
        ['03 / Star Schema', 'FactSales + Date / Product / Region'],
        ['04 / DAX Engine', 'YoY Growth %, Margin & Retention']
      ],
      metrics: [
        ['10,420+', 'Orders Modeled'],
        ['₹48.6L', 'Tracked Revenue'],
        ['31.4%', 'Average Margin'],
        ['4 Zones', 'Star-Schema Slices']
      ]
    },
    sql: {
      eyebrow: 'DOOR 02 · RELATIONAL & 500K PIPELINE',
      title: 'Normalized MySQL Schema & 5-Dataset Audit',
      steps: [
        ['01 / Raw Datasets', '500,000+ Records (5 Public Sets)'],
        ['02 / Pandas Audit', 'Headers, Medians & IQR Bounds'],
        ['03 / InnoDB 3NF', 'Normalized Tables + Foreign Keys'],
        ['04 / SQL Queries', 'JOINs, CTEs, CASE & Window Rank']
      ],
      metrics: [
        ['500,000+', 'Rows Standardized'],
        ['5 Notebooks', 'Prodigy-InfoTech Repo'],
        ['InnoDB 3NF', 'Normalized MySQL'],
        ['Outstanding', 'Prodigy Evaluation']
      ]
    },
    ml: {
      eyebrow: 'DOOR 03 · SUPERVISED ML PIPELINE',
      title: '22-Class Crop Classifier & Feature Signals',
      steps: [
        ['01 / Soil Inputs', 'N, P, K, Temp, Humidity, pH, Rain'],
        ['02 / Preprocess', 'MinMaxScaler (Train Fold Only)'],
        ['03 / Benchmarks', 'Gaussian NB, KNN, LogReg'],
        ['04 / Serving', 'Streamlit 22-Class Pickle UI']
      ],
      metrics: [
        ['2,200 Rows', 'Balanced Agronomy Data'],
        ['22 Crops', 'Multi-Class Target'],
        ['Gaussian NB', 'Selected Pickle Model'],
        ['80/20 Split', 'Fold-Isolated Scaler']
      ]
    },
    rag: {
      eyebrow: 'DOOR 04 · GENAI & AGENT GRAPH',
      title: 'Multi-PDF Vector RAG & LangGraph Orchestrator',
      steps: [
        ['01 / Document Split', 'Recursive Chunker (1000 / 150)'],
        ['02 / Embeddings', 'Google Gemini Embeddings'],
        ['03 / Retrieval', 'InMemoryVectorStore Search'],
        ['04 / Tool Agents', 'LangGraph + Groq + Serper Search']
      ],
      metrics: [
        ['Multi-PDF', 'PyPDFLoader Index'],
        ['Serper API', 'Live Search Tool'],
        ['Groq LLM', 'Fast Agent Reasoning'],
        ['AI Coach', 'LangGraph + Study Buddy']
      ]
    }
  };

  let archModal = null;
  function closeArchModal() {
    if (!archModal || archModal.hidden) return;
    archModal.classList.remove('on');
    setTimeout(() => { archModal.hidden = true; }, 180);
  }
  function openArchModal(key) {
    const spec = ARCH_SPECS[key];
    if (!spec) return;
    if (!archModal) {
      archModal = document.createElement('div');
      archModal.className = 'arch-modal';
      archModal.hidden = true;
      archModal.setAttribute('role', 'dialog');
      archModal.setAttribute('aria-modal', 'true');
      archModal.id = 'archModal';
      const panel = document.createElement('div');
      panel.className = 'arch-modal__panel';
      panel.addEventListener('click', e => e.stopPropagation());
      const head = document.createElement('div');
      head.className = 'arch-modal__head';
      const hText = document.createElement('div');
      const eye = document.createElement('p'); eye.className = 'arch-modal__eye'; eye.id = 'archEye';
      const ttl = document.createElement('h2'); ttl.className = 'arch-modal__title'; ttl.id = 'archTitle';
      hText.append(eye, ttl);
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'arch-modal__x'; x.id = 'archClose'; x.textContent = '×';
      x.setAttribute('aria-label', 'Close architecture diagram');
      x.addEventListener('click', closeArchModal);
      head.append(hText, x);
      const flow = document.createElement('div'); flow.className = 'arch-flow'; flow.id = 'archFlow';
      const mets = document.createElement('div'); mets.className = 'arch-metrics'; mets.id = 'archMetrics';
      panel.append(head, flow, mets);
      archModal.appendChild(panel);
      archModal.addEventListener('click', closeArchModal);
      document.body.appendChild(archModal);
    }
    document.getElementById('archEye').textContent = spec.eyebrow;
    document.getElementById('archTitle').textContent = spec.title;
    const flowEl = document.getElementById('archFlow');
    flowEl.replaceChildren(...spec.steps.map(([k, v]) => {
      const card = document.createElement('div'); card.className = 'arch-node';
      const sm = document.createElement('small'); sm.textContent = k;
      const st = document.createElement('strong'); st.textContent = v;
      card.append(sm, st);
      return card;
    }));
    const metEl = document.getElementById('archMetrics');
    metEl.replaceChildren(...spec.metrics.map(([val, lbl]) => {
      const m = document.createElement('div'); m.className = 'arch-metric';
      const b = document.createElement('b'); b.textContent = val;
      const sp = document.createElement('span'); sp.textContent = lbl;
      m.append(b, sp);
      return m;
    }));
    archModal.hidden = false;
    requestAnimationFrame(() => archModal.classList.add('on'));
    document.getElementById('archClose')?.focus();
  }
  document.querySelectorAll('[data-arch]').forEach(btn => {
    btn.addEventListener('click', () => openArchModal(btn.dataset.arch));
  });

  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (archModal && !archModal.hidden) { closeArchModal(); return; }
    if (embedded) window.parent.postMessage({ wall: 'go' }, TARGET_ORIGIN);
  });

  /* ---------- Room 1: Power BI Regional Slicer ---------- */
  const biWrap = document.getElementById('biFilter');
  if (biWrap) {
    const data = {
      ALL:   { rev: '₹48.6L', ord: '10,420', mgn: '31.4%' },
      WEST:  { rev: '₹19.2L', ord: '4,110',  mgn: '33.8%' },
      SOUTH: { rev: '₹16.8L', ord: '3,590',  mgn: '30.9%' },
      EAST:  { rev: '₹12.6L', ord: '2,720',  mgn: '28.5%' }
    };
    biWrap.addEventListener('click', e => {
      const b = e.target.closest('[data-reg]');
      if (!b) return;
      biWrap.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const d = data[b.dataset.reg] || data.ALL;
      document.getElementById('biRev').textContent = d.rev;
      document.getElementById('biOrd').textContent = d.ord;
      document.getElementById('biMgn').textContent = d.mgn;
    });
  }

  /* ---------- Room 2: SQL Query Bench ---------- */
  const sqlTabs = document.getElementById('sqlTabs');
  if (sqlTabs) {
    const queries = {
      ltv: {
        sql: `SELECT customer_id,\n  CASE\n    WHEN SUM(total_amount) > 250000 THEN 'Gold'\n    WHEN SUM(total_amount) BETWEEN 20000 AND 50000 THEN 'Silver'\n    ELSE 'Bronze'\n  END AS loyalty_status\nFROM Orders GROUP BY customer_id;`,
        head: ['customer_id', 'loyalty_status'],
        rows: [['C-104 (Sample)', 'Gold'], ['C-109 (Sample)', 'Silver'], ['C-112 (Sample)', 'Bronze']]
      },
      cat: {
        sql: `SELECT MONTH(order_date) AS yr_mo,\n  SUM(total_amount) AS monthly_rev,\n  SUM(SUM(total_amount)) OVER (ORDER BY MONTH(order_date)) AS cum_rev\nFROM Orders GROUP BY MONTH(order_date);`,
        head: ['yr_mo', 'monthly_rev', 'cum_rev'],
        rows: [['05', '₹1,42,000', '₹1,42,000'], ['06', '₹1,88,500', '₹3,30,500'], ['07', '₹2,10,200', '₹5,40,700']]
      },
      ret: {
        sql: `SELECT o.customer_id, SUM(o.total_amount) AS spend,\n  RANK() OVER (ORDER BY SUM(o.total_amount) DESC) AS rk,\n  SUM(CASE WHEN s.shipping_id IS NULL THEN 1 ELSE 0 END) AS unshipped\nFROM Orders o LEFT JOIN Shipping s USING (order_id)\nGROUP BY o.customer_id;`,
        head: ['customer_id', 'spend', 'rk', 'unshipped'],
        rows: [['C-104 (Sample)', '₹2,84,000', '#1', '0'], ['C-101 (Sample)', '₹1,96,400', '#2', '1'], ['C-109 (Sample)', '₹44,200', '#3', '0']]
      }
    };
    const out = document.getElementById('sqlOut');
    const code = document.getElementById('sqlCode');
    const tierWrap = document.getElementById('sqlTierFilter');
    let activeSqlKey = 'ltv';
    let activeTier = 'ALL';
    const makeRow = (tag, cells) => {
      const tr = document.createElement('tr');
      cells.forEach(c => { const cell = document.createElement(tag); cell.textContent = c; tr.appendChild(cell); });
      return tr;
    };
    const renderSql = key => {
      activeSqlKey = key;
      const q = queries[key] || queries.ltv;
      const showTier = key === 'ltv' && activeTier !== 'ALL';
      if (tierWrap) tierWrap.hidden = key !== 'ltv';
      if (code) {
        code.textContent = showTier
          ? q.sql.replace(/;$/, `\nHAVING loyalty_status = '${activeTier}';`)
          : q.sql;
      }
      if (out) {
        const rows = showTier ? q.rows.filter(r => r[1] === activeTier) : q.rows;
        const thead = document.createElement('thead'); thead.appendChild(makeRow('th', q.head));
        const tbody = document.createElement('tbody'); rows.forEach(r => tbody.appendChild(makeRow('td', r)));
        out.replaceChildren(thead, tbody);
      }
    };
    renderSql('ltv');
    sqlTabs.addEventListener('click', e => {
      const b = e.target.closest('[data-q]');
      if (!b) return;
      sqlTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      renderSql(b.dataset.q);
    });
    tierWrap?.addEventListener('click', e => {
      const b = e.target.closest('[data-tier]');
      if (!b) return;
      activeTier = b.dataset.tier;
      tierWrap.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      renderSql(activeSqlKey);
    });
  }

  /* ---------- Room 3: Crop Recommendation ML Inference Simulator ---------- */
  if (document.getElementById('sN')) {
    const crops = [
      { name: 'Rice',        n: 80,  p: 48, ph: 6.4, rain: 220 },
      { name: 'Cotton',      n: 115, p: 46, ph: 6.9, rain: 80  },
      { name: 'Maize',       n: 78,  p: 48, ph: 6.2, rain: 85  },
      { name: 'Chickpea',    n: 40,  p: 68, ph: 7.3, rain: 75  },
      { name: 'Coffee',      n: 100, p: 28, ph: 6.8, rain: 165 },
      { name: 'Pomegranate', n: 18,  p: 18, ph: 6.5, rain: 105 },
      { name: 'Apple',       n: 20,  p: 130,ph: 5.9, rain: 112 }
    ];
    const presets = {
      paddy:   { n: 90,  p: 42, ph: 6.5, rain: 200 },
      cotton:  { n: 115, p: 46, ph: 6.9, rain: 80  },
      orchard: { n: 22,  p: 126,ph: 5.9, rain: 112 }
    };
    const barsEl = document.getElementById('mlBars');
    const predict = () => {
      const N = Number(document.getElementById('sN').value);
      const P = Number(document.getElementById('sP').value);
      const ph = Number(document.getElementById('sPh').value);
      const rain = Number(document.getElementById('sRain').value);
      document.getElementById('vN').textContent = N;
      document.getElementById('vP').textContent = P;
      document.getElementById('vPh').textContent = ph.toFixed(1);
      document.getElementById('vRain').textContent = rain;
      const scored = crops.map(c => {
        const d = Math.hypot((N - c.n) / 40, (P - c.p) / 40, (ph - c.ph) * 1.4, (rain - c.rain) / 80);
        return { name: c.name, d, w: Math.exp(-d * 1.6) };
      }).sort((a, b) => a.d - b.d);
      const totalW = scored.reduce((s, x) => s + x.w, 0) || 1;
      const top = scored[0];
      const conf = Math.max(76, Math.min(99.2, 98.8 - top.d * 7.5));
      document.getElementById('cropPred').textContent = top.name;
      document.getElementById('cropConf').textContent = conf.toFixed(1) + '%';
      if (barsEl) {
        barsEl.replaceChildren(...scored.slice(0, 3).map(item => {
          const pct = Math.max(4, Math.min(99, Math.round((item.w / totalW) * 100)));
          const row = document.createElement('div'); row.className = 'ml-bar';
          const lbl = document.createElement('span'); lbl.textContent = item.name;
          const trk = document.createElement('span'); trk.className = 'ml-bar__track';
          const fil = document.createElement('i'); fil.className = 'ml-bar__fill'; fil.style.width = `${pct}%`;
          trk.appendChild(fil);
          const val = document.createElement('span'); val.textContent = `${pct}%`;
          row.append(lbl, trk, val);
          return row;
        }));
      }
    };
    ['sN', 'sP', 'sPh', 'sRain'].forEach(id => document.getElementById(id)?.addEventListener('input', () => {
      document.querySelectorAll('#mlPresets .w-tab').forEach(x => x.classList.remove('on'));
      predict();
    }));
    document.getElementById('mlPresets')?.addEventListener('click', e => {
      const b = e.target.closest('[data-preset]');
      const p = b && presets[b.dataset.preset];
      if (!p) return;
      document.getElementById('sN').value = p.n;
      document.getElementById('sP').value = p.p;
      document.getElementById('sPh').value = p.ph;
      document.getElementById('sRain').value = p.rain;
      document.querySelectorAll('#mlPresets .w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      predict();
    });
    predict();
  }

  /* ---------- Room 4: GenAI RAG Architecture Tabs ---------- */
  const ragTabs = document.getElementById('ragTabs');
  const ragOut = document.getElementById('ragOut');
  if (ragTabs && ragOut) {
    const views = {
      arch: `[PDF Upload] -> RecursiveTextSplitter(chunk=1000, overlap=150)\n             -> GeminiEmbeddings -> VectorStore.similarity_search(k=4)\n             -> Grounded Prompt -> Cited Stream Response`,
      query: `Query: "Compare Q3 operating cash flow in the uploaded annual report."\nMatched Chunks: doc_01#p14 (score 0.91), doc_01#p27 (score 0.88)\nAnswer: Grounded strictly to retrieved tables [p.14, p.27].`
    };
    let liveCache = '';
    ragTabs.addEventListener('click', async e => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      ragTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const key = b.dataset.r;
      if (key !== 'live') {
        ragOut.classList.remove('w-pre--wrap');
        ragOut.textContent = views[key] || views.arch;
        return;
      }
      ragOut.classList.add('w-pre--wrap');
      if (liveCache) { ragOut.textContent = liveCache; return; }
      ragOut.textContent = 'Querying live Groq edge endpoint (/api/chat/)...';
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 5000);
        const r = await fetch('/api/chat/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: 'In 2 crisp sentences, explain how Dev Patel built his Multi-PDF RAG and Travel Planner agents.', lens: 'aiml' }),
          signal: ctrl.signal
        });
        clearTimeout(tid);
        if (r.ok) {
          const d = await r.json();
          if (d?.live && d.answer) {
            liveCache = `[LIVE · ${d.model || 'edge'}]\n${d.answer}`;
            ragOut.textContent = liveCache;
            return;
          }
        }
      } catch (_) {}
      ragOut.textContent = 'Offline fallback: Multi-PDF RAG uses PyPDFLoader + Gemini embeddings + InMemoryVectorStore; Travel Planner combines LangGraph + Groq LPU + Serper Google Search.';
    });
  }

  /* ---------- Room 5: Interactive System CLI ---------- */
  const termForm = document.getElementById('termForm');
  const termOut = document.getElementById('termOut');
  const termInp = document.getElementById('termInput');
  if (termForm && termOut && termInp) {
    const cmds = {
      help: 'Commands: about · skills · projects · certs · contact · clear',
      about: 'Dev Patel · B.Tech CSE (Parul University) · Data Analyst & ML Engineer · Prodigy InfoTech Intern (Outstanding Remarks).',
      skills: 'Power BI, DAX, MySQL (3NF), Python, Pandas, NumPy, Scikit-learn, LangChain, LangGraph, Gemini, Groq.',
      projects: '1) power-bi-final (10K+ rows) · 2) ecommerce-sql-analysis (MySQL schema) · 3) Prodigy-InfoTech (500K+ rows, 5 notebooks) · 4) ML-Crop-Recommendation (22 classes) · 5) Gen_AI (Multi-PDF RAG) · 6) AI-Travel-Planner.',
      certs: 'TATA GenAI & Data Vis · Deloitte Data Analytics · Nasscom thingQbator Chatbot · TechWar 2026 · Labmentix LCAT (Dec 2026).',
      contact: 'Email: devpatel846211@gmail.com | Phone: +91 93289 77322 | github.com/Devpatel7777'
    };
    termForm.addEventListener('submit', e => {
      e.preventDefault();
      const raw = termInp.value.trim().toLowerCase();
      termInp.value = '';
      if (!raw) return;
      if (raw === 'clear') { termOut.replaceChildren(); return; }
      const echo = document.createElement('div');
      echo.textContent = `$ ${raw}`;
      const rep = document.createElement('div');
      rep.style.color = '#C4B0B0';
      rep.style.marginBottom = '6px';
      rep.textContent = cmds[raw] || `Unknown command '${raw}'. Try: help`;
      termOut.append(echo, rep);
      termOut.scrollTop = termOut.scrollHeight;
    });
  }
})();
