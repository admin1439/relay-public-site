/* Home page visuals: the orchestration field (hero), capability registry, WhatsApp conversation and architecture graph.
   Plain SVG + DOM, no dependencies. Everything works by click and keyboard; motion is skipped under reduced motion. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function inView(el, margin) { var r = el.getBoundingClientRect(); return r.top < window.innerHeight * (margin || 0.85) && r.bottom > 0; }

  document.addEventListener('DOMContentLoaded', function () {
    field();
    registry();
    phone();
    graph();
    orbit();
  });

  /* ---------- Hero: a request moving through seven stages ---------- */
  function field() {
    var root = document.querySelector('[data-field]');
    if (!root) return;
    var STAGES = [
      { n: '01', t: 'Request', x: 60, y: 330, h: 'Request received', p: 'From Owner Chat. The same path serves your WhatsApp “Message yourself” chat and scoped external agents.', caps: [] },
      { n: '02', t: 'Understanding', x: 125, y: 215, h: 'Intent and entities', p: 'Two actions: a reminder and a message. “Ravi” matches one contact in your records; “at 5” becomes 17:00 today.', caps: ['contact_search'] },
      { n: '03', t: 'Planning', x: 245, y: 140, h: 'Capabilities chosen', p: 'Of 30 registered capabilities, only what this request needs is offered to the local model.', caps: ['reminder_create', 'draft_reply', 'send_whatsapp_message'] },
      { n: '04', t: 'Orchestration', x: 385, y: 112, h: 'Queued and picked up', p: 'A job on the work engine’s <code>work.ai</code> queue, picked up by the AI worker pool. You get an acknowledgement straight away.', caps: [] },
      { n: '05', t: 'Execution', x: 518, y: 152, gate: true, h: 'Needs your approval', p: 'Reminder created. The message is drafted and waits: “Hi Ravi, the invoice went out this morning.”', caps: ['reminder_create', 'draft_reply'] },
      { n: '06', t: 'Verification', x: 590, y: 242, h: 'Checked after the fact', p: 'The reply is built only from actions Relay recorded; the reminder’s time comes from the saved record. After your approval the message goes out on <code>msg.send</code>.', caps: ['send_whatsapp_message'] },
      { n: '07', t: 'Result', x: 462, y: 288, h: 'Done, and traceable', p: '“Reminder set for 5:00 PM. Message sent to Ravi after your approval.” Every step carries one correlation ID.', caps: [] }
    ];
    var CAPS = [
      { id: 'contact_search', x: 205, y: 398 }, { id: 'memory_search', x: 95, y: 440 }, { id: 'draft_reply', x: 258, y: 456 },
      { id: 'reminder_create', x: 110, y: 496 }, { id: 'kb_search', x: 272, y: 510 }, { id: 'send_whatsapp_message', x: 190, y: 546 }
    ];
    var linksSvg = root.querySelector('[data-field-links]');
    var nodesSvg = root.querySelector('[data-field-nodes]');
    var card = root.querySelector('[data-field-card]');
    var stage = root.querySelector('[data-field-stage]');
    var stepsEl = document.querySelector('[data-field-steps]');

    var defs = svgEl('defs', {}, linksSvg);
    var grad = svgEl('linearGradient', { id: 'relay-grad', x1: '0', x2: '1' }, defs);
    svgEl('stop', { offset: '0', 'stop-color': '#c6f432' }, grad);
    svgEl('stop', { offset: '1', 'stop-color': '#c6f432' }, grad);

    var paths = [];
    for (var i = 0; i < STAGES.length - 1; i++) {
      var a = STAGES[i], b = STAGES[i + 1];
      var mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.25, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.25;
      paths.push(svgEl('path', { class: 'lnk', d: 'M' + a.x + ' ' + a.y + ' Q' + mx + ' ' + my + ' ' + b.x + ' ' + b.y }, linksSvg));
    }
    var sats = [];
    STAGES.forEach(function (s) {
      s.caps.forEach(function (id) {
        var c = CAPS.filter(function (x) { return x.id === id; })[0];
        sats.push({ s: s, el: svgEl('line', { class: 'sat', x1: s.x, y1: s.y, x2: c.x, y2: c.y }, linksSvg) });
      });
    });
    var capG = svgEl('g', {}, nodesSvg);
    var capEls = CAPS.map(function (c) {
      var g = svgEl('g', { class: 'capn' }, capG);
      var w = c.id.length * 6.7 + 18;
      svgEl('rect', { x: c.x - w / 2, y: c.y - 12, width: w, height: 24, rx: 6 }, g);
      svgEl('text', { x: c.x, y: c.y + 4, 'text-anchor': 'middle' }, g).textContent = c.id;
      return { id: c.id, g: g };
    });
    var nodeEls = STAGES.map(function (s) {
      var g = svgEl('g', { class: 'node' + (s.gate ? ' gate' : '') }, nodesSvg);
      svgEl('circle', { class: 'halo', cx: s.x, cy: s.y, r: 26 }, g);
      svgEl('circle', { class: 'core', cx: s.x, cy: s.y, r: 15 }, g);
      svgEl('text', { class: 'n', x: s.x, y: s.y + 4, 'text-anchor': 'middle' }, g).textContent = s.n;
      svgEl('text', { x: s.x, y: s.y + 40, 'text-anchor': 'middle' }, g).textContent = s.t;
      return g;
    });
    // Phones: the capability labels are hidden, so crop the drawing to the stages themselves.
    var small = window.matchMedia('(max-width: 720px)');
    function crop() { var vb = small.matches ? '0 70 640 320' : '0 0 640 560'; linksSvg.setAttribute('viewBox', vb); nodesSvg.setAttribute('viewBox', vb); }
    crop();
    if (small.addEventListener) small.addEventListener('change', crop);
    var pulse = svgEl('circle', { class: 'pulse', r: 4, cx: 0, cy: 0, opacity: 0 }, nodesSvg);

    var buttons = STAGES.map(function (s, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = s.t;
      btn.addEventListener('click', function () { stop(); go(i, true); });
      stepsEl.appendChild(btn);
      return btn;
    });
    var play = document.createElement('button');
    play.type = 'button';
    play.className = 'stepper__play';
    stepsEl.appendChild(play);

    var cur = 0, timer = null, approved = false, denied = false;
    function render() {
      var s = STAGES[cur];
      nodeEls.forEach(function (g, i) { g.classList.toggle('on', i === cur); g.classList.toggle('done', i < cur); });
      paths.forEach(function (p, i) { p.classList.toggle('on', i < cur); });
      sats.forEach(function (x) { x.el.classList.toggle('on', x.s === s); });
      capEls.forEach(function (c) { c.g.classList.toggle('on', s.caps.indexOf(c.id) > -1); });
      buttons.forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      var waiting = s.gate && !approved && !denied;
      var title = s.h;
      var body = s.p;
      if (s.gate && approved) title = 'Approved by you';
      if (denied && cur >= 4) { title = cur === 4 ? 'Denied: nothing was sent' : s.h; if (cur > 4) body = cur === 5 ? 'The reply is built only from recorded actions: the reminder is set; the message was not sent.' : '“Reminder set for 5:00 PM. The message to Ravi was not sent.”'; }
      card.className = 'field__card' + (waiting ? ' is-gate' : '') + (reduce ? '' : ' fade-in');
      card.innerHTML = '<div class="k">' + s.n + ' · ' + s.t + '<em>trace 7f3c…a91e</em></div><p class="field__title">' + title + '</p><p>' + body + '</p>' +
        (waiting ? '<div class="gatebtns"><button type="button" class="ok" data-approve>Approve</button><button type="button" data-deny>Deny</button></div>' : '');
      if (waiting) {
        card.querySelector('[data-approve]').addEventListener('click', function () { approved = true; go(cur + 1, true); });
        card.querySelector('[data-deny]').addEventListener('click', function () { denied = true; stop(); render(); });
      }
    }
    function go(i, user) {
      var from = cur;
      cur = Math.max(0, Math.min(STAGES.length - 1, i));
      if (cur < 4 || (user && cur === 4)) { approved = false; denied = false; } // returning to the gate asks again
      render();
      if (!reduce && cur === from + 1) fly(paths[from]);
      if (user && cur === 4 && !approved && !denied) stop();
    }
    function fly(path) {
      var L = path.getTotalLength(), t0 = performance.now();
      (function f(t) {
        var k = Math.min(1, (t - t0) / 700), pt = path.getPointAtLength(L * k);
        pulse.setAttribute('cx', pt.x); pulse.setAttribute('cy', pt.y); pulse.setAttribute('opacity', k < 1 ? 1 : 0);
        if (k < 1) requestAnimationFrame(f);
      })(t0);
    }
    function tick() {
      timer = null;
      if (!inView(root, 1)) { timer = setTimeout(tick, 1200); return; } // pause while off screen
      var s = STAGES[cur];
      if (s.gate && !approved && !denied) { approved = true; render(); timer = setTimeout(tick, 1700); return; }
      if (cur === STAGES.length - 1) go(0); else go(cur + 1);
      timer = setTimeout(tick, cur === 0 ? 2400 : 2700);
    }
    function start() { if (timer) return; card.setAttribute('aria-live', 'off'); play.textContent = 'Pause'; play.setAttribute('aria-label', 'Pause the walkthrough'); timer = setTimeout(tick, 2200); }
    function stop() { clearTimeout(timer); timer = null; card.setAttribute('aria-live', 'polite'); play.textContent = 'Play'; play.setAttribute('aria-label', 'Play the walkthrough'); }
    play.addEventListener('click', function () { if (timer) stop(); else start(); });
    // Keyboard users and readers who interact take control; hovering only pauses.
    root.addEventListener('focusin', stop);

    if (reduce) { cur = 0; render(); stop(); } else { render(); start(); }

    // A little depth: the field tilts toward the pointer (desktop, motion allowed).
    if (!reduce && window.matchMedia('(pointer: fine)').matches) {
      root.addEventListener('pointermove', function (e) {
        var r = root.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        stage.style.transform = 'rotateX(' + (13 - y * 8) + 'deg) rotateY(' + (-9 + x * 10) + 'deg)';
      });
      root.addEventListener('pointerleave', function () { stage.style.transform = ''; });
    }
  }

  /* ---------- Reasoning: which capabilities a request uses ---------- */
  function registry() {
    var wrap = document.querySelector('[data-asks]');
    if (!wrap) return;
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-caps] li'));
    var count = document.querySelector('[data-reg-count]');
    var how = document.querySelector('[data-reg-how]');
    var gateText = document.querySelector('[data-reg-gate]');
    var SETS = [
      { on: [], gate: [], how: 'Answered by the intent router straight from your records: no capability and no AI model needed.', g: 'None needed: it only reads.' },
      { on: ['inbox_overview', 'conversation_read', 'contact_search', 'draft_reply', 'send_draft'], gate: ['send_draft'], how: 'Finds the waiting chats, reads Ravi’s conversation and drafts a reply.', g: 'Sending the draft to Ravi waits for your approval.' },
      { on: ['agent_reports', 'report_save', 'followup_tasks_create'], gate: [], how: 'Runs in the background: reads the reports, saves one consolidated report and creates follow-up tasks.', g: 'None needed: it changes only Relay’s own records.' }
    ];
    var buttons = Array.prototype.slice.call(wrap.querySelectorAll('[data-ask]'));
    function pick(i) {
      var s = SETS[i];
      buttons.forEach(function (b, j) { b.setAttribute('aria-pressed', String(i === j)); });
      items.forEach(function (li) {
        var name = li.textContent.trim();
        li.classList.toggle('on', s.on.indexOf(name) > -1);
        li.classList.toggle('gate', s.gate.indexOf(name) > -1);
      });
      count.textContent = s.on.length + ' of ' + items.length + ' selected';
      how.textContent = s.how;
      gateText.textContent = s.g;
    }
    buttons.forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); });
    pick(0);
  }

  /* ---------- WhatsApp: the conversation plays once when it comes into view ---------- */
  function phone() {
    var fig = document.querySelector('[data-phone]');
    if (!fig) return;
    var bubbles = Array.prototype.slice.call(fig.querySelectorAll('.bubble'));
    if (reduce) return; // all bubbles are visible by default
    fig.classList.add('phone-anim');
    var started = false;
    function check() {
      if (started || !inView(fig, 0.8)) return;
      started = true;
      clearInterval(poll);
      bubbles.forEach(function (b, i) { setTimeout(function () { b.classList.add('in'); }, 250 + i * 900); });
    }
    var poll = setInterval(check, 300);
    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  /* ---------- Architecture graph ---------- */
  function graph() {
    var svg = document.querySelector('[data-graph]');
    if (!svg) return;
    var info = document.querySelector('[data-graph-info]');
    var N = {
      chat: { x: 90, y: 90, g: 'Channel', t: 'Owner Chat', d: 'The dashboard conversation where you talk to Relay.' },
      wa: { x: 90, y: 200, g: 'Channel', t: 'WhatsApp device', d: 'Your own WhatsApp, linked as a device, including the “Message yourself” command chat.' },
      api: { x: 90, y: 310, g: 'Channel', t: 'Agent API', d: 'External agents with their own credentials and only the scopes you grant.' },
      router: { x: 300, y: 140, g: 'Intelligence', t: 'Intent router', d: 'Understands the request: intent, entities and follow-ups. Answers simple status questions directly.' },
      agent: { x: 300, y: 260, g: 'Intelligence', t: 'Owner agent', d: 'Plans and carries out a request with the capabilities it is offered.' },
      reg: { x: 510, y: 90, g: 'Intelligence', t: 'Capability registry', d: '30 capabilities. Only those a request needs are offered to the model.' },
      llm: { x: 510, y: 200, g: 'Intelligence', t: 'Local models', d: 'Self-hosted models (Ollama by default) on your machine, through an AI scheduler.' },
      appr: { x: 510, y: 310, g: 'Control', t: 'Approval policy', d: 'Messages to other people, sensitive and destructive actions wait for you.' },
      queue: { x: 300, y: 400, g: 'Execution', t: 'Queues · BullMQ', d: 'work.ai, work.quick, msg.send, wf.step, agent.run and more, on Redis. Durable and retried.' },
      pools: { x: 510, y: 420, g: 'Execution', t: 'Work pools', d: 'AI, quick and external worker pools with leases, retries and recovery after restarts.' },
      agents: { x: 720, y: 300, g: 'Execution', t: 'Agents · workflows', d: 'The agent runtime, workflow engine and scheduler.' },
      mem: { x: 720, y: 90, g: 'Foundation', t: 'Memory · knowledge', d: 'PostgreSQL with pgvector: memory and document retrieval.' },
      audit: { x: 720, y: 200, g: 'Foundation', t: 'Audit · trace', d: 'Every step recorded under the request’s correlation ID.' },
      db: { x: 720, y: 420, g: 'Foundation', t: 'PostgreSQL · vault', d: 'Tasks, messages and contacts; secrets in an AES-256-GCM vault.' },
      send: { x: 300, y: 520, g: 'Execution', t: 'WhatsApp sender', d: 'The msg.send queue: delivers approved messages through your linked device.' }
    };
    var E = [['chat', 'router'], ['wa', 'router'], ['api', 'router'], ['router', 'agent'], ['router', 'reg'], ['agent', 'reg'], ['agent', 'llm'], ['agent', 'appr'], ['agent', 'queue'], ['queue', 'pools'], ['pools', 'agents'], ['agents', 'llm'], ['reg', 'mem'], ['agent', 'audit'], ['pools', 'db'], ['queue', 'send'], ['appr', 'send'], ['send', 'wa'], ['agents', 'mem'], ['appr', 'audit']];
    var TRACE = [['chat', 'router'], ['router', 'agent'], ['agent', 'reg'], ['agent', 'llm'], ['agent', 'queue'], ['queue', 'pools'], ['agent', 'appr'], ['appr', 'send'], ['send', 'wa'], ['appr', 'audit']];
    var eg = svgEl('g', {}, svg), ng = svgEl('g', {}, svg);
    var edges = E.map(function (p) {
      var A = N[p[0]], B = N[p[1]], mx = (A.x + B.x) / 2;
      return { a: p[0], b: p[1], el: svgEl('path', { class: 'e', d: 'M' + A.x + ' ' + A.y + ' C' + mx + ' ' + A.y + ' ' + mx + ' ' + B.y + ' ' + B.x + ' ' + B.y }, eg) };
    });
    var W = 156, H = 50, picked = null, tracing = 0;
    Object.keys(N).forEach(function (k) {
      var n = N[k];
      var g = svgEl('g', { class: 'gn', tabindex: '0', role: 'button', 'aria-label': n.t + ' (' + n.g + '): ' + n.d }, ng);
      svgEl('rect', { x: n.x - W / 2, y: n.y - H / 2, width: W, height: H, rx: 11 }, g);
      svgEl('text', { class: 'g', x: n.x - W / 2 + 12, y: n.y - 6 }, g).textContent = n.g.toUpperCase();
      svgEl('text', { x: n.x - W / 2 + 12, y: n.y + 13 }, g).textContent = n.t;
      n.el = g;
      g.addEventListener('click', function () { pick(k); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); } });
      g.addEventListener('mouseenter', function () { if (!picked) mark(k); });
      g.addEventListener('mouseleave', function () { if (!picked) mark(null); });
    });
    function clearTrace() { tracing++; Object.keys(N).forEach(function (j) { N[j].el.classList.remove('tr'); }); edges.forEach(function (e) { e.el.classList.remove('tr'); }); }
    function mark(k) {
      var near = {}; near[k] = 1;
      edges.forEach(function (e) { var on = k && (e.a === k || e.b === k); e.el.classList.toggle('hl', !!on); if (on) { near[e.a] = 1; near[e.b] = 1; } });
      Object.keys(N).forEach(function (j) {
        N[j].el.classList.toggle('dim', !!k && !near[j]);
        N[j].el.classList.toggle('hl', !!k && !!near[j] && j !== k);
        N[j].el.classList.toggle('sel', j === k);
      });
    }
    function show(k) {
      var html;
      if (!k) html = '<p class="eyebrow">Overview</p><h3>15 components, 5 groups</h3><p>Channels bring requests in. Intelligence understands and plans. Control holds the rules. Execution runs the work durably. The foundation keeps state, memory and the audit trail.</p>';
      else {
        var n = N[k];
        var links = edges.filter(function (e) { return e.a === k || e.b === k; }).map(function (e) { return N[e.a === k ? e.b : e.a].t; });
        html = '<p class="eyebrow">' + n.g + '</p><h3>' + n.t + '</h3><p>' + n.d + '</p><p class="links">Connects to: ' + links.join(', ') + '</p>';
      }
      info.innerHTML = html + '<button type="button" class="btn btn--solid" data-trace>Trace a request</button>';
      info.querySelector('[data-trace]').addEventListener('click', trace);
    }
    function pick(k) { clearTrace(); picked = picked === k ? null : k; mark(picked); show(picked); }
    function trace() {
      clearTrace(); picked = null; mark(null);
      var run = tracing, i = 0;
      info.querySelector('h3').textContent = 'Tracing a request';
      info.querySelector('.eyebrow').textContent = 'Trace · one correlation ID';
      (function step() {
        if (run !== tracing || i >= TRACE.length) return;
        var a = TRACE[i][0], b = TRACE[i][1];
        N[a].el.classList.add('tr'); N[b].el.classList.add('tr');
        edges.forEach(function (e) { if ((e.a === a && e.b === b) || (e.a === b && e.b === a)) e.el.classList.add('tr'); });
        info.querySelector('h3').textContent = (i + 1) + '. ' + N[b].t;
        info.querySelector('p:not(.eyebrow)').textContent = N[b].d;
        i++;
        if (reduce) step(); else setTimeout(step, 800);
      })();
    }
    show(null);
  }

  /* ---------- Local-first: a quiet signal travelling between components inside the boundary ---------- */
  function orbit() {
    var dot = document.querySelector('[data-orbit]');
    if (!dot || reduce) return;
    var pts = [[220, 230], [120, 140], [220, 230], [320, 140], [220, 230], [320, 330], [220, 230], [120, 330], [220, 230], [220, 372]];
    var i = 0, t0 = 0, running = false;
    function f(t) {
      if (!running) return;
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 900), a = pts[i], b = pts[(i + 1) % pts.length];
      dot.setAttribute('cx', a[0] + (b[0] - a[0]) * k);
      dot.setAttribute('cy', a[1] + (b[1] - a[1]) * k);
      if (k >= 1) { i = (i + 1) % pts.length; t0 = t; }
      requestAnimationFrame(f);
    }
    // Animate only while the diagram is on screen.
    function check() {
      var vis = inView(dot.ownerSVGElement, 1);
      if (vis && !running) { running = true; t0 = 0; requestAnimationFrame(f); } else if (!vis) running = false;
    }
    window.addEventListener('scroll', check, { passive: true });
    setInterval(check, 1000);
    check();
  }
})();
