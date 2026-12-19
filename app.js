(function () {
  'use strict';
  var cfg = window.APP_CONFIG || {};
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var BF = { id: 'bf', t: '7:00 am', n: 'Breakfast', d: '2-egg veg omelette, whole-wheat bread, banana, toned milk', k: 573 };
  var DIN = { id: 'dinner', t: '8:30 pm', n: 'Dinner', d: '2 rotis, sabzi, curd, ghee', k: 465 };
  var SNK = { id: 'snack', t: '4:30 pm', n: 'Snack', d: 'Apple with skin', k: 78 };
  var PLANS = {
    shake: { label: 'Shake day', meals: [BF, { id: 'lunch', t: '1:00 pm', n: 'Lunch', d: '2 rotis, rice, dal, vegetables, salad', k: 620 }, SNK, { id: 'shake', t: '6:30 pm', n: 'Shake', d: 'Formula 1, 25 g, with 300 ml skimmed milk', k: 194, a: 1 }, DIN] },
    nonshake: { label: 'Non-veg, no shake', meals: [BF, { id: 'lunch', t: '1:00 pm', n: 'Lunch', d: 'Same plate, plus 60 g chicken, fish or 2 eggs', k: 719, a: 1 }, SNK, { id: 'milk', t: '6:30 pm', n: 'Milk and banana', d: '200 ml toned milk and a banana', k: 223, a: 1 }, DIN] },
    veg: { label: 'Vegetarian day', meals: [
      { id: 'bf', t: '7:00 am', n: 'Breakfast', d: '2 besan chillas, curd, guava', k: 444 },
      { id: 'lunch', t: '1:00 pm', n: 'Lunch', d: '2 rotis, rajma, vegetables, curd, salad', k: 660 },
      { id: 'snack', t: '4:30 pm', n: 'Snack', d: 'Peanuts 30 g and a banana', k: 277 },
      { id: 'dinner', t: '8:30 pm', n: 'Dinner', d: '2 rotis, paneer with vegetables, dal', k: 630 }] }
  };
  var BY_DOW = ['nonshake', 'shake', 'veg', 'shake', 'nonshake', 'shake', 'nonshake']; // Sun..Sat
  var RING = 263.9;

  function $(i) { return document.getElementById(i); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function fmt(n) { return n.toLocaleString('en-US'); }
  function plan(d) { return PLANS[BY_DOW[d.getDay()]]; }
  function sum(p) { return p.meals.reduce(function (a, m) { return a + m.k; }, 0); }
  function longDate(d) { return DOWL[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }

  var today = addDays(new Date(), 0), sel = today, view = new Date(today.getFullYear(), today.getMonth(), 1), logs = {}, sb = null, user = null;
  function dayLog(d) { return logs[ymd(d)] || {}; }
  function count(d) { var l = dayLog(d); return plan(d).meals.filter(function (m) { return l[m.id] != null; }).length; }

  function toast(msg, bad) {
    var t = $('toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.className = ''; }, 3800);
  }

  /* ---------- auth ---------- */
  var mode = 'in';
  function setMode(m) {
    mode = m; var up = m === 'up';
    $('m-in').setAttribute('aria-selected', !up); $('m-up').setAttribute('aria-selected', up);
    $('m-in').tabIndex = up ? -1 : 0; $('m-up').tabIndex = up ? 0 : -1;
    $('id-row').hidden = !up; $('pw-hint').hidden = !up;
    $('pw').autocomplete = up ? 'new-password' : 'current-password';
    $('auth-h').textContent = up ? 'Create your account' : 'Welcome back';
    $('auth-btn').textContent = up ? 'Create account' : 'Sign in'; msg('');
  }
  function msg(t, ok) { var m = $('auth-msg'); m.textContent = t; m.className = ok ? 'ok' : ''; }
  function route(session) {
    if (session && session.user) {
      var fresh = !user || user.id !== session.user.id; user = session.user;
      $('auth').hidden = true; $('app').hidden = false;
      var md = user.user_metadata || {};
      $('who-id').textContent = md.member_id || user.email.split('@')[0]; $('who-mail').textContent = user.email;
      if (fresh) { logs = {}; renderAll(); load(); }
    } else { user = null; logs = {}; $('app').hidden = true; $('auth').hidden = false; }
  }
  function submit(e) {
    e.preventDefault(); var email = $('email').value.trim(), pw = $('pw').value, id = $('mid').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return msg('Enter a valid email address.');
    if (pw.length < 8) return msg('Use a password of at least 8 characters.');
    if (mode === 'up' && !/^[A-Za-z0-9._-]{3,32}$/.test(id)) return msg('Your ID needs 3–32 letters, numbers, dots, dashes or underscores.');
    var b = $('auth-btn'); b.disabled = true; msg('');
    var p = mode === 'up' ? sb.auth.signUp({ email: email, password: pw, options: { data: { member_id: id } } }) : sb.auth.signInWithPassword({ email: email, password: pw });
    p.then(function (r) {
      if (r.error) return msg(r.error.message);
      if (mode === 'up' && !r.data.session) { msg('Account created. Check your email to confirm it, then sign in.', true); setMode('in'); msg('Account created. Check your email to confirm it, then sign in.', true); }
      $('pw').value = '';
    }).catch(function (x) { msg(x.message || 'Something went wrong.'); }).then(function () { b.disabled = false; });
  }

  /* ---------- data ---------- */
  function load() {
    var a = ymd(addDays(view, -7)), b = ymd(addDays(new Date(view.getFullYear(), view.getMonth() + 1, 0), 7));
    document.body.classList.add('busy');
    sb.from('meal_logs').select('log_date,slot,kcal').gte('log_date', a).lte('log_date', b).then(function (r) {
      if (r.error) throw r.error; logs = {};
      r.data.forEach(function (x) { (logs[x.log_date] = logs[x.log_date] || {})[x.slot] = x.kcal; });
    }).catch(function (e) { toast('Could not load your record: ' + e.message, 1); }).then(function () { document.body.classList.remove('busy'); renderAll(); });
  }
  function toggle(m, on, idx) {
    var key = ymd(sel), day = logs[key] = logs[key] || {}, prev = day[m.id];
    if (on) day[m.id] = m.k; else delete day[m.id];
    renderAll(); var c = $('rows').querySelectorAll('input')[idx]; if (c) c.focus();
    var q = on ? sb.from('meal_logs').upsert({ user_id: user.id, log_date: key, slot: m.id, kcal: m.k }, { onConflict: 'user_id,log_date,slot' }) : sb.from('meal_logs').delete().eq('log_date', key).eq('slot', m.id);
    q.then(function (r) { if (r.error) throw r.error; }).catch(function (e) {
      if (prev != null) day[m.id] = prev; else delete day[m.id];
      renderAll(); toast('Could not save that tick. ' + e.message, 1);
    });
  }
  function pick(d) {
    if (d > today) return; sel = d;
    if (d.getFullYear() !== view.getFullYear() || d.getMonth() !== view.getMonth()) { view = new Date(d.getFullYear(), d.getMonth(), 1); renderAll(); load(); } else renderAll();
  }
  function shiftMonth(n) { view = new Date(view.getFullYear(), view.getMonth() + n, 1); renderAll(); load(); }

  /* ---------- render ---------- */
  function renderAll() { renderGreet(); renderWeek(); renderDay(); renderMonth(); }
  function renderGreet() {
    var h = new Date().getHours(), g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    var md = (user && user.user_metadata) || {}, name = md.member_id || (user ? user.email.split('@')[0] : '');
    $('g-title').textContent = g + ', ' + name; $('g-sub').textContent = longDate(sel) + ' · ' + plan(sel).label;
    var p = plan(sel), n = count(sel), tot = p.meals.length, kc = 0, l = dayLog(sel);
    p.meals.forEach(function (m) { if (l[m.id] != null) kc += m.k; });
    $('ring-n').textContent = n + '/' + tot; $('ring').setAttribute('aria-label', n + ' of ' + tot + ' meals eaten');
    $('ring-fg').style.strokeDashoffset = RING * (1 - n / tot);
    $('t-kcal').textContent = fmt(kc) + ' kcal';
  }
  function renderWeek() {
    var w = $('wk'); w.textContent = ''; var start = addDays(sel, -((sel.getDay() + 6) % 7));
    for (var i = 0; i < 7; i++) (function (d) {
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', ymd(d) === ymd(sel)); b.disabled = d > today;
      b.setAttribute('aria-label', longDate(d) + ', ' + count(d) + ' of ' + plan(d).meals.length + ' meals eaten');
      b.appendChild(el('small', 0, DOWL[d.getDay()].slice(0, 3))); b.appendChild(el('b', 0, String(d.getDate())));
      b.style.setProperty('--p', count(d) / plan(d).meals.length); b.onclick = function () { pick(d); }; w.appendChild(b);
    })(addDays(start, i));
  }
  function renderDay() {
    var p = plan(sel), l = dayLog(sel), ul = $('rows'), kc = 0, n = 0; ul.textContent = '';
    $('d-title').textContent = ymd(sel) === ymd(today) ? 'Today' : DOWL[sel.getDay()];
    $('d-sub').textContent = longDate(sel) + ' · ' + p.label;
    $('d-prev').onclick = function () { pick(addDays(sel, -1)); }; $('d-next').onclick = function () { pick(addDays(sel, 1)); };
    $('d-next').disabled = sel >= today; $('d-today').onclick = function () { pick(today); };
    p.meals.forEach(function (m, i) {
      var on = l[m.id] != null; if (on) { kc += m.k; n++; }
      var li = el('li', on ? 'done' : ''), lb = el('label', 'chk'), cb = el('input'), mid = el('div');
      cb.type = 'checkbox'; cb.checked = on; cb.setAttribute('aria-label', m.n + ', ' + m.t);
      cb.onchange = function () { li.classList.toggle('done', cb.checked); toggle(m, cb.checked, i); };
      lb.appendChild(cb); lb.appendChild(el('span', 0, m.t)); mid.appendChild(el('b', 0, m.n)); mid.appendChild(el('span', 'd', m.d));
      li.appendChild(lb); li.appendChild(mid); li.appendChild(el('span', 'k', (m.a ? '~' : '') + m.k + ' kcal')); ul.appendChild(li);
    });
    $('d-kcal').textContent = fmt(kc) + ' kcal';
    $('d-eaten').textContent = n + ' of ' + p.meals.length + ' meals eaten · plan is about ' + fmt(Math.round(sum(p) / 10) * 10) + ' kcal';
  }
  function monthStats() {
    var last = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate(), s = { tracked: 0, full: 0, meals: 0, kcal: 0 };
    for (var i = 1; i <= last; i++) {
      var d = new Date(view.getFullYear(), view.getMonth(), i), l = dayLog(d), c = count(d);
      if (c) { s.tracked++; s.meals += c; plan(d).meals.forEach(function (m) { if (l[m.id] != null) s.kcal += m.k; }); }
      if (c && c === plan(d).meals.length) s.full++;
    }
    return s;
  }
  function renderMonth() {
    $('m-title').textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
    $('m-next').disabled = view.getFullYear() === today.getFullYear() && view.getMonth() >= today.getMonth();
    var cal = $('cal'); cal.textContent = '';
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (x) { cal.appendChild(el('span', 'h', x)); });
    var first = (view.getDay() + 6) % 7, last = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate(), i;
    for (i = 0; i < first; i++) cal.appendChild(el('span'));
    for (i = 1; i <= last; i++) (function (d) {
      var c = count(d), t = plan(d).meals.length, lv = c ? Math.ceil(4 * c / t) : 0, b = el('button', 'lv' + lv + (ymd(d) === ymd(sel) ? ' sel' : '') + (ymd(d) === ymd(today) ? ' now' : ''), String(d.getDate()));
      b.type = 'button'; b.disabled = d > today; b.setAttribute('aria-label', longDate(d) + ', ' + c + ' of ' + t + ' meals eaten'); b.onclick = function () { pick(d); }; cal.appendChild(b);
    })(new Date(view.getFullYear(), view.getMonth(), i));
    var s = monthStats(), st = $('stats'); st.textContent = '';
    [['Days tracked', s.tracked], ['Complete days', s.full], ['Meals ticked', s.meals], ['Avg kcal / day', s.tracked ? fmt(Math.round(s.kcal / s.tracked)) : '–']].forEach(function (r) {
      var dv = el('div'); dv.appendChild(el('dt', 0, r[0])); dv.appendChild(el('dd', 0, String(r[1]))); st.appendChild(dv);
    });
    $('t-days').textContent = s.full + ' this month';
  }
  function exportCsv() {
    var rows = [['date', 'weekday', 'meal', 'kcal']], last = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (var i = 1; i <= last; i++) {
      var d = new Date(view.getFullYear(), view.getMonth(), i), l = dayLog(d);
      plan(d).meals.forEach(function (m) { if (l[m.id] != null) rows.push([ymd(d), DOWL[d.getDay()], m.n, l[m.id]]); });
    }
    if (rows.length === 1) return toast('Nothing ticked in ' + MONTHS[view.getMonth()] + ' yet.');
    var blob = new Blob([rows.map(function (r) { return r.join(','); }).join('\n')], { type: 'text/csv' }), a = el('a');
    a.href = URL.createObjectURL(blob); a.download = 'kitchen-record-' + view.getFullYear() + '-' + p2(view.getMonth() + 1) + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('Saved ' + (rows.length - 1) + ' entries.');
  }

  /* ---------- boot ---------- */
  if (!cfg.url || !cfg.anonKey || !window.supabase) { $('setup').hidden = false; return; }
  sb = window.supabase.createClient(cfg.url, cfg.anonKey);
  $('m-in').onclick = function () { setMode('in'); }; $('m-up').onclick = function () { setMode('up'); };
  $('auth-form').addEventListener('submit', submit);
  $('out').onclick = function () { sb.auth.signOut().then(function () { route(null); toast('Signed out.'); }); };
  $('m-prev').onclick = function () { shiftMonth(-1); }; $('m-next').onclick = function () { shiftMonth(1); }; $('exp').onclick = exportCsv;
  sb.auth.onAuthStateChange(function (ev, session) { route(session); });
  sb.auth.getSession().then(function (r) { route(r.data.session); });
})();
