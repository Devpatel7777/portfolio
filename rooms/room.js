/* ==========================================================================
   Dev Patel — Shared Discipline Room Navigation, Simulators & Architecture Modal
   ========================================================================== */
(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const inIframe = window.parent !== window;
  const embedded = params.get('embed') === '1' || inIframe;
  const TARGET_ORIGIN = location.origin === 'null' ? '*' : location.origin;

  const themeBtn = document.getElementById('roomThemeBtn');
  function applyTheme(mode) {
    if (mode === 'dark') document.documentElement.dataset.mode = 'dark';
    else delete document.documentElement.dataset.mode;
    if (themeBtn) themeBtn.textContent = mode === 'dark' ? 'Light Mode' : 'Dark Mode';
  }

  let initMode = 'dark';
  if (params.get('theme') === 'light') initMode = 'light';
  else if (!params.get('theme')) {
    try { if (localStorage.getItem('dev-mode') === 'light') initMode = 'light'; } catch (e) {}
  }
  applyTheme(initMode);

  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('dev-mode', next); } catch (e) {}
    if (inIframe) {
      try { window.parent.postMessage({ wall: 'roomMode', mode: next }, TARGET_ORIGIN); } catch (e) {}
    }
  });

  window.addEventListener('message', e => {
    if (location.origin !== 'null' && e.origin !== location.origin) return;
    if (e.source !== window.parent || !e.data) return;
    if (e.data.wall === 'mode') applyTheme(e.data.mode);
    else if (e.data.theme) applyTheme(e.data.theme);
  });

  if (inIframe) {
    requestAnimationFrame(() => {
      try { window.parent.postMessage({ roomReady: true }, TARGET_ORIGIN); } catch (e) {}
    });
  }

  document.getElementById('backDoors')?.addEventListener('click', e => {
    if (inIframe) {
      e.preventDefault();
      window.parent.postMessage({ wall: 'close' }, TARGET_ORIGIN);
    }
  });

  document.querySelectorAll('[data-door]').forEach(pill => {
    pill.addEventListener('click', e => {
      if (inIframe) {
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
      eyebrow: 'ROOM 04 · CROP EXECUTIVE PBIX & SALES STAR SCHEMA',
      title: 'Crop Executive BI (4 Pages) & Sales DAX Engine',
      steps: [
        ['01 / Crop Ingestion', 'crop_executive.pbix · 2,200 Rows (22 Balanced Crops)'],
        ['02 / DAX Repair', 'AVERAGE() Measures Replacing Raw SUM() Distortions'],
        ['03 / Crop Finder', '7-Slider Suitability Explorer & Hover Crop Tooltip'],
        ['04 / Retail Sales', 'power_bi_final_project_.pbix · 844.02K Sales / 1K Orders']
      ],
      metrics: [
        ['4 + 4 Pages', 'Crop Exec + Sales PBIX'],
        ['6.47 pH', '103.5 mm Avg Rain'],
        ['844.02K', 'Sales Report Total'],
        ['20.27', 'Sales YoY Growth']
      ]
    },
    sql: {
      eyebrow: 'ROOM 03 · RELATIONAL & MULTI-DATASET EDA',
      title: 'Normalized 7-Table MySQL Schema & 5-Dataset Audit',
      steps: [
        ['01 / Raw Datasets', '500K-Row Accidents + 4 Datasets (~121K Rows)'],
        ['02 / Pandas Audit', 'Headers, Medians & IQR Bounds'],
        ['03 / InnoDB 3NF', '7 Normalized Tables + Foreign Keys'],
        ['04 / SQL Queries', 'JOINs, Subqueries, CASE & Window Rank']
      ],
      metrics: [
        ['500K + 4', 'US Accidents + 4 Sets'],
        ['5 Notebooks', 'Prodigy-InfoTech Repo'],
        ['7 Tables', 'InnoDB 3NF MySQL'],
        ['Outstanding', 'Prodigy Evaluation']
      ]
    },
    ml: {
      eyebrow: 'ROOM 01 · FRAUD MLOPS & SUPERVISED ML',
      title: 'Credit Card Fraud Detection API & Crop ML',
      steps: [
        ['01 / Plain Inputs', '6 Fields (Amount, Category, Hour, Dist, Pop, Gender)'],
        ['02 / 60/20/20 Split', 'ColumnTransformer Fit on Train Split Only'],
        ['03 / Model Selection', 'HistGB Val PR-AUC 0.9569 (Test 0.9581, Recall 89.5%)'],
        ['04 / Production Serve', 'FastAPI (/predict, /batch-score), 6 pytest, CI & Docker']
      ],
      metrics: [
        ['0.9581 PR-AUC', '0.9930 ROC-AUC (Test)'],
        ['179 / 200', 'Frauds Caught (18 FP)'],
        ['7.5 ms', 'Warm FastAPI Latency'],
        ['6 / 6 pytest', 'Green GitHub Actions CI']
      ]
    },
    rag: {
      eyebrow: 'ROOM 02 · GENAI & VECTOR RAG',
      title: 'Multi-PDF Vector RAG & Tool-Calling Agent',
      steps: [
        ['01 / Document Split', 'Recursive Chunker (1000 / 200)'],
        ['02 / Embeddings', 'Google Gemini Embeddings'],
        ['03 / Retrieval', 'InMemoryVectorStore Search (k=4)'],
        ['04 / Orchestration', 'LangGraph Memory (RAG) · Groq + Serper']
      ],
      metrics: [
        ['1000 / 200', 'Chunk / Overlap (Gen_AI)'],
        ['Serper API', 'Travel Agent Search'],
        ['Groq LLM', 'Fast Agent Reasoning'],
        ['AI Coach', 'LangGraph MemorySaver']
      ]
    }
  };

  let archModal = null, archLastFocus = null;
  function closeArchModal() {
    if (!archModal || archModal.hidden) return;
    archModal.classList.remove('on');
    setTimeout(() => {
      archModal.hidden = true;
      archLastFocus?.focus?.({ preventScroll: true });
    }, 180);
  }
  function openArchModal(key) {
    const spec = ARCH_SPECS[key];
    if (!spec) return;
    archLastFocus = document.activeElement;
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
    if (e.key === 'Tab' && archModal && !archModal.hidden) {
      const f = [...archModal.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')];
      if (f.length) {
        const first = f[0], last = f[f.length - 1];
        if (!archModal.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (e.key !== 'Escape') return;
    if (archModal && !archModal.hidden) { closeArchModal(); return; }
    if (inIframe) window.parent.postMessage({ wall: 'close' }, TARGET_ORIGIN);
  });

  /* ---------- Room 1: Interactive Cross-Filtered Power BI Workspace ---------- */
  const biWrap = document.getElementById('biFilter');
  if (biWrap) {
    const regBase = {
      ALL:   { rev: 48.6, ord: 10420, mgn: 31.4, yoy: '+18.4% YoY', q: [48, 64, 78, 96] },
      WEST:  { rev: 19.2, ord: 4110,  mgn: 33.8, yoy: '+22.1% YoY', q: [52, 70, 82, 98] },
      SOUTH: { rev: 16.8, ord: 3590,  mgn: 30.9, yoy: '+16.2% YoY', q: [44, 58, 74, 88] },
      EAST:  { rev: 12.6, ord: 2720,  mgn: 28.5, yoy: '+14.0% YoY', q: [38, 52, 66, 76] }
    };
    const catMult = {
      ALL:    { share: 1.0,  mgnOff: 0,    bars: [['Phones', 92], ['Chairs', 76], ['Storage', 64], ['Binders', 52]] },
      TECH:   { share: .44,  mgnOff: 2.8,  bars: [['Phones', 96], ['Machines', 78], ['Copiers', 68], ['Accessories', 58]] },
      FURN:   { share: .32,  mgnOff: -1.6, bars: [['Chairs', 94], ['Tables', 72], ['Bookcases', 56], ['Furnishings', 44]] },
      OFFICE: { share: .24,  mgnOff: 1.4,  bars: [['Storage', 90], ['Binders', 79], ['Paper', 62], ['Appliances', 48]] }
    };
    let curReg = 'ALL', curCat = 'ALL';
    const catWrap = document.getElementById('biCatFilter');
    const viewWrap = document.getElementById('biViewTabs');
    const trendSvg = document.getElementById('biTrendSvg');
    const catsEl = document.getElementById('biCats');

    const renderBi = () => {
      const r = regBase[curReg] || regBase.ALL;
      const c = catMult[curCat] || catMult.ALL;
      document.getElementById('biRev').textContent = `₹${(r.rev * c.share).toFixed(1)}L`;
      document.getElementById('biOrd').textContent = Math.round(r.ord * c.share).toLocaleString('en-IN');
      document.getElementById('biMgn').textContent = `${(r.mgn + c.mgnOff).toFixed(1)}%`;
      const yoyEl = document.getElementById('biYoy');
      if (yoyEl) yoyEl.textContent = r.yoy;

      if (trendSvg) {
        const NS = 'http://www.w3.org/2000/svg';
        const els = [];
        const pts = [];
        r.q.forEach((v, idx) => {
          const h = Math.round(v * (0.45 + 0.55 * c.share) * 0.66);
          const x = 22 + idx * 54, y = 74 - h;
          const rect = document.createElementNS(NS, 'rect');
          rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', '28'); rect.setAttribute('height', h);
          rect.setAttribute('rx', '4'); rect.setAttribute('fill', idx === 3 ? '#DFBA74' : 'rgba(232,228,224,.28)');
          const lbl = document.createElementNS(NS, 'text');
          lbl.setAttribute('x', x + 14); lbl.setAttribute('y', '85'); lbl.setAttribute('text-anchor', 'middle');
          lbl.setAttribute('fill', '#C4B0B0'); lbl.setAttribute('font-size', '8.5'); lbl.setAttribute('font-family', 'JetBrains Mono, monospace');
          lbl.textContent = `Q${idx + 1}`;
          els.push(rect, lbl);
          pts.push(`${x + 14},${Math.max(8, y - 4)}`);
        });
        const line = document.createElementNS(NS, 'polyline');
        line.setAttribute('points', pts.join(' ')); line.setAttribute('stroke', '#DFBA74'); line.setAttribute('stroke-width', '1.8');
        els.push(line);
        trendSvg.replaceChildren(...els);
      }

      if (catsEl) {
        catsEl.replaceChildren(...c.bars.map(([name, w]) => {
          const pct = Math.min(98, Math.max(24, Math.round(w * (0.85 + r.mgn / 220))));
          const row = document.createElement('div'); row.className = 'pbi-bar';
          const n = document.createElement('span'); n.textContent = name;
          const tr = document.createElement('span'); tr.className = 'pbi-bar__track';
          const fl = document.createElement('i'); fl.className = 'pbi-bar__fill'; fl.style.width = `${pct}%`;
          tr.appendChild(fl);
          const vl = document.createElement('span'); vl.textContent = `${pct}%`;
          row.append(n, tr, vl);
          return row;
        }));
      }
    };
    renderBi();

    biWrap.addEventListener('click', e => {
      const b = e.target.closest('[data-reg]');
      if (!b) return;
      curReg = b.dataset.reg;
      biWrap.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      renderBi();
    });
    catWrap?.addEventListener('click', e => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      curCat = b.dataset.cat;
      catWrap.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      renderBi();
    });
    viewWrap?.addEventListener('click', e => {
      const b = e.target.closest('[data-bv]');
      if (!b) return;
      viewWrap.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const showDash = b.dataset.bv !== 'dax';
      const dashPane = document.getElementById('biDashPane');
      const daxEl = document.getElementById('biDax');
      if (dashPane) dashPane.hidden = !showDash;
      if (daxEl) daxEl.hidden = showDash;
    });
  }

  /* ---------- Room 1 Card 02: 4 Real Power BI Screenshots Switcher ---------- */
  const pbiShotTabs = document.getElementById('pbiShotTabs');
  const pbiShotImg = document.getElementById('pbiShotImg');
  if (pbiShotTabs && pbiShotImg) {
    const shots = {
      main:     { src: '../assets/pbi-main.webp',     path: 'powerbi://power_bi_final_project_.pbix · Main Page',         cap: 'Main Executive Page — 4 real report screenshots exported from Dev\'s power-bi-final .pbix file.', alt: 'Power BI Main Page dashboard screenshot' },
      region:   { src: '../assets/pbi-region.webp',   path: 'powerbi://power_bi_final_project_.pbix · Region Sales',      cap: 'Region Sales View — geographic revenue comparison and regional contribution breakdown.', alt: 'Power BI Region Sales dashboard screenshot' },
      sales:    { src: '../assets/pbi-sales.webp',    path: 'powerbi://power_bi_final_project_.pbix · Sales Report',      cap: 'Sales Report View — product category performance, profitability, and trend variance.', alt: 'Power BI Sales Report screenshot' },
      customer: { src: '../assets/pbi-customer.webp', path: 'powerbi://power_bi_final_project_.pbix · Customer Analysis', cap: 'Customer Analysis View — order frequency, top accounts, and segment retention.', alt: 'Power BI Customer Analysis screenshot' }
    };
    pbiShotTabs.addEventListener('click', e => {
      const b = e.target.closest('[data-shot]');
      if (!b) return;
      const s = shots[b.dataset.shot];
      if (!s) return;
      pbiShotTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      pbiShotImg.src = s.src;
      pbiShotImg.alt = s.alt;
      const pEl = document.getElementById('pbiShotPath'), cEl = document.getElementById('pbiShotCap');
      if (pEl) pEl.textContent = s.path;
      if (cEl) cEl.textContent = s.cap;
    });
  }

  /* ---------- Room 1 Card 03: Agronomic Crop Soil & Climate BI (2,200 Real Rows) ---------- */
  const cropBiomeTabs = document.getElementById('cropBiomeTabs');
  const cropScatterSvg = document.getElementById('cropScatterSvg');
  if (cropBiomeTabs && cropScatterSvg) {
    const CROPS = [
      { id: 'rice', b: 'MONSOON', n: 100, N: 79.9, P: 47.6, K: 39.9, temp: 23.7, hum: 82.3, ph: 6.43, rain: 236.2 },
      { id: 'coconut', b: 'MONSOON', n: 100, N: 22.0, P: 16.9, K: 30.6, temp: 27.4, hum: 94.8, ph: 5.98, rain: 175.7 },
      { id: 'jute', b: 'MONSOON', n: 100, N: 78.4, P: 46.9, K: 40.0, temp: 25.0, hum: 79.6, ph: 6.73, rain: 174.8 },
      { id: 'coffee', b: 'MONSOON', n: 100, N: 101.2, P: 28.7, K: 29.9, temp: 25.5, hum: 58.9, ph: 6.79, rain: 158.1 },
      { id: 'pigeonpeas', b: 'PULSE', n: 100, N: 20.7, P: 67.7, K: 20.3, temp: 27.7, hum: 48.1, ph: 5.79, rain: 149.5 },
      { id: 'papaya', b: 'ORCHARD', n: 100, N: 49.9, P: 59.0, K: 50.0, temp: 33.7, hum: 92.4, ph: 6.74, rain: 142.6 },
      { id: 'apple', b: 'ORCHARD', n: 100, N: 20.8, P: 134.2, K: 199.9, temp: 22.6, hum: 92.3, ph: 5.93, rain: 112.7 },
      { id: 'orange', b: 'ORCHARD', n: 100, N: 19.6, P: 16.6, K: 10.0, temp: 22.8, hum: 92.2, ph: 7.02, rain: 110.5 },
      { id: 'pomegranate', b: 'ORCHARD', n: 100, N: 18.9, P: 18.8, K: 40.2, temp: 21.8, hum: 90.1, ph: 6.43, rain: 107.5 },
      { id: 'kidneybeans', b: 'PULSE', n: 100, N: 20.8, P: 67.5, K: 20.1, temp: 20.1, hum: 21.6, ph: 5.75, rain: 105.9 },
      { id: 'banana', b: 'ORCHARD', n: 100, N: 100.2, P: 82.0, K: 50.0, temp: 27.4, hum: 80.4, ph: 5.98, rain: 104.6 },
      { id: 'mango', b: 'ORCHARD', n: 100, N: 20.1, P: 27.2, K: 29.9, temp: 31.2, hum: 50.2, ph: 5.77, rain: 94.7 },
      { id: 'maize', b: 'MELON', n: 100, N: 77.8, P: 48.4, K: 19.8, temp: 22.4, hum: 65.1, ph: 6.25, rain: 84.8 },
      { id: 'cotton', b: 'MELON', n: 100, N: 117.8, P: 46.2, K: 19.6, temp: 24.0, hum: 79.8, ph: 6.91, rain: 80.4 },
      { id: 'chickpea', b: 'PULSE', n: 100, N: 40.1, P: 67.8, K: 79.9, temp: 18.9, hum: 16.9, ph: 7.34, rain: 80.1 },
      { id: 'grapes', b: 'ORCHARD', n: 100, N: 23.2, P: 132.5, K: 200.1, temp: 23.8, hum: 81.9, ph: 6.03, rain: 69.6 },
      { id: 'blackgram', b: 'PULSE', n: 100, N: 40.0, P: 67.5, K: 19.2, temp: 30.0, hum: 65.1, ph: 7.13, rain: 67.9 },
      { id: 'mothbeans', b: 'PULSE', n: 100, N: 21.4, P: 48.0, K: 20.2, temp: 28.2, hum: 53.2, ph: 6.83, rain: 51.2 },
      { id: 'watermelon', b: 'MELON', n: 100, N: 99.4, P: 17.0, K: 50.2, temp: 25.6, hum: 85.2, ph: 6.5, rain: 50.8 },
      { id: 'mungbean', b: 'PULSE', n: 100, N: 21.0, P: 47.3, K: 19.9, temp: 28.5, hum: 85.5, ph: 6.72, rain: 48.4 },
      { id: 'lentil', b: 'PULSE', n: 100, N: 18.8, P: 68.4, K: 19.4, temp: 24.5, hum: 64.8, ph: 6.93, rain: 45.7 },
      { id: 'muskmelon', b: 'MELON', n: 100, N: 100.3, P: 17.7, K: 50.1, temp: 28.7, hum: 92.3, ph: 6.36, rain: 24.7 }
    ];
    const BIOME_COLOR = { MONSOON: '#38BDF8', ORCHARD: '#DFBA74', PULSE: '#A78BFA', MELON: '#52C484' };
    const rainInp = document.getElementById('cropRainMin'), rainVal = document.getElementById('cropRainVal');
    const phInp = document.getElementById('cropPhMax'), phVal = document.getElementById('cropPhVal');
    const macroEl = document.getElementById('cropMacroBars'), pickEl = document.getElementById('cropPickRow');
    const tblEl = document.getElementById('cropTable'), viewTabs = document.getElementById('cropViewTabs');
    let biome = 'ALL', rainMin = 20, phMax = 7.5, focusId = null;

    const avgOf = (list, key) => list.length ? list.reduce((s, c) => s + c[key], 0) / list.length : 0;

    const renderCropBi = () => {
      const list = CROPS.filter(c => (biome === 'ALL' || c.b === biome) && c.rain >= rainMin && c.ph <= phMax);
      if (focusId && !list.some(c => c.id === focusId)) focusId = null;
      const focusCrop = list.find(c => c.id === focusId) || null;
      const activeSet = focusCrop ? [focusCrop] : list;

      document.getElementById('ckSamples').textContent = activeSet.length ? activeSet.reduce((s, c) => s + c.n, 0).toLocaleString('en-IN') : '0';
      const sampLbl = document.getElementById('ckSamplesLbl');
      if (sampLbl) sampLbl.textContent = focusCrop ? focusCrop.id.toUpperCase() : `${list.length} Crops`;
      document.getElementById('ckPh').textContent = activeSet.length ? avgOf(activeSet, 'ph').toFixed(2) : '—';
      document.getElementById('ckTemp').textContent = activeSet.length ? `${avgOf(activeSet, 'temp').toFixed(1)}°C` : '—';
      document.getElementById('ckRain').textContent = activeSet.length ? `${avgOf(activeSet, 'rain').toFixed(1)} mm` : '—';
      document.getElementById('cropScatterLbl').textContent = `${list.length} CROPS`;
      document.getElementById('cropProfileLbl').textContent = focusCrop ? `${focusCrop.id.toUpperCase()} PROFILE` : 'AVG SOIL & NPK PROFILE';
      document.getElementById('cropProfileTag').textContent = focusCrop ? `n=${focusCrop.n} · CLICKED` : (list.length === 22 ? 'ALL 22 MEAN' : `${list.length}-CROP MEAN`);

      // Scatter SVG (X: Rain 15..250mm, Y: Temp 17..35°C)
      const NS = 'http://www.w3.org/2000/svg';
      const svgNodes = [];
      [20, 26, 32].forEach(t => {
        const y = 122 - ((t - 17) / 18) * 106;
        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', '26'); ln.setAttribute('x2', '252'); ln.setAttribute('y1', y); ln.setAttribute('y2', y);
        ln.setAttribute('stroke', 'rgba(232,228,224,.10)'); ln.setAttribute('stroke-dasharray', '2 3');
        const tx = document.createElementNS(NS, 'text');
        tx.setAttribute('x', '2'); tx.setAttribute('y', y + 3); tx.setAttribute('fill', 'rgba(196,176,176,.7)');
        tx.setAttribute('font-size', '7.5'); tx.setAttribute('font-family', 'JetBrains Mono, monospace'); tx.textContent = `${t}°`;
        svgNodes.push(ln, tx);
      });
      [[50, 50], [150, 150], [230, 230]].forEach(([rv]) => {
        const x = 28 + ((rv - 15) / 235) * 222;
        const tx = document.createElementNS(NS, 'text');
        tx.setAttribute('x', x); tx.setAttribute('y', '138'); tx.setAttribute('text-anchor', 'middle');
        tx.setAttribute('fill', 'rgba(196,176,176,.7)'); tx.setAttribute('font-size', '7.5');
        tx.setAttribute('font-family', 'JetBrains Mono, monospace'); tx.textContent = `${rv}mm`;
        svgNodes.push(tx);
      });

      list.forEach(c => {
        const cx = 28 + ((c.rain - 15) / 235) * 222;
        const cy = 122 - ((c.temp - 17) / 18) * 106;
        const isHit = c.id === focusId;
        const col = BIOME_COLOR[c.b] || '#52C484';
        if (isHit) {
          const halo = document.createElementNS(NS, 'circle');
          halo.setAttribute('cx', cx); halo.setAttribute('cy', cy); halo.setAttribute('r', '10.5');
          halo.setAttribute('fill', 'none'); halo.setAttribute('stroke', col); halo.setAttribute('stroke-width', '1.5');
          svgNodes.push(halo);
        }
        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('cx', cx); dot.setAttribute('cy', cy);
        dot.setAttribute('r', isHit ? '6.2' : '4.5');
        dot.setAttribute('fill', col);
        dot.setAttribute('opacity', focusId && !isHit ? '0.32' : '0.9');
        dot.setAttribute('class', 'crop-dot');
        dot.setAttribute('tabindex', '0');
        dot.setAttribute('aria-label', `${c.id}: ${c.temp}°C, ${c.rain}mm rain, pH ${c.ph}`);
        const pickDot = () => { focusId = focusId === c.id ? null : c.id; renderCropBi(); };
        dot.addEventListener('click', pickDot);
        dot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickDot(); } });
        svgNodes.push(dot);
        if (isHit || list.length <= 5) {
          const cap = document.createElementNS(NS, 'text');
          cap.setAttribute('x', Math.min(242, cx + 8)); cap.setAttribute('y', Math.max(12, cy + 3));
          cap.setAttribute('fill', '#E8E4E0'); cap.setAttribute('font-size', '8');
          cap.setAttribute('font-family', 'JetBrains Mono, monospace'); cap.textContent = c.id;
          svgNodes.push(cap);
        }
      });
      cropScatterSvg.replaceChildren(...svgNodes);

      // Right bar profile (exact macro averages scaled nicely across dataset range)
      if (macroEl) {
        const metrics = activeSet.length ? [
          ['Nit. (N)', avgOf(activeSet, 'N'), 140, ''],
          ['Phos. (P)', avgOf(activeSet, 'P'), 145, 'pbi-bar__fill--emerald'],
          ['Potas. (K)', avgOf(activeSet, 'K'), 205, 'pbi-bar__fill--teal'],
          ['Humidity', avgOf(activeSet, 'hum'), 100, 'pbi-bar__fill--emerald'],
          ['Soil pH', avgOf(activeSet, 'ph'), 9, '']
        ] : [];
        macroEl.replaceChildren(...metrics.map(([lbl, val, cap, cls]) => {
          const pct = Math.min(98, Math.max(6, Math.round((val / cap) * 100)));
          const row = document.createElement('div'); row.className = 'pbi-bar';
          const n = document.createElement('span'); n.textContent = lbl;
          const tr = document.createElement('span'); tr.className = 'pbi-bar__track';
          const fl = document.createElement('i'); fl.className = 'pbi-bar__fill' + (cls ? ' ' + cls : '');
          fl.style.width = `${pct}%`;
          tr.appendChild(fl);
          const v = document.createElement('span'); v.textContent = val.toFixed(lbl.includes('pH') ? 2 : 1);
          row.append(n, tr, v);
          return row;
        }));
      }

      // Interactive crop pills
      if (pickEl) {
        pickEl.replaceChildren(...list.map(c => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'crop-pick' + (c.id === focusId ? ' on' : '');
          btn.textContent = c.id;
          btn.addEventListener('click', () => { focusId = focusId === c.id ? null : c.id; renderCropBi(); });
          return btn;
        }));
      }

      // Clean AVERAGE()-based summary table (never broken SUM totals!)
      if (tblEl) {
        const thead = document.createElement('thead');
        const htr = document.createElement('tr');
        ['Crop', 'Avg Temp', 'Avg pH', 'Avg Rain', 'Avg N / P / K'].forEach(col => {
          const th = document.createElement('th'); th.textContent = col; htr.appendChild(th);
        });
        thead.appendChild(htr);
        const tbody = document.createElement('tbody');
        list.forEach(c => {
          const tr = document.createElement('tr');
          [c.id, `${c.temp}°C`, c.ph.toFixed(2), `${c.rain} mm`, `${Math.round(c.N)} / ${Math.round(c.P)} / ${Math.round(c.K)}`].forEach((txt, idx) => {
            const td = document.createElement('td');
            if (idx === 0) td.style.textTransform = 'capitalize';
            td.textContent = txt;
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        if (list.length) {
          const foot = document.createElement('tr');
          [
            `Mean (${list.length})`,
            `${avgOf(list, 'temp').toFixed(1)}°C`,
            avgOf(list, 'ph').toFixed(2),
            `${avgOf(list, 'rain').toFixed(1)} mm`,
            `${Math.round(avgOf(list, 'N'))} / ${Math.round(avgOf(list, 'P'))} / ${Math.round(avgOf(list, 'K'))}`
          ].forEach(txt => {
            const td = document.createElement('td'); td.style.color = '#DFBA74'; td.style.fontWeight = '700'; td.textContent = txt; foot.appendChild(td);
          });
          tbody.appendChild(foot);
        }
        tblEl.replaceChildren(thead, tbody);
      }
    };

    renderCropBi();
    cropBiomeTabs.addEventListener('click', e => {
      const b = e.target.closest('[data-biome]');
      if (!b) return;
      biome = b.dataset.biome;
      focusId = null;
      cropBiomeTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      renderCropBi();
    });
    rainInp?.addEventListener('input', () => {
      rainMin = Number(rainInp.value);
      if (rainVal) rainVal.textContent = `${rainMin} mm`;
      renderCropBi();
    });
    phInp?.addEventListener('input', () => {
      phMax = Number(phInp.value);
      if (phVal) phVal.textContent = `${phMax.toFixed(1)} pH`;
      renderCropBi();
    });
    viewTabs?.addEventListener('click', e => {
      const b = e.target.closest('[data-cv]');
      if (!b) return;
      viewTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const mode = b.dataset.cv;
      document.getElementById('cropChartsPane').hidden = mode !== 'charts';
      document.getElementById('cropTblPane').hidden = mode !== 'table';
      document.getElementById('cropDax').hidden = mode !== 'dax';
      const pbixEl = document.getElementById('cropPbixPane');
      if (pbixEl) pbixEl.hidden = mode !== 'pbix';
    });
    const cropPbixTabs = document.getElementById('cropPbixTabs');
    const cropPbixImg = document.getElementById('cropPbixImg');
    if (cropPbixTabs && cropPbixImg) {
      const pbixMeta = {
        overview: { src: '../assets/crop-pbix-overview.webp', cap: 'Page 1/4 Overview Command Center — exported from crop_executive.pbix in Power BI Desktop.' },
        npk: { src: '../assets/crop-pbix-npk.webp', cap: 'Page 2/4 Soil Chemistry & NPK Nutrient Lab — N/P/K diet mix & Potassium Treemap from crop_executive.pbix.' },
        finder: { src: '../assets/crop-pbix-finder.webp', cap: 'Page 3/4 Interactive 7-Slider Crop Finder — N, P, K, pH, Temp, Rainfall & Humidity suitability explorer.' }
      };
      cropPbixTabs.addEventListener('click', e => {
        const b = e.target.closest('[data-cpbix]');
        if (!b) return;
        const d = pbixMeta[b.dataset.cpbix];
        if (!d) return;
        cropPbixTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
        b.classList.add('on');
        cropPbixImg.src = d.src;
        cropPbixImg.alt = `Power BI Desktop crop_executive.pbix ${b.dataset.cpbix} page`;
        const cap = document.getElementById('cropPbixCap');
        if (cap) cap.textContent = d.cap;
      });
    }
  }

  /* ---------- Room 2: SQL Query Bench & 5-Dataset Prodigy Explorer ---------- */
  const sqlTabs = document.getElementById('sqlTabs');
  if (sqlTabs) {
    const queries = {
      ltv: {
        sql: `SELECT customer_id,\n  CASE\n    WHEN SUM(total_amount) > 250000 THEN 'Gold'\n    WHEN SUM(total_amount) BETWEEN 20000 AND 250000 THEN 'Silver'\n    ELSE 'Bronze'\n  END AS loyalty_status\nFROM Orders GROUP BY customer_id;`,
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
    let activeSqlKey = 'ltv', activeTier = 'ALL';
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
      if (code) code.textContent = showTier ? q.sql.replace(/;$/, `\nHAVING loyalty_status = '${activeTier}';`) : q.sql;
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

  const edaTabs = document.getElementById('edaTabs');
  if (edaTabs) {
    const sets = {
      accidents: { rows: '500K Sample', fix: 'Geo & Time',      note: '# Task 05 · US Accidents EDA\ndf.dropna(subset=[\'City\', \'Weather_Condition\'])\n-> Standardized timestamps, severity & hotspot geo-bins' },
      bank:      { rows: '45,211',      fix: 'Decision Tree',   note: '# Task 03 · Bank Marketing Classification\nDecisionTreeClassifier(max_depth=5)\n-> Audited unknown-category bias & term-deposit subscription segments' },
      pop:       { rows: '234 Rows',    fix: 'IQR & Reshape',   note: '# Task 01 · World Population EDA (234 × 17)\ndf = pd.read_csv("world_population.csv")\n-> Cleaned nulls, continent growth & ranking distributions' },
      titanic:   { rows: '891 Audited', fix: 'Age Imputation',  note: '# Task 02 · Titanic Survival EDA\ndf[\'Age\'] = df.groupby(\'Pclass\')[\'Age\'].transform(median)\n-> Quantified survival lift across class, fare & embarkation port' },
      sent:      { rows: '74,682',      fix: 'Regex + Token',   note: '# Task 04 · Twitter Entity Sentiment EDA\ndf[\'clean_text\'] = df[\'text\'].str.replace(r\'http\\S+\', \'\')\n-> Normalized noisy tweets and mapped positive/neutral/negative shares' }
    };
    edaTabs.addEventListener('click', e => {
      const b = e.target.closest('[data-ds]');
      const d = b && sets[b.dataset.ds];
      if (!d) return;
      edaTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      document.getElementById('edaRows').textContent = d.rows;
      document.getElementById('edaFix').textContent = d.fix;
      document.getElementById('edaOut').textContent = d.note;
    });
  }

  /* ---------- Room 3: Flagship Fraud Detection Preview & Full 22-Class Crop ML ---------- */
  const fraudPresets = document.getElementById('fraudPresets');
  if (fraudPresets) {
    const scenarios = {
      normal: { decision: 'APPROVE', risk: '0.0%', summary: '$39.20 · entertainment · 14:00 · 21.7 km from home\nSignals: Routine amount, daytime hour, and distance pattern' },
      review: { decision: 'REVIEW',  risk: '70.0%', summary: '$110.89 · food_dining · 23:00 · 90.6 km from home\nSignals: Late-night hour (23:00), 91 km from home address' },
      attack: { decision: 'BLOCK',   risk: '92.2%', summary: '$746.76 · shopping_pos · 02:00 · 96.0 km from home\nSignals: High spend ($746.76), 02:00 AM, 96 km, shopping_pos' }
    };
    const modelNotes = {
      hgb: 'Val PR-AUC: 0.9569 (Selected) · Test PR-AUC: 0.9581 · ROC-AUC: 0.9930 · Recall: 89.5% (179/200 frauds, 18 FP)',
      rf:  'Val PR-AUC: 0.9534 · Test PR-AUC: 0.9620 · ROC-AUC: 0.9951 · Precision: 94.6% · Recall: 88.0% (176/200, 10 FP)',
      lr:  'Val PR-AUC: 0.6281 · Test PR-AUC: 0.6047 · ROC-AUC: 0.9238 · Cutoff: 0.71 · Recall: 74.5% (Linear Baseline)'
    };
    fraudPresets.addEventListener('click', e => {
      const b = e.target.closest('[data-fp]');
      const s = b && scenarios[b.dataset.fp];
      if (!s) return;
      fraudPresets.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const dec = document.getElementById('frDecision');
      const rsk = document.getElementById('frRisk');
      const sum = document.getElementById('frSummary');
      if (dec) dec.textContent = s.decision;
      if (rsk) rsk.textContent = s.risk;
      if (sum) sum.textContent = s.summary;
    });
    const fModels = document.getElementById('fraudModelTabs');
    fModels?.addEventListener('click', e => {
      const b = e.target.closest('[data-fm]');
      const txt = b && modelNotes[b.dataset.fm];
      if (!txt) return;
      fModels.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const out = document.getElementById('frModelOut');
      if (out) out.textContent = txt;
    });
  }

  if (document.getElementById('sN')) {
    const crops = [
      { name: 'Rice',        n: 80,  p: 48,  k: 40,  t: 23.7, h: 82, ph: 6.4, r: 236 },
      { name: 'Maize',       n: 78,  p: 48,  k: 20,  t: 22.4, h: 65, ph: 6.2, r: 85  },
      { name: 'Chickpea',    n: 40,  p: 68,  k: 80,  t: 18.9, h: 17, ph: 7.3, r: 80  },
      { name: 'Kidneybeans', n: 21,  p: 68,  k: 20,  t: 20.1, h: 22, ph: 5.7, r: 106 },
      { name: 'Pigeonpeas',  n: 21,  p: 68,  k: 20,  t: 27.7, h: 48, ph: 5.8, r: 149 },
      { name: 'Mothbeans',   n: 21,  p: 48,  k: 20,  t: 28.2, h: 53, ph: 6.8, r: 51  },
      { name: 'Mungbean',    n: 21,  p: 47,  k: 20,  t: 28.5, h: 85, ph: 6.7, r: 48  },
      { name: 'Blackgram',   n: 40,  p: 67,  k: 19,  t: 30.0, h: 65, ph: 7.1, r: 68  },
      { name: 'Lentil',      n: 19,  p: 68,  k: 19,  t: 24.5, h: 65, ph: 6.9, r: 46  },
      { name: 'Pomegranate', n: 19,  p: 19,  k: 40,  t: 21.8, h: 90, ph: 6.4, r: 108 },
      { name: 'Banana',      n: 100, p: 82,  k: 50,  t: 27.4, h: 80, ph: 6.0, r: 105 },
      { name: 'Mango',       n: 20,  p: 27,  k: 30,  t: 31.2, h: 50, ph: 5.8, r: 95  },
      { name: 'Grapes',      n: 23,  p: 132, k: 200, t: 23.8, h: 82, ph: 6.0, r: 70  },
      { name: 'Watermelon',  n: 99,  p: 17,  k: 50,  t: 25.6, h: 85, ph: 6.5, r: 51  },
      { name: 'Muskmelon',   n: 100, p: 18,  k: 50,  t: 28.7, h: 92, ph: 6.4, r: 24  },
      { name: 'Apple',       n: 21,  p: 134, k: 200, t: 22.6, h: 92, ph: 5.9, r: 113 },
      { name: 'Orange',      n: 20,  p: 17,  k: 10,  t: 22.8, h: 92, ph: 7.0, r: 110 },
      { name: 'Papaya',      n: 50,  p: 59,  k: 50,  t: 33.7, h: 92, ph: 6.7, r: 143 },
      { name: 'Coconut',     n: 22,  p: 17,  k: 31,  t: 27.4, h: 95, ph: 6.0, r: 176 },
      { name: 'Cotton',      n: 118, p: 46,  k: 20,  t: 24.0, h: 80, ph: 6.9, r: 80  },
      { name: 'Jute',        n: 78,  p: 47,  k: 40,  t: 25.0, h: 80, ph: 6.7, r: 175 },
      { name: 'Coffee',      n: 101, p: 29,  k: 30,  t: 25.5, h: 59, ph: 6.8, r: 158 }
    ];
    const presets = {
      paddy:   { n: 85,  p: 48,  k: 40,  t: 23.5, h: 82, ph: 6.4, r: 230 },
      cotton:  { n: 118, p: 46,  k: 20,  t: 24.0, h: 80, ph: 6.9, r: 80  },
      fruit:   { n: 20,  p: 27,  k: 30,  t: 31.0, h: 50, ph: 5.8, r: 95  },
      orchard: { n: 21,  p: 134, k: 200, t: 22.5, h: 92, ph: 5.9, r: 112 }
    };
    const ids = ['sN', 'sP', 'sK', 'sTemp', 'sHum', 'sPh', 'sRain'];
    const barsEl = document.getElementById('mlBars');
    const predict = () => {
      const N = Number(document.getElementById('sN').value);
      const P = Number(document.getElementById('sP').value);
      const K = Number(document.getElementById('sK').value);
      const T = Number(document.getElementById('sTemp').value);
      const H = Number(document.getElementById('sHum').value);
      const ph = Number(document.getElementById('sPh').value);
      const rain = Number(document.getElementById('sRain').value);
      document.getElementById('vN').textContent = N;
      document.getElementById('vP').textContent = P;
      document.getElementById('vK').textContent = K;
      document.getElementById('vTemp').textContent = T.toFixed(1);
      document.getElementById('vHum').textContent = H;
      document.getElementById('vPh').textContent = ph.toFixed(1);
      document.getElementById('vRain').textContent = rain;

      const scored = crops.map(c => {
        const d = Math.hypot((N - c.n) / 38, (P - c.p) / 36, (K - c.k) / 48, (T - c.t) / 6.5, (H - c.h) / 22, (ph - c.ph) / 1.1, (rain - c.r) / 62);
        return { name: c.name, d, w: Math.exp(-d * 1.9) };
      }).sort((a, b) => a.d - b.d);

      const totalW = scored.slice(0, 6).reduce((s, x) => s + x.w, 0) || 1;
      const top = scored[0];
      const conf = Math.max(74, Math.min(99.4, 99.1 - top.d * 6.5));
      document.getElementById('cropPred').textContent = top.name;
      document.getElementById('cropConf').textContent = conf.toFixed(1) + '%';
      if (barsEl) {
        barsEl.replaceChildren(...scored.slice(0, 4).map(item => {
          const pct = Math.max(3, Math.min(99, Math.round((item.w / totalW) * 100)));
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
    ids.forEach(id => document.getElementById(id)?.addEventListener('input', () => {
      document.querySelectorAll('#mlPresets .w-tab').forEach(x => x.classList.remove('on'));
      predict();
    }));
    document.getElementById('mlPresets')?.addEventListener('click', e => {
      const b = e.target.closest('[data-preset]');
      const p = b && presets[b.dataset.preset];
      if (!p) return;
      document.getElementById('sN').value = p.n;
      document.getElementById('sP').value = p.p;
      document.getElementById('sK').value = p.k;
      document.getElementById('sTemp').value = p.t;
      document.getElementById('sHum').value = p.h;
      document.getElementById('sPh').value = p.ph;
      document.getElementById('sRain').value = p.r;
      document.querySelectorAll('#mlPresets .w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      predict();
    });
    predict();

    const mlModelTabs = document.getElementById('mlModelTabs');
    const featWrap = document.getElementById('mlFeatBars');
    const models = {
      nb:  { acc: '99.5% Holdout', lat: '0.4 ms', note: 'Gaussian NB scored 99.5% on the 80/20 split (440 test rows) with MinMaxScaler fit strictly on train fold.', feat: [['Rainfall (mm)', 94], ['Humidity (%)', 86], ['Potassium (K)', 78], ['Nitrogen (N)', 68]] },
      knn: { acc: '97.0% Holdout', lat: '2.1 ms', note: 'KNN scored 97.0% on the 80/20 split; Euclidean distance on scaled NPK/humidity captures fruit clusters.', feat: [['Humidity (%)', 92], ['Potassium (K)', 85], ['Rainfall (mm)', 80], ['Phosphorus (P)', 71]] },
      lr:  { acc: '91.8% Holdout', lat: '0.9 ms', note: 'Multinomial Logistic Regression scored 91.8% on the 80/20 holdout split across all 22 crop classes.', feat: [['Nitrogen (N)', 88], ['Soil pH', 76], ['Rainfall (mm)', 72], ['Temp (°C)', 64]] }
    };
    const renderModel = k => {
      const m = models[k] || models.nb;
      const acc = document.getElementById('mlAcc'), lat = document.getElementById('mlLat'), note = document.getElementById('mlModelNote');
      if (acc) acc.textContent = m.acc;
      if (lat) lat.textContent = m.lat;
      if (note) note.textContent = m.note;
      if (featWrap) {
        featWrap.replaceChildren(...m.feat.map(([nm, w]) => {
          const row = document.createElement('div'); row.className = 'pbi-bar';
          const n = document.createElement('span'); n.textContent = nm;
          const tr = document.createElement('span'); tr.className = 'pbi-bar__track';
          const fl = document.createElement('i'); fl.className = 'pbi-bar__fill'; fl.style.width = `${w}%`;
          tr.appendChild(fl);
          const vl = document.createElement('span'); vl.textContent = `${w}%`;
          row.append(n, tr, vl);
          return row;
        }));
      }
    };
    renderModel('nb');
    mlModelTabs?.addEventListener('click', e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      mlModelTabs.querySelectorAll('.w-tab').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      renderModel(b.dataset.m);
    });
  }

  /* ---------- Room 4: Live GenAI RAG & AI Travel Planner Agent ---------- */
  function renderSafeMd(el, raw) {
    const frag = document.createDocumentFragment();
    const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
    lines.forEach((line, lIdx) => {
      if (lIdx > 0) frag.appendChild(document.createElement('br'));
      const clean = line.replace(/^\s*[-*]\s+/, '• ');
      const parts = clean.split(/(\*\*[^*]+?\*\*|`[^`]+?`)/g);
      parts.forEach(p => {
        if (p.startsWith('**') && p.endsWith('**') && p.length > 4) {
          const b = document.createElement('strong'); b.textContent = p.slice(2, -2); frag.appendChild(b);
        } else if (p.startsWith('`') && p.endsWith('`') && p.length > 2) {
          const c = document.createElement('code'); c.textContent = p.slice(1, -1); frag.appendChild(c);
        } else if (p) {
          frag.appendChild(document.createTextNode(p));
        }
      });
    });
    el.replaceChildren(frag);
  }

  async function queryLiveAi(question, lens = 'aiml', outerSignal = null) {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 5500);
    if (outerSignal) outerSignal.addEventListener('abort', () => ctrl.abort(), { once: true });
    try {
      const r = await fetch('/api/chat/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, lens }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (r.ok) {
        const d = await r.json();
        if (d?.live && d.answer) return `[LIVE · ${d.model || 'groq'}]\n${d.answer}`;
      }
    } catch (_) {
      clearTimeout(tid);
    }
    return null;
  }

  const ragTabs = document.getElementById('ragTabs');
  const ragOut = document.getElementById('ragOut');
  const ragForm = document.getElementById('ragForm');
  const ragInp = document.getElementById('ragInput');
  if (ragTabs && ragOut) {
    const views = {
      arch: `[PDF Upload] -> RecursiveTextSplitter(chunk=1000, overlap=200)\n             -> GeminiEmbeddings -> VectorStore.similarity_search(k=4)\n             -> LangGraph MemorySaver -> Cited Stream Response`,
      query: `Query: "Compare Q3 operating cash flow in the uploaded annual report."\nMatched Chunks: doc_01#p14 (score 0.91), doc_01#p27 (score 0.88)\nAnswer: Grounded strictly to retrieved tables [p.14, p.27].`
    };
    let liveCache = '', ragReqId = 0, ragCtrl = null;
    const askRag = async customQ => {
      const reqId = ++ragReqId;
      ragCtrl?.abort();
      ragCtrl = new AbortController();
      ragOut.classList.add('w-pre--wrap');
      const q = customQ || 'In 2 crisp sentences, explain how Dev Patel built his Multi-PDF RAG and LangGraph Study Buddy.';
      if (!customQ && liveCache) { renderSafeMd(ragOut, liveCache); return; }
      ragOut.textContent = 'Querying live Groq edge endpoint (/api/chat/)...';
      const ans = await queryLiveAi(q, 'aiml', ragCtrl.signal);
      if (reqId !== ragReqId || !ragTabs.querySelector('[data-r="live"]')?.classList.contains('on')) return;
      const finalOut = ans || 'Grounded summary: Multi-PDF RAG uses PyPDFLoader + RecursiveTextSplitter (1000/200) + Gemini embeddings + InMemoryVectorStore (k=4) with LangGraph orchestration.';
      if (!customQ && ans) liveCache = finalOut;
      renderSafeMd(ragOut, finalOut);
    };
    ragTabs.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      ragReqId++;
      ragCtrl?.abort();
      ragTabs.querySelectorAll('.w-tab').forEach(x => {
        const on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', String(on));
      });
      if (b.dataset.r === 'live') askRag('');
      else { ragOut.classList.remove('w-pre--wrap'); ragOut.textContent = views[b.dataset.r] || views.arch; }
    });
    ragForm?.addEventListener('submit', e => {
      e.preventDefault();
      const q = String(ragInp?.value || '').trim();
      if (!q) return;
      ragTabs.querySelectorAll('.w-tab').forEach(x => {
        const on = x.dataset.r === 'live';
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', String(on));
      });
      askRag(q);
    });
  }

  const tpForm = document.getElementById('tpForm');
  const tpOut = document.getElementById('tpOut');
  if (tpForm && tpOut) {
    let tpReqId = 0, tpCtrl = null;
    tpForm.addEventListener('submit', async e => {
      e.preventDefault();
      const reqId = ++tpReqId;
      tpCtrl?.abort();
      tpCtrl = new AbortController();
      const city = document.getElementById('tpCity')?.value || 'Udaipur';
      const days = document.getElementById('tpDays')?.value || '3';
      tpOut.textContent = `Running ChatGroq + google_search(${city}) Serper agent...`;
      const ans = await queryLiveAi(`Acting as Dev Patel's Groq + Serper Travel Planner agent design demo, write a crisp 3-bullet sample ${days}-day itinerary summary for ${city}, India and mention Dev's AI-Travel-Planner repo.`, 'aiml', tpCtrl.signal);
      if (reqId !== tpReqId) return;
      renderSafeMd(tpOut, ans || `[${city} · ${days}-Day Sample Agent Trace]\n• Day 1: Heritage core walk & evening lake/market route (grounded via Serper query)\n• Day 2: Regional food & local museum circuit timed for low crowd\n• Day 3: Sunrise viewpoint & return transit checklist (github.com/Devpatel7777/AI-Travel-Planner)`);
    });
  }
  document.querySelectorAll('.w-tabs').forEach(group => {
    const syncPressed = () => group.querySelectorAll('.w-tab').forEach(t => t.setAttribute('aria-pressed', String(t.classList.contains('on'))));
    syncPressed();
    group.addEventListener('click', () => requestAnimationFrame(syncPressed));
  });
})();
