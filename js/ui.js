/* Shared rendering helpers: escaping, toasts, modals, form controls, cards. */
(function (SM) {
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '৳' + Number(n).toLocaleString('en-IN');
  const date = iso => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const dayOnly = iso => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''; /* calendar date, no time-zone shift */
  const $ = (s, r) => (r || document).querySelector(s);

  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
    setTimeout(() => el.remove(), 4200);
  }

  let lastFocus = null;
  function modal(html, label) {
    if (!$('#modal-root').firstChild) lastFocus = document.activeElement;
    $('#modal-root').innerHTML = `<div class="overlay" data-overlay><div class="modal card" role="dialog" aria-modal="true" aria-label="${esc(label)}"><button class="x" data-action="close" aria-label="Close">✕</button>${html}</div></div>`;
    $('#modal-root .x').focus();
  }
  function closeModal() {
    if (!$('#modal-root').firstChild) return;
    $('#modal-root').innerHTML = '';
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  const pills = (name, options, selected, o = {}) => {
    const sel = [].concat(selected || []);
    return `<div class="pills ${o.cards ? 'cards' : ''}">${options.map(op => {
      const [v, l] = Array.isArray(op) ? op : [op, op];
      const off = Array.isArray(o.disabled) ? o.disabled.includes(v) : !!o.disabled; /* true = all options, array = only those values */
      return `<label class="pill" ${off && o.disabledTitle ? `title="${esc(o.disabledTitle)}"` : ''}><input type="${o.type || 'checkbox'}" name="${name}" value="${esc(v)}" ${sel.includes(v) && !off ? 'checked' : ''} ${off ? 'disabled' : ''}><span>${esc(l)}</span></label>`;
    }).join('')}</div>`;
  };
  const group = (legend, ...rest) => `<fieldset><legend>${esc(legend)}</legend>${pills(...rest)}</fieldset>`;
  const field = (label, name, value, type = 'text', extra = '') => `<label class="f">${esc(label)}<input type="${type}" name="${name}" value="${esc(value)}" ${extra}></label>`;
  const area = (label, name, value, extra = '') => `<label class="f">${esc(label)}<textarea name="${name}" ${extra}>${esc(value)}</textarea></label>`;
  const select = (label, name, options, value, extra = '') => `<label class="f">${esc(label)}<select name="${name}" ${extra}>${options.map(op => {
    const [v, l] = Array.isArray(op) ? op : [op, op];
    return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('')}</select></label>`;
  const kpi = (label, value) => `<div class="card kpi"><b>${esc(value)}</b><span>${esc(label)}</span></div>`;
  const chart = (rows, cls, fmt = v => v) => {
    const max = Math.max(1, ...rows.map(r => r[1]));
    return `<div class="chart ${cls || ''}">${rows.map(([l, v]) => `<div><span>${esc(fmt(v))}</span><i style="height:${Math.round(v / max * 70)}%"></i><span>${esc(l)}</span></div>`).join('')}</div>`;
  };
  const statusBadge = s => `<span class="badge ${/Not Met|Reject|Expired|Failed|Cancelled/.test(s) ? 'bad' : /Pending|Paused/.test(s) ? 'warn' : 'ok'}">${esc(s)}</span>`;

  function scoreBlock(s) {
    if (SM.auth.role() !== 'student') return '';
    const r = SM.membership.resultFor(s.id);
    if (!r) return SM.students.isOffDegree(s.id) ? `<span class="small muted">Not matched: this scholarship is not offered at your chosen degree level (${esc(SM.students.profile().degree)}).</span>` : `<a class="small" href="#/profile">Complete your profile to see your match</a>`;
    if (r.locked) return `<div>${statusBadge(r.status)}</div><button class="locked" data-action="upgrade" data-reason="scores"><span class="blur" aria-hidden="true">88%</span>🔒 <span class="small">Unlock your remaining scholarship match scores with ScholarMatch AI Plus</span></button>`;
    return `<div class="row"><span class="score">${r.score}%</span><span class="badge ${r.status === 'Requirements Not Met' ? 'bad' : r.score >= 75 ? 'ok' : r.score >= 50 ? 'warn' : 'bad'}">${r.status === 'Requirements Not Met' ? 'Not eligible as profiled' : r.classification}</span></div><div>${statusBadge(r.status)} <span class="small muted">Estimate</span></div>`;
  }

  /* Plus / Premium only, and only for scholarships in the student's matches. */
  const deadlineChip = id => { const d = SM.students.deadline(id); return d ? `<span class="chip dl" title="Indicative deadline for the 2027 intake. Confirm on the official page.">📅 Deadline: ${esc(dayOnly(d))}</span>` : ''; };

  /* Horizontal card: details on the left, score box on the right. opts.blur renders a locked, non-interactive preview. */
  function scholarshipCard(s, opts) {
    const saved = SM.students.saved().includes(s.id), blur = opts && opts.blur, side = scoreBlock(s);
    return `<article class="card sc ${side ? 'has-side' : ''} ${blur ? 'is-blur' : ''}" ${blur ? 'aria-hidden="true" inert' : ''}>
      <div class="sc-main">
        <div class="sc-top"><div class="chips"><span class="chip">${esc(s.country)}</span><span class="chip">${esc(s.levels.join(' / '))}</span></div>
          <button class="heart ${saved ? 'on' : ''}" data-action="save" data-id="${s.id}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from saved' : 'Save scholarship'}" title="${saved ? 'Saved' : 'Save scholarship'}">${saved ? '♥' : '♡'}</button></div>
        <h3>${esc(s.name)}</h3>
        <div class="chips"><div class="chip fund ${s.fundingType === 'Full' ? 'ok' : 'warn'}">${esc(s.fundingCoverage)}</div>${deadlineChip(s.id)}</div>
        <p class="sc-note">${esc(s.description)}</p>
        <div class="sc-foot"><div class="facts small muted">${esc(s.region)}<i></i>Min. CGPA <b>${s.minCgpa.toFixed(1)}</b></div>
          <div class="row"><a class="btn sm alt" href="#/scholarship/${s.id}">View Details</a>
          ${SM.auth.role() === 'student' && SM.students.results().length && !SM.students.isOffDegree(s.id) ? `<button class="btn sm" data-action="breakdown" data-id="${s.id}">Breakdown</button>` : ''}</div></div>
      </div>
      ${side ? `<aside class="sc-side">${side}</aside>` : ''}
    </article>`;
  }

  /* Blurred preview of the locked scholarships plus the membership message. Shared by Match Results and Find Scholarships. */
  function lockZone(locked) {
    if (!locked.length) return '';
    return `<div class="lock-zone"><div class="grid">${locked.slice(0, 3).map(s => scholarshipCard(s, { blur: true })).join('')}</div>
        <div class="lock-panel" role="region" aria-label="Locked matches"><h3>${locked.length} more ranked scholarships are locked</h3><p class="small muted">Upgrade to Plus to see every match score and breakdown, compare scholarships and save your favourites.</p>
        <a class="btn" href="#/membership">View Membership</a></div></div>`;
  }


  /* Original vertical card, used for Featured Scholarships on the home page. */
  function scholarshipCardClassic(s) {
    const saved = SM.students.saved().includes(s.id);
    return `<article class="card scard">
      <div class="row"><span class="badge">${esc(s.levels.join(' / '))}</span><span class="badge ${s.fundingType === 'Full' ? 'ok' : 'warn'}">${esc(s.fundingCoverage)}</span></div>
      <h3>${esc(s.name)}</h3>
      <div class="small muted">${esc(s.country)} · ${esc(s.region)} · Min. CGPA ${s.minCgpa.toFixed(1)}</div>
      <p class="small grow">${esc(s.description)}</p>
      ${scoreBlock(s)}
      <div class="row"><a class="btn sm" href="#/scholarship/${s.id}">View Details</a>
      <button class="btn sm alt" data-action="save" data-id="${s.id}" aria-pressed="${saved}">${saved ? '★ Saved' : '☆ Save Scholarship'}</button></div>
    </article>`;
  }

  const logo = (ad, name) => /^data:image\/(png|jpeg|webp|gif);base64,/.test(ad.logo || '') ? `<img class="logo" src="${esc(ad.logo)}" alt="">` : `<span class="logo" aria-hidden="true">${esc((name || '?').slice(0, 1))}</span>`;
  const verified = ag => ag.verification === 'Approved' ? '<span class="badge ok">✔ Verified Partner</span>' : '<span class="badge warn">Pending Verification</span>';

  function adBody(ad, ag) {
    return `<div class="row">${logo(ad, ag.name)}<div><span class="badge sp">Sponsored</span> ${verified(ag)}<div class="small"><b>${esc(ag.name)}</b></div></div></div>
      <h3 style="margin:10px 0 4px">${esc(ad.title)}</h3><p class="small">${esc(ad.short)}</p>
      <p class="small muted"><b>Services:</b> ${esc(ad.services.join(', '))}<br><b>Destinations:</b> ${esc(ad.countries.concat(ad.countries.length ? [] : ad.regions).join(', ') || 'All regions')}<br><b>Degrees:</b> ${esc(ad.degrees.join(', '))}<br><b>Contact:</b> ${esc(ad.contact)}</p>`;
  }
  function adCard(ad) {
    const ag = SM.market.agency(ad.agencyId);
    SM.market.track(ad.id, 'impressions');
    return `<article class="card sponsored">${adBody(ad, ag)}<div class="row"><button class="btn sm" data-action="ad-more" data-id="${ad.id}">Learn More</button><button class="btn sm alt" data-action="contact" data-agency="${ag.id}" data-ad="${ad.id}">Contact Agency</button></div></article>`;
  }
  const adStrip = n => {
    const ads = SM.market.adsForStudent().slice(0, n);
    return ads.length ? `<section class="section"><h2>Education consultancy offers</h2><div class="grid">${ads.map(adCard).join('')}</div></section>` : '';
  };

  const checkList = checks => ['met', 'unmet', 'pending'].map(st => {
    const items = checks.filter(c => c.status === st);
    const title = { met: '✅ Requirements Met', unmet: '❌ Requirements Not Met', pending: '⏳ Requirements Pending Verification' }[st];
    return `<h4 style="margin:14px 0 4px">${title} (${items.length})</h4><ul class="checks">${items.map(c => `<li><b>${esc(c.label)}</b>: ${esc(c.note)}</li>`).join('') || '<li class="muted">None</li>'}</ul>`;
  }).join('');

  SM.ui = { esc, money, date, dayOnly, $, toast, modal, closeModal, pills, group, field, area, select, kpi, chart, statusBadge, scholarshipCard, scholarshipCardClassic, lockZone, scoreBlock, adCard, adBody, adStrip, verified, logo, checkList };
  SM.views = {}; SM.forms = {}; SM.actions = {};
})(window.SM);
