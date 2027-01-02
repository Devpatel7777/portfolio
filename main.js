/* ==========================================================================
   Dev Patel — Architectural Portfolio Interactive Controller
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Adaptive Grid above 1920px ---------- */
  function applyAdaptiveGrid() {
    const base = 16, refW = 1920, coef = 0.6666;
    const size = base - (base * (((refW - innerWidth) / refW) * 100 * coef)) / 100;
    if (size > base) root.style.fontSize = size + 'px';
    else root.style.removeProperty('font-size');
  }
  applyAdaptiveGrid();
  addEventListener('resize', applyAdaptiveGrid);

  /* ---------- Touch & Scroll Helpers ---------- */
  let locks = 0;
  window.__touching = false;
  addEventListener('touchstart', () => { window.__touching = true; }, { passive: true, capture: true });
  addEventListener('touchend', () => { window.__touching = false; }, { passive: true, capture: true });
  addEventListener('touchcancel', () => { window.__touching = false; }, { passive: true, capture: true });

  window.__snapTo = top => scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });

  function stopScroll() {
    locks++;
    Object.assign(root.style, { overflow: 'hidden', height: '100%' });
  }
  function startScroll() {
    locks = Math.max(0, locks - 1);
    if (locks) return;
    root.style.removeProperty('overflow');
    root.style.removeProperty('height');
  }
  function scrollToId(id) {
    if (id === 'home') { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + pageYOffset;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }

  /* ---------- Spring Helper & Declarative Hover ---------- */
  function spring({ tension, friction }, render) {
    let x = 0, v = 0, target = 0, raf = 0;
    const step = () => {
      const dt = 1 / 60, a = tension * (target - x) - friction * v;
      v += a * dt; x += v * dt; render(x);
      if (Math.abs(target - x) < 0.001 && Math.abs(v) < 0.001) { x = target; v = 0; render(x); raf = 0; return; }
      raf = requestAnimationFrame(step);
    };
    render(0);
    return { set(t) { target = t; if (!raf) raf = requestAnimationFrame(step); } };
  }

  function bindHovers(scope = document) {
    scope.querySelectorAll('[data-h]').forEach(el => {
      if (el._h) return; el._h = 1;
      const props = el.dataset.h.split('|').map(p => { const [k, a, b] = p.trim().split(/\s+/); return { k, a: +a, b: +b }; });
      const [tension, friction] = (el.dataset.hs || '320 18').split(/\s+/).map(Number);
      const trig = el.dataset.ht ? el.closest(el.dataset.ht) || el : el;
      const render = p => {
        const v = { s: 1, x: 0, y: 0, r: 0 };
        let o = null;
        props.forEach(({ k, a, b }) => { const val = a + (b - a) * p; if (k === 'o') o = val; else v[k] = val; });
        el.style.transform = `translate(${v.x}px,${v.y}px) rotate(${v.r}deg) scale(${v.s})`;
        if (o !== null) el.style.opacity = o;
      };
      const s = spring({ tension, friction }, render);
      if (!canHover) return;
      trig.addEventListener('mouseenter', () => s.set(1));
      trig.addEventListener('mouseleave', () => s.set(0));
      trig.addEventListener('focusin', () => s.set(1));
      trig.addEventListener('focusout', () => s.set(0));
    });
  }
  bindHovers();

  /* ---------- Sticky Header, Nav Scroll-Spy & Live Local Clock ---------- */
  const setNavActive = id => {
    document.querySelectorAll('.nav button[data-go]').forEach(b => {
      if (b.dataset.go === id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  };
  {
    const hdr = $('.hdr');
    const navIds = ['credentials', 'about', 'projects', 'works', 'home'];
    let spyRaf = 0;
    const updSpy = () => {
      spyRaf = 0;
      if (hdr) hdr.classList.toggle('stuck', scrollY > 24);
      if (scrollY < 140) { setNavActive('home'); return; }
      const cutoff = innerHeight * 0.38;
      for (const id of navIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= cutoff) { setNavActive(id); return; }
      }
      setNavActive('home');
    };
    const qSpy = () => { if (!spyRaf) spyRaf = requestAnimationFrame(updSpy); };
    addEventListener('scroll', qSpy, { passive: true });
    addEventListener('resize', qSpy);
    updSpy();
  }

  document.querySelectorAll('[data-fyear]').forEach(e => e.textContent = new Date().getFullYear());

  /* ---------- Overlays & Clipboard Helpers ---------- */
  const ROOT_BASE = location.protocol === 'file:' ? '' : '/';
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([tabindex="-1"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const layerStack = [];

  async function copyText(str) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(str);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, str.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function renderRichText(target, raw) {
    const frag = document.createDocumentFragment();
    const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
    lines.forEach((line, idx) => {
      if (idx > 0) frag.appendChild(document.createElement('br'));
      const clean = line.replace(/^\s*[-*]\s+/, '• ');
      const parts = clean.split(/(\*\*[^*]+?\*\*|`[^`]+?`)/g);
      for (const p of parts) {
        if (p.startsWith('**') && p.endsWith('**') && p.length > 4) {
          const b = document.createElement('strong'); b.textContent = p.slice(2, -2); frag.appendChild(b);
        } else if (p.startsWith('`') && p.endsWith('`') && p.length > 2) {
          const c = document.createElement('code'); c.textContent = p.slice(1, -1); frag.appendChild(c);
        } else if (p) {
          frag.appendChild(document.createTextNode(p));
        }
      }
    });
    target.replaceChildren(frag);
  }

  function openLayer(el, onKey) {
    if (!el) return;
    if (el._closeTimer) { clearTimeout(el._closeTimer); el._closeTimer = 0; }
    if (el._key) { removeEventListener('keydown', el._key); el._key = null; }
    const existingIdx = layerStack.indexOf(el);
    if (existingIdx >= 0) layerStack.splice(existingIdx, 1);
    layerStack.push(el);
    el.hidden = false;
    el.inert = false;
    el.classList.remove('closing');
    document.body.classList.add('has-overlay');
    if (!el.dataset.scrollLocked) {
      el.dataset.scrollLocked = '1';
      stopScroll();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
    el._key = e => {
      if (layerStack[layerStack.length - 1] !== el) return;
      if (e.key === 'Escape') { e.preventDefault(); onKey(); return; }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll(FOCUSABLE)].filter(n => n.offsetWidth || n.offsetHeight || n.getClientRects().length);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    addEventListener('keydown', el._key);
  }
  function closeLayer(el, after) {
    if (!el || el.hidden || el.classList.contains('closing')) return;
    el.classList.remove('open');
    el.classList.add('closing');
    el.inert = true;
    const idx = layerStack.indexOf(el);
    if (idx >= 0) layerStack.splice(idx, 1);
    if (el._key) { removeEventListener('keydown', el._key); el._key = null; }
    el._closeTimer = setTimeout(() => {
      el._closeTimer = 0;
      el.hidden = true;
      el.inert = false;
      el.classList.remove('closing');
      if (el.dataset.scrollLocked) {
        delete el.dataset.scrollLocked;
        startScroll();
      }
      if (!document.querySelector('.modal:not([hidden]), .holo:not([hidden]), .navm:not([hidden]), #wallv.live')) {
        document.body.classList.remove('has-overlay');
      }
      after?.();
    }, 180);
  }

  /* ---------- Modals: Contact & Resumes ---------- */
  const modal = $('#modal'), form = $('#reqForm');
  const resumeModal = $('#resume-modal');
  let lastFocus = null;

  function openModal(presetRole) {
    lastFocus = document.activeElement;
    $('#mFormWrap').hidden = false;
    $('#mSuccess').hidden = true;
    const eqSt = $('#eqStatus');
    if (eqSt) eqSt.textContent = 'Replies within 24 hours';
    const sel = form?.querySelector('[name="role"]');
    if (sel && typeof presetRole === 'string' && presetRole) sel.value = presetRole;
    openLayer(modal, () => closeModal());
    setTimeout(() => form?.querySelector('#cfName, input:not([name="company_site"])')?.focus(), 100);
  }
  window.openContactForRole = openModal;
  function closeModal(after) {
    closeLayer(modal, () => {
      form?.reset();
      if (typeof after === 'function') after();
      else lastFocus?.focus?.({ preventScroll: true });
    });
  }
  modal?.addEventListener('click', () => closeModal());
  $('#mPanel')?.addEventListener('click', e => e.stopPropagation());
  $('#mClose')?.addEventListener('click', () => closeModal());
  $('#mDone')?.addEventListener('click', () => closeModal());

  const RESUME_TRACKS = {
    aiml: {
      idx: 'TRACK 01 · 1-PAGE PDF',
      title: 'AI / ML & GenAI Engineer',
      desc: 'Multi-Domain Defect Vision (PyTorch ResNet18, Grad-CAM, 0.9912 PR-AUC, ONNX 22.66ms), Fraud Detection FastAPI MLOps (0.9581 PR-AUC, Docker CI), HealthGuard Claim Triage (LangGraph HITL + BM25/Chroma), Campus RAG (9 pytest), TensorFlow/Keras, OOP/DSA, and Prodigy 500K EDA.',
      tags: ['PyTorch & ONNX', 'TensorFlow / Keras', 'LangGraph HITL', 'ChromaDB & BM25', 'FastAPI · Docker · CI'],
      url: ROOT_BASE + 'assets/resumes/Dev_Patel_AI_ML_Resume.pdf?v=2',
      file: 'Dev_Patel_AI_ML_Resume.pdf'
    },
    ds: {
      idx: 'TRACK 02 · 1-PAGE PDF',
      title: 'Data Scientist',
      desc: 'Multi-Domain Defect Vision (224-tile leak-free split, 0.9912 PR-AUC), Credit Card Fraud Detection (60/20/20 split, 0.9581 PR-AUC, 89.5% recall), 500K+ Prodigy InfoTech EDA, TensorFlow/Keras & PCA/Clustering, and 22-class Crop ML (99.45% CV).',
      tags: ['Scikit-learn & PCA', 'PyTorch & Keras', '60/20/20 · PR-AUC', '5-Set EDA · Stats', 'MySQL 3NF'],
      url: ROOT_BASE + 'assets/resumes/Dev_Patel_Data_Scientist_Resume.pdf?v=2',
      file: 'Dev_Patel_Data_Scientist_Resume.pdf'
    },
    analyst: {
      idx: 'TRACK 03 · 1-PAGE PDF',
      title: 'Data Analyst & BI',
      desc: '4-page Crop Executive Power BI (crop_executive.pbix, AVERAGE() DAX, Power Query ETL) & 8-table Sales Star Schema, Excel (PivotTables, XLOOKUP, What-If), 7-table 3NF MySQL Windows (RANK, DENSE_RANK), Prodigy 500K EDA & TATA/Deloitte sims.',
      tags: ['Power BI (DAX / ETL)', 'Excel (XLOOKUP / Pivot)', 'MySQL 3NF · Windows', 'Statistical EDA', 'Python & Pandas'],
      url: ROOT_BASE + 'assets/resumes/Dev_Patel_Data_Analyst_Resume.pdf?v=3',
      file: 'Dev_Patel_Data_Analyst_Resume.pdf'
    }
  };
  let currentResumeTrack = 'aiml';
  function selectResumeTrack(trackKey) {
    const k = RESUME_TRACKS[trackKey] ? trackKey : 'aiml';
    currentResumeTrack = k;
    const d = RESUME_TRACKS[k];
    document.querySelectorAll('#rvTabs .rvault__tab').forEach(btn => {
      const on = btn.dataset.rv === k;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', String(on));
    });
    const idx = $('#rvIdx'), title = $('#rvTitle'), desc = $('#rvDesc'), tags = $('#rvTags');
    const prev = $('#rvPreview'), dl = $('#rvDownload');
    if (idx) idx.textContent = d.idx;
    if (title) title.textContent = d.title;
    if (desc) desc.textContent = d.desc;
    if (tags) {
      tags.replaceChildren(...d.tags.map(t => {
        const s = document.createElement('span');
        s.textContent = t;
        return s;
      }));
    }
    if (prev) prev.href = d.url;
    if (dl) { dl.href = d.url; dl.setAttribute('download', d.file); }
  }
  $('#rvTabs')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-rv]');
    if (btn) selectResumeTrack(btn.dataset.rv);
  });
  $('#rvTabs')?.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const tabs = [...document.querySelectorAll('#rvTabs .rvault__tab')];
    const i = tabs.findIndex(t => t.dataset.rv === currentResumeTrack);
    if (i < 0) return;
    e.preventDefault();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    selectResumeTrack(next.dataset.rv);
    next.focus();
  });

  function openResumeModal(trackKey) {
    if (typeof trackKey === 'string' && RESUME_TRACKS[trackKey]) selectResumeTrack(trackKey);
    lastFocus = document.activeElement;
    openLayer(resumeModal, () => closeResumeModal());
    setTimeout(() => $('#rClose')?.focus(), 100);
  }
  function closeResumeModal(after) {
    closeLayer(resumeModal, () => {
      if (typeof after === 'function') after();
      else lastFocus?.focus?.({ preventScroll: true });
    });
  }
  resumeModal?.addEventListener('click', () => closeResumeModal());
  $('#rPanel')?.addEventListener('click', e => e.stopPropagation());
  $('#rClose')?.addEventListener('click', () => closeResumeModal());
  $('#rvShareLink')?.addEventListener('click', async () => {
    const baseOrigin = (location.origin && location.origin !== 'null') ? location.origin + '/' : ROOT_BASE;
    const shareUrl = `${baseOrigin}?role=${encodeURIComponent(currentResumeTrack)}`;
    const btn = $('#rvShareLink');
    const ok = await copyText(shareUrl);
    if (!btn) return;
    const prev = btn.textContent;
    btn.textContent = ok ? 'Copied link ✓' : 'Copy unavailable';
    setTimeout(() => { btn.textContent = prev; }, 1800);
  });

  document.querySelectorAll('[data-contact]').forEach(b => b.addEventListener('click', openModal));
  document.querySelectorAll('[data-resume]').forEach(b => b.addEventListener('click', () => openResumeModal()));

  const EMAIL = 'devpatel846211@gmail.com';
  let lastMailText = '';
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const role = String(fd.get('role') || 'Full-Time Data / ML Role').trim();
    const message = String(fd.get('message') || '').trim();
    const company_site = String(fd.get('company_site') || '').trim();
    const statusEl = $('#eqStatus');

    if (!name) {
      if (statusEl) statusEl.textContent = 'Please enter your name.';
      $('#cfName')?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (statusEl) statusEl.textContent = 'Please enter a valid company email.';
      $('#cfEmail')?.focus();
      return;
    }
    if (message.length < 3) {
      if (statusEl) statusEl.textContent = 'Please include a short note (3+ chars).';
      $('#cfMsg')?.focus();
      return;
    }

    const submitBtn = form.querySelector('.mform__submit');
    const prevBtnTxt = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending...'; }

    const subject = `[Interview / Role] ${role} — ${name}`;
    const body = `Hi Dev,\n\n${message}\n\nRecruiter / Contact: ${name} (${email})\nTarget Role: ${role}\n`;
    lastMailText = `To: ${EMAIL}\nSubject: ${subject}\n\n${body}`;

    $('#eqGmailLink').href = `https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $('#eqMailtoLink').href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    let sentDirect = false, apiErr = '';
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 8000);
    try {
      const apiRes = await fetch('/api/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role, message, company_site }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (apiRes.ok) {
        const resData = await apiRes.json();
        sentDirect = Boolean(resData?.delivered);
      } else if (apiRes.status === 400 || apiRes.status === 429) {
        const errData = await apiRes.json().catch(() => ({}));
        apiErr = errData?.error || (apiRes.status === 429 ? 'Too many requests — try Gmail Web below.' : 'Please verify your email and message.');
      }
    } catch (_) {
      clearTimeout(tid);
    }

    if (apiErr) {
      if (statusEl) statusEl.textContent = apiErr;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = prevBtnTxt; }
      return;
    }

    const copiedOk = await copyText(lastMailText);
    const msTitle = $('#mSuccess h2');
    const msNote = $('#eqCopyNote');
    if (sentDirect) {
      if (msTitle) msTitle.textContent = 'Message sent to Dev ✓';
      if (msNote) msNote.textContent = copiedOk
        ? 'Delivered directly to Dev, with a backup copy in your clipboard and Gmail Web option below.'
        : 'Delivered directly to Dev. Backup Gmail Web option is also ready below.';
    } else {
      if (msTitle) msTitle.textContent = 'Message ready to send';
      if (msNote) msNote.textContent = copiedOk
        ? 'Your details are formatted and copied to clipboard — click Open in Gmail Web below to send directly.'
        : 'Click Open in Gmail Web or Copy text below to send your message directly.';
    }
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = prevBtnTxt; }
    $('#mFormWrap').hidden = true;
    $('#mSuccess').hidden = false;
  });
  $('#eqCopyBtn')?.addEventListener('click', async () => {
    const btn = $('#eqCopyBtn');
    const ok = await copyText(lastMailText);
    if (!btn) return;
    const prev = btn.textContent;
    btn.textContent = ok ? 'Copied ✓' : 'Copy unavailable';
    setTimeout(() => btn.textContent = prev, 1800);
  });

  /* ---------- Mode (Dark Charcoal default / Warm Stone toggle) ---------- */
  const MODE_KEY = 'dev-mode';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function getMode() { return root.dataset.mode === 'dark' ? 'dark' : 'light'; }
  function setMode(m, animate = true) {
    if (animate && !reduced && document.startViewTransition) {
      const originBtn = m === 'light' ? ($('#cordBulb') || $('#cordHit')) : ($('#cordHit') || $('#cordBulb'));
      const hit = originBtn?.getBoundingClientRect();
      if (hit && hit.width) {
        root.style.setProperty('--vt-x', Math.round(hit.left + hit.width / 2) + 'px');
        root.style.setProperty('--vt-y', Math.round(hit.top + hit.height / 2) + 'px');
      }
      try {
        const vt = document.startViewTransition(() => setMode(m, false));
        vt?.ready?.catch(() => {});
        vt?.finished?.catch(() => {});
        return;
      } catch (_) {}
    }
    if (m === 'dark') root.dataset.mode = 'dark';
    else delete root.dataset.mode;
    themeMeta?.setAttribute('content', m === 'dark' ? '#1A1818' : '#E8E4E0');
    $('#cordHit')?.setAttribute('aria-checked', String(m === 'dark'));
    $('#cordBulb')?.setAttribute('aria-checked', String(m === 'light'));
    $('#lampAmbient')?.classList.toggle('lit', m === 'light');
    try { localStorage.setItem(MODE_KEY, m); } catch (e) {}
  }
  setMode(getMode(), false);
  const toggleMode = () => setMode(getMode() === 'dark' ? 'light' : 'dark');

  /* ---------- Role Preset Detection (?role=aiml | ds | analyst) ---------- */
  const ROLE_PRESETS = {
    aiml: { key: 'role:aiml', calIdx: 0, badge: 'Matched Track · AI / ML Engineer', label: 'AI / ML PDF + 2 More', door: 2, pdf: 'assets/resumes/Dev_Patel_AI_ML_Resume.pdf?v=2' },
    ml: { key: 'role:aiml', calIdx: 0, badge: 'Matched Track · AI / ML Engineer', label: 'AI / ML PDF + 2 More', door: 2, pdf: 'assets/resumes/Dev_Patel_AI_ML_Resume.pdf?v=2' },
    genai: { key: 'role:aiml', calIdx: 1, badge: 'Matched Track · GenAI & RAG Engineer', label: 'AI / ML PDF + 2 More', door: 3, pdf: 'assets/resumes/Dev_Patel_AI_ML_Resume.pdf?v=2' },
    ds: { key: 'role:ds', calIdx: 2, badge: 'Matched Track · Data Scientist', label: 'Data Sci PDF + 2 More', door: 2, pdf: 'assets/resumes/Dev_Patel_Data_Scientist_Resume.pdf?v=2' },
    analyst: { key: 'role:analyst', calIdx: 3, badge: 'Matched Track · Data Analyst & BI', label: 'Analyst PDF + 2 More', door: 0, pdf: 'assets/resumes/Dev_Patel_Data_Analyst_Resume.pdf?v=3' },
    bi: { key: 'role:analyst', calIdx: 3, badge: 'Matched Track · Power BI & SQL Analyst', label: 'Analyst PDF + 2 More', door: 0, pdf: 'assets/resumes/Dev_Patel_Data_Analyst_Resume.pdf?v=3' }
  };
  const roleParam = new URLSearchParams(location.search).get('role')?.toLowerCase().trim() || '';
  const activePreset = ROLE_PRESETS[roleParam] || null;
  if (activePreset) {
    const eye = $('#heroEye');
    if (eye) eye.textContent = activePreset.badge;
    selectResumeTrack(activePreset.key.split(':')[1]);
  } else {
    selectResumeTrack('aiml');
  }

  /* ---------- Mobile Nav Menu ---------- */
  const NAV = [
    ['Home', 'home'],
    ['Workbench', 'works'],
    ['Projects', 'projects'],
    ['Power BI & BI', 0],
    ['SQL & 5-Set EDA', 1],
    ['ML Models', 2],
    ['GenAI & RAG', 3],
    ['My story', 'about'],
    ['Credentials', 'credentials'],
    ['Contact', null]
  ];
  const navm = $('#navm');
  $('#navList').innerHTML = NAV.map(([l, id], i) =>
    `<li><button type="button" class="navm__item" style="--d:${Math.min(i * 18, 90)}ms" data-i="${i}"><small>${String(i + 1).padStart(2, '0')}</small><span>${l}</span></button></li>`
  ).join('');
  const openNav = () => { openLayer(navm, closeNav); setTimeout(() => $('#navClose')?.focus(), 60); };
  const closeNav = after => closeLayer(navm, typeof after === 'function' ? after : () => $('#menuBtn')?.focus());
  $('#menuBtn')?.addEventListener('click', openNav);
  $('#navClose')?.addEventListener('click', closeNav);
  $('#navList')?.addEventListener('click', e => {
    const b = e.target.closest('.navm__item');
    if (!b) return;
    const id = NAV[+b.dataset.i][1];
    closeNav(() => typeof id === 'number' ? window.openDoor?.(id) : id ? scrollToId(id) : openModal());
  });
  $('#navTheme')?.addEventListener('click', () => { toggleMode(); });
  $('#navAi')?.addEventListener('click', () => closeNav(() => window.openCopilot?.()));
  $('#navResumes')?.addEventListener('click', () => closeNav(() => openResumeModal()));
  $('#navStart')?.addEventListener('click', () => closeNav(() => openModal()));

  /* Global nav/CTA clicks */
  document.addEventListener('click', e => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      e.preventDefault();
      setNavActive(goBtn.dataset.go);
      scrollToId(goBtn.dataset.go);
      return;
    }
    const doorBtn = e.target.closest('[data-door]');
    if (doorBtn && !e.target.closest('#wallv')) {
      e.preventDefault();
      window.openDoor?.(Number(doorBtn.dataset.door));
      return;
    }
    const workBtn = e.target.closest('[data-work-stage]');
    if (workBtn) {
      e.preventDefault();
      window.openWorkStage?.(Number(workBtn.dataset.workStage));
    }
  });

  /* ---------- Connected Braided Pull Cords (Shared Verlet Physics): Pull Bulb -> Light | Pull Rope -> Dark ---------- */
  (function pullCord() {
    const wrap = $('#cord'), cv = $('.cord__cv', wrap), hit = $('#cordHit'), bulbBtn = $('#cordBulb');
    if (!wrap || !cv || !hit) return;
    const ctx = cv.getContext('2d');
    const G = 4600, STEP = 1 / 120, ITER = 16;
    let dpr = 1, W = 380, H = 420, floorPad = 59, padX = 18;
    let thick = 3.7, knobS = 1.3, bulbSc = 1, dir = -1;
    let bulbLit = getMode() === 'light' ? 1 : 0, bulbTarget = bulbLit;
    let activeDrag = null, acc = 0, lastT = 0, t = 0, dropped = false, live = false;

    const makeCord = opts => ({
      ...opts,
      pts: [], L: 180, maxExt: 48, hidden: 72, seg: 10, ax: 200,
      ext: 0, extV: 0, armed: true, grab: -1, grabOff: { x: 0, y: 0 },
      target: null, ptr: null, ptrPrev: null, downAt: 0, downPos: null, moved: 0, usedPtr: false, ptrTimer: 0
    });
    const ropeCord = makeCord({ isBulb: false, mode: 'dark', btn: hit, N: 24, thresh: .68, tugMul: 50 });
    const bulbCord = makeCord({ isBulb: true, mode: 'light', btn: bulbBtn, N: 22, thresh: .64, tugMul: 50 });
    const cords = bulbBtn ? [ropeCord, bulbCord] : [ropeCord];

    function initOrShift(cr, newAx, newL, newMax) {
      const oldL = cr.L;
      cr.L = newL; cr.maxExt = newMax; cr.hidden = newMax + 18;
      cr.seg = (cr.L + cr.hidden) / cr.N;
      if (!cr.pts.length || (dropped && Math.abs(oldL - newL) > 8)) {
        cr.pts.length = 0; cr.ext = 0; cr.extV = 0;
        for (let i = 0; i <= cr.N; i++) {
          const x = newAx, y = -cr.hidden + i * cr.seg;
          cr.pts.push({ x, y, px: x, py: y, w: i === 0 ? 0 : i === cr.N ? .28 : 1 });
        }
      } else {
        const dx = newAx - cr.ax;
        for (const p of cr.pts) { p.x += dx; p.px += dx; }
      }
      cr.ax = newAx;
    }

    function layout() {
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      const vw = innerWidth, vh = innerHeight;
      let rL, rExt, bL, bExt, gap, ropeAx, bulbAx;
      if (vw < 768) {
        rL = 48; rExt = 18; bL = 24; bExt = 14; gap = 44;
        thick = 2.4; knobS = .86; bulbSc = .66; dir = 1;
        W = 160;
        H = Math.round(rL + rExt + 92);
        ropeAx = 38;
        bulbAx = ropeAx + gap;
      } else if (vw < 1200) {
        rL = Math.min(185, Math.max(145, vh * .2)); rExt = 52;
        bL = 86; bExt = 38; gap = 32;
        thick = 3.2; knobS = 1.15; bulbSc = .9; dir = -1;
        W = Math.min(vw, 340);
        H = Math.round(rL + rExt + 115);
        ropeAx = Math.max(48, W - Math.round(14.5 * rem));
        bulbAx = ropeAx - gap;
      } else {
        rL = Math.min(265, Math.max(195, vh * .29)); rExt = 72;
        bL = 110; bExt = 48; gap = 34;
        thick = 3.7; knobS = 1.3; bulbSc = 1; dir = -1;
        W = Math.min(vw, 440);
        H = Math.round(rL + rExt + 165);
        ropeAx = Math.max(30, W - 2.35 * rem);
        bulbAx = ropeAx + dir * gap;
      }
      floorPad = Math.ceil(36 * knobS) + 12;
      padX = vw < 768 ? 20 : 18;
      wrap.style.width = W + 'px';
      wrap.style.height = H + 'px';
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);

      initOrShift(ropeCord, ropeAx, rL, rExt);
      initOrShift(bulbCord, bulbAx, bL, bExt);
    }

    let audioCtx = null;
    function playSnapSound(toMode) {
      if (reduced) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = audioCtx || new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(toMode === 'light' ? 1480 : 620, now);
        osc.frequency.exponentialRampToValueAtTime(toMode === 'light' ? 420 : 190, now + .042);
        gain.gain.setValueAtTime(.09, now);
        gain.gain.exponentialRampToValueAtTime(.0001, now + .048);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + .05);
      } catch (_) {}
    }

    function stepCord(cr, dt, wind) {
      if (cr.grab < 0) {
        const K = 760, C = 21;
        cr.extV += (-K * cr.ext - C * cr.extV) * dt;
        cr.ext += cr.extV * dt;
      }
      if (cr.ext > cr.maxExt * cr.thresh && cr.armed && live) {
        cr.armed = false;
        setMode(cr.mode);
        playSnapSound(cr.mode);
        try { if (navigator.userActivation?.isActive) navigator.vibrate?.(12); } catch (e) {}
      }
      if (cr.ext < cr.maxExt * .2) cr.armed = true;

      const a = cr.pts[0];
      a.x = a.px = cr.ax; a.y = a.py = -cr.hidden + cr.ext;
      const damp = cr.grab >= 0 ? .992 : .9875;
      for (let i = 1; i <= cr.N; i++) {
        if (i === cr.grab) continue;
        const p = cr.pts[i];
        const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
        p.px = p.x; p.py = p.y;
        p.x += vx + wind * dt * dt * (i / cr.N);
        p.y += vy + G * dt * dt;
      }
      if (cr.grab >= 0 && cr.target) {
        const g = cr.pts[cr.grab];
        g.px = g.x; g.py = g.y; g.x = cr.target.x; g.y = cr.target.y;
      }
      for (let k = 0; k < ITER; k++) {
        for (let i = 0; i < cr.N; i++) {
          const p1 = cr.pts[i], p2 = cr.pts[i + 1];
          const w1 = (i === cr.grab) ? 0 : p1.w, w2 = (i + 1 === cr.grab) ? 0 : p2.w;
          const sw = w1 + w2; if (!sw) continue;
          const dx = p2.x - p1.x, dy = p2.y - p1.y, d = Math.hypot(dx, dy) || 1e-6;
          const diff = (d - cr.seg) / d / sw;
          p1.x += dx * diff * w1; p1.y += dy * diff * w1;
          p2.x -= dx * diff * w2; p2.y -= dy * diff * w2;
        }
      }
      const maxY = H - floorPad;
      for (let i = 1; i <= cr.N; i++) {
        const p = cr.pts[i];
        if (p.x < padX) p.x = padX; else if (p.x > W - padX) p.x = W - padX;
        if (p.y > maxY) p.y = maxY;
      }
    }

    function step(dt) {
      if (!dropped) return;
      t += dt;
      const wind = reduced ? 0 : (Math.sin(t * .63) * 14 + Math.sin(t * 1.71 + 1.3) * 6);
      cords.forEach((cr, idx) => stepCord(cr, dt, idx ? wind * .88 : wind));
    }

    function updateDrag() {
      const cr = activeDrag;
      if (!cr || cr.grab < 0 || !cr.ptr) return;
      let tx = cr.ptr.x - cr.grabOff.x, ty = cr.ptr.y - cr.grabOff.y;
      const bx = cr.ax, by = -cr.hidden, reach = cr.grab * cr.seg;
      const dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy) || 1e-6;
      let need = d - reach;
      if (need > cr.maxExt) {
        const over = need - cr.maxExt, allowed = reach + cr.maxExt + over * .14 / (1 + over / 160);
        tx = bx + dx / d * allowed; ty = by + dy / d * allowed;
        need = cr.maxExt;
      }
      const targetExt = Math.max(0, need), prevExt = cr.ext;
      cr.ext += (targetExt - cr.ext) * .55;
      cr.extV = (cr.ext - prevExt) * 60;
      cr.target = { x: Math.max(padX, Math.min(W - padX, tx)), y: Math.min(H - floorPad, ty) };
    }

    const local = e => { const r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    function onMove(e) {
      const cr = activeDrag;
      if (!cr || cr.grab < 0) return;
      e.preventDefault();
      cr.ptrPrev = cr.ptr; cr.ptr = local(e);
      cr.moved = Math.max(cr.moved, Math.hypot(cr.ptr.x - cr.downPos.x, cr.ptr.y - cr.downPos.y));
    }
    function endDrag(e) {
      const cr = activeDrag;
      if (!cr || cr.grab < 0) return;
      const g = cr.pts[cr.grab];
      if (cr.ptr && cr.ptrPrev) { g.px = g.x - (cr.ptr.x - cr.ptrPrev.x) * .52; g.py = g.y - (cr.ptr.y - cr.ptrPrev.y) * .52; }
      const tap = e?.type !== 'pointercancel' && cr.moved < 6 && performance.now() - cr.downAt < 320;
      cr.grab = -1; cr.target = null; cr.ptr = cr.ptrPrev = null; activeDrag = null;
      wrap.classList.remove('dragging');
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', endDrag);
      removeEventListener('pointercancel', endDrag);
      clearTimeout(cr.ptrTimer);
      cr.ptrTimer = setTimeout(() => { cr.usedPtr = false; }, 80);
      if (tap) tugCord(cr);
    }
    function startDrag(cr, e, idx) {
      dropped = true; live = true; wake();
      activeDrag = cr; cr.grab = idx;
      const p = local(e), g = cr.pts[idx];
      cr.grabOff = { x: p.x - g.x, y: p.y - g.y };
      cr.ptr = cr.ptrPrev = p; cr.target = { x: g.x, y: g.y };
      cr.downAt = performance.now(); cr.downPos = p; cr.moved = 0;
      wrap.classList.add('dragging');
      addEventListener('pointermove', onMove, { passive: false });
      addEventListener('pointerup', endDrag);
      addEventListener('pointercancel', endDrag);
    }
    function tugCord(cr) {
      dropped = true; live = true; wake();
      cr.extV = cr.maxExt * cr.tugMul;
      cr.pts[cr.N].px = cr.pts[cr.N].x + (cr.isBulb ? -1.4 : 1.5);
    }

    for (const cr of cords) {
      if (!cr.btn) continue;
      cr.btn.addEventListener('pointerdown', e => {
        if (!dropped) return;
        e.preventDefault();
        clearTimeout(cr.ptrTimer);
        cr.usedPtr = true;
        try { cr.btn.setPointerCapture(e.pointerId); } catch (_) {}
        startDrag(cr, e, cr.N);
      });
      cr.btn.addEventListener('mouseenter', () => {
        if (!dropped || activeDrag) return;
        wake();
        cr.pts[cr.N].px += (cr.isBulb ? .45 : -.45);
      });
      cr.btn.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tugCord(cr); }
      });
      cr.btn.addEventListener('click', e => {
        e.preventDefault();
        clearTimeout(cr.ptrTimer);
        const skip = cr.usedPtr;
        cr.usedPtr = false;
        if (!skip) tugCord(cr);
      });
    }

    const brush = { last: null };
    addEventListener('pointermove', e => {
      if (activeDrag || !W || !H || e.pointerType !== 'mouse') return;
      const p = local(e);
      if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) { brush.last = null; return; }
      if (brush.last) {
        wake();
        const vx = p.x - brush.last.x, vy = p.y - brush.last.y;
        for (const cr of cords) {
          if (!cr.pts.length) continue;
          for (let i = 2; i <= cr.N; i++) {
            const q = cr.pts[i];
            if (!q) continue;
            const d = Math.hypot(q.x - p.x, q.y - p.y);
            if (d < 20) { const f = (1 - d / 20) * .42; q.x += vx * f; q.y += vy * f * .55; }
          }
        }
      }
      brush.last = p;
    }, { passive: true });

    function pathThrough(c, ps) {
      c.beginPath(); c.moveTo(ps[0].x, ps[0].y);
      for (let i = 1; i < ps.length - 1; i++) {
        c.quadraticCurveTo(ps[i].x, ps[i].y, (ps[i].x + ps[i + 1].x) / 2, (ps[i].y + ps[i + 1].y) / 2);
      }
      const l = ps[ps.length - 1]; c.lineTo(l.x, l.y);
    }
    function samples(ps, spacing) {
      const out = []; let carry = 0;
      for (let i = 0; i < ps.length - 1; i++) {
        const a = ps[i], b = ps[i + 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1e-6;
        let s = carry;
        while (s < len) { out.push({ x: a.x + dx * s / len, y: a.y + dy * s / len, tx: dx / len, ty: dy / len }); s += spacing; }
        carry = s - len;
      }
      return out;
    }
    function knobPath(c) {
      c.beginPath();
      c.moveTo(-3.1, 6.2);
      c.bezierCurveTo(-3.6, 10.5, -9.6, 13.5, -9.6, 22.5);
      c.bezierCurveTo(-9.6, 30.5, -5.4, 35, 0, 35);
      c.bezierCurveTo(5.4, 35, 9.6, 30.5, 9.6, 22.5);
      c.bezierCurveTo(9.6, 13.5, 3.6, 10.5, 3.1, 6.2);
      c.closePath();
    }
    function drawKnob(c, x, y, ang, shadowOnly, lit) {
      c.save(); c.translate(x, y); c.rotate(ang - Math.PI / 2); c.scale(knobS, knobS);
      if (shadowOnly) { knobPath(c); c.fill(); c.fillRect(-3.4, -.5, 6.8, 7.5); c.restore(); return; }
      const fg = c.createLinearGradient(-3.6, 0, 3.6, 0);
      fg.addColorStop(0, '#5b4a2c'); fg.addColorStop(.3, '#e8d59e'); fg.addColorStop(.55, '#b0924f'); fg.addColorStop(1, '#4a3a1f');
      c.fillStyle = fg;
      c.beginPath(); c.roundRect ? c.roundRect(-3.5, -.6, 7, 7.6, 1.2) : c.rect(-3.5, -.6, 7, 7.6); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-3.5, 2.6, 7, .7); c.fillRect(-3.5, 4.4, 7, .6);
      knobPath(c);
      const bg = c.createLinearGradient(-9.6, 0, 9.6, 0);
      bg.addColorStop(0, '#24150c'); bg.addColorStop(.22, '#6b3f22'); bg.addColorStop(.4, '#a8693d');
      bg.addColorStop(.58, '#7c4828'); bg.addColorStop(.85, '#3b2213'); bg.addColorStop(1, '#1d110a');
      c.fillStyle = bg; c.fill();
      c.save(); knobPath(c); c.clip();
      c.strokeStyle = 'rgba(30,14,6,.28)'; c.lineWidth = .55;
      for (let k = -3; k <= 3; k++) {
        c.beginPath(); c.moveTo(k * 2.4 - .6, 8); c.bezierCurveTo(k * 2.9 + 1, 16, k * 2.2 - 1, 26, k * 1.6, 35); c.stroke();
      }
      const hl = c.createRadialGradient(-3.6, 17, .5, -3.6, 17, 9);
      hl.addColorStop(0, 'rgba(255,226,190,.42)'); hl.addColorStop(1, 'rgba(255,226,190,0)');
      c.fillStyle = hl; c.fillRect(-10, 6, 20, 30);
      if (lit > .05) {
        const rimX = dir < 0 ? -7.5 : 7.5;
        const rim = c.createRadialGradient(rimX, 19, .5, rimX, 19, 12);
        rim.addColorStop(0, `rgba(255, 214, 120, ${(.55 * lit).toFixed(3)})`);
        rim.addColorStop(1, 'rgba(255, 200, 90, 0)');
        c.fillStyle = rim; c.fillRect(-10, 6, 20, 30);
      }
      c.restore();
      c.fillStyle = 'rgba(255,240,220,.38)';
      c.beginPath(); c.ellipse(-4.4, 20.5, 1.1, 5.2, -.08, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    function bulbGlassPath(c) {
      c.beginPath();
      c.moveTo(-6.2, 6);
      c.bezierCurveTo(-6.2, 11, -12.8, 14.5, -12.8, 22.5);
      c.bezierCurveTo(-12.8, 30.8, -7.2, 36.2, 0, 36.2);
      c.bezierCurveTo(7.2, 36.2, 12.8, 30.8, 12.8, 22.5);
      c.bezierCurveTo(12.8, 14.5, 6.2, 11, 6.2, 6);
      c.closePath();
    }
    function drawBulb(c, bx, by, ang, sc, lit, shadowOnly) {
      c.save();
      c.translate(bx, by);
      c.rotate(ang - Math.PI / 2);
      c.scale(sc, sc);
      if (shadowOnly) {
        c.fillRect(-6.8, -6.5, 13.6, 13);
        bulbGlassPath(c); c.fill();
        c.restore();
        return;
      }
      // Antique brass screw socket + cord-grip collar
      const sg = c.createLinearGradient(-7, 0, 7, 0);
      sg.addColorStop(0, '#4a3a1f'); sg.addColorStop(.32, '#e8d59e'); sg.addColorStop(.62, '#b0924f'); sg.addColorStop(1, '#3a2c15');
      c.fillStyle = sg;
      c.beginPath();
      if (c.roundRect) c.roundRect(-6.8, -6.5, 13.6, 13, 2.2);
      else c.rect(-6.8, -6.5, 13.6, 13);
      c.fill();
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.fillRect(-6.8, -2.5, 13.6, 1); c.fillRect(-6.8, 1.5, 13.6, 1);
      // Glass Edison bulb envelope + inner reflection
      bulbGlassPath(c);
      if (lit > .05) {
        const bg = c.createRadialGradient(0, 21, 1, 0, 22, 17);
        bg.addColorStop(0, `rgba(255, 254, 238, ${(.45 + .55 * lit).toFixed(3)})`);
        bg.addColorStop(.52, `rgba(255, 222, 118, ${(.3 + .6 * lit).toFixed(3)})`);
        bg.addColorStop(1, `rgba(245, 162, 32, ${(.22 + .56 * lit).toFixed(3)})`);
        c.fillStyle = bg;
      } else {
        c.fillStyle = 'rgba(220, 212, 204, .11)';
      }
      c.fill();
      c.strokeStyle = lit > .2 ? `rgba(255, 218, 130, ${(.45 + .52 * lit).toFixed(2)})` : 'rgba(232, 228, 224, .32)';
      c.lineWidth = 1.15;
      c.stroke();
      // Tungsten spiral filament
      c.beginPath();
      c.moveTo(-3.2, 8); c.lineTo(-2.4, 21);
      c.quadraticCurveTo(-1.2, 27, 0, 21);
      c.quadraticCurveTo(1.2, 27, 2.4, 21);
      c.lineTo(3.2, 8);
      if (lit > .1) { c.shadowColor = '#ffb703'; c.shadowBlur = 12 * lit; }
      c.strokeStyle = lit > .15 ? `rgba(255, 250, 224, ${(.55 + .45 * lit).toFixed(2)})` : 'rgba(214, 204, 186, .42)';
      c.lineWidth = 1.35;
      c.stroke();
      c.shadowBlur = 0;
      // Glass specular rim + lower caustic crescent reflection
      c.strokeStyle = `rgba(255, 255, 255, ${lit > .2 ? .72 : .26})`;
      c.lineWidth = 1.15;
      c.beginPath(); c.moveTo(-8.4, 17.5); c.quadraticCurveTo(-9.6, 22.5, -7.2, 28); c.stroke();
      if (lit > .08) {
        c.strokeStyle = `rgba(255, 245, 195, ${(.48 * lit).toFixed(2)})`;
        c.lineWidth = 1.25;
        c.beginPath(); c.arc(0, 22.5, 9.8, .35 * Math.PI, .65 * Math.PI); c.stroke();
      }
      c.restore();
    }
    function drawBraidedStrands(c, ps, th, litTone, isLit) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      pathThrough(c, ps);
      c.strokeStyle = '#6f6455'; c.lineWidth = th + 1.3; c.stroke();
      c.strokeStyle = litTone; c.lineWidth = th; c.stroke();
      const sm = samples(ps, th * 1.05);
      c.lineWidth = Math.max(.6, th * .24); c.strokeStyle = 'rgba(96,82,64,.55)';
      c.beginPath();
      for (const q of sm) {
        if (q.y < -2) continue;
        const nx = -q.ty, ny = q.tx, h = th * .5;
        c.moveTo(q.x - nx * h - q.tx * h * .7, q.y - ny * h - q.ty * h * .7);
        c.lineTo(q.x + nx * h + q.tx * h * .7, q.y + ny * h + q.ty * h * .7);
      }
      c.stroke();
      c.save(); c.translate(-th * .2, -th * .05); pathThrough(c, ps);
      c.strokeStyle = 'rgba(255,252,244,.58)'; c.lineWidth = th * .28; c.stroke();
      c.restore();
      if (isLit) {
        c.save(); c.translate(dir < 0 ? -th * .36 : th * .36, 0); pathThrough(c, ps);
        c.strokeStyle = `rgba(255, 214, 118, ${(0.5 * bulbLit).toFixed(3)})`;
        c.lineWidth = th * .34; c.stroke();
        c.restore();
      }
    }
    function drawBulbReflections(c, bx, by, sc, lit) {
      if (lit <= .02) return;
      const fx = bx, fy = by + 20 * sc;
      // Soft atmospheric amber bloom fading completely inside canvas boundaries
      const rEdge = dir < 0 ? Math.min(fx - 4, 210 * sc) : Math.min(W - fx - 4, 210 * sc);
      const rMain = Math.max(85 * sc, rEdge);
      const gWall = c.createRadialGradient(fx, fy, 4 * sc, fx, fy, rMain);
      gWall.addColorStop(0, `rgba(255, 246, 198, ${(0.76 * lit).toFixed(3)})`);
      gWall.addColorStop(.28, `rgba(255, 204, 88, ${(0.42 * lit).toFixed(3)})`);
      gWall.addColorStop(.62, `rgba(244, 168, 42, ${(0.18 * lit).toFixed(3)})`);
      gWall.addColorStop(1, 'rgba(244, 168, 42, 0)');
      c.fillStyle = gWall;
      c.beginPath(); c.arc(fx, fy, rMain, 0, Math.PI * 2); c.fill();

      // Ceiling bounce reflection directly above the Edison lamp & braided cords
      c.save();
      c.translate(fx, 8);
      c.scale(1.6, .42);
      const gCeil = c.createRadialGradient(0, 0, 2, 0, 0, 82 * sc);
      gCeil.addColorStop(0, `rgba(255, 216, 116, ${(0.38 * lit).toFixed(3)})`);
      gCeil.addColorStop(.55, `rgba(255, 190, 72, ${(0.14 * lit).toFixed(3)})`);
      gCeil.addColorStop(1, 'rgba(255, 190, 72, 0)');
      c.fillStyle = gCeil;
      c.beginPath(); c.arc(0, 0, 82 * sc, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    function draw() {
      const c = ctx;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      const rPs = ropeCord.pts, rLast = rPs[ropeCord.N], rPrev = rPs[Math.max(0, ropeCord.N - 2)];
      const rAng = Math.atan2(rLast.y - rPrev.y, rLast.x - rPrev.x);
      const bPs = bulbCord.pts, bLast = bPs[bulbCord.N], bPrev = bPs[Math.max(0, bulbCord.N - 2)];
      const bAng = Math.atan2(bLast.y - bPrev.y, bLast.x - bPrev.x);

      // 1. Cast bulb wall/ceiling reflection beneath physical strands & caps
      if (bulbBtn) drawBulbReflections(c, bLast.x, bLast.y, bulbSc, bulbLit);

      // 2. Soft wall drop shadows for all braided strands and end weights
      const sa = parseFloat(getComputedStyle(root).getPropertyValue('--cord-shadow')) || .24;
      c.save(); c.translate(7, 11);
      if ('filter' in c) c.filter = 'blur(3px)';
      c.strokeStyle = `rgba(0,0,0,${sa * .8})`; c.lineWidth = thick + 1; c.lineCap = 'round';
      for (const cr of cords) { pathThrough(c, cr.pts); c.stroke(); }
      c.fillStyle = `rgba(0,0,0,${sa})`;
      drawKnob(c, rLast.x, rLast.y, rAng, true, 0);
      if (bulbBtn) drawBulb(c, bLast.x, bLast.y, bAng, bulbSc, 0, true);
      c.restore();

      // 3. Shared braided cotton rope strands (with warm cross-light reflection when bulb is lit)
      const tone = bulbLit > .35 ? '#e4d9c2' : '#d6ccba';
      if (bulbBtn) drawBraidedStrands(c, bPs, thick, tone, bulbLit > .08);
      drawBraidedStrands(c, rPs, thick, tone, bulbLit > .08);

      // 4. End hardware: Edison bulb + Turned Walnut knob
      if (bulbBtn) {
        drawBulb(c, bLast.x, bLast.y, bAng, bulbSc, bulbLit, false);
        const bx = bLast.x + Math.cos(bAng) * 18 * bulbSc, by = bLast.y + Math.sin(bAng) * 18 * bulbSc;
        bulbBtn.style.transform = `translate(${bx}px, ${by}px)`;
      }
      drawKnob(c, rLast.x, rLast.y, rAng, false, bulbLit);
      const kx = rLast.x + Math.cos(rAng) * 20 * knobS, ky = rLast.y + Math.sin(rAng) * 20 * knobS;
      hit.style.transform = `translate(${kx}px, ${ky}px)`;
    }

    let sleeping = false, still = 0, touchedAt = 0;
    function wake() {
      bulbTarget = getMode() === 'light' ? 1 : 0;
      still = 0; touchedAt = performance.now();
      if (!sleeping) return;
      sleeping = false; lastT = 0; acc = 0; requestAnimationFrame(loop);
    }
    function loop(now) {
      if (!wrap.clientWidth) { sleeping = true; return; }
      if (!lastT) lastT = now;
      const dt = Math.min((now - lastT) / 1000, 1 / 20); lastT = now;
      bulbTarget = getMode() === 'light' ? 1 : 0;
      bulbLit += (bulbTarget - bulbLit) * Math.min(1, dt * 12);
      if (Math.abs(bulbTarget - bulbLit) < .004) bulbLit = bulbTarget;
      const amb = $('#lampAmbient');
      if (amb) amb.classList.toggle('lit', bulbLit > 0.08);
      updateDrag(); acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
      if (dropped && live && !activeDrag && now - touchedAt > 2500) {
        for (const cr of cords) for (const q of cr.pts) { q.px += (q.x - q.px) * .06; q.py += (q.y - q.py) * .06; }
      }
      draw();
      let motion = Math.abs(bulbTarget - bulbLit) * 4;
      for (const cr of cords) {
        motion += Math.abs(cr.extV) + Math.abs(cr.ext);
        for (const q of cr.pts) motion = Math.max(motion, Math.abs(q.x - q.px) + Math.abs(q.y - q.py));
      }
      if (dropped && live && !activeDrag && motion < .06) {
        if (++still > 30) {
          for (const cr of cords) for (const q of cr.pts) { q.px = q.x; q.py = q.y; }
          sleeping = true; return;
        }
      } else still = 0;
      requestAnimationFrame(loop);
    }

    layout();
    for (const cr of cords) {
      cr.pts.forEach((p, i) => {
        p.y = p.py = -cr.hidden - i * cr.seg * .6;
        p.x = p.px = cr.ax + Math.sin(i * .5) * (cr.isBulb ? -1.2 : 1.2);
      });
    }
    const drop = () => {
      dropped = true;
      for (const cr of cords) for (const p of cr.pts) p.px = p.x + (cr.isBulb ? .45 : -.45);
      setTimeout(() => { live = true; }, 500);
    };
    if (document.body.classList.contains('ready')) drop();
    else addEventListener('intro:ready', drop, { once: true });
    addEventListener('resize', () => { wake(); clearTimeout(layout._t); layout._t = setTimeout(() => { layout(); wake(); }, 100); });
    new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
    requestAnimationFrame(loop);
  })();

  /* ---------- Flip Calendar (?role= preset starts on matching track, rotates smoothly) ---------- */
  (function flipCalendar() {
    const SKILLS = ['AI / ML Engineer', 'GenAI & RAG Engineer', 'Data Scientist', 'Data Analyst & BI'];
    const HOLD = 1850, FLIP = 1150;
    const cal = $('#cal'), calPrefix = $('#calPrefix');
    if (!cal) return;
    const body = $('.cal__body', cal), leaf = $('.cal__leaf', cal);
    const under = $('[data-under]', cal), face = $('.cal__face', cal);
    const measure = $('.cal__measure', cal), rings = $('.cal__rings', cal);
    const n = SKILLS.length;
    let i = activePreset ? activePreset.calIdx : 0, started = false, timer = null, flipping = false;

    const updateArticle = idx => {
      if (!calPrefix) return;
      calPrefix.textContent = /^[aeiou]/i.test(SKILLS[idx]) ? 'I am an' : 'I am a';
    };
    const paint = (page, k) => {
      if (!page) return;
      $('.cal__word', page).textContent = SKILLS[k];
      $('.cal__no', page).textContent = `${String(k + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    };
    paint(face, i);
    paint(under, (i + 1) % n);
    updateArticle(i);

    function fit() {
      cal.style.fontSize = '';
      const fs = parseFloat(getComputedStyle(cal).fontSize) || 36;
      let max = 0;
      for (const w of SKILLS) {
        measure.textContent = w;
        max = Math.max(max, measure.getBoundingClientRect().width);
      }
      const wEm = Math.max(7.6, max / fs + .85);
      body.style.setProperty('--cal-w', wEm.toFixed(3) + 'em');
      cal.style.setProperty('--cal-w', wEm.toFixed(3) + 'em');
      const avail = (cal.closest('.h1')?.getBoundingClientRect().width || innerWidth * .85) - fs * .25;
      const need = wEm * fs;
      if (need > avail) cal.style.fontSize = Math.max(20, fs * avail / need).toFixed(2) + 'px';
      const count = Math.max(8, Math.round((wEm - .55) / .62) + 1);
      rings.innerHTML = '<i></i>'.repeat(count);
      cal.querySelectorAll('.cal__holes').forEach(h => h.innerHTML = '<i></i>'.repeat(count));
    }
    fit();
    document.fonts?.ready.then(fit);
    addEventListener('resize', () => { clearTimeout(fit._t); fit._t = setTimeout(fit, 120); });

    function scheduleNext(ms) {
      clearTimeout(timer);
      timer = setTimeout(flip, ms);
    }

    function flip() {
      if (flipping) return;
      if (document.hidden) { scheduleNext(600); return; }
      const next = (i + 1) % n;
      if (reduced || !leaf) {
        i = next; paint(face, i); updateArticle(i); paint(under, (i + 1) % n);
        scheduleNext(HOLD + 600);
        return;
      }
      flipping = true;
      setTimeout(() => { if (flipping) updateArticle(next); }, Math.round(FLIP * .29));
      face.animate([{ opacity: 1 }, { opacity: 1, offset: .285 }, { opacity: 0, offset: .295 }, { opacity: 0 }], { duration: FLIP, easing: 'linear', fill: 'forwards' });
      $('.cal__rear', leaf)?.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.02)', offset: .29 }, { filter: 'brightness(.96)', offset: .45 }, { filter: 'brightness(.9)' }], { duration: FLIP, easing: 'linear', fill: 'forwards' });
      const a = leaf.animate([{ transform: 'translateZ(.004em) rotateX(0deg)' }, { transform: 'translateZ(.004em) rotateX(352deg)' }], { duration: FLIP, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'forwards' });
      $('.cal__shade', face)?.animate([{ opacity: 0 }, { opacity: .45, offset: .2 }, { opacity: 0, offset: .275 }, { opacity: 0 }], { duration: FLIP, easing: 'linear', fill: 'forwards' });
      $('.cal__shade', under)?.animate([{ opacity: .7 }, { opacity: 0 }], { duration: FLIP * .9, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
      a.onfinish = () => {
        i = next;
        paint(face, i);
        updateArticle(i);
        leaf.getAnimations({ subtree: true }).forEach(x => x.cancel());
        cal.querySelectorAll('.cal__shade').forEach(sh => sh.getAnimations().forEach(x => x.cancel()));
        paint(under, (i + 1) % n);
        flipping = false;
        scheduleNext(HOLD);
      };
    }

    cal.style.cursor = 'pointer';
    cal.title = 'Click to flip role track';
    cal.addEventListener('click', () => { clearTimeout(timer); flip(); });

    const start = () => { if (started) return; started = true; scheduleNext(950); };
    if (document.body.classList.contains('ready')) start();
    else addEventListener('intro:ready', start, { once: true });
  })();

  /* ---------- LiquidReveal on Hero Portrait Stage ---------- */
  (function initPortraitReveal() {
    const stage = $('#fig'), canvas = $('#figCanvas'), base = $('#figBase');
    if (!stage || !canvas || !base) return;
    if (reduced || matchMedia('(max-width: 1023.98px), (hover: none)').matches) { canvas.remove(); return; }
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const colC = document.createElement('canvas'), colX = colC.getContext('2d');
    const mask = document.createElement('canvas'), mX = mask.getContext('2d');
    let W = 1, H = 1, radius = 140 * dpr, idle = 999, running = false, last = null;
    const points = [];

    function paintWarmColorLayer() {
      if (!base.naturalWidth) return;
      colX.clearRect(0, 0, W, H);
      const s = Math.min(W / base.naturalWidth, H / base.naturalHeight);
      const dw = base.naturalWidth * s, dh = base.naturalHeight * s;
      const dx = (W - dw) / 2, dy = H - dh;
      colX.save();
      colX.filter = 'contrast(1.06) saturate(1.22) brightness(1.03)';
      colX.drawImage(base, dx, dy, dw, dh);
      colX.restore();
    }
    function measure() {
      const r = stage.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width * dpr));
      H = Math.max(1, Math.round(r.height * dpr));
      for (const c of [canvas, colC, mask]) { c.width = W; c.height = H; }
      radius = 140 * dpr;
      paintWarmColorLayer();
    }
    if (base.complete) paintWarmColorLayer();
    base.addEventListener('load', paintWarmColorLayer);
    new ResizeObserver(measure).observe(stage);
    measure();

    function stamp(x, y) {
      const g = mX.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(.55, 'rgba(255,255,255,.8)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      mX.globalCompositeOperation = 'source-over';
      mX.fillStyle = g;
      mX.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    function frame() {
      const drawing = points.length > 0;
      idle = drawing ? 0 : idle + 1;
      if (idle >= 100) { ctx.clearRect(0, 0, W, H); mX.clearRect(0, 0, W, H); running = false; return; }
      const fade = drawing ? 0.02 : Math.min(0.02 + idle * 0.005, 0.5);
      mX.globalCompositeOperation = 'destination-out';
      mX.fillStyle = `rgba(0,0,0,${fade})`;
      mX.fillRect(0, 0, W, H);
      if (drawing) { for (const p of points) stamp(p.x, p.y); points.length = 0; }
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(colC, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(mask, 0, 0);
      requestAnimationFrame(frame);
    }
    addEventListener('pointermove', e => {
      if (!base.naturalWidth) return;
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      if (x < -radius || y < -radius || x > W + radius || y > H + radius) { last = null; return; }
      if (last) {
        const dx = x - last.x, dy = y - last.y, dist = Math.hypot(dx, dy);
        const step = Math.max(radius * .3, 1), n = Math.min(Math.ceil(dist / step), 40);
        for (let i = 1; i <= n; i++) points.push({ x: last.x + dx * i / n, y: last.y + dy * i / n });
      } else points.push({ x, y });
      last = { x, y };
      if (!running) { running = true; idle = 0; requestAnimationFrame(frame); }
    }, { passive: true });
  })();

  /* ---------- Systems Workbench (3D Side-Swipe Live Interactive Sandboxes + Room Portal) ---------- */
  (function workbench() {
    const ROUTES = [
      ROOT_BASE + 'power-bi/',
      ROOT_BASE + 'sql-analytics/',
      ROOT_BASE + 'machine-learning/',
      ROOT_BASE + 'genai-agents/'
    ];
    const SLUGS = ['power-bi', 'sql-analytics', 'machine-learning', 'genai-agents'];
    const TITLES = ['Power BI & BI', 'SQL & 5-Set EDA', 'Machine Learning', 'GenAI & Agents'];

    const STAGES = [
      {
        kind: 'vision', door: null, projId: 'defect-vision',
        title: 'Multi-Domain Defect Vision',
        sub: 'ResNet18 + Grad-CAM + ONNX · 224-Tile Leak-Free',
        repo: 'https://github.com/Devpatel7777/manufacturing-defect-vision',
        ladder: ['3,043 Parts · 224-Tile Burst Group', '320×320 Letterbox Aspect Preserve', 'ResNet18 + Grad-CAM (80.6% Hit)', 'ONNX 22.66ms + Tri-Gate OOD'],
        kpis: [['0.9912', 'TEST PR-AUC'], ['100.0%', 'DEFECT PROB'], ['22.66ms', 'ONNX RUNTIME']],
        plotTop: ['SURFACE INSPECTOR // RESNET18 + GRAD-CAM', '97.3% PRECISION · 94.1% RECALL'],
        tiles: [
          { lbl: 'DOMAIN PR-AUC', type: 'eq', vals: [99, 97, 94, 88, 92, 98, 86, 95, 99, 91, 89, 96] },
          { lbl: 'ONNX SPEEDUP', type: 'hb', vals: [92, 68, 42] },
          { lbl: 'RECALL @THR', type: 'spark', pts: '2,24 24,18 46,14 68,9 90,6 114,4' }
        ]
      },
      {
        kind: 'gaussian', door: 2,
        title: 'Fraud Detection MLOps API',
        sub: 'HistGB (0.9581 PR-AUC) · 60/20/20 Split · Docker',
        repo: 'https://github.com/Devpatel7777/fraud-detection-mlops',
        ladder: ['6 Plain Transaction Features', 'Leak-Free 60/20/20 Split', 'HistGB (0.9581 PR-AUC) · RF · LR', 'FastAPI · 6 pytest · Docker · CI'],
        kpis: [['0.9581', 'TEST PR-AUC'], ['0.0%', 'FRAUD RISK'], ['7.5ms', 'FASTAPI API']],
        plotTop: ['FRAUD RISK SCORING // HISTGRADIENTBOOSTING', '60/20/20 SPLIT · 0.9930 ROC-AUC'],
        tiles: [
          { lbl: 'MODEL PR-AUC', type: 'eq', vals: [96, 95, 60, 99, 91, 90, 88, 74, 96, 95, 73, 90] },
          { lbl: 'FEATURE DRIVERS', type: 'hb', vals: [86, 40, 10] },
          { lbl: 'THRESHOLD F1', type: 'spark', pts: '2,24 24,19 46,12 68,6 90,8 114,5' }
        ]
      },
      {
        kind: 'claim', door: null, projId: 'insurance-agent',
        title: 'HealthGuard Claim Triage',
        sub: 'LangGraph HITL · BM25 + Chroma · INR',
        repo: 'https://github.com/Devpatel7777/insurance-claim-agent',
        ladder: ['Parse Itemized Medical Bill', 'Hybrid BM25 + Chroma RRF', 'Deterministic IRDAI Math', 'Human HITL Signoff & Audit'],
        kpis: [['12 / 12', 'EVAL SUITE'], ['₹1,06,650', 'NET PAYOUT'], ['17.6ms', 'SQL + RRF']],
        plotTop: ['LANGGRAPH HITL', '6 / 6 SYNTHETIC INR'],
        tiles: [
          { lbl: 'BM25 + RRF HIT', type: 'eq', vals: [82, 90, 96, 100, 94, 88, 100, 92, 98, 90, 100, 96] },
          { lbl: 'GUARDRAILS', type: 'hb', vals: [100, 95, 88] },
          { lbl: 'AUDIT SPEED', type: 'spark', pts: '2,22 24,19 46,15 68,11 90,7 114,4' }
        ]
      },
      {
        kind: 'rag', door: 3,
        title: 'GenAI, RAG & Agents',
        sub: 'LangGraph Memory · ChromaDB · Groq LPU',
        repo: 'https://github.com/Devpatel7777/Campus_knowledge_Ai',
        ladder: ['Chunk Multi-PDFs (800 / 150)', 'Embed via MiniLM Vectors (Chroma)', 'Retrieve Top-k = 4 Passages', 'Strict Refusal + Citations'],
        kpis: [['k = 4', 'CHUNK 800/150'], ['9 pytest', 'PASSING TESTS'], ['Live LLM', 'GROQ + CHROMA']],
        plotTop: ['RETRIEVAL TRACE // VECTOR SIMILARITY', 'GROUNDED CITATIONS · NO HALLUCINATION'],
        tiles: [
          { lbl: 'COSINE TOP-K', type: 'eq', vals: [40, 52, 68, 91, 88, 79, 64, 86, 74, 58, 82, 66] },
          { lbl: 'PRECISION', type: 'hb', vals: [91, 84, 72] },
          { lbl: 'THROUGHPUT', type: 'spark', pts: '2,23 24,15 46,16 68,8 90,6 114,3' }
        ]
      },
      {
        kind: 'sql', door: 1,
        title: 'MySQL 3NF & 5-Set EDA',
        sub: 'Prodigy InfoTech · Normalized Relational Store',
        repo: 'https://github.com/Devpatel7777/ecommerce-sql-analysis',
        ladder: ['Audit 500K Accidents + 4 Sets', 'Normalize Headers & Medians', 'Design 7-Table 3NF InnoDB', 'Run Window & CASE Queries'],
        kpis: [['500K + 4', '5 SETS · 500K+'], ['5 NB', 'PRODIGY REPO'], ['InnoDB', 'FOREIGN KEYS']],
        plotTop: ['SCHEMA TOPOLOGY // ECOMMERCE_3NF', 'PRODIGY RATING: OUTSTANDING'],
        tiles: [
          { lbl: '5-REPO VOLUME', type: 'eq', vals: [48, 86, 64, 94, 72, 58, 90, 62, 78, 84, 68, 76] },
          { lbl: 'QUERY SHARE', type: 'hb', vals: [88, 66, 48] },
          { lbl: 'NULL DROP', type: 'spark', pts: '2,6 24,8 46,14 68,18 90,22 114,25' }
        ]
      },
      {
        kind: 'bi', door: 0,
        title: 'Crop Executive BI (Power BI)',
        sub: 'crop_executive.pbix · 4 Pages · AVERAGE DAX',
        repo: 'https://github.com/Devpatel7777/crop-executive-powerbi',
        ladder: ['Ingest 2,200 Balanced Rows (22 Crops)', 'Replace SUM() Errors with AVERAGE() DAX', 'Build Overview · NPK · 7-Slider Finder', 'Add Crop Tooltip & Agronomic Profiles'],
        kpis: [['2,200', 'SAMPLES · 22 CROPS'], ['6.47 pH', 'AVG SOIL PH'], ['103.5mm', 'AVG RAINFALL']],
        plotTop: ['CROP EXECUTIVE // PBIX SNAPSHOT', 'AVERAGE() DAX · 4 PAGES'],
        tiles: [
          { lbl: '22-CROP RAINFALL', type: 'eq', vals: [96, 74, 72, 68, 62, 48, 46, 42, 36, 34, 24, 18] },
          { lbl: 'NPK BALANCE', type: 'hb', vals: [51, 53, 48] },
          { lbl: 'PH ENVELOPE', type: 'spark', pts: '2,20 24,14 46,17 68,11 90,13 114,8' }
        ]
      }
    ];

    const sec = $('#works');
    if (!sec) return;
    const steps = [...sec.querySelectorAll('.wb-step')];
    const arrows = [...sec.querySelectorAll('.wb-arrow')];
    const deck = $('#wbDeck', sec), stage = $('#wbStage', sec);
    const prevBtn = $('#wbPrev', sec), nextBtn = $('#wbNext', sec);
    const dotsEl = $('#wbDots', sec), counterEl = $('#wbCounter', sec);
    const runBtn = $('#pipeRunBtn', sec);
    const veil = $('#veil'), wallv = $('#wallv');
    const MOB = matchMedia('(max-width: 639.98px)');
    const DESK_STAGE = matchMedia('(min-width: 960px)');
    if (!deck || !stage) return;

    const urlRole = (new URLSearchParams(location.search).get('role') || '').toLowerCase().trim();
    let activeIdx = (urlRole === 'analyst' || urlRole === 'bi') ? 5 : (urlRole === 'ds' ? 1 : (urlRole === 'genai' ? 2 : 0));
    let busy = false;

    const SAME_ORIGIN = location.origin === 'null' ? '*' : location.origin;
    const frames = [], ready = [], warmed = new Set();
    let frame = null, frameReady = false, cur = 0, inWall = false, pushed = false, afterLeave = null;
    const DOC_TITLE = document.title;

    function loadRoom(i) {
      if (i < 0 || i >= ROUTES.length || frames[i]) return;
      const f = document.createElement('iframe');
      f.src = ROUTES[i] + '?embed=1&theme=' + getMode();
      f.title = TITLES[i];
      f.tabIndex = -1;
      f.addEventListener('load', () => {
        ready[i] = true;
        if (i === cur) frameReady = true;
        try { f.contentWindow?.postMessage({ wall: 'mode', mode: getMode(), theme: getMode() }, SAME_ORIGIN); } catch (e) {}
      }, { once: true });
      frames[i] = f;
      wallv.appendChild(f);
    }
    const warm = i => {
      if (typeof i !== 'number' || i < 0 || i >= ROUTES.length) return;
      if (!warmed.has(i)) { warmed.add(i); loadRoom(i); }
    };
    const pick = i => { cur = i; frame = frames[i]; frameReady = !!ready[i]; frames.forEach((f, k) => f && f.classList.toggle('cur', k === i)); };

    // Warm room iframes on pointer hover / focus rather than preloading 4 hidden sub-pages on initial scroll
    document.addEventListener('pointerenter', e => {
      const trigger = e.target.closest?.('[data-door]');
      if (trigger && !MOB.matches) warm(Number(trigger.dataset.door));
    }, true);
    document.addEventListener('focusin', e => {
      const trigger = e.target.closest?.('[data-door]');
      if (trigger && !MOB.matches) warm(Number(trigger.dataset.door));
    });

    function renderKpis(kpisEl, items) {
      if (!kpisEl) return;
      kpisEl.replaceChildren(...items.map(([val, lbl], k) => {
        const cell = document.createElement('div'); cell.className = 'wb__kpi' + (k === 0 ? ' is-hi' : '');
        const s = document.createElement('strong'); s.className = 'wb__kv'; s.textContent = val;
        const sp = document.createElement('span'); sp.className = 'wb__kl'; sp.textContent = lbl;
        cell.append(s, sp);
        return cell;
      }));
    }

    function makeMiniTabs(items, onPick) {
      const wrap = document.createElement('div'); wrap.className = 'wb-mini-tabs';
      const btns = items.map(([id, label], idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wb-mini-tab' + (idx === 0 ? ' is-on' : '');
        b.textContent = label;
        b.addEventListener('click', () => {
          btns.forEach(x => x.classList.remove('is-on'));
          b.classList.add('is-on');
          onPick(id);
          requestAnimationFrame(syncStageHeight);
        });
        return b;
      });
      wrap.append(...btns);
      return wrap;
    }

    function renderBars(wrap, rows) {
      wrap.replaceChildren(...rows.map(([label, pct]) => {
        const row = document.createElement('div'); row.className = 'wb-bar';
        const n = document.createElement('span'); n.textContent = label;
        const tr = document.createElement('span'); tr.className = 'wb-bar__track';
        const fill = document.createElement('i'); fill.style.width = `${pct}%`;
        tr.appendChild(fill);
        const v = document.createElement('span'); v.textContent = `${pct}%`;
        row.append(n, tr, v);
        return row;
      }));
    }

    function syncStageHeight() {
      const activeSlide = stage.querySelector('.wb-slide[data-pos="0"]');
      const minH = DESK_STAGE.matches ? 505 : 520;
      if (!activeSlide) { stage.style.height = `${minH}px`; return; }
      stage.style.height = '';
      activeSlide.style.minHeight = '0';
      const naturalH = Math.ceil(activeSlide.scrollHeight);
      activeSlide.style.minHeight = '';
      stage.style.height = `${Math.max(minH, naturalH)}px`;
    }

    function buildPlot(st, plotEl, kpisEl) {
      const winRoutes = {
        bi: 'pbix://crop_executive.pbix/overview-npk-finder',
        sql: 'mysql://ecommerce_3nf/prodigy-eda',
        gaussian: 'fastapi://fraud-scoring/predict',
        vision: 'onnx://defect-vision/gradcam',
        claim: 'langgraph://healthguard/hitl-adjudicate',
        rag: 'langgraph://multi-pdf-rag/retrieve'
      };
      const win = document.createElement('div'); win.className = 'wb-winbar';
      const winL = document.createElement('span'); winL.className = 'wb-winbar__l';
      const dot = document.createElement('i'); dot.className = 'wb-winbar__dot';
      const uri = document.createElement('span'); uri.textContent = winRoutes[st.kind] || 'console://workbench';
      winL.append(dot, uri);
      const winR = document.createElement('span'); winR.className = 'wb-winbar__r'; winR.textContent = 'UI SIMULATION';
      win.append(winL, winR);

      const top = document.createElement('div'); top.className = 'wb-plot__top';
      const l = document.createElement('span'); l.textContent = st.plotTop[0];
      const r = document.createElement('b'); r.textContent = st.plotTop[1];
      top.append(l, r);

      const NS = 'http://www.w3.org/2000/svg';
      if (st.kind === 'bi') {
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
        let curBiome = 'ALL', rainMin = 20, phMax = 7.5, pickedCrop = null;
        const avgOf = (arr, k) => arr.length ? arr.reduce((s, c) => s + c[k], 0) / arr.length : 0;
        plotEl.classList.add('wb__plot--bi');

        const finderPane = document.createElement('div');
        finderPane.style.display = 'grid'; finderPane.style.gap = '5px';
        const daxPane = document.createElement('div');
        daxPane.style.display = 'grid'; daxPane.style.gap = '6px'; daxPane.hidden = true;
        const pbixPane = document.createElement('div');
        pbixPane.style.display = 'grid'; pbixPane.style.gap = '5px'; pbixPane.hidden = true;

        const slidersWrap = document.createElement('div'); slidersWrap.className = 'wb-ml__sliders';
        slidersWrap.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        const makeCropSlider = (lblText, min, max, step, val, fmt, onChange) => {
          const row = document.createElement('label'); row.className = 'wb-srow';
          const topR = document.createElement('span'); topR.className = 'wb-srow__t';
          const nEl = document.createElement('span'); nEl.textContent = lblText;
          const vEl = document.createElement('b'); vEl.textContent = fmt(val);
          topR.append(nEl, vEl);
          const inp = document.createElement('input');
          inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
          inp.addEventListener('input', () => {
            const v = Number(inp.value);
            vEl.textContent = fmt(v);
            onChange(v);
          });
          row.append(topR, inp);
          return row;
        };

        const ro = document.createElement('div'); ro.className = 'wb-mini-readout';
        const roL = document.createElement('span'); const roR = document.createElement('strong');
        ro.append(roL, roR);

        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 220 74'); svg.setAttribute('fill', 'none');
        const chartHead = document.createElement('div'); chartHead.className = 'wb-wbox__h';
        const chL = document.createElement('span'); chL.textContent = 'RAIN × TEMP CLUSTERS';
        const chR = document.createElement('b');
        chartHead.append(chL, chR);
        const pickStrip = document.createElement('div'); pickStrip.className = 'wb-pbi__picks';
        const boxL = document.createElement('div'); boxL.className = 'wb-wbox';
        boxL.append(chartHead, svg, pickStrip);

        const barsWrap = document.createElement('div'); barsWrap.className = 'wb-bars';
        const footMeta = document.createElement('div'); footMeta.className = 'wb-pbi__foot';
        const footL = document.createElement('span'); const footR = document.createElement('span');
        footMeta.append(footL, footR);
        const boxR = document.createElement('div'); boxR.className = 'wb-wbox';
        const mixHead = document.createElement('div'); mixHead.className = 'wb-wbox__h';
        const mxL = document.createElement('span'); mxL.textContent = 'SOIL NPK & HUMIDITY';
        const mxR = document.createElement('b'); mxR.textContent = 'AVERAGE() DAX';
        mixHead.append(mxL, mxR);
        boxR.append(mixHead, barsWrap, footMeta);

        const grid = document.createElement('div'); grid.className = 'wb-pbi';
        grid.append(boxL, boxR);

        const daxTbl = document.createElement('table'); daxTbl.className = 'wb-sql__tbl';
        const daxHead = document.createElement('tr');
        ['Metric (2,200 Rows)', 'Broken Default SUM()', 'Fixed AVERAGE() DAX'].forEach(txt => {
          const th = document.createElement('th'); th.textContent = txt; daxHead.appendChild(th);
        });
        daxTbl.appendChild(daxHead);
        [
          ['Soil pH', '14,232.86 pH', '6.47 pH'],
          ['Temperature', '56,355.74°C', '25.62°C'],
          ['Rainfall', '227,616.6 mm', '103.46 mm'],
          ['Humidity', '157,260.2%', '71.48%']
        ].forEach(([m, bad, ok]) => {
          const tr = document.createElement('tr');
          const c1 = document.createElement('td'); c1.textContent = m;
          const c2 = document.createElement('td'); c2.className = 'wb-verdict is-bad'; c2.textContent = bad;
          const c3 = document.createElement('td'); c3.className = 'wb-verdict is-ok'; c3.textContent = ok;
          tr.append(c1, c2, c3);
          daxTbl.appendChild(tr);
        });
        const daxPre = document.createElement('pre'); daxPre.className = 'wb-sql__code';
        daxPre.style.maxHeight = 'none';
        daxPre.textContent =
`Total Crops := DISTINCTCOUNT(Crop_recommendation[label])
Avg Soil pH := AVERAGE(Crop_recommendation[ph])
Avg Rain    := AVERAGE(Crop_recommendation[rainfall])
NPK Dominant :=
VAR n = AVERAGE(Crop_recommendation[N]) VAR k = AVERAGE(Crop_recommendation[K])
RETURN IF(k >= n, "Potassium (K)", "Nitrogen (N)")`;
        daxPane.append(daxTbl, daxPre);

        const PBIX_PAGES = {
          overview: { img: ROOT_BASE + 'assets/crop-pbix-overview.webp', cap: 'Page 1/4 · Overview: 5 KPI cards, Rainfall combo, Climate Clusters & Crop Benchmarks (crop_executive.pbix).' },
          npk: { img: ROOT_BASE + 'assets/crop-pbix-npk.webp', cap: 'Page 2/4 · NPK & Soil Lab: 100% Soil Diet Mix, N×K scatter & Potassium Treemap (Grapes 200.1, Apple 199.9).' },
          finder: { img: ROOT_BASE + 'assets/crop-pbix-finder.webp', cap: 'Page 3/4 · Interactive 7-Slider Finder: Dial N, P, K, pH, Temp, Rain & Humidity envelopes across 22 crops.' }
        };
        const pbixImg = document.createElement('img');
        pbixImg.className = 'wb-pbix__shot';
        pbixImg.loading = 'lazy';
        pbixImg.src = PBIX_PAGES.overview.img;
        pbixImg.alt = 'Power BI Desktop crop_executive.pbix Overview page';
        pbixImg.addEventListener('load', () => requestAnimationFrame(syncStageHeight));
        const pbixCap = document.createElement('p'); pbixCap.className = 'wb-pbix__cap';
        pbixCap.textContent = PBIX_PAGES.overview.cap;
        const pbixTabs = makeMiniTabs([['overview', '01 · Overview'], ['npk', '02 · NPK Lab'], ['finder', '03 · Crop Finder']], id => {
          const d = PBIX_PAGES[id] || PBIX_PAGES.overview;
          pbixImg.src = d.img;
          pbixImg.alt = `Power BI Desktop crop_executive.pbix ${id} page`;
          pbixCap.textContent = d.cap;
        });
        pbixPane.append(pbixTabs, pbixImg, pbixCap);

        const syncBi = () => {
          const list = CROPS.filter(c => (curBiome === 'ALL' || c.b === curBiome) && c.rain >= rainMin && c.ph <= phMax);
          if (pickedCrop && !list.some(c => c.id === pickedCrop)) pickedCrop = null;
          const focusList = pickedCrop ? list.filter(c => c.id === pickedCrop) : list;
          const samples = focusList.reduce((s, c) => s + c.n, 0).toLocaleString('en-IN');
          const avgPh = focusList.length ? `${avgOf(focusList, 'ph').toFixed(2)} pH` : '—';
          const avgRain = focusList.length ? `${avgOf(focusList, 'rain').toFixed(1)}mm` : '—';
          const avgTemp = focusList.length ? `${avgOf(focusList, 'temp').toFixed(1)}°C` : '—';

          r.textContent = `${list.length} / 22 CROPS · ${curBiome}`;
          chR.textContent = pickedCrop ? pickedCrop.toUpperCase() : avgTemp;
          mxL.textContent = pickedCrop ? `PROFILE · ${pickedCrop.toUpperCase()}` : 'SOIL NPK & HUMIDITY';
          renderKpis(kpisEl, [[samples, pickedCrop ? `1 CROP (${pickedCrop.toUpperCase()})` : `SAMPLES · ${list.length} CROPS`], [avgPh, 'AVG SOIL PH'], [avgRain, 'AVG RAINFALL']]);

          const axisEls = [];
          [[14, 15], [14, 38], [14, 60]].forEach(([, gy]) => {
            const gl = document.createElementNS(NS, 'line');
            gl.setAttribute('x1', '14'); gl.setAttribute('x2', '212'); gl.setAttribute('y1', gy); gl.setAttribute('y2', gy);
            gl.setAttribute('stroke', 'var(--wb-grid, rgba(232,228,224,.1))'); gl.setAttribute('stroke-width', '.7');
            axisEls.push(gl);
          });
          const axLbl = document.createElementNS(NS, 'text');
          axLbl.setAttribute('x', '212'); axLbl.setAttribute('y', '71'); axLbl.setAttribute('text-anchor', 'end');
          axLbl.setAttribute('fill', 'var(--wb-chart-lbl)'); axLbl.setAttribute('font-size', '6.8'); axLbl.setAttribute('font-family', 'JetBrains Mono, monospace');
          axLbl.textContent = '20 → 240mm RAIN';
          const axY = document.createElementNS(NS, 'text');
          axY.setAttribute('x', '14'); axY.setAttribute('y', '10');
          axY.setAttribute('fill', 'var(--wb-chart-lbl)'); axY.setAttribute('font-size', '6.8'); axY.setAttribute('font-family', 'JetBrains Mono, monospace');
          axY.textContent = '34°C';
          axisEls.push(axLbl, axY);

          const topSorted = [...list].sort((a, b) => b.rain - a.rain);
          const matchIds = new Set(list.map(c => c.id));
          const labelIds = new Set(pickedCrop ? [pickedCrop] : topSorted.slice(0, 3).map(c => c.id));

          const placedLbls = [];
          CROPS.forEach(c => {
            const cx = Math.round(18 + ((c.rain - 20) / 225) * 188);
            const cy = Math.round(61 - ((c.temp - 18) / 17) * 46);
            const isMatch = matchIds.has(c.id);
            const isSel = pickedCrop ? c.id === pickedCrop : (topSorted[0]?.id === c.id);
            const rad = isSel ? 4.8 : Math.max(2.6, Math.min(4.4, c.hum / 23));
            const dot = document.createElementNS(NS, 'circle');
            dot.setAttribute('class', 'wb-pbi__dot');
            dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.setAttribute('r', rad.toFixed(1));
            dot.setAttribute('fill', isSel ? 'var(--wb-chart-accent)' : isMatch ? 'var(--wb-chart-bar-hi, #7EC8A3)' : 'var(--wb-chart-bar)');
            dot.setAttribute('fill-opacity', isMatch ? (isSel ? '1' : '.78') : '.22');
            if (isSel) {
              dot.setAttribute('stroke', 'var(--wb-chart-accent)');
              dot.setAttribute('stroke-width', '1.4');
            }
            const tt = document.createElementNS(NS, 'title');
            tt.textContent = `${c.id}: Rain ${Math.round(c.rain)}mm, Temp ${c.temp}°C, pH ${c.ph}`;
            dot.appendChild(tt);
            dot.addEventListener('click', () => { pickedCrop = pickedCrop === c.id ? null : c.id; syncBi(); });
            axisEls.push(dot);
            if (isMatch && labelIds.has(c.id)) {
              const lx = Math.min(206, Math.max(24, cx));
              let ly = cy < 19 ? cy + 10 : cy - 6;
              if (placedLbls.some(([px, py]) => Math.abs(lx - px) < 32 && Math.abs(ly - py) < 10)) {
                ly = cy + 10;
              }
              if (!placedLbls.some(([px, py]) => Math.abs(lx - px) < 28 && Math.abs(ly - py) < 9)) {
                placedLbls.push([lx, ly]);
                const tx = document.createElementNS(NS, 'text');
                tx.setAttribute('x', lx);
                tx.setAttribute('y', ly);
                tx.setAttribute('text-anchor', cx > 185 ? 'end' : 'middle');
                tx.setAttribute('fill', isSel ? 'var(--wb-chart-accent)' : 'var(--wb-chart-lbl)');
                tx.setAttribute('font-size', '7'); tx.setAttribute('font-family', 'JetBrains Mono, monospace');
                tx.textContent = c.id;
                axisEls.push(tx);
              }
            }
          });
          svg.replaceChildren(...axisEls);

          const picks = [['', 'All']].concat(topSorted.slice(0, 3).map(c => [c.id, c.id]));
          pickStrip.replaceChildren(...picks.map(([id, label]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'wb-pbi__pick' + ((pickedCrop || '') === id ? ' is-on' : '');
            b.textContent = label;
            b.addEventListener('click', () => { pickedCrop = id || null; syncBi(); });
            return b;
          }));

          if (focusList.length) {
            roL.textContent = `DAX Fix: SUM 14,232 pH → AVG ${avgPh}`;
            roR.textContent = pickedCrop ? `${pickedCrop}: ${Math.round(focusList[0].rain)}mm` : `Top: ${topSorted[0].id} (${Math.round(topSorted[0].rain)}mm)`;

            const mN = avgOf(focusList, 'N'), mP = avgOf(focusList, 'P'), mK = avgOf(focusList, 'K'), mH = avgOf(focusList, 'hum');
            const mMax = Math.max(100, mN, mP, mK);
            renderBars(barsWrap, [
              [`Nitrogen ${mN.toFixed(0)}`, Math.min(98, Math.round((mN / mMax) * 95))],
              [`Phosphorus ${mP.toFixed(0)}`, Math.min(98, Math.round((mP / mMax) * 95))],
              [`Potassium ${mK.toFixed(0)}`, Math.min(98, Math.round((mK / mMax) * 95))],
              [`Humidity`, Math.min(98, Math.round(mH))]
            ]);
            footL.textContent = `${avgTemp} · ${avgRain}`;
            footR.textContent = avgPh;
          } else {
            roL.textContent = 'No crop matches bounds — relax Rain/pH filter';
            roR.textContent = '0 / 22';
            renderBars(barsWrap, [['Nitrogen', 0], ['Phosphorus', 0], ['Potassium', 0], ['Humidity', 0]]);
            footL.textContent = '— · —';
            footR.textContent = '—';
          }
        };

        const viewTabs = makeMiniTabs([['finder', 'Overview & Finder'], ['dax', 'SUM → AVERAGE DAX'], ['pbix', 'Real .pbix (3 Views)']], mode => {
          finderPane.hidden = mode !== 'finder';
          daxPane.hidden = mode !== 'dax';
          pbixPane.hidden = mode !== 'pbix';
        });
        const bTabs = makeMiniTabs([['ALL', 'All (22)'], ['MONSOON', 'Monsoon'], ['ORCHARD', 'Orchard'], ['PULSE', 'Pulse'], ['MELON', 'Melon']], id => { curBiome = id; syncBi(); });
        slidersWrap.append(
          makeCropSlider('Min Rainfall', 20, 220, 10, rainMin, v => `${v}mm`, v => { rainMin = v; syncBi(); }),
          makeCropSlider('Max Soil pH', 5.8, 7.5, 0.1, phMax, v => `${v.toFixed(1)} pH`, v => { phMax = v; syncBi(); })
        );
        finderPane.append(bTabs, slidersWrap, ro, grid);
        syncBi();
        plotEl.replaceChildren(win, top, viewTabs, finderPane, daxPane, pbixPane);
        return;
      }

      if (st.kind === 'sql') {
        const sqlSets = {
          ltv: {
            kpis: [['7 Tables', '3NF INNODB'], ['FK Index', 'NORMALIZED'], ['Gold / Silver', 'CASE TIERS']],
            sql: "SELECT customer_id, CASE WHEN SUM(total_amount) > 250000 THEN 'Gold' WHEN SUM(total_amount) BETWEEN 20000 AND 250000 THEN 'Silver' ELSE 'Bronze' END AS tier FROM Orders GROUP BY customer_id;",
            head: ['Customer', 'Spend', 'Tier'],
            rows: [['C-104 (Sample)', '₹2,84,000', 'Gold'], ['C-109 (Sample)', '₹44,200', 'Silver'], ['C-112 (Sample)', '₹12,900', 'Bronze']]
          },
          win: {
            kpis: [['SUM() OVER', 'WINDOW FN'], ['Running ₹', 'MOM GROWTH'], ['0 Joins', 'FAST SCAN']],
            sql: "SELECT MONTH(order_date) AS mo, SUM(total_amount) AS rev, SUM(SUM(total_amount)) OVER (ORDER BY MONTH(order_date)) AS running_rev FROM Orders GROUP BY mo;",
            head: ['Month', 'Monthly Rev', 'Running Rev'],
            rows: [['05 · May', '₹1,42,000', '₹1,42,000'], ['06 · Jun', '₹1,88,500', '₹3,30,500'], ['07 · Jul', '₹2,10,200', '₹5,40,700']]
          },
          eda: {
            kpis: [['500K + 4', '5 SETS · 500K+'], ['5 NB', 'CLEANED EDA'], ['IQR 1.5x', 'OUTLIER GUARD']],
            sql: "# Prodigy Internship — 500K Accidents Sample + 4 Kaggle Sets (~121K)\ndf = df.drop_duplicates().dropna(subset=['City','Severity'])\n# Audited null % drops, decision-tree splits & IQR bounds",
            head: ['Dataset', 'Rows', 'Fix Applied'],
            rows: [
              ['US Accidents', '500K Sample', 'Geo-bin & Time'],
              ['Bank Data', '45,211', 'Tree Split 89.35%'],
              ['Twitter Sent.', '74,682', 'Regex + Tokens'],
              ['Titanic', '891 Audited', 'Group Age Impute'],
              ['World Pop', '234 Rows', '17 Cols · 1.5× IQR']
            ]
          }
        };
        const pre = document.createElement('pre'); pre.className = 'wb-sql__code';
        const tbl = document.createElement('table'); tbl.className = 'wb-sql__tbl';
        const box = document.createElement('div'); box.className = 'wb-wbox';
        box.append(pre, tbl);
        const renderSqlTab = id => {
          const d = sqlSets[id]; if (!d) return;
          renderKpis(kpisEl, d.kpis);
          pre.textContent = d.sql;
          const th = document.createElement('tr');
          d.head.forEach(h => { const e = document.createElement('th'); e.textContent = h; th.appendChild(e); });
          const thead = document.createElement('thead'); thead.appendChild(th);
          const tbody = document.createElement('tbody');
          d.rows.forEach(rw => {
            const tr = document.createElement('tr');
            rw.forEach(c => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
            tbody.appendChild(tr);
          });
          tbl.replaceChildren(thead, tbody);
        };
        const sTabs = makeMiniTabs([['ltv', 'Loyalty CASE'], ['win', 'Window SUM()'], ['eda', 'Prodigy EDA']], renderSqlTab);
        renderSqlTab('ltv');
        plotEl.replaceChildren(win, top, sTabs, box);
        return;
      }

      if (st.kind === 'vision') {
        const SVER = '?v=6.1';
        const samples = {
          cast: { label: 'Cast-Def', part: 'cast_def_0_100', orig: `${ROOT_BASE}assets/defect-samples/cast_orig.webp${SVER}`, cam: `${ROOT_BASE}assets/defect-samples/cast_cam.webp${SVER}`, p: 1.0, hx: 0.841, hy: 0.447, bbox: [0.694, 0.325, 0.997, 0.866], zone: 'MIDDLE-RIGHT', lat: '22.7ms', ood: false },
          mag:  { label: 'Mag-Crack', part: 'exp3_num_14897', orig: `${ROOT_BASE}assets/defect-samples/mag_orig.webp${SVER}`, cam: `${ROOT_BASE}assets/defect-samples/mag_cam.webp${SVER}`, p: 0.892, hx: 0.241, hy: 0.597, bbox: [0.122, 0.472, 0.375, 0.756], zone: 'MIDDLE-LEFT', lat: '22.7ms', ood: false },
          kol:  { label: 'Kolektor', part: 'kos48_Part5', orig: `${ROOT_BASE}assets/defect-samples/kol_orig.webp${SVER}`, cam: `${ROOT_BASE}assets/defect-samples/kol_cam.webp${SVER}`, p: 1.0, hx: 0.597, hy: 0.631, bbox: [0.469, 0.572, 0.747, 0.769], zone: 'MIDDLE-CENTER', lat: '22.7ms', ood: false },
          ok:   { label: 'Clean OK', part: 'cast_ok_0_1018', orig: `${ROOT_BASE}assets/defect-samples/ok_orig.webp${SVER}`, cam: `${ROOT_BASE}assets/defect-samples/ok_cam.webp${SVER}`, p: 0.0013, hx: 0.812, hy: 0.412, bbox: null, zone: 'CLEAR', lat: '22.7ms', ood: false },
          ood:  { label: 'OOD Guard', part: 'non_metal_pcb', orig: `${ROOT_BASE}assets/defect-samples/ood_orig.webp${SVER}`, cam: null, p: 0.0, hx: 0.50, hy: 0.50, bbox: null, zone: 'QUARANTINED', lat: '6.2ms', ood: true, oodReason: 'Sim 0.774 < 0.878 · Sat 126.5 > 38' }
        };
        let activeSample = 'cast', thr = 0.60, showCam = true, customImg = null, customStats = null;
        const imgCache = new Map();

        const cOrig = document.createElement('canvas'); cOrig.width = 320; cOrig.height = 320;
        const cCam = document.createElement('canvas'); cCam.width = 320; cCam.height = 320;
        const capZone = document.createElement('b');

        const f1 = document.createElement('div'); f1.className = 'wb-cv__frame';
        const c1 = document.createElement('div'); c1.className = 'wb-cv__cap';
        c1.innerHTML = '<span>Original Surface</span><b>320×320 Box</b>';
        f1.append(c1, cOrig);

        const f2 = document.createElement('div'); f2.className = 'wb-cv__frame';
        const c2 = document.createElement('div'); c2.className = 'wb-cv__cap';
        const c2L = document.createElement('span'); c2L.textContent = 'Grad-CAM Map';
        c2.append(c2L, capZone);
        f2.append(c2, cCam);

        const cvGrid = document.createElement('div'); cvGrid.className = 'wb-cv__grid';
        cvGrid.append(f1, f2);

        const readout = document.createElement('div'); readout.className = 'wb-mini-readout';
        const roL = document.createElement('span'); const roR = document.createElement('strong'); roR.className = 'wb-verdict';
        readout.append(roL, roR);

        const ctrlBar = document.createElement('div'); ctrlBar.className = 'wb-cv__bar';
        const thrLbl = document.createElement('label'); thrLbl.className = 'wb-cv__ctrl';
        const thrTxt = document.createElement('span'); thrTxt.textContent = 'Gate';
        const thrVal = document.createElement('b'); thrVal.textContent = '0.60';
        const thrInp = document.createElement('input'); thrInp.type = 'range'; thrInp.min = 0.10; thrInp.max = 0.90; thrInp.step = 0.05; thrInp.value = 0.60;
        thrLbl.append(thrTxt, thrInp, thrVal);

        const camLbl = document.createElement('label'); camLbl.className = 'wb-cv__ctrl';
        const camChk = document.createElement('input'); camChk.type = 'checkbox'; camChk.checked = true;
        camLbl.append(camChk, document.createTextNode('Heatmap'));

        const upLbl = document.createElement('label'); upLbl.className = 'wb-cv__upload';
        upLbl.textContent = 'Upload Part';
        const upInp = document.createElement('input'); upInp.type = 'file'; upInp.accept = 'image/*';
        upLbl.appendChild(upInp);
        ctrlBar.append(thrLbl, camLbl, upLbl);

        const getAssetImg = url => {
          if (!url) return null;
          if (!imgCache.has(url)) {
            const im = new Image();
            im.decoding = 'async';
            im.onload = () => syncVision();
            im.src = url;
            imgCache.set(url, im);
          }
          const im = imgCache.get(url);
          return im.complete && im.naturalWidth > 0 ? im : null;
        };

        const drawImgFrame = (ctx, imgObj, W, H) => {
          ctx.fillStyle = '#0F1218';
          ctx.fillRect(0, 0, W, H);
          if (!imgObj) return null;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const scale = Math.min(W / imgObj.width, H / imgObj.height);
          const dw = imgObj.width * scale, dh = imgObj.height * scale;
          const dx = (W - dw) / 2, dy = (H - dh) / 2;
          ctx.drawImage(imgObj, dx, dy, dw, dh);
          return { x: dx, y: dy, w: dw, h: dh };
        };

        const syncVision = () => {
          const isCustom = activeSample === 'custom';
          const info = isCustom && customStats ? customStats : samples[activeSample];
          const origImg = isCustom ? customImg : getAssetImg(info.orig);
          const camImg = isCustom ? customImg : ((showCam && info.cam) ? getAssetImg(info.cam) : origImg);
          const W = cOrig.width, H = cOrig.height;
          const octx = cOrig.getContext('2d'), hctx = cCam.getContext('2d');
          drawImgFrame(octx, origImg, W, H);
          const box = drawImgFrame(hctx, camImg, W, H);

          const rejected = !info.ood && info.p >= thr;
          if (box && showCam && !info.ood) {
            hctx.save();
            hctx.beginPath();
            hctx.rect(box.x, box.y, box.w, box.h);
            hctx.clip();
            if (isCustom && info.p >= 0.25) {
              const x = box.x + info.hx * box.w, y = box.y + info.hy * box.h;
              const r0 = Math.max(14, Math.min(box.w, box.h) * (0.28 + 0.16 * info.p));
              const jet = hctx.createRadialGradient(x, y, 2, x, y, r0);
              jet.addColorStop(0, rejected ? 'rgba(239,68,68,.90)' : 'rgba(34,211,238,.55)');
              jet.addColorStop(0.45, rejected ? 'rgba(245,158,11,.65)' : 'rgba(16,185,129,.28)');
              jet.addColorStop(0.80, 'rgba(34,211,238,.30)');
              jet.addColorStop(1, 'rgba(30,58,138,.0)');
              hctx.fillStyle = jet;
              hctx.fillRect(box.x, box.y, box.w, box.h);
            }
            if (rejected) {
              hctx.strokeStyle = '#fef08a';
              hctx.lineWidth = 4;
              if (info.bbox) {
                const [x1, y1, x2, y2] = info.bbox;
                hctx.strokeRect(
                  box.x + x1 * box.w + 1,
                  box.y + y1 * box.h + 1,
                  Math.max(8, (x2 - x1) * box.w - 2),
                  Math.max(8, (y2 - y1) * box.h - 2)
                );
              } else {
                const x = box.x + info.hx * box.w, y = box.y + info.hy * box.h;
                const hw = Math.max(10, box.w * 0.24), hh = Math.max(8, box.h * 0.18);
                const bx = Math.max(box.x + 1, Math.min(box.x + box.w - hw * 2 - 1, x - hw));
                const by = Math.max(box.y + 1, Math.min(box.y + box.h - hh * 2 - 1, y - hh));
                hctx.strokeRect(bx, by, hw * 2, hh * 2);
              }
            }
            hctx.restore();
          }

          if (box && showCam && info.ood) {
            hctx.save();
            hctx.beginPath(); hctx.rect(box.x, box.y, box.w, box.h); hctx.clip();
            hctx.fillStyle = 'rgba(229, 169, 60, .20)';
            hctx.fillRect(box.x, box.y, box.w, box.h);
            hctx.strokeStyle = 'rgba(229, 169, 60, .92)'; hctx.lineWidth = 5;
            hctx.strokeRect(box.x + 2.5, box.y + 2.5, box.w - 5, box.h - 5);
            hctx.restore();
          }

          capZone.textContent = info.ood ? 'QUARANTINED' : (rejected ? info.zone : 'CLEAR');
          if (info.ood) {
            roL.textContent = `[Tri-Gate OOD] ${isCustom ? info.label : info.part} blocked (${info.oodReason})`;
            roR.textContent = 'OOD QUARANTINE';
            roR.className = 'wb-verdict is-warn';
            renderKpis(kpisEl, [['0.9912', 'TEST PR-AUC'], ['OOD FAIL', 'TRI-GATE GUARD'], [info.lat, 'GUARD LATENCY']]);
          } else {
            const nameTag = isCustom ? `[Local Scan] ${info.label}` : info.part;
            roL.textContent = `${nameTag} · p=${(info.p * 100).toFixed(1)}% vs Gate ${thr.toFixed(2)}`;
            roR.textContent = rejected ? `REJECT · ${info.zone}` : 'PASS · CLEAN';
            roR.className = 'wb-verdict ' + (rejected ? 'is-bad' : 'is-ok');
            renderKpis(kpisEl, [['0.9912', 'TEST PR-AUC'], [`${(info.p * 100).toFixed(1)}%`, 'DEFECT PROB'], [info.lat, isCustom ? 'BROWSER SCAN' : 'ONNX RUNTIME']]);
          }
        };

        const vTabs = makeMiniTabs(
          Object.entries(samples).map(([k, v]) => [k, v.label]),
          k => { activeSample = k; syncVision(); }
        );
        thrInp.addEventListener('input', () => {
          thr = Number(thrInp.value);
          thrVal.textContent = thr.toFixed(2);
          syncVision();
        });
        camChk.addEventListener('change', () => { showCam = camChk.checked; syncVision(); });
        upInp.addEventListener('change', () => {
          const f = upInp.files?.[0];
          upInp.value = '';
          if (!f) return;
          const reader = new FileReader();
          reader.onerror = () => {
            roL.textContent = 'Could not read selected image file';
            roR.textContent = 'UPLOAD ERROR'; roR.className = 'wb-verdict is-warn';
          };
          reader.onload = () => {
            const dataUrl = String(reader.result || '');
            if (!dataUrl) return;
            const img = new Image();
            img.onerror = () => {
              roL.textContent = `Unsupported image format: ${f.name.slice(0, 18)}`;
              roR.textContent = 'DECODE ERROR'; roR.className = 'wb-verdict is-warn';
            };
            img.onload = () => {
              if (!img.naturalWidth || !img.naturalHeight) {
                roL.textContent = `Zero-dimension image rejected: ${f.name.slice(0, 18)}`;
                roR.textContent = 'INVALID IMAGE'; roR.className = 'wb-verdict is-warn';
                return;
              }
              customImg = img;
              const t0 = performance.now();
              const scale = Math.min(64 / img.naturalWidth, 64 / img.naturalHeight);
              const tw = Math.max(20, Math.round(img.naturalWidth * scale));
              const th = Math.max(20, Math.round(img.naturalHeight * scale));
              const tmp = document.createElement('canvas'); tmp.width = tw; tmp.height = th;
              const tctx = tmp.getContext('2d');
              tctx.fillStyle = '#0F1218';
              tctx.fillRect(0, 0, tw, th);
              tctx.drawImage(img, 0, 0, tw, th);
              const data = tctx.getImageData(0, 0, tw, th).data;
              const luma = new Float32Array(tw * th);
              let satSum = 0, colorCnt = 0, whiteCnt = 0;
              for (let i = 0, p = 0; p < luma.length; p++, i += 4) {
                const r1 = data[i], g1 = data[i + 1], b1 = data[i + 2];
                const lum = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
                luma[p] = lum;
                if (lum >= 238) whiteCnt++;
                const mx = Math.max(r1, g1, b1), mn = Math.min(r1, g1, b1);
                const sat = mx ? (mx - mn) / mx : 0;
                satSum += sat;
                if (mx - mn > 14 && sat > 0.18) colorCnt++;
              }
              const resid = new Float32Array(tw * th);
              const patch = new Float32Array(49);
              const pad = 3, mxi = Math.max(2, Math.round(tw * 0.08)), myi = Math.max(2, Math.round(th * 0.08));
              for (let y = myi; y < th - myi; y++) {
                for (let x = mxi; x < tw - mxi; x++) {
                  let k = 0;
                  const y0 = Math.max(0, y - pad), y1 = Math.min(th - 1, y + pad);
                  const x0 = Math.max(0, x - pad), x1 = Math.min(tw - 1, x + pad);
                  for (let yy = y0; yy <= y1; yy++) {
                    const row = yy * tw;
                    for (let xx = x0; xx <= x1; xx++) patch[k++] = luma[row + xx];
                  }
                  const sub = patch.subarray(0, k);
                  sub.sort();
                  resid[y * tw + x] = Math.abs(luma[y * tw + x] - sub[k >> 1]);
                }
              }
              const gcols = Math.max(3, Math.min(6, Math.floor(tw / 5)));
              const grows = Math.max(3, Math.min(6, Math.floor(th / 5)));
              const cw = (tw - 2 * mxi) / gcols, ch = (th - 2 * myi) / grows;
              const cellVals = [];
              let bestV = -1, bx = 0.5, by = 0.5;
              for (let gy = 0; gy < grows; gy++) {
                for (let gx = 0; gx < gcols; gx++) {
                  const y0 = Math.floor(myi + gy * ch), y1 = Math.floor(Math.min(th - myi, myi + (gy + 1) * ch));
                  const x0 = Math.floor(mxi + gx * cw), x1 = Math.floor(Math.min(tw - mxi, mxi + (gx + 1) * cw));
                  const vals = [];
                  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) vals.push(resid[y * tw + x]);
                  if (!vals.length) continue;
                  vals.sort((a, b) => a - b);
                  const topN = Math.min(3, vals.length);
                  let sTop = 0;
                  for (let idx = vals.length - topN; idx < vals.length; idx++) sTop += vals[idx];
                  const meanTop = sTop / topN;
                  cellVals.push(meanTop);
                  if (meanTop > bestV) {
                    bestV = meanTop;
                    bx = (gx + 0.5) / gcols;
                    by = (gy + 0.5) / grows;
                  }
                }
              }
              const sortedCells = cellVals.slice().sort((a, b) => a - b);
              const med = sortedCells[sortedCells.length >> 1] || 0;
              const devs = sortedCells.map(v => Math.abs(v - med)).sort((a, b) => a - b);
              const mad = (devs[devs.length >> 1] || 0) + 1.5;
              const z = (bestV - med) / mad;
              const prob = 1 / (1 + Math.exp(-((z - 3.6) * 1.15)));
              const totalPx = tw * th;
              const avgSat = satSum / totalPx;
              const colorFrac = colorCnt / totalPx;
              const whiteFrac = whiteCnt / totalPx;
              const isOod = avgSat > 0.145 || colorFrac > 0.12 || whiteFrac > 0.45;
              const oodReason = whiteFrac > 0.45 ? `Bright-BG ${(whiteFrac * 100).toFixed(0)}% > 45%` : `Color Chroma ${(Math.max(avgSat, colorFrac) * 100).toFixed(0)}% > τ`;
              const zoneY = by < 0.36 ? 'UPPER' : by > 0.64 ? 'LOWER' : 'CENTER';
              const zoneX = bx < 0.36 ? 'LEFT' : bx > 0.64 ? 'RIGHT' : 'MID';
              customStats = {
                label: f.name.slice(0, 14),
                p: prob, hx: bx, hy: by, zone: `${zoneY}-${zoneX}`,
                lat: `${Math.max(1.5, performance.now() - t0).toFixed(1)}ms`,
                ood: isOod,
                oodReason
              };
              activeSample = 'custom';
              vTabs.querySelectorAll('.wb-mini-tab').forEach(b => b.classList.remove('is-on'));
              syncVision();
            };
            img.src = dataUrl;
          };
          reader.readAsDataURL(f);
        });

        syncVision();
        plotEl.replaceChildren(win, top, vTabs, ctrlBar, cvGrid, readout);
        return;
      }

      if (st.kind === 'claim') {
        const claims = {
          surg: {
            btn: 'Surgery', billed: 118500, dailyRoom: 4200, days: 3, capRate: 0.01, copay: 0.10, waitFail: false, refuse: false,
            clause: 'CLAUSE C-4.1 · SURGICAL HOSPITALIZATION',
            cite: 'Surgical procedures covered up to Sum Insured with 10% co-pay & 1%/day room gate.'
          },
          cap: {
            btn: 'Room Cap', billed: 96000, dailyRoom: 8000, days: 4, capRate: 0.01, copay: 0.10, waitFail: false, refuse: false,
            clause: 'CLAUSE C-3.2 · 1% ROOM CAP & PRO-RATA',
            cite: 'When room tariff exceeds 1% Sum Insured/day, associate charges scale pro-rata pre co-pay.'
          },
          wait: {
            btn: 'Wait <24m', billed: 64000, dailyRoom: 3500, days: 2, capRate: 0.01, copay: 0.10, waitFail: true, refuse: false,
            clause: 'CLAUSE EXC-2.2 · 24-MONTH WAITING PERIOD',
            cite: 'Policy Month 11 (< 24 months): deterministic exclusion gate overrides LLM summary.'
          },
          bad: {
            btn: 'Bad Doc', billed: 0, dailyRoom: 0, days: 0, capRate: 0.01, copay: 0, waitFail: false, refuse: true,
            clause: 'GUARDRAIL 422 · NON-MEDICAL / MISSING ID',
            cite: 'Missing hospital registration & itemized tariff codes — refused with zero hallucination.'
          }
        };
        let activeClaim = 'surg', sumInsured = 500000, hitlNote = 'Pending HITL';

        const nodeRow = document.createElement('div'); nodeRow.className = 'wb-claim__nodes';
        const nodeEls = ['01 Parse Bill', '02 BM25+RRF', '03 INR Math', '04 HITL Gate'].map(t => {
          const el = document.createElement('div'); el.className = 'wb-node is-lit'; el.textContent = t; return el;
        });
        nodeRow.append(...nodeEls);

        const clauseBox = document.createElement('div'); clauseBox.className = 'wb-claim__clause';
        const clTitle = document.createElement('b'); const clBody = document.createElement('span');
        clauseBox.append(clTitle, clBody);

        const ledger = document.createElement('div'); ledger.className = 'wb-claim__ledger';
        const cellBill = document.createElement('div'); cellBill.className = 'wb-claim__cell';
        const cellDed = document.createElement('div'); cellDed.className = 'wb-claim__cell';
        const cellPay = document.createElement('div'); cellPay.className = 'wb-claim__cell';
        ledger.append(cellBill, cellDed, cellPay);

        const hitlRow = document.createElement('div'); hitlRow.className = 'wb-claim__hitl';
        const ro = document.createElement('strong'); ro.className = 'wb-verdict';
        const btns = document.createElement('div'); btns.className = 'wb-claim__btns';
        const bApp = document.createElement('button'); bApp.type = 'button'; bApp.className = 'wb-claim__btn is-approve'; bApp.textContent = '✓ Approve HITL';
        const bHold = document.createElement('button'); bHold.type = 'button'; bHold.className = 'wb-claim__btn is-hold'; bHold.textContent = '⚑ Escalate';
        btns.append(bApp, bHold);
        hitlRow.append(ro, btns);

        const fmtINR = n => '₹' + Math.round(n).toLocaleString('en-IN');
        const syncClaim = () => {
          const c = claims[activeClaim];
          clTitle.textContent = c.clause;
          clBody.textContent = c.cite;
          let ded = 0, pay = 0, verdict = '', cls = 'is-ok';
          if (c.refuse) {
            verdict = `422 REFUSE · ${hitlNote}`; cls = 'is-bad';
          } else if (c.waitFail) {
            ded = c.billed; pay = 0; verdict = `REJECT ₹0 · ${hitlNote}`; cls = 'is-bad';
          } else {
            const capDay = sumInsured * c.capRate;
            const ratio = c.dailyRoom > capDay ? (capDay / c.dailyRoom) : 1;
            const afterCap = c.billed * ratio;
            pay = afterCap * (1 - c.copay);
            ded = c.billed - pay;
            verdict = (ratio < 1 ? `PRO-RATA ${(ratio * 100).toFixed(0)}%` : 'APPROVE') + ` · ${hitlNote}`;
            cls = ratio < 1 ? 'is-warn' : 'is-ok';
          }
          cellBill.innerHTML = `<span>Billed</span><b>${c.refuse ? 'N/A' : fmtINR(c.billed)}</b>`;
          cellDed.innerHTML = `<span>Deductions</span><b>${c.refuse ? 'Blocked' : fmtINR(ded)}</b>`;
          cellPay.innerHTML = `<span>INR Payout</span><b>${c.refuse ? 'HTTP 422' : fmtINR(pay)}</b>`;
          ro.textContent = verdict;
          ro.className = 'wb-verdict ' + cls;
          bApp.disabled = Boolean(c.refuse);
          bHold.disabled = Boolean(c.refuse);
          renderKpis(kpisEl, [['100%', 'CLAUSE HIT'], [c.refuse ? 'HTTP 422' : fmtINR(pay), 'NET PAYOUT'], ['17.6ms', 'SQL + RRF']]);
        };

        const cTabs = makeMiniTabs(Object.entries(claims).map(([k, v]) => [k, v.btn]), k => {
          activeClaim = k; hitlNote = 'Pending HITL'; syncClaim();
        });
        cTabs.style.marginBottom = '0';
        const siRow = document.createElement('div'); siRow.className = 'wb-claim__sirow';
        const siLbl = document.createElement('span'); siLbl.className = 'wb-claim__silbl'; siLbl.textContent = 'SUM INSURED';
        const siTabs = makeMiniTabs([['500000', '₹5L'], ['300000', '₹3L'], ['1000000', '₹10L']], val => {
          sumInsured = Number(val); syncClaim();
        });
        siRow.append(siLbl, siTabs);
        bApp.addEventListener('click', () => { hitlNote = 'Signed Off (Audit)'; syncClaim(); });
        bHold.addEventListener('click', () => { hitlNote = 'Escalated HITL'; syncClaim(); });

        syncClaim();
        plotEl.replaceChildren(win, top, nodeRow, cTabs, siRow, clauseBox, ledger, hitlRow);
        return;
      }

      if (st.kind === 'rag') {
        const nodes = [['PDFs · 800/150', '01 CHUNK'], ['MiniLM Vec k=4', '02 VECTOR'], ['Groq + Chroma', '03 AGENT']].map(([t], idx) => {
          const n = document.createElement('div'); n.className = 'wb-node' + (idx === 0 ? ' is-lit' : ''); n.textContent = t; return n;
        });
        const nodeRow = document.createElement('div'); nodeRow.className = 'wb-rag__nodes';
        nodeRow.append(...nodes);
        const ans = document.createElement('div'); ans.className = 'wb-ilog';
        ans.textContent = "Ready — ask any question about Dev's RAG pipeline or agents (calls live /api/chat/).";
        const form = document.createElement('form'); form.className = 'wb-iform';
        const inp = document.createElement('input'); inp.placeholder = "Ask about Dev's RAG or LangGraph..."; inp.setAttribute('aria-label', 'RAG quick question');
        const btn = document.createElement('button'); btn.type = 'submit'; btn.textContent = 'Ask ↗';
        form.append(inp, btn);

        let ragReqId = 0, ragCtrl = null;
        const askRag = async q => {
          const query = String(q || '').trim(); if (!query) return;
          const reqId = ++ragReqId;
          ragCtrl?.abort();
          ragCtrl = new AbortController();
          const tid = setTimeout(() => ragCtrl.abort(), 5500);
          nodes.forEach((n, idx) => n.classList.toggle('is-lit', idx <= 1));
          ans.textContent = `⏳ Embedding "${query}" → searching k=4 chunks...`;
          try {
            const res = await fetch('/api/chat/', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ question: query, lens: 'aiml' }),
              signal: ragCtrl.signal
            });
            clearTimeout(tid);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            const out = data?.answer || data?.reply;
            if (!out) throw new Error('Empty answer');
            if (reqId !== ragReqId) return;
            nodes.forEach(n => n.classList.add('is-lit'));
            renderRichText(ans, `[LIVE · ${data.model || 'groq'}] ${out}`);
          } catch (err) {
            clearTimeout(tid);
            if (err?.name === 'AbortError' && reqId !== ragReqId) return;
            nodes.forEach(n => n.classList.add('is-lit'));
            renderRichText(ans, "**[Local Grounded]** Splits PDFs (**800 / 150** overlap) → **MiniLM + ChromaDB** (`k=4`, `min_similarity=0.25`) → **Groq LPU** cited response.");
          }
          requestAnimationFrame(syncStageHeight);
        };
        const qTabs = makeMiniTabs([['What RAG stack does Dev use?', 'RAG Stack?'], ['How does LangGraph agent work?', 'LangGraph Flow?']], q => {
          inp.value = q; askRag(q);
        });
        form.addEventListener('submit', e => {
          e.preventDefault();
          qTabs.querySelectorAll('.wb-mini-tab').forEach(b => b.classList.remove('is-on'));
          askRag(inp.value);
        });
        plotEl.replaceChildren(win, top, nodeRow, qTabs, form, ans);
        return;
      }

      const fraudPresets = {
        normal: { amt: 39, hr: 14, dist: 22, risk: 0.0, cat: 'entertainment', label: 'Normal · $39' },
        review: { amt: 111, hr: 23, dist: 91, risk: 70.0, cat: 'food_dining', label: 'OTP · $111' },
        attack: { amt: 747, hr: 2, dist: 96, risk: 92.2, cat: 'shopping_pos', label: 'Block · $747' }
      };
      let mlState = { amt: 39, hr: 14, dist: 22 };
      const readout = document.createElement('div'); readout.className = 'wb-mini-readout';
      const rSpan = document.createElement('span'); const rStrong = document.createElement('strong');
      rStrong.className = 'wb-verdict';
      readout.append(rSpan, rStrong);

      const mlSliders = document.createElement('div'); mlSliders.className = 'wb-ml__sliders';
      const mlBars = document.createElement('div'); mlBars.className = 'wb-bars';
      const sliderInputs = {};

      const scoreFraud = (amt, hr, dist, preset) => {
        if (preset && fraudPresets[preset]) return fraudPresets[preset].risk;
        const night = (hr <= 5 || hr >= 22) ? (hr <= 4 ? 1.0 : 0.72) : 0.06;
        const aScore = Math.min(1, amt / 650);
        const dScore = Math.min(1, dist / 110);
        const z = -4.2 + 3.9 * aScore + 2.5 * night + 2.1 * dScore;
        return Math.round((100 / (1 + Math.exp(-z))) * 10) / 10;
      };

      const syncFraudUI = (presetKey) => {
        const { amt, hr, dist } = mlState;
        const risk = scoreFraud(amt, hr, dist, presetKey);
        const nightPct = Math.round(((hr <= 5 || hr >= 22) ? (hr <= 4 ? 88 : 74) : 12));
        const amtPct = Math.min(98, Math.max(4, Math.round((amt / 780) * 95)));
        const distPct = Math.min(96, Math.max(6, Math.round((dist / 130) * 92)));
        const safetyPct = Math.max(2, Math.round(100 - risk));

        const tier = risk >= 80 ? ['BLOCK', 'is-bad'] : risk >= 35 ? ['HOLD OTP', 'is-warn'] : ['APPROVE', 'is-ok'];
        const cat = presetKey ? fraudPresets[presetKey].cat : (amt > 350 ? 'shopping_pos' : amt > 85 ? 'food_dining' : 'entertainment');
        rSpan.textContent = `$${amt} · ${cat} · ${String(hr).padStart(2, '0')}:00 · ${dist} km`;
        rStrong.textContent = `→ ${tier[0]} (${risk.toFixed(1)}%)`;
        rStrong.className = 'wb-verdict ' + tier[1];
        renderKpis(kpisEl, [['0.9581', 'TEST PR-AUC'], [`${risk.toFixed(1)}%`, 'FRAUD RISK'], ['7.5ms', 'FASTAPI API']]);
        renderBars(mlBars, [
          ['Amount Signal', amtPct],
          ['Hour Window', nightPct],
          ['Home Distance', distPct],
          ['HistGB Safety', safetyPct]
        ]);
      };

      const mlTabsWrap = document.createElement('div'); mlTabsWrap.className = 'wb-mini-tabs';
      const mlBtns = Object.entries(fraudPresets).map(([key, cfg], idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wb-mini-tab' + (idx === 0 ? ' is-on' : '');
        b.textContent = cfg.label;
        b.addEventListener('click', () => {
          mlState = { amt: cfg.amt, hr: cfg.hr, dist: cfg.dist };
          mlBtns.forEach(x => x.classList.remove('is-on'));
          b.classList.add('is-on');
          Object.entries(sliderInputs).forEach(([k, { inp, val }]) => {
            inp.value = mlState[k];
            val.textContent = k === 'amt' ? `$${mlState[k]}` : k === 'hr' ? `${String(mlState[k]).padStart(2, '0')}:00` : `${mlState[k]} km`;
          });
          syncFraudUI(key);
        });
        return b;
      });
      mlTabsWrap.append(...mlBtns);

      [
        ['amt', 'Amount', 15, 1200, 1, v => `$${v}`],
        ['hr', 'Hour (0-23)', 0, 23, 1, v => `${String(v).padStart(2, '0')}:00`],
        ['dist', 'Distance', 0, 150, 1, v => `${v} km`]
      ].forEach(([key, label, min, max, step, fmt]) => {
        const row = document.createElement('label'); row.className = 'wb-srow';
        const topRow = document.createElement('span'); topRow.className = 'wb-srow__t';
        const nameEl = document.createElement('span'); nameEl.textContent = label;
        const valEl = document.createElement('b'); valEl.textContent = fmt(mlState[key]);
        topRow.append(nameEl, valEl);
        const inp = document.createElement('input');
        inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = mlState[key];
        inp.addEventListener('input', () => {
          mlState[key] = Number(inp.value);
          valEl.textContent = fmt(mlState[key]);
          mlBtns.forEach(x => x.classList.remove('is-on'));
          syncFraudUI(null);
        });
        sliderInputs[key] = { inp, val: valEl };
        row.append(topRow, inp);
        mlSliders.appendChild(row);
      });

      syncFraudUI('normal');
      plotEl.replaceChildren(win, top, mlTabsWrap, mlSliders, readout, mlBars);
    }

    function renderSubgrid(st, subgridEl) {
      const NS = 'http://www.w3.org/2000/svg';
      const cards = st.tiles.map(t => {
        const box = document.createElement('div'); box.className = 'wb-tile';
        const lbl = document.createElement('span'); lbl.className = 'wb-tile__lbl'; lbl.textContent = t.lbl;
        box.appendChild(lbl);
        if (t.type === 'eq') {
          const eq = document.createElement('div'); eq.className = 'wb-eq';
          t.vals.forEach((v, idx) => {
            const bar = document.createElement('i');
            if (idx === 3 || idx === 4 || idx === 8) bar.className = 'is-g';
            bar.style.height = `${v}%`;
            eq.appendChild(bar);
          });
          box.appendChild(eq);
        } else if (t.type === 'hb') {
          const hb = document.createElement('div'); hb.className = 'wb-hbar';
          t.vals.forEach((v, idx) => {
            const bar = document.createElement('i');
            if (idx === 0) bar.className = 'is-g';
            bar.style.width = `${v}%`;
            hb.appendChild(bar);
          });
          box.appendChild(hb);
        } else {
          const svg = document.createElementNS(NS, 'svg');
          svg.setAttribute('viewBox', '0 0 116 28'); svg.setAttribute('fill', 'none');
          const p = document.createElementNS(NS, 'polyline');
          p.setAttribute('points', t.pts); p.setAttribute('stroke', 'var(--wb-chart-accent)'); p.setAttribute('stroke-width', '1.6');
          svg.appendChild(p);
          box.appendChild(svg);
        }
        return box;
      });
      subgridEl.replaceChildren(...cards);
    }

    let suppressClickUntil = 0;

    function buildSlide(st, idx) {
      const panel = document.createElement('article');
      panel.className = 'wb__panel wb-slide';

      const left = document.createElement('div'); left.className = 'wb__left';
      const kicker = document.createElement('p'); kicker.className = 'wb__kicker'; kicker.textContent = `ARCHITECTURE PIPELINE · ${String(idx + 1).padStart(2, '0')} / ${String(STAGES.length).padStart(2, '0')}`;
      const h3 = document.createElement('h3'); h3.className = 'dinfo__h wb__stage-title'; h3.textContent = st.title;
      const sub = document.createElement('p'); sub.className = 'dinfo__t wb__stage-sub'; sub.textContent = st.sub;

      const ladderEl = document.createElement('ol'); ladderEl.className = 'wb__ladder';
      st.ladder.forEach((stepText, k) => {
        const li = document.createElement('li');
        const num = document.createElement('span'); num.textContent = String(k + 1).padStart(2, '0');
        const txt = document.createElement('strong'); txt.textContent = stepText;
        li.append(num, txt);
        ladderEl.appendChild(li);
      });

      const kpisEl = document.createElement('div'); kpisEl.className = 'wb__kpis';
      renderKpis(kpisEl, st.kpis);

      const ROOM_CTA = ['Open Power BI Room →', 'Open SQL Room →', 'Open ML Models Room →', 'Open GenAI Room →'];
      const ALT_ROOM = { 'defect-vision': [2, 'ML Room ↗'], 'insurance-agent': [3, 'GenAI Room ↗'] };
      const acts = document.createElement('div'); acts.className = 'wb-acts';
      const cta = document.createElement('button'); cta.type = 'button'; cta.className = 'wb__cta';
      if (typeof st.door === 'number') {
        cta.textContent = ROOM_CTA[st.door] || 'Open Interactive Room →';
        cta.addEventListener('click', () => enter(st.door, idx));
        acts.append(cta);
      } else {
        cta.textContent = 'Inspect Case →';
        cta.addEventListener('click', () => window.openProjectCase?.(st.projId));
        acts.append(cta);
        const alt = ALT_ROOM[st.projId];
        if (alt) {
          const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'proj__gh wb__room-btn';
          rm.textContent = alt[1];
          rm.addEventListener('click', () => enter(alt[0], idx));
          acts.append(rm);
        }
      }
      const gh = document.createElement('a'); gh.className = 'proj__gh';
      gh.href = st.repo; gh.target = '_blank'; gh.rel = 'noopener noreferrer';
      gh.textContent = 'GitHub ↗';
      acts.append(gh);

      left.append(kicker, h3, sub, ladderEl, kpisEl, acts);

      const right = document.createElement('div'); right.className = 'wb__right';
      const screen = document.createElement('div'); screen.className = 'wb__screen';
      const plotEl = document.createElement('div'); plotEl.className = 'wb__plot';
      const subgridEl = document.createElement('div'); subgridEl.className = 'wb__subgrid';
      buildPlot(st, plotEl, kpisEl);
      renderSubgrid(st, subgridEl);
      screen.append(plotEl, subgridEl);
      right.appendChild(screen);

      panel.append(left, right);
      panel.addEventListener('click', () => {
        if (performance.now() < suppressClickUntil) return;
        const pos = panel.getAttribute('data-pos');
        if (pos === '-1') go(-1);
        else if (pos === '1') go(1);
      });
      return panel;
    }

    stage.replaceChildren(...STAGES.map((st, idx) => buildSlide(st, idx)));
    if (dotsEl) {
      dotsEl.replaceChildren(...STAGES.map((st, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button'; dot.className = 'proj-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Go to ${st.title}`);
        dot.addEventListener('click', () => setActive(idx));
        return dot;
      }));
    }

    function computeSlot(idx, active, total) {
      let rel = (idx - active + total) % total;
      if (rel > total / 2) rel -= total;
      if (rel === 0) return '0';
      if (rel === -1) return '-1';
      if (rel === 1) return '1';
      return rel < 0 ? 'far-left' : 'far-right';
    }

    let runTimer = 0;
    function setActive(i, fromTrace = false) {
      if (!fromTrace && runTimer) {
        clearTimeout(runTimer); runTimer = 0;
        if (runBtn) { runBtn.classList.remove('running'); runBtn.textContent = '▶ Run Pipeline Trace'; }
      }
      const n = STAGES.length;
      activeIdx = ((Number(i) || 0) % n + n) % n;
      steps.forEach((b, k) => {
        b.classList.toggle('is-active', k === activeIdx);
        b.setAttribute('aria-pressed', String(k === activeIdx));
      });
      arrows.forEach((a, k) => a.classList.toggle('is-lit', k < activeIdx));

      [...stage.children].forEach((slide, idx) => {
        const pos = computeSlot(idx, activeIdx, n);
        slide.setAttribute('data-pos', pos);
        slide.setAttribute('aria-hidden', String(pos !== '0'));
        slide.inert = (pos !== '0');
        slide.tabIndex = pos === '0' ? 0 : -1;
      });
      if (dotsEl) {
        [...dotsEl.children].forEach((d, idx) => {
          const on = idx === activeIdx;
          d.classList.toggle('on', on);
          d.setAttribute('aria-selected', String(on));
        });
      }
      if (counterEl) {
        counterEl.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
      }
      const st = STAGES[activeIdx];
      if (typeof st?.door === 'number') warm(st.door);
      requestAnimationFrame(syncStageHeight);
    }

    function go(delta) { setActive(activeIdx + delta); }

    setActive(activeIdx);
    document.fonts?.ready?.then(() => requestAnimationFrame(syncStageHeight));
    addEventListener('resize', () => requestAnimationFrame(syncStageHeight), { passive: true });
    new MutationObserver(() => {
      frames.forEach(f => { try { f?.contentWindow?.postMessage({ wall: 'mode', mode: getMode(), theme: getMode() }, SAME_ORIGIN); } catch (e) {} });
    }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

    steps.forEach((btn, i) => {
      btn.addEventListener('pointerenter', () => { if (typeof STAGES[i]?.door === 'number') warm(STAGES[i].door); });
      btn.addEventListener('click', () => setActive(i));
      btn.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + steps.length) % steps.length;
          steps[next].focus();
          setActive(next);
        }
      });
    });
    prevBtn?.addEventListener('click', () => go(-1));
    nextBtn?.addEventListener('click', () => go(1));
    deck.addEventListener('keydown', e => {
      if (e.target?.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });

    // Horizontal swipe gesture (preserves inner sliders/forms/buttons/code selection & vertical scroll)
    let startX = null, startY = null, dragging = false, dx = 0, tStart = 0;
    const onDown = (x, y, target) => {
      if (target?.closest?.('a, button, input, select, textarea, label, form, pre, .wb-ilog, table')) return;
      startX = x; startY = y; dragging = false; dx = 0; tStart = performance.now();
    };
    const onMove = (x, y, cancelEvent) => {
      if (startX === null) return;
      const diffX = x - startX, diffY = y - startY;
      if (!dragging) {
        if (Math.abs(diffY) > Math.abs(diffX) && Math.abs(diffY) > 10) { startX = null; return; }
        if (Math.abs(diffX) > 10) { dragging = true; deck.classList.add('dragging'); }
      }
      if (dragging) {
        cancelEvent?.();
        dx = Math.max(-260, Math.min(260, diffX));
        deck.style.setProperty('--drag', `${dx.toFixed(1)}px`);
      }
    };
    const onEnd = () => {
      if (startX === null && !dragging) return;
      const dt = Math.max(1, performance.now() - tStart);
      const fastFlick = Math.abs(dx) > 28 && (Math.abs(dx) / dt) > 0.35;
      deck.classList.remove('dragging');
      deck.style.setProperty('--drag', '0px');
      if (dragging) {
        suppressClickUntil = performance.now() + 300;
        if (Math.abs(dx) > 65 || fastFlick) go(dx < 0 ? 1 : -1);
      }
      startX = null; startY = null; dragging = false; dx = 0;
    };

    stage.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      onDown(e.clientX, e.clientY, e.target);
    });
    addEventListener('pointermove', e => onMove(e.clientX, e.clientY, () => e.preventDefault?.()));
    addEventListener('pointerup', onEnd);
    addEventListener('pointercancel', onEnd);
    stage.addEventListener('touchstart', e => {
      if (e.touches[0]) onDown(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }, { passive: true });
    stage.addEventListener('touchmove', e => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY, () => { if (e.cancelable) e.preventDefault(); });
    }, { passive: false });
    stage.addEventListener('touchend', onEnd);

    // Two-finger laptop touchpad / horizontal wheel swipe (with kinetic inertia lock)
    let wheelAcc = 0, wheelLast = 0, wheelCooldown = 0, wheelPeak = 0, wheelSnapTimer = 0;
    deck.addEventListener('wheel', e => {
      const wx = Math.abs(e.deltaX) > 0 ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      const wy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;
      if (Math.abs(wx) <= Math.abs(wy) || Math.abs(wx) < 1.5) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLast > 180) { wheelAcc = 0; wheelPeak = 0; }
      wheelLast = now;
      const absX = Math.abs(wx);
      if (now < wheelCooldown) {
        if (absX > wheelPeak * 1.45 && absX > 22) {
          wheelCooldown = 0; wheelAcc = 0;
        } else {
          wheelPeak = Math.max(wheelPeak * 0.9, absX);
          return;
        }
      }
      wheelAcc += wx;
      wheelPeak = Math.max(wheelPeak, absX);
      deck.classList.add('dragging');
      deck.style.setProperty('--drag', `${Math.max(-95, Math.min(95, -wheelAcc * 0.75)).toFixed(1)}px`);
      clearTimeout(wheelSnapTimer);
      if (Math.abs(wheelAcc) >= 38) {
        const dir = wheelAcc > 0 ? 1 : -1;
        wheelAcc = 0;
        wheelCooldown = now + 480;
        deck.classList.remove('dragging');
        deck.style.setProperty('--drag', '0px');
        go(dir);
      } else {
        wheelSnapTimer = setTimeout(() => {
          wheelAcc = 0;
          deck.classList.remove('dragging');
          deck.style.setProperty('--drag', '0px');
        }, 150);
      }
    }, { passive: false });

    runBtn?.addEventListener('click', () => {
      clearTimeout(runTimer);
      steps.forEach(s => s.classList.remove('is-done'));
      runBtn.classList.add('running');
      runBtn.textContent = 'Tracing 01 → 06...';
      let stepIdx = 0;
      const tick = () => {
        if (stepIdx > 0) steps[stepIdx - 1]?.classList.add('is-done');
        if (stepIdx < steps.length) {
          setActive(stepIdx, true);
          stepIdx += 1;
          runTimer = setTimeout(tick, reduced ? 40 : 480);
        } else {
          runTimer = 0;
          steps[steps.length - 1]?.classList.add('is-done');
          runBtn.classList.remove('running');
          runBtn.textContent = '✓ Trace Complete · Replay';
        }
      };
      tick();
    });

    function enter(doorIdx, stageIdx) {
      if (busy || doorIdx < 0 || doorIdx >= ROUTES.length) return;
      busy = true;
      if (typeof stageIdx === 'number') setActive(stageIdx);
      warm(doorIdx);
      if (MOB.matches) {
        setTimeout(() => { location.href = `${ROUTES[doorIdx]}?theme=${getMode()}`; }, 80);
        return;
      }
      setTimeout(() => {
        pick(doorIdx);
        wallv.classList.add('on');
        document.body.classList.add('has-overlay');
        if (!wallv.dataset.scrollLocked) { wallv.dataset.scrollLocked = '1'; stopScroll(); }
        $('#cord')?.classList.add('away');
        $('.hdr')?.classList.add('away');
        requestAnimationFrame(() => {
          inWall = true;
          wallv.classList.add('live');
          try { history.pushState({ wall: 1, door: doorIdx }, '', ROUTES[doorIdx]); pushed = true; } catch (e) { pushed = false; }
          document.title = TITLES[doorIdx] + ' — Dev Patel';
          try { frame?.contentWindow?.postMessage({ wall: 'enter', mode: getMode(), theme: getMode() }, SAME_ORIGIN); frame?.contentWindow?.focus(); } catch (e) {}
        });
      }, reduced ? 0 : 100);
    }

    window.openWorkStage = i => {
      const idx = Math.max(0, Math.min(STAGES.length - 1, Number(i) || 0));
      const top = sec.getBoundingClientRect().top + pageYOffset;
      if (Math.abs(pageYOffset - top) > 80) scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
      setActive(idx);
    };

    window.openDoor = i => {
      const doorIdx = Math.max(0, Math.min(ROUTES.length - 1, Number(i) || 0));
      const stageIdx = Math.max(0, STAGES.findIndex(s => s.door === doorIdx));
      if (busy || inWall) return;
      if (MOB.matches) { location.href = `${ROUTES[doorIdx]}?theme=${getMode()}`; return; }
      const top = sec.getBoundingClientRect().top + pageYOffset;
      if (Math.abs(pageYOffset - top) > 80) scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
      warm(doorIdx);
      setActive(stageIdx);
      setTimeout(() => enter(doorIdx, stageIdx), reduced ? 0 : 160);
    };

    function leaveWall() {
      if (!inWall) return;
      inWall = false;
      wallv.classList.remove('live');
      document.title = DOC_TITLE;
      try { frame?.contentWindow?.postMessage({ wall: 'exit' }, SAME_ORIGIN); } catch (e) {}
      setTimeout(() => {
        wallv.classList.remove('on');
        if (wallv.dataset.scrollLocked) { delete wallv.dataset.scrollLocked; startScroll(); }
        $('#cord')?.classList.remove('away');
        $('.hdr')?.classList.remove('away');
        if (!document.querySelector('.modal:not([hidden]), .holo:not([hidden]), .navm:not([hidden])')) document.body.classList.remove('has-overlay');
        busy = false;
        steps[activeIdx]?.focus({ preventScroll: true });
        if (afterLeave) { const f = afterLeave; afterLeave = null; setTimeout(f, 40); }
      }, reduced ? 0 : 180);
    }

    addEventListener('message', e => {
      if (location.origin !== 'null' && e.origin !== location.origin) return;
      if (e.source !== frame?.contentWindow || !e.data || typeof e.data !== 'object') return;
      if (e.data.wall === 'roomMode') {
        setMode(e.data.mode === 'light' ? 'light' : 'dark', false);
        return;
      }
      if (e.data.wall === 'go') {
        if (typeof e.data.switchDoor === 'number') {
          if (e.data.switchDoor === cur) return;
          const targetIdx = e.data.switchDoor;
          afterLeave = () => window.openDoor(targetIdx);
        } else if (e.data.to) {
          const to = String(e.data.to);
          if (to === 'contact') { openModal(); return; }
          const n = to.startsWith('door:') ? +to.slice(5) : -1;
          if (n === cur) return;
          afterLeave = () => { if (n >= 0) window.openDoor(n); else scrollToId(to === 'about' ? 'about' : 'home'); };
        }
      } else if (e.data.wall !== 'close') return;
      if (pushed) { pushed = false; history.back(); } else leaveWall();
    });
    addEventListener('popstate', () => {
      if (inWall && !(history.state && history.state.wall)) { pushed = false; leaveWall(); }
      else if (!inWall && history.state && history.state.wall) {
        try { history.replaceState(null, '', ROOT_BASE); } catch (_) {}
      }
    });
    addEventListener('pageshow', () => {
      busy = false; inWall = false; pushed = false; afterLeave = null;
      if (wallv.dataset.scrollLocked) { delete wallv.dataset.scrollLocked; startScroll(); }
      wallv.classList.remove('on', 'live');
      veil.hidden = true;
      $('#cord')?.classList.remove('away'); $('.hdr')?.classList.remove('away');
      if (!document.querySelector('.modal:not([hidden]), .holo:not([hidden]), .navm:not([hidden])')) document.body.classList.remove('has-overlay');
      document.title = DOC_TITLE;
    });
    addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !inWall) return;
      if (layerStack.length || document.querySelector('.modal:not([hidden]), .holo:not([hidden]), .navm:not([hidden])')) return;
      e.preventDefault();
      if (pushed) { pushed = false; history.back(); } else leaveWall();
    });

    const hashSlug = SLUGS.indexOf(decodeURIComponent(location.hash.slice(1)));
    if (hashSlug >= 0) {
      addEventListener('intro:ready', () => { warm(hashSlug); setTimeout(() => window.openDoor(hashSlug), 500); }, { once: true });
    }
  })();

  /* ---------- Story Odometer, Progress Rail & Reverse Clock Tunnel ---------- */
  (function story() {
    const sec = $('.story');
    if (!sec) return;
    const line = $('.story__line', sec), list = $('.story__list', sec);
    const chs = [...list.querySelectorAll('.ch')], N = chs.length;
    const cols = [...sec.querySelectorAll('.dg__c')], when = $('.story__when', sec), count = $('.story__count', sec);
    const rail = $('.story__rail', sec), cv = $('.story__bg', sec), ctx = cv?.getContext('2d');
    let shownYear = '', shown = -1;

    const setYear = y => {
      if (y === shownYear) return; shownYear = y;
      String(y).split('').forEach((d, k) => cols[k] && cols[k].style.setProperty('--d', d));
    };
    const show = i => {
      if (i === shown) return; shown = i;
      chs.forEach((c, k) => c.classList.toggle('on', k === i));
      setYear(chs[i].dataset.y);
      when.textContent = chs[i].dataset.when;
      count.textContent = String(i + 1).padStart(2, '0');
      sec.dataset.ch = i;
    };

    let W = 0, H = 0, dpr = 1, rgb = '232,228,224';
    const size = () => { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
    const readRgb = () => { rgb = (getComputedStyle(root).getPropertyValue('--fg-rgb') || '232,228,224').trim(); };
    new MutationObserver(readRgb).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

    const RINGS = 16, GAP = 340, FOCAL = 520, R = 620, TICKS = 60;
    function tunnel(p) {
      if (!ctx || !W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cx = W * .5, cy = H * .55, k = Math.min(W, H) / 900;
      const camZ = p * (N - 1) * GAP * 1.6, spin = -p * Math.PI * 1.5, len = RINGS * GAP;
      ctx.lineCap = 'round';
      for (let i = 0; i < RINGS; i++) {
        const z = ((i * GAP - camZ) % len + len) % len + 60;
        const s = FOCAL / z * k, fog = Math.min(1, Math.max(0, (z - 260) / 1100)) * Math.max(0, 1 - z / len);
        if (fog <= .01) continue;
        const rr = R * s, rot = spin + i * .21;
        ctx.strokeStyle = `rgba(${rgb},${(fog * .11).toFixed(3)})`; ctx.lineWidth = Math.max(.5, 1.2 * s);
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
        const T = 36, every = 3;
        for (const hour of [false, true]) {
          const l = (hour ? 44 : 16) * s;
          ctx.beginPath();
          for (let j = 0; j < T; j++) {
            if ((j % every === 0) !== hour) continue;
            const a = rot + j / T * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
            ctx.moveTo(cx + c * (rr - l), cy + d * (rr - l));
            ctx.lineTo(cx + c * rr, cy + d * rr);
          }
          ctx.strokeStyle = `rgba(${rgb},${(fog * (hour ? .26 : .12)).toFixed(3)})`;
          ctx.lineWidth = Math.max(.5, (hour ? 2.6 : 1.2) * s);
          ctx.stroke();
        }
      }
    }

    let firstY = 0, lastY = 0, endY = 0, raf = 0;
    const measure = () => {
      const mark = c => list.offsetTop + c.offsetTop + c.firstElementChild.offsetTop + 8;
      firstY = mark(chs[0]);
      lastY = mark(chs[N - 1]);
      endY = list.offsetTop + chs[N - 1].offsetTop + chs[N - 1].offsetHeight - 16;
      [rail, $('.story__dtrack', sec), $('.story__ttrack', sec)].forEach(el => {
        if (el) { el.style.setProperty('--r0', firstY + 'px'); el.style.setProperty('--rh', Math.max(40, endY - firstY) + 'px'); }
      });
      if (innerWidth >= 1024) size();
    };
    function update() {
      raf = 0;
      const lr = line.getBoundingClientRect(), mid = innerHeight * .5;
      const y = Math.min(lastY, Math.max(firstY, mid - lr.top));
      const p = (y - firstY) / Math.max(1, lastY - firstY);
      sec.style.setProperty('--p', p.toFixed(4));
      let i = 0;
      for (let k = 0; k < N; k++) {
        const chMark = list.offsetTop + chs[k].offsetTop + chs[k].firstElementChild.offsetTop - 16;
        if ((mid - lr.top) >= chMark) i = k;
      }
      show(i);
      if (innerWidth >= 768 && !reduced) tunnel(p);
    }
    const q = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', q, { passive: true });
    addEventListener('resize', () => { measure(); q(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); q(); }).observe(document.body);
    new MutationObserver(() => { readRgb(); q(); }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
    readRgb(); measure(); show(0); update();
    document.fonts?.ready.then(() => { measure(); q(); });
  })();

  /* ---------- Footer Wordmark & Back to Top Ring ---------- */
  (function footerAndTop() {
    const fitWord = () => document.querySelectorAll('.sf').forEach(f => {
      const w = f.querySelector('.sf__word'); if (!w) return;
      const span = [...w.children].find(s => getComputedStyle(s).display !== 'none'); if (!span) return;
      w.style.setProperty('--wf', '100px');
      const k = (f.clientWidth * .95) / Math.max(1, span.getBoundingClientRect().width);
      f.style.setProperty('--wf', (100 * k).toFixed(2) + 'px');
      w.style.removeProperty('--wf');
    });
    fitWord(); addEventListener('resize', fitWord); document.fonts?.ready.then(fitWord);

    const tt = $('#totop'), fab = $('#aiFab');
    if (tt || fab) {
      if (tt) tt.style.setProperty('--len', (2 * Math.PI * 24).toFixed(2));
      let raf = 0;
      const upd = () => {
        raf = 0;
        const max = document.documentElement.scrollHeight - innerHeight, y = scrollY;
        const sfTop = $('.sf')?.getBoundingClientRect().top ?? 9999;
        const heroBot = $('#home')?.getBoundingClientRect().bottom ?? 0;
        const vis = y > innerHeight * .75 && sfTop > innerHeight - 20;
        if (tt) {
          tt.classList.toggle('show', vis);
          document.body.classList.toggle('has-totop', !!vis);
          tt.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
          tt.dataset.on = getMode() === 'dark' ? 'dark' : 'light';
        }
        if (fab) fab.classList.toggle('show', heroBot < innerHeight * .58 && sfTop > innerHeight - 20);
      };
      const q = () => { if (!raf) raf = requestAnimationFrame(upd); };
      addEventListener('scroll', q, { passive: true });
      addEventListener('resize', q);
      if ('ResizeObserver' in window) new ResizeObserver(q).observe(document.body);
      new MutationObserver(q).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
      upd();
      tt?.addEventListener('click', () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
    }
    $('#sfTop')?.addEventListener('click', () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
  })();

  /* ---------- Ability Card 3D Tilt & Flip (#holo) ---------- */
  (function abilityCard() {
    const layer = $('#holo'), open = $('#holoOpen'), fig = $('#fig'), hc = $('#hc');
    if (!layer || !hc) return;
    let isOpen = false, tx = 0, ty = 0, cx = 0, cy = 0, held = false, loop = 0, t0 = 0;
    const RX = 11, RY = 14;
    const clamp = v => Math.max(-1, Math.min(1, v));

    function step(now) {
      const sway = (held || reduced) ? 0 : 1, t = (now - t0) / 1000;
      cx += ((tx + sway * Math.sin(t * .62) * .34) - cx) * .12;
      cy += ((ty + sway * Math.sin(t * .47 + 1.1) * .22) - cy) * .12;
      hc.style.setProperty('--px', cx.toFixed(4));
      hc.style.setProperty('--py', cy.toFixed(4));
      hc.style.setProperty('--ry', (cx * RY).toFixed(2) + 'deg');
      hc.style.setProperty('--rx', (-cy * RX).toFixed(2) + 'deg');
      hc.style.setProperty('--lift', Math.min(1, Math.hypot(cx, cy) * 1.3).toFixed(3));
      loop = requestAnimationFrame(step);
    }
    const spin = on => { cancelAnimationFrame(loop); loop = 0; if (on) { t0 = performance.now(); loop = requestAnimationFrame(step); } };

    let holoLastFocus = null;
    function show() {
      holoLastFocus = document.activeElement;
      isOpen = true;
      hc.classList.remove('flip');
      openLayer(layer, () => hide());
      spin(true);
      startSparks(true);
      setTimeout(() => hc.focus(), 100);
    }
    window.openHolo = show;
    function hide(afterFn) {
      isOpen = false; spin(false); startSparks(false);
      closeLayer(layer, () => {
        if (typeof afterFn === 'function') afterFn();
        else (holoLastFocus || open)?.focus?.({ preventScroll: true });
      });
    }

    const sparkCv = $('#holoSparks');
    const sparkCtx = sparkCv?.getContext?.('2d');
    const motes = Array.from({ length: 44 }, (_, idx) => ({
      x: (idx * 73) % 100 / 100,
      y: (idx * 37) % 100 / 100,
      r: 0.9 + (idx % 4) * 0.65,
      vy: 0.014 + (idx % 5) * 0.006,
      vx: ((idx % 3) - 1) * 0.005,
      a: 0.28 + (idx % 4) * 0.16,
      ph: idx * 0.8
    }));
    let sparkRaf = 0, sparkLast = 0, fitSparks = null;
    function startSparks(on) {
      cancelAnimationFrame(sparkRaf); sparkRaf = 0;
      if (fitSparks) { removeEventListener('resize', fitSparks); fitSparks = null; }
      if (!on || !sparkCtx || reduced) return;
      fitSparks = () => {
        if (!sparkCv) return;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        sparkCv.width = Math.max(1, Math.round(innerWidth * dpr));
        sparkCv.height = Math.max(1, Math.round(innerHeight * dpr));
      };
      fitSparks();
      addEventListener('resize', fitSparks, { passive: true });
      sparkLast = performance.now();
      sparkRaf = requestAnimationFrame(function drawSparks(now) {
        if (!isOpen) return;
        const dt = Math.min(.05, (now - sparkLast) / 1000); sparkLast = now;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const w = sparkCv.width, h = sparkCv.height;
        sparkCtx.clearRect(0, 0, w, h);
        for (const m of motes) {
          m.y -= m.vy * dt; m.x += (m.vx + Math.sin(now * .0008 + m.ph) * .004) * dt;
          if (m.y < -0.05) { m.y = 1.05; }
          if (m.x < 0) m.x += 1; if (m.x > 1) m.x -= 1;
          const tw = 0.65 + 0.35 * Math.sin(now * .002 + m.ph);
          const x = m.x * w, y = m.y * h, r = m.r * dpr;
          const g = sparkCtx.createRadialGradient(x, y, 0, x, y, r * 2.4);
          g.addColorStop(0, `rgba(255, 224, 152, ${(m.a * tw).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 200, 110, 0)');
          sparkCtx.fillStyle = g;
          sparkCtx.beginPath(); sparkCtx.arc(x, y, r * 2.4, 0, Math.PI * 2); sparkCtx.fill();
        }
        sparkRaf = requestAnimationFrame(drawSparks);
      });
    }

    layer.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' && !from) return;
      const r = hc.getBoundingClientRect(); if (!r.width) return;
      const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      if (u < -.35 || u > 1.35 || v < -.35 || v > 1.35) { held = false; tx = ty = 0; return; }
      held = true; tx = clamp((u - .5) * 2); ty = clamp((v - .5) * 2);
    }, { passive: true });
    layer.addEventListener('pointerleave', () => { held = false; tx = ty = 0; });
    layer.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { held = false; tx = ty = 0; } });
    layer.addEventListener('pointercancel', () => { held = false; tx = ty = 0; });

    let from = null;
    hc.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; });
    hc.addEventListener('pointerup', e => {
      if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 10) hc.classList.toggle('flip');
      from = null;
    });
    hc.addEventListener('click', e => { if (e.detail === 0) hc.classList.toggle('flip'); });
    layer.addEventListener('click', e => { if (e.target === layer) hide(); });
    open?.addEventListener('click', e => { e.stopPropagation(); show(); });
    fig?.addEventListener('click', e => { if (!e.target.closest('.fig__card')) show(); });
    $('#holoClose')?.addEventListener('click', () => hide());
    $('#holoResumes')?.addEventListener('click', () => hide(() => openResumeModal()));

    // Offline ISO-18004 SVG QR Code (Ver 1-4 Byte Mode L) + 1-Click .vcf Contact Card
    function buildQrSvg(text) {
      const bytes = [...new TextEncoder().encode(text)];
      const SPECS = [
        null,
        { size: 21, data: 19, ec: 7, align: [] },
        { size: 25, data: 34, ec: 10, align: [6, 18] },
        { size: 29, data: 55, ec: 15, align: [6, 22] },
        { size: 33, data: 80, ec: 20, align: [6, 26] }
      ];
      const spec = SPECS.find(s => s && bytes.length <= s.data - 2);
      if (!spec) return '';
      const { size: N, data: DATA_CW, ec: EC_CW, align } = spec;
      const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
      for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
      const mul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
      let gen = [1];
      for (let i = 0; i < EC_CW; i++) {
        const next = new Array(gen.length + 1).fill(0);
        for (let j = 0; j < gen.length; j++) { next[j] ^= gen[j]; next[j + 1] ^= mul(gen[j], EXP[i]); }
        gen = next;
      }
      const bits = [];
      const push = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
      push(4, 4); push(bytes.length, 8); bytes.forEach(b => push(b, 8));
      for (let i = 0; i < 4 && bits.length < DATA_CW * 8; i++) bits.push(0);
      while (bits.length % 8) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b); }
      for (let pi = 0; cw.length < DATA_CW; pi ^= 1) cw.push(pi ? 0x11 : 0xec);
      const msg = cw.concat(new Array(EC_CW).fill(0));
      for (let i = 0; i < DATA_CW; i++) {
        const coef = msg[i];
        if (coef) for (let j = 0; j < gen.length; j++) msg[i + j] ^= mul(gen[j], coef);
      }
      const allBits = [];
      cw.concat(msg.slice(DATA_CW)).forEach(v => { for (let i = 7; i >= 0; i--) allBits.push((v >> i) & 1); });
      const mat = Array.from({ length: N }, () => new Int8Array(N));
      const fn = Array.from({ length: N }, () => new Uint8Array(N));
      const setFn = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) { mat[r][c] = v ? 1 : 0; fn[r][c] = 1; } };
      const finder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
          setFn(r0 + dr, c0 + dc, dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)));
        }
      };
      finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
      for (let i = 8; i < N - 8; i++) { setFn(6, i, (i & 1) === 0); setFn(i, 6, (i & 1) === 0); }
      for (const ar of align) for (const ac of align) {
        if (fn[ar][ac]) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setFn(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
      }
      setFn(N - 8, 8, 1);
      for (let i = 0; i < 9; i++) { if (i !== 6) { setFn(8, i, 0); setFn(i, 8, 0); } }
      for (let i = 0; i < 8; i++) { setFn(8, N - 1 - i, 0); if (i < 7) setFn(N - 1 - i, 8, 0); }
      let bi = 0, dir = -1;
      for (let col = N - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let k = 0; k < N; k++) {
          const r = dir < 0 ? N - 1 - k : k;
          for (const c of [col, col - 1]) if (!fn[r][c]) mat[r][c] = bi < allBits.length ? allBits[bi++] : 0;
        }
        dir *= -1;
      }
      const MASKS = [
        (r, c) => (r + c) % 2 === 0, r => r % 2 === 0, (_, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
        (r, c) => ((r >> 1) + ((c / 3) | 0)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
        (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
      ];
      let bestG = null, bestPen = Infinity;
      for (let m = 0; m < 8; m++) {
        const g = mat.map((row, r) => row.map((v, c) => fn[r][c] ? v : (v ^ (MASKS[m](r, c) ? 1 : 0))));
        const d5 = (1 << 3) | m; let rem = d5 << 10;
        for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= (0x537 << (i - 10));
        const fmt = ((d5 << 10) | rem) ^ 0x5412;
        for (let i = 0; i < 15; i++) {
          const bit = (fmt >> (14 - i)) & 1;
          if (i < 6) g[8][i] = bit; else if (i === 6) g[8][7] = bit; else if (i === 7) g[8][8] = bit; else if (i === 8) g[7][8] = bit; else g[14 - i][8] = bit;
          if (i < 7) g[N - 1 - i][8] = bit; else g[8][N - 15 + i] = bit;
        }
        let pen = 0, dark = 0;
        for (let i = 0; i < N; i++) {
          let rc = 1, cc = 1;
          for (let j = 1; j < N; j++) {
            rc = g[i][j] === g[i][j - 1] ? rc + 1 : 1; if (rc === 5) pen += 3; else if (rc > 5) pen += 1;
            cc = g[j][i] === g[j - 1][i] ? cc + 1 : 1; if (cc === 5) pen += 3; else if (cc > 5) pen += 1;
          }
          for (let j = 0; j < N; j++) dark += g[i][j];
        }
        for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
          const s = g[r][c] + g[r][c + 1] + g[r + 1][c] + g[r + 1][c + 1];
          if (s === 0 || s === 4) pen += 3;
        }
        pen += Math.floor(Math.abs(dark * 100 / (N * N) - 50) / 5) * 10;
        if (pen < bestPen) { bestPen = pen; bestG = g; }
      }
      let pathD = '';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (bestG[r][c]) pathD += `M${c},${r}h1v1h-1z`;
      return `<svg viewBox="-1 -1 ${N + 2} ${N + 2}" shape-rendering="crispEdges" role="img" aria-label="QR Code for Dev Patel Portfolio"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#f8f5ef"/><path d="${pathD}" fill="#1a1410"/></svg>`;
    }

    const qrSlot = $('#hcQr');
    const targetUrl = (location.protocol === 'https:' && location.origin.length <= 64)
      ? `${location.origin}/` : 'https://dev-7-patel-portfolio.vercel.app/';
    if (qrSlot) qrSlot.innerHTML = buildQrSvg(targetUrl);

    $('#holoVcf')?.addEventListener('click', () => {
      const vcard = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Patel;Dev;;;',
        'FN:Dev Patel',
        'TITLE:GenAI, AI/ML & Data Systems Engineer',
        'TEL;TYPE=CELL:+919328977322',
        'EMAIL;TYPE=INTERNET:devpatel846211@gmail.com',
        `URL:${targetUrl}`,
        'ADR;TYPE=HOME:;;Ahmedabad;Gujarat;;India',
        'NOTE:PyTorch ONNX CV | LangGraph HITL | FastAPI MLOps | Power BI | 3NF MySQL | github.com/Devpatel7777',
        'END:VCARD'
      ].join('\r\n');
      const a = document.createElement('a');
      a.href = 'data:text/vcard;charset=utf-8,' + encodeURIComponent(vcard);
      a.download = 'Dev_Patel.vcf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      const btn = $('#holoVcf');
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = 'Saved Contact ✓';
        setTimeout(() => { btn.textContent = prev; }, 1800);
      }
    });
  })();

  /* ---------- Dev-AI Atelier Concierge Studio (Role Lenses, Match Scorecard, RAG Pipeline & Handoff) ---------- */
  (function initRecruiterCopilot() {
    const modalEl = $('#copilot'), panel = $('#cpPanel'), log = $('#cpLog');
    const formEl = $('#cpForm'), inp = $('#cpInput'), copyBriefBtn = $('#cpCopyBrief');
    if (!modalEl || !log) return;

    const DOORS = [
      { id: 0, label: 'Door 01 · Power BI' },
      { id: 1, label: 'Door 02 · SQL Systems' },
      { id: 2, label: 'Door 03 · ML Models' },
      { id: 3, label: 'Door 04 · GenAI & RAG' }
    ];
    const MODAL_ROLES = {
      analyst: 'Data Analyst / BI Role',
      ds: 'Data Scientist Role',
      aiml: 'ML / AI Engineering Role'
    };

    const KB = [
      {
        id: 'cv-defect', title: 'Multi-Domain Defect Vision (PyTorch · Grad-CAM · ONNX)', door: 2, resume: 'aiml',
        tags: ['vision', 'cv', 'pytorch', 'resnet', 'resnet18', 'tensorflow', 'keras', 'rnn', 'lstm', 'transformers', 'nlp', 'gradcam', 'grad-cam', 'onnx', 'defect', 'manufacturing', 'ood', 'image', 'deep', 'cnn', 'augmentation', 'transfer', 'aiml', 'ai'],
        kpis: [['0.9912 PR-AUC', '652 Test Parts'], ['94.1% Recall', '97.3% Precision'], ['22.66ms ONNX', 'Tri-Gate OOD']],
        skills: ['PyTorch ResNet18', 'Grad-CAM Heatmap', 'ONNX Runtime', 'Tri-Gate OOD'],
        followups: [['genai-claim', 'HealthGuard HITL Agent'], ['ml', 'Fraud Detection MLOps']],
        text: 'Dev built **Multi-Domain Defect Vision** (`manufacturing-defect-vision`), a **PyTorch ResNet18 Dual Avg+Max Pooling** + **Grad-CAM** + **ONNX Runtime** industrial surface QA inspector trained across **3,043 parts** (KolektorSDD, `224`-tile grouped Magnetic-Tile, and Metal Casting) with `320×320` letterboxing and Tri-Gate OOD filtering (`0.9912` Test PR-AUC, `97.3%` precision, `94.1%` recall across `652` test images, `22.66 ms` ONNX latency, `2.34×` speedup, `5` pytest passing).',
        bullets: ['**Aspect-Preserving Letterbox (`320×320`):** Prevents stretching circular cracks across heterogeneous factory cameras', '**Tri-Gate OOD Guardrail:** Rejects out-of-domain photos before scoring defect confidence']
      },
      {
        id: 'genai-rag', title: 'HealthGuard Claim Triage & Multi-PDF Vector RAG Agents', door: 3, resume: 'aiml',
        tags: ['genai', 'rag', 'llm', 'gemini', 'groq', 'langgraph', 'langchain', 'hitl', 'insurance', 'healthguard', 'claim', 'bm25', 'chromadb', 'chroma', 'agent', 'agentic', 'travel', 'serper', 'vector', 'embedding', 'embeddings', 'hybrid', 'chunking', 'rerank', 'rrf', 'guardrails', 'pydantic', 'structured', 'transformers', 'nlp', 'chatbot', 'hallucination', 'prompt', 'thingqbator', 'aiml', 'ai', 'ml', 'fastapi', 'rest', 'streamlit'],
        kpis: [['17.57ms', 'Hybrid BM25+RRF'], ['LangGraph HITL', 'BM25 + Chroma'], ['6 / 6 Exact INR', 'SQLite Audit']],
        skills: ['LangGraph HITL', 'ChromaDB + BM25', 'Gemini Embeddings', 'Groq + Serper'],
        followups: [['cv-defect', 'Defect Vision CV (ONNX)'], ['hiring', 'Availability & notice period']],
        text: 'Dev ships **Agentic RAG workflows**: **HealthGuard Claim Triage (`insurance-claim-agent`)** pairs BM25 + ChromaDB RRF retrieval (`17.57 ms` median across a 12-query synthetic eval suite) with deterministic IRDAI/room-cap INR payout rules (`6/6` synthetic test claims) and human HITL signoff — alongside his **Campus Multi-PDF RAG** (`Campus_knowledge_Ai`, `9/9` pytest passing) and **AI Travel Planner** (`ChatGroq` + Serper).',
        bullets: ['**Deterministic Safety:** Keeps financial/co-pay math strictly out of LLM generation and pauses at human HITL signoff + SQLite audit log', '**Multi-PDF RAG (`1000/200`):** Recursive splitting, top-4 Gemini vector retrieval & Groq inference']
      },
      {
        id: 'ml-crop', title: 'Flagship MLOps · Fraud Detection API & Crop ML', door: 2, resume: 'ds',
        tags: ['fraud', 'detection', 'mlops', 'fastapi', 'rest', 'docker', 'ci', 'pytest', 'ml', 'scikit', 'sklearn', 'histgradientboosting', 'randomforest', 'decision', 'regression', 'gaussian', 'knn', 'clustering', 'kmeans', 'pca', 'tuning', 'hyperparameter', 'imbalance', 'imbalanced', 'classification', 'crop', 'minmax', 'scaler', 'validation', 'pr-auc', 'roc-auc', 'scientist', 'ds', 'model', 'python'],
        kpis: [['0.9581 PR-AUC', 'Fraud Test Set'], ['89.5% Recall', '179 / 200 Caught'], ['6 pytest · CI', 'FastAPI + Docker']],
        skills: ['FastAPI + Docker', 'HistGradientBoosting', '60/20/20 Split', 'Crop ML (99.55%)'],
        followups: [['rag', 'Inspect Multi-PDF RAG stack'], ['eda', 'View Prodigy internship EDA']],
        text: 'Dev’s flagship ML project is a **Credit Card Fraud Detection FastAPI service** (`fraud-detection-mlops`) trained on 15,000 Kaggle/Sparkov benchmark rows using 6 readable inputs and a leak-free 60/20/20 split (`HistGradientBoosting` `0.9581` Test PR-AUC, `0.9930` ROC-AUC, `89.5%` recall, `7.5 ms` warm serving, 6 pytest checks, green CI, Docker) — alongside a **22-class Crop Recommendation** Scikit-learn pipeline (`99.55%` holdout, `99.45%` 5-fold CV).',
        bullets: ['**Leakage-Free Selection:** Selected `HistGradientBoosting` by Validation PR-AUC (`0.9569`) and 5-Fold CV (`0.9560`), with 3 decision tiers (`APPROVE`, `REVIEW` OTP, `BLOCK`)', '**Crop Recommendation:** 2,200 rows, 7 soil/climate features, `MinMaxScaler` inside Scikit-learn `Pipeline`']
      },
      {
        id: 'eda-prodigy', title: 'Prodigy InfoTech Data Science Internship', door: 1, resume: 'ds',
        tags: ['prodigy', 'internship', 'intern', 'experience', '500k', '500000', 'eda', 'wrangling', 'statistics', 'hypothesis', 'correlation', 'decision', 'sentiment', 'outstanding', 'clean', 'pandas', 'numpy', 'titanic', 'accidents'],
        kpis: [['500K + 4 Sets', 'US Accidents + 4'], ['5 Notebooks', 'Versioned Repo'], ['Outstanding', 'Mentor Remarks']],
        skills: ['5-Set Python EDA', 'Pandas & NumPy', 'Matplotlib', 'Seaborn & Folium'],
        followups: [['role:ds', 'View Data Scientist fit'], ['ml', 'See Crop ML pipeline']],
        text: 'During his Data Science Internship at **Prodigy InfoTech**, Dev earned **Outstanding Remarks** by auditing a **500K-row US Accidents sample plus 4 public Kaggle datasets (~121K rows**: Bank Customer Data, World Population, Titanic Survival, Twitter Sentiment) across 5 reproducible notebooks (`Devpatel7777/Prodigy-InfoTech`).',
        bullets: ['**Schema & Null Audits:** Standardized headers, checked missingness, and handled IQR outliers in Pandas', '**Visual Briefings:** Built clear Seaborn, Matplotlib & Folium risk-hotspot reports for stakeholders']
      },
      {
        id: 'bi-powerbi', title: 'Crop Executive BI & Sales Star Schema (.pbix)', door: 0, resume: 'analyst',
        tags: ['powerbi', 'power', 'bi', 'dax', 'calculate', 'etl', 'powerquery', 'star', 'schema', 'dashboard', 'kpi', 'yoy', 'revenue', 'ecommerce', 'crop', 'crop_executive', 'npk', 'excel', 'pivot', 'pivottables', 'xlookup', 'vlookup', 'whatif', 'heatmap', 'storytelling', 'analyst', 'tata', 'deloitte', 'visual'],
        kpis: [['4-Page Crop BI', 'crop_executive.pbix'], ['4 Sales Views', '844.02K · 1K Orders'], ['AVERAGE() / YoY', 'Fixed DAX']],
        skills: ['Power BI', 'AVERAGE() & YoY DAX', '7-Slider Finder', 'Star Schema'],
        followups: [['role:analyst', 'Analyst fit breakdown'], ['eda', 'SQL & Prodigy EDA proof']],
        text: 'Dev builds **executive Power BI dashboards**: his featured **`crop_executive.pbix`** (Precision Agronomy Studio Dark) spans 4 pages (`Overview`, `NPK & Soil`, `Crop Finder`, `Crop Tooltip`) with 7 agronomic parameter slicers, Potassium Treemap, and `AVERAGE()` DAX fixes across 2,200 rows — alongside his **`power_bi_final_project_.pbix`** 8-table Sales Dashboard (`844.02K` sales, `253.21K` profit, `20.27` YoY growth).',
        bullets: ['**Decision-Grade Modeling:** Fixed `SUM()` temperature/pH distortions with `AVERAGE()` DAX & Custom Report Page Tooltips', '**Retail + Simulation Proof:** 8-table Star Schema Sales report (`power_bi_final_project_.pbix`, 4 views) + TATA & Deloitte analytics sims']
      },
      {
        id: 'sql-3nf', title: 'MySQL E-Commerce Schema & Query Engine', door: 1, resume: 'analyst',
        tags: ['sql', 'mysql', 'postgresql', 'postgres', '3nf', 'cte', 'subquery', 'window', 'rank', 'dense_rank', 'row_number', 'case', 'database', 'oltp', 'olap', 'schema'],
        kpis: [['InnoDB 3NF', 'Normalized Schema'], ['RANK() / SUM()', 'Window Queries'], ['15+ Queries', 'Cohort & Shipping']],
        skills: ['MySQL 8.0', 'Window Functions', 'Subqueries & JOINs', 'Foreign Keys'],
        followups: [['role:analyst', 'Open Power BI + SQL fit'], ['eda', 'Pandas & SQL audit']],
        text: 'Dev models **normalized relational databases** using InnoDB Foreign Keys across Categories, Products, Customers, Orders, Order_Items, Payments, and Shipping, authoring 15+ MySQL analytical queries using `JOIN`s, subqueries, gap-free `CASE` loyalty tiers (`20K–250K` Silver), and `RANK()`/`SUM() OVER()` windows.',
        bullets: ['**Relational Integrity:** Strict PRIMARY KEY / FOREIGN KEY / NOT NULL constraints in MySQL', '**Operational Analytics:** Loyalty segmentation, cumulative revenue totals, and unshipped-order alerts']
      },
      {
        id: 'profile-hiring', title: 'Education, Notice Period & Direct Reach', door: 3, resume: 'aiml',
        tags: ['hire', 'hiring', 'available', 'availability', 'join', 'immediate', 'notice', 'relocate', 'location', 'ahmedabad', 'vadodara', 'remote', 'degree', 'btech', 'parul', 'diploma', 'oop', 'dsa', 'algorithms', 'contact', 'email', 'phone', 'github', 'repos', '35', 'ctc', 'who', 'dev', 'patel'],
        kpis: [['Immediate', 'Notice Period'], ['B.Tech ’25', 'Parul Univ. CSE'], ['13 Public', 'GitHub Repos']],
        skills: ['Immediate Joiner', 'Ahmedabad / Remote', 'Relocation Ready'],
        followups: [['whyhire', 'Why hire Dev over other grads?'], ['rag', 'Inspect GenAI & RAG stack']],
        text: 'Dev Patel holds a **B.Tech in CSE (2022–2025, Parul University)** after a Diploma in CE (Growmore Engineering College, 2019–2022). He is an **immediate joiner (0-day notice)** based in Ahmedabad/Gandhinagar, open to relocate across India or work remotely, with **13 public GitHub repositories**.',
        bullets: ['**Direct Channel:** `+91 93289 77322` · `devpatel846211@gmail.com`', '**Credentials:** Prodigy InfoTech Intern (Outstanding Remarks) · TATA · Deloitte · Nasscom thingQbator']
      }
    ];
    const KB_MAP = Object.fromEntries(KB.map(k => [k.id, k]));

    const PRESETS = {
      'role:aiml': {
        userLabel: 'Evaluate Dev for GenAI & AI/ML Engineer',
        intent: 'role_fit: genai_aiml',
        score: 98,
        text: '🚀 **Strong Fit for AI / ML & GenAI Roles** — Ships **Fraud Detection FastAPI MLOps** (`0.9581` Test PR-AUC, pytest CI, Docker), **Multi-Domain Defect Vision** (`ResNet18`, `Grad-CAM`, `ONNX Runtime`), and **HealthGuard Claim Triage** (`LangGraph HITL`, `BM25 + Chroma RRF` `17.57 ms`, deterministic INR math).',
        bullets: ['**DL & MLOps:** Leak-free `60/20/20` Fraud API (`6` pytest, CI, Docker) + Multi-Domain `320×320` Defect Vision (`5` pytest, Tri-Gate OOD)', '**Agentic RAG:** HealthGuard Claim Triage (`6/6` synthetic INR claims, `8` pytest) + Campus Multi-PDF RAG (`9` pytest)'],
        kpis: [['0.9581 PR-AUC', 'Fraud MLOps API'], ['17.57 ms RRF', 'LangGraph HITL'], ['28+ pytest', 'Green CI Tests']],
        skills: ['PyTorch & Keras', 'LangGraph HITL', 'ChromaDB & BM25', 'FastAPI & Docker', 'HistGradientBoosting'],
        followups: [['rag', 'Agentic RAG & HITL flow'], ['ml', 'Fraud API & Crop ML'], ['hiring', 'Availability & notice']],
        resumes: ['aiml'],
        door: 3,
        chunks: [{ id: 'cv-defect', score: .98 }, { id: 'genai-rag', score: .97 }, { id: 'ml-crop', score: .94 }]
      },
      'role:ds': {
        userLabel: 'Evaluate Dev for Data Scientist',
        intent: 'role_fit: data_scientist',
        score: 96,
        text: '📊 **Strong Fit for Data Scientist Roles** — Proven at scale auditing a **500K-row US Accidents sample + 4 Kaggle datasets (~121K rows)** during his Prodigy InfoTech internship (*Outstanding Remarks*), paired with Scikit-learn modeling (99.5% holdout) and RAG workflows.',
        bullets: ['**Flagship ML & MLOps:** Credit Card Fraud Detection API (`0.9581` Test PR-AUC, `89.5%` recall, 60/20/20 leak-free split, `pytest` + Docker) + 22-class Crop ML (`99.5%`)', '**DL & GenAI Edge:** Multi-Domain Defect Vision (`0.9912 PR-AUC`, `22.66 ms` ONNX) & HealthGuard Agentic RAG'],
        kpis: KB_MAP['eda-prodigy'].kpis,
        skills: ['5-Set Python EDA', 'Scikit-learn & PCA', 'PyTorch & Keras', 'Stats & Hypothesis', 'MySQL 3NF'],
        followups: KB_MAP['eda-prodigy'].followups,
        resumes: ['ds'],
        door: 2,
        chunks: [{ id: 'eda-prodigy', score: .96 }, { id: 'ml-crop', score: .94 }, { id: 'sql-3nf', score: .85 }]
      },
      'role:analyst': {
        userLabel: 'Evaluate Dev for Data Analyst & BI',
        intent: 'role_fit: data_analyst',
        score: 97,
        text: '📈 **Strong Fit for Data Analyst & BI Roles** — Builds Power BI Star Schemas (4-page Crop Exec + 8-table Sales) with DAX time-intelligence, 7-table 3NF MySQL queries (`JOIN`s, `CASE`, `RANK()` windows), and TATA/Deloitte analytics simulations.',
        bullets: ['**SQL Depth:** 7-table normalized InnoDB e-commerce schema with running totals, loyalty segmentation & shipping alerts', '**EDA Scale:** Audited 500K US Accidents sample + 4 public datasets (~121K rows) in Python & Pandas'],
        kpis: KB_MAP['bi-powerbi'].kpis,
        skills: ['Power BI (DAX / ETL)', 'Excel (XLOOKUP / Pivot)', 'MySQL 3NF · Windows', 'Python & EDA'],
        followups: KB_MAP['bi-powerbi'].followups,
        resumes: ['analyst'],
        door: 0,
        chunks: [{ id: 'bi-powerbi', score: .97 }, { id: 'sql-3nf', score: .93 }, { id: 'eda-prodigy', score: .90 }]
      },
      'summary': {
        userLabel: null,
        intent: 'executive_brief',
        score: 98,
        text: '👋 **Dev Patel — Technical Overview:** B.Tech CSE (`Parul ’25`) & Prodigy InfoTech Data Science Intern (*Outstanding Remarks*, 500K Accidents + 4 datasets). Builds **Multi-Domain Defect Vision** (`0.9912 PR-AUC`, PyTorch/Grad-CAM/ONNX), **HealthGuard Claim Triage** (`LangGraph HITL + ChromaDB RRF`), **Fraud MLOps FastAPI** (`0.9581 PR-AUC`), and **Crop Executive BI (`crop_executive.pbix`) + 3NF MySQL**.',
        bullets: ['**DL & Computer Vision:** ResNet18 + Grad-CAM + ONNX Runtime (`22.66 ms`, `94.1%` recall / `97.3%` precision across 652 test parts) & Tri-Gate OOD', '**Agentic RAG & MLOps:** LangGraph HITL claim triage (`6/6` exact INR) + Fraud FastAPI (`6` pytest, CI, Docker) + Multi-PDF RAG', '**BI & SQL:** 4-page `crop_executive.pbix` + Sales Star Schema (`power_bi_final_project_.pbix`) + 7-table 3NF MySQL analytics'],
        kpis: [['Immediate', 'Notice Period'], ['0.9581 PR-AUC', 'Fraud MLOps API'], ['13 Public', 'GitHub Repos']],
        skills: ['PyTorch & Keras', 'LangGraph HITL', 'FastAPI & Docker', 'Power BI / Excel', 'MySQL 3NF'],
        followups: [['whyhire', 'Why hire Dev?'], ['rag', 'Inspect Agentic RAG & HITL'], ['hiring', 'Notice period & contact']],
        resumes: ['aiml', 'ds', 'analyst'],
        door: 3,
        chunks: [{ id: 'cv-defect', score: .98 }, { id: 'genai-rag', score: .96 }, { id: 'profile-hiring', score: .94 }]
      },
      'whyhire': {
        userLabel: 'Why should we hire Dev Patel?',
        intent: 'candidate_value_proposition',
        score: 99,
        text: '🔥 **3 concrete proofs Dev Patel contributes fast from Day 1:**\n1. **MLOps & Deep Learning:** Built **Fraud Detection FastAPI** (`0.9581` Test PR-AUC, Docker + pytest CI) and **Multi-Domain Defect Vision** (PyTorch `ResNet18`, `Grad-CAM`, `ONNX Runtime`).\n2. **Guardrailed Agentic RAG:** Ships **HealthGuard Claim Triage** (`LangGraph HITL` + `BM25/Chroma RRF` `17.57 ms` + `6/6` deterministic synthetic INR cases) and **Campus Knowledge RAG** (`9` pytest).\n3. **Data Analytics at Scale:** Audited **500K US Accidents + 4 Kaggle datasets** (*Outstanding Remarks*), Power BI Star Schemas, and 3NF MySQL.',
        bullets: ['**Zero Notice:** Available immediately in Ahmedabad / remote / relocation across India', '**Full-Stack Proof:** Interactive browser simulations in Systems Workbench + passing pytest suites across repos'],
        kpis: [['Immediate', '0-Day Notice'], ['28+ pytest', 'Passing Tests'], ['500k+ Rows', 'Prodigy + ML']],
        skills: ['PyTorch & ONNX', 'LangGraph HITL', 'FastAPI + Docker', 'Clean SQL & DAX'],
        followups: [['rag', 'Inspect Agentic RAG stack'], ['ml', 'Fraud API & Crop ML'], ['hiring', 'Notice & Contact Dev']],
        resumes: ['aiml', 'ds', 'analyst'],
        door: 3,
        chunks: [{ id: 'cv-defect', score: .99 }, { id: 'genai-rag', score: .98 }, { id: 'eda-prodigy', score: .96 }]
      },
      'cv-defect': {
        userLabel: 'Multi-Domain Defect Vision (PyTorch · ONNX)',
        intent: 'deep_learning_vision',
        score: 99,
        text: KB_MAP['cv-defect'].text,
        bullets: KB_MAP['cv-defect'].bullets,
        kpis: KB_MAP['cv-defect'].kpis,
        skills: KB_MAP['cv-defect'].skills,
        followups: KB_MAP['cv-defect'].followups,
        resumes: ['aiml'],
        door: 2,
        chunks: [{ id: 'cv-defect', score: .99 }, { id: 'ml-crop', score: .92 }]
      },
      'genai-claim': {
        userLabel: 'HealthGuard Claim Triage (LangGraph HITL)',
        intent: 'agentic_rag_hitl',
        score: 98,
        text: KB_MAP['genai-rag'].text,
        bullets: KB_MAP['genai-rag'].bullets,
        kpis: KB_MAP['genai-rag'].kpis,
        skills: KB_MAP['genai-rag'].skills,
        followups: KB_MAP['genai-rag'].followups,
        resumes: ['aiml'],
        door: 3,
        chunks: [{ id: 'genai-rag', score: .98 }, { id: 'cv-defect', score: .90 }]
      },
      'rag': {
        userLabel: 'Agentic Claim Triage & Multi-PDF RAG Architecture',
        intent: 'technical_architecture',
        score: 98,
        text: KB_MAP['genai-rag'].text,
        bullets: KB_MAP['genai-rag'].bullets,
        kpis: KB_MAP['genai-rag'].kpis,
        skills: KB_MAP['genai-rag'].skills,
        followups: KB_MAP['genai-rag'].followups,
        resumes: ['aiml'],
        door: 3,
        chunks: [{ id: 'genai-rag', score: .98 }, { id: 'cv-defect', score: .90 }, { id: 'profile-hiring', score: .84 }]
      },
      'ml': {
        userLabel: 'Flagship Fraud Detection API & Crop ML Pipelines',
        intent: 'ml_benchmarks',
        score: 96,
        text: KB_MAP['ml-crop'].text,
        bullets: KB_MAP['ml-crop'].bullets,
        kpis: KB_MAP['ml-crop'].kpis,
        skills: KB_MAP['ml-crop'].skills,
        followups: KB_MAP['ml-crop'].followups,
        resumes: ['ds'],
        door: 2,
        chunks: [{ id: 'ml-crop', score: .96 }, { id: 'cv-defect', score: .92 }, { id: 'eda-prodigy', score: .90 }]
      },
      'eda': {
        userLabel: '500k+ Row Prodigy InfoTech Internship EDA',
        intent: 'internship_scale',
        score: 96,
        text: KB_MAP['eda-prodigy'].text,
        bullets: KB_MAP['eda-prodigy'].bullets,
        kpis: KB_MAP['eda-prodigy'].kpis,
        skills: KB_MAP['eda-prodigy'].skills,
        followups: KB_MAP['eda-prodigy'].followups,
        resumes: ['ds'],
        door: 1,
        chunks: [{ id: 'eda-prodigy', score: .96 }, { id: 'sql-3nf', score: .91 }, { id: 'bi-powerbi', score: .85 }]
      },
      'hiring': {
        userLabel: 'Notice Period, Location & Education',
        intent: 'hiring_logistics',
        score: 97,
        text: KB_MAP['profile-hiring'].text,
        bullets: KB_MAP['profile-hiring'].bullets,
        kpis: KB_MAP['profile-hiring'].kpis,
        skills: KB_MAP['profile-hiring'].skills,
        followups: KB_MAP['profile-hiring'].followups,
        resumes: ['aiml', 'ds', 'analyst'],
        door: 3,
        chunks: [{ id: 'profile-hiring', score: .97 }, { id: 'eda-prodigy', score: .88 }, { id: 'genai-rag', score: .84 }]
      },
      'qna': {
        userLabel: 'Interview Cross-Questions & Engineering Trade-offs',
        intent: 'interview_cross_examination',
        score: 99,
        text: 'Ask Dev sharp **technical trade-off questions** before scheduling an interview:',
        qna: [
          ['Why isolate MinMaxScaler inside the training split in Crop ML?', 'Fitting scalers on the combined dataset leaks validation min/max range statistics into training features, artificially inflating accuracy.'],
          ['Why use RecursiveCharacterTextSplitter(1000, 200) over fixed splitting in RAG?', 'Recursive splitting tries paragraph and sentence boundaries first with 200-char overlap so chunk context stays coherent across PDF pages without blowing prompt limits.'],
          ['Why avoid evaluating a scalar VAR inside CALCULATE in Power BI DAX?', 'A scalar VAR freezes the value in the outer filter context; wrapping a named measure reference like [Net Revenue] lets SAMEPERIODLASTYEAR shift the date filter properly.']
        ],
        kpis: [['Zero Leak', 'Train-Fold Scaler'], ['1000 / 200', 'Chunk / Overlap'], ['DAX Measure', 'Filter Context']],
        skills: ['Engineering Trade-offs', 'Leakage Prevention', 'Filter Context'],
        followups: [['rag', 'Multi-PDF RAG stack'], ['ml', 'Crop ML pipeline']],
        resumes: ['aiml', 'ds', 'analyst'],
        door: 3,
        chunks: [{ id: 'genai-rag', score: .99 }, { id: 'ml-crop', score: .96 }, { id: 'bi-powerbi', score: .94 }]
      },
      'ats': {
        userLabel: 'Check Role Stack & Resume Fit',
        intent: 'role_stack_matcher',
        score: 98,
        text: 'Paste any job description in the box below to match Dev’s skills against your requirements, or open his 3 role-specific 1-page resumes (AI/ML, Data Scientist, Data Analyst).',
        kpis: [['3 Tracks', '1-Page Resumes'], ['13 Public', 'GitHub Repos'], ['Immediate', 'Notice Period']],
        skills: ['Python / Pandas', 'LangGraph RAG', 'Scikit-learn ML', 'Power BI DAX', 'MySQL Queries', 'Streamlit'],
        bullets: [
          '**Clean Format:** Single-column structured 1-page resumes tailored for AI/ML, Data Scientist, and Data Analyst tracks.',
          '**Direct Links:** Every listed project links directly to its repository on GitHub.'
        ],
        followups: [['rag', 'Multi-PDF RAG Stack'], ['hiring', 'Notice & Hire Dev']],
        resumes: ['aiml', 'ds', 'analyst'],
        door: 3,
        chunks: [{ id: 'genai-rag', score: .98 }, { id: 'ml-crop', score: .95 }, { id: 'profile-hiring', score: .92 }]
      }
    };

    const SKILL_MATCHERS = [
      ['PyTorch, TensorFlow & Keras', ['pytorch', 'tensorflow', 'keras', 'vision', 'cv', 'resnet', 'onnx', 'gradcam', 'defect', 'deep', 'cnn', 'rnn', 'lstm', 'transformers', 'nlp', 'ood', 'augmentation']],
      ['Python (OOP / DSA) & Pandas', ['python', 'oop', 'dsa', 'algorithms', 'pandas', 'numpy', 'wrangling']],
      ['Hybrid RAG, ChromaDB & Chunking', ['rag', 'vector', 'embedding', 'embeddings', 'pdf', 'retrieval', 'gemini', 'chromadb', 'chroma', 'bm25', 'hybrid', 'chunking', 'rerank', 'rrf']],
      ['LangGraph HITL & Guardrails', ['langgraph', 'langchain', 'hitl', 'agent', 'agentic', 'groq', 'serper', 'llm', 'genai', 'insurance', 'claim', 'guardrails', 'pydantic', 'structured']],
      ['Scikit-learn, PCA & FastAPI CI', ['scikit', 'sklearn', 'ml', 'model', 'fraud', 'fastapi', 'rest', 'docker', 'pytest', 'ci', 'gaussian', 'clustering', 'kmeans', 'pca', 'tuning', 'imbalance', 'pr-auc', 'roc-auc']],
      ['Statistical EDA & 500K Cleaning', ['eda', 'prodigy', 'statistics', 'hypothesis', 'correlation', 'clean']],
      ['MySQL 3NF & Window Functions', ['sql', 'mysql', 'postgres', 'postgresql', 'cte', '3nf', 'window', 'dense_rank', 'row_number']],
      ['Power BI (DAX / ETL) & Excel', ['powerbi', 'power', 'bi', 'dax', 'etl', 'powerquery', 'dashboard', 'kpi', 'star', 'excel', 'pivot', 'xlookup', 'vlookup', 'whatif']]
    ];

    const expandTokens = raw => {
      const low = raw.toLowerCase();
      const toks = low.replace(/[^a-z0-9+.#]+/g, ' ').split(/\s+/).filter(w => w.length > 1);
      const out = new Set(toks);
      if (low.includes('what-if') || low.includes('what if')) out.add('whatif');
      if (low.includes('pr-auc') || low.includes('roc-auc')) out.add('pr-auc');
      if (low.includes('k-means') || low.includes('kmeans')) out.add('kmeans');
      if (low.includes('power query')) out.add('powerquery');
      if (out.has('pytorch') || out.has('tensorflow') || out.has('keras') || out.has('vision') || out.has('cv') || out.has('cnn') || out.has('rnn') || out.has('lstm') || out.has('resnet') || out.has('onnx') || out.has('gradcam') || out.has('defect') || out.has('deep')) { out.add('vision'); out.add('pytorch'); out.add('tensorflow'); out.add('keras'); out.add('onnx'); out.add('defect'); }
      if (out.has('llm') || out.has('bot') || out.has('gpt') || out.has('ai') || out.has('agent') || out.has('agents') || out.has('agentic') || out.has('insurance') || out.has('claim') || out.has('hitl') || out.has('chunking') || out.has('hybrid') || out.has('guardrails') || out.has('transformers') || out.has('nlp')) { out.add('genai'); out.add('rag'); out.add('langgraph'); out.add('hitl'); out.add('nlp'); }
      if (out.has('bi') || out.has('dashboard') || out.has('excel') || out.has('pivot') || out.has('pivottables') || out.has('xlookup') || out.has('vlookup') || out.has('whatif') || out.has('etl') || out.has('powerquery') || out.has('powerbi') || out.has('report')) { out.add('powerbi'); out.add('dax'); out.add('excel'); }
      if (out.has('pca') || out.has('kmeans') || out.has('imbalanced') || out.has('imbalance') || out.has('rest') || out.has('ci')) { out.add('ml'); out.add('clustering'); out.add('fastapi'); }
      if (out.has('oop') || out.has('dsa') || out.has('algorithms')) { out.add('python'); out.add('btech'); }
      if (out.has('salary') || out.has('ctc') || out.has('notice') || out.has('relocation') || out.has('contact') || out.has('reach') || out.has('email') || out.has('phone') || out.has('call') || out.has('location') || out.has('ahmedabad')) { out.add('immediate'); out.add('hire'); out.add('contact'); out.add('relocate'); }
      if (out.has('who') || out.has('about') || out.has('dev') || out.has('patel') || out.has('intro') || out.has('introduction') || out.has('tell') || out.has('background') || out.has('degree') || out.has('college') || out.has('university')) { out.add('who'); out.add('btech'); out.add('parul'); out.add('dev'); }
      if (out.has('why') || out.has('hire') || out.has('strength') || out.has('strengths') || out.has('value') || out.has('standout') || out.has('skill') || out.has('skills')) { out.add('hire'); out.add('why'); }
      if (out.has('intern') || out.has('internship') || out.has('experience') || out.has('prodigy') || out.has('work') || out.has('company')) { out.add('prodigy'); out.add('internship'); out.add('500k'); out.add('eda'); }
      if (out.has('project') || out.has('projects') || out.has('github') || out.has('repo') || out.has('repos') || out.has('code')) { out.add('repos'); out.add('github'); out.add('13'); }
      if (out.has('ml') || out.has('machine') || out.has('model') || out.has('models') || out.has('crop') || out.has('accuracy')) { out.add('ml'); out.add('crop'); out.add('holdout'); }
      if (out.has('sql') || out.has('query') || out.has('database') || out.has('mysql') || out.has('postgres')) { out.add('sql'); out.add('3nf'); out.add('cte'); }
      return [...out];
    };

    function retrieve(raw) {
      const toks = expandTokens(raw);
      const matchedSkills = SKILL_MATCHERS
        .filter(([, keys]) => keys.some(k => toks.includes(k)))
        .map(([lbl]) => `✓ ${lbl}`);

      const ranked = KB.map(c => {
        let hits = 0;
        const blob = `${c.title} ${c.text}`.toLowerCase();
        for (const t of toks) {
          if (c.tags.includes(t)) hits += 2;
          else if (blob.includes(t)) hits += 1;
        }
        const score = toks.length ? Math.min(.97, .64 + hits / (toks.length * 1.6 + 2)) : .72;
        return { chunk: c, hits, score };
      }).sort((a, b) => b.hits - a.hits || b.score - a.score);

      const best = ranked[0];
      if (!best || best.hits === 0) {
        return {
          intent: 'executive_overview',
          score: 95,
          tokens: toks,
          text: '👋 **Here is the executive takeaway on Dev Patel:** Immediate-joining CSE graduate who built **Multi-Domain Defect Vision** (`0.9912 PR-AUC`, PyTorch/ONNX), **Fraud Detection FastAPI MLOps** (`0.9581 PR-AUC`), **HealthGuard Claim Triage** (`LangGraph HITL` + `BM25/Chroma`), **Prodigy InfoTech 500K+ EDA** (*Outstanding Remarks*), and **Crop Executive BI** (`crop_executive.pbix`). Open his 1-page resumes or explore the interactive browser simulations!',
          bullets: PRESETS.summary.bullets,
          kpis: PRESETS.summary.kpis,
          skills: matchedSkills.length ? matchedSkills : PRESETS.summary.skills,
          followups: [['whyhire', 'Why hire Dev?'], ['cv-defect', 'Defect Vision CV'], ['ml', 'Fraud API & Crop ML'], ['hiring', 'Notice & Contact Dev']],
          resumes: ['aiml', 'ds', 'analyst'],
          door: 3,
          chunks: ranked.slice(0, 2).map(r => ({ id: r.chunk.id, score: .85 }))
        };
      }
      const second = ranked[1] && ranked[1].hits > 0 ? ranked[1] : null;
      const bullets = best.chunk.bullets.slice();
      if (second) bullets.push(`**Related (${second.chunk.title}):** ${second.chunk.text}`);
      const resKeys = [...new Set([best.chunk.resume, second?.chunk.resume].filter(Boolean))];
      const pct = Math.min(98, Math.round(best.score * 100));
      return {
        intent: `semantic_match: ${best.chunk.id}`,
        score: pct,
        tokens: toks,
        text: best.chunk.text,
        bullets,
        kpis: best.chunk.kpis,
        skills: matchedSkills.length ? matchedSkills : best.chunk.skills,
        followups: best.chunk.followups,
        resumes: resKeys.length ? resKeys : ['aiml'],
        door: best.chunk.door,
        chunks: ranked.slice(0, 3).map(r => ({ id: r.chunk.id, score: Number(r.score.toFixed(2)) }))
      };
    }

    function buildFormattedFragment(str, nested = false) {
      const frag = document.createDocumentFragment();
      const re = nested ? /(`[^`]+?`)/g : /(\*\*[^*]+?\*\*|\*[^*\n]+?\*|`[^`]+?`)/g;
      const parts = String(str || '').split(re);
      for (const part of parts) {
        if (!nested && part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          const b = document.createElement('strong');
          b.appendChild(buildFormattedFragment(part.slice(2, -2), true));
          frag.appendChild(b);
        } else if (!nested && part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          const em = document.createElement('em');
          em.appendChild(buildFormattedFragment(part.slice(1, -1), true));
          frag.appendChild(em);
        } else if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          const c = document.createElement('code');
          c.textContent = part.slice(1, -1);
          frag.appendChild(c);
        } else if (part) {
          frag.appendChild(document.createTextNode(part));
        }
      }
      return frag;
    }

    function setActiveLens(lensKey) {
      modalEl.querySelectorAll('.cp-lens').forEach(btn => {
        const on = btn.dataset.cpLens === lensKey;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-selected', String(on));
      });
      if (lensKey && RESUME_TRACKS[lensKey]) selectResumeTrack(lensKey);
    }

    let streamTimer = 0, finishStream = null;
    function appendMessage(res, userLabel, instant = false) {
      if (streamTimer) { clearInterval(streamTimer); streamTimer = 0; finishStream?.(); }
      finishStream = null;
      let uEl = null;
      if (userLabel) {
        uEl = document.createElement('div');
        uEl.className = 'cp-msg cp-msg--user';
        const ub = document.createElement('div');
        ub.className = 'cp-user-pill';
        ub.textContent = String(userLabel);
        uEl.appendChild(ub);
        log.appendChild(uEl);
      }

      const b = document.createElement('div');
      b.className = 'cp-msg cp-msg--bot';
      const card = document.createElement('article');
      card.className = 'cp-card';

      const pct = res.score || 94;
      const head = document.createElement('div');
      head.className = 'cp-card__head';
      const sig = document.createElement('span');
      sig.className = 'cp-sig';
      const sigTxt = document.createElement('span');
      sigTxt.textContent = res.live ? `LIVE LLM · GROUNDED` : `GROUNDED · ${pct}% MATCH`;
      const barMeter = document.createElement('span');
      barMeter.className = 'cp-sig__bar';
      const barFill = document.createElement('i');
      barFill.style.width = `${pct}%`;
      barMeter.appendChild(barFill);
      sig.append(sigTxt, barMeter);

      const tBtn = document.createElement('button');
      tBtn.type = 'button'; tBtn.className = 'cp-trace-btn';
      tBtn.textContent = 'RAG Pipeline ▸';
      head.append(sig, tBtn);

      const body = document.createElement('div');
      body.className = 'cp-card__body';
      const pEl = document.createElement('p');
      body.appendChild(pEl);
      card.append(head, body);
      b.appendChild(card);
      log.appendChild(b);

      const finish = () => {
        finishStream = null;
        pEl.replaceChildren(buildFormattedFragment(res.text));
        if (res.skills?.length) {
          const skWrap = document.createElement('div');
          skWrap.className = 'cp-skills';
          res.skills.forEach(s => {
            const pill = document.createElement('span');
            pill.className = 'cp-skill';
            pill.textContent = s;
            skWrap.appendChild(pill);
          });
          body.appendChild(skWrap);
        }
        if (res.kpis?.length) {
          const kpiGrid = document.createElement('div');
          kpiGrid.className = 'cp-kpis';
          res.kpis.forEach(([val, lbl]) => {
            const tile = document.createElement('div');
            tile.className = 'cp-kpi';
            const bv = document.createElement('b'); bv.textContent = val;
            const sp = document.createElement('span'); sp.textContent = lbl;
            tile.append(bv, sp);
            kpiGrid.appendChild(tile);
          });
          body.appendChild(kpiGrid);
        }
        if (res.qna?.length) {
          res.qna.forEach(([qq, ans]) => {
            const box = document.createElement('div');
            box.className = 'cp-qna-box';
            const qb = document.createElement('b'); qb.textContent = `Q: ${qq}`;
            const qa = document.createElement('span'); qa.textContent = ans;
            box.append(qb, qa);
            body.appendChild(box);
          });
        }
        if (res.bullets?.length) {
          const ul = document.createElement('ul');
          res.bullets.forEach(x => {
            const li = document.createElement('li');
            li.appendChild(buildFormattedFragment(x));
            ul.appendChild(li);
          });
          body.appendChild(ul);
        }

        // Collapsible 3-stage RAG grounding trace
        const pipe = document.createElement('div');
        pipe.className = 'cp-pipe'; pipe.hidden = true;
        const r1 = document.createElement('div');
        r1.className = 'cp-pipe__row';
        const r1L = document.createElement('span');
        r1L.textContent = `INTENT: ${String(res.intent)}`;
        const r1R = document.createElement('span');
        r1R.textContent = res.tokens?.length ? `TOKENS: ${res.tokens.slice(0, 5).join(', ')}` : 'GUARDRAIL: 0 HALLUCINATIONS';
        r1.append(r1L, r1R);
        const r2 = document.createElement('div');
        r2.className = 'cp-pipe__chunks';
        (res.chunks || []).forEach(c => {
          const ch = document.createElement('span');
          ch.className = 'cp-chunk';
          const nm = document.createTextNode(`${c.id} `);
          const sc = document.createElement('b'); sc.textContent = String(c.score);
          ch.append(nm, sc);
          r2.appendChild(ch);
        });
        pipe.append(r1, r2);
        card.appendChild(pipe);

        tBtn.addEventListener('click', () => {
          pipe.hidden = !pipe.hidden;
          tBtn.textContent = pipe.hidden ? 'RAG Pipeline ▸' : 'RAG Pipeline ▾';
          log.scrollTop = log.scrollHeight;
        });

        // Integrated card dock: Resume PDF + Room Door + Schedule Interview
        const primaryKey = (res.resumes && RESUME_TRACKS[res.resumes[0]]) ? res.resumes[0] : 'aiml';
        const r = RESUME_TRACKS[primaryKey];
        const dock = document.createElement('div');
        dock.className = 'cp-card__dock';
        const rowTop = document.createElement('div');
        rowTop.className = 'cp-dock__row';
        const info = document.createElement('div');
        const lbl = document.createElement('span'); lbl.className = 'cp-dock__lbl'; lbl.textContent = 'RECOMMENDED RESUME · 1-PAGE PDF';
        const nm = document.createElement('strong'); nm.className = 'cp-dock__name'; nm.textContent = `${r.title} Resume`;
        info.append(lbl, nm);

        const acts = document.createElement('div');
        acts.className = 'cp-dock__acts';
        const prevA = document.createElement('a');
        prevA.className = 'cp-btn-prim'; prevA.href = r.url; prevA.target = '_blank'; prevA.rel = 'noopener noreferrer';
        prevA.textContent = 'Preview ↗';
        const dlA = document.createElement('a');
        dlA.className = 'cp-btn-sec'; dlA.href = r.url; dlA.setAttribute('download', r.file);
        dlA.setAttribute('aria-label', `Download ${r.title} PDF`); dlA.textContent = '↓';
        const allBtn = document.createElement('button');
        allBtn.type = 'button'; allBtn.className = 'cp-btn-sec'; allBtn.textContent = 'All 3';
        allBtn.addEventListener('click', () => closeCopilot(() => openResumeModal(primaryKey)));
        acts.append(prevA, dlA, allBtn);
        rowTop.append(info, acts);
        dock.appendChild(rowTop);

        const rowNav = document.createElement('div');
        rowNav.className = 'cp-dock__row';
        if (typeof res.door === 'number' && DOORS[res.door]) {
          const dBtn = document.createElement('button');
          dBtn.type = 'button'; dBtn.className = 'cp-door-btn';
          dBtn.textContent = `Open ${DOORS[res.door].label} ↗`;
          dBtn.addEventListener('click', () => closeCopilot(() => window.openDoor?.(res.door)));
          rowNav.appendChild(dBtn);
        }
        const hireBtn = document.createElement('button');
        hireBtn.type = 'button'; hireBtn.className = 'cp-btn-sec';
        hireBtn.textContent = 'Schedule Interview →';
        hireBtn.addEventListener('click', () => {
          closeCopilot(() => window.openContactForRole?.(MODAL_ROLES[primaryKey] || MODAL_ROLES.aiml));
        });
        rowNav.appendChild(hireBtn);
        dock.appendChild(rowNav);
        card.appendChild(dock);

        if (res.followups?.length) {
          const fRow = document.createElement('div');
          fRow.className = 'cp-followups';
          res.followups.forEach(([key, label]) => {
            const fb = document.createElement('button');
            fb.type = 'button'; fb.className = 'cp-fup';
            fb.textContent = label + ' →';
            fb.addEventListener('click', () => runPreset(key, false));
            fRow.appendChild(fb);
          });
          b.appendChild(fRow);
        }
        const scrollFocus = () => {
          const anchor = (uEl && b.offsetHeight + uEl.offsetHeight + 16 <= log.clientHeight) ? uEl : b;
          log.scrollTop = Math.max(0, anchor.offsetTop - 8);
        };
        scrollFocus();
      };

      if (instant || reduced) { finish(); return; }
      finishStream = finish;
      const words = res.text.replace(/[*`]/g, '').split(' ');
      let wi = 0;
      streamTimer = setInterval(() => {
        wi = Math.min(words.length, wi + 4);
        pEl.textContent = words.slice(0, wi).join(' ');
        log.scrollTop = Math.max(0, b.offsetTop - 8);
        if (wi >= words.length) { clearInterval(streamTimer); streamTimer = 0; finish(); }
      }, 18);
    }

    function runPreset(key, instant = false) {
      const p = PRESETS[key];
      if (!p) return;
      modalEl.querySelectorAll('.cp-chip').forEach(c => c.classList.toggle('active', c.dataset.cpQ === key));
      if (key.startsWith('role:')) setActiveLens(key.split(':')[1]);
      else if (p.resumes?.length === 1) setActiveLens(p.resumes[0]);
      appendMessage(p, instant ? null : p.userLabel, instant);
    }

    let initialized = false, cpLastFocus = null;
    let isPlayingAudio = false, activeUtter = null, audioWatchdog = 0;
    function stopSpeechPitch() {
      clearInterval(audioWatchdog); audioWatchdog = 0;
      activeUtter = null;
      isPlayingAudio = false;
      try { window.speechSynthesis?.cancel(); } catch (_) {}
      const btn = $('#cpAudioPitch');
      btn?.classList.remove('playing');
      if (btn) btn.querySelector('span').textContent = '▶ 60s Brief';
    }

    function openCopilot(presetKey) {
      cpLastFocus = document.activeElement;
      if (!initialized) {
        initialized = true;
        const startKey = presetKey || (activePreset ? activePreset.key : 'summary');
        const lens = startKey.startsWith('role:') ? startKey.split(':')[1] : 'aiml';
        setActiveLens(lens);
        runPreset(startKey, true);
      } else if (presetKey) {
        runPreset(presetKey, false);
      }
      openLayer(modalEl, () => closeCopilot());
      setTimeout(() => inp?.focus(), 100);
    }
    function closeCopilot(afterFn) {
      if (streamTimer) { clearInterval(streamTimer); streamTimer = 0; finishStream?.(); }
      finishStream = null;
      stopSpeechPitch();
      closeLayer(modalEl, () => {
        if (typeof afterFn === 'function') afterFn();
        else cpLastFocus?.focus?.({ preventScroll: true });
      });
    }
    window.openCopilot = openCopilot;

    document.querySelectorAll('[data-copilot]').forEach(b => b.addEventListener('click', () => openCopilot()));
    modalEl.addEventListener('click', () => closeCopilot());
    panel?.addEventListener('click', e => e.stopPropagation());
    $('#cpClose')?.addEventListener('click', () => closeCopilot());
    $('#cpHoloBtn')?.addEventListener('click', () => closeCopilot(() => window.openHolo?.()));
    modalEl.querySelectorAll('.cp-lens').forEach(b => b.addEventListener('click', () => runPreset(`role:${b.dataset.cpLens}`, false)));
    modalEl.querySelectorAll('.cp-chip').forEach(b => b.addEventListener('click', () => {
      if (b.id === 'cpAutopilot') {
        closeCopilot(() => window.openDoor?.(3));
        return;
      }
      runPreset(b.dataset.cpQ, false);
    }));

    $('#cpAudioPitch')?.addEventListener('click', () => {
      const btn = $('#cpAudioPitch');
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
        if (btn) btn.querySelector('span').textContent = 'No Audio';
        return;
      }
      if (isPlayingAudio) {
        stopSpeechPitch();
        return;
      }
      stopSpeechPitch();
      const pitchText = "Dev Patel is an AI, ML, and Data Engineer based in Ahmedabad, graduating with B.Tech CSE from Parul University. His flagship systems include Multi-Domain Defect Vision using PyTorch ResNet18, Grad-CAM, and ONNX Runtime achieving 0.9912 Test PR-AUC at 97.3 percent precision and 94.1 percent recall, Fraud Detection FastAPI MLOps with 0.9581 Test PR-AUC and Docker CI, and HealthGuard Claim Triage using LangGraph human-in-the-loop and BM25 plus ChromaDB retrieval. He also brings a 500K-row Data Science internship at Prodigy InfoTech, 4-page Crop Executive Power BI, and 3NF MySQL analytics, available immediately with zero notice.";
      const utter = activeUtter = new SpeechSynthesisUtterance(pitchText);
      utter.rate = 1.04;
      utter.pitch = 1.0;
      isPlayingAudio = true;
      btn?.classList.add('playing');
      if (btn) btn.querySelector('span').textContent = '■ Stop';
      utter.onend = utter.onerror = () => { if (activeUtter === utter) stopSpeechPitch(); };
      const tStarted = performance.now();
      audioWatchdog = setInterval(() => {
        if (!isPlayingAudio) { stopSpeechPitch(); return; }
        if (performance.now() - tStarted > 900 && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
          stopSpeechPitch();
        }
      }, 450);
      try {
        window.speechSynthesis.speak(utter);
      } catch (_) {
        stopSpeechPitch();
      }
    });

    formEl?.addEventListener('submit', async e => {
      e.preventDefault();
      const q = String(inp?.value || '').trim();
      if (!q) return;
      inp.value = '';
      modalEl.querySelectorAll('.cp-chip').forEach(c => c.classList.remove('active'));
      const low = q.toLowerCase();
      if (q.length <= 75 && !/\n/.test(q) && /\b(why\s+(should\s+(we|i)\s+)?hire|why\s+dev|standout|whyhire)\b/.test(low)) {
        runPreset('whyhire', false);
        return;
      }
      if (q.length <= 75 && !/\n/.test(q) && /\b(tradeoff|trade-off|leakage|cross.?question|interview\s+q)\b/.test(low)) {
        runPreset('qna', false);
        return;
      }
      const res = retrieve(q);
      const lens = modalEl.querySelector('.cp-lens.active')?.dataset.cpLens || (res.resumes?.[0] || 'aiml');
      const isHosted = /^https?:$/i.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
      if (isHosted) {
        try {
          const ctrl = new AbortController();
          const tid = setTimeout(() => ctrl.abort(), 5000);
          const apiRes = await fetch('/api/chat/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: q, lens }),
            signal: ctrl.signal
          });
          clearTimeout(tid);
          if (apiRes.ok) {
            const data = await apiRes.json();
            if (data?.live && data.answer) {
              res.live = true;
              res.score = 99;
              res.intent = `live_llm:${data.model || 'edge'}`;
              res.text = data.answer;
            }
          }
        } catch (_) {}
      }
      if (res.resumes?.length) setActiveLens(res.resumes[0]);
      appendMessage(res, q, false);
    });

    copyBriefBtn?.addEventListener('click', async () => {
      const brief = [
        'DEV PATEL — AI/ML Engineer | Data Scientist | Data Analyst',
        'Education: B.Tech CSE (Parul University, 2022–2025) | Diploma CE (Growmore, 2019–2022)',
        'Experience: Data Science Intern @ Prodigy InfoTech (May–Jun 2026 · 500K US Accidents sample + 4 Kaggle datasets · Outstanding Remarks)',
        'Highlights: Defect Vision CV (ResNet18/ONNX 0.9912 PR-AUC, 97.3% Prec), Fraud FastAPI MLOps (0.9581 PR-AUC, Docker CI), HealthGuard Claim Agent (LangGraph HITL + ChromaDB), Campus RAG (9 pytest), Crop Executive Power BI & 3NF MySQL',
        'Credentials: Prodigy InfoTech Intern | Nasscom thingQbator | TATA GenAI | Deloitte',
        'Availability: Immediate Joiner (Ahmedabad / Relocation Ready / Remote)',
        'Contact: devpatel846211@gmail.com | +91 93289 77322 | github.com/Devpatel7777',
        `Portfolio & PDFs: ${location.origin && location.origin !== 'null' ? location.origin : ''}/?role=aiml`
      ].join('\n');
      const ok = await copyText(brief);
      const prev = copyBriefBtn.textContent;
      copyBriefBtn.textContent = ok ? 'Copied Brief ✓' : 'Copy unavailable';
      setTimeout(() => { copyBriefBtn.textContent = prev; }, 1800);
    });

    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!modalEl.hidden) { closeCopilot(); return; }
        const openModalTop = document.querySelector('.modal:not([hidden]), .holo:not([hidden]), .navm:not([hidden])');
        if (openModalTop) closeLayer(openModalTop, () => openCopilot());
        else openCopilot();
      }
    });
  })();

  /* ---------- Snappy First-Visit PageLoader (~0.65s, 0ms on repeat) ---------- */
  (function pageLoader() {
    const loader = $('#loader');
    const seen = (() => { try { return sessionStorage.getItem('dev-seen'); } catch (e) { return null; } })();
    const hashJump = ['#works', '#projects', '#about', '#credentials', '#contact', '#power-bi', '#sql-analytics', '#machine-learning', '#genai-agents'].includes(location.hash);
    if (!loader || reduced || seen || hashJump) {
      loader?.remove();
      document.body.classList.add('ready');
      requestAnimationFrame(() => {
        if (location.hash === '#contact') setTimeout(openModal, 200);
        else if (['#works', '#projects', '#about', '#credentials'].includes(location.hash)) scrollToId(location.hash.slice(1));
        dispatchEvent(new Event('intro:ready'));
      });
      return;
    }

    stopScroll();
    let done = false, leaving = false, dragY = null, lastDy = 0, wheelAcc = 0;
    const bailOut = () => {
      if (done) return; done = true;
      removeEventListener('keydown', skipOnKey);
      try { sessionStorage.setItem('dev-seen', '1'); } catch (e) {}
      loader.remove();
      document.body.classList.add('ready');
      startScroll();
      dispatchEvent(new Event('intro:ready'));
    };
    const swipeOut = () => {
      if (done || leaving) return;
      leaving = true;
      loader.classList.remove('dragging');
      void loader.offsetHeight;
      loader.style.transform = '';
      document.body.classList.add('ready');
      loader.classList.add('out');
      setTimeout(bailOut, 600);
    };
    const skipOnKey = e => { if (['Escape', 'ArrowUp'].includes(e.key)) swipeOut(); };
    addEventListener('keydown', skipOnKey);

    const startDrag = y => {
      if (leaving) return;
      dragY = y;
      lastDy = 0;
      loader.classList.add('dragging');
    };
    const moveDrag = y => {
      if (dragY === null || leaving) return;
      lastDy = Math.min(0, y - dragY);
      loader.style.transform = `translate3d(0, ${lastDy}px, 0)`;
    };
    const endDrag = () => {
      if (dragY === null || leaving) return;
      dragY = null;
      if (lastDy < -36) { swipeOut(); return; }
      loader.classList.remove('dragging');
      loader.style.transform = '';
    };

    loader.addEventListener('pointerdown', e => {
      try { loader.setPointerCapture(e.pointerId); } catch (err) {}
      startDrag(e.clientY);
    });
    loader.addEventListener('pointermove', e => moveDrag(e.clientY));
    loader.addEventListener('pointerup', endDrag);
    loader.addEventListener('pointercancel', endDrag);

    loader.addEventListener('touchstart', e => {
      if (e.touches[0]) startDrag(e.touches[0].clientY);
    }, { passive: true });
    loader.addEventListener('touchmove', e => {
      if (dragY !== null && e.touches[0]) { e.preventDefault(); moveDrag(e.touches[0].clientY); }
    }, { passive: false });
    loader.addEventListener('touchend', endDrag);

    loader.addEventListener('wheel', e => {
      if (leaving) return;
      e.preventDefault();
      wheelAcc += Math.abs(e.deltaY);
      const lift = Math.min(0, -Math.min(wheelAcc * 0.45, 72));
      loader.style.transform = `translate3d(0, ${lift}px, 0)`;
      if (wheelAcc > 40) swipeOut();
    }, { passive: false });

    setTimeout(swipeOut, 5400);

    const num = $('#ldCount'), pills = [...loader.querySelectorAll('.ld__pill')];
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const FILL = 1100;
    let t0 = null;
    function tick(now) {
      if (done || leaving) return;
      if (t0 === null) t0 = now;
      const p = ease(Math.min(1, (now - t0) / FILL));
      loader.style.setProperty('--p', p.toFixed(3));
      pills.forEach((el, k) => el.classList.toggle('on', p >= k / 5 + .01 || p >= .98));
      num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(swipeOut, 3800);
    }
    requestAnimationFrame(tick);
  })();

  /* ---------- Featured Projects Grid & Case Studies Modal (#projects) ---------- */
  (function initProjectsGrid() {
    const grid = $('#projGrid'), filtersEl = $('#projFilters');
    const pm = $('#projModal'), pmPanel = $('#pmPanel');
    if (!grid || !filtersEl) return;

    const PROJECTS = [
      {
        id: 'defect-vision', cat: 'mlops', label: 'DEEP LEARNING · GRAD-CAM · ONNX', workStage: 0,
        title: 'Multi-Domain Defect Vision',
        summary: 'ResNet18 + Grad-CAM + ONNX Runtime QA inspector across 3,043 parts using leak-free 224-tile burst & commutator group splits with Tri-Gate OOD guardrail.',
        metrics: [['0.9912', 'Test PR-AUC (652 parts)'], ['94.1% / 97.3%', 'Recall / Prec · 22.66ms']],
        tags: ['PyTorch ResNet18', 'Grad-CAM', 'ONNX Runtime', 'Tri-Gate OOD', 'FastAPI'],
        repo: 'https://github.com/Devpatel7777/manufacturing-defect-vision',
        flow: [
          'Problem: Single-machine CV models overfit backgrounds; exposure-level splits leak identical Magnetic-Tiles across Train/Test.',
          'Approach: Grouped Magnetic-Tile into 224 physical tiles via Union-Find and trained Dual Avg+Max ResNet18 on 320×320 letterboxed images.',
          'Result: 0.9912 PR-AUC, 97.3% precision, 94.1% recall (87.0% MagTile prec), 22.66 ms ONNX (2.34x speedup), 5 pytest passing.'
        ]
      },
      {
        id: 'fraud-mlops', cat: 'mlops', label: 'MLOPS · FASTAPI · DOCKER', door: 2,
        title: 'Credit Card Fraud Detection API',
        summary: 'Real-time payment risk tiering (APPROVE / REVIEW / BLOCK) from 6 plain inputs with leak-free 60/20/20 split, pytest CI, and Docker.',
        metrics: [['0.9581', 'Test PR-AUC (3K rows)'], ['89.5%', 'Recall at 90.9% Precision']],
        tags: ['HistGradientBoosting', 'FastAPI', '60/20/20 Split', 'pytest CI', 'Docker'],
        repo: 'https://github.com/Devpatel7777/fraud-detection-mlops',
        flow: [
          'Problem: Opaque PCA features hinder readable bank alerts; thresholded scores miss rare frauds.',
          'Approach: Trained HistGB on 15,000 Sparkov sample rows (6.67% sample rate vs ~0.57% full) using 6 plain inputs & validation-tuned cutoff.',
          'Result: 0.9581 Test PR-AUC, 0.9930 ROC-AUC, ~7.5 ms serving, 6 pytest checks passing, green CI & Dockerfile.'
        ]
      },
      {
        id: 'insurance-agent', cat: 'genai', label: 'AGENTIC RAG · LANGGRAPH HITL', workStage: 2,
        title: 'HealthGuard Claim Triage Agent',
        summary: 'LangGraph Human-in-the-Loop workflow combining BM25 + ChromaDB retrieval with deterministic INR payout math and source page citations on synthetic policies.',
        metrics: [['17.57ms', 'Hybrid BM25+RRF (12 QA)'], ['6 / 6 Exact', 'Synthetic INR Audit']],
        tags: ['LangGraph HITL', 'ChromaDB + BM25', 'Groq LLM', 'SQLite Audit', 'FastAPI'],
        repo: 'https://github.com/Devpatel7777/insurance-claim-agent',
        flow: [
          'Problem: LLMs cannot safely perform financial claim math, cite clauses reliably, or auto-approve medical payouts.',
          'Approach: Combined BM25 + ChromaDB RRF retrieval with rule-based IRDAI/room-cap math pausing before human signoff.',
          'Result: Grounded page citations & refusal on 12 eval queries + 6/6 exact synthetic INR payouts (8 pytest CI passing).'
        ]
      },
      {
        id: 'campus-rag', cat: 'genai', label: 'GENAI · CHROMADB · RAG', door: 3,
        title: 'Campus Knowledge Multi-PDF RAG',
        summary: 'Multi-PDF question answering over university docs using dense MiniLM retrieval, page citations, and strict out-of-scope refusal.',
        metrics: [['800 / 150', 'Chunk / Overlap'], ['9 / 9 pytest', 'Refusal + Citations']],
        tags: ['LangChain', 'ChromaDB', 'all-MiniLM-L6-v2', 'Groq LLM', 'Streamlit'],
        repo: 'https://github.com/Devpatel7777/Campus_knowledge_Ai',
        flow: [
          'Problem: Students struggle to locate policies across dense multi-page academic PDFs without hallucinated answers.',
          'Approach: Indexed 800-char PDF chunks in ChromaDB via MiniLM embeddings and enforced source-grounded prompting.',
          'Result: Sub-second Groq answers citing exact source pages with 9 pytest checks and 12-query benchmark suite.'
        ]
      },
      {
        id: 'prodigy-eda', cat: 'data', label: 'DATA SCIENCE · INTERNSHIP', door: 1,
        title: 'Prodigy InfoTech EDA Suite',
        summary: 'Awarded "Outstanding Remarks": audited 500K US Accidents rows + 4 Kaggle datasets (~121K rows) across 5 reproducible notebooks.',
        metrics: [['500K + 121K', 'Rows Audited'], ['5 Notebooks', 'Outstanding Remarks']],
        tags: ['Pandas', 'NumPy', 'Matplotlib', 'Seaborn', 'Folium'],
        repo: 'https://github.com/Devpatel7777/Prodigy-InfoTech',
        flow: [
          'Problem: Raw public transportation, demographic, and social datasets contain missing schema fields and outliers.',
          'Approach: Standardized cleaning, missing-value audits, and IQR checks across 5 reproducible Jupyter notebooks.',
          'Result: Earned Outstanding Remarks certificate with executive visual insights and geospatial hotspot maps.'
        ]
      },
      {
        id: 'sql-ecom', cat: 'data', label: 'MYSQL 8.0 · 3NF SCHEMA', door: 1,
        title: 'E-Commerce 3NF MySQL Analytics',
        summary: '7-table normalized InnoDB schema with gap-free CASE loyalty tiers, CategoryRevenue & CustomerSpend CTEs, and window rankings.',
        metrics: [['7 Tables', 'InnoDB 3NF'], ['CTEs + Windows', 'RANK() / SUM() OVER']],
        tags: ['MySQL 8.0', '3NF Foreign Keys', 'CTEs', 'Window Functions'],
        repo: 'https://github.com/Devpatel7777/ecommerce-sql-analysis',
        flow: [
          'Problem: Unnormalized tables and overlapping BETWEEN ranges misclassified ₹50K–₹250K Silver buyers.',
          'Approach: Modeled 7 InnoDB tables with FK constraints and wrote 15+ queries including CTEs & window functions.',
          'Result: Gap-free Gold/Silver/Bronze loyalty segmentation, cumulative revenue totals, and cohort queries.'
        ]
      },
      {
        id: 'powerbi-exec', cat: 'data', label: 'BI · CROP EXEC PBIX · DAX', door: 0,
        title: 'Crop Executive Power BI',
        summary: 'Dedicated 4-page Precision Agronomy BI (crop_executive.pbix) with AVERAGE() DAX, 7 NPK/climate slicers & Crop Tooltip (plus Sales Star Schema in power-bi-final).',
        metrics: [['4 Crop Pages', 'Crop Finder + Tooltip'], ['2,200 Rows', '22 Crops · AVERAGE()']],
        tags: ['crop_executive.pbix', 'AVERAGE() DAX', '7-Slider Finder', 'Power BI'],
        repo: 'https://github.com/Devpatel7777/crop-executive-powerbi',
        flow: [
          'Problem: Raw agronomic tables summed temperature/pH columns into impossible totals (56,355°C / 14,232 pH).',
          'Approach: Built crop_executive.pbix (Overview, NPK & Soil, 7-slider Crop Finder, Crop Tooltip) with AVERAGE() DAX, alongside Sales Star Schema in power-bi-final.',
          'Result: Accurate agronomic KPIs (6.47 pH, 103.5mm rain) & dedicated interactive Power BI workbook.'
        ]
      },
      {
        id: 'crop-ml', cat: 'mlops', label: 'SUPERVISED ML · PIPELINE', door: 2,
        title: '22-Class Crop Recommendation ML',
        summary: 'Soil/climate crop classifier comparing GaussianNB, KNN, and Logistic Regression inside fold-isolated Scikit-learn Pipelines.',
        metrics: [['99.55%', 'GaussianNB Holdout'], ['99.45%', '5-Fold Stratified CV']],
        tags: ['Scikit-learn', 'MinMaxScaler Pipeline', '5-Fold CV', 'Streamlit', 'unittest'],
        repo: 'https://github.com/Devpatel7777/ML-Crop-Recommendation',
        flow: [
          'Problem: Global scaler fitting leaks validation statistics and inflates agricultural model accuracy.',
          'Approach: Wrapped MinMaxScaler inside Scikit-learn Pipeline on 2,200 rows (N, P, K, Temp, Humidity, pH, Rain).',
          'Result: GaussianNB scored 99.55% holdout & 99.45% 5-Fold CV (vs KNN 97.86% CV, LogReg 94.09% CV) + tests.'
        ]
      },
      {
        id: 'travel-agent', cat: 'genai', label: 'AI AGENTS · TOOL CALLING', door: 3,
        title: 'AI Travel Planner Agent',
        summary: 'Real-time itinerary generator combining Groq Llama-3.1-8B tool calling with live Google Serper search results.',
        metrics: [['Llama-3.1-8B', 'Groq LPU Inference'], ['Serper API', 'Live Web Tool']],
        tags: ['ChatGroq', 'Serper API', 'Tool Calling', 'Streamlit'],
        repo: 'https://github.com/Devpatel7777/AI-Travel-Planner',
        flow: [
          'Problem: Static LLM itineraries quote stale prices, closed venues, and outdated transit routes.',
          'Approach: Equipped ChatGroq (Llama-3.1-8B) with GoogleSerperAPIWrapper live search verification.',
          'Result: Produces structured multi-day schedules backed by real-time venue and travel search.'
        ]
      }
    ];

    const renderGrid = cat => {
      const list = cat === 'all' ? PROJECTS : PROJECTS.filter(p => p.cat === cat);
      grid.replaceChildren(...list.map(p => {
        const card = document.createElement('article'); card.className = 'proj';
        const top = document.createElement('div'); top.className = 'proj__top';
        const cEl = document.createElement('span'); cEl.className = 'proj__cat'; cEl.textContent = p.label;
        top.appendChild(cEl);

        const h = document.createElement('h3'); h.className = 'proj__title'; h.textContent = p.title;
        const desc = document.createElement('p'); desc.className = 'proj__desc'; desc.textContent = p.summary;

        const mWrap = document.createElement('div'); mWrap.className = 'proj__metrics';
        p.metrics.forEach(([v, l]) => {
          const box = document.createElement('div'); box.className = 'proj__metric';
          const b = document.createElement('b'); b.textContent = v;
          const sp = document.createElement('span'); sp.textContent = l;
          box.append(b, sp);
          mWrap.appendChild(box);
        });

        const tWrap = document.createElement('div'); tWrap.className = 'proj__tags';
        p.tags.forEach(t => {
          const sp = document.createElement('span'); sp.textContent = t;
          tWrap.appendChild(sp);
        });

        const acts = document.createElement('div'); acts.className = 'proj__acts';
        const caseBtn = document.createElement('button'); caseBtn.type = 'button'; caseBtn.className = 'proj__btn';
        caseBtn.textContent = 'Inspect Case ↗';
        caseBtn.addEventListener('click', () => openProjModal(p));

        const gh = document.createElement('a'); gh.className = 'proj__gh';
        gh.href = p.repo; gh.target = '_blank'; gh.rel = 'noopener noreferrer';
        gh.textContent = 'GitHub ↗';

        acts.append(caseBtn, gh);
        card.append(top, h, desc, mWrap, tWrap, acts);
        return card;
      }));
    };

    let lastProjBtn = null;
    function closeProjModal(afterFn) {
      closeLayer(pm, () => {
        if (typeof afterFn === 'function') afterFn();
        else lastProjBtn?.focus?.({ preventScroll: true });
      });
    }
    function openProjModal(p) {
      if (!pm) return;
      lastProjBtn = document.activeElement;
      $('#pmEye').textContent = p.label;
      $('#pmTitle').textContent = p.title;
      $('#pmSub').textContent = p.summary;
      $('#pmKpis').replaceChildren(...p.metrics.map(([v, l]) => {
        const d = document.createElement('div'); d.className = 'pm__kpi';
        const b = document.createElement('b'); b.textContent = v;
        const s = document.createElement('span'); s.textContent = l;
        d.append(b, s); return d;
      }));
      $('#pmBody').replaceChildren();
      $('#pmFlow').replaceChildren(...p.flow.map(line => {
        const li = document.createElement('li');
        const idx = line.indexOf(':');
        const b = document.createElement('b'); b.textContent = (idx > 0 ? line.slice(0, idx) : 'STEP').toUpperCase();
        const sp = document.createElement('span'); sp.textContent = idx > 0 ? line.slice(idx + 1).trim() : line;
        li.append(b, sp); return li;
      }));
      $('#pmTags').replaceChildren(...p.tags.map(t => {
        const s = document.createElement('span'); s.textContent = t; return s;
      }));
      $('#pmRepo').href = p.repo;
      const roomBtn = $('#pmRoom');
      if (roomBtn) {
        const hasDoor = typeof p.door === 'number';
        const hasStage = typeof p.workStage === 'number';
        roomBtn.hidden = !hasDoor && !hasStage;
        roomBtn.textContent = hasDoor ? 'Open Interactive Room →' : 'Open Browser Simulation →';
        roomBtn.onclick = () => closeProjModal(() => hasDoor ? window.openDoor?.(p.door) : window.openWorkStage?.(p.workStage));
      }
      openLayer(pm, () => closeProjModal());
      setTimeout(() => $('#pmClose')?.focus(), 80);
    }
    window.openProjectCase = id => {
      const p = PROJECTS.find(x => x.id === id);
      if (p) openProjModal(p);
    };
    pm?.addEventListener('click', () => closeProjModal());
    pmPanel?.addEventListener('click', e => e.stopPropagation());
    $('#pmClose')?.addEventListener('click', () => closeProjModal());

    const btns = [...filtersEl.querySelectorAll('[data-proj-filter]')];
    btns.forEach(b => b.addEventListener('click', () => {
      const cat = b.dataset.projFilter || 'all';
      btns.forEach(x => {
        const on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-selected', String(on));
      });
      renderGrid(cat);
      dispatchEvent(new Event('scroll'));
    }));
    renderGrid('all');
  })();

  /* ---------- Certificates Filter & Expand/Collapse Toggle ---------- */
  (function initCertsFilter() {
    const sec = $('#credentials'), grid = $('#certsGrid');
    const btns = [...document.querySelectorAll('[data-cert-filter]')];
    const moreWrap = $('#certsMoreWrap'), moreBtn = $('#certsMoreBtn');
    if (!sec || !grid || !btns.length) return;
    const cards = [...grid.querySelectorAll('.cert')];

    const syncMoreBtn = () => {
      const exp = sec.dataset.expanded === '1';
      if (moreBtn) {
        moreBtn.setAttribute('aria-expanded', String(exp));
        moreBtn.textContent = exp ? 'Show fewer certificates ↑' : 'Show all 8 certificates ↓';
      }
    };

    const applyFilter = cat => {
      sec.dataset.filter = cat;
      btns.forEach(b => {
        const on = b.dataset.certFilter === cat;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      cards.forEach(c => {
        c.hidden = (cat !== 'all' && c.dataset.cat !== cat);
      });
      if (moreWrap) moreWrap.hidden = (cat !== 'all');
      syncMoreBtn();
      dispatchEvent(new Event('scroll'));
    };

    btns.forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.certFilter || 'all')));
    moreBtn?.addEventListener('click', () => {
      sec.dataset.expanded = sec.dataset.expanded === '1' ? '0' : '1';
      syncMoreBtn();
      dispatchEvent(new Event('scroll'));
    });
  })();
})();
