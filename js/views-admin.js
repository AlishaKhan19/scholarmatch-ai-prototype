/* Admin dashboard. B2C and B2B revenue are read from separate ledgers and never summed. */
(function (SM) {
  const U = SM.ui, { esc, money, date } = U, V = SM.views, mk = SM.market;
  const get = k => SM.store.get(k, []);

  function revenue(key, title, cls) {
    const tx = get(key), ok = tx.filter(t => t.status === 'Success');
    const months = [3, 2, 1, 0].map(back => {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - back);
      return [d.toLocaleString('en', { month: 'short' }), ok.filter(t => { const x = new Date(t.date); return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear(); }).reduce((s, t) => s + t.amount, 0)];
    });
    return `<div class="card"><h2>${title}</h2><div class="score">${money(ok.reduce((s, t) => s + t.amount, 0))}</div><p class="small muted">${ok.length} successful payment(s). Includes sample data.</p>${U.chart(months, cls, money)}
      <div class="table-wrap" style="max-height:260px;margin-top:12px"><table><tr><th>Date</th><th>Payer</th><th>Item</th><th>Amount</th><th>Method</th><th>Status</th></tr>${tx.slice().reverse().map(t => `<tr><td>${date(t.date)}</td><td>${esc(t.who)}${t.sample ? ' <span class="badge">sample</span>' : ''}</td><td>${esc(t.item)}</td><td>${money(t.amount)}</td><td>${esc(t.method)}</td><td>${U.statusBadge(t.status)}</td></tr>`).join('')}</table></div></div>`;
  }
  V.admin = () => `<h1>Admin Overview &amp; Revenue</h1>
    <div class="grid k">${U.kpi('Students', get('students').length)}${U.kpi('Agencies', get('agencies').length)}${U.kpi('Agencies awaiting review', get('agencies').filter(a => a.verification === 'Pending').length)}${U.kpi('Ads awaiting review', get('ads').filter(a => a.status === 'Pending Review').length)}</div>
    <div class="two section">${revenue('txB2C', 'B2C Student Membership Revenue', '')}${revenue('txB2B', 'B2B Agency Advertisement Revenue', 'gold')}</div>`;

  V.adminStudents = () => `<h1>Manage Students</h1><div class="table-wrap"><table><tr><th>Name</th><th>Email</th><th>Joined</th><th>Plan</th><th>Subscription</th><th>Expiry</th></tr>${get('students').map(s => {
    const sub = SM.membership.activeSub(s.id), last = SM.membership.subs(s.id).slice(-1)[0];
    return `<tr><td>${esc(s.name)}</td><td>${esc(s.email)}</td><td>${date(s.createdAt)}</td><td>${SM.membership.plan(s.id).name}</td><td>${sub ? U.statusBadge('Active') : last ? U.statusBadge(last.status) : '—'}</td><td>${date(sub && sub.expiry)}</td></tr>`;
  }).join('')}</table></div>`;

  V.adminAgencies = () => `<h1>Manage Agencies</h1><div class="grid">${get('agencies').map(a => `<div class="card"><div class="row between"><h3>${esc(a.name)}</h3>${U.statusBadge(a.verification)}</div>
    <p class="small">${esc(a.email)}<br>${esc(a.contactPerson)} · ${esc(a.phone)}<br>${esc(a.address)}<br>${esc(a.website)}<br><b>Registration:</b> ${esc(a.regInfo || 'Not provided')}<br><b>Services:</b> ${esc(a.services.join(', '))}<br><b>Package:</b> ${mk.pkg(a.id) ? mk.pkg(a.id).name : 'None'}</p>
    <div class="row"><button class="btn sm ok" data-action="agency-review" data-id="${a.id}" data-decision="Approved" ${a.verification === 'Approved' ? 'disabled' : ''}>Approve</button><button class="btn sm bad" data-action="agency-review" data-id="${a.id}" data-decision="Rejected" ${a.verification === 'Rejected' ? 'disabled' : ''}>Reject</button></div></div>`).join('')}</div>`;

  V.adminAds = () => {
    const ads = get('ads');
    const card = a => { const ag = mk.agency(a.agencyId); return `<div class="card">${U.adBody(a, ag)}<p class="small">${esc(a.detail)}</p><p>${U.statusBadge(a.status)} ${a.paused ? U.statusBadge('Paused') : ''} <span class="small muted">Package: ${mk.pkg(a.agencyId) ? mk.pkg(a.agencyId).name : 'none'} · Views ${a.impressions} · Clicks ${a.clicks}</span></p>
      <div class="row">${a.status === 'Pending Review' ? `<button class="btn sm ok" data-action="ad-review" data-id="${a.id}" data-decision="Approved">Approve</button><button class="btn sm bad" data-action="ad-review" data-id="${a.id}" data-decision="Rejected">Reject</button>` : ''}
      ${a.status === 'Approved' ? `<button class="btn sm alt" data-action="admin-pause" data-id="${a.id}">${a.paused ? 'Resume' : 'Pause'} placement</button>` : ''}<button class="btn sm alt" data-action="admin-remove" data-id="${a.id}">Remove</button></div></div>`; };
    const block = (title, list) => `<section class="section"><h2>${title} (${list.length})</h2><div class="grid">${list.map(card).join('') || '<p class="muted">None.</p>'}</div></section>`;
    return `<h1>Ad Approvals</h1>${block('Pending review', ads.filter(a => a.status === 'Pending Review'))}${block('Active sponsored placements', ads.filter(a => a.status === 'Approved'))}${block('Rejected or awaiting payment', ads.filter(a => !['Approved', 'Pending Review'].includes(a.status)))}`;
  };
})(window.SM);
