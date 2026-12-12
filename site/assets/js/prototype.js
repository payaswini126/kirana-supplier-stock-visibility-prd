/* StockSeen clickable prototype: plain JS state machine. All shops, distributors and numbers are fictional. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = {
    D1: { name: 'Sri Lakshmi Agencies', mode: 'DMS connector' }, D2: { name: 'Cauvery Traders', mode: 'DMS connector' },
    D3: { name: 'Nandi Distributors', mode: 'Tally export' }, D4: { name: 'Mysore Road Wholesale', mode: 'Tally export' },
    D5: { name: 'Udupi Brothers Agencies', mode: 'Manual sheet' }, D6: { name: 'Garden City Supplies', mode: 'DMS connector' },
  };
  const SKUS = [
    { id: 'oil', name: 'Sunflower oil 1L', unit: 'cases', tags: 'oil sunflower', rows: [
      { d: 'D1', st: 'in', qty: 42, sync: 6, slot: 'Today, 6 pm (express)' }, { d: 'D2', st: 'low', qty: 3, sync: 12, slot: 'Tomorrow, 10 am beat' },
      { d: 'D5', st: 'in', qty: 20, sync: 190, slot: 'Saturday beat' }] },
    { id: 'noodles', name: 'Instant noodles 70g', unit: 'cartons', tags: 'noodles instant maggi', rows: [
      { d: 'D1', st: 'out', qty: 0, sync: 8, slot: 'Restock expected Thu' }, { d: 'D2', st: 'out', qty: 0, sync: 12, slot: 'No restock date' },
      { d: 'D3', st: 'out', qty: 0, sync: 41, slot: 'Restock expected Fri' }] },
    { id: 'dal', name: 'Toor dal 1kg', unit: 'bags', tags: 'dal toor lentil', rows: [
      { d: 'D3', st: 'in', qty: 18, sync: 41, slot: 'Tomorrow, 11 am beat' }, { d: 'D4', st: 'low', qty: 5, sync: 52, slot: 'Tomorrow, 4 pm beat' }] },
    { id: 'paste', name: 'Toothpaste 150g', unit: 'cartons', tags: 'toothpaste paste', rows: [
      { d: 'D1', st: 'in', qty: 26, sync: 6, slot: 'Today, 6 pm (express)' }, { d: 'D6', st: 'in', qty: 60, sync: 9, slot: 'Tomorrow, 9 am beat' }] },
    { id: 'biscuit', name: 'Glucose biscuits 200g', unit: 'cartons', tags: 'biscuit biscuits glucose', rows: [
      { d: 'D2', st: 'low', qty: 4, sync: 12, slot: 'Tomorrow, 10 am beat' }, { d: 'D6', st: 'in', qty: 35, sync: 9, slot: 'Tomorrow, 9 am beat' }] },
    { id: 'coffee', name: 'Filter coffee 500g', unit: 'packs', tags: 'coffee filter', rows: [
      { d: 'D4', st: 'in', qty: 30, sync: 52, slot: 'Tomorrow, 4 pm beat' }, { d: 'D5', st: 'out', qty: 0, sync: 200, slot: 'Unknown' }] },
  ];
  const STL = { in: 'In stock', low: 'Low', out: 'Out' };

  function mount(root) {
    const S = { role: 'retailer', tab: 'home', view: 'home', q: '', sku: null, row: null, qty: 1, orders: [], alerts: new Set(['noodles']), last: null };
    root.innerHTML = `<div class="screen"><span class="notch" aria-hidden="true"></span>
      <div class="app-top"><strong>StockSeen</strong>
        <div class="toggle role-toggle" role="group" aria-label="Prototype role" style="margin:0;padding:3px"><span class="ind" aria-hidden="true" style="top:3px;bottom:3px"></span>
          <button type="button" data-role="retailer" aria-pressed="true" style="padding:6px 10px;font-size:12px">Retailer</button>
          <button type="button" data-role="distributor" aria-pressed="false" style="padding:6px 10px;font-size:12px">Distributor</button></div></div>
      <div class="app-body" aria-live="polite"></div>
      <nav class="app-tabbar" aria-label="Prototype tabs"></nav>
      <div class="toast" role="status"></div></div>`;
    const body = root.querySelector('.app-body'), bar = root.querySelector('.app-tabbar'), toastEl = root.querySelector('.toast');
    const ind = root.querySelector('.role-toggle .ind');
    const fresh = m => m < 60 ? `synced ${m} min ago` : `synced ${Math.floor(m / 60)} h ago · may be outdated`;
    const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastEl._t); toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2600); };
    const find = q => { q = q.trim().toLowerCase(); return q ? SKUS.filter(s => (s.name + ' ' + s.tags).toLowerCase().includes(q)) : []; };

    const V = {
      home() {
        const watch = SKUS.filter(s => S.alerts.has(s.id));
        return `<h2 class="h-app">Namaskara, Ramesh 👋</h2>
          <form class="search" data-form="search" role="search"><label for="q-${root.id}" class="sr" style="position:absolute;left:-9999px">Search an item</label>
          <input id="q-${root.id}" name="q" placeholder="Search an item, e.g. oil" value="${S.q}" autocomplete="off"><button type="submit">Find</button></form>
          <div class="chips">${['sunflower oil', 'noodles', 'toor dal', 'biscuits'].map(c => `<button type="button" data-act="chip" data-q="${c}">${c}</button>`).join('')}</div>
          <div class="a-card hot"><h3>Out at all your distributors</h3><p>Instant noodles 70g · WhatsApp alert ${S.alerts.has('noodles') ? 'ON 🔔' : 'off'}</p></div>
          <div class="a-card low"><h3>Running low at 1 of 3</h3><p>Sunflower oil 1L: Cauvery has only 3 cases</p></div>
          <div class="a-card ok"><h3>${S.orders.length ? S.orders.length + ' order(s) on the way' : 'No open orders'}</h3><p>${S.orders.length ? 'Next: ' + S.orders[0].slot : 'Search an item to order in two taps'}</p></div>
          ${watch.length ? `<p class="mono" style="margin:14px 0 6px">Watching (${watch.length})</p>${watch.map(s => `<button class="drow" type="button" data-act="open" data-sku="${s.id}"><span><span class="dn">${s.name}</span><br><span class="meta">alert on WhatsApp</span></span><span class="st out">Out</span></button>`).join('')}` : ''}`;
      },
      results() {
        const res = find(S.q);
        if (!res.length) return `${back('home')}<h2 class="h-app">No match for "${S.q}"</h2><p>Try oil, noodles, dal, biscuits, coffee or toothpaste.</p>`;
        if (res.length === 1) { S.sku = res[0].id; return V.sku(); }
        return `${back('home')}<h2 class="h-app">${res.length} items for "${S.q}"</h2>${res.map(s => `<button class="drow" type="button" data-act="open" data-sku="${s.id}"><span class="dn">${s.name}</span><span class="st ${s.rows.some(r => r.st !== 'out') ? 'in' : 'out'}">${s.rows.filter(r => r.st !== 'out').length}/${s.rows.length} have it</span></button>`).join('')}`;
      },
      sku() {
        const s = SKUS.find(x => x.id === S.sku);
        const allOut = s.rows.every(r => r.st === 'out');
        return `${back('home')}<h2 class="h-app">${s.name}</h2><p class="mono" style="margin:0 0 10px">${s.rows.length} of your distributors</p>
          ${s.rows.map((r, i) => `<button class="drow ${r.sync > 60 ? 'stale' : ''}" type="button" data-act="${r.st === 'out' ? 'noop' : 'pick'}" data-i="${i}" ${r.st === 'out' ? 'aria-disabled="true"' : ''}>
            <span><span class="dn">${D[r.d].name}</span><br><span class="meta">${r.st === 'out' ? r.slot : (r.st === 'low' ? 'only ' : '') + r.qty + ' ' + s.unit + ' · ' + r.slot}</span><br><span class="meta">${fresh(r.sync)}${r.sync > 60 ? ' ⚠' : ''}</span></span>
            <span class="st ${r.st}">${STL[r.st]}</span></button>`).join('')}
          ${allOut || s.rows.some(r => r.st === 'out') ? `<div class="switch"><span id="sw-${root.id}">Notify me on WhatsApp when it's back</span><button type="button" role="switch" aria-labelledby="sw-${root.id}" aria-checked="${S.alerts.has(s.id)}" data-act="alert"></button></div>` : ''}`;
      },
      order() {
        const s = SKUS.find(x => x.id === S.sku), r = s.rows[S.row];
        const over = S.qty > r.qty;
        const alt = s.rows.find((x, i) => i !== S.row && x.st !== 'out' && x.sync <= 60);
        return `${back('sku')}<h2 class="h-app">Order ${s.name}</h2>
          <div class="a-card ${r.st === 'low' ? 'low' : 'ok'}"><h3>${D[r.d].name}</h3><p>${STL[r.st]} · ${r.qty} ${s.unit} · ${fresh(r.sync)}</p><p><strong>Arrives:</strong> ${r.slot}</p></div>
          <div class="stepper"><button type="button" data-act="dec" aria-label="Decrease quantity">−</button><output aria-live="polite">${S.qty}</output><button type="button" data-act="inc" aria-label="Increase quantity">+</button><span>${s.unit}</span></div>
          ${over ? `<div class="warn">⚠ Only ${r.qty} ${s.unit} visible here. Order ${r.qty} now${alt ? ` and send the other ${S.qty - r.qty} to <strong>${D[alt.d].name}</strong>?` : '?'}</div>` : ''}
          <button class="app-btn" type="button" data-act="place">${over && alt ? 'Split & place order' : 'Place order'}</button>`;
      },
      done() {
        const o = S.last;
        return `<h2 class="h-app">Order placed ✅</h2><div class="a-card ok"><h3>${o.code}</h3><p>${o.lines.map(l => `${l.qty} ${l.unit} · ${l.dist}`).join('<br>')}</p><p><strong>Promised:</strong> ${o.slot}</p></div>
          <p style="font-size:13.5px">Your salesman Manjunath sees this in his beat list, credited to him.</p>
          <button class="app-btn" type="button" data-act="tab" data-tab="orders">Track in Orders</button><button class="app-btn ghost" type="button" data-act="tab" data-tab="home">Back home</button>`;
      },
      orders() {
        if (!S.orders.length) return `<h2 class="h-app">Orders</h2><p>No orders yet. Search "oil" and place one.</p>`;
        return `<h2 class="h-app">Orders</h2>${S.orders.map(o => `<div class="a-card"><h3>${o.code} · ${o.item}</h3><p>${o.lines.map(l => `${l.qty} ${l.unit} · ${l.dist}`).join('<br>')}</p>
          <ul class="timeline"><li class="done">Placed with live stock check</li><li class="done">Accepted by distributor</li><li>Out for delivery · ${o.slot}</li><li>Delivered in full</li></ul></div>`).join('')}`;
      },
      alerts() {
        const list = SKUS.filter(s => S.alerts.has(s.id));
        return `<h2 class="h-app">Alerts</h2>${list.length ? list.map(s => `<div class="a-card hot"><h3>${s.name}</h3><p>We'll WhatsApp you the moment any distributor shows stock.</p></div>`).join('') : '<p>No alerts. Open an out-of-stock item to add one.</p>'}
          <div class="a-card"><h3>Sample WhatsApp message</h3><p>"StockSeen: Instant noodles 70g is back at Sri Lakshmi Agencies (40 cartons, synced 3 min ago). Tap to order: stks.in/o/…"</p></div>`;
      },
      dist() {
        return `<h2 class="h-app">Cauvery Traders</h2><div class="a-card ok"><h3>Sync health ✅</h3><p>DMS connector · last sync 6 min ago · 412 SKUs live</p></div>
          <p class="mono" style="margin:12px 0 6px">Missed demand · last 7 days</p>
          <div class="a-card hot"><h3>Instant noodles 70g</h3><p>37 shops searched while you showed Out · ≈ ₹41,000</p><button class="app-btn" type="button" data-act="restock" style="margin-top:8px">Mark restock arriving Thu</button></div>
          <div class="a-card low"><h3>Sunflower oil 1L</h3><p>12 shops wanted more than your 3 cases · ≈ ₹18,500</p></div>
          <div class="a-card"><h3>Tomorrow's beat</h3><p>14 app orders added to Manjunath's route, credited to him</p></div>`;
      },
    };
    const back = to => `<button class="back" type="button" data-act="back" data-to="${to}">← Back</button>`;

    function tabs() {
      const t = S.role === 'retailer' ? [['home', '🏠', 'Home'], ['orders', '📦', 'Orders'], ['alerts', '🔔', 'Alerts']] : [['dist', '📊', 'Insights']];
      bar.innerHTML = t.map(([k, i, l]) => `<button type="button" data-act="tab" data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}><span aria-hidden="true">${i}</span>${l}</button>`).join('');
    }
    function render(anim = true) {
      const go = () => { body.innerHTML = V[S.view](); tabs(); body.scrollTop = 0; };
      if (anim && document.startViewTransition && !reduce) document.startViewTransition(go); else go();
    }
    function moveInd() { const b = root.querySelector(`[data-role="${S.role}"]`); ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft - 3}px)`; }

    root.addEventListener('submit', e => { e.preventDefault(); const q = e.target.q.value; S.q = q; S.view = 'results'; render(); });
    root.addEventListener('click', e => {
      const roleB = e.target.closest('[data-role]');
      if (roleB) { S.role = roleB.dataset.role; root.querySelectorAll('[data-role]').forEach(b => b.setAttribute('aria-pressed', b === roleB)); moveInd();
        S.view = S.tab = S.role === 'retailer' ? 'home' : 'dist'; render(); return; }
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (a === 'chip') { S.q = b.dataset.q; S.view = 'results'; }
      else if (a === 'open') { S.sku = b.dataset.sku; S.view = 'sku'; }
      else if (a === 'pick') { S.row = +b.dataset.i; S.qty = 1; S.view = 'order'; }
      else if (a === 'noop') { toast('Out here. Turn on the WhatsApp alert below.'); return; }
      else if (a === 'back') { S.view = b.dataset.to; }
      else if (a === 'inc') { S.qty = Math.min(99, S.qty + 1); render(false); return; }
      else if (a === 'dec') { S.qty = Math.max(1, S.qty - 1); render(false); return; }
      else if (a === 'alert') { const s = S.sku; S.alerts.has(s) ? S.alerts.delete(s) : S.alerts.add(s);
        b.setAttribute('aria-checked', S.alerts.has(s)); toast(S.alerts.has(s) ? "Done. We'll WhatsApp you when it's back 🔔" : 'Alert turned off'); return; }
      else if (a === 'place') {
        const s = SKUS.find(x => x.id === S.sku), r = s.rows[S.row];
        const alt = s.rows.find((x, i) => i !== S.row && x.st !== 'out' && x.sync <= 60);
        const lines = S.qty > r.qty && alt ? [{ qty: r.qty, unit: s.unit, dist: D[r.d].name }, { qty: S.qty - r.qty, unit: s.unit, dist: D[alt.d].name }]
          : [{ qty: Math.min(S.qty, r.qty), unit: s.unit, dist: D[r.d].name }];
        S.last = { code: 'SS-' + (4100 + S.orders.length * 7 + 3), item: s.name, lines, slot: r.slot };
        S.orders.unshift(S.last); S.view = 'done';
      }
      else if (a === 'tab') { S.tab = S.view = b.dataset.tab; }
      else if (a === 'restock') { toast('Restock posted: 37 shops get a WhatsApp alert Thursday'); return; }
      render();
    });
    render(false); requestAnimationFrame(moveInd); addEventListener('resize', moveInd);
  }
  const init = () => document.querySelectorAll('[data-proto]').forEach((el, i) => { el.id = el.id || 'proto' + i; mount(el); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
