/* Demo request form: client-side checks for fast feedback; the server validates everything again. */
(function () {
  var cfg = window.RELAY_SITE || {};
  var REQUIRED = { fullName: 'Please enter your name.', email: 'Please enter your work email.', company: 'Please enter your company.', useCase: 'Please choose a use case.', preferredDate: 'Please choose a date.', preferredTime: 'Please choose a time of day.' };

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('demo-form');
    if (!form) return;
    var status = document.getElementById('form-status');
    var btn = document.getElementById('submit');

    // No demo-request service deployed: say so plainly and never pretend to send.
    if (cfg.demoRequests === false) {
      btn.disabled = true;
      btn.textContent = 'Requests not open yet';
      status.textContent = 'Online demo requests are not open yet. This form does not send or store anything.';
      return;
    }

    // Sensible defaults: the visitor's time zone, and dates from tomorrow on.
    var tz = form.elements.timezone;
    try { tz.value = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* keep empty */ }
    var d = new Date(); d.setDate(d.getDate() + 1);
    var iso = function (x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    form.elements.preferredDate.min = iso(d);
    var max = new Date(); max.setDate(max.getDate() + 120);
    form.elements.preferredDate.max = iso(max);

    function setError(name, msg) {
      var el = form.elements[name];
      var err = document.getElementById(name + '-err');
      if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (el && el.dataset.hint === undefined) el.dataset.hint = el.getAttribute('aria-describedby') || '';
      if (el) {
        var ids = [el.dataset.hint, msg ? name + '-err' : ''].filter(Boolean).join(' ');
        if (ids) el.setAttribute('aria-describedby', ids); else el.removeAttribute('aria-describedby');
      }
      if (err) err.textContent = msg || '';
    }
    function clearErrors() { Array.prototype.forEach.call(form.elements, function (el) { if (el.name) setError(el.name, ''); }); }

    function check() {
      var errors = {};
      Object.keys(REQUIRED).forEach(function (k) { if (!String(form.elements[k].value || '').trim()) errors[k] = REQUIRED[k]; });
      var email = form.elements.email.value.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Please enter a valid email address.';
      var date = form.elements.preferredDate.value;
      if (date && (date < form.elements.preferredDate.min || date > form.elements.preferredDate.max)) errors.preferredDate = 'Please choose a date between tomorrow and four months from now.';
      if (!form.elements.consent.checked) errors.consent = 'Please confirm we may contact you about this demo.';
      return errors;
    }

    form.addEventListener('input', function (e) { if (e.target.name && e.target.getAttribute('aria-invalid') === 'true') setError(e.target.name, ''); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors();
      status.textContent = '';
      status.classList.remove('form-status--error');
      var errors = check();
      var names = Object.keys(errors);
      if (names.length) {
        names.forEach(function (k) { setError(k, errors[k]); });
        form.elements[names[0]].focus();
        return;
      }
      var data = {};
      ['fullName', 'email', 'company', 'role', 'companySize', 'phone', 'useCase', 'details', 'preferredDate', 'preferredTime', 'timezone', 'website'].forEach(function (k) { data[k] = form.elements[k].value; });
      data.consent = form.elements.consent.checked;

      btn.disabled = true;
      btn.textContent = 'Sending…';
      fetch((cfg.apiBase || '') + '/api/demo-requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (body) { return { res: res, body: body }; }); })
        .then(function (r) {
          if (r.res.ok) {
            document.getElementById('done-name').textContent = data.fullName.trim().split(/\s+/)[0];
            document.getElementById('done-ref').textContent = r.body.reference || '';
            document.getElementById('done-email').textContent = data.email.trim();
            form.hidden = true;
            var done = document.getElementById('done');
            done.hidden = false;
            done.focus();
            return;
          }
          if (r.res.status === 422 && r.body.errors) {
            Object.keys(r.body.errors).forEach(function (k) { setError(k, r.body.errors[k]); });
            var first = Object.keys(r.body.errors)[0];
            if (form.elements[first]) form.elements[first].focus();
            return;
          }
          status.textContent = r.body.message || 'We could not send your request. Please try again in a few minutes.';
          status.classList.add('form-status--error');
        })
        .catch(function () {
          status.textContent = 'We could not reach the server. Please check your connection and try again.';
          status.classList.add('form-status--error');
        })
        .finally(function () { btn.disabled = false; btn.textContent = 'Request demo'; });
    });
  });
})();
