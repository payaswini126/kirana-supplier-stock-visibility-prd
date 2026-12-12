/* StockSeen showcase interactions (plain JS, no build step). Payaswini N, 2026. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = n => Number(n).toLocaleString('en-IN');

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  function startLenis() {
    if (reduce || !window.Lenis) return;
    lenis = new window.Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length > 1 && $(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -80 }); }
    }));
  }

  /* ---------- nav shrink + hero scroll progress ---------- */
  const nav = $('#nav');
  let scrollP = 0;
  function onScroll() {
    const y = window.scrollY;
    nav && nav.classList.toggle('small', y > 40);
    const hero = $('.hero');
    if (hero) scrollP = Math.min(1, Math.max(0, y / (hero.offsetHeight * 0.75)));
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- appear on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
  function observe(root = document) { $$('.reveal,.panel,.pillbars', root).forEach(el => io.observe(el)); }
  /* clip-path wipes: a fully clipped element never reports as intersecting, so watch its parent instead */
  const wio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { $$(':scope > .wipe', e.target).forEach(w => w.classList.add('in')); wio.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  new Set($$('.wipe').map(w => w.parentElement)).forEach(p => wio.observe(p));

  /* stagger children in grids */
  $$('.bento,.insights,.personas,.jobs,.forces').forEach(g => [...g.children].forEach((c, i) => c.style.transitionDelay = (i % 6) * 70 + 'ms'));

  /* ---------- count up ---------- */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    cio.unobserve(el);
    if (reduce) return;
    const t0 = performance.now(), d = 1300;
    const step = t => { const k = Math.min(1, (t - t0) / d), v = to * (1 - Math.pow(1 - k, 3));
      el.textContent = dec ? v.toFixed(dec) : fmt(Math.round(v)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$('.count').forEach(el => cio.observe(el));

  /* ---------- magnetic buttons + tilt cards ---------- */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    $$('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px,${(e.clientY - r.top - r.height / 2) * 0.32}px)`; });
      b.addEventListener('pointerleave', () => b.style.transform = '');
    });
    $$('.tilt').forEach(c => {
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 7}deg) translateY(-4px)`; });
      c.addEventListener('pointerleave', () => c.style.transform = '');
    });
  }

  /* ---------- hero headline text effect (Motion) ---------- */
  function heroText() {
    const h = $('#hero-title');
    if (!h || reduce || !window.Motion) return;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const s = document.createElement('span'); s.className = 'word'; s.textContent = w; frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('hl')) walk(n);
      else if (n.nodeType === 1) n.classList.add('word');
    });
    walk(h);
    const words = $$('.word', h);
    words.forEach(w => { w.style.opacity = 0; w.style.filter = 'blur(10px)'; w.style.transform = 'translateY(18px)'; });
    Motion.animate(words, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0px)' },
      { delay: Motion.stagger(0.07), duration: 0.8, easing: [0.22, 1, 0.36, 1] });
  }

  /* ---------- hero canvas: the stock torch shelf ---------- */
  function shelf() {
    const cv = $('#shelf'); if (!cv) return;
    const ctx = cv.getContext('2d');
    const hud = $('#hud-sync');
    const COLORS = { in: '#BDEFD5', low: '#F9D65C', out: '#F26B5B' };
    let W, H, dpr, boxes = [], mouse = { x: -999, y: -999, on: false }, drag = null, t = 0, visible = true;
    function seedRand(i) { const x = Math.sin(i * 9301 + 49297) * 233280; return x - Math.floor(x); }
    function layout() {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = W < 700 ? 42 : 58, gap = W < 700 ? 12 : 16, shelfGap = W < 700 ? 34 : 44;
      const cols = Math.ceil(W / (size + gap)) + 1, rows = Math.ceil(H / (size + shelfGap)) + 1;
      boxes = [];
      let i = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const rnd = seedRand(i), w = size * (0.75 + seedRand(i + 7) * 0.35), h = size * (0.6 + seedRand(i + 3) * 0.4);
        const hx = c * (size + gap) + (r % 2) * (size / 2) - 10, hy = r * (size + shelfGap) + (size + shelfGap) - h + 20;
        boxes.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, w, h, rnd, rot: 0, vr: 0,
          st: rnd < 0.62 ? 'in' : rnd < 0.84 ? 'low' : 'out', key: seedRand(i + 11), glow: 0 });
        i++;
      }
      shelves = []; for (let r = 0; r < rows; r++) shelves.push(r * (size + shelfGap) + (size + shelfGap) + 20);
    }
    let shelves = [];
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(21,19,31,.18)'; ctx.lineWidth = 3;
      shelves.forEach(y => { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
      const torchR = W < 700 ? 110 : 170;
      const sync = reduce ? 0.55 : scrollP;
      let live = 0;
      for (const b of boxes) {
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        const d = Math.hypot(cx - mouse.x, cy - mouse.y);
        const lit = Math.max(0, 1 - d / torchR);
        const synced = b.key < sync;
        if (synced) live++;
        const target = Math.max(lit, synced ? 1 : 0);
        b.glow += (target - b.glow) * 0.18;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(b.rot);
        ctx.globalAlpha = 0.28 + b.glow * 0.72;
        ctx.fillStyle = b.glow > 0.05 ? COLORS[b.st] : '#ffffff';
        ctx.strokeStyle = '#15131F'; ctx.lineWidth = 2;
        const r = 8;
        ctx.beginPath(); ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, r); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-b.w / 2, -b.h / 2 + 10); ctx.lineTo(b.w / 2, -b.h / 2 + 10); ctx.stroke();
        if (b.glow > 0.5) {
          ctx.globalAlpha = (b.glow - 0.5) * 2;
          ctx.fillStyle = '#15131F'; ctx.font = '700 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(b.st === 'in' ? 'IN' : b.st === 'low' ? 'LOW' : 'OUT', 0, 8);
        }
        ctx.restore();
      }
      if (mouse.on && !reduce) {
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, torchR);
        g.addColorStop(0, 'rgba(223,255,58,.28)'); g.addColorStop(1, 'rgba(223,255,58,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, torchR, 0, Math.PI * 2); ctx.fill();
      }
      if (hud) { const n = Math.round(sync * 6); hud.innerHTML = `SYNC <b>${Math.round(sync * 100)}%</b> · ${n} of 6 distributors live`; }
      return live;
    }
    function physics() {
      for (const b of boxes) {
        if (b === drag?.b) continue;
        b.vx += (b.hx - b.x) * 0.02; b.vy += (b.hy - b.y) * 0.02; b.vr += (0 - b.rot) * 0.03;
        b.vx *= 0.86; b.vy *= 0.86; b.vr *= 0.85;
        b.x += b.vx; b.y += b.vy; b.rot += b.vr;
      }
    }
    function loop() {
      if (visible) {
        t++;
        if (!mouse.on && !drag) { mouse.x = W * (0.5 + 0.32 * Math.sin(t / 140)); mouse.y = H * (0.55 + 0.22 * Math.sin(t / 97)); }
        physics(); draw();
      }
      requestAnimationFrame(loop);
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointermove', e => {
      const p = pos(e); mouse = { ...p, on: true };
      if (drag) { const b = drag.b; b.vx = p.x - drag.px; b.vy = p.y - drag.py; b.x += b.vx; b.y += b.vy; b.rot += b.vx * 0.01; drag.px = p.x; drag.py = p.y; }
    });
    cv.addEventListener('pointerleave', () => { mouse.on = false; drag = null; });
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') return;
      const p = pos(e);
      const b = boxes.find(b => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h);
      if (b) { drag = { b, px: p.x, py: p.y }; cv.setPointerCapture(e.pointerId); b.glow = 1; }
    });
    addEventListener('pointerup', () => { if (drag) { drag.b.vx *= 1.6; drag.b.vy *= 1.6; drag.b.vr = drag.b.vx * 0.02; } drag = null; });
    new IntersectionObserver(es => visible = es[0].isIntersecting).observe(cv);
    addEventListener('resize', layout);
    layout();
    if (reduce) { mouse = { x: W / 2, y: H / 2, on: false }; draw(); } else loop();
  }

  /* ---------- data driven sections ---------- */
  const PALETTE = ['#DFFF3A', '#BDEFD5', '#F9D65C', '#F7A8D8', '#A99BF0', '#6FA8F5'];
  function survey(m) {
    const ul = $('#survey-bars'); if (!ul) return;
    const rows = m['07_survey_pain_ranking_synthetic'];
    const max = Math.max(...rows.map(r => r.share_pct));
    ul.innerHTML = rows.map((r, i) => `<li><span class="lab"><span>${r.top_pain}</span><span>${r.share_pct}%</span></span>
      <span class="track" role="img" aria-label="${r.top_pain}: ${r.share_pct} percent"><span class="fill" style="--v:${(r.share_pct / max).toFixed(3)};background:${PALETTE[i % 6]};display:block;transition-delay:${i * 90}ms"></span></span></li>`).join('');
  }

  function nsChart(m) {
    const svg = $('#ns-chart'); if (!svg) return;
    const rows = m['01_north_star_weekly'];
    const W = 640, H = 300, L = 54, R = 20, T = 20, B = 40;
    const max = Math.ceil(Math.max(...rows.map(r => r.confirmed_fill_lines)) / 500) * 500;
    const x = i => L + i * (W - L - R) / (rows.length - 1), y = v => T + (H - T - B) * (1 - v / max);
    let grid = '';
    for (let v = 0; v <= max; v += 500) grid += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    const pts = rows.map((r, i) => `${x(i)},${y(r.confirmed_fill_lines)}`).join(' ');
    const area = `M${x(0)},${y(0)} L${pts.replace(/ /g, ' L')} L${x(rows.length - 1)},${y(0)} Z`;
    const labels = rows.map((r, i) => `<text x="${x(i)}" y="${H - 14}" text-anchor="middle">W${r.week}</text>`).join('');
    const launch = x(4);
    svg.innerHTML = `${grid}<line x1="${launch}" x2="${launch}" y1="${T}" y2="${H - B}" stroke="#15131F" stroke-width="2" stroke-dasharray="6 5"/>
      <text x="${launch + 6}" y="${T + 12}">LAUNCH</text><path class="area" d="${area}" opacity=".55"/><polyline class="line" points="${pts}"/>
      ${rows.map((r, i) => `<circle cx="${x(i)}" cy="${y(r.confirmed_fill_lines)}" r="5.5" fill="#fff" stroke="#15131F" stroke-width="2.5"><title>Week ${r.week}: ${fmt(r.confirmed_fill_lines)} confirmed-fill lines</title></circle>`).join('')}${labels}`;
    const line = $('.line', svg);
    if (!reduce && line.getTotalLength) {
      const len = line.getTotalLength(); line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
      new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { line.style.transition = 'stroke-dashoffset 1.8s cubic-bezier(.22,1,.36,1)'; line.style.strokeDashoffset = 0; o.disconnect(); } }, { threshold: .4 }).observe(svg);
    }
    const last = rows[rows.length - 1];
    $('#k-wcfl').textContent = fmt(last.confirmed_fill_lines); $('#k-active').textContent = last.weekly_active_stores;
    const ot = m['06_otif_checked_vs_unchecked'].find(r => r.line_type.startsWith('Checked'));
    if (ot) $('#k-otif').textContent = ot.otif_pct.toFixed(1);
  }

  function did(m) {
    const el = $('#did'); if (!el) return;
    const rows = m['03_shelf_out_diff_in_diff'];
    const max = Math.max(...rows.map(r => r.shelf_out_pct)) * 1.1;
    el.innerHTML = ['control', 'treatment'].map(c => `<div class="grp">${['baseline', 'steady_state'].map(p => {
      const r = rows.find(r => r.cohort === c && r.period === p);
      return `<div class="b" role="img" aria-label="${c} ${p === 'baseline' ? 'weeks 1-4' : 'weeks 9-12'}: ${r.shelf_out_pct}% shelf-out" style="height:${(r.shelf_out_pct / max * 100).toFixed(1)}%;background:${p === 'baseline' ? '#e4e1ea' : '#DFFF3A'}"><span>${r.shelf_out_pct}%</span></div>`;
    }).join('')}</div>`).join('');
  }

  function gauges(m) {
    const el = $('#gauges'); if (!el) return;
    const rows = m['04_stock_accuracy_by_sync'];
    const C = 2 * Math.PI * 42;
    el.innerHTML = rows.map(r => { const ok = r.accuracy_pct >= 95, col = ok ? '#1F6F66' : r.accuracy_pct >= 90 ? '#B8860B' : '#C0392B';
      return `<div class="gauge"><svg viewBox="0 0 100 100" role="img" aria-label="${r.sync_mode}: ${r.accuracy_pct}% accurate"><circle class="g-bg" cx="50" cy="50" r="42"/>
      <circle class="g-fg" cx="50" cy="50" r="42" stroke="${col}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - r.accuracy_pct / 100)}" transform="rotate(-90 50 50)"/></svg>
      <b>${r.accuracy_pct}%</b><span>${r.sync_mode}<br>~${r.avg_sync_lag_min} min lag</span></div>`; }).join('');
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { $$('.g-fg', el).forEach(c => c.style.strokeDashoffset = c.dataset.off); o.disconnect(); } }, { threshold: .4 }).observe(el);
  }

  function funnel(m) {
    const el = $('#funnel'); if (!el) return;
    const rows = m['05_activation_retention_funnel'];
    const max = rows[0].stores;
    el.innerHTML = rows.map((r, i) => `<div style="width:${Math.max(48, r.stores / max * 100)}%;background:${PALETTE[i]}"><span>${r.stage}</span><span>${r.stores}</span></div>`).join('');
  }

  function sqlTabs(m) {
    const wrap = $('.sql-tabs'); if (!wrap) return;
    const files = Object.keys(m._sql);
    const label = f => f.replace(/^\d+_/, '').replace(/_/g, ' ');
    const tabs = $('.tabs', wrap), pre = $('#sql-code');
    const hl = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/(--[^\n]*)/g, '<span class="cm">$1</span>')
      .replace(/\b(SELECT|FROM|JOIN|ON|WHERE|GROUP BY|ORDER BY|WITH|AS|CASE|WHEN|THEN|ELSE|END|AND|OR|UNION ALL|COUNT|SUM|AVG|ROUND|MAX|DISTINCT)\b(?![^<]*<\/span>)/g, '<span class="kw">$1</span>');
    tabs.innerHTML = files.map((f, i) => `<button role="tab" aria-selected="${i === 0}" data-f="${f}">${label(f)}</button>`).join('');
    const show = f => { pre.innerHTML = hl(m._sql[f]); $$('button', tabs).forEach(b => b.setAttribute('aria-selected', b.dataset.f === f)); };
    tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      document.startViewTransition && !reduce ? document.startViewTransition(() => show(b.dataset.f)) : show(b.dataset.f); });
    show(files[0]);
  }

  /* ---------- RICE / MoSCoW ---------- */
  function prio(rice) {
    const panel = $('#prio-panel'); if (!panel) return;
    const toggle = $('#prioritise .toggle'), ind = $('.ind', toggle);
    let view = 'rice';
    const cls = m => 'm-' + m.split(' ')[0].replace("'", '');
    const score = r => Math.round(r.reach_stores_per_qtr * r.impact * r.conf / r.effort_person_months);
    rice.forEach(r => r.conf = parseFloat(r.confidence));
    function renderRice() {
      const sorted = [...rice].sort((a, b) => score(b) - score(a));
      const max = Math.max(...rice.map(score));
      panel.innerHTML = `<div class="rice-wrap"><div class="rice-row head"><span>ID</span><span>Feature</span><span class="hide-s">RICE bar</span><span class="hide-s">Confidence</span><span style="text-align:right">Score</span></div>
        ${sorted.map(r => `<div class="rice-row" data-id="${r.id}"><span class="chip ${cls(r.moscow)}">${r.id}</span>
        <span><strong>${r.feature}</strong><br><small>R ${fmt(r.reach_stores_per_qtr)} · I ${r.impact} · E ${r.effort_person_months} pm · ${r.moscow}</small></span>
        <span class="hide-s"><span class="bar" style="display:block;transform:scaleX(${(score(r) / max).toFixed(3)})"></span></span>
        <span class="hide-s"><input type="range" min="10" max="100" step="5" value="${Math.round(r.conf * 100)}" aria-label="Confidence for ${r.id}" data-id="${r.id}"> <small>${Math.round(r.conf * 100)}%</small></span>
        <span class="score">${fmt(score(r))}</span></div>`).join('')}</div>`;
    }
    function renderMoscow() {
      const groups = [['Must', '#DFFF3A'], ['Should', '#BDEFD5'], ['Could', '#F9D65C'], ["Won't", '#e4e1ea']];
      panel.innerHTML = `<div class="moscow">${groups.map(([g, c]) => { const items = rice.filter(r => r.moscow.startsWith(g));
        return `<div class="mcol" style="background:${c}"><h3><span>${g}</span><span class="mono">${items.length}</span></h3><ul>${items.map(r => `<li><strong>${r.id}</strong> ${r.feature}</li>`).join('')}</ul></div>`; }).join('')}</div>`;
    }
    const render = () => (view === 'rice' ? renderRice() : renderMoscow());
    panel.addEventListener('input', e => {
      const inp = e.target.closest('input[type=range]'); if (!inp) return;
      const r = rice.find(x => x.id === inp.dataset.id); r.conf = inp.value / 100;
      clearTimeout(panel._t);
      panel._t = setTimeout(() => { const go = () => { renderRice(); const again = panel.querySelector(`input[data-id="${r.id}"]`); again && again.focus(); };
        document.startViewTransition && !reduce ? document.startViewTransition(go) : go(); }, 220);
    });
    function moveInd() { const b = $(`button[data-view="${view}"]`, toggle); ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft - 4}px)`; }
    toggle.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.view === view) return;
      view = b.dataset.view; $$('button', toggle).forEach(x => x.setAttribute('aria-selected', x === b)); panel.setAttribute('aria-labelledby', b.id); moveInd();
      document.startViewTransition && !reduce ? document.startViewTransition(render) : render(); });
    render(); moveInd(); addEventListener('resize', moveInd);
  }

  /* ---------- persona dialogs (morph from card) ---------- */
  $$('[data-dialog]').forEach(btn => btn.addEventListener('click', () => {
    const d = document.getElementById(btn.dataset.dialog); if (!d) return;
    const r = btn.getBoundingClientRect();
    d.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
    d.showModal(); lenis && lenis.stop();
  }));
  $$('dialog').forEach(d => {
    d.addEventListener('close', () => lenis && lenis.start());
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) d.close(); });
  });

  /* ---------- boot ---------- */
  function boot() {
    startLenis(); onScroll(); observe(); heroText(); shelf();
    fetch('/data/metrics.json').then(r => r.json()).then(m => { survey(m); nsChart(m); did(m); gauges(m); funnel(m); sqlTabs(m); observe(); }).catch(() => {});
    fetch('/data/rice.json').then(r => r.json()).then(prio).catch(() => {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
